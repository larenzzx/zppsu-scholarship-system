import prisma from '../config/db';
import { normalizeName } from '../utils/normalizeName';

export interface IdentityRecord {
  readonly studentId: string;
  readonly lastName: string;
  readonly givenName: string;
  readonly personalInfo: unknown;
}

export type HistoryMatch = 'Student ID' | 'Name + birthdate';

const birthdateOf = (r: IdentityRecord): string =>
  String((r.personalInfo as { birthdate?: unknown } | null)?.birthdate ?? '').trim().slice(0, 10);

/**
 * Same person? Student ID decides when both records have one; otherwise normalized
 * last name + first name + birthdate must all agree (P1-3 of the defense assessment).
 */
export const matchApplicant = (a: IdentityRecord, b: IdentityRecord): HistoryMatch | null => {
  const idA = a.studentId.trim().toLowerCase();
  const idB = b.studentId.trim().toLowerCase();
  if (idA && idB) return idA === idB ? 'Student ID' : null;
  const birthdate = birthdateOf(a);
  if (!birthdate || birthdate !== birthdateOf(b)) return null;
  return normalizeName(a.lastName) === normalizeName(b.lastName) &&
    normalizeName(a.givenName) === normalizeName(b.givenName)
    ? 'Name + birthdate'
    : null;
};

const IDENTITY_SELECT = {
  id: true,
  referenceNumber: true,
  studentId: true,
  lastName: true,
  givenName: true,
  personalInfo: true,
  schoolYear: true,
  semester: true,
  status: true,
  createdAt: true,
} as const;

/** Other applications by the same person, plus every Awarded list entry across them. */
export const getApplicantHistory = async (referenceNumber: string) => {
  const app = await prisma.application.findUnique({ where: { referenceNumber }, select: IDENTITY_SELECT });
  if (!app) return null;

  // shortcut: scans every application's identity columns in memory; fine for a few thousand
  // records, add a normalized-name column + index if the table grows past that.
  const others = await prisma.application.findMany({
    where: { id: { not: app.id } },
    select: IDENTITY_SELECT,
    orderBy: { createdAt: 'desc' },
  });
  type Other = (typeof others)[number];
  const matched = others.flatMap((other: Other) => {
    const matchedBy = matchApplicant(app, other);
    return matchedBy ? [{ other, matchedBy }] : [];
  });
  const records = matched.map(({ other, matchedBy }: { other: Other; matchedBy: HistoryMatch }) => ({
    referenceNumber: other.referenceNumber,
    schoolYear: other.schoolYear,
    semester: other.semester,
    status: other.status,
    createdAt: other.createdAt,
    matchedBy,
  }));

  const ids = [app.id, ...matched.map((m: { other: Other }) => m.other.id)];
  const awardEntries = await prisma.generatedListEntry.findMany({
    where: { decision: 'Awarded', applicationId: { in: ids } },
    include: {
      application: { select: { referenceNumber: true } },
      list: { select: { id: true, schoolYear: true, semester: true, status: true, program: { select: { name: true } } } },
    },
    orderBy: { decidedAt: 'desc' },
  });
  const awards = awardEntries.map((e: (typeof awardEntries)[number]) => ({
    listId: e.list.id,
    programName: e.list.program.name,
    schoolYear: e.list.schoolYear,
    semester: e.list.semester,
    listStatus: e.list.status,
    referenceNumber: e.application.referenceNumber,
    isCurrentApplication: e.applicationId === app.id,
    decidedAt: e.decidedAt,
  }));

  return { records, awards };
};
