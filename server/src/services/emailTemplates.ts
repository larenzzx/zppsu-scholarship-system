/**
 * Applicant notification emails: rejection (status change) and list results (on finalize).
 * Pure functions, so they can be tested without sending anything.
 */
import { semesterLabel } from './schoolCycle';

export interface EmailContent {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

interface BaseDetails {
  readonly name: string;
  readonly referenceNumber: string;
  readonly schoolYear: string;
  readonly semester: string;
}

export interface RejectedDetails extends BaseDetails {
  readonly reason: string;
}

export interface ListResultDetails extends BaseDetails {
  readonly programName: string;
}

const OFFICE = 'ZPPSU Scholarship Office';

export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

const cycleText = (d: BaseDetails) => `SY ${d.schoolYear}, ${semesterLabel(d.semester)}`;

/** Paragraphs become the plain-text body and a simple inline-styled HTML body; every value is escaped. */
const compose = (subject: string, d: BaseDetails, paragraphs: string[]): EmailContent => {
  const greeting = `Dear ${d.name},`;
  const footer = `Reference number: ${d.referenceNumber}\n\n${OFFICE}\nZamboanga Peninsula Polytechnic State University\n\nThis is an automated message. Please do not reply to this email.`;
  const text = [greeting, ...paragraphs, footer].join('\n\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#1f2937;max-width:560px">
<p style="font-weight:bold;color:#7a0019;margin:0 0 16px">${OFFICE}</p>
<p>${escapeHtml(greeting)}</p>
${paragraphs.map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('\n')}
<p style="margin-top:24px;font-size:12px;color:#6b7280">Reference number: <strong>${escapeHtml(d.referenceNumber)}</strong><br>
${OFFICE}, Zamboanga Peninsula Polytechnic State University<br>This is an automated message. Please do not reply to this email.</p>
</div>`;
  return { subject, text, html };
};

export const rejectedEmail = (d: RejectedDetails): EmailContent =>
  compose(`Update on your ZPPSU scholarship application (${d.referenceNumber})`, d, [
    `Thank you for applying for a scholarship for ${cycleText(d)}. After review, we regret to inform you that your application was not approved.`,
    `Reason: ${d.reason.trim() || 'Not specified.'}`,
    'If you have questions, please visit the Scholarship Office. You are welcome to apply again in a future application period.',
  ]);

export const awardedEmail = (d: ListResultDetails): EmailContent =>
  compose(`Congratulations! You have been awarded the ${d.programName}`, d, [
    `Congratulations! We are pleased to inform you that you have been chosen as a scholar of the ${d.programName} for ${cycleText(d)}.`,
    'Please wait for further instructions from the Scholarship Office about the next steps, and bring a valid school ID when you visit the office.',
  ]);

export const notAwardedEmail = (d: ListResultDetails): EmailContent =>
  compose(`Result of your ${d.programName} application`, d, [
    `Thank you for your interest in the ${d.programName} for ${cycleText(d)}. Unfortunately, you were not chosen as a scholar this time. The number of slots was limited and many qualified students applied.`,
    'We encourage you to apply again in the next application period.',
  ]);
