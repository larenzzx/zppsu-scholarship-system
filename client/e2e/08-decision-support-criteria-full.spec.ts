import { test, expect, type Page } from '@playwright/test';
import { mockAuthenticatedState } from './helpers';

interface MockScholar {
  id: number;
  referenceNumber: string;
  studentId: string;
  lastName: string;
  givenName: string;
  middleName: string;
  extension: string;
  fullName: string;
  sex: 'Female' | 'Male';
  age: string;
  birthdate: string;
  civilStatus: string;
  religion: string;
  mobileNumber: string;
  emailAddress: string;
  college: string;
  collegeAbbr: string;
  course: string;
  courseAbbr: string;
  major: string;
  yearLevel: string;
  yearLevelNum: string;
  studentClassification: string;
  previousGwa: number;
  previousGwaDisplay: string;
  academicHonors: string;
  currentBarangay: string;
  currentMunicipality: string;
  currentProvince: string;
  currentRegion: string;
  currentZipCode: string;
  currentAddress: string;
  headFullName: string;
  headRelationship: string;
  totalMembers: number;
  monthlyIncomeBracket: string;
  monthlyIncomeEstimate: number;
  mainSourceOfIncome: string;
  govAssistance: string;
  fatherFullName: string;
  motherFullName: string;
  isPwd: boolean;
  pwdType: string;
  isSoloParent: boolean;
  isIp: boolean;
  ipTribe: string;
  isAthleteArtist: boolean;
  athleteType: string;
  athleteHighestCompetition: string;
  isIndigent: boolean;
  indigentVerificationType: string;
  is4Ps: boolean;
  priorityTags: string[];
  status: string;
  isFlagged: boolean;
  flagReasons: string[];
  isAnnex1Eligible: boolean;
  verifiedDocsCount: number;
  totalDocsCount: number;
  createdAt: string;
}

