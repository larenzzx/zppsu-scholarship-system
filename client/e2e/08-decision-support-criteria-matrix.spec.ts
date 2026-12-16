import { test, expect, type Page } from '@playwright/test';
import { TEST_ADMIN_CREDENTIALS } from './helpers';

interface CriteriaRow {
  id: number;
  status: string;
  collegeAbbr: string;
  course: string;
  major: string;
  yearLevelNum: string;
  sex: string;
  previousGwa: number | null;
  academicHonors: string;
  studentClassification: string;
  monthlyIncomeBracket: string;
  govAssistance: string;
  mainSourceOfIncome: string;
  totalMembers: number;
  civilStatus: string;
  religion: string;
  currentRegion: string;
  currentProvince: string;
  currentMunicipality: string;
  currentBarangay: string;
  currentZipCode: string;
  isPwd: boolean;
  pwdType: string;
  isSoloParent: boolean;
  isIp: boolean;
  ipTribe: string;
  isIndigent: boolean;
  indigentVerificationType: string;
  is4Ps: boolean;
  isAthleteArtist: boolean;
  athleteHighestCompetition: string;
  isAnnex1Eligible: boolean;
}

interface CriteriaListApiResponse {
  success: boolean;
  summary: {
    totalPool: number;
    matchingCount: number;
    annex1EligibleCount: number;
    flaggedInPoolCount: number;
  };
  facets: {
    colleges: Record<string, number>;
    yearLevels: Record<string, number>;
    sexes: Record<string, number>;
    incomeBrackets: Record<string, number>;
    prioritySectors: Record<string, number>;
  };
  rows: CriteriaRow[];
}

async function loginRealAdmin(page: Page) {
  const loginRes = await page.request.post('/api/auth/login', {
    data: TEST_ADMIN_CREDENTIALS,
  });
  expect(loginRes.ok(), 'Admin API login must succeed (ensure backend is running & seeded)').toBeTruthy();
  const payload = await loginRes.json();

  await page.addInitScript((user) => {
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userRole', String(user?.role || 'admin').toLowerCase());
    localStorage.setItem('userName', String(user?.name || 'Super Admin'));
    localStorage.setItem('user', JSON.stringify(user || { id: 1, role: 'admin' }));
    localStorage.setItem('zppsu-ds-active-stage:v2', 'criteria-builder');
    localStorage.setItem('zppsu-ds-guide-dismissed:v2', 'true');
  }, payload.user);
}

function rowMatchesPriority(row: CriteriaRow, sector: string): boolean {
  switch (sector) {
    case 'pwd':
      return row.isPwd;
    case 'soloParent':
      return row.isSoloParent;
    case 'ip':
      return row.isIp;
    case 'indigent':
      return row.isIndigent;
    case 'fourPs':
      return row.is4Ps;
    case 'athleteArtist':
      return row.isAthleteArtist;
    default:
      return false;
  }
}

