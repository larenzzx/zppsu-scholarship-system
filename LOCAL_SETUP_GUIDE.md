# Local Setup Guide: ZPPSU Scholarship System

How to install and run the system on a **Windows laptop**, so it can be used and presented locally (for example at the final defense). No internet hosting is needed: the laptop runs everything, and phones on the same Wi-Fi can open it too.

First-time setup takes about **20–30 minutes**. After that, starting the system is one double-click.

---

## Part 1: Install the software (once)

| Software | Where to get it | Notes |
|---|---|---|
| **Node.js** (LTS, version 22 or newer) | https://nodejs.org → download the **LTS** installer | Keep all the default options. |
| **PostgreSQL 17** | https://www.postgresql.org/download/windows/ → "Download the installer" | During setup, **write down the password you choose** for the `postgres` user. Keep port **5432**. You can untick *Stack Builder* at the end. pgAdmin is installed too (optional, for looking at the data). |
| **Git** (optional) | https://git-scm.com/download/win | Only needed if you get the project with `git clone`. |
| **VS Code** (optional) | https://code.visualstudio.com | Handy for editing the `.env` file. Notepad also works. |

**Check the install:** open **Command Prompt** (Windows key → type `cmd` → Enter) and run:

```
node -v
npm -v
```

You should see version numbers, for example `v24.15.0` and `11.8.0`. If you get *"not recognized"*, restart the laptop and try again.

> **Use Command Prompt, not PowerShell,** for the commands in this guide. On some laptops PowerShell blocks `npm` with *"running scripts is disabled on this system"*. If you prefer PowerShell, run this once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

---

## Part 2: Get the project

Either:
- **ZIP:** extract the project folder somewhere simple, for example `C:\zppsu`;
- **Git:** `git clone <repository link> C:\zppsu`

The folder must contain `client`, `server`, `docs` and `start-zppsu.bat`. The rest of this guide calls it **the project folder**.

---

## Part 3: Create the settings file `server\.env` (once)