const APPROVED_SCHOLARS: MockScholar[] = [
  {
    id: 1,
    referenceNumber: 'APP-2026-3101',
    studentId: '2025-1001',
    lastName: 'Alvarez',
    givenName: 'Ana',
    middleName: 'M',
    extension: '',
    fullName: 'Alvarez, Ana M.',
    sex: 'Female',
    age: '19',
    birthdate: '2007-03-14',
    civilStatus: 'Single',
    religion: 'Roman Catholic',
    mobileNumber: '9171112222',
    emailAddress: 'ana.alvarez@zppsu.edu.ph',
    college: 'College of Information and Computing Sciences',
    collegeAbbr: 'CICS',
    course: 'Bachelor of Science in Information Technology',
    courseAbbr: 'BSIT',
    major: '',
    yearLevel: '1st Year',
    yearLevelNum: '1',
    studentClassification: 'Regular',
    previousGwa: 1.45,
    previousGwaDisplay: '1.45',
    academicHonors: "Dean's Lister",
    currentBarangay: 'Talon-Talon',
    currentMunicipality: 'Zamboanga City',
    currentProvince: 'Zamboanga del Sur',
    currentRegion: 'Region IX',
    currentZipCode: '7000',
    currentAddress: 'Talon-Talon, Zamboanga City',
    headFullName: 'Pedro Alvarez',
    headRelationship: 'Father',
    totalMembers: 6,
    monthlyIncomeBracket: 'No Income',
    monthlyIncomeEstimate: 0,
    mainSourceOfIncome: 'Farming',
    govAssistance: '4Ps',
    fatherFullName: 'Pedro Alvarez',
    motherFullName: 'Maria Alvarez',
    isPwd: true,
    pwdType: 'Visual Disability',
    isSoloParent: false,
    isIp: false,
    ipTribe: '',
    isAthleteArtist: false,
    athleteType: '',
    athleteHighestCompetition: '',
    isIndigent: true,
    indigentVerificationType: 'DSWD-Assessed',
    is4Ps: true,
    priorityTags: ['PWD', 'Indigent', '4Ps'],
    status: 'Approved',
    isFlagged: false,
    flagReasons: [],
    isAnnex1Eligible: true,
    verifiedDocsCount: 3,
    totalDocsCount: 3,
    createdAt: '2026-12-05T08:00:00.000Z',
  },
  {
    id: 2,
    referenceNumber: 'APP-2026-3102',
    studentId: '2025-1002',
    lastName: 'Bautista',
    givenName: 'Carlo',
    middleName: 'S',
    extension: '',
    fullName: 'Bautista, Carlo S.',
    sex: 'Male',
    age: '20',
    birthdate: '2006-07-19',
    civilStatus: 'Single',
    religion: 'Islam',
    mobileNumber: '9182223333',
    emailAddress: 'carlo.bautista@zppsu.edu.ph',
    college: 'College of Information and Computing Sciences',
    collegeAbbr: 'CICS',
    course: 'Bachelor of Science in Information Systems',
    courseAbbr: 'BSIS',
    major: '',
    yearLevel: '2nd Year',
    yearLevelNum: '2',
    studentClassification: 'Irregular',
    previousGwa: 2.1,
    previousGwaDisplay: '2.10',
    academicHonors: 'None',
    currentBarangay: 'Tetuan',
    currentMunicipality: 'Zamboanga City',
    currentProvince: 'Zamboanga del Sur',
    currentRegion: 'Region IX',
    currentZipCode: '7000',
    currentAddress: 'Tetuan, Zamboanga City',
    headFullName: 'Hassan Bautista',
    headRelationship: 'Father',
    totalMembers: 4,
    monthlyIncomeBracket: 'Less than P11,000',
    monthlyIncomeEstimate: 8000,
    mainSourceOfIncome: 'Fishing',
    govAssistance: 'None',
    fatherFullName: 'Hassan Bautista',
    motherFullName: 'Fatima Bautista',
    isPwd: false,
    pwdType: '',
    isSoloParent: true,
    isIp: true,
    ipTribe: 'Subanen',
    isAthleteArtist: false,
    athleteType: '',
    athleteHighestCompetition: '',
    isIndigent: false,
    indigentVerificationType: '',
    is4Ps: false,
    priorityTags: ['Solo Parent', 'IP'],
    status: 'Approved',
    isFlagged: false,
    flagReasons: [],
    isAnnex1Eligible: true,
    verifiedDocsCount: 3,
    totalDocsCount: 3,
    createdAt: '2026-12-03T08:00:00.000Z',
  },
  {
    id: 3,
    referenceNumber: 'APP-2026-3103',
    studentId: '2025-1003',
    lastName: 'Castro',
    givenName: 'Elena',
    middleName: 'R',
    extension: '',
    fullName: 'Castro, Elena R.',
    sex: 'Female',
    age: '21',
    birthdate: '2005-11-05',
    civilStatus: 'Single',
    religion: 'Roman Catholic',
    mobileNumber: '9193334444',
    emailAddress: 'elena.castro@zppsu.edu.ph',
    college: 'College of Teacher Education',
    collegeAbbr: 'CTE',
    course: 'Bachelor of Elementary Education',
    courseAbbr: 'BEE',
    major: '',
    yearLevel: '3rd Year',
    yearLevelNum: '3',
    studentClassification: 'Regular',
    previousGwa: 1.25,
    previousGwaDisplay: '1.25',
    academicHonors: "President's Lister",
    currentBarangay: 'Putik',
    currentMunicipality: 'Zamboanga City',
    currentProvince: 'Zamboanga del Sur',
    currentRegion: 'Region IX',
    currentZipCode: '7000',
    currentAddress: 'Putik, Zamboanga City',
    headFullName: 'Ramon Castro',
    headRelationship: 'Father',
    totalMembers: 5,
    monthlyIncomeBracket: 'P22,000 - P43,999',
    monthlyIncomeEstimate: 33000,
    mainSourceOfIncome: 'Private Employment',
    govAssistance: 'None',
    fatherFullName: 'Ramon Castro',
    motherFullName: 'Lina Castro',
    isPwd: true,
    pwdType: 'Hearing Disability',
    isSoloParent: true,
    isIp: false,
    ipTribe: '',
    isAthleteArtist: false,
    athleteType: '',
    athleteHighestCompetition: '',
    isIndigent: false,
    indigentVerificationType: '',
    is4Ps: false,
    priorityTags: ['PWD', 'Solo Parent'],
    status: 'Approved',
    isFlagged: false,
    flagReasons: [],
    isAnnex1Eligible: true,
    verifiedDocsCount: 3,
    totalDocsCount: 3,
    createdAt: '2026-11-20T08:00:00.000Z',
  },
];

