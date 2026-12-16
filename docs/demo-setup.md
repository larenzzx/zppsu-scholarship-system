# Final defense demo: setup, backup and script

The demo runs on its **own database, `zppsu_demo`**, so rehearsals never touch development data.
`npm run seed:demo` fills it with a scripted story (40 applicants, two school terms, a TES masterlist and two finalized lists).

## What the demo data contains

| Item | Details |
| --- | --- |
| School terms | SY 2025-2026, 2nd Semester (previous) and **SY 2026-2027, 1st Semester (current)** |
| Applicants | 40, across 8 colleges: Eligible, Pending Review, Flagged and Rejected; PWD, IP, solo-parent, indigent and athlete sectors |
| Programs | **Coronel Scholarship** (5 slots, PWD focus) and **Academic Merit Scholarship** (3 slots). Rename them in Decision Support → Scholarship Programs → Edit if needed. |
| Finalized lists | *Coronel Scholarship – SY 2025-2026, 2nd Semester* (5 awarded) and *Academic Merit Scholarship – SY 2026-2027, 1st Semester* (3 awarded) |
| TES masterlist | `server/prisma/demo/sample-tes-masterlist.csv`, already uploaded (10 rows) |

Demo applicants use 5-digit reference numbers (`APP-2025-9xxxx`, `APP-2026-9xxxx`), so they never collide with real ones. Seeded applicants have no uploaded document files.

### The people in the story

| Reference | Who | Why they matter |
| --- | --- | --- |
| APP-2026-90001 | **Rohaina S. Abubakar** (PWD), born 2004-08-19 | Returning scholar: awarded the Coronel Scholarship last semester. Her **Previous Records** card shows the award. Use her for the **Check Status print** (date of birth 2004-08-19). |
| APP-2026-90002 | **Kristoffer D. Saavedra** (PWD) | Already awarded the Academic Merit Scholarship this term, so he shows **"Already awarded"** in a new Coronel list |
| APP-2026-90019 | **Maricar S. Dela Pena** | Flagged by the TES list row "DELA PEÑA, MARICAR SANTOS": confidence **Name + MI** (accents ignored) |
| APP-2026-90020 | **Nurhaida J. Alawi** | Flagged by the same student ID on the TES list: confidence **Exact (ID)** |
| APP-2026-90022 | **Sittie U. Mohammad** (PWD, Pending Review) | Mark her Eligible live in step 5; she then joins the Coronel pool |
| — | **Jericho Ramos Manalo**, backup **Fatima Mohammad Sali** | Not in the database, but on the TES list: submit one of them live in step 2 and they are flagged at once |

## One-time setup (Windows PowerShell)

If you set the laptop up with [`LOCAL_SETUP_GUIDE.md`](../LOCAL_SETUP_GUIDE.md), this is already done: its database is `zppsu_demo` with the demo story loaded. The steps below are for a machine that also keeps a separate development database.

Run these from `server/`. Replace `<password>` with your PostgreSQL password.

```powershell
# 1. Point this terminal at the demo database (it is created automatically)
$env:DATABASE_URL = "postgresql://postgres:<password>@localhost:5432/zppsu_demo?schema=public"

# 2. Tables, admin account, PH locations, programs
npx prisma db push
npx prisma db seed

# 3. The demo story (safe to re-run: it resets only its own records)
npm run seed:demo
```

The last command should end with `Finalized "Coronel Scholarship – SY 2025-2026, 2nd Semester" and "Academic Merit Scholarship – ...". "Already awarded" will show for APP-2026-90002.`

To run the app on the demo database, change the database name at the end of `DATABASE_URL` in `server/.env` from your dev database to `zppsu_demo`, then restart `npm run dev`. Change it back after the defense.

## Backup and restore

Make the backup once the demo database looks right. **Keep the file outside the repository**: it contains the admin password hash.

```powershell
mkdir C:\zppsu-demo -Force
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -U postgres -Fc --no-owner -d zppsu_demo -f C:\zppsu-demo\zppsu_demo.dump
```

**The morning of the defense**, and after every rehearsal, restore it with one line:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -U postgres --clean --if-exists --no-owner -d zppsu_demo C:\zppsu-demo\zppsu_demo.dump
```

Quick alternative between rehearsals: `npm run seed:demo` (with `DATABASE_URL` pointing at `zppsu_demo`). It recreates the demo records but leaves anything submitted live during the rehearsal; the restore removes everything.

## Demo script cheat-sheet (about 12 minutes)

Log in as `admin@zppsu.edu.ph` / `Admin123!`.

1. **Landing page and QR poster:** Admin → Portal QR.
2. **Submit live** at `/apply` as **Jericho Ramos Manalo** (backup: Fatima Mohammad Sali). Print the form from the success screen.
3. **Check Status** with the new reference number and the date of birth you entered: **Flagged** (screened at submission).
4. **Dashboard:** KPIs and charts are populated.
5. **Applications:** open **APP-2026-90022** (Sittie Mohammad) and mark her **Eligible**. Then open **APP-2026-90001** (Rohaina Abubakar): the **Previous Records** card shows last semester's Coronel award.
6. **Decision Support → Step 1:** the uploaded TES list and the flagged applicants with confidence badges (Name + MI, Exact (ID), and the live submission).
7. **Step 2 Scholarship Programs:** the Coronel Scholarship's 5 slots, PWD sector and weights.
8. **Step 3:** choose Coronel Scholarship (its criteria load), Reset, adjust, then **Save & Generate List** for SY 2026-2027, 1st Semester.
9. **The new list:** rank and score with the breakdown, the top 5 "within slots", and **Saavedra's "Already awarded: Academic Merit Scholarship"** badge. Mark the awards, then **Finalize**.
10. **Immutability:** open the finalized list and try to delete it: the system refuses.
11. **Export:** XLSX of the list, and Annex 1 for the awarded entries.
12. **Audit Logs:** the generation, decisions, finalize and exports.

**Email (if set up, see `docs/email-notifications.md`):** in step 2, submit with **your own email address**. Reject that application during the demo, or include it in the list you finalize in step 9, and open your inbox: the rejection or result email arrives within a minute. Seeded applicants use `@example.com` addresses and are never emailed.

Follow-ups worth rehearsing: re-upload `sample-tes-masterlist.csv` (rejected as a duplicate by its file hash), and Check Status for APP-2026-90001 with date of birth 2004-08-19, then Print (a wrong date shows "Record Not Found").
