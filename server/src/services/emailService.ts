/**
 * Sends applicant emails over SMTP (Gmail App Password by default). Never throws: an email problem must not
 * block or undo the status change or finalize that triggered it. See docs/email-notifications.md.
 */
import nodemailer, { type Transporter } from 'nodemailer';
import { z } from 'zod';
import type { EmailContent } from './emailTemplates';
import { gmailApiConfigured, sendRawViaGmailApi } from './gmailApi';

export interface SendResult {
  readonly status: 'sent' | 'skipped' | 'failed';
  readonly detail?: string;
}

// Reserved domains (RFC 2606/6761) used by seed and demo data; mail to them would only bounce
const RESERVED_DOMAIN = /@(?:[\w-]+\.)*example\.(?:com|net|org)$|\.(?:test|invalid|example|localhost)$/i;

let transporter: Transporter | null = null;

const getTransporter = (): Transporter => {
  if (!transporter && gmailApiConfigured()) {
    // Gmail API mode: nodemailer only builds the message; sendRawViaGmailApi delivers it over HTTPS
    transporter = nodemailer.createTransport({ streamTransport: true, buffer: true });
  }
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 465;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      pool: true, // one connection for a whole list's results, gentler on Gmail's rate limits
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
};

/** Why an email would not be sent to this address, or null when it can be sent. */
export const skipReason = (to: string | null | undefined): string | null => {
  if (process.env.NODE_ENV === 'test') return 'test environment';
  if (!process.env.SMTP_USER || !(process.env.SMTP_PASS || gmailApiConfigured())) {
    return 'email not configured (SMTP_USER with SMTP_PASS or the GMAIL_* API settings)';
  }
  const address = (to ?? '').trim();
  if (!address) return 'no email address';
  if (!z.email().safeParse(address).success) return `invalid email address "${address}"`;
  if (RESERVED_DOMAIN.test(address)) return `reserved test address ${address}`;
  return null;
};

export const sendEmail = async (to: string | null | undefined, content: EmailContent): Promise<SendResult> => {
  const reason = skipReason(to);
  if (reason) return { status: 'skipped', detail: reason };

  const recipient = (to as string).trim();
  // shortcut: MAIL_REDIRECT_TO sends everything to one inbox for rehearsals; leave it unset in real use
  const redirect = process.env.MAIL_REDIRECT_TO?.trim();
  try {
    const info = await getTransporter().sendMail({
      from: process.env.MAIL_FROM || `"ZPPSU Scholarship Office" <${process.env.SMTP_USER}>`,
      to: redirect || recipient,
      subject: redirect ? `[to: ${recipient}] ${content.subject}` : content.subject,
      text: content.text,
      html: content.html,
    });
    if (gmailApiConfigured()) await sendRawViaGmailApi(info.message as Buffer);
    return { status: 'sent', detail: redirect ? `redirected to ${redirect}` : undefined };
  } catch (error) {
    console.error(`Email to ${recipient} failed:`, error);
    return { status: 'failed', detail: error instanceof Error ? error.message : String(error) };
  }
};
