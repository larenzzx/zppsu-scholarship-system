# ZPPSU Scholarship Profiling and Reporting System: Full review

_Review date: 2026-12-14. A snapshot of the code at commit `6700f91`. This is not a spec; `docs/` remains the source of truth._

## What the app is and what problem it solves

The ZPPSU (Zamboanga Peninsula Polytechnic State University) scholarship office currently works on paper. Students fill out paper forms, and staff check documents by hand, encode the data again, and build reports such as the CHED/UniFAST **Annex 1** workbook manually. The docs list the results: slow processing, duplicated encoding, little tracking, and above all no easy way to tell whether an applicant **already receives another scholarship** (TES, CHED, UniFAST).

**Goal (from `docs/project-overview.md`):** one central web system that:
- puts applications online;
- builds a profile of each applicant: personal, household, income, academic, and special sectors such as PWD (person with disability), solo parent, Indigenous Peoples, indigent and athletes;
- helps staff verify and decide;
- produces official reports;
- keeps an audit trail.

The **decision support** part is meant to *recommend* only. It flags possible duplicates or existing beneficiaries, and a person always makes the final decision. Automatic approval, AI-based selection, disbursement and a mobile app are explicitly out of scope.

## Users

| User | Status in code |
|---|---|
| **Applicant** (no account) | Working. Applies publicly and tracks status by reference number. |
| **Admin** | Working. Full access. |
| **Staff** | **Turned off on purpose.** Staff accounts can be created, but login and tokens are rejected with a "Staff Portal Coming Soon" message. |

## Features

**Public side**
- A landing page and a "Check Status" popup that looks up an application by reference number. It shows only status, date, and remarks if rejected.
- An **11-part application wizard**:
  - Parts 1–5: personal info, household, parents/guardian, household members, academics.
  - Parts 6–10: optional sections for PWD, solo parent, IP, sports/dance/music and indigent.
  - Part 11: certification and data-privacy consent (RA 10173), plus a drawn signature.
- Validation with zod. Region → province → city → barangay dropdowns come from seeded Philippine location data.
- Document uploads per section: grades, PWD ID, NCIP certificate, indigency certificate and so on.
- A reference number in the form `APP-YYYY-NNNN`, and a success popup you can save as an image.
- A printable form, currently behind a flag and shown as "Coming Soon".

**Admin side**
- **Dashboard:**
  - KPI cards for approval rate, verification progress and priority-sector share.
  - Charts by college, priority-sector donut, income histogram, and a status funnel.
- **Applications:** list, full review page, verify documents one by one, set status (Pending / Flagged / Approved / Rejected) with remarks, and see each application's history.
- **Decision Support**, with two steps:
  1. **Duplicate screening.** Upload an official TES/CHED/UniFAST list (CSV, XLSX or PDF). The system skips files already uploaded (checked by file hash), compares names against pending applicants, and moves matches to **Flagged**. Upload history can be viewed, and an upload can be deleted, which un-flags those applicants.
  2. **Criteria list builder:**
     - Filters by college/program, year, sex, income bracket, priority sectors (match any or all), GWA/honors, assistance, location, date and more.
     - Quick views and saved views.
     - About 40 selectable columns, and row checkboxes.
     - Export to a styled XLSX (optionally split into tabs by college, program, year or sex), CSV, or the **official Annex 1 `.xlsm`**, filled in without breaking its macros.
- **Audit logs:** logins, status changes, exports, and time spent on pages.
- **Staff management:** create, edit, enable/disable, reset password.
- **Portal QR poster:** a QR code linking to the application page, plus an optional Wi-Fi QR code, for posting on campus. It uses the LAN network info.

## How to run it

1. Create a PostgreSQL database, e.g. `scholarship_db`.
2. Create `server/.env` with `DATABASE_URL`, `PORT=5000`, `JWT_SECRET` and `JWT_REFRESH_SECRET`. Add `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_BUCKET_NAME` only if running in production mode.
3. In `server/`: `npm install` → `npx prisma db push` → `npx prisma db seed` → `npm run dev`
4. In `client/`: `npm install` → `npm run dev`, then open http://localhost:5173. Do **not** copy `client/.env.example`: its port 3000 is wrong.
5. Log in as `admin@zppsu.edu.ph` / `Admin123!`.
6. Optional demo data: `npx tsx prisma/seedApplications.ts` (in `server/`).

## How to test it

