# System Enhancement Specifications & Decision Support Architecture

**Project:** Web-based Scholarship Profiling and Reporting System with Integrated Decision Support  
**Document Version:** 2.0  
**Target Modules:** Analytics Dashboard, Integrated Decision Support (Duplicate Screening + Multi-Criteria List Builder & Merged Export)  

---

## 1. Overview & Objectives

This document serves as the official design reference and technical specification for the core admin modules:

1. **Dashboard Transformation**: Zero-click analytical command center featuring KPI rates, college distribution, priority sector composition, household income histogram, and application status breakdown.
2. **Integrated Decision Support & Merged List Export**: Combines **Duplicate Beneficiary Screening** (TES/CHED/UniFAST masterlists) and **Multi-Criteria Applicant List Building & Export** in one unified Decision Support workspace — replacing the standalone sidebar **Reports** page and replacing static AHP/SAW weight awarding with checkable, customizable multi-criteria list generation.
3. **Protected CHED/UniFAST Annex 1 & Custom Organized List Exports**: Supports both customized Excel (`.xlsx`, single-sheet or multi-tab by College/Program/Year/Sex) / CSV downloads using admin-selected columns **and** the untouched official macro-enabled CHED/UniFAST Annex 1 (`.xlsm`) workbook.

---

## 2. Module 1: Dashboard Redesign (Zero-Click Executive Overview)

### 2.1 Problem Statement & UX Goal
* **Current Issue**: The dashboard previously included a "Recent Applications" table that duplicated table views found in the Applications page and required repetitive clicks to navigate.
* **Goal**: Provide an instantaneous macro-level snapshot of scholarship applications, socio-economic demographics, and processing efficiency with **zero extra clicks** required.

### 2.2 Key Performance Indicators (KPI Cards)
The top metric row will feature four primary metric cards equipped with percentage rates:
* **Total Applications**: Total count with period-over-period growth or intake rate.
* **Approval Rate (%)**: $\frac{\text{Approved Applicants}}{\text{Total Processed Applicants}} \times 100$
* **Verification Progress (%)**: $\frac{\text{Processed (Approved + Rejected)}}{\text{Total Applications}} \times 100$
* **Priority Sector Share (%)**: Percentage of total applicants belonging to affirmative-action categories (PWD, Solo Parent, Indigenous Peoples, Indigent, Athletes/Artists).

### 2.3 Analytical Charts & Visualizations
Replace the recent applications table with modern, responsive data visualizations:
1. **Applicants by College / Department (Horizontal Bar Chart)**:
   * Visualizes application volume across university colleges (e.g., CICS, CTE, CLA, CME, CCJE, CBA).
   * Highlights demand disparity across colleges.
2. **Priority Sector Composition (Donut / Pie Chart)**:
   * Distribution of special circumstances: Indigent, Solo Parent, Person with Disability (PWD), Indigenous Peoples (IP), and Athletes/Artists.
3. **Household Income Distribution (Histogram / Column Chart)**:
   * Groups applicants into income brackets:
     * `< ₱10,000` (Extreme Poverty / High Need)
     * `₱10,001 - ₱20,000` (Low Income)
     * `₱20,001 - ₱40,000` (Lower Middle Income)
     * `> ₱40,000` (Moderate Income)
4. **Application Processing Funnel / Status Breakdown**:
   * Pending Review vs. Flagged vs. Approved vs. Rejected.

---

## 3. Module 2: Decision Support — Duplicate Screening & Multi-Criteria List Builder

### 3.1 Workflow (2-Step Consolidated Workspace)
The standalone **Reports** navigation item is consolidated directly into **Decision Support** (`/admin/decision-support`; `/admin/reports` redirects here):

1. **Step 1 — Screen Duplicates (`cross-reference`)**:
   * Upload official TES, CHED, or UniFAST masterlists (`.csv`, `.xlsx`, `.pdf`) to cross-reference against incoming applicants and hold existing grantees out of generated lists.
