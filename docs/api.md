# RESTful API Documentation

This document outlines the standard RESTful endpoints used by the Web-based Scholarship Profiling and Reporting System. The backend API is built using Node.js, Express (TypeScript), and Prisma, and consumes/produces JSON.

## Base URL

In development, all API requests should be prefixed with:
`http://localhost:5000/api`

**Admin endpoints** need the `accessToken` HttpOnly cookie set by `POST /auth/login` (a `Authorization: Bearer <token>` header also works). Without it, or for a deactivated account, they answer **401**; a signed-in user without the role gets **403**. Endpoints marked **Admin and staff** are also open to staff accounts (office assistants); every other admin endpoint is admin-only. Admin changes are written to the audit log (action names are given per endpoint).

---

## 1. System Health

### `GET /health`
Checks if the server and database connections are active.

- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Server and Prisma Database connection are healthy",
    "timestamp": "2026-08-03T15:00:00.000Z"
  }
  ```

---

## 2. Authentication

### `POST /auth/login`
Authenticates an admin or staff account and sets the session cookies.

- **Request Body:**
  ```json
  {
    "email": "admin@zppsu.edu.ph",
    "password": "securepassword"
  }
  ```
- **Response (200 OK):** the tokens are **not** in the body. They are set as HttpOnly cookies: `accessToken` (15 minutes) and `refreshToken` (7 days, sent only to `/api/auth/refresh`).
  ```json
  {
    "success": true,
    "user": { "id": 1, "email": "admin@zppsu.edu.ph", "name": "Super Admin", "role": "admin" }
  }
  ```
  `role` is `admin` or `staff`.
- **Errors:** **401** wrong email or password; **403** the account is deactivated.
- **Rate limit:** after **5 failed logins in 15 minutes** from the same address, further attempts get **429** `"Too many login attempts..."` (successful logins don't count). Disabled when `NODE_ENV=test`.
- **Audit:** `USER_LOGIN`.

### `POST /auth/refresh`
Uses the `refreshToken` cookie to set fresh `accessToken` and `refreshToken` cookies. The client calls it automatically when a request gets 401.
- **Response (200 OK):** `{ "success": true, "message": "Token refreshed successfully" }`
- **Errors:** **401** no or expired refresh token, or the account was deactivated.

### `POST /auth/logout`
**Signed in.** Clears both cookies. **Response (200 OK):** `{ "success": true, "message": "Logged out successfully" }`

### `GET /auth/me`
**Signed in.** Returns the current account, in the same `user` shape as login. **401** if the account was deactivated.

### `POST /auth/change-password`
**Signed in** (admin or staff). Changes the caller's own password, then signs every session of that account out (both cookies are cleared and the stored refresh token is removed), so the user signs in again.
- **Request Body:** `{ "currentPassword": "...", "newPassword": "..." }`. The new password needs at least **8** characters and must differ from the current one.
- **Response (200 OK):** `{ "success": true, "message": "Password changed. Please sign in again." }`
- **Errors:** **400** missing or wrong current password, or a new password that breaks the rules (400 rather than 401, because the client treats 401 as an expired session); **401** not signed in or deactivated.
- **Rate limit:** shares the login limiter, so wrong current passwords count toward the 5-per-15-minutes cap.
- **Audit:** `CHANGE_OWN_PASSWORD`.

---

## 3. Applications

Endpoints for managing scholarship applications.

### `POST /applications`
Submit a new scholarship application. **Public** (no login).

- **Content-Type:** `multipart/form-data`. Text fields follow the application form (`client/src/features/application/schema.ts`); the drawn signature is a `data:image/...;base64,` string in `uploadDigitalSignature`.
- **Files:** only the form's document fields (`uploadGrades`, `uploadRecommendation`, `uploadGwaProof`, `uploadPwdId`, `uploadMedicalCert`, `uploadSoloParentId`, `uploadNcipCct`, `uploadNcipConfirmation`, `uploadTribalChieftainCert`, `uploadAthleteCert`, `uploadAthleteAwards`, `uploadIndigentCert`, `uploadSocialCaseStudy`, `uploadCertOfIndigency`). Each must be a real **JPG, PNG or PDF** (type, extension and file content are checked), **5 MB** at most.
- **Required fields checked on the server:** `studentId`, `lastName`, `givenName`, `birthdate` (YYYY-MM-DD, in the past), `college`, `course`, `emailAddress`, and `certifyTrue`, `certifyAuthentic`, `dataPrivacyConsent` set to `"true"`.
- **Filed under the current term** (`GET /system/settings`); the client cannot choose it. The new application is screened against uploaded masterlists right away and may start as **Flagged**.
- **Response (201 Created):** `application` is the applicant's own copy for printing, with the signature embedded as a data URL.
  ```json
  {
    "success": true,
    "message": "Application submitted successfully",
    "referenceNumber": "APP-2026-3948",
    "applicationId": 412,
    "application": { "referenceNumber": "APP-2026-3948", "schoolYear": "2026-2027", "semester": "1st", "status": "Pending", "...": "..." }
  }
  ```
- **Errors (400):** `"app.exe" is not allowed. Upload JPG, PNG or PDF files only.` · `"x.png" is not a real JPG, PNG or PDF file.` · `A file is larger than 5 MB...` · `Unexpected file field "avatar".` · a missing or invalid required field (with an `errors` list of `{ field, message }`).

### `GET /applications`
**Admin and staff.** Applications of one term for the Applications page.

- **Query Parameters:** `?schoolYear=2026-2027&semester=1st`. Omitted → the current term; `all` → no filter on that part.
- **Response (200 OK):** `{ "success": true, "applications": [ ... ] }` (no paging; filtering by status, college and search happens in the client).

### `GET /applications/:id`
**Admin and staff** (was public). The full record by reference number, for the review page, plus its status history (`historyLogs`; skip it with `?includeHistory=false`). **404** if not found. Applicants use `POST /applications/status` instead.

### `GET /applications/:id/history`
**Admin and staff.** The applicant's other applications (matched by student ID; by name + birthdate only when a student ID is missing) and the scholarships they were awarded.

- **Response (200 OK):**
  ```json
  {
    "success": true,
    "records": [ { "referenceNumber": "APP-2025-1203", "schoolYear": "2025-2026", "semester": "2nd", "status": "Approved", "...": "..." } ],
    "awards": [ { "listId": 4, "programName": "Coronel Scholarship", "schoolYear": "2025-2026", "semester": "2nd", "listStatus": "Finalized", "referenceNumber": "APP-2025-1203", "isCurrentApplication": false, "decidedAt": "..." } ]
  }
  ```

### `POST /applications/status`
**Public, rate limited.** Check Status: needs the reference number **and** the date of birth on the application.

- **Request Body:** `{ "referenceNumber": "APP-2026-3948", "birthdate": "2004-08-19" }` (reference is case-insensitive)
- **Response (200 OK):** only tracking fields; `remarks` is the rejection reason and is `null` otherwise.
  ```json
  { "success": true, "application": { "referenceNumber": "APP-2026-3948", "status": "Rejected", "createdAt": "...", "remarks": "Incomplete documents" } }
  ```
- **Errors:** **400** if either field is missing or malformed. **404** `"No application matches that reference number and date of birth."` for an unknown reference **and** for a wrong birthdate (same answer, so references can't be probed). **429** after 10 failed tries in 15 minutes (shared with `/printable`).

### `POST /applications/printable`
**Public, rate limited.** The applicant's full form for printing from Track Application. Same body, same identity rule, same errors as `POST /applications/status`. The response is `{ "success": true, "application": { ... } }` with the signature embedded as a data URL. Logged as `APP_PRINT`.

### `PATCH /applications/:id/status`
**Admin and staff.** Update the status of an application (e.g., Pending -> Approved).

- **Request Body:**
  ```json
  {
    "status": "Approved",
    "remarks": "Requirements verified."
  }
  ```
- **Status values:** `Pending`, `Flagged`, `Approved` (shown as "Eligible"), `Rejected`; anything else gets **400**.
- **Side effect:** changing the status **to `Rejected`** emails the applicant the `remarks` as the reason, after the response is sent. Saving a rejection again does not resend it. The result is logged as `EMAIL_REJECTED`. Finalizing a generated list (`POST /generated-lists/:id/finalize`) likewise emails its Awarded and Not Awarded applicants (`LIST_EMAILS`). See `docs/email-notifications.md`.

---

## 4. Applicant Files

### `GET /files/:ref/:name`
**Admin and staff.** Opens an applicant's uploaded document or signature, e.g. `/files/APP-2026-3948/APP-2026-3948_uploadPwdId.png`. Uploads are never public (the old `/uploads/...` links return 404).

- **Name rule:** `:ref` is a reference number and `:name` must be `<ref>_<field>.<pdf|png|jpg|jpeg>`; anything else (`..`, other folders, another applicant's file) gets **400**. **404** if the file doesn't exist.
- **Response:** in development, the file itself (`Cache-Control: private, no-store`). In production, a **302** redirect to a Supabase signed link that expires after **60 seconds** (private bucket).
- **Audit:** `DOC_VIEW` for documents (signature views are not logged).

---

## 5. Scholarship Programs

**Admin.** A program is a named scholarship with its slots, default criteria and SAW ranking weights.

### `GET /scholarship-programs`
- **Response (200 OK):** `{ "success": true, "programs": [ { "id": 1, "name": "Coronel Scholarship", "sponsor": "...", "slots": 20, "criteria": { ... }, "weights": { "gwa": 0.4, "income": 0.3, "sector": 0.2, "household": 0.1 }, "targetSectors": ["pwd"], "isActive": true } ] }`

### `POST /scholarship-programs`
- **Request Body:**
  ```json
  {
    "name": "Coronel Scholarship",
    "sponsor": "Coronel Foundation",
    "description": "Optional",
    "slots": 20,
    "criteria": { "gwaMax": 2.0, "prioritySectors": ["pwd"] },
    "weights": { "gwa": 0.4, "income": 0.3, "sector": 0.2, "household": 0.1 },
    "targetSectors": ["pwd", "indigent"],
    "isActive": true
  }
  ```
  `name` is required (2–150 characters); `slots` is a whole number ≥ 1 or `null`; each weight is 0–1 and the four must add up to 1.
- **Response:** **201** `{ "success": true, "program": { ... } }`. **400** validation message; **409** if the name already exists.

### `PATCH /scholarship-programs/:id`
Any subset of the fields above (e.g. `{ "isActive": false }` to deactivate). **200** `{ "success": true, "program": { ... } }`; **400** invalid id or field; **404** unknown program; **409** duplicate name.

---

## 6. Generated Lists (ranking and awarding)

**Admin.** A generated list ranks the **Approved** applicants of one term for one program (SAW), then records Awarded / Not Awarded decisions. Each entry keeps a snapshot of the applicant as ranked.

### `POST /generated-lists`
- **Request Body:** `{ "programId": 1, "schoolYear": "2026-2027", "semester": "1st", "criteria": { ... } }` (`criteria` optional, same shape as the criteria builder's filters; defaults to the program's).
- **Response:** **201** `{ "success": true, "list": { "id": 7, "title": "...", "status": "Generated", "entries": [ ... ] } }`.
- **Errors:** **400** validation (school year like `2026-2027`; semester `1st`, `2nd` or `Summer`); **404** unknown program; **409** inactive program; **422** no eligible applicants match.
- **Audit:** `LIST_GENERATE`.

### `GET /generated-lists`
- **Query Parameters (optional):** `?programId=1&schoolYear=2026-2027`
- **Response (200 OK):** `{ "success": true, "lists": [ { "id": 7, "title": "...", "status": "Finalized", "awardedCount": 18, "...": "..." } ] }`

### `GET /generated-lists/:id`
`{ "success": true, "list": { ..., "entries": [ { "id": 31, "rank": 1, "score": 0.91, "decision": "Awarded", "snapshot": { ... } } ] } }`. **400** invalid id; **404** not found.

### `PATCH /generated-lists/:id/entries/:entryId`
- **Request Body:** `{ "decision": "Awarded" }` (`Pending`, `Awarded` or `Not Awarded`)
- **Errors:** **400** invalid decision; **404** list or entry not found; **409** the list is finalized.
- **Audit:** `LIST_DECISION`.

### `POST /generated-lists/:id/finalize`
Locks the list (decisions can no longer change and it can't be deleted). **409** if already finalized. After the response, Awarded and Not Awarded applicants are emailed (see `docs/email-notifications.md`). **Audit:** `LIST_FINALIZE`, then `LIST_EMAILS` with the send summary.

### `DELETE /generated-lists/:id`
Removes a list that is not finalized (applications are not affected). **409** if finalized. **Audit:** `LIST_DELETE`.

### `GET /generated-lists/:id/export`
- **Query Parameters:** `?format=xlsx` (default), `csv`, or `annex1` (CHED/TES Annex 1 workbook of the **Awarded** entries; **422** if none are Awarded).
- **Response:** the file as an attachment. **Audit:** `LIST_EXPORT`.

---

## 7. System Settings

### `GET /system/settings`
**Admin and staff.** `{ "success": true, "currentSchoolYear": "2026-2027", "currentSemester": "1st", "semesters": ["1st", "2nd", "Summer"] }`

### `PUT /system/settings`
**Admin.** Changes the current term: new submissions are filed under it, and admin lists default to it.

- **Request Body:** `{ "currentSchoolYear": "2027-2028", "currentSemester": "1st" }`
- **Errors (400):** `"School year must look like 2026-2027."` (the second year must be the first + 1) · `"Semester must be 1st, 2nd or Summer."` · `"School year is required."`
- **Audit:** `CYCLE_UPDATE`, e.g. `SY 2026-2027, 1st Semester -> SY 2027-2028, 1st Semester`.

---

## 8. Decision Support Changes

### `POST /decision-support/criteria-list` and `/criteria-list/export` (changed)
**Admin.** `filters` now also takes `schoolYear` and `semester` (`all` or omitted means no filter on that part), and only **Approved** (Eligible) applicants are listed.

### Removed endpoints

The legacy MCDA endpoints were removed with the old ranking screens; ranking now goes through Scholarship Programs and Generated Lists. They return **404**:
`GET /decision-support/rankings`, `GET /decision-support/weights`, `POST /decision-support/weights`, `POST /decision-support/override`.

---

## 9. Reports & Exports

**Admin.** The official CHED/UniFAST **Annex 1** workbook (`.xlsm`), filled from the template in `server/templates/` with `xlsx-populate`. Only **Approved** (Eligible) applications are included. For an Annex 1 of the scholars actually awarded, use `GET /generated-lists/:id/export?format=annex1` instead.

### `GET /reports/tes-annex1`
Downloads the Annex 1 workbook.
- **Query Parameters (all optional):** `dateRange` = `today`, `7days`, `30days` or `custom` (with `fromDate` and `toDate`, `YYYY-MM-DD`), filtering on the submission date; `colleges` = one or more college names or abbreviations.
- **Response (200 OK):** `Content-Type: application/vnd.ms-excel.sheet.macroEnabled.12`, the binary `.xlsm` file.

### `GET /reports/tes-annex1/summary`
The same filters, but returns counts instead of a file: `{ "success": true, "eligibleCount": 12, ... }`, including the count per college.

### `POST /reports/tes-annex1/filtered`
The Annex 1 for the Decision Support list builder (Step 3).
- **Request Body:** `{ "filters": { ... }, "selectedIds": [1, 2] }`. `filters` uses the same keys as `POST /decision-support/criteria-list`; `selectedIds` (optional) limits the file to those applications.
- **Response (200 OK):** the binary `.xlsm` file.

---

## Standard Error Responses

If a request fails, the API will consistently return a standard error format:

- **Response (4xx / 5xx):**
  ```json
  {
    "success": false,
    "message": "Detailed error message describing what went wrong",
    "errors": [
      { "field": "email", "message": "Invalid email format" } // Included on validation errors
    ]
  }
  ```
