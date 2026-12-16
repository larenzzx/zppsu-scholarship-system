import type { Request, Response } from 'express';
import prisma from '../config/db';
import { createAuditLog } from './auditController';
import { resolveSelectedColumns } from '../services/criteriaColumns';
import {
  filterAndSortApplicants,
  type CriteriaFilterPayload,
  type CriteriaGroupKey,
  type CriteriaSortKey,
  type PrioritySectorKey,
} from '../services/criteriaListService';
import {
  generateCustomListCsv,
  generateCustomListWorkbook,
} from '../services/criteriaExportService';

interface AuthenticatedUser {
  readonly userId: number;
  readonly role: string;
}

const VALID_PRIORITY_SECTORS = new Set<PrioritySectorKey>([
  'pwd',
  'soloParent',
  'ip',
  'indigent',
  'fourPs',
  'athleteArtist',
]);

const VALID_SORT_KEYS = new Set<CriteriaSortKey>([
  'name_asc',
  'name_desc',
  'college_course',
  'year_level',
  'gwa_best',
  'income_lowest',
  'date_newest',
  'date_oldest',
]);

const VALID_GROUP_KEYS = new Set<CriteriaGroupKey>([
  'none',
  'college',
  'course',
  'yearLevel',
  'sex',
]);

const toStringArray = (val: unknown): string[] => {
  if (!Array.isArray(val)) return [];
  return val.map((item) => String(item).trim()).filter(Boolean);
};

const toNullableNumber = (val: unknown): number | null => {
  if (val === null || val === undefined || val === '') return null;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : null;
};

export const sanitizeCriteriaFilters = (raw: unknown): CriteriaFilterPayload => {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const prioritySectors = toStringArray(input.prioritySectors).filter((s): s is PrioritySectorKey =>
    VALID_PRIORITY_SECTORS.has(s as PrioritySectorKey)
  );

  const rawDateRange = String(input.dateRange ?? 'all');
  const dateRange: NonNullable<CriteriaFilterPayload['dateRange']> =
    rawDateRange === 'today' ||
    rawDateRange === '7days' ||
    rawDateRange === '30days' ||
    rawDateRange === 'custom'
      ? rawDateRange
      : 'all';

  const rawSort = String(input.sortBy ?? 'name_asc') as CriteriaSortKey;
  const sortBy: CriteriaSortKey = VALID_SORT_KEYS.has(rawSort) ? rawSort : 'name_asc';

  return {
    colleges: toStringArray(input.colleges),
    courses: toStringArray(input.courses),
    majors: toStringArray(input.majors),
    yearLevels: toStringArray(input.yearLevels),
    studentClassifications: toStringArray(input.studentClassifications),
    academicHonors: toStringArray(input.academicHonors),
    gwaMin: toNullableNumber(input.gwaMin),
    gwaMax: toNullableNumber(input.gwaMax),
    sexes: toStringArray(input.sexes),
    civilStatuses: toStringArray(input.civilStatuses),
    religions: toStringArray(input.religions),
    religionOther: typeof input.religionOther === 'string' ? input.religionOther.trim() : '',
    region: typeof input.region === 'string' ? input.region.trim() : '',
    province: typeof input.province === 'string' ? input.province.trim() : '',
    municipality: typeof input.municipality === 'string' ? input.municipality.trim() : '',
    barangay: typeof input.barangay === 'string' ? input.barangay.trim() : '',
    zipCode: typeof input.zipCode === 'string' ? input.zipCode.replace(/\D/g, '').slice(0, 4) : '',
    monthlyIncomeBrackets: toStringArray(input.monthlyIncomeBrackets),
    govAssistances: toStringArray(input.govAssistances),
    govAssistanceOther:
      typeof input.govAssistanceOther === 'string' ? input.govAssistanceOther.trim() : '',
    mainIncomeSources: toStringArray(input.mainIncomeSources),
    mainIncomeSourceOther:
      typeof input.mainIncomeSourceOther === 'string' ? input.mainIncomeSourceOther.trim() : '',
    householdSizeMin: toNullableNumber(input.householdSizeMin),
    householdSizeMax: toNullableNumber(input.householdSizeMax),
    prioritySectors,
    priorityMatchMode: input.priorityMatchMode === 'all' ? 'all' : 'any',
    pwdTypes: toStringArray(input.pwdTypes),
    pwdTypeOther: typeof input.pwdTypeOther === 'string' ? input.pwdTypeOther.trim() : '',
    ipTribes: toStringArray(input.ipTribes),
    ipTribeOther: typeof input.ipTribeOther === 'string' ? input.ipTribeOther.trim() : '',
    athleteLevels: toStringArray(input.athleteLevels),
    indigentTypes: toStringArray(input.indigentTypes),
    // Decision Support lists & downloads operate strictly on Approved (Eligible) applicants
    statuses: ['Approved'],
    excludeFlagged: true,
    dateRange,
    fromDate: typeof input.fromDate === 'string' ? input.fromDate.trim() : '',
    toDate: typeof input.toDate === 'string' ? input.toDate.trim() : '',
    search: typeof input.search === 'string' ? input.search.trim() : '',
    schoolYear: typeof input.schoolYear === 'string' && input.schoolYear !== 'all' ? input.schoolYear.trim() : '',
    semester: typeof input.semester === 'string' && input.semester !== 'all' ? input.semester.trim() : '',
    sortBy,
  };
};