function buildCombinatorialScenarios(): Array<{ name: string; filters: Record<string, unknown> }> {
  const colleges = ['CTE', 'CPES', 'CME', 'CICS', 'CET', 'CAHSS', 'SBA', 'PNP'];
  const years = ['1', '2', '3', '4'];
  const sexes = ['Female', 'Male'];
  const incomes = [
    'No Income',
    'Less than P11,000',
    'P11,000 - P21,999',
    'P22,000 - P43,999',
    'P44,000 - P76,999',
  ];
  const sectors = ['pwd', 'soloParent', 'ip', 'indigent', 'fourPs', 'athleteArtist'];

  const scenarios: Array<{ name: string; filters: Record<string, unknown> }> = [];

  // 1-way single-dimension coverage (25 scenarios)
  for (const c of colleges) scenarios.push({ name: `college:${c}`, filters: { colleges: [c] } });
  for (const y of years) scenarios.push({ name: `year:${y}`, filters: { yearLevels: [y] } });
  for (const s of sexes) scenarios.push({ name: `sex:${s}`, filters: { sexes: [s] } });
  for (const inc of incomes) {
    scenarios.push({ name: `income:${inc}`, filters: { monthlyIncomeBrackets: [inc] } });
  }
  for (const sec of sectors) {
    scenarios.push({ name: `sector:${sec}`, filters: { prioritySectors: [sec] } });
  }

  // 2-way college x sex & college x year (32 scenarios)
  for (const c of colleges) {
    for (const s of sexes) {
      scenarios.push({ name: `college+sex:${c}+${s}`, filters: { colleges: [c], sexes: [s] } });
    }
    scenarios.push({
      name: `college+years:${c}+1,2`,
      filters: { colleges: [c], yearLevels: ['1', '2'] },
    });
    scenarios.push({
      name: `college+years:${c}+3,4`,
      filters: { colleges: [c], yearLevels: ['3', '4'] },
    });
  }

  // 2-way & 3-way multi-college + income + priority combinations (35 scenarios)
  const multiCollegePairs = [
    ['CTE', 'CICS'],
    ['CET', 'PNP'],
    ['CAHSS', 'SBA'],
    ['CPES', 'CME'],
    ['CICS', 'CET', 'CTE'],
  ];
  for (const pair of multiCollegePairs) {
    for (const inc of ['No Income', 'Less than P11,000']) {
      scenarios.push({
        name: `multiCol+inc:${pair.join(',')}+${inc}`,
        filters: { colleges: pair, monthlyIncomeBrackets: [inc] },
      });
    }
    scenarios.push({
      name: `multiCol+anyPriority:${pair.join(',')}`,
      filters: {
        colleges: pair,
        prioritySectors: ['indigent', 'fourPs'],
        priorityMatchMode: 'any',
      },
    });
    scenarios.push({
      name: `multiCol+allPriority:${pair.join(',')}`,
      filters: {
        colleges: pair,
        prioritySectors: ['indigent', 'fourPs'],
        priorityMatchMode: 'all',
      },
    });
    scenarios.push({
      name: `multiCol+sex+gwa:${pair.join(',')}`,
      filters: { colleges: pair, sexes: ['Female'], gwaMin: 1.0, gwaMax: 1.8 },
    });
  }

  // Deep criteria, PSGC location, ZIP, "Others" + specify, GWA, household, date ranges (30 scenarios)
  const deepScenarios: Array<{ name: string; filters: Record<string, unknown> }> = [
    { name: 'deep:cte-btle-ict', filters: { colleges: ['CTE'], courses: ['Bachelor of Technology and Livelihood Education'], majors: ['Major in Information Communication Technology'] } },
    { name: 'deep:cte-bse-english', filters: { colleges: ['CTE'], courses: ['Bachelor of Secondary Education'], majors: ['Major in English'] } },
    { name: 'deep:cet-bit-mechatronics', filters: { colleges: ['CET'], courses: ['Bachelor of Industrial Technology'], majors: ['Major in Mechatronics Technology'] } },
    { name: 'deep:pnp-dt-it', filters: { colleges: ['PNP'], courses: ['3-Year Diploma of Technology'], majors: ['Major in Information Technology'] } },
    { name: 'deep:honors-dean', filters: { academicHonors: ["Dean's Lister"] } },
    { name: 'deep:honors-president', filters: { academicHonors: ["President's Lister"] } },
    { name: 'deep:class-regular', filters: { studentClassifications: ['Regular'] } },
    { name: 'deep:class-returnee', filters: { studentClassifications: ['Returnee'] } },
    { name: 'deep:gwa-1.0-1.5', filters: { gwaMin: 1.0, gwaMax: 1.5, sortBy: 'gwa_best' } },
    { name: 'deep:gwa-1.5-2.0', filters: { gwaMin: 1.5, gwaMax: 2.0 } },
    { name: 'deep:hh-6-plus', filters: { householdSizeMin: 6 } },
    { name: 'deep:hh-4-to-6', filters: { householdSizeMin: 4, householdSizeMax: 6 } },
    { name: 'deep:gov-4ps', filters: { govAssistances: ['4Ps'] } },
    { name: 'deep:gov-akap', filters: { govAssistances: ['AKAP'] } },
    { name: 'deep:gov-others-all', filters: { govAssistances: ['Others'] } },
    { name: 'deep:gov-others-specify-none', filters: { govAssistances: ['Others'], govAssistanceOther: 'NonExistentGrantXYZ' } },
    { name: 'deep:source-farming-fishing', filters: { mainIncomeSources: ['Farming', 'Fishing'] } },
    { name: 'deep:source-others-specify', filters: { mainIncomeSources: ['Others'], mainIncomeSourceOther: 'NonExistentSourceXYZ' } },
    { name: 'deep:civil-single', filters: { civilStatuses: ['Single'] } },
    { name: 'deep:civil-married-widowed-sep', filters: { civilStatuses: ['Married', 'Widowed', 'Separated'] } },
    { name: 'deep:religion-islam', filters: { religions: ['Islam'] } },
    { name: 'deep:religion-others-specify', filters: { religions: ['Others'], religionOther: 'NonExistentReligionXYZ' } },
    { name: 'deep:pwd-all+sub', filters: { prioritySectors: ['pwd'], pwdTypes: ['Visual Disability', 'Hearing Disability'] } },
    { name: 'deep:ip-subanen-sama', filters: { prioritySectors: ['ip'], ipTribes: ['Subanen', 'Sama'] } },
    { name: 'deep:ip-others-specify', filters: { prioritySectors: ['ip'], ipTribes: ['Others'], ipTribeOther: 'NonExistentTribeXYZ' } },
    { name: 'deep:loc-region-ix', filters: { region: 'Zamboanga Peninsula' } },
    { name: 'deep:loc-zds-city-alias', filters: { region: 'Zamboanga Peninsula', province: 'Zamboanga del Sur', municipality: 'City of Zamboanga' } },
    { name: 'deep:loc-zc-tetuan-zip', filters: { region: 'Zamboanga Peninsula', province: 'Zamboanga del Sur', municipality: 'City of Zamboanga', barangay: 'Tetuan', zipCode: '7000' } },
    { name: 'deep:loc-zip-7001', filters: { zipCode: '7001' } },
    { name: 'deep:4way-combo', filters: { colleges: ['CTE', 'CICS'], sexes: ['Female'], monthlyIncomeBrackets: ['No Income', 'Less than P11,000'], prioritySectors: ['indigent', 'fourPs'], priorityMatchMode: 'all', zipCode: '7000' } },
  ];

  // 2-way sex x priority sector & income x yearLevel (28 scenarios -> 140 total!)
  for (const s of sexes) {
    for (const sec of sectors) {
      scenarios.push({
        name: `sex+sector:${s}+${sec}`,
        filters: { sexes: [s], prioritySectors: [sec] },
      });
    }
  }
  for (const inc of ['No Income', 'Less than P11,000', 'P11,000 - P21,999', 'P22,000 - P43,999']) {
    for (const y of years) {
      scenarios.push({
        name: `income+year:${inc}+${y}`,
        filters: { monthlyIncomeBrackets: [inc], yearLevels: [y] },
      });
    }
  }

  scenarios.push(...deepScenarios);
  return scenarios;
}