async function setupStatefulCriteriaMock(page: Page) {
  await page.route('**/api/decision-support/history', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.route('**/api/decision-support/flags', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });

  await page.route('**/api/decision-support/criteria-list', async (route) => {
    const body = route.request().postDataJSON() as { filters?: Record<string, unknown> };
    const f = body?.filters ?? {};

    const colleges = (f.colleges as string[]) ?? [];
    const courses = (f.courses as string[]) ?? [];
    const yearLevels = (f.yearLevels as string[]) ?? [];
    const sexes = (f.sexes as string[]) ?? [];
    const incomes = (f.monthlyIncomeBrackets as string[]) ?? [];
    const prioritySectors = (f.prioritySectors as string[]) ?? [];
    const priorityMode = f.priorityMatchMode === 'all' ? 'all' : 'any';
    const pwdTypes = (f.pwdTypes as string[]) ?? [];
    const search = String(f.search ?? '').trim().toLowerCase();

    const filtered = APPROVED_SCHOLARS.filter((row) => {
      if (colleges.length && !colleges.includes(row.collegeAbbr)) return false;
      if (courses.length && !courses.includes(row.course)) return false;
      if (yearLevels.length && !yearLevels.includes(row.yearLevelNum)) return false;
      if (sexes.length && !sexes.includes(row.sex)) return false;
      if (incomes.length && !incomes.includes(row.monthlyIncomeBracket)) return false;
      if (prioritySectors.length) {
        const match = (s: string) =>
          (s === 'pwd' && row.isPwd) ||
          (s === 'soloParent' && row.isSoloParent) ||
          (s === 'ip' && row.isIp) ||
          (s === 'indigent' && row.isIndigent) ||
          (s === 'fourPs' && row.is4Ps) ||
          (s === 'athleteArtist' && row.isAthleteArtist);
        const ok = priorityMode === 'all' ? prioritySectors.every(match) : prioritySectors.some(match);
        if (!ok) return false;
      }
      if (pwdTypes.length && (!row.isPwd || !pwdTypes.includes(row.pwdType))) return false;
      if (search && !`${row.fullName} ${row.studentId} ${row.course} ${row.currentBarangay}`.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        summary: {
          totalPool: APPROVED_SCHOLARS.length,
          matchingCount: filtered.length,
          annex1EligibleCount: filtered.length,
          flaggedInPoolCount: 0,
          flaggedExcludedCount: 0,
        },
        facets: {
          colleges: { CICS: 2, CTE: 1 },
          courses: {
            'Bachelor of Science in Information Technology': 1,
            'Bachelor of Science in Information Systems': 1,
            'Bachelor of Elementary Education': 1,
          },
          yearLevels: { '1': 1, '2': 1, '3': 1 },
          sexes: { Female: 2, Male: 1 },
          incomeBrackets: { 'No Income': 1, 'Less than P11,000': 1, 'P22,000 - P43,999': 1 },
          prioritySectors: { pwd: 2, soloParent: 2, ip: 1, indigent: 1, fourPs: 1, athleteArtist: 0 },
          statuses: { Approved: 3 },
        },
        rows: filtered,
      }),
    });
  });
}

