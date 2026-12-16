import assert from 'node:assert/strict';
import { awardedEmail, notAwardedEmail, rejectedEmail } from '../services/emailTemplates';
import { sendEmail, skipReason } from '../services/emailService';
import { toBase64Url } from '../services/gmailApi';

const base = { name: 'Rohaina Abubakar', referenceNumber: 'APP-2026-1234', schoolYear: '2026-2027', semester: '1st' };

// Configured SMTP for the skip-rule checks; nothing is sent because every case below is skipped before connecting
const withSmtp = (fn: () => void | Promise<void>) => async () => {
  const saved = { ...process.env };
  Object.assign(process.env, { NODE_ENV: 'development', SMTP_USER: 'office@gmail.com', SMTP_PASS: 'app-password' });
  try {
    await fn();
  } finally {
    process.env = saved;
  }
};

const cases: Array<[string, () => void | Promise<void>]> = [
  ['rejected email carries name, reference, cycle and reason', () => {
    const e = rejectedEmail({ ...base, reason: 'Incomplete documents' });
    assert.match(e.subject, /APP-2026-1234/);
    for (const part of ['Dear Rohaina Abubakar', 'not approved', 'SY 2026-2027, 1st Semester', 'Reason: Incomplete documents', 'APP-2026-1234']) {
      assert.ok(e.text.includes(part), `text should include "${part}"`);
    }
  }],
  ['awarded and not-awarded emails name the program', () => {
    const d = { ...base, programName: 'Coronel Scholarship' };
    assert.match(awardedEmail(d).subject, /Congratulations.*Coronel Scholarship/);
    assert.match(awardedEmail(d).text, /chosen as a scholar of the Coronel Scholarship/);
    assert.match(notAwardedEmail(d).text, /Unfortunately, you were not chosen/);
    assert.doesNotMatch(notAwardedEmail(d).text, /Congratulations/);
  }],
  ['HTML escapes values typed by admins', () => {
    const e = rejectedEmail({ ...base, reason: '<script>alert(1)</script> & more' });
    assert.ok(!e.html.includes('<script>'));
    assert.ok(e.html.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; more'));
  }],
  ['nothing is sent while SMTP is not configured', async () => {
    const saved = { ...process.env };
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    process.env.NODE_ENV = 'development';
    try {
      const r = await sendEmail('student@gmail.com', rejectedEmail({ ...base, reason: 'x' }));
      assert.equal(r.status, 'skipped');
      assert.match(r.detail ?? '', /not configured/);
    } finally {
      process.env = saved;
    }
  }],
  ['Gmail API settings count as configured without SMTP_PASS, and the raw message is URL-safe base64', async () => {
    const saved = { ...process.env };
    delete process.env.SMTP_PASS;
    Object.assign(process.env, {
      NODE_ENV: 'development', SMTP_USER: 'office@gmail.com',
      GMAIL_CLIENT_ID: 'id', GMAIL_CLIENT_SECRET: 'secret', GMAIL_REFRESH_TOKEN: 'token',
    });
    try {
      assert.equal(skipReason('student@gmail.com'), null);
      delete process.env.GMAIL_REFRESH_TOKEN;
      assert.match(skipReason('student@gmail.com') ?? '', /not configured/);
      assert.equal(toBase64Url(Buffer.from([0xfb, 0xff, 0xfe])), '-__-');
    } finally {
      process.env = saved;
    }
  }],
  ['skips test runs, missing, invalid and reserved addresses', withSmtp(() => {
    assert.match(skipReason('') ?? '', /no email address/);
    assert.match(skipReason(undefined) ?? '', /no email address/);
    assert.match(skipReason('not-an-email') ?? '', /invalid/);
    assert.match(skipReason('rohaina.abubakar@example.com') ?? '', /reserved/);
    assert.match(skipReason('someone@school.test') ?? '', /reserved/);
    assert.equal(skipReason('student@gmail.com'), null);
    process.env.NODE_ENV = 'test';
    assert.match(skipReason('student@gmail.com') ?? '', /test environment/);
  })],
];

(async () => {
  let passed = 0;
  for (const [name, fn] of cases) {
    try {
      await fn();
      console.log(`PASS  ${name}`);
      passed += 1;
    } catch (error) {
      console.error(`FAIL  ${name}`);
      console.error(error);
      process.exitCode = 1;
    }
  }
  console.log(`\n${passed}/${cases.length} applicant email tests passed.`);
})();
