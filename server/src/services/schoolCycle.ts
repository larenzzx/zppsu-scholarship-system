import prisma from '../config/db';

export const SEMESTERS = ['1st', '2nd', 'Summer'] as const;
export type Semester = (typeof SEMESTERS)[number];

export const DEFAULT_CYCLE = { schoolYear: '2026-2027', semester: '1st' as Semester };

/** "2026-2027": second year must be the first plus one. */
export const isValidSchoolYear = (value: string): boolean => {
  const match = /^(\d{4})-(\d{4})$/.exec(value);
  return Boolean(match) && Number(match![2]) === Number(match![1]) + 1;
};

export const semesterLabel = (semester: string): string =>
  semester === 'Summer' ? 'Summer' : `${semester} Semester`;

export const getCurrentCycle = async (): Promise<{ schoolYear: string; semester: string }> => {
  const settings = await prisma.systemSetting.findMany({
    where: { key: { in: ['currentSchoolYear', 'currentSemester'] } },
  });
  const byKey = new Map<string, string>(settings.map((s: { key: string; value: string }) => [s.key, s.value]));
  return {
    schoolYear: byKey.get('currentSchoolYear') ?? DEFAULT_CYCLE.schoolYear,
    semester: byKey.get('currentSemester') ?? DEFAULT_CYCLE.semester,
  };
};

/**
 * Prisma where-clause for ?schoolYear=&semester= on admin lists.
 * Missing -> current cycle (the office normally works on the current term); "all" -> no filter.
 */
export const cycleWhereFromQuery = async (query: Record<string, unknown>) => {
  const current = await getCurrentCycle();
  const pick = (value: unknown, fallback: string) =>
    value === undefined ? fallback : typeof value === 'string' && value !== 'all' ? value : undefined;
  const schoolYear = pick(query.schoolYear, current.schoolYear);
  const semester = pick(query.semester, current.semester);
  return { ...(schoolYear ? { schoolYear } : {}), ...(semester ? { semester } : {}) };
};