test.describe('Decision Support — Full Normal-User & Failure-Mode Verification', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedState(page, 'admin');
  });

  test('layout integrity: Program/Course box never overlaps Year Level, and Application Status is absent', async ({ page }) => {
    await setupStatefulCriteriaMock(page);
    await page.goto('/admin/decision-support');

    await expect(page.getByText('Criteria Selection')).toBeVisible();
    await expect(page.getByText('Application Status')).toHaveCount(0);
    await expect(page.getByText('Exclude Flagged Duplicates')).toHaveCount(0);

    // Verify Program/Course scroll container bottom <= Year Level label top (zero overlap!)
    await page.getByRole('button', { name: /^CICS\b/ }).click();
    const yearLabel = page.locator('label', { hasText: /^Year Level$/ });
    // A short program list renders without a scroll box, so measure the last program button
    const scrollContainer = page.getByRole('button', { name: /^BSIS/i });
    await expect(yearLabel).toBeVisible();
    await expect(scrollContainer).toBeVisible();

    const scrollBox = await scrollContainer.boundingBox();
    const yearBox = await yearLabel.boundingBox();
    expect(scrollBox).not.toBeNull();
    expect(yearBox).not.toBeNull();
    expect(scrollBox!.y + scrollBox!.height).toBeLessThanOrEqual(yearBox!.y + 2);
  });

  test('normal user flow: cascading filters, Priority Match ANY/ALL, orphaned sub-filter cleanup, and empty-state recovery', async ({ page }) => {
    await setupStatefulCriteriaMock(page);
    await page.goto('/admin/decision-support');

    await expect(page.getByText('Alvarez, Ana M.')).toBeVisible();
    await expect(page.getByText('Bautista, Carlo S.')).toBeVisible();
    await expect(page.getByText('Castro, Elena R.')).toBeVisible();

    // 1. Click CICS -> narrows to BSIT & BSIS
    await page.getByRole('button', { name: /^CICS\s*2$/ }).click();
    await expect(page.getByText('Castro, Elena R.')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^BSIT/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /^BSIS/i })).toBeVisible();

    // Rapid clicks BSIT -> BSIS -> BSIT stay steady and converge cleanly
    await page.getByRole('button', { name: /^BSIT/i }).click();
    await page.getByRole('button', { name: /^BSIS/i }).click();
    await page.getByRole('button', { name: /^BSIS/i }).click();
    await expect(page.getByText('Alvarez, Ana M.')).toBeVisible();
    await expect(page.getByText('Bautista, Carlo S.')).toHaveCount(0);

    // 2. Impossible combo (BSIT + Male) -> Empty state + disabled export buttons + recovery
    await page.getByRole('button', { name: /^Male\s*1$/ }).click();
    await expect(page.getByText('No approved scholars match this criteria combination')).toBeVisible();
    await expect(page.getByRole('button', { name: /Export Annex 1 Excel/i })).toBeDisabled();

    // Recover via Reset All Criteria
    await page.getByRole('button', { name: /Reset All Criteria/i }).click();
    await expect(page.getByText('Castro, Elena R.')).toBeVisible();

    // 3. Priority Match ANY vs ALL + PWD sub-filter cleanup when unchecking PWD
    await page.getByRole('button', { name: /^PWD\s*2$/ }).click();
    await expect(page.getByText('Refine PWD Disability Type (optional)')).toBeVisible();
    await page.getByRole('button', { name: 'Visual Disability' }).click();
    await expect(page.getByText('Alvarez, Ana M.')).toBeVisible();
    await expect(page.getByText('Castro, Elena R.')).toHaveCount(0);

    // Unchecking PWD MUST also clear Visual Disability so all 3 scholars return
    await page.getByRole('button', { name: /^PWD\s*2$/ }).click();
    await expect(page.getByText('Refine PWD Disability Type (optional)')).toHaveCount(0);
    await expect(page.getByText('Castro, Elena R.')).toBeVisible();

    // Match ALL: PWD + Solo Parent -> only Elena Castro matches both
    await page.getByRole('button', { name: /^PWD\s*2$/ }).click();
    await page.getByRole('button', { name: /^Solo Parent\s*2$/ }).click();
    await page.getByRole('tab', { name: 'Match ALL' }).click();
    await expect(page.getByText('Castro, Elena R.')).toBeVisible();
    await expect(page.getByText('Alvarez, Ana M.')).toHaveCount(0);
    await expect(page.getByText('Bautista, Carlo S.')).toHaveCount(0);
  });

  test('Choose Criteria inline card grid, Quick Lists, Saved Views persistence & Annex 1 export payload', async ({ page }) => {
    await setupStatefulCriteriaMock(page);

    let annexPayload: Record<string, unknown> | null = null;

    await page.route('**/api/reports/tes-annex1/filtered', async (route) => {
      annexPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/vnd.ms-excel.sheet.macroEnabled.12',
        body: Buffer.from('mock-xlsm'),
      });
    });

    await page.goto('/admin/decision-support');
    await expect(page.getByText('Alvarez, Ana M.')).toBeVisible();

    // Inline Choose Criteria card grid (Select All -> 8/8 -> Default -> Done)
    await page.getByRole('button', { name: /Choose Criteria/i }).click();
    await expect(page.getByText('Choose Visible Criteria Blocks')).toBeVisible();
    await page.getByRole('button', { name: 'Select All' }).click();
    await expect(page.getByText('GWA, Honors, Classification & Major')).toBeVisible();
    await expect(page.getByText('Application Submission Date Range')).toBeVisible();
    await page.getByRole('button', { name: /Default \(4\)/i }).click();
    await expect(page.getByText('Application Submission Date Range')).toHaveCount(0);
    await page.getByRole('button', { name: 'Done' }).click();

    // Save View + reload persistence + delete
    await page.getByRole('button', { name: /^Female\s*2$/ }).click();
    await page.getByRole('button', { name: /Save View/i }).click();
    await page.getByPlaceholder('e.g. CICS BSIT PWD').fill('Female Scholars');
    await page.getByRole('button', { name: 'Save view', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Female Scholars', exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Female Scholars', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Delete saved view Female Scholars' }).click();
    await expect(page.getByRole('button', { name: 'Female Scholars', exact: true })).toHaveCount(0);

    // Select 1 specific row: the official Annex 1 export (the only export left) carries just that row
    await page.getByRole('checkbox', { name: 'Select Alvarez, Ana M.' }).click();
    await page.getByRole('button', { name: /Export Annex 1 Excel \(1\)/i }).click();

    await expect.poll(() => annexPayload).not.toBeNull();
    expect(annexPayload).toMatchObject({ selectedIds: [1] });
    expect(annexPayload).not.toHaveProperty('columns');
    expect(annexPayload).not.toHaveProperty('groupBy');
  });

  test('failure recovery: handles backend 500 errors gracefully without crashing or locking buttons', async ({ page }) => {
    await setupStatefulCriteriaMock(page);

    await page.route('**/api/decision-support/criteria-list/export', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Disk full' }),
      });
    });

    await page.route('**/api/reports/tes-annex1/filtered', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Template missing' }),
      });
    });

    await page.goto('/admin/decision-support');
    await expect(page.getByText('Alvarez, Ana M.')).toBeVisible();

    const annexBtn = page.getByRole('button', { name: /Export Annex 1 Excel/i });
    await annexBtn.click();
    await expect(page.getByText(/Failed to generate official Annex 1/i)).toBeVisible();
    await expect(annexBtn).toBeEnabled();
  });

  test('failure recovery: handles backend 500 on criteria query without crashing the page', async ({ page }) => {
    await page.route('**/api/decision-support/history', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.route('**/api/decision-support/flags', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.route('**/api/decision-support/criteria-list', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Database unavailable' }),
      });
    });

    await page.goto('/admin/decision-support');
    await expect(page.locator('h1')).toContainText(/Decision Support/i);
    await expect(page.getByText(/Unable to load approved scholar list/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Export Annex 1 Excel/i })).toBeDisabled();
  });
});
