import { Request, Response } from 'express';
import { z } from 'zod';
import { createAuditLog } from './auditController';
import { isSafeFileRef, localFilePath, signedFileUrl } from '../services/applicantFiles';

const paramsSchema = z
  .object({ ref: z.string(), name: z.string() })
  .refine((p) => isSafeFileRef(p.ref, p.name), 'Invalid file reference.');

/** GET /api/files/:ref/:name (admin only): streams a local file, or redirects to a 60-second signed link. */
export const getApplicantFile = async (req: Request, res: Response): Promise<void> => {
  const parsed = paramsSchema.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: 'Invalid file reference.' });
    return;
  }
  const { ref, name } = parsed.data;
  try {
    const local = localFilePath(ref, name);
    const signed = local ? null : await signedFileUrl(ref, name);
    if (!local && !signed) {
      res.status(404).json({ success: false, message: 'File not found.' });
      return;
    }
    // The signature shows on every visit to the review page; only document views are worth an audit row
    if (req.user && !name.includes('_digitalSignature')) {
      await createAuditLog(req.user.userId, req.user.role, 'DOC_VIEW', ref, name, req);
    }
    res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    if (local) res.sendFile(local);
    else res.redirect(302, signed!);
  } catch (error) {
    console.error('Error serving applicant file:', error);
    res.status(500).json({ success: false, message: 'Could not open the file.' });
  }
};
