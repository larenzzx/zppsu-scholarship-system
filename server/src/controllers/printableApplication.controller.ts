import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { createAuditLog } from './auditController';
import { withInlineImages } from '../services/applicantFiles';

const printableRequestSchema = z.object({
  referenceNumber: z.string().trim().toUpperCase().regex(/^APP-\d{4}-\d+$/),
  birthdate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const NO_MATCH = 'No application matches that reference number and date of birth.';

/** Pure check so the identity rule is testable: stored birthdate (any ISO form) vs YYYY-MM-DD input. */
export const birthdateMatches = (stored: unknown, input: string): boolean => {
  const day = String(stored ?? '').trim().slice(0, 10);
  return day.length === 10 && day === input;
};

/**
 * POST /api/applications/printable (public, rate limited)
 * The applicant's full form for printing from Track Application, released only when the
 * reference number AND date of birth match (RA 10173: no personal data on a reference number alone).
 */
/** The application whose reference number AND birthdate match the body, or null after answering 400/404. */
const findByIdentity = async (req: Request, res: Response) => {
  const parsed = printableRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: 'Enter your reference number and date of birth.' });
    return null;
  }
  const { referenceNumber, birthdate } = parsed.data;
  const application = await prisma.application.findUnique({ where: { referenceNumber } });
  const storedBirthdate = (application?.personalInfo as { birthdate?: unknown } | null)?.birthdate;
  // Same answer for "no such reference" and "wrong birthdate", so reference numbers can't be probed
  if (!application || !birthdateMatches(storedBirthdate, birthdate)) {
    res.status(404).json({ success: false, message: NO_MATCH });
    return null;
  }
  return application;
};

export const getPrintableApplication = async (req: Request, res: Response): Promise<void> => {
  try {
    const application = await findByIdentity(req, res);
    if (!application) return;
    await createAuditLog(null, 'applicant', 'APP_PRINT', application.referenceNumber, null, req, undefined,
      'Printed from Track Application after date-of-birth check');
    res.json({ success: true, application: await withInlineImages(application) });
  } catch (error) {
    console.error('Error loading printable application:', error);
    res.status(500).json({ success: false, message: 'Could not load the application. Please try again.' });
  }
};

/**
 * POST /api/applications/status (public, rate limited)
 * Check Status: the same reference number + date of birth rule, and only the tracking fields.
 */
export const getApplicationStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const app = await findByIdentity(req, res);
    if (!app) return;
    res.json({
      success: true,
      application: {
        referenceNumber: app.referenceNumber,
        status: app.status,
        createdAt: app.createdAt,
        remarks: app.status === 'Rejected' ? app.remarks : null,
      },
    });
  } catch (error) {
    console.error('Error checking application status:', error);
    res.status(500).json({ success: false, message: 'Could not check the status. Please try again.' });
  }
};
