# Applicant email notifications

The system emails applicants about two outcomes:

| When | Who gets an email | What it says |
| --- | --- | --- |
| An admin **rejects** an application (Applications → review → Reject) | That applicant | Their application was not approved this cycle, with the **reason the admin typed** |
| An admin **finalizes** a generated list (Generated Lists → open list → Finalize) | Every entry marked **Awarded** | "Congratulations! You have been awarded the <program>" for that school year and semester |
| | Every entry marked **Not Awarded** | "Unfortunately, you were not chosen" for that program and cycle |

There's no email for **Eligible** ("Approved"), which only means the application passed review, or for **Pending** entries in a finalized list.
Each applicant is emailed at most once per event:
- saving a rejection again does not resend it;
- a list can only be finalized once.

Emails go out **after** the action is saved. If sending fails, the rejection or finalize still stands, and the failure is recorded in the Audit Logs.

## Setup with a Gmail account (step by step)

The system signs in to a Gmail account with an **App Password**, a separate 16-character password that only lets the system send mail. The account's normal password is never put in the system.

Use a temporary Gmail account until the defense. After the defense, the client switches to their own account (Part D below).

### Part A: create the Gmail account (skip if you already have one)

1. Open **https://accounts.google.com/signup** in a browser. A private or incognito window keeps it apart from your own account.
2. Enter a first and last name, for example *ZPPSU* *Scholarship Office*. Click **Next**.
3. Enter a birthday and gender, then click **Next**. The birthday must make the account holder 18 or older.
4. Choose **Create your own Gmail address**, for example `zppsu.scholarship.test@gmail.com`, then **Next**.
5. Create a strong password and keep it somewhere safe. It's the account password, not the one the system uses.
6. When asked, verify with a **phone number**. 2-Step Verification in Part B needs one anyway.
7. Add a recovery email if you like, review, and click **I agree**. Gmail opens.

### Part B: turn on 2-Step Verification (required for App Passwords)

1. Signed in to that account, open **https://myaccount.google.com/security**.
2. Under **How you sign in to Google**, click **2-Step Verification**.
3. Click **Turn on 2-Step Verification**. Google may ask for the account password again.
4. Add or confirm the phone number, choose **Text message**, enter the code Google sends, and finish.
5. Back on the Security page, **2-Step Verification** should say **On**.

### Part C: create the App Password and connect the system

1. Open **https://myaccount.google.com/apppasswords**. You can also type "App passwords" into the search bar at the top of your Google Account page. The menu often doesn't show it.
2. Sign in again if asked. Under **App name**, type `ZPPSU Scholarship System` and click **Create**.
3. Google shows a **16-letter password** in four groups, like `abcd efgh ijkl mnop`. **Copy it now**: Google shows it only once. If you lose it, delete it and create a new one.
4. Open `server/.env` in VS Code and add these lines at the bottom. Use your own account, and the App Password **without spaces**:

   ```env
   SMTP_USER=zppsu.scholarship.test@gmail.com
   SMTP_PASS=abcdefghijklmnop
   MAIL_FROM="ZPPSU Scholarship Office <zppsu.scholarship.test@gmail.com>"
   ```

   - `MAIL_FROM` must use the same address as `SMTP_USER`. Gmail replaces any other address.
   - Keep the quotes around `MAIL_FROM`.
5. Save `.env`, then restart the server: stop `npm run dev` in the `server` terminal with **Ctrl+C** and start it again.
6. Never commit `.env` or share the App Password in chat or screenshots. `.env` is already ignored by git.

