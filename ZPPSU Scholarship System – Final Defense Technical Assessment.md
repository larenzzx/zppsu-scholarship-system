# ZPPSU Scholarship System – Final Defense Technical Assessment

Dec 14, 2026 · @Light Chasers Studio

## How to read this assessment

This assessment cross-references two sources: the code review of the ZPPSU Scholarship Profiling and Reporting System (commit `6700f91`, dated 2026-12-14) and the mock defense transcript (about 15 minutes, timestamps cited as \[mm:ss\]).

- **Transcript quality is poor.** It is a machine transcription of mixed Tagalog, Chavacano and English, and many lines are garbled. Wherever a finding rests on my reading of an unclear line, it is marked. Confirm those readings against the students' own notes from the mock defense before building.
- **Evidence tags.** **\[Confirmed\]** = stated in the code review, or said clearly by a panelist. **\[Inferred\]** = my reading of a garbled line, or a technical conclusion drawn from the review. **\[Extra\]** = my recommendation; the panel did not ask for it.
- **"Exists" means "exists in the code", not "works".** The review itself says nobody ran the tests or the build at this commit. Step 1 of the action plan is to establish that baseline.
- **Time available.** Today is December 14 and the defense is December 16, which leaves about two working days. The transcript also mentions "December", "seventeen" and "18" around \[12:25\] and \[14:20–14:38\]. Confirm the exact date and time slot with the students.

## Part 1 – Executive Summary

**Verdict: the system can be defended, but only if its decision-support module is fixed by the evening of December 15.** The rest of the system is broad and mostly built. That module is the part the panel focused on, and right now it does not do what the panel asked. The students also say they used MCDA, but the running code does not use it.

### The project in brief

ZPPSU's scholarship office works on paper. This web system replaces that process with:

- an online 11-part application form
- admin review and verification of each uploaded document
- duplicate screening against TES, CHED and UniFAST beneficiary masterlists
- a criteria-based list builder that exports XLSX, CSV and the official CHED/UniFAST Annex 1 `.xlsm` file
- a dashboard and audit logs

### Current state

According to the review, these features are implemented: public application and status tracking, admin review, document verification, masterlist upload, the criteria builder with exports, the dashboard, audit logs and the QR poster. The staff role is deliberately switched off, and the printable form is hidden behind a "Coming Soon" flag. The review lists 10 bugs and risks. None of this has been verified by running the code at this commit.

### How the panel reacted

The panel was positive on the whole. One panelist said "I like it, I like it" about the duplicate flagging \[10:30\]. They asked whether the students could make the changes right away if the project were approved \[12:14\], and told them to act on the suggestions "by tomorrow" \[14:47\]. **The panel will expect to see the changes to the decision-support module at the final defense.**

### Concerns that need attention now

