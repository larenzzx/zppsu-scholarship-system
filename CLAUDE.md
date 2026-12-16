# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

ZPPSU (Zamboanga Peninsula Polytechnic State University) scholarship system: students submit a multi-step application; admins review it, cross-check it against official scholar masterlists, rank applicants (MCDA) and export reports (including the CHED/TES "Annex 1" workbook).

## Commands

Two separate npm projects, `client/` and `server/`, each with its own `node_modules`. The root `package.json` only forwards the e2e scripts.

```bash
# Server (Express, port 5000) — needs server/.env with DATABASE_URL, PORT=5000, JWT_SECRET, JWT_REFRESH_SECRET
cd server
npm run dev                 # nodemon + tsx, watches src/
npx prisma db push          # apply schema.prisma (no migrations folder; db push is the workflow)
npx prisma db seed          # runs prisma/seed.ts: PH locations + default admin
npm test                    # backend tests: tsx src/tests/criteriaList.test.ts (custom runner, node:assert)

# Client (Vite, port 5173)
cd client
npm run dev                 # vite --host (binds 0.0.0.0 for LAN/mobile testing)
npm run build               # tsc -b && vite build (this is the type-check)
npm run lint

# E2E (Playwright, chromium, 1 worker). Auto-starts server (npm start) and client if they aren't running.
npm run test:e2e                                   # from root or client/
cd client && npx playwright test e2e/01-auth-and-roles.spec.ts
cd client && npx playwright test -g "admin logs in"
```

`start-zppsu.bat` (root) starts both dev servers in two windows; `LOCAL_SETUP_GUIDE.md` is the end-user install guide (database `zppsu_demo` + `npm run seed:demo`). The server has no build step or lint script; it always runs TypeScript through `tsx`. `prisma/seedApplications.ts` and `seedMore50*.ts` are optional demo-data seeders, run them with `npx tsx prisma/<file>.ts`.

## Architecture

**Request path.** The client always calls the relative `/api` (`client/src/lib/axios.ts` → `apiClient`, `withCredentials`). The Vite dev server proxies `/api` and `/uploads` to `localhost:5000`, so the app works from phones on the LAN without CORS changes. `VITE_API_URL` overrides this. `client/.env.example` points it at port 3000, which is wrong; leave it unset in dev. Server CORS (`server/src/app.ts`) allows private-LAN origins in dev, or when `ALLOW_LAN_ORIGINS=true`.

**Server layout.** `routes/index.ts` mounts `/auth`, `/applications`, `/locations`, `/audit`, `/reports`, `/staff`, `/decision-support` and `/system` → controllers → `services/` (pure logic) → Prisma singleton in `config/db.ts`. Routes are guarded with `authenticateToken` + `requireRole([...])` from `middlewares/authMiddleware.ts`. The JWT comes from the `accessToken` HttpOnly cookie or a Bearer header. `authenticateToken` also refuses accounts that were deactivated after signing in. **Roles:** `admin` has everything; `staff` (office assistants) may only use the routes guarded with `ADMIN_OR_STAFF`: dashboard stats, the applications list and review (view, verify documents, Approve/Reject/Flag), applicant files and history, and reading the current term / portal QR. Everything else is admin-only, and the client hides it (`AdminLayout` menu, `ProtectedRoute fallbackPath`).

**Application data model.** `Application` keeps only identity/college/status as columns. The 70+ form fields live in grouped `Json` columns (`personalInfo`, `addressInfo`, `householdInfo`, `parentGuardianInfo`, `householdMembers`, `academicInfo`, `specialCircumstances`, `verifiedDocuments`). Filtering and ranking therefore happen in TypeScript, not SQL: `services/criteriaNormalizer.ts` (`normalizeApplicantRow`, `normalizeYearLevel`) flattens raw records before any matching, scoring or export. Location tables (`ph_regions/provinces/cities/barangays`) are seeded from `prisma/*.json`.

**Decision support** (`/api/decision-support`, admin only), three parts:
- *Masterlist cross-reference*: an uploaded official scholar list (`masterlistUploadService.ts`, SHA-256 dedupe) → `OfficialScholarRecord` rows → `FlaggedApplication` for applicants already holding a scholarship.
- *Ranking (SAW)*: `sawRanking.ts` (`rankSAW`, min-max normalized weighted sum over GWA / income / sector / household). Weights, slots and default criteria live on `ScholarshipProgram`; `generatedListService.ts` saves ranked `GeneratedList`s whose entries get Awarded / Not Awarded decisions and are locked on finalize (which also emails results, `applicantEmails.ts`). The old MCDA tracks were removed; the unused `McdaWeightConfig` / `McdaDecision` tables remain in the schema.
- *Criteria list builder*: `criteriaListService.ts` + `criteriaMatchers.ts` + `criteriaColumns.ts` filter and sort applicants; `criteriaExportService.ts` exports to XLSX/CSV. `controllers/criteriaList.controller.ts#sanitizeCriteriaFilters` is the input boundary.
- *Annex 1 export*: `reportController.generateAnnex1Buffer` fills `server/templates/*.xlsm` via `xlsx-populate`, with formatting in `annex1Formatter.ts` (course/year-level normalization).

**File uploads**: applicant documents and signatures go to local `uploads/<ref>/` in dev and to a private Supabase bucket in production (`utils/supabaseStorage.ts`, env `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET_NAME`; it throws if they're unset). Nothing is public: admins open them through `GET /api/files/:ref/:name` (`services/applicantFiles.ts`; local file or a 60-second signed link), and the applicant's own printout gets the signature embedded. Masterlist files go through multer to local `uploads/` and are never served.

**Client layout.** Feature folders under `client/src/features/`: `landing` (public page + status check by reference number and date of birth), `application` (`ApplicationWizard` + `steps/`, a zod schema in `schema.ts`, react-hook-form), `auth`, `admin` (layout, pages, many `components/` for dashboard, scholarship programs, generated lists and criteria builder) and `shared`. Routes are in `App.tsx`; `/admin/*` sits behind `ProtectedRoute`, which reads auth state from `localStorage` (`isLoggedIn`, `userRole`, `user`). UI primitives are shadcn (base-ui) in `components/ui/`, with Tailwind v4 and the `@/` alias → `src/`.

**E2E tests** usually call `mockAuthenticatedState(page)` from `e2e/helpers.ts`, which seeds `localStorage` and mocks the auth/audit endpoints instead of logging in for real. The seeded admin is `admin@zppsu.edu.ph` / `Admin123!`.

## Repository rules (from `.agents/rules/rules.md`)

- `docs/` is the source of truth for business rules, workflows, the application form and the API (`docs/api.md`, `backend-architecture.md`, `frontend-architecture.md`, `application-form.md`, `DECISION_SUPPORT_AND_SYSTEM_ENHANCEMENTS.md`). If code and docs disagree, report the mismatch instead of silently picking one.
- Keep files ≤ 500 lines (≤ 300 preferred). Split into hooks, utilities, services or constants instead of growing a file.
- Keep diffs minimal: no unrelated refactors or renames, no new patterns or architecture changes without asking, and no file deletions without explicit instruction.
- The rules file says the AI must not run terminal commands and should give them to the user in code blocks. Confirm with the user before running installs, migrations (`prisma db push --force-reset`) or anything long-running.
