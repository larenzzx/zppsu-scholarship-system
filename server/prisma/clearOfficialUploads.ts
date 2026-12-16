import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clearOfficialUploads() {
  const [uploadCount, recordCount, flagCount] = await Promise.all([
    prisma.officialRecordUpload.count(),
    prisma.officialScholarRecord.count(),
    prisma.flaggedApplication.count(),
  ]);

  console.log(
    `Found ${uploadCount} upload(s), ${recordCount} official scholar record(s), and ${flagCount} duplicate flag(s).`
  );

  // Deleting uploads cascades to OfficialScholarRecord and FlaggedApplication
  await prisma.officialRecordUpload.deleteMany({});

  // Reset previously duplicate-held Flagged applications back to Pending so fresh uploads can detect them live
  const reset = await prisma.application.updateMany({
    where: {
      status: 'Flagged',
      remarks: { contains: 'Duplicate hold' },
    },
    data: {
      status: 'Pending',
      remarks: null,
    },
  });

  console.log(
    `Cleared all official masterlist uploads & records. Reset ${reset.count} duplicate-held application(s) to Pending for fresh upload testing.`
  );
}

clearOfficialUploads()
  .catch((err) => {
    console.error('Failed to clear official uploads:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