**If "App passwords" says *The setting you are looking for is not available for your account*:**
- check that 2-Step Verification is **On** (Part B);
- the account must be a normal `@gmail.com` account, not a school or work account (`@zppsu.edu.ph` accounts are managed by the university's IT, which may block App Passwords);
- the account must not be in Google's Advanced Protection Program.

**Brand-new Gmail accounts** send fewer emails at first. The first few may land in **Spam**: open one, click **Not spam**, and tell testers to check that folder.

### Part E: test it yourself in the app

Use an inbox you can open, such as your own Gmail. Submit two test applications.

1. **Rejected email:** go to `/apply` and submit application #1 with your own email address. As admin, go to **Applications**, open it, click **Reject**, type a reason and confirm. Within a minute your inbox gets *"Update on your ZPPSU scholarship application (APP-…)"* with that reason.
2. **Awarded email:**
   - submit application #2 with your email, and set it to **Eligible**;
   - in **Decision Support → Step 3**, choose a program whose criteria it meets, then **Save & Generate List** for the current term;
   - open the list, set your applicant to **Awarded** (and others to Awarded or Not Awarded), then **Finalize**.

   You get *"Congratulations! You have been awarded the …"*. Anyone set to Not Awarded who has a real email gets the *"not chosen"* email.
3. **Check the log:** open **Audit Logs** and find `EMAIL_REJECTED` (it should say `sent`) and `LIST_EMAILS` (it should say `Awarded sent: 1, …`). If it says `failed: Invalid login`, the App Password or `SMTP_USER` is wrong: redo Part C and restart the server.

### Part D: handing over to the client after the defense

1. The client creates their own Gmail account, or uses the office's existing one. They do Parts B and C on **their** account. They keep their App Password; your team never needs to see it.
2. In `server/.env` on the client's server, they replace `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM` with their account, remove `MAIL_REDIRECT_TO` if it's there, and restart the server.
3. Your team then revokes the temporary App Password (https://myaccount.google.com/apppasswords → trash icon) or deletes the temporary account. Changing the account's password also cancels all its App Passwords.
4. No code changes are needed. Applicants simply start receiving mail from the new address.

### Using a different mail server

To use the university's mail server instead of Gmail, also set `SMTP_HOST` and `SMTP_PORT`, with the values from the university IT. Port 465 uses SSL; other ports use STARTTLS.

Without `SMTP_USER` and `SMTP_PASS` (or the Gmail API settings below), email is **off**: everything else works, and the Audit Logs show `skipped: email not configured`.

### Hosted on a server that blocks SMTP (Render free plan): the Gmail API

Render's free plan blocks the SMTP ports (25, 465, 587), so the App Password setup cannot send from there. The server can send through the **Gmail API** over HTTPS instead: the same Gmail account sends the same emails. It is used only when all three `GMAIL_*` settings are set (`services/gmailApi.ts`); otherwise SMTP works as above, so a local setup does not change.

Do this once, signed in to the Gmail account that sends the emails:

1. **Google Cloud project:** open https://console.cloud.google.com, accept the terms (no billing account is needed) and create a project, for example `ZPPSU Email`.
2. **Gmail API:** APIs & Services → **Library** → search **Gmail API** → **Enable**.
3. **Consent screen:** **Google Auth Platform** → **Get started**. App name `ZPPSU Scholarship System`, support email = this Gmail, Audience **External**, contact email = this Gmail, agree, **Create**.
4. **Publish it:** **Audience** → **Publish app** → confirm, so the status is **In production**. In *Testing*, Google expires the refresh token after 7 days and email silently stops.
5. **OAuth client:** **Clients** → **Create client** → type **Web application**, name `ZPPSU server`, **Authorized redirect URIs**: `https://developers.google.com/oauthplayground` → **Create**. Keep the **Client ID** and **Client secret**.
6. **Refresh token:** open https://developers.google.com/oauthplayground. Click the gear (top right), tick **Use your own OAuth credentials** and paste the Client ID and secret. In the left box **Input your own scopes**, type `https://www.googleapis.com/auth/gmail.send` and click **Authorize APIs**. Sign in with the same Gmail; on *Google hasn't verified this app* click **Advanced** → **Go to … (unsafe)** → **Continue**. Back in the Playground, click **Exchange authorization code for tokens** and keep the **Refresh token**.
7. **Server settings** (Render → Environment): `SMTP_USER` = the Gmail address, and `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`. `SMTP_PASS` is not needed. Save and redeploy, then test as in Part E.

If the Audit Logs show `failed: Gmail sign-in (refresh token) failed (400)…invalid_grant`, the token was revoked or expired (for example, the app was still in *Testing*, or access was removed at https://myaccount.google.com/permissions): publish the app and repeat step 6.

## Rehearsing safely

| Setting | Effect |
| --- | --- |
| `MAIL_REDIRECT_TO=your.team@gmail.com` | **Every** email goes to this one inbox instead of the applicant. The subject starts with `[to: original@address]`. Use it for rehearsals and for the development database. **Remove it for real use.** |
| Seeded and demo applicants | Use `@example.com` addresses, which the system never emails |
| Automated tests (`NODE_ENV=test`) | Never send email |

For the defense: submit the live application with **your own email address**, then reject it, or include it in a list and finalize. The email arrives within a minute.

## Where to see what was sent

Admin → **Audit Logs**:
- `EMAIL_REJECTED`: one row per rejection email (`sent`, `skipped: <why>` or `failed: <error>`).
- `LIST_EMAILS`: one row per finalized list, with counts such as `Awarded sent: 3, Not Awarded sent: 14, Not Awarded skipped: 1`. It also lists the applicants who were skipped or failed (for example, no email address).

## Limits

- A regular Gmail account sends about **500 emails a day** (over SMTP or the Gmail API).
- There's no automatic retry. A failed email shows in the Audit Logs; contact that applicant another way.
- Delivery depends on Gmail and the applicant's inbox. Ask applicants to check their spam folder the first time.
- If the applicant typed their email address wrong in the form, the email can't reach them.
