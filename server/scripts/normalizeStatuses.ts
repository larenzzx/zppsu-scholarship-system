/**
 * One-time, idempotent cleanup of legacy application status aliases.
 * Run with: npm run normalize:statuses
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ALIASES: ReadonlyArray<{ readonly from: string; readonly to: string }> = [
  { from: 'Pending Review', to: 'Pending' },
  { from: 'Accepted', to: 'Approved' },
];

async function main() {
  for (const { from, to } of ALIASES) {
    const { count } = await prisma.application.updateMany({
      where: { status: from },
      data: { status: to },
    });
    console.log(`"${from}" -> "${to}": ${count} application(s) updated`);
  }

  const remaining = await prisma.application.groupBy({ by: ['status'], _count: { _all: true } });
  console.log('Current status counts:');
  for (const row of remaining) console.log(`  ${row.status}: ${row._count._all}`);
}

main()
  .catch((error) => {
    console.error('Status normalization failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