1. Open the project folder → `server` folder.
2. Copy **`.env.example`** and rename the copy to **`.env`**. (In File Explorer, turn on *View → Show → File name extensions* so the name is exactly `.env`, not `.env.txt`.)
3. Open `.env` in Notepad or VS Code and change these four lines:

   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/zppsu_demo?schema=public"
   PORT=5000
   JWT_SECRET=PASTE_A_RANDOM_TEXT_HERE
   JWT_REFRESH_SECRET=PASTE_A_DIFFERENT_RANDOM_TEXT_HERE
   ```

   - **YOUR_PASSWORD:** the PostgreSQL password from Part 1. If it contains special characters, replace them: `@` → `%40`, `#` → `%23`, `%` → `%25`, `/` → `%2F`, `:` → `%3A` (so `Pass@123` becomes `Pass%40123`).
   - **The two secrets** (`JWT_SECRET` and `JWT_REFRESH_SECRET`) protect the admin and staff sign-ins. Make them with one command:
     1. Open **Command Prompt** (Windows key → type `cmd` → Enter).
     2. Copy this whole line, paste it into Command Prompt (right-click pastes) and press **Enter**:
        ```
        node -e "const c=require('crypto'); console.log('JWT_SECRET=' + c.randomBytes(32).toString('hex')); console.log('JWT_REFRESH_SECRET=' + c.randomBytes(32).toString('hex'))"
        ```
     3. It prints two ready-made lines with new random values, for example:
        ```
        JWT_SECRET=3f9a1c7e5b2d8f40a6c1e9b7d3f5a2c8e0b4d6f8a1c3e5b7d9f1a3c5e7b9d1f3
        JWT_REFRESH_SECRET=8b2e4d6f1a3c5e7b9d0f2a4c6e8b1d3f5a7c9e0b2d4f6a8c1e3b5d7f9a0c2e4b
        ```
        (Yours will be different. Don't use these example values.)
     4. Select both printed lines, copy them, and in `.env` **replace** the two lines that start with `JWT_SECRET=` and `JWT_REFRESH_SECRET=` with them. Each line must appear only once in the file.

     Keep them private: don't share them or put them on Git (`.env` is already ignored by Git). Each laptop makes its own. If they are ever changed, everyone is just signed out once; no data is lost.
   - Leave the **Supabase** lines empty (they are only for online hosting).
   - Leave **SMTP_USER / SMTP_PASS** empty for now. Emails are optional, see Part 9.
4. Save the file.

Do **not** create a `client\.env` file. The website already knows where the server is.

---

## Part 4: Install and prepare the server (once)

Open **Command Prompt** in the project folder (in File Explorer, click the address bar, type `cmd`, press Enter). Run these one at a time:

```
cd server
npm install
```
⏳ 1–3 minutes. Warnings are normal; only red `ERR!` lines are a problem.

```
npx prisma db push
```
✅ Expect: `PostgreSQL database zppsu_demo created` and `Your database is now in sync with your Prisma schema.`
The database is created automatically; you don't need pgAdmin for this.

```
npx prisma db seed
```
✅ Expect: `Default Admin user created successfully.`, the school term, the scholarship programs and the Philippine locations (regions, provinces, cities, barangays).

```
npm run seed:demo
```
✅ Expect the last line: `Finalized "Coronel Scholarship – ..." and "Academic Merit Scholarship – ...". "Already awarded" will show for APP-2026-90002.`

This loads the **demo story**: 40 applicants across 8 colleges, two school terms, a TES masterlist and two finalized scholarship lists. Who is who in the story, and the defense script, are in [`docs/demo-setup.md`](docs/demo-setup.md).

---

## Part 5: Install the website (once)

In the same Command Prompt:

```
cd ..\client
npm install
```
⏳ 1–3 minutes.

Setup is done.

---

## Part 6: Start the system (every time)

**Double-click `start-zppsu.bat`** in the project folder.

- Two black windows open: **ZPPSU server** and **ZPPSU website**. **Keep both open** while using the system.
- After about 10 seconds the browser opens http://localhost:5173.
- The first time, Windows may ask whether to allow **Node.js** through the firewall: tick **Private networks** and click **Allow** (needed for phones, Part 8).

**To stop:** close both black windows.

<details>
<summary>Starting by hand instead (two Command Prompts)</summary>

```
cd C:\zppsu\server
npm run dev
```
✅ `Server is running in development mode on port 5000`

```
cd C:\zppsu\client
npm run dev
```
✅ `Local: http://localhost:5173/` and `Network: http://192.168.x.x:5173/`
</details>

PostgreSQL starts by itself with Windows; you never need to open pgAdmin to run the system.

---

## Part 7: Use the system

| What | Address |
|---|---|
| Home page (About, Contact, Check Status) | http://localhost:5173 |
| Application form | http://localhost:5173/apply |
| Admin / staff sign-in | http://localhost:5173/login |

### Accounts

| Role | How to sign in | Can do |
|---|---|---|
| **Admin** | `admin@zppsu.edu.ph` / `Admin123!` | Everything: dashboard, applications, Decision Support (masterlists, programs, list generation), Generated Lists, Audit Logs, Staff Accounts, current term |
| **Staff** (office assistant) | Create one as admin: **Staff Accounts → Add New Staff** | Dashboard and Applications only: view, verify documents, Approve / Reject / Flag, print |
| **Student** | No account | Apply online, Check Status with reference number + date of birth, print the form |

> The admin password is the seeded default `Admin123!` and there is no screen to change it, so don't leave the laptop signed in and unattended. Staff passwords can be reset by the admin in **Staff Accounts**.

### Quick tour
1. **As a student** (use an Incognito window, Ctrl + Shift + N): home page → **Apply Now** → fill the 11 parts (optional 1×1 photo at the top of Part I) → draw the signature → **Submit**. Note the reference number and print the form.
2. **Check Status** on the home page with that reference number and the date of birth.
3. **As admin**: sign in → **Applications** → open the new application → open and **verify** each document → **Approve**, **Reject** (with a reason) or **Flag**.
4. **Decision Support**: Step 1 masterlist cross-check, Step 2 scholarship programs, Step 3 **Generate List** (ranked by GWA, income, priority sector and household size).
5. **Generated Lists**: mark Awarded / Not Awarded → **Finalize** (locks the list) → export Excel, CSV or the official **Annex 1**.
6. **Audit Logs**: every sign-in, status change, export and finalize.

The full 12-minute defense walkthrough is in [`docs/demo-setup.md`](docs/demo-setup.md).

---

## Part 8: Open it on phones (same Wi-Fi)

1. Laptop and phones must be on the **same Wi-Fi**. Set that Wi-Fi to **Private** on the laptop (Settings → Network & internet → Wi-Fi → your network → *Private network*).
2. In the **ZPPSU website** window, find the `Network:` line, for example `http://192.168.1.5:5173/`.
3. Type that address on the phone, or sign in as admin and click **Portal QR** (top right): it shows a QR code to the application form that phones can scan, plus an optional Wi-Fi QR code. Print it as a poster for the defense.

The address changes when the laptop joins a different Wi-Fi; the Portal QR always shows the current one.

---

## Part 9: Emails (optional)

When an application is **Rejected**, or a scholarship list is **Finalized**, the system can email the applicants. It is off until a Gmail account is configured:

1. Follow [`docs/email-notifications.md`](docs/email-notifications.md) to create a **Gmail App Password**.
2. Put the Gmail address in `SMTP_USER` and the App Password in `SMTP_PASS` in `server\.env`, then restart the system.

Demo applicants use `@example.com` addresses and are never emailed. To show an email at the defense, submit an application with **your own email address**, then reject it.

---

## Part 10: Before the defense

- **Backup and restore the demo data.** After a rehearsal the database contains test submissions. Make a backup once, and restore it the morning of the defense; the commands are in [`docs/demo-setup.md`](docs/demo-setup.md) → *Backup and restore*. Quick alternative: `cd server` → `npm run seed:demo` (recreates the demo records, but keeps live submissions).
- **Contact details on the home page** are placeholders. Replace the email, phone, office hours and website in `client\src\features\landing\ContactSection.tsx` (the `OFFICE` block at the top).
- **Program names:** rename the demo programs if needed in **Decision Support → Scholarship Programs → Edit**.
- **Current term:** the dashboard's **Current term** card (admin → **Change**) sets which school year and semester new applications are filed under.
- Charge the laptop, turn off sleep, and test the Wi-Fi + phone access in the defense room if possible.

---

## Common problems

| Problem | Fix |
|---|---|
| `'node' is not recognized` / `'npm' is not recognized` | Restart the laptop after installing Node.js. |
| PowerShell: *running scripts is disabled* | Use Command Prompt, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once. |
| `P1000: Authentication failed` | Wrong password in `server\.env`, or special characters not replaced (Part 3). |
| `P1001: Can't reach database server` | PostgreSQL isn't running: Windows key → **Services** → `postgresql-x64-17` → **Start**. |
| The server window says `JWT_SECRET is missing or shorter than 32 characters` | Fix the secrets in `server\.env` (Part 3). Also check the file isn't named `.env.txt`. |
| `start-zppsu.bat` says `server\.env is missing` | Do Part 3 first. |
| `EADDRINUSE`, *Port 5000 is already in use*, or the server window says `clean exit - waiting for changes` | An older copy of the server is still running (often one started before `.env` was fixed) and answers with old settings. **Restart the laptop**, then double-click `start-zppsu.bat` once. |
| Sign-in says *Invalid email or password* | In `server`: `npx prisma db seed` (safe to repeat; it recreates the admin only if missing). |
| Sign-in says *Too many login attempts* | Wait 15 minutes, or close and restart the server window. |
| Website loads but shows no data / errors | The **ZPPSU server** window stopped. Read its last red lines, fix, start again. |
| Phone can't open the address | Same Wi-Fi? Wi-Fi set to **Private**? Firewall allowed Node.js on private networks? Try the address from the latest `Network:` line. |
| Start over with only the demo data | In `server`: `npx prisma db push --force-reset`, then `npx prisma db seed` and `npm run seed:demo`. **This deletes everything in the database.** |

---

## For developers: tests and checks

- Backend tests: `cd server` → `npm test`
- End-to-end tests (they start the server and website themselves): `npm run test:e2e` from the project folder. Note: a few of them submit real test applications into the database in `server\.env`; run them against a development database, not the demo one.
- Type-check and build the website: `cd client` → `npm run build`
- Architecture and API: [`CLAUDE.md`](CLAUDE.md), [`docs/api.md`](docs/api.md)