export const summarizeCriteriaForAudit = (filters: CriteriaFilterPayload): string => {
  const parts: string[] = [];
  if (filters.colleges?.length) parts.push(`Colleges: ${filters.colleges.join(', ')}`);
  if (filters.courses?.length) parts.push(`Programs: ${filters.courses.join(', ')}`);
  if (filters.yearLevels?.length) parts.push(`Year: ${filters.yearLevels.join(', ')}`);
  if (filters.sexes?.length) parts.push(`Sex: ${filters.sexes.join(', ')}`);
  if (filters.monthlyIncomeBrackets?.length) {
    parts.push(`Income: ${filters.monthlyIncomeBrackets.join(', ')}`);
  }
  if (filters.prioritySectors?.length) {
    parts.push(`Priority (${filters.priorityMatchMode ?? 'any'}): ${filters.prioritySectors.join(', ')}`);
  }
  parts.push('Eligible Applicants Only');
  if (filters.dateRange && filters.dateRange !== 'all') parts.push(`Range: ${filters.dateRange}`);
  return parts.length > 0 ? parts.join(' | ') : 'All Eligible Applicants';
};

export const queryCriteriaList = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const filters = sanitizeCriteriaFilters(body.filters ?? body);

    const applications = await prisma.application.findMany({
      include: {
        flags: {
          where: { isResolved: false },
          select: { matchReason: true, isResolved: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const result = filterAndSortApplicants(applications, filters);

    res.status(200).json({
      success: true,
      summary: result.summary,
      facets: result.facets,
      rows: result.rows,
    });
  } catch (error) {
    console.error('Criteria list query error:', error);
    res.status(500).json({ success: false, message: 'Failed to load filtered applicant list' });
  }
};

export const exportCustomCriteriaList = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const filters = sanitizeCriteriaFilters(body.filters);
    const columns = resolveSelectedColumns(body.columns);
    const format = body.format === 'csv' ? 'csv' : 'xlsx';
    const rawGroup = String(body.groupBy ?? 'none') as CriteriaGroupKey;
    const groupBy: CriteriaGroupKey = VALID_GROUP_KEYS.has(rawGroup) ? rawGroup : 'none';
    const selectedIds = Array.isArray(body.selectedIds)
      ? new Set(body.selectedIds.map((id) => Number(id)).filter((n) => Number.isFinite(n)))
      : null;

    const applications = await prisma.application.findMany({
      include: {
        flags: {
          where: { isResolved: false },
          select: { matchReason: true, isResolved: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const { rows } = filterAndSortApplicants(applications, filters);
    const exportRows =
      selectedIds && selectedIds.size > 0 ? rows.filter((r) => selectedIds.has(r.id)) : rows;

    const criteriaSummary = summarizeCriteriaForAudit(filters);
    const dateStamp = new Date().toISOString().slice(0, 10);

    let fileBuffer: Buffer;
    let fileName: string;

    if (format === 'csv') {
      fileBuffer = generateCustomListCsv(exportRows, columns);
      fileName = `ZPPSU_Scholarship_List_${dateStamp}.csv`;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    } else {
      fileBuffer = await generateCustomListWorkbook({
        rows: exportRows,
        columns,
        groupBy,
        criteriaSummary,
      });
      fileName = `ZPPSU_Scholarship_List_${dateStamp}.xlsx`;
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
    }

    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

    const adminUser = (req as Request & { user?: AuthenticatedUser }).user;
    if (adminUser) {
      await createAuditLog(
        adminUser.userId,
        adminUser.role,
        'EXPORT_CUSTOM_LIST',
        null,
        fileName,
        req,
        undefined,
        `Exported Custom ${format.toUpperCase()} List | Rows: ${exportRows.length} | Columns: ${columns.length} | Group: ${groupBy} | ${criteriaSummary}`
      );
    }

    res.end(fileBuffer);
  } catch (error) {
    console.error('Custom list export error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate custom applicant list' });
  }
};
