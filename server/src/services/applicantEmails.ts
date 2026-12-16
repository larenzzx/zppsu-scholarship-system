/** Which applicant gets which email: rejection on status change, awarded / not chosen when a list is finalized. */
import type { Application } from '@prisma/client';
import prisma from '../config/db';
import { normalizeApplicantRow, type RawApplicationRecord } from './criteriaNormalizer';
import { awardedEmail, notAwardedEmail, rejectedEmail } from './emailTemplates';
import { sendEmail, type SendResult } from './emailService';

const recipientOf = (app: Application) => {
  const row = normalizeApplicantRow(app as unknown as RawApplicationRecord);
  return { email: row.emailAddress, name: [row.givenName, row.lastName].filter(Boolean).join(' ') || 'Applicant' };
};

export const describeResult = (r: SendResult) => (r.detail ? `${r.status}: ${r.detail}` : r.status);

export const notifyRejected = (app: Application, reason: string): Promise<SendResult> => {
  const { email, name } = recipientOf(app);
  return sendEmail(
    email,
    rejectedEmail({ name, referenceNumber: app.referenceNumber, schoolYear: app.schoolYear, semester: app.semester, reason })
  );
};

/** Emails every Awarded and Not Awarded entry of a list (Pending gets nothing); returns a one-line summary. */
export const notifyListResults = async (listId: number): Promise<string> => {
  const list = await prisma.generatedList.findUniqueOrThrow({
    where: { id: listId },
    include: {
      program: { select: { name: true } },
      entries: { where: { decision: { in: ['Awarded', 'Not Awarded'] } }, include: { application: true }, orderBy: { rank: 'asc' } },
    },
  });

  const counts: Record<string, number> = {};
  const problems: string[] = [];
  for (const entry of list.entries) {
    const { email, name } = recipientOf(entry.application);
    const details = {
      name,
      referenceNumber: entry.application.referenceNumber,
      programName: list.program.name,
      schoolYear: list.schoolYear,
      semester: list.semester,
    };
    // One at a time over the pooled connection, so a large list does not trip Gmail's rate limits
    const result = await sendEmail(email, entry.decision === 'Awarded' ? awardedEmail(details) : notAwardedEmail(details));
    const key = `${entry.decision} ${result.status}`;
    counts[key] = (counts[key] ?? 0) + 1;
    if (result.status !== 'sent') problems.push(`${details.referenceNumber} ${describeResult(result)}`);
  }

  const summary = Object.entries(counts).map(([k, n]) => `${k}: ${n}`).join(', ') || 'No Awarded or Not Awarded entries';
  return problems.length ? `${summary} | ${problems.slice(0, 10).join('; ')}${problems.length > 10 ? '; …' : ''}` : summary;
};