- **Backend unit tests:** `cd server && npm test`. These cover criteria filtering, exports and Annex 1, run by a custom script.
- **End-to-end tests (Playwright):** `npm run test:e2e` from the root. It starts the server and client itself. There are 15 spec files covering auth, dashboard, review, tracking, the wizard, decision support, the printable form and the QR poster. Most tests **fake the login** instead of using real auth.
- **Single test:** `cd client && npx playwright test e2e/01-auth-and-roles.spec.ts -g "admin logs in"`
- **Type-check:** `cd client && npm run build`. The server has no type-check script.

## Bugs and risks

Ordered by severity:

1. **Applicant documents are publicly reachable in dev/LAN mode.** `/uploads` is served with no auth, and file paths can be guessed (`uploads/<ref>/<ref>_uploadPwdId.jpg`). Reference numbers are only 4 random digits per year, about 9,000 possibilities. These files are PWD IDs, indigency certificates and signatures, which is sensitive personal data under RA 10173. In production they go to Supabase as **public URLs**, so the same exposure applies there.
2. **No login rate limiting.** The limiter is commented out in `rateLimiter.ts` and `authRoutes.ts`, although `docs/security.md` says login is limited to 5 attempts per 15 minutes.
3. **JWT secret fallbacks.** If `JWT_SECRET` is missing, the server signs tokens with `'fallback_secret'` (3 places), so anyone can forge an admin token. It should refuse to start instead.
4. **No server-side validation of applications.** `submitApplication` turns every field into a string and saves it, and zod runs only in the browser. `upload.any()` accepts any field name and any file type up to 10 MB. Only the browser's `accept=` attribute limits file types.
5. **New applications are never checked against existing masterlists.** Matching runs only when a masterlist is uploaded. A student who applies *after* the TES list was uploaded is never flagged. `docs/student-applicant-workflow.md` says submission triggers the check.
6. **Duplicate matching uses names only and is fragile.**
   - The masterlist has a `studentId` field, but it isn't used.
   - Middle names are ignored, so common Filipino names will produce false positives.
   - Names that start or end with letters like "ñ" can fail the regex word boundary and be missed.
7. **Status values are inconsistent.** The code accepts both `Pending` and `Pending Review`, and both `Approved` and `Accepted`. `updateApplicationStatus` accepts **any** string as the new status, so a typo would quietly remove an application from every count and filter.
8. **Admin pages trust localStorage.** `ProtectedRoute` and `AdminLayout` read `isLoggedIn`/`userRole` from localStorage. The API itself is protected, so this isn't a data leak, but the admin screens show for anyone who sets those keys.
9. **The application list isn't paginated.** `GET /applications` loads every row with all its JSON. The dashboard stats and the criteria builder also load everything into memory. This is fine for hundreds of applicants, slow at thousands.
10. **No CSRF protection beyond `SameSite=strict` cookies.** `docs/security.md` itself says more is needed.

## Missing features and differences between docs and code

- **Staff role:** the docs make staff the main reviewers, but the role is turned off. Only admin works.
- **Applicants get no notification** by email or SMS. They have to check manually.
- The docs list **"Request further verification"** as a decision option, but there is no status for it.
- **The wizard doesn't save drafts.** An 11-part form loses everything on refresh or a dropped connection.
- **The printable application form** is unfinished and hidden behind the "Coming Soon" flag.
- **No academic year/semester tracking.** Applications have no school-year field, so you can't separate cycles or detect "already awarded this year", which the docs name as a rejection reason.
- **Outdated docs:**
  - `docs/api.md` is old: it describes auth on `POST /applications`, a token in the response body, pagination, and `/reports/export/annex1`, none of which matches the code.
  - `tes_database_structure.md` describes a normalized schema (`students`, `scholarship_awards`…) that was never built.
  - `backend-architecture.md` mentions `models/` and migrations; neither exists.
- **Leftover code:**
  - The MCDA ranking/weighting screens (`McdaRankingMatrixTab`, `McdaWeightConfigTab`, `McdaDecisionDialog`) and `ReportsPage` aren't imported anywhere, but their server endpoints and tables are still there as "legacy".
  - `server/src_tmp.txt` is a stray scratch file.
- **File size rule broken:** 4 client files exceed the repo's 500-line limit:
  - `ApplicationReviewPage` (705 lines)
  - `sidebar.tsx` (723 lines)
  - `AuditLogsPage` (537 lines)
  - `PortalQrSheet` (512 lines)
- **Tests:** there is no backend test for auth, submission or duplicate matching, which is the core decision-support logic. There's also no CI setup.

**Suggested fix order:** items 1, 3, 5 and 2: they are small changes with the biggest risk.

## Not covered by this review

- I didn't run the tests or the build, so I can't say whether they pass right now.
- I only skimmed the long reference docs (application form, academic structure, Annex 1 mapping).
- I didn't check the client wizard's validation rules field by field.
