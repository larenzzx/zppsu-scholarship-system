import crypto from 'node:crypto';
import fs from 'node:fs';
import prisma from '../config/db';

export interface ParsedMasterlistRecord {
  firstName: string;
  lastName: string;
  middleName?: string;
  scholarshipProgram: string;
  listReference?: string;
  studentId?: string;
  rawData?: Record<string, unknown>;
}

export interface DuplicateCheckResult {
  readonly isDuplicate: boolean;
  readonly reason?: string;
}

export const computeFileSha256 = (filePath: string): string => {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
};

const normalizeRecordKey = (r: {
  lastName?: string | null;
  firstName?: string | null;
  listReference?: string | null;
}): string =>
  `${(r.lastName ?? '').trim().toLowerCase()}|${(r.firstName ?? '').trim().toLowerCase()}|${(r.listReference ?? '').trim().toLowerCase()}`;

/**
 * 3-layer duplicate guard preventing redundant masterlist uploads:
 * 1. Exact SHA-256 content hash match (catches renamed identical files)
 * 2. Exact filename + record count match (catches legacy uploads without hash)
 * 3. >= 90% overlap of parsed (lastName, firstName, listReference) tuples
 */
export const detectDuplicateUpload = async (
  fileName: string,
  fileHash: string,
  parsedRecords: ReadonlyArray<ParsedMasterlistRecord>
): Promise<DuplicateCheckResult> => {
  const existingUploads = await prisma.officialRecordUpload.findMany({
    orderBy: { uploadDate: 'desc' },
    include: {
      records: {
        take: 1,
        orderBy: { id: 'asc' },
        select: { rawData: true },
      },
    },
  });

  const normalizedIncomingName = fileName.trim().toLowerCase();

  for (const upload of existingUploads) {
    const firstRaw = upload.records[0]?.rawData as Record<string, unknown> | null | undefined;
    const storedHash = typeof firstRaw?.fileHash === 'string' ? firstRaw.fileHash : null;
    const dateLabel = upload.uploadDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    if (storedHash && storedHash === fileHash) {
      return {
        isDuplicate: true,
        reason: `Duplicate file rejected: this exact file was already uploaded as "${upload.fileName}" on ${dateLabel} (${upload.recordCount.toLocaleString()} records). Delete the previous upload first if you want to re-upload.`,
      };
    }

    if (
      upload.fileName.trim().toLowerCase() === normalizedIncomingName &&
      upload.recordCount === parsedRecords.length
    ) {
      return {
        isDuplicate: true,
        reason: `Duplicate file rejected: "${upload.fileName}" with ${upload.recordCount.toLocaleString()} records was already uploaded on ${dateLabel}.`,
      };
    }
  }

  // Layer 3: Record-level overlap check (catches re-saved Excel/CSV copies with identical rows)
  if (existingUploads.length > 0 && parsedRecords.length > 0) {
    const existingRecords = await prisma.officialScholarRecord.findMany({
      select: { lastName: true, firstName: true, listReference: true },
    });
    const existingSet = new Set(existingRecords.map(normalizeRecordKey));
    let overlap = 0;
    for (const rec of parsedRecords) {
      if (existingSet.has(normalizeRecordKey(rec))) overlap++;
    }
    const overlapRatio = overlap / parsedRecords.length;
    if (overlapRatio >= 0.9) {
      const pct = Math.round(overlapRatio * 100);
      return {
        isDuplicate: true,
        reason: `Duplicate data rejected: ${pct}% (${overlap.toLocaleString()} of ${parsedRecords.length.toLocaleString()}) of the records in this file already exist in your uploaded masterlists.`,
      };
    }
  }

  return { isDuplicate: false };
};

