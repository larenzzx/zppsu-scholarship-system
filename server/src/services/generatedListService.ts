/**
 * Generated lists: a frozen, ranked decision support list for one program and school cycle.
 * Stage 1 screening = criteria filter on Eligible (Approved) applicants of the cycle;
 * stage 2 = SAW ranking with the program's weights. Entries keep a snapshot, so later edits
 * to an application never change a saved list.
 */
import { Prisma } from '@prisma/client';
import prisma from '../config/db';
import {
  CRITERIA_COLUMNS,
  DEFAULT_EXPORT_COLUMNS,
  type CriteriaApplicantRow,
  type CriteriaColumnDefinition,
} from './criteriaColumns';
import { filterAndSortApplicants, type CriteriaFilterPayload, type PrioritySectorKey } from './criteriaListService';
import { DEFAULT_SAW_WEIGHTS, rankSAW, type SawWeights } from './sawRanking';
import { semesterLabel } from './schoolCycle';

export const LIST_DECISIONS = ['Pending', 'Awarded', 'Not Awarded'] as const;
export type ListDecision = (typeof LIST_DECISIONS)[number];

/** Carries an HTTP status so the controller can answer 404/409/422 without guessing. */
export class ListError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export const buildListTitle = (programName: string, schoolYear: string, semester: string): string =>
  `${programName} – SY ${schoolYear}, ${semesterLabel(semester)}`;

/** Applicants already Awarded by another program in the same cycle: applicationId -> program name. */
export const findAwardedElsewhere = async (
  programId: number,
  schoolYear: string,
  semester: string,
  applicationIds: ReadonlyArray<number>
): Promise<Map<number, string>> => {
  if (applicationIds.length === 0) return new Map();
  const awarded = await prisma.generatedListEntry.findMany({
    where: {
      decision: 'Awarded',
      applicationId: { in: [...applicationIds] },
      list: { schoolYear, semester, programId: { not: programId } },
    },
    select: { applicationId: true, list: { select: { program: { select: { name: true } } } } },
  });
  return new Map(awarded.map((e) => [e.applicationId, e.list.program.name]));
};

export const generateList = async (input: {
  readonly programId: number;
  readonly schoolYear: string;
  readonly semester: string;
  readonly filters: CriteriaFilterPayload;
  readonly userId: number | null;
}) => {
  const program = await prisma.scholarshipProgram.findUnique({ where: { id: input.programId } });
  if (!program) throw new ListError(404, 'Scholarship program not found');
  if (!program.isActive) throw new ListError(409, 'This scholarship program is inactive. Activate it first.');

  const pool = await prisma.application.findMany({
    where: { status: 'Approved', schoolYear: input.schoolYear, semester: input.semester },
    include: { flags: { where: { isResolved: false }, select: { matchReason: true, isResolved: true } } },
  });
  const { rows } = filterAndSortApplicants(pool, input.filters);
  if (rows.length === 0) {
    throw new ListError(
      422,
      `No eligible applicants for SY ${input.schoolYear}, ${semesterLabel(input.semester)} match these criteria.`
    );
  }

  const weights = (program.weights as SawWeights | null) ?? DEFAULT_SAW_WEIGHTS;
  const ranked = rankSAW(rows, weights, program.targetSectors as PrioritySectorKey[]);
  const awarded = await findAwardedElsewhere(program.id, input.schoolYear, input.semester, rows.map((r) => r.id));

  // One nested write = one database transaction: the list and all entries are saved, or nothing is.
  return prisma.generatedList.create({
    data: {
      programId: program.id,
      title: buildListTitle(program.name, input.schoolYear, input.semester),
      schoolYear: input.schoolYear,
      semester: input.semester,
      criteriaSnapshot: input.filters as unknown as Prisma.InputJsonValue,
      weightsSnapshot: weights,
      generatedById: input.userId,
      entries: {
        create: ranked.map((r) => ({
          applicationId: r.row.id,
          rank: r.rank,
          score: r.score,
          breakdown: r.breakdown as unknown as Prisma.InputJsonValue,
          snapshot: r.row as unknown as Prisma.InputJsonValue,
          alreadyAwarded: awarded.get(r.row.id) ?? null,
        })),
      },
    },
    include: { _count: { select: { entries: true } } },
  });
};

interface ExportEntry {
  readonly rank: number;
  readonly score: number;
  readonly decision: string;
  readonly alreadyAwarded: string | null;
  readonly snapshot: Prisma.JsonValue;
}

/** Snapshot rows in rank order plus Rank/Score/Decision columns for the existing XLSX/CSV exporters. */
export const buildListExport = (entries: ReadonlyArray<ExportEntry>) => {
  const rows = entries.map((e) => e.snapshot as unknown as CriteriaApplicantRow);
  const byId = new Map(entries.map((e) => [(e.snapshot as unknown as CriteriaApplicantRow).id, e]));
  const extra = (
    key: string,
    label: string,
    width: number,
    getValue: (e: ExportEntry) => string | number
  ): CriteriaColumnDefinition => ({
    key: key as CriteriaColumnDefinition['key'],
    label,
    group: 'academic',
    width,
    align: 'center',
    getValue: (row) => {
      const entry = byId.get(row.id);
      return entry ? getValue(entry) : '';
    },
  });
  const columns: CriteriaColumnDefinition[] = [
    extra('rank', 'Rank', 8, (e) => e.rank),
    extra('score', 'SAW Score', 11, (e) => e.score.toFixed(1)),
    extra('decision', 'Decision', 14, (e) => e.decision),
    extra('alreadyAwarded', 'Already Awarded', 24, (e) => e.alreadyAwarded ?? ''),
    ...CRITERIA_COLUMNS.filter((c) => DEFAULT_EXPORT_COLUMNS.includes(c.key)),
  ];
  return { rows, columns };
};
