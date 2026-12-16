import type { PrismaClient } from '@prisma/client';

/** The two programs from the assessment's demo (P1-9). Rename in Decision Support > Scholarship Programs if needed. */
export const SCHOLARSHIP_PROGRAMS = [
  {
    name: 'Coronel Scholarship',
    previousName: 'Sponsored PWD Scholarship (placeholder name)',
    sponsor: null,
    description: 'Need-based grant for students with disabilities.',
    slots: 5,
    criteria: { prioritySectors: ['pwd'], priorityMatchMode: 'any' },
    weights: { gwa: 0.35, income: 0.35, sector: 0.2, household: 0.1 },
    targetSectors: ['pwd'],
  },
  {
    name: 'Academic Merit Scholarship',
    previousName: 'Academic Merit Scholarship (placeholder name)',
    sponsor: 'ZPPSU Scholarship Office',
    description: 'Merit-focused grant: grades weigh the most, financial need second.',
    slots: 3,
    criteria: {},
    weights: { gwa: 0.6, income: 0.2, sector: 0.1, household: 0.1 },
    targetSectors: [],
  },
] as const;

/**
 * Creates the programs, renaming the old "(placeholder name)" rows instead of duplicating them.
 * reset=false keeps whatever an admin changed (normal seed); reset=true restores the demo settings.
 */
export const ensureScholarshipPrograms = async (prisma: PrismaClient, { reset }: { reset: boolean }) => {
  const ids: Record<string, number> = {};
  for (const { previousName, ...program } of SCHOLARSHIP_PROGRAMS) {
    const [current, placeholder] = await Promise.all([
      prisma.scholarshipProgram.findUnique({ where: { name: program.name } }),
      prisma.scholarshipProgram.findUnique({ where: { name: previousName } }),
    ]);
    if (!current && placeholder) {
      await prisma.scholarshipProgram.update({ where: { id: placeholder.id }, data: { name: program.name } });
    }
    const data = { ...program, criteria: { ...program.criteria }, weights: { ...program.weights }, targetSectors: [...program.targetSectors] };
    const saved = await prisma.scholarshipProgram.upsert({
      where: { name: program.name },
      update: reset ? { ...data, isActive: true } : {},
      create: data,
    });
    ids[program.name] = saved.id;
  }
  return ids;
};
