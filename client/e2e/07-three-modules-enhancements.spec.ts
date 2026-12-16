import { test, expect } from '@playwright/test';
import { mockAuthenticatedState } from './helpers';

test.describe('System Enhancements — Dashboard & Consolidated Decision Support E2E', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedState(page, 'admin');
  });

  test('Module 1: Executive Dashboard renders 4 KPI cards, all 4 analytical charts, and no Recent Applications table', async ({ page }) => {
    await page.route('**/api/applications/stats', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          stats: {
            total: 40,
            pending: 10,
            approved: 21,
            accepted: 21,
            rejected: 7,
            flagged: 2,
            recentIntakeCount: 8,
          },
          rates: {
            approvalRate: 75,
            verificationProgress: 70,
            priorityShare: 60,
          },
          priorityGroups: {
            indigent: 12,
            soloParent: 5,
            pwd: 4,
            ip: 3,
            athlete: 6,
          },
          collegeDistribution: {
            'College of Information and Computing Sciences': 15,
            'College of Teacher Education': 12,
            'College of Engineering and Technology': 8,
            'School of Business Administration': 5,
          },
          incomeDistribution: {
            below10k: 16,
            from10kTo20k: 12,
            from20kTo40k: 8,
            above40k: 4,
          },
        }),
      });
    });

    await page.goto('/admin');
    await expect(page.locator('h1')).toContainText(/Overview/i);

    const kpiSection = page.getByLabel('Key Performance Indicators');
    await expect(kpiSection).toContainText('Total Applications');
    await expect(kpiSection).toContainText('40');
    await expect(kpiSection).toContainText('Approval Rate');
    await expect(kpiSection).toContainText('75%');
    await expect(kpiSection).toContainText('Verification Progress');
    await expect(kpiSection).toContainText('70%');
    await expect(kpiSection).toContainText('Priority Sector Share');
    await expect(kpiSection).toContainText('60%');

    await expect(page.getByText('Applications by College')).toBeVisible();
    await expect(page.getByText('Application Status')).toBeVisible();
    await expect(page.getByText('Household Monthly Income Distribution')).toBeVisible();
    await expect(page.getByText('Priority Sector Composition')).toBeVisible();
    await expect(page.getByText('Recent Applications')).toHaveCount(0);
  });

  test('Module 2 & 3: Consolidated Decision Support filters approved scholars and triggers the protected Annex 1 export', async ({ page }) => {
    let annexExportBody: Record<string, unknown> | null = null;

    await page.route('**/api/decision-support/history', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 1, fileName: 'TES_Official_2026.xlsx', uploadDate: '2026-10-15T08:00:00.000Z', recordCount: 72 },
        ]),
      });
    });

    await page.route('**/api/decision-support/flags', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.route('**/api/decision-support/criteria-list', async (route) => {
      const payload = route.request().postDataJSON() as { filters?: { colleges?: string[] } };
      const colleges = payload?.filters?.colleges ?? [];
      const rows = [
        {
          id: 1,
          referenceNumber: 'APP-2026-1001',
          studentId: '2025-1001',
          lastName: 'Reyes',
          givenName: 'Elena',
          middleName: 'M',
          extension: '',
          fullName: 'Reyes, Elena M.',
          sex: 'Female',
          age: '19',
          birthdate: '2007-02-11',
          civilStatus: 'Single',
          religion: 'Roman Catholic',
          mobileNumber: '9171234567',
          emailAddress: 'elena@zppsu.edu.ph',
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
          headFullName: 'Jose Reyes',
          headRelationship: 'Father',
          totalMembers: 4,
          monthlyIncomeBracket: 'No Income',
          monthlyIncomeEstimate: 0,
          mainSourceOfIncome: 'Farming',
          govAssistance: '4Ps',
          fatherFullName: 'Jose Reyes',
          motherFullName: 'Rosa Reyes',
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
          createdAt: '2026-12-01T08:00:00.000Z',
        },
        {
          id: 2,
          referenceNumber: 'APP-2026-1002',
          studentId: '2025-1002',
          lastName: 'Cruz',
          givenName: 'Mateo',
          middleName: 'B',
          extension: '',
          fullName: 'Cruz, Mateo B.',
          sex: 'Male',
          age: '20',
          birthdate: '2006-08-22',
          civilStatus: 'Single',
          religion: 'Islam',
          mobileNumber: '9187654321',
          emailAddress: 'mateo@zppsu.edu.ph',
          college: 'College of Teacher Education',
          collegeAbbr: 'CTE',
          course: 'Bachelor of Elementary Education',
          courseAbbr: 'BEE',
          major: '',
          yearLevel: '2nd Year',
          yearLevelNum: '2',
          studentClassification: 'Regular',
          previousGwa: 1.85,
          previousGwaDisplay: '1.85',
          academicHonors: 'None',
          currentBarangay: 'Tetuan',
          currentMunicipality: 'Zamboanga City',
          currentProvince: 'Zamboanga del Sur',
          currentRegion: 'Region IX',
          currentZipCode: '7000',
          currentAddress: 'Tetuan, Zamboanga City',
          headFullName: 'Ramon Cruz',
          headRelationship: 'Father',
          totalMembers: 6,
          monthlyIncomeBracket: 'Less than P11,000',
          monthlyIncomeEstimate: 8000,
          mainSourceOfIncome: 'Fishing',
          govAssistance: 'None',
          fatherFullName: 'Ramon Cruz',
          motherFullName: 'Lina Cruz',
          isPwd: false,
          pwdType: '',
          isSoloParent: true,
          isIp: false,
          ipTribe: '',
          isAthleteArtist: false,
          athleteType: '',
          athleteHighestCompetition: '',
          isIndigent: false,
          indigentVerificationType: '',
          is4Ps: false,
          priorityTags: ['Solo Parent'],
          status: 'Approved',
          isFlagged: false,
          flagReasons: [],
          isAnnex1Eligible: true,
          verifiedDocsCount: 3,
          totalDocsCount: 3,
          createdAt: '2026-12-02T08:00:00.000Z',
        },
      ].filter((r) => colleges.length === 0 || colleges.includes(r.collegeAbbr));

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          summary: {
            totalPool: 2,
            matchingCount: rows.length,
            annex1EligibleCount: rows.length,
            flaggedInPoolCount: 0,
            flaggedExcludedCount: 0,
          },
          facets: {
            colleges: { CICS: 1, CTE: 1 },
            courses: {
              'Bachelor of Science in Information Technology': 1,
              'Bachelor of Elementary Education': 1,
            },
            yearLevels: { '1': 1, '2': 1 },
            sexes: { Female: 1, Male: 1 },
            incomeBrackets: { 'No Income': 1, 'Less than P11,000': 1 },
            prioritySectors: { pwd: 1, soloParent: 1, ip: 0, indigent: 1, fourPs: 1, athleteArtist: 0 },
            statuses: { Approved: 2 },
          },
          rows,
        }),
      });
    });

    await page.route('**/api/reports/tes-annex1/filtered', async (route) => {
      annexExportBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/vnd.ms-excel.sheet.macroEnabled.12',
        body: Buffer.from('mock-xlsm-bytes'),
      });
    });

    await page.goto('/admin/decision-support');
    await expect(page.locator('h1')).toContainText(/Decision Support/i);
    await expect(page.getByText('Criteria Selection')).toBeVisible();
    await expect(page.getByText('Reyes, Elena M.')).toBeVisible();
    await expect(page.getByText('Cruz, Mateo B.')).toBeVisible();

    // Filter to CICS -> only Elena Reyes remains
    await page.getByRole('button', { name: /^CICS\s*1$/ }).click();
    await expect(page.getByText('Reyes, Elena M.')).toBeVisible();
    await expect(page.getByText('Cruz, Mateo B.')).toHaveCount(0);

    // Download Protected Official Annex 1 .xlsm
    await page.getByRole('button', { name: /Export Annex 1 Excel \(1\)/i }).click();
    await expect.poll(() => annexExportBody).not.toBeNull();
    expect((annexExportBody as Record<string, unknown>).columns).toBeUndefined();
  });
});
