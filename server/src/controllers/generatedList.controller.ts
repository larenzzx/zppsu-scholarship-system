import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { createAuditLog } from './auditController';
import { sanitizeCriteriaFilters, summarizeCriteriaForAudit } from './criteriaList.controller';
import { generateAnnex1Buffer } from './reportController';
import { generateCustomListCsv, generateCustomListWorkbook } from '../services/criteriaExportService';
import {
  buildListExport,
  findAwardedElsewhere,
  generateList,
  LIST_DECISIONS,
  ListError,
} from '../services/generatedListService';
import { isValidSchoolYear, SEMESTERS } from '../services/schoolCycle';
import { notifyListResults } from '../services/applicantEmails';

const generateSchema = z.object({
  programId: z.number().int().positive('Choose a scholarship program'),
  schoolYear: z.string().trim().refine(isValidSchoolYear, 'School year must look like 2026-2027'),
  semester: z.enum(SEMESTERS, 'Semester must be 1st, 2nd or Summer'),
  criteria: z.record(z.string(), z.unknown()).optional(),
});

const decisionSchema = z.object({ decision: z.enum(LIST_DECISIONS, 'Decision must be Pending, Awarded or Not Awarded') });

const audit = (req: Request, action: string, target: string, notes: string) =>
  req.user ? createAuditLog(req.user.userId, req.user.role, action, null, target, req, undefined, notes) : undefined;

const parseId = (value: string | string[] | undefined): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const sendError = (res: Response, error: unknown, fallback: string) => {
  if (error instanceof ListError) return res.status(error.status).json({ success: false, message: error.message });
  console.error(`${fallback}:`, error);
  return res.status(500).json({ success: false, message: fallback });
};

/** Loads a list and enforces 404, and 409 when the change needs it to be unfinalized. */
const findEditableList = async (id: number | null, mustBeEditable: boolean) => {
  if (!id) throw new ListError(400, 'Invalid list id');
  const list = await prisma.generatedList.findUnique({ where: { id } });
  if (!list) throw new ListError(404, 'Generated list not found');
  if (mustBeEditable && list.status === 'Finalized') {
    throw new ListError(409, 'This list is finalized and can no longer be changed');
  }
  return list;
};

export const createGeneratedList = async (req: Request, res: Response) => {
  const parsed = generateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: parsed.error.issues.map((i) => i.message).join('; ') });
  }
  try {
    const { programId, schoolYear, semester, criteria } = parsed.data;
    const program = await prisma.scholarshipProgram.findUnique({ where: { id: programId } });
    if (!program) throw new ListError(404, 'Scholarship program not found');
    // Search text is not a criterion; everything else comes from the builder or the program default
    const filters = { ...sanitizeCriteriaFilters(criteria ?? program.criteria), search: '', schoolYear, semester };
    const list = await generateList({ programId, schoolYear, semester, filters, userId: req.user?.userId ?? null });
    await audit(req, 'LIST_GENERATE', list.title,
      `Generated list #${list.id} | Applicants: ${list._count.entries} | ${summarizeCriteriaForAudit(filters)}`);
    res.status(201).json({ success: true, list });
  } catch (error) {
    sendError(res, error, 'Failed to generate list');
  }
};

export const listGeneratedLists = async (req: Request, res: Response) => {
  try {
    const programId = parseId(req.query.programId as string | undefined);
    const schoolYear = typeof req.query.schoolYear === 'string' && req.query.schoolYear ? req.query.schoolYear : undefined;
    const lists = await prisma.generatedList.findMany({
      where: { ...(programId ? { programId } : {}), ...(schoolYear ? { schoolYear } : {}) },
      orderBy: { generatedAt: 'desc' },
      include: {
        program: { select: { id: true, name: true, slots: true } },
        generatedBy: { select: { name: true, email: true } },
        _count: { select: { entries: true } },
      },
    });
    const awardedCounts = await prisma.generatedListEntry.groupBy({
      by: ['listId'],
      where: { decision: 'Awarded', listId: { in: lists.map((l) => l.id) } },
      _count: { _all: true },
    });
    const awardedByList = new Map(awardedCounts.map((a) => [a.listId, a._count._all]));
    res.json({ success: true, lists: lists.map((l) => ({ ...l, awardedCount: awardedByList.get(l.id) ?? 0 })) });
  } catch (error) {
    sendError(res, error, 'Failed to load generated lists');
  }
};