export const getEnrichedUploadHistory = async () => {
  const uploads = await prisma.officialRecordUpload.findMany({
    orderBy: { uploadDate: 'desc' },
    include: {
      records: {
        take: 1,
        orderBy: { id: 'asc' },
        select: { scholarshipProgram: true, rawData: true },
      },
    },
  });

  const flagCountsRaw = await prisma.flaggedApplication.findMany({
    where: { isResolved: false },
    select: { officialRecord: { select: { uploadId: true } } },
  });

  const flaggedByUpload = new Map<number, number>();
  for (const row of flagCountsRaw) {
    const uid = row.officialRecord.uploadId;
    flaggedByUpload.set(uid, (flaggedByUpload.get(uid) ?? 0) + 1);
  }

  return uploads.map((u) => {
    const first = u.records[0];
    const raw = (first?.rawData as Record<string, unknown> | null | undefined) ?? null;
    const hash = typeof raw?.fileHash === 'string' ? raw.fileHash.slice(0, 10) : null;
    return {
      id: u.id,
      fileName: u.fileName,
      uploadDate: u.uploadDate,
      recordCount: u.recordCount,
      programName: first?.scholarshipProgram || 'Official List',
      flaggedCount: flaggedByUpload.get(u.id) ?? 0,
      fileHashShort: hash,
    };
  });
};

export const getPaginatedUploadRecords = async (
  uploadId: number,
  page: number,
  limit: number,
  search: string,
  filter: 'all' | 'flagged' | 'clear' = 'all'
) => {
  const upload = await prisma.officialRecordUpload.findUnique({
    where: { id: uploadId },
    include: {
      records: {
        take: 1,
        orderBy: { id: 'asc' },
        select: { scholarshipProgram: true, rawData: true },
      },
    },
  });
  if (!upload) return null;

  const trimmed = search.trim();
  const whereClause = {
    uploadId,
    ...(filter === 'flagged'
      ? { flags: { some: { isResolved: false } } }
      : filter === 'clear'
        ? { flags: { none: { isResolved: false } } }
        : {}),
    ...(trimmed
      ? {
          OR: [
            { lastName: { contains: trimmed, mode: 'insensitive' as const } },
            { firstName: { contains: trimmed, mode: 'insensitive' as const } },
            { middleName: { contains: trimmed, mode: 'insensitive' as const } },
            { listReference: { contains: trimmed, mode: 'insensitive' as const } },
            { studentId: { contains: trimmed, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const safeLimit = Math.min(Math.max(limit, 5), 50);
  const safePage = Math.max(page, 1);

  const [total, records, unresolvedFlagCount] = await Promise.all([
    prisma.officialScholarRecord.count({ where: whereClause }),
    prisma.officialScholarRecord.findMany({
      where: whereClause,
      orderBy: { id: 'asc' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      include: {
        flags: {
          where: { isResolved: false },
          include: {
            application: {
              select: { id: true, referenceNumber: true, givenName: true, lastName: true },
            },
          },
        },
      },
    }),
    prisma.flaggedApplication.count({
      where: { isResolved: false, officialRecord: { uploadId } },
    }),
  ]);

  const first = upload.records[0];
  const raw = (first?.rawData as Record<string, unknown> | null | undefined) ?? null;

  return {
    upload: {
      id: upload.id,
      fileName: upload.fileName,
      uploadDate: upload.uploadDate,
      recordCount: upload.recordCount,
      programName: first?.scholarshipProgram || 'Official List',
      flaggedCount: unresolvedFlagCount,
      fileHashShort: typeof raw?.fileHash === 'string' ? raw.fileHash.slice(0, 10) : null,
    },
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    records: records.map((r) => ({
      id: r.id,
      lastName: r.lastName,
      firstName: r.firstName,
      middleName: r.middleName || '',
      scholarshipProgram: r.scholarshipProgram,
      listReference: r.listReference || '',
      studentId: r.studentId || '',
      matchedApplications: r.flags.map((f) => ({
        id: f.application.id,
        referenceNumber: f.application.referenceNumber,
        fullName: `${f.application.givenName} ${f.application.lastName}`.trim(),
      })),
    })),
  };
};