1. **Generated lists are not saved.** The panel asked several times for a saved list, named after the scholarship and viewable inside the system \[03:01–03:10, 07:37–07:58, 11:49–12:01, 13:43\]. Today the builder can only export a file. Its "saved views" store the filters, not the resulting list. **\[Confirmed\]**
2. **The MCDA claim does not match the code.** The students said they used "categories and ranking" (MCDA) \[00:30\]. The panel wants the manuscript to explain MCDA and why that model was chosen \[15:30–15:38\]. But the review found that the MCDA ranking and weighting screens are not imported anywhere. The decision-support module that runs today only filters; it does not rank anyone. **\[Confirmed mismatch\]**
3. **There are no school years, semesters or named scholarship programs.** The panel asked what happens next year and said the process "can't start from zero" \[10:09–10:28\]. The review confirms there is no school-year field. **\[Confirmed\]**
4. **Duplicate flagging is incomplete.** Applications submitted after a masterlist was uploaded are never checked against it. Matching uses names only. **\[Confirmed, review items #5 and #6\]**
5. **The documentation and evaluation are not ready.** The ISO/IEC 25010 survey has not been done, the hardbound manuscript is due, and the MCDA explanation still has to be written \[14:55–15:38\]. **\[Confirmed\]**
6. **The demo failed on stage.** It showed "no data" because there were no applications in the database \[02:19–02:22\]. **\[Confirmed\]**

Two security issues could also come up from a single panel question. Tokens are signed with `'fallback_secret'` if `JWT_SECRET` is missing. Sensitive uploads such as PWD IDs and indigency certificates can be reached publicly, which matters under RA 10173. The JWT fix takes 15 minutes.

### Effort

The Priority 1 development work comes to about **20–24 hours**, which is a lot for two days. Part 8 says what to cut if time runs out. The core that must land is about 14 hours: saved lists, scholarship programs, ranking, demo data and the JWT fix.

## Part 2 – Complete System Understanding

The system moves ZPPSU's paper scholarship process onto a central web application. It puts applications online, builds a profile of each applicant, helps staff verify them and decide, produces official reports and keeps an audit trail. Its decision-support module is meant to recommend, never to decide on its own.

### Purpose and problem

Today, students fill out paper forms. Staff check the documents by hand, type the data in again and build reports such as the CHED/UniFAST Annex 1 workbook manually. The project documentation names the consequences: slow processing, duplicated encoding and little tracking. Above all, there is no easy way to tell whether an applicant **already receives another scholarship** such as TES, CHED or UniFAST.

### Objectives

The objectives below are taken from `docs/project-overview.md`, as quoted in the review.

1. Put scholarship applications online.
2. Build a profile of each applicant: personal, household, income, academic and special-sector details. The special sectors are PWD, solo parent, Indigenous Peoples, indigent, and sports, dance or music.
3. Help staff verify applicants and decide.
4. Produce official reports, including Annex 1.
5. Keep an audit trail.

The following are out of scope by design: automatic approval, AI-based selection, disbursement of funds and a mobile app.

### Users

| User | Role | Status in code |
| --- | --- | --- |
| Applicant (student) | Applies without an account and tracks status by reference number | Working |
| Admin (scholarship office) | Full access: review, verify, decide, screen, export, manage staff | Working |
| Staff | Meant to be the main reviewers, according to the docs | Deliberately switched off: login is rejected with "Staff Portal Coming Soon" |

### Modules and functions

| Module | What it does | Status (review) |
| --- | --- | --- |
| Landing page and Check Status | Public page with a popup that looks up a reference number and shows status, date and rejection remarks | Implemented |
| Application wizard | 11 parts: personal, household, parents, household members, academics; optional PWD, solo parent, IP, sports/arts and indigent sections; certification with RA 10173 consent and a drawn signature | Implemented, validated in the browser only |
| Document upload | Uploads per section, such as grades, PWD ID, NCIP certificate and indigency certificate | Implemented, publicly reachable (risk) |
| Reference number | `APP-YYYY-NNNN`, with a success popup that can be saved as an image | Implemented, about 9,000 possible values per year |
| Printable form | Paper version of the application | Hidden ("Coming Soon") |
| Dashboard | KPI cards; charts by college, priority sector, income and status funnel | Implemented |
| Applications | List, full review page, verification of each document, status with remarks, history | Implemented; status values inconsistent |
| Decision support, step 1: duplicate screening | Upload a TES/CHED/UniFAST list (CSV, XLSX or PDF), skip files already uploaded by hash, match names against Pending applicants, set matches to Flagged; deleting an upload un-flags them | Implemented; runs only when a list is uploaded |
| Decision support, step 2: criteria list builder | Filters, quick views and saved views, about 40 columns, row checkboxes, export to XLSX/CSV/Annex 1 `.xlsm` | Implemented; filter-only, results not saved |
| MCDA ranking and weights (legacy) | `McdaRankingMatrixTab`, `McdaWeightConfigTab`, `McdaDecisionDialog` | Not imported anywhere; server endpoints and tables still exist |
| Audit logs | Logins, status changes, exports, time spent on pages | Implemented |
| Staff management | Create, edit, enable or disable, reset password | Implemented, but staff cannot log in |
| Portal QR poster | QR code for the application page, plus an optional Wi-Fi QR code, using LAN info | Implemented |

### Technology and architecture

- **Frontend:** React with TypeScript on Vite (dev server on port 5173), validated with zod. Philippine region, province, city and barangay data is seeded. **\[Inferred\]** React and Vite are inferred from the `.tsx` files and port 5173.
- **Backend:** a Node.js and TypeScript API on port 5000. JWT access and refresh tokens are carried in `SameSite=strict` cookies. **\[Inferred\]** The server is probably Express with multer, given `upload.any()`, `authRoutes.ts` and `rateLimiter.ts`; confirm in `package.json`.
- **Database:** PostgreSQL through Prisma. The schema is applied with `prisma db push`; there is no migrations folder.
- **File storage:** a local `/uploads` folder in dev and LAN mode, and Supabase Storage with public URLs in production.
- **Reports:** a styled XLSX export and an Annex 1 `.xlsm` that is filled in without breaking its macros.
- **Tests:** backend unit tests for filtering and exports, run by a custom script. There are 15 Playwright end-to-end specs, and most of them fake the login. There is no CI.

### Inputs, processes and outputs

| Inputs | Processes | Outputs |
| --- | --- | --- |
| Applicant form data across 11 parts | Validation in the browser; reference number generation | Stored application; reference number |
| Uploaded supporting documents | Admin verification of each document | Verified or unverified flags; remarks |
| Admin status decisions | Status update with history and audit log | Status shown to the applicant |
| TES/CHED/UniFAST masterlists | Hash check; name matching against Pending applicants | Flagged applicants; upload history |
| Filter criteria | Criteria filtering over applications | On-screen list; XLSX, CSV or Annex 1 export |
| Everything above | Aggregation | Dashboard KPIs and charts; audit logs |

### Workflow as built

1. The applicant completes the wizard and submits. The system issues `APP-YYYY-NNNN` and sets the status to Pending.
2. The admin reviews the application, verifies each document and sets it to Approved, Rejected or Flagged, with remarks.
3. Separately, the admin uploads a beneficiary masterlist. Pending applicants whose names match are set to Flagged.
4. The admin filters applicants in the criteria builder and exports a file.
5. The applicant checks their status using the reference number.

The workflow breaks in three places. The list produced in step 4 exists only as a downloaded file. "Approved" in step 2 is read as both "eligible" and "scholar": the panel asked "Approved, is he a scholar already?" and the student answered "only in the list" \[05:40–05:44\]. And nothing records which school year or which scholarship any of this belongs to.

### Workflow the panel expects

The panel described its own model with an enrollment analogy \[07:08–07:37\]. Approving an application only means the applicant meets the general requirements and is eligible for any scholarship \[05:48\]. The decision-support module then runs **only on that eligible pool, for one named scholarship**. Its result is saved as a fixed list \[13:43\]. Awarding the scholarship is a separate, final step taken by a person. The diagram below shows the target flow.

&#91;embedded content: target workflow · 6 steps, applicant to awarded scholar\]

The two highlighted steps are new. A Flagged applicant goes no further until the admin confirms or clears the match.

## Part 3 – Panelists' Feedback Analysis

The panel's feedback comes down to one demand: **the decision-support module must generate a named, saved, fixed list for each scholarship and school year, viewable inside the system, and the students must be able to explain and justify the model behind it.** Every other comment supports that demand, or concerns documentation and evaluation. Each item below gives: what was said, what it means, why it matters, the current state, and the action to take.

### F1. "What model did you use, and why?" \[00:10, 00:30–01:06\]

- **Said:** The panel asked what model the system uses. A student answered "categories and ranking" and called it "MCDCR" (most likely MCDA). The student justified it by saying the scholarship sponsor needs to see every criterion, such as "only IT" for course.
- **Means:** The panel wants a named decision model and a reason for choosing it.
- **Why it matters:** This is the academic core of a decision support system, and it is the thesis' main claim.
- **Current state:** The live module filters ("categories") but does not rank. The MCDA screens are unused legacy code. **\[Confirmed mismatch\]**
- **Action:** Make the claim true. Add a simple, explainable ranking (Simple Additive Weighting) to the generated list (task P1-6). Describe the module as two stages: screening, then ranking.

### F2. "Is that really all the variables you need?" \[01:09–01:29\]

- **Said:** The panel asked whether those few criteria are enough. The student said there are more, depending on the sponsor (garbled line about a city or technology scholarship). **\[Inferred\]**
- **Means:** The panel wants to know where the criteria come from and whether they are complete.
- **Action:** Document the source of each criterion: the sponsor's requirements, the Annex 1 fields and the special sectors captured in the form. Let each scholarship program carry its own default criteria (P1-4).

### F3. The demo showed no data \[01:48–02:32\]

- **Said:** The student filtered for PWD and Indigenous applicants, and nothing appeared: "no data came out because there are no applications." The panel asked them to show records that do exist.
- **Why it matters:** An empty demo cannot prove that anything works, and it costs credibility.
- **Action:** Seed realistic demo data covering every filter the demo will use. Rehearse with it, and keep a database dump to restore it (P1-9).

### F4. "That isn't saved. Export only?" \[02:52–03:15\]

- **Said:** The panel asked for the list. The student said it could be exported. The panel answered that it is not saved: export is not the same as saving it in the system.
- **Means:** The list the system generates must be stored as a record, not just downloaded.
- **Current state:** Export only. "Saved views" store the filters, not the resulting names. **\[Confirmed\]** Whether saved views live in the database or in localStorage needs verification.
- **Action:** Add a GeneratedList record (P1-5).

### F5. Confusion about Application, Decision and Approval \[03:26–05:06\]

- **Said:** A panelist walked through a hypothetical applicant ("Gelf" or "Gab") and asked whether the name appears in the decision module and then goes back to applications. The panel asked whether the process is "still manual", and how Application relates to Decision.
- **Means:** The panel could not tell the order of the steps, or what each status means.
- **Why it matters:** If the panel cannot follow the workflow, it will doubt the design.
- **Action:** Fix the order (verify, then mark eligible, then generate a list per scholarship, then save, then award), and rename the status labels (P1-2). Present the flow as one diagram in the manuscript and on a slide.

### F6. "Approved, is he a scholar already?" → "Only in the list" \[05:38–05:55\]

- **Said:** The panel confirmed that application approval only means the applicant qualifies for any scholarship \[05:48\], then asked where the masterlist of scholars is \[05:55\].
- **Means:** There is no step that records "awarded", and no place to see who the scholars are.
- **Action:** Add an award decision to each entry of a finalized list (P1-5). That list then serves as the masterlist of scholars.

### F7. "They can still check the fund" \[05:06\] (student's claim)

- **Said:** A student said that in the decision step, the office checks whether funds are available.
- **Risk:** The system has nothing about funds or slots. If asked "show me where", the students cannot. **\[Confirmed by the review's silence\]**
- **Action:** Add a slot count to each scholarship program, and highlight the top N ranked applicants (P1-4, P1-6). Present disbursement and budgeting as out of scope.

### F8. The panel's own model: "Whose data gets checked? Only theirs" \[07:08–07:37\]

- **Said:** The panel used an enrollment analogy: those who passed the requirements are approved, and the decision module checks only their data.
- **Action:** When generating a list, use only applicants who are Approved (eligible), not Flagged, and in the selected school year. Enforce this on the server.

### F9. "Show me the list generated today... it must be saved... with a table: Generated Decision Support for Coronel Scholarship" \[07:37–08:51, 13:19–13:23\]

- **Said:** The panel asked to see the list generated that day. It must be saved, with a table titled after the scholarship. The name "Coronel" is uncertain: it appears as "Coronel's Ownership" and "Moronel", so confirm it. The panel also asked, "What is the name of the scholarship there?"
- **Action:** Add a Generated Lists page, and title each list by program, school year and semester (P1-4, P1-5).

### F10. "Reset criteria, a name for the type of scholarship, change the criteria, save and generate" \[11:49\]

- **Said:** This is close to a direct feature specification.
- **Action:** Add a Reset Criteria button. Selecting a scholarship program loads its default criteria. Add a Save & Generate action (P1-7, P1-5).

### F11. "Instead of downloading Excel, it's right there in your system" \[10:54–12:01\]

- **Said:** Since students apply online, the office should not depend on Excel files. The list should be viewable in the system. **\[Inferred meaning: the garbled lines at 11:11–11:39 refer to the office still uploading and formatting Excel files\]**
- **Action:** Add a list detail page in the system. Keep exports for official reports such as Annex 1, but stop treating export as the main output.

### F12. "Once it generates, the names must be fixed" \[13:33–13:43\]

- **Said:** If the list is generated again, or the Excel file is edited, the names change. Once generated, the list should be fixed.
- **Means:** A generated list must be an immutable snapshot.
- **Action:** Store a snapshot of each entry, and lock the list once it is finalized (P1-5).

### F13. Flagging: "It can't be flagged if it's not tagged... maybe already awarded before" \[09:45–10:07\]

- **Said:** The panel looked at a flagged applicant. It noted that the system can only flag someone who appears in an uploaded list, and asked about people awarded previously.
- **Current state:** Matching runs only when a masterlist is uploaded. Later applicants are never checked. Matching uses names only, and ignores student IDs and middle names. **\[Confirmed, review #5 and #6\]**
- **Action:** Check each new application at submission, and match on student ID and middle initial (P1-8). Show the applicant's previous awards (P1-3).

### F14. "Next year, new scholarship, how? ... Start from zero again? It can't start from zero" \[10:09–10:28\]

- **Said:** Scholarships run every year or every semester. If a student re-applies, the system must not start over from nothing.
- **Current state:** There is no school-year or semester field, so the system cannot separate cycles or detect "already awarded this year". **\[Confirmed, review: Missing features\]**
- **Action:** Add school year and semester to applications and lists, plus a panel showing each applicant's history (P1-3). Without applicant accounts, the history is linked by student ID or by name and birthdate. Prefilling a returning applicant's form is optional (P3).

### F15. Positive signal: "I like it" \[10:30–10:34\]

- The duplicate screening impressed the panel. Keep it prominent in the demo, and make sure it works live (P1-8).

### F16. "If we approve this, can you do it right away?" and "Do the suggestions by tomorrow" \[12:14, 14:47\]

- The panel made its expectations explicit and set a deadline. The final defense will check whether these changes were made. Do not present anything unfinished as finished.

### F17. ISO/IEC 25010 survey \[14:55–15:25\]

- **Said:** Run the ISO survey that other groups used, with students, especially those who will apply for scholarships. **\[Inferred: "IEC, IESCO" = ISO/IEC 25010\]**
- **Action:** The students should get the department's standard ISO/IEC 25010 instrument from other groups or their adviser, run it through Google Forms, and compute weighted means. This is documentation work, not code.

### F18. Documentation must be hardbound and ready \[15:25\]

- **Said:** The panel had not seen the documentation, and it must be hardbound and ready on site.
- **Action:** Finish the manuscript in parallel with development. Make sure every feature it describes matches what the demo shows.

### F19. "Discuss what MCDA means, its function, why it's needed, and why you used it among all the models" \[15:30–15:38\]

- **Action:** Add a manuscript section covering what MCDA is, the method used (SAW), its role in the system, and a comparison with AHP and TOPSIS explaining the choice. Part 6 gives the answers.

### F20. Unclear items to confirm with the students

- "Seventeen" and "seventy" \[14:26–14:38\] may be a date, a time slot or a completion score.
- "Who is the adviser? What did the groups at the finals do? ... UK" \[15:45–15:51\].
- The opening exchange with "Sir Roman" \[00:05–00:09\].

## Part 4 – System Gap Analysis

The analysis finds 30 gaps: 13 are Priority 1, 8 are Priority 2 and 9 are Priority 3. The tag after each gap gives its evidence type: **C** = confirmed in the review or the transcript, **I** = inferred, **E** = extra (not requested by the panel). Task IDs such as P1-5 refer to Part 5.

| # | Identified Gap | Evidence/Panelist Feedback | Impact | Recommended Solution | Priority |
| --- | --- | --- | --- | --- | --- |
| G1 | Generated lists are not saved; export is the only output (C) | \[02:52–03:15\], \[07:37–07:58\], \[11:49–12:01\]; review: the criteria builder only exports | Fails the panel's main request | GeneratedList and GeneratedListEntry tables, a Save & Generate action, and list and detail pages (P1-5) | P1 |
| G2 | No scholarship program entity: no name, sponsor, slots or default criteria (C) | \[07:58\] "for Coronel Scholarship", \[13:19–13:23\] "What's the name of the scholarship?" | Lists cannot be named or grouped by scholarship | ScholarshipProgram table and a small admin form (P1-4) | P1 |
| G3 | MCDA is claimed, but the live module does not rank (C) | \[00:30\], \[15:30–15:38\]; review: MCDA screens not imported | Thesis claim with no working feature behind it | SAW ranking inside list generation, reusing the legacy scoring code only if it works (P1-6) | P1 |
| G4 | No reset criteria and no per-scholarship default criteria (C) | \[11:49\] | Panel's direct request | Reset button; load criteria from the program; save as program default (P1-7) | P1 |
| G5 | No school year or semester; no re-application history (C) | \[10:09–10:28\]; review: "No academic year/semester tracking" | Cycles cannot be separated; "already awarded" cannot be detected | `schoolYear` and `semester` fields stamped by the server; history panel (P1-3) | P1 |
| G6 | "Approved" has two meanings, and there is no awarded step (C) | \[05:38–05:55\], \[04:03–05:06\] | The panel could not follow the workflow | Show Approved as "Eligible"; record the award decision on finalized list entries (P1-2, P1-5) | P1 |
| G7 | Status values are inconsistent, and any string is accepted (C) | Review #7 | A typo removes an application from every count; demo numbers may not add up | Whitelist the statuses, clean up the data, return 400 on unknown values (P1-2) | P1 |
| G8 | New applications are never checked against masterlists already uploaded (C) | Review #5; \[09:45–10:07\] | A live demo of a late applicant would fail to flag; contradicts the docs | Run matching at submission (P1-8) | P1 |
| G9 | Fragile name-only matching: student ID unused, middle names ignored, "ñ" edge cases (C) | Review #6 | False positives on common Filipino names; missed matches | Normalize names; match on ID, then name plus middle initial; show a confidence label (P1-8) | P1 |
| G10 | Demo has no data (C) | \[02:19–02:22\] | Nothing can be shown working | Seed script, sample masterlist, restorable dump, backup video (P1-9) | P1 |
| G11 | Tokens are signed with `'fallback_secret'` when `JWT_SECRET` is missing (C) | Review #3 | Anyone could forge an admin token | Refuse to start without the secret (P1-1) | P1 |
| G12 | No ISO/IEC 25010 evaluation (C) | \[14:55\] | Required chapter content | Students run the department's instrument (P1-10) | P1 |
| G13 | Manuscript lacks the MCDA explanation and must be hardbound; it may describe features that differ from the code (C/I) | \[15:25–15:38\]; review: outdated docs | Inconsistency is easy for the panel to catch | Update the methodology and design chapters to match the code (P1-10) | P1 |
| G14 | Uploaded documents (PWD IDs, signatures) are publicly reachable; Supabase URLs are public (C) | Review #1; RA 10173 consent in the form | Data-privacy violation; a likely panel question | Authenticated file route; private bucket with signed URLs (P2-1) | P2 |
| G15 | Login rate limiting is commented out, although the docs claim it exists (C) | Review #2 | Brute-force risk; docs do not match code | Re-enable it; skip it in the test environment (P2-2) | P2 |
| G16 | No server-side validation; `upload.any()` accepts any file type (C) | Review #4 | Bad data and malicious uploads | multer `fileFilter` whitelist; check key required fields on the server (P2-3) | P2 |
| G17 | No slots or fund capacity (I) | Student claim at \[05:06\] | The claim cannot be demonstrated | `slots` on the program; highlight the top N (folded into P1-4 and P1-6) | P2 |
| G18 | No backend tests for matching, submission or the new list logic (C) | Review: Tests | The core logic is unverified | Unit tests for SAW, matching and generation (P2-4) | P2 |
| G19 | Leftover code: unused legacy MCDA screens, `server/src_tmp.txt` (C) | Review: Leftover code | Confusing if the panel looks at the code | Delete or archive after P1-6 (P2-5) | P2 |
| G20 | Reference numbers are guessable (about 9,000 per year), and status lookup needs only the number (C/E) | Review #1 | Enumeration of other applicants' status | Require birthdate together with the reference number for status checks (P2-6) | P2 |
| G21 | The current school year cannot be changed from the UI (E) | Follows from G5 | Needs a code or DB edit every cycle | Small settings form (P2-7) | P2 |
| G22 | Admin pages trust localStorage (C) | Review #8 | Cosmetic exposure only; the API stays protected | Check `/auth/me` on load | P3 |
| G23 | No pagination (C) | Review #9 | Slow with thousands of rows | Server pagination | P3 |
| G24 | No CSRF tokens beyond SameSite (C) | Review #10 | Low risk with `SameSite=strict` | Double-submit token | P3 |
| G25 | Staff role is disabled, although the docs make staff the main reviewers (C) | Review: Users | A likely panel question | Do not enable it now; present it as a limitation | P3 |
| G26 | No email or SMS notification to applicants (C) | Review: Missing features | Applicants must check manually | Future work | P3 |
| G27 | No "Request further verification" status (C) | Review: Missing features | Docs do not match code | Future work, or remove it from the docs | P3 |
| G28 | The wizard does not save drafts (C) | Review: Missing features | Data lost on refresh | localStorage draft | P3 |
| G29 | Printable form is hidden (C) | Review: Missing features | Minor | Leave it hidden; do not demo it | P3 |
| G30 | No CI; 4 files over the 500-line limit; outdated `api.md` and schema docs (C) | Review | Maintainability | After the defense | P3 |

## Part 5 – Detailed Development Roadmap

The Priority 1 code work takes about 20–24 hours across 10 tasks (P1-0 to P1-9). P1-10 is the students' documentation work and runs in parallel. All Priority 1 database changes should go into a single schema update, so `prisma db push` runs once. Model and field names below are suggestions: match them to the actual `schema.prisma`, including the type of the `Application` id.

### Summary

| Task | Module | Complexity | Estimate | Depends on |
| --- | --- | --- | --- | --- |
| P1-0 Baseline, freeze and verify assumptions | All | Low | 1.5 h | — |
| P1-1 Remove the JWT fallback secret | Auth | Low | 0.25 h | — |
| P1-2 Normalize statuses; relabel Approved as Eligible | Applications | Low | 1.5 h | P1-0 |
| P1-3 School year, semester and applicant history | Applications, wizard submit | Medium | 3 h | P1-0 |
| P1-4 Scholarship programs | Decision support | Low–Medium | 2 h | — |
| P1-5 Saved, frozen generated lists with award decisions | Decision support | High | 6–7 h | P1-2, P1-3, P1-4 |
| P1-6 SAW (MCDA) ranking | Decision support | Medium | 3–4 h | P1-4; feeds P1-5 |
| P1-7 Reset and load criteria per program | Criteria builder (UI) | Low | 1 h | P1-4 |
| P1-8 Screening at submission and better name matching | Duplicate screening | Medium | 2–3 h | P1-0 |
| P1-9 Demo data, demo database dump and backup video | Seed scripts | Low | 2 h | All of the above |
| P1-10 ISO 25010 survey and manuscript (students) | Documentation | Medium | Parallel | — |

### Priority 1 – Critical (must fix)

#### P1-0. Baseline, freeze and verify assumptions

- **Steps:**
  1. Create a branch from `6700f91` (for example `defense-final`) and tag the starting point.
  2. Run `cd server && npm test`, `cd client && npm run build` and `npm run test:e2e`. Write down which ones fail.
  3. Take a database dump with `pg_dump`.
  4. Answer these questions by reading the code. Each answer changes a later task:
     - Does the legacy MCDA server code compute a normalized weighted sum, and does it still run? (decides P1-6)
     - Are "saved views" stored in the database or in localStorage?
     - Does the wizard collect a student ID number, a birthdate and a numeric GWA? Which grading scale is used (1.00 best, 5.00 failing)?
     - Is family income stored as a number or only as a bracket?
     - Is the criteria filter a reusable server-side function? The unit tests suggest it is.
     - Which status values actually exist in the data? Run `SELECT status, COUNT(*) … GROUP BY status`.
- **Expected result:** a known-good starting point and no surprises later.
- **Verification:** the test results are recorded, and the dump restores into a fresh database.

#### P1-1. Remove the JWT fallback secret

- **Backend:** put the configuration in one `config.ts` that reads `JWT_SECRET` and `JWT_REFRESH_SECRET`. Throw an error at startup if either is missing or shorter than 32 characters. Replace all three `'fallback_secret'` usages with it.
- **Verification:** with `JWT_SECRET` unset, the server refuses to start. With it set, admin login still works.

#### P1-2. Normalize statuses; relabel Approved as Eligible

- **Backend:**
  - Add `const APPLICATION_STATUSES = ['Pending','Flagged','Approved','Rejected'] as const`.
  - In `updateApplicationStatus`, return 400 for any other value.
  - Remove the code paths that accept the aliases `Pending Review` and `Accepted`.
- **Database:** one-time fix: `UPDATE … SET status='Pending' WHERE status='Pending Review'` and `UPDATE … SET status='Approved' WHERE status='Accepted'`.
- **Frontend:** keep the stored value `Approved`, but display it as **"Eligible"**, with a tooltip saying the applicant is verified and qualified but not yet a scholar. Apply this in the list, review page, dashboard and the applicant's status popup. Changing only the label avoids touching the stored data.
- **Verification:** a PATCH with the value `Aproved` returns 400. The dashboard status counts add up to the total number of applications.

#### P1-3. School year, semester and applicant history

- **Database:** add `schoolYear String @default("2026-2027")` and `semester String @default("1st")` to `Application`, with an index on both. Add a small `SystemSetting` table (`key`, `value`), seeded with `currentSchoolYear` and `currentSemester`.
- **Backend:**
  - On submission, set the cycle on the server from `SystemSetting`. Never take it from the client.
  - Add `schoolYear` and `semester` filters to the applications list and the criteria filter. They default to the current cycle.
  - Add `GET /api/applications/:id/history`. It returns the applicant's other applications, matched by student ID if both records have one, otherwise by normalized last name, first name and birthdate. It also returns any list entries with the decision `Awarded`.
- **Frontend:** on the review page, add a "Previous records" card showing school year, status, and any awards with their program. Add a school year selector to the Applications page and the criteria builder.
- **Defense answer to "can't start from zero":** each new cycle is a new application record, but the applicant's history stays linked and visible to the office.
- **Verification:** seed an applicant awarded in 2025–2026 who applies again in 2026–2027. The card shows the earlier award, and the default list for 2026–2027 contains only the new application.

#### P1-4. Scholarship programs

- **Database:**

```prisma
model ScholarshipProgram {
  id          Int      @id @default(autoincrement())
  name        String   @unique          // e.g. "Coronel Scholarship" (confirm the real name)
  sponsor     String?
  description String?
  slots       Int?                       // number of grantees the fund covers
  criteria    Json                       // default filter config, same shape as the builder's filters
  weights     Json?                      // SAW weights, e.g. {"gwa":0.35,"income":0.35,"sector":0.2,"household":0.1}
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  lists       GeneratedList[]
}
```

- **Backend:** `GET/POST/PATCH /api/scholarship-programs`, admin only. Validate the request body with zod on the server: a name is required, `slots` must be at least 1, and the weights must add up to 1 within ±0.001. Write each change to the audit log.
- **Frontend:** add a "Scholarship Programs" tab inside Decision Support. It shows a table of programs and a form with name, sponsor, slots, weights (four number inputs with a live total) and a "Use current filters as default criteria" button. Deactivate programs instead of deleting them.
- **Verification:** create a program, then reload the page and the program is still there. A weight total of 0.9 is rejected with a clear message.

#### P1-5. Saved, frozen generated lists with award decisions

This is the panel's main request. Ranks and membership are **fixed when the list is generated**; nothing ever regenerates an existing list. Before finalizing, the admin can delete a wrong list and generate a new one. Finalizing locks the list completely.

- **Database:**

```prisma
model GeneratedList {
  id               Int       @id @default(autoincrement())
  programId        Int
  program          ScholarshipProgram @relation(fields: [programId], references: [id])
  title            String    // "Coronel Scholarship – SY 2026-2027, 1st Semester"
  schoolYear       String
  semester         String
  criteriaSnapshot Json      // exact filters used
  weightsSnapshot  Json      // exact weights used
  status           String    @default("Generated")   // Generated | Finalized
  generatedById    Int       // match the admin user id type
  generatedAt      DateTime  @default(now())
  finalizedAt      DateTime?
  entries          GeneratedListEntry[]
  @@index([programId, schoolYear, semester])
}

model GeneratedListEntry {
  id              Int     @id @default(autoincrement())
  listId          Int
  list            GeneratedList @relation(fields: [listId], references: [id], onDelete: Cascade)
  applicationId   String  // match Application.id type
  rank            Int
  score           Float
  breakdown       Json    // per-criterion normalized values and weights
  snapshot        Json    // name, student ID, ref no, college, program, year, sex, GWA, income, sectors
  alreadyAwarded  String? // name of another program awarded this cycle, if any
  decision        String  @default("Pending")  // Pending | Awarded | Not Awarded
  decidedAt       DateTime?
  @@unique([listId, applicationId])
}
```

- **API (all admin only; every write goes to the audit log):**

| Method and path | Purpose | Rules |
| --- | --- | --- |
| `POST /api/generated-lists` | Generate and save a list | Body: `programId`, `schoolYear`, `semester`, `criteria`, optional `weights`. The server recomputes everything and never trusts applicant IDs sent by the client. |
| `GET /api/generated-lists?programId=&schoolYear=` | List the saved lists | Returns the title, count, date, user and status |
| `GET /api/generated-lists/:id` | Show one list | Returns the header and the ranked entries from the snapshot |
| `PATCH /api/generated-lists/:id/entries/:entryId` | Record an award decision | Only while the list is Generated; the decision must be in the allowed set |
| `POST /api/generated-lists/:id/finalize` | Lock the list | After this, every write returns 409 |
| `DELETE /api/generated-lists/:id` | Remove a wrong list | Only while the list is Generated |
| `GET /api/generated-lists/:id/export?format=xlsx\|csv\|annex1` | Export | XLSX and CSV come from the snapshot. Annex 1 uses the existing filler on entries marked Awarded. |

- **Generation logic:**

```text
generateList(programId, schoolYear, semester, criteria, weights?):
  program  = findProgram(programId)                       or 404
  pool     = applications WHERE status='Approved'         -- eligible only (panel, 07:22)
                         AND schoolYear=? AND semester=?
  eligible = applyCriteria(pool, criteria)                -- reuse the existing server filter
  if eligible is empty: return 422 "No eligible applicants match these criteria"
  ranked   = rankSAW(eligible, weights ?? program.weights) -- P1-6
  awarded  = map applicationId -> programName for entries with decision='Awarded'
             in other lists of the same schoolYear and semester
  in one transaction:
    create GeneratedList(title = program.name + " – SY " + schoolYear + ", " + semester + " Semester",
                         criteriaSnapshot = criteria, weightsSnapshot = weights used)
    create one GeneratedListEntry per ranked applicant:
         rank, score, breakdown, snapshot = selected fields, alreadyAwarded = awarded[id]
  writeAudit("GENERATE_LIST", listId, count)
  return listId
```

- **Frontend:**
  - **In the criteria builder:** a **"Save & Generate List"** button opens a dialog to pick the program, school year and semester. The title is a read-only preview.
  - **New "Generated Lists" page:** a table of program, school year and semester, number of applicants, generated by, date and a status badge. It can be filtered by program and school year.
  - **List detail page:**
    - A header titled "Generated Decision Support List – *Program* – SY …".
    - The criteria used, shown as chips, and the weights used.
    - A ranked table with rank, score (0–100), name, college and program, GWA, income and sectors.
    - An "Already awarded: X" warning badge, and a highlight on the top N rows when N = slots.
    - A decision dropdown on each row; the Finalize, Delete and Export buttons.
- **Validation and errors:** program and cycle are required. Return 404 for an unknown program, 422 for an empty result and 409 for changes to a finalized list. The whole save runs in a database transaction, so a failure leaves nothing half-written.
- **Verification:**
  1. Generate a list, then edit one applicant's income in the database. Reopen the list: the snapshot is unchanged.
  2. Finalize the list. Deleting it, or changing a decision, returns 409.
  3. The XLSX export matches the on-screen order.
  4. A Flagged or Pending applicant never appears in a list.
  5. An applicant awarded in program A shows the warning badge in program B for the same cycle.

## Part 6 – Final Defense Preparation

The panel will return to three things: the model (MCDA, and why), the saved list per scholarship, and what happens next school year. Every answer below assumes the matching Part 5 task is done. **If a task is not done, the students must say it is planned, not claim it exists.**

### Technical explanations the students must master

1. **What MCDA is.** Multi-Criteria Decision Analysis is a family of methods for ranking options against several criteria at once, using weights that express how important each criterion is.
2. **The two-stage design.** Screening (hard filters set by the sponsor) comes first, then ranking (SAW) among those who pass. The system recommends, and a person decides.
3. **SAW in one sentence.** Each criterion is scaled to 0–1, so different units can be compared, multiplied by its weight and added up. Benefit criteria count higher as better; cost criteria count lower as better.
4. **Snapshot and immutability.** A generated list stores copies of the data it was built from, so it never changes after generation, and finalizing it locks it.
5. **Duplicate screening.** Names are normalized, then matched by student ID or by name plus middle initial against uploaded TES, CHED and UniFAST lists. This happens on upload and on every new submission. The admin confirms each flag.
6. **Status meanings.** Pending (not yet reviewed), Flagged (possible existing beneficiary), Eligible (stored as Approved), Rejected; then Awarded or Not Awarded on a list entry.
7. **Data privacy (RA 10173).** Consent is captured in part 11. Only admins can access the data. State the document-access fix only if P2-1 is done.

### Worked SAW example (put it on a slide and in the manuscript)

The weights are GWA 0.35 (cost), income 0.35 (cost), sectors 0.20 (benefit) and household size 0.10 (benefit).

| Applicant | GWA | Income (PHP/month) | Sectors | Household | r GWA | r Income | r Sector | r Household | Score | Rank |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C | 2.00 | 5,000 | 2 | 7 | 0.000 | 1.000 | 1.0 | 1.000 | 65.0 | 1 |
| A | 1.50 | 8,000 | 1 | 6 | 0.667 | 0.700 | 0.5 | 0.667 | 64.5 | 2 |
| B | 1.25 | 15,000 | 0 | 4 | 1.000 | 0.000 | 0.0 | 0.000 | 35.0 | 3 |

Here is A's score worked out: 100 × (0.35×0.667 + 0.35×0.700 + 0.20×0.5 + 0.10×0.667) = 64.5. The same numbers should be the expected values in the P1-6 unit test. Expect a follow-up: "So the student with the best grades ranks last?" The answer: for a need-based scholarship, yes, because the sponsor weighted need. For a merit scholarship, the sponsor sets a higher GWA weight, and the ranking changes with it.

### Why SAW and not another method

| Method | How it works | Why it was not chosen |
| --- | --- | --- |
| **SAW (chosen)** | Normalize, multiply by the weights, sum | — Transparent; staff can check it by hand; weights come straight from the sponsor |
| AHP | Derives weights from pairwise comparisons of the criteria, with a consistency check | Every sponsor would need a pairwise survey; harder to explain; AHP could supply the weights in a future version |
| TOPSIS | Ranks by distance to an ideal and an anti-ideal solution | More complex, gives similar rankings on few criteria, and is harder to explain to an applicant who asks why |

### Likely questions and suggested answers

**About the problem and objectives**

1. **What problem does your system solve?** The office processes scholarships on paper. That causes slow processing, repeated encoding and no reliable way to tell whether an applicant already holds TES, CHED or UniFAST. Our system puts applications online, profiles each applicant, flags possible existing beneficiaries and generates a ranked, saved list for each scholarship.
2. **Why "decision support" and not automatic selection?** Scholarship decisions affect students' lives and involve documents that only people can verify. The system recommends and ranks, and an admin records every award. Automatic approval is out of scope by design.
3. **Who are the users, and why is there no staff login?** Applicants and admins. Staff accounts exist but are disabled for this release, so that every decision is made by an accountable admin. Staff access is future work. *Follow-up: "Then why do you have staff management?" It is prepared for that next phase.*

**About the model**

4. **What is MCDA, and why does your system need it?** See explanations 1 and 2. Sponsors have several criteria at once, such as grades, need and sector. Without a model, the office ranks applicants by feel. With SAW, every rank can be explained.
5. **Which method did you use, and why that one?** SAW. Use the comparison table above.
6. **Where did the criteria and weights come from?** From the sponsor's requirements and the fields the office already reports in Annex 1. The weights are set per scholarship program by the admin, and the defaults were confirmed with the office. *Only say this if they really were confirmed; otherwise say "configurable by the office."*
7. **Is GWA a benefit or a cost criterion?** A cost criterion, because 1.00 is the highest grade in our grading scale, so a lower GWA is better.
8. **What happens when two applicants have the same score?** Ties are broken by lower income, then better GWA, then earlier submission.
9. **Can the admin go against the ranking?** Yes. The rank is a recommendation. The admin records Awarded or Not Awarded on each entry, and the audit log records who decided and when.
10. **What if an applicant has missing data?** That criterion scores 0 and the row shows a "missing data" badge, so the admin sees it rather than the system hiding it.

**About lists and workflow (the mock defense's weak spot)**

11. **Show me the generated list for the Coronel Scholarship.** Open Generated Lists, then the list. Point out the title, the criteria and weights used, the rank and score, and the top N slots.
12. **What if the applicant's data changes after the list is generated?** The list keeps a snapshot, so it does not change. That is why a list can serve as an official record \[13:43\].
13. **What is the difference between Eligible (Approved) and Awarded?** Eligible means the documents were verified and the applicant qualifies for any scholarship. Awarded is decided per scholarship on a finalized list.
14. **What happens next school year?** Each application belongs to a school year and semester. A returning student submits a new application, and the office sees their previous applications and awards on the review page. Lists are per cycle. *Follow-up: "Does the student re-type everything?" Yes, for now: we have no student accounts, and prefilling is future work. Since income and grades change each year, fresh data is also needed.*
15. **What if the scholarship fund is limited?** Each program has a slot count, and the top N are highlighted. Budgeting and disbursement are out of scope.

**About duplicate screening**

16. **How do you know a student already receives TES?** The office uploads the official beneficiary list. The system matches it by student ID, or by normalized name plus middle initial, and flags matches for review. It never auto-rejects.
17. **What if the student applies after the TES list was uploaded?** Every new submission is checked against all stored lists. *Only if P1-8 is done.*
18. **What about common names, or names with ñ?** Names are normalized, so Ñ becomes N on both sides. A first and last name alone gives only a "review" level match; a middle initial or a student ID is needed for a stronger one. False positives are possible, which is why a person confirms each flag.
19. **Why not just compare student IDs?** Official lists don't always carry our student ID. When both sides have it, it takes priority.

**About the database and architecture**

20. **Explain your main tables.** Applications (with school year), documents, masterlist uploads and rows, scholarship programs, generated lists, list entries, audit logs and users. Draw the ERD with the three new tables.
21. **Why store a JSON snapshot instead of joining to the application?** So the list is fixed as it was on the day it was generated, as the panel asked.
22. **Why PostgreSQL and Prisma?** A relational database fits linked records such as applications, lists and entries, and PostgreSQL supports JSON columns. Prisma gives type-safe queries in TypeScript.
23. **Why export to Excel if everything is online?** Lists live in the system. Export exists because CHED and UniFAST require the official Annex 1 workbook.

**About security and privacy**

24. **How is the admin authenticated?** With JWT tokens in `SameSite=strict` cookies, and the server refuses to start without a secret key. *Before claiming the cookies are HttpOnly, check `authRoutes.ts`.*
25. **How do you protect PWD IDs and indigency certificates?** If P2-1 is done: files are only served to a logged-in admin, and production uses private storage with expiring links. If it is not done, say honestly that hardening file access is the next step.
26. **Can someone brute-force the admin login?** Only claim rate limiting if P2-2 is done.
27. **Can someone look up another student's status?** The status check shows only status, date and remarks. If P2-6 is done, it also requires the birthdate.

**About testing and evaluation**

28. **How did you test?** Backend unit tests (criteria filtering, exports, Annex 1, plus SAW and matching if P2-4 is done) and 15 Playwright end-to-end specs. Most e2e tests simulate the login; say so if asked.
29. **What were your ISO 25010 results?** Report the weighted means for each characteristic and the respondent groups, from the survey (P1-10).
30. **What are the limitations?** No notifications; staff role disabled; matching depends on the quality of the official list; no disbursement; no pagination for very large volumes; applicants re-enter their data each cycle.

### Recommended demo flow (about 12 minutes)

Restore the demo database first. Each step names what it proves.

1. **Landing page and QR poster:** students can reach the portal on campus.
2. **Submit one application live:** prepare the data and files in advance, and have a backup applicant from the same TES file. The reference number appears.
3. **Check Status with that reference number:** Pending, or Flagged if the name is on the TES file, which shows screening at submission (P1-8).
4. **Admin login, then the dashboard:** the KPIs and charts are populated.
5. **Applications:** open one, verify documents, mark it Eligible. Show the "Previous records" card on the returning applicant (P1-3).
6. **Decision Support, duplicate screening:** show the uploaded TES list and the flagged applicants with their confidence labels.
7. **Scholarship Programs:** show the Coronel Scholarship's slots, criteria and weights.
8. **Criteria builder:** load the Coronel criteria, reset, adjust, then Save & Generate.
9. **Generated Lists:** open the new list, explain rank and score with the breakdown, the top N slots and the "already awarded" badge. Mark the awards, then finalize.
10. **Show immutability:** try to delete the finalized list. The system refuses.
11. **Export:** XLSX of the list, and Annex 1 for the awarded entries.
12. **Audit log:** shows the generation, the awards and the exports.

### Follow-up questions to rehearse

- "Change one weight and generate again: why did the order change?"
- "What happens if you upload the same TES file twice?" Answer: it is skipped by its file hash.
- "Who can finalize a list? Can it be undone?" Only an admin, and no. A mistake is corrected with a new list, and both stay on record.
- "Where in your code is SAW computed?" Point to `rankSAW` and its unit test.
- "What would you do with more time?" Name the P3 list.

## Part 7 – Final Recommendations

Spend the two days on the decision-support module and the demo, and change nothing else that could break.

### Must be complete before December 16

- The JWT secret no longer falls back to a default (P1-1).
- Statuses are normalized and "Approved" is shown as "Eligible" (P1-2).
- Scholarship programs exist, with slots and weights (P1-4).
- Lists are saved, named, frozen and finalizable, with award decisions and exports (P1-5).
- SAW ranking is live in those lists, with a unit test that matches the worked example (P1-6).
- Applications carry a school year and semester (P1-3, at least the fields and the filter).
- A seeded demo database, a restore command and a backup video exist (P1-9).
- The students have the ISO 25010 results and a hardbound manuscript that matches the code, including the MCDA chapter (P1-10).

### Improve if time permits, in this order

1. The applicant history card (the rest of P1-3).
2. Screening at submission and the matching fixes (P1-8). Treat these as nearly critical if the demo will show a late applicant being flagged.
3. Re-enabling rate limiting (P2-2), deleting leftovers (P2-5) and restricting uploads (P2-3). These are cheap.
4. Protecting uploaded documents (P2-1), then unit tests (P2-4).

### Do not change before the defense

- **The staff role.** Enabling it touches auth, routes and permissions everywhere.
- **The database structure.** Do not normalize it into the `tes_database_structure.md` design, and do not switch from `db push` to migrations.
- **The storage provider and the deployment setup.** Demo on the same LAN setup that already works.
- **The legacy MCDA screens.** Do not revive them; only reuse their scoring code if it is correct.
- **Large refactors.** Do not split the four files over 500 lines or upgrade dependencies.
- **Polish.** Leave notifications, drafts and the printable form for later.
- **After the evening of December 15, nothing.** Freeze the code then; the morning of the 16th is only for restoring the database and a smoke test.

### Advice for the students

1. **Lead with the corrected workflow diagram.** The panel lost the thread at \[03:26–05:06\]. One picture fixes that before any question is asked.
2. **Say "two-stage decision support: screening, then SAW ranking" and keep saying it.** This answers "what model" and matches what they said at the mock.
3. **Show the list the panel asked for within the first five minutes of the demo,** titled with the scholarship name.
4. **Never claim a feature that the demo cannot show.** "That is planned for the next version" is a good answer, and being caught overclaiming is the worst outcome.
5. **Open by saying which panel suggestions were implemented.** A one-slide checklist mapping the mock defense comments to the changes shows the panel its "by tomorrow" request was taken seriously \[14:47\].
6. **Each team member should be able to work through the SAW example by hand,** because the panel can ask any of them.

## Part 8 – Immediate Action Plan

Work top to bottom. Hand the system to the students for rehearsal by **4 PM on December 15** at the latest. **If you are behind at noon on December 15:** keep P1-5, P1-4, P1-6, P1-9 and P1-1. Cut P1-3 down to its fields and filter, and move P1-8 to "planned". Then update the manuscript to match.

### December 14 (today)

- [ ] Send the students the parallel work now: get the ISO 25010 instrument, set up the Google Form, and start the MCDA/SAW chapter using Part 6 (P1-10).
- [ ] Confirm with the students: the defense date and time, the real scholarship name ("Coronel"?), the unclear transcript items in F20, and whether the office approved any weights.
- [ ] P1-0: branch, tag, run the tests and build, `pg_dump`, and answer the six verification questions.
- [ ] P1-1: JWT secret fails hard at startup.
- [ ] Write **all** schema changes at once: `schoolYear` and `semester`, `SystemSetting`, `ScholarshipProgram`, `GeneratedList`, `GeneratedListEntry`. Then run `prisma db push` once.
- [ ] P1-2: status whitelist, data cleanup, "Eligible" label.
- [ ] P1-6: `rankSAW` and its unit test using the worked example.
- [ ] P1-4: program API and form.
- [ ] P1-5 backend: generate, list, detail, decision, finalize, delete, export.

### December 15

- [ ] P1-5 frontend: Save & Generate dialog, Generated Lists page, detail page.
- [ ] P1-7: reset criteria and load per program.
- [ ] P1-3: server stamps the cycle, school year filters, history endpoint and card.
- [ ] P1-8: screening at submission and normalized matching (cut first if behind).
- [ ] P1-9: seed about 40 applicants, the sample TES CSV, two programs and one list; then `pg_dump` the demo database.
- [ ] Run the full demo script from Part 6 twice, from a freshly restored database.
- [ ] Record the backup demo video.
- [ ] Hand over by 4 PM. Students run the ISO survey on this build and rehearse the demo and the Q&A.
- [ ] If time remains: P2-2, P2-5 and P2-3, then P2-1.
- [ ] Code freeze in the evening. Tag `defense-final`.

### Verify before handing the system back

- [ ] `npm test` passes, including the SAW test giving 65.0, 64.5 and 35.0 for C, A and B; `npm run build` passes; the e2e tests that passed at baseline still pass.
- [ ] A generated list shows the scholarship name, school year and semester in its title.
- [ ] Changing an applicant's data does not change an existing list.
- [ ] A finalized list cannot be deleted or edited (409).
- [ ] Only Eligible (Approved) applicants of the selected cycle appear in lists.
- [ ] The "Already awarded" badge appears across programs in the same cycle.
- [ ] A late applicant who is on the TES list gets flagged (if P1-8 is done).
- [ ] Unknown status values are rejected (400).
- [ ] The server refuses to start without `JWT_SECRET`.
- [ ] The XLSX and Annex 1 exports from a saved list open correctly in Excel.
- [ ] The dashboard counts add up after the status cleanup.
- [ ] The manuscript describes only what the demo shows.

### December 16, morning

- [ ] Restore the demo database, start the server and client, and run a 3-minute smoke test (login, open a list, export).
- [ ] Have the backup video and the hardbound copies ready. Make no code changes.

#### P1-6. SAW (MCDA) ranking

**Framing:** the decision-support module works in two stages. **Stage 1, screening ("categories"):** the criteria act as hard filters, for example college = CCS, sector includes PWD, income below a cap. **Stage 2, ranking:** Simple Additive Weighting scores the applicants who pass stage 1. This matches what the students said at \[00:30\].

- **Decide on reuse (30 min, part of P1-0):** reuse the legacy MCDA server function only if it computes a normalized weighted sum and accepts any set of applications. Otherwise, write `rankSAW` from scratch; it is about 60 lines. **Do not revive the old screens.** The weight inputs belong in the program form (P1-4).
- **Suggested criteria:** these are defaults to confirm with the scholarship office. The weights are examples, not policy.

| Criterion | Source field | Type | Default weight |
| --- | --- | --- | --- |
| GWA (1.00 is best) | Academics part of the wizard | Cost (lower is better) | 0.35 |
| Monthly family income | Household and income parts | Cost (lower is better) | 0.35 |
| Priority-sector membership | Optional sections 6–10 (PWD, solo parent, IP, indigent, sports/arts) | Benefit: number of the program's target sectors the applicant belongs to | 0.20 |
| Household size or dependents | Household members part | Benefit | 0.10 |

- **Formula:** min–max normalization, then a weighted sum. Min–max avoids dividing by zero when an indigent applicant reports an income of 0, which breaks the textbook *min/x* cost formula.

```latex
r_{ij} = \frac{x_{ij} - \min_i x_{ij}}{\max_i x_{ij} - \min_i x_{ij}} \;\text{(benefit)}, \qquad r_{ij} = \frac{\max_i x_{ij} - x_{ij}}{\max_i x_{ij} - \min_i x_{ij}} \;\text{(cost)}
```

```latex
S_i = 100 \times \sum_{j} w_j \, r_{ij}, \qquad \sum_j w_j = 1
```

- **Rules:**
  - If max equals min for a criterion, set r = 1 for everyone.
  - A missing value gets r = 0 and a "missing data" badge, never a silent skip.
  - Ties are broken by lower income, then better GWA, then earlier submission.
  - Store the per-criterion `breakdown`, so the detail page can show why a student is ranked first.
- **Verification:** a unit test with three applicants checks the result against the hand calculation in Part 6. A second test checks that a zero income and identical values do not produce NaN.

#### P1-7. Reset and load criteria per program

- **Frontend only:**
  - A **Reset criteria** button returns every filter to its default.
  - Choosing a program in a selector at the top of the builder loads its default criteria and weights.
  - **Save as program default** writes the current filters back to the program.
- **Verification:** load program A, change one filter and reset. The default filters return, and switching to program B loads B's criteria.

#### P1-8. Screening at submission and better name matching

- **Backend:**
  - After `submitApplication` saves the record, call `screenAgainstMasterlists(app)`. Reuse the existing matching function on all stored masterlist rows.
  - If there is a match, set the status to Flagged, with a remark such as "Matched TES list (file, upload date), confidence: Name + MI".
  - Wrap the call in try/catch. A screening error is logged, and must never fail the applicant's submission.
- **Better matching:** replace the regex `\b` word-boundary matching with token comparison:

```text
normalize(s) = s.normalize('NFD').replace(/[̀-ͯ]/g,'')   // Peña -> Pena
                .toUpperCase().replace(/[^A-Z ]/g,' ').replace(/\s+/g,' ').trim()
match(app, row):
  if app.studentId and row.studentId: return equal ? "Exact (ID)" : no match
  if lastName and firstName are equal after normalize:
     if both middle initials exist: return equal ? "Name + MI" : no match
     return "Name only – review"
```

- **Frontend:** show the confidence label on flagged applications, so the admin knows which matches need a closer look.
- **Verification:**
  1. Upload a TES list containing "PEÑA, JUAN A.", then submit an application as "Juan A. Pena". It is flagged at once, with "Name + MI".
  2. "Juan B. Pena" is not flagged.
  3. Deleting the upload un-flags both the old and the new matches.
- **Check before coding:** how names are stored in the masterlist ("LAST, FIRST MIDDLE" or separate columns), and whether the masterlist has a student ID column. The review says it does, but the field is unused.

#### P1-9. Demo data, demo database dump and backup video

- Extend `server/prisma/seedApplications.ts` to about 40 applicants:
  - spread across at least 3 colleges and their programs
  - PWD, IP, solo-parent and indigent applicants
  - every status, and two school years (2025–2026 and 2026–2027)
  - one returning applicant who was awarded last year
  - two applicants who appear on a sample TES file, one of them with "ñ"
- Prepare that sample TES CSV, two programs ("Coronel Scholarship" with 5 slots and a PWD focus, plus one general merit scholarship) and one already generated list.
- `pg_dump` the demo database. Write a one-line restore command, and restore it the morning of the defense.
- Record a 5-minute screen video of the full demo flow in Part 6, in case the network or laptop fails.
- **Verification:** run the complete demo script twice from a freshly restored database, with no errors.

#### P1-10. ISO/IEC 25010 survey and manuscript (students, in parallel)

- **Survey:**
  - Get the department's instrument from other groups or the adviser \[14:55\]. Most local capstones use the eight characteristics of ISO/IEC 25010:2011; confirm which version the adviser expects.
  - Use a 5-point Likert scale, with three respondent groups: students who are likely scholarship applicants, scholarship office staff and IT evaluators.
  - Report a weighted mean and a verbal interpretation per characteristic.
  - Respondents must use the version with the P1 changes in place, so run the survey on December 15 at the latest.
- **Manuscript:**
  - A section on MCDA and SAW, including the formula, the worked example and the comparison with AHP and TOPSIS.
  - The corrected workflow diagram and an updated ERD with the three new tables.
  - The ISO results, with limitations stated honestly.
  - Remove claims the code does not support: login rate limiting unless P2-2 is done, "Request further verification" and the staff reviewers.
  - Hardbound copies ready on site \[15:25\].

### Priority 2 – Important (should fix if time remains)

| Task | Module | Steps | Expected result | Complexity | Estimate | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| P2-1 Protect uploaded documents | Uploads, file serving | Remove the static `/uploads` route. Add `GET /api/files/:ref/:name` behind admin authentication, with a path-traversal check. In production, switch the Supabase bucket to private and serve signed URLs that expire after 60 s. | PWD IDs and signatures are no longer public (RA 10173) | Medium | 2–3 h | Logged out, the old URL returns 401. Logged in, images still show on the review page. |
| P2-2 Re-enable login rate limiting | Auth | Uncomment the limiter (5 attempts per 15 minutes). Skip it when `NODE_ENV=test` so the e2e tests pass. | Matches `docs/security.md` | Low | 0.5 h | The sixth wrong login returns 429. |
| P2-3 Server-side upload and field checks | Application submit | A multer `fileFilter` that allows only known field names and JPEG, PNG and PDF; a 5 MB limit; a zod check of key required fields such as name, birthdate, college, program and consent. | Bad uploads are rejected | Low–Medium | 1.5 h | Uploading an `.exe` returns 400. |
| P2-4 Backend unit tests | Server tests | Tests for `rankSAW`, `normalize`/`match` and `generateList` (eligible-only and snapshot behavior) | Evidence of testing for the manuscript | Low | 2 h | `npm test` is green. |
| P2-5 Remove leftovers | Codebase | Delete `server/src_tmp.txt`. Delete or move the unused legacy MCDA screens, so only one MCDA implementation exists. | A clean codebase if the panel looks | Low | 0.5 h | The build still passes. |
| P2-6 Harden status lookup | Check Status | Require the birthdate together with the reference number | Status can no longer be enumerated | Low | 1 h | A wrong birthdate gives "not found". |
| P2-7 Current-cycle setting | Admin settings | A form that edits `currentSchoolYear` and `currentSemester` | No code change needed next year | Low | 1 h | After changing it, the next submission carries the new cycle. |
| P2-8 Update `docs/api.md` for new endpoints | Docs | Document only the new and changed endpoints | Docs match code | Low | 0.5 h | Reviewed against the routes |

### Priority 3 – Optional (after the defense)

These stay out of scope before December 16. Each one is listed as future work in the manuscript.

- Pagination of the application list and dashboard queries
- Email or SMS notifications to applicants
- Saving wizard drafts
- A "Request further verification" status
- Enabling the staff role with permissions
- The printable form
- CSRF tokens
- Checking `/auth/me` in the route guard instead of trusting localStorage
- Splitting the four files over 500 lines
- CI
- Showing "shortlisted" or "awarded" on the applicant's own status check
- Prefilling a returning applicant's form
