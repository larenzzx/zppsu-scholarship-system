/**
 * Guards POST /api/applications before the controller runs: parses the upload with the file rules from
 * uploadMiddleware.ts, checks each file's real content, and checks the key required fields.
 * Every refusal is a 400 with a readable message, and any stored temp files are removed.
 */
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import { z } from 'zod';
import { MAX_UPLOAD_BYTES, UploadRejectedError, upload } from './uploadMiddleware';

// First bytes of each allowed type, so a renamed .exe with an image/png header is still refused
const SIGNATURES: Record<string, readonly number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d], // %PDF-
};

const firstBytes = (file: Express.Multer.File): Buffer => {
  if (file.buffer) return file.buffer.subarray(0, 8);
  const head = Buffer.alloc(8);
  const fd = fs.openSync(file.path, 'r');
  try {
    const read = fs.readSync(fd, head, 0, 8, 0);
    return head.subarray(0, read);
  } finally {
    fs.closeSync(fd);
  }
};

export const contentMatchesType = (file: Express.Multer.File): boolean => {
  const signature = SIGNATURES[file.mimetype];
  if (!signature) return false;
  const head = firstBytes(file);
  return signature.every((byte, i) => head[i] === byte);
};

const text = (label: string, max: number) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `${label} is too long`);
const accepted = (label: string) => z.literal('true', { error: `${label} must be accepted` });

/** The fields every submission must carry; the full form rules stay in the client schema. */
export const submissionSchema = z.object({
  studentId: text('Student ID', 25),
  lastName: text('Last name', 100),
  givenName: text('First name', 100),
  birthdate: z
    .string({ error: 'Birthdate is required' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Birthdate must be a date (YYYY-MM-DD)')
    .refine((d) => !Number.isNaN(Date.parse(d)) && Date.parse(d) < Date.now(), 'Birthdate must be a real past date'),
  college: text('College', 150),
  course: text('Course', 200),
  emailAddress: z.email('Email address is not valid'),
  certifyTrue: accepted('The certification that the information is true'),
  certifyAuthentic: accepted('The certification that the documents are authentic'),
  dataPrivacyConsent: accepted('The Data Privacy Consent'),
});

const removeTempFiles = (files: Express.Multer.File[]) => {
  for (const f of files) if (f.path) fs.promises.unlink(f.path).catch(() => undefined);
};

const reject = (res: Response, message: string, files: Express.Multer.File[] = [], errors?: unknown) => {
  removeTempFiles(files);
  res.status(400).json({ success: false, message, ...(errors ? { errors } : {}) });
};

const uploadAny = upload.any();

export const acceptApplicationSubmission = (req: Request, res: Response, next: NextFunction) => {
  uploadAny(req, res, (err?: unknown) => {
    // multer removes the files it already stored when it fails part-way
    if (err instanceof UploadRejectedError) return reject(res, err.message);
    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? `A file is larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB. Upload a smaller photo or PDF.`
          : err.code === 'LIMIT_FILE_COUNT'
            ? 'Too many files in one application.'
            : `Upload refused: ${err.message}.`;
      return reject(res, message);
    }
    if (err) return next(err);

    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const fake = files.find((f) => !contentMatchesType(f));
    if (fake) return reject(res, `"${fake.originalname}" is not a real JPG, PNG or PDF file.`, files);

    const parsed = submissionSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const errors = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return reject(res, errors[0]?.message ?? 'Some required fields are missing.', files, errors);
    }
    next();
  });
};
