/**
 * Sends an already-built email through the Gmail API over HTTPS (port 443), for hosts that block SMTP ports
 * (Render's free plan). Used only when GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN are set;
 * otherwise emailService.ts sends over SMTP as before. See docs/email-notifications.md.
 */

export const gmailApiConfigured = (): boolean =>
  Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN);

/** Gmail's `raw` field: the whole MIME message in URL-safe base64 without padding. */
export const toBase64Url = (message: Buffer): string =>
  message.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

let cachedToken: { value: string; expiresAt: number } | null = null;

const failure = async (what: string, res: Response): Promise<Error> =>
  new Error(`${what} failed (${res.status}): ${(await res.text()).slice(0, 300)}`);

const getAccessToken = async (): Promise<string> => {
  if (cachedToken && Date.now() < cachedToken.expiresAt) return cachedToken.value;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: process.env.GMAIL_CLIENT_ID ?? '',
      client_secret: process.env.GMAIL_CLIENT_SECRET ?? '',
      refresh_token: process.env.GMAIL_REFRESH_TOKEN ?? '',
    }),
  });
  if (!res.ok) throw await failure('Gmail sign-in (refresh token)', res);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  // Renew a minute early so a token never expires mid-send
  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
  return data.access_token;
};

export const sendRawViaGmailApi = async (message: Buffer): Promise<void> => {
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getAccessToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: toBase64Url(message) }),
  });
  if (!res.ok) throw await failure('Gmail API send', res);
};