2. **Step 2 — Criteria List Builder & Export (`criteria-builder`, default active view)**:
   * **Customizable Criteria Workspace**: Admins choose which criteria blocks stay pinned on screen (College & cascading Program/Course, Year Level `1st–4th`, Sex `Female/Male`, Monthly Household Income brackets, Priority Sectors `PWD`, `Solo Parent`, `IP`, `Indigent`, `4Ps`, `Sports/Arts` with `Match ANY / Match ALL` toggle + contextual sub-filters, Application Status & Exclude Flagged toggle, plus expandable blocks for GWA/Honors/Classification/Major, Gov Assistance/Income Source/Household Size, Civil Status/Religion/Location, and Submission Date Range).
   * **Quick & Saved Views**: Built-in 1-click views (*All Qualified*, *Approved Annex 1 Ready*, *Priority Sectors*, *Low-Income Households*) plus local custom saved views.
   * **Clickable Column Selection & Excel Organization**: Slide-over sheet grouping 40 application form fields into 5 chunks with 1-click bundles (*Basic Roster*, *Priority Directory*, *Academic & Income*, *Contact & Address*) and Excel tab grouping (*Single Sheet*, *Split Tabs by College / Program / Year Level / Sex*).
   * **Row-Level Checkboxes**: Admins can preview matching students and optionally check a specific subset before downloading.

---

## 4. Module 3: Merged Export — Custom Organized Lists & Protected Annex 1

### 4.1 Custom Organized List Export (`.xlsx` / `.csv`)
* Endpoint: `POST /api/decision-support/criteria-list/export`
* Generates styled ZPPSU `.xlsx` workbooks via `exceljs` (header banner with applied criteria, frozen header row, AutoFilter, alternating row tint, optional `Overview Summary` + separate worksheet tabs per group) or UTF-8 BOM `.csv` files using strictly the admin's checked columns and selected rows.
* Logs `EXPORT_CUSTOM_LIST` in `AuditLog`.

### 4.2 Protected Official CHED/UniFAST Annex 1 Export (`.xlsm`)
* Endpoints: `POST /api/reports/tes-annex1/filtered` (used by Decision Support) and `GET /api/reports/tes-annex1` (legacy compatibility).
* **Template Safeguard**: Custom clickable column checkboxes and Excel sheet splits **never** alter the official `.xlsm` template. Native macros are preserved via `xlsx-populate`, rows populate strictly from Row 9 across Columns 1–22, and only `Approved`/`Accepted` scholars matching the active criteria/selection are included.
* Logs `DOWNLOAD_REPORT` in `AuditLog`.

---

## 5. Technical Implementation Blueprint

### 5.1 Backend Architecture
* **`server/src/services/criteriaColumns.ts`**: 40 selectable application fields across 5 groups and value extractors.
* **`server/src/services/criteriaListService.ts`**: Normalization of all 11 application form parts (including `yearLevel` and boolean/`Yes` normalization), multi-criteria filtering, sorting, and live facet counts.
* **`server/src/services/criteriaExportService.ts`**: `exceljs` styled single-sheet & multi-tab `.xlsx` generator and UTF-8 BOM `.csv` generator.
* **`server/src/controllers/criteriaList.controller.ts`**: `POST /api/decision-support/criteria-list` and `POST /api/decision-support/criteria-list/export`.
* **`server/src/controllers/reportController.ts`**: Shared `generateAnnex1Buffer()` powering both `GET /api/reports/tes-annex1` and `POST /api/reports/tes-annex1/filtered`.

### 5.2 Frontend Architecture
* **`client/src/features/admin/layouts/AdminLayout.tsx`** & **`client/src/App.tsx`**: Removes standalone Reports sidebar item and redirects `/admin/reports` to `/admin/decision-support`.
* **`client/src/features/admin/pages/DecisionSupportPage.tsx`**: 2-step workflow container (`cross-reference` + `criteria-builder`).
* **`client/src/features/admin/components/`**: `DecisionWorkflowStepper.tsx`, `MasterlistCrossRefTab.tsx`, `CriteriaListBuilderTab.tsx`, `CriteriaKpiStrip.tsx`, `CriteriaFilterBuilder.tsx`, `CriteriaQuickViewsBar.tsx`, `CriteriaDeepBlocks.tsx`, `CriteriaListTable.tsx`, `CriteriaColumnsSheet.tsx`.