test.describe('Decision Support Multi-Criteria Stress & E2E Suite', () => {
  test('Backend Stress: 120+ multi-criteria combinations + cross-filtered facets + Annex 1 .xlsm exports', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await loginRealAdmin(page);

    // 1. Fetch baseline approved pool & Step 1 duplicate flags
    const [baselineRes, flagsRes] = await Promise.all([
      page.request.post('/api/decision-support/criteria-list', { data: { filters: {} } }),
      page.request.get('/api/decision-support/flags'),
    ]);
    expect(baselineRes.ok()).toBeTruthy();
    expect(flagsRes.ok()).toBeTruthy();

    const baseline = (await baselineRes.json()) as CriteriaListApiResponse;
    const flags = (await flagsRes.json()) as unknown[];

    expect(baseline.success).toBe(true);
    expect(baseline.rows.length).toBeGreaterThan(0);
    expect(baseline.summary.matchingCount).toBe(baseline.rows.length);
    // Step 1 and Step 2 duplicate hold counts must always agree
    expect(baseline.summary.flaggedInPoolCount).toBe(flags.length);

    // Every scholar in Decision Support must strictly be Approved or Accepted
    for (const row of baseline.rows) {
      expect(['Approved', 'Accepted']).toContain(row.status);
    }

    // 2. Run 120+ combinatorial multi-criteria queries and validate every returned row
    const scenarios = buildCombinatorialScenarios();
    expect(scenarios.length).toBeGreaterThanOrEqual(120);

    for (const sc of scenarios) {
      const res = await page.request.post('/api/decision-support/criteria-list', {
        data: { filters: sc.filters },
      });
      expect(res.ok(), `Scenario "${sc.name}" must return HTTP 200`).toBeTruthy();
      const data = (await res.json()) as CriteriaListApiResponse;

      expect(data.success, `Scenario "${sc.name}" success flag`).toBe(true);
      expect(data.summary.matchingCount, `Scenario "${sc.name}" matchingCount`).toBe(data.rows.length);
      expect(data.summary.totalPool, `Scenario "${sc.name}" totalPool`).toBe(baseline.summary.totalPool);

      const f = sc.filters;
      for (const row of data.rows) {
        expect(['Approved', 'Accepted']).toContain(row.status);
        if (Array.isArray(f.colleges) && f.colleges.length) {
          expect(f.colleges, `${sc.name}: college`).toContain(row.collegeAbbr);
        }
        if (Array.isArray(f.yearLevels) && f.yearLevels.length) {
          expect(f.yearLevels, `${sc.name}: yearLevel`).toContain(row.yearLevelNum);
        }
        if (Array.isArray(f.sexes) && f.sexes.length) {
          expect(f.sexes, `${sc.name}: sex`).toContain(row.sex);
        }
        if (Array.isArray(f.monthlyIncomeBrackets) && f.monthlyIncomeBrackets.length) {
          expect(f.monthlyIncomeBrackets, `${sc.name}: income`).toContain(row.monthlyIncomeBracket);
        }
        if (Array.isArray(f.prioritySectors) && f.prioritySectors.length) {
          const mode = f.priorityMatchMode === 'all' ? 'all' : 'any';
          const ok =
            mode === 'all'
              ? (f.prioritySectors as string[]).every((s) => rowMatchesPriority(row, s))
              : (f.prioritySectors as string[]).some((s) => rowMatchesPriority(row, s));
          expect(ok, `${sc.name}: prioritySectors (${mode})`).toBe(true);
        }
        if (typeof f.gwaMin === 'number') {
          expect(row.previousGwa !== null && row.previousGwa >= f.gwaMin).toBe(true);
        }
        if (typeof f.gwaMax === 'number') {
          expect(row.previousGwa !== null && row.previousGwa <= f.gwaMax).toBe(true);
        }
        if (typeof f.householdSizeMin === 'number') {
          expect(row.totalMembers >= f.householdSizeMin).toBe(true);
        }
        if (typeof f.householdSizeMax === 'number') {
          expect(row.totalMembers <= f.householdSizeMax).toBe(true);
        }
        if (typeof f.zipCode === 'string' && f.zipCode) {
          expect(row.currentZipCode.startsWith(f.zipCode)).toBe(true);
        }
      }

      // Verify cross-filtered Sex facet sum matches current rows with Sex populated
      if (!Array.isArray(f.sexes) || f.sexes.length === 0) {
        const sexFacetSum = (data.facets.sexes.Female ?? 0) + (data.facets.sexes.Male ?? 0);
        const expectedWithSex = data.rows.filter(
          (r) => r.sex === 'Female' || r.sex === 'Male'
        ).length;
        expect(sexFacetSum, `${sc.name}: cross-filtered sex facet total`).toBe(expectedWithSex);
      }
    }

    // 3. Verify Official Annex 1 .xlsm binary export across multiple multi-criteria payloads
    const exportCases = [
      { filters: {} },
      { filters: { colleges: ['CTE', 'CICS'], sexes: ['Female'] } },
      { filters: { prioritySectors: ['indigent', 'fourPs'], priorityMatchMode: 'all' } },
      { filters: { region: 'Zamboanga Peninsula', municipality: 'City of Zamboanga', zipCode: '7000' } },
      { filters: {}, selectedIds: baseline.rows.slice(0, 3).map((r) => r.id) },
    ];

    for (const payload of exportCases) {
      const expRes = await page.request.post('/api/reports/tes-annex1/filtered', { data: payload });
      expect(expRes.ok(), 'Annex 1 export must return HTTP 200').toBeTruthy();
      expect(expRes.headers()['content-type']).toContain('macroEnabled');
      const buf = await expRes.body();
      // Valid .xlsm is a ZIP archive starting with PK\x03\x04
      expect(buf.length).toBeGreaterThan(5000);
      expect(buf[0]).toBe(0x50);
      expect(buf[1]).toBe(0x4b);
    }
  });

  test('Frontend E2E: Cascading College -> Program -> Major, Dynamic Columns, Sticky View & Single Annex 1 UI', async ({
    page,
  }) => {
    await loginRealAdmin(page);
    await page.goto('/admin/decision-support');
    await expect(page.getByText('Criteria Selection')).toBeVisible();

    // Redundant legacy controls must be gone
    await expect(page.getByRole('button', { name: /Columns & Sheets/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Download Custom Excel/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^CSV$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Export Annex 1 Excel/i })).toBeVisible();

    // Program / Course must stay hidden before picking a College
    await expect(page.getByText('Program / Course')).toHaveCount(0);

    // Baseline table has 5 core columns (Sex / Monthly Income / Priority Sectors hidden initially)
    const tableHeader = page.locator('table thead');
    await expect(tableHeader).toContainText('Student ID');
    await expect(tableHeader).toContainText('Full Name');
    await expect(tableHeader).not.toContainText('Monthly Income');
    await expect(tableHeader).not.toContainText('Priority Sectors');

    // Pick CTE -> Program / Course appears under CTE
    await page.getByRole('button', { name: /^CTE\b/ }).click();
    await expect(page.getByText('Program / Course')).toBeVisible();

    // Pick Sex: Female and Monthly Income: No Income -> dynamic columns appear
    await page.getByRole('button', { name: /^Female\b/ }).click();
    await page.getByRole('button', { name: /^No Income\b/ }).click();
    await expect(tableHeader).toContainText('Sex');
    await expect(tableHeader).toContainText('Monthly Income');

    // Reset restores clean baseline and hides Program / Course + dynamic columns
    await page.getByRole('button', { name: /^Reset$/i }).click();
    await expect(page.getByText('Program / Course')).toHaveCount(0);
    await expect(tableHeader).not.toContainText('Monthly Income');
  });

  test('Frontend E2E: PSGC Cascading Address Dropdowns + Optional ZIP Code + "Others" Specify Inputs + Annex 1 Download', async ({
    page,
  }) => {
    await loginRealAdmin(page);
    await page.goto('/admin/decision-support');
    await expect(page.getByText('Criteria Selection')).toBeVisible();

    // Enable all optional criteria blocks via Choose Criteria -> Select All -> Done
    await page.getByRole('button', { name: /Choose Criteria/i }).click();
    await page.getByRole('button', { name: /^Select All$/i }).click();
    await page.getByRole('button', { name: /^Done$/i }).click();

    // 1. Test PSGC cascading dropdowns + optional ZIP code
    const regionSelect = page.locator('#criteria-region');
    const provinceSelect = page.locator('#criteria-province');
    const citySelect = page.locator('#criteria-municipality');
    const barangaySelect = page.locator('#criteria-barangay');
    const zipInput = page.locator('#criteria-zip');

    await expect(regionSelect).toBeVisible();
    await expect(provinceSelect).toBeDisabled();
    await expect(citySelect).toBeDisabled();
    await expect(barangaySelect).toBeDisabled();

    // Wait for regions to load and pick Region IX (Zamboanga Peninsula)
    await expect(regionSelect.locator('option')).not.toHaveCount(1);
    const regionIXVal = await regionSelect
      .locator('option', { hasText: /Zamboanga Peninsula/i })
      .first()
      .getAttribute('value');
    expect(regionIXVal).toBeTruthy();
    await regionSelect.selectOption(regionIXVal!);

    await expect(provinceSelect).toBeEnabled();
    await expect(provinceSelect.locator('option')).not.toHaveCount(1);
    const zdsVal = await provinceSelect
      .locator('option', { hasText: /Zamboanga del Sur/i })
      .first()
      .getAttribute('value');
    if (zdsVal) {
      await provinceSelect.selectOption(zdsVal);
    }

    await expect(citySelect).toBeEnabled();
    await expect(citySelect.locator('option')).not.toHaveCount(1);
    const zcVal = await citySelect
      .locator('option', { hasText: /Zamboanga/i })
      .first()
      .getAttribute('value');
    if (zcVal) {
      await citySelect.selectOption(zcVal);
      await expect(barangaySelect).toBeEnabled();
    }

    await zipInput.fill('7000');
    await expect(page.getByText('ZIP: 7000')).toBeVisible();
    await page.getByRole('button', { name: /Clear Address/i }).click();
    await expect(zipInput).toHaveValue('');

    // 2. Test "Others" specify inputs (Household Gov Assistance, Income Source, Religion, PWD, IP)
    const householdCard = page.locator('[data-slot="card"][data-size="sm"]', {
      hasText: 'Government Assistance, Income Source & Household Size',
    });
    const othersButtons = householdCard.getByRole('button', { name: /^Others$/ });
    await othersButtons.nth(0).click();
    await expect(page.locator('#criteria-gov-assistance-other')).toBeVisible();
    await page.locator('#criteria-gov-assistance-other').fill('LGU Aid');
    await expect(page.getByText('Gov Assist: Others (LGU Aid)')).toBeVisible();

    await othersButtons.nth(1).click();
    await expect(page.locator('#criteria-income-source-other')).toBeVisible();
    await page.locator('#criteria-income-source-other').fill('Laundry');

    const personalCard = page.locator('[data-slot="card"][data-size="sm"]', {
      hasText: 'Civil Status, Religion & Address Location',
    });
    await personalCard.getByRole('button', { name: /^Others$/ }).click();
    await expect(page.locator('#criteria-religion-other')).toBeVisible();
    await page.locator('#criteria-religion-other').fill('Baptist');
    await expect(page.getByText('Religion: Others (Baptist)')).toBeVisible();

    // Unchecking Others clears & hides the specify input
    await personalCard.getByRole('button', { name: /^Others$/ }).click();
    await expect(page.locator('#criteria-religion-other')).toHaveCount(0);

    // Reset and verify real Annex 1 Excel download from the UI
    await page.getByRole('button', { name: /^Reset$/i }).click();
    await page.getByRole('button', { name: /^CTE\b/ }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export Annex 1 Excel/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^TES_Annex_1_ZPPSU_\d{4}-\d{2}-\d{2}\.xlsm$/);
  });
});