export const getGeneratedList = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id);
    if (!id) throw new ListError(400, 'Invalid list id');
    const list = await prisma.generatedList.findUnique({
      where: { id },
      include: {
        program: true,
        generatedBy: { select: { name: true, email: true } },
        entries: { orderBy: { rank: 'asc' } },
      },
    });
    if (!list) throw new ListError(404, 'Generated list not found');
    // Live check, so an award made in another program after this list was generated still shows
    const awarded = await findAwardedElsewhere(list.programId, list.schoolYear, list.semester,
      list.entries.map((e) => e.applicationId));
    const entries = list.entries.map((e) => ({ ...e, alreadyAwarded: awarded.get(e.applicationId) ?? null }));
    res.json({ success: true, list: { ...list, entries } });
  } catch (error) {
    sendError(res, error, 'Failed to load generated list');
  }
};

export const updateEntryDecision = async (req: Request, res: Response) => {
  const parsed = decisionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: parsed.error.issues.map((i) => i.message).join('; ') });
  try {
    const list = await findEditableList(parseId(req.params.id), true);
    const entryId = parseId(req.params.entryId);
    const entry = entryId ? await prisma.generatedListEntry.findFirst({ where: { id: entryId, listId: list.id } }) : null;
    if (!entry) throw new ListError(404, 'List entry not found');
    const { decision } = parsed.data;
    const updated = await prisma.generatedListEntry.update({
      where: { id: entry.id },
      data: { decision, decidedAt: decision === 'Pending' ? null : new Date() },
    });
    const name = (entry.snapshot as { fullName?: string }).fullName ?? `Entry ${entry.id}`;
    await audit(req, 'LIST_DECISION', list.title, `Rank ${entry.rank} ${name}: ${entry.decision} -> ${decision}`);
    res.json({ success: true, entry: updated });
  } catch (error) {
    sendError(res, error, 'Failed to update decision');
  }
};

export const finalizeGeneratedList = async (req: Request, res: Response) => {
  try {
    const list = await findEditableList(parseId(req.params.id), true);
    const updated = await prisma.generatedList.update({
      where: { id: list.id },
      data: { status: 'Finalized', finalizedAt: new Date() },
    });
    const awardedCount = await prisma.generatedListEntry.count({ where: { listId: list.id, decision: 'Awarded' } });
    await audit(req, 'LIST_FINALIZE', list.title, `Finalized list #${list.id} | Awarded: ${awardedCount}`);
    res.json({ success: true, list: updated });

    // A list finalizes only once, so results are emailed exactly once; sent after responding as it may take a while
    notifyListResults(list.id)
      .then((summary) => audit(req, 'LIST_EMAILS', list.title, `List #${list.id} result emails | ${summary}`))
      .catch(console.error);
  } catch (error) {
    sendError(res, error, 'Failed to finalize list');
  }
};

export const deleteGeneratedList = async (req: Request, res: Response) => {
  try {
    const list = await findEditableList(parseId(req.params.id), true);
    await prisma.generatedList.delete({ where: { id: list.id } });
    await audit(req, 'LIST_DELETE', list.title, `Deleted list #${list.id}`);
    res.json({ success: true });
  } catch (error) {
    sendError(res, error, 'Failed to delete list');
  }
};

export const exportGeneratedList = async (req: Request, res: Response) => {
  try {
    const list = await findEditableList(parseId(req.params.id), false);
    const format = req.query.format === 'csv' || req.query.format === 'annex1' ? req.query.format : 'xlsx';
    const entries = await prisma.generatedListEntry.findMany({ where: { listId: list.id }, orderBy: { rank: 'asc' } });
    const safeTitle = list.title.replace(/[^\w-]+/g, '_').replace(/_+/g, '_');
    let buffer: Buffer;
    let fileName: string;

    if (format === 'annex1') {
      // Annex 1 needs the full application record, so it is built from the live rows of Awarded entries
      const awardedIds = entries.filter((e) => e.decision === 'Awarded').map((e) => e.applicationId);
      if (awardedIds.length === 0) throw new ListError(422, 'Mark at least one applicant as Awarded before exporting Annex 1');
      const applications = await prisma.application.findMany({ where: { id: { in: awardedIds } }, orderBy: { id: 'asc' } });
      buffer = await generateAnnex1Buffer(applications);
      fileName = `TES_Annex_1_${safeTitle}.xlsm`;
      res.setHeader('Content-Type', 'application/vnd.ms-excel.sheet.macroEnabled.12');
    } else {
      const { rows, columns } = buildListExport(entries);
      if (format === 'csv') {
        buffer = generateCustomListCsv(rows, columns);
        fileName = `${safeTitle}.csv`;
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      } else {
        buffer = await generateCustomListWorkbook({ rows, columns, groupBy: 'none', criteriaSummary: list.title });
        fileName = `${safeTitle}.xlsx`;
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      }
    }

    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    await audit(req, 'LIST_EXPORT', list.title, `Exported list #${list.id} as ${format.toUpperCase()}`);
    res.end(buffer);
  } catch (error) {
    sendError(res, error, 'Failed to export list');
  }
};
