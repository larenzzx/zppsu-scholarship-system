/**
 * Duplicate-beneficiary screening against uploaded official scholar masterlists (TES, CHED, ...).
 * Used when a masterlist is uploaded (all Pending applicants) and when an application is
 * submitted (that one applicant), so late applicants are screened too (P1-8).
 */
import type { Request } from 'express';
import prisma from '../config/db';
import { createAuditLog } from '../controllers/auditController';
import { normalizeName } from '../utils/normalizeName';

export type MatchConfidence = 'Exact (ID)' | 'Name + MI' | 'Name only – review';

export interface ApplicantIdentity {
  readonly id: number;
  readonly studentId: string;
  readonly lastName: string;
  readonly givenName: string;
  readonly middleName: string | null;
}

export interface MasterlistRow {
  readonly id: number;
  readonly studentId: string | null;
  readonly lastName: string;
  readonly firstName: string;
  readonly middleName: string | null;
  readonly scholarshipProgram: string;
  readonly upload: { readonly fileName: string; readonly uploadDate: Date };
}

const normalizeId = (value: string | null | undefined) => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const initialOf = (value: string | null | undefined) => normalizeName(value).charAt(0);

/**
 * Token-free comparison after accent/case/punctuation normalization ("PEÑA" = "Pena").
 * Student ID decides when both sides have one; otherwise last + first name must agree and
 * middle initials, when both exist, must agree too.
 */
export const matchApplicant = (
  app: Omit<ApplicantIdentity, 'id'>,
  row: Pick<MasterlistRow, 'studentId' | 'lastName' | 'firstName' | 'middleName'>
): MatchConfidence | null => {
  const appId = normalizeId(app.studentId);
  const rowId = normalizeId(row.studentId);
  if (appId && rowId) return appId === rowId ? 'Exact (ID)' : null;

  const last = normalizeName(app.lastName);
  const first = normalizeName(app.givenName);
  if (!last || !first || last !== normalizeName(row.lastName) || first !== normalizeName(row.firstName)) {
    return null;
  }
  const appMi = initialOf(app.middleName);
  const rowMi = initialOf(row.middleName);
  if (appMi && rowMi) return appMi === rowMi ? 'Name + MI' : null;
  return 'Name only – review';
};

/** The UI reads the label after "Confidence: "; keep this format stable. */
export const buildMatchReason = (row: MasterlistRow, confidence: MatchConfidence): string =>
  `Matched ${row.scholarshipProgram} list (${row.upload.fileName}, uploaded ${row.upload.uploadDate
    .toISOString()
    .slice(0, 10)}) | Confidence: ${confidence}`;

const ROW_SELECT = {
  id: true,
  studentId: true,
  lastName: true,
  firstName: true,
  middleName: true,
  scholarshipProgram: true,
  upload: { select: { fileName: true, uploadDate: true } },
} as const;

/** Saves the flags and moves the matched Pending applications to Flagged. Returns flagged app ids. */
const persistFlags = async (apps: ReadonlyArray<ApplicantIdentity>, rows: ReadonlyArray<MasterlistRow>) => {
  const flags: Array<{ applicationId: number; officialRecordId: number; matchReason: string }> = [];
  for (const row of rows) {
    for (const app of apps) {
      const confidence = matchApplicant(app, row);
      if (confidence) flags.push({ applicationId: app.id, officialRecordId: row.id, matchReason: buildMatchReason(row, confidence) });
    }
  }
  const flaggedIds = [...new Set(flags.map((f) => f.applicationId))];
  if (flags.length > 0) {
    await prisma.flaggedApplication.createMany({ data: flags });
    await prisma.application.updateMany({
      where: { id: { in: flaggedIds }, status: 'Pending' },
      data: { status: 'Flagged' },
    });
  }
  return { flaggedIds, flags };
};

/** After a masterlist upload: screen every Pending application against the new rows. */
export const crossReferenceUpload = async (uploadId: number): Promise<number> => {
  const rows = await prisma.officialScholarRecord.findMany({ where: { uploadId }, select: ROW_SELECT });
  const apps = await prisma.application.findMany({
    where: { status: 'Pending' },
    select: { id: true, studentId: true, lastName: true, givenName: true, middleName: true },
  });
  const { flaggedIds } = await persistFlags(apps, rows);
  return flaggedIds.length;
};

/** After a submission: screen the new application against every stored masterlist row. */
export const screenAgainstMasterlists = async (app: ApplicantIdentity & { referenceNumber: string }, req: Request) => {
  // shortcut: loads every masterlist row's name columns; fine for tens of thousands of rows,
  // add a normalized-name column + index if official lists grow beyond that.
  const rows = await prisma.officialScholarRecord.findMany({ select: ROW_SELECT });
  const { flags } = await persistFlags([app], rows);
  if (flags.length > 0) {
    await createAuditLog(null, 'system', 'APP_FLAG', app.referenceNumber, null, req, undefined,
      `Flagged at submission: ${flags.map((f) => f.matchReason).join('; ')}`);
  }
};
