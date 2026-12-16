import { test, expect } from '@playwright/test';
import { mockAuthenticatedState } from './helpers';

test.describe('Decision Support, Merged Exports, Audit Logs, and Staff Management', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedState(page, 'admin');
  });

  test('decision support page supports Step 1 duplicate screening and Step 2 approved criteria builder', async ({ page }) => {
    await page.route('**/api/decision-support/history', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 1,
            fileName: 'CHED_Official_List_2026.xlsx',
            uploadDate: '2026-10-10T08:00:00.000Z',
            recordCount: 145,
          },
        ]),
      });
    });

    await page.route('**/api/decision-support/flags', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 1,
            dateFlagged: '2026-10-10T08:05:00.000Z',
            matchReason: 'Duplicate Scholar Match: First & Last Name Match with Official CHED Record',
            application: {
              referenceNumber: 'APP-2026-5555',
              lastName: 'Alvarez',
              givenName: 'Miguel',
            },
            officialRecord: {
              scholarshipProgram: 'CHED Tulong Dunong Program',
            },
          },
        ]),
      });
    });

    await page.route('**/api/decision-support/criteria-list', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          summary: {
            totalPool: 1,
            matchingCount: 1,
            annex1EligibleCount: 1,
            flaggedInPoolCount: 1,
            flaggedExcludedCount: 1,
          },
          facets: {
            colleges: { CICS: 1 },
            courses: { 'Bachelor of Science in Information Technology': 1 },
            yearLevels: { '1': 1 },
            sexes: { Female: 1 },
            incomeBrackets: { 'No Income': 1 },
            prioritySectors: { pwd: 1, soloParent: 0, ip: 0, indigent: 1, fourPs: 1, athleteArtist: 0 },
            statuses: { Approved: 1 },
          },
          rows: [
            {
              id: 10,
              referenceNumber: 'APP-2026-1010',
              studentId: '2025-1010',
              lastName: 'Reyes',
              givenName: 'Ana',
              middleName: 'M',
              extension: '',
              fullName: 'Reyes, Ana M.',
              sex: 'Female',
              age: '19',
              birthdate: '2007-04-10',
              civilStatus: 'Single',
              religion: 'Roman Catholic',
              mobileNumber: '9171234567',
              emailAddress: 'ana@zppsu.edu.ph',
              college: 'College of Information and Computing Sciences',
              collegeAbbr: 'CICS',
              course: 'Bachelor of Science in Information Technology',
              courseAbbr: 'BSIT',
              major: '',
              yearLevel: '1st Year',
              yearLevelNum: '1',
              studentClassification: 'Regular',
              previousGwa: 1.5,
              previousGwaDisplay: '1.50',
              academicHonors: "Dean's Lister",
              currentBarangay: 'Talon-Talon',
              currentMunicipality: 'Zamboanga City',
              currentProvince: 'Zamboanga del Sur',
              currentRegion: 'Region IX',
              currentZipCode: '7000',
              currentAddress: 'Talon-Talon, Zamboanga City',
              headFullName: 'Pedro Reyes',
              headRelationship: 'Father',
              totalMembers: 5,
              monthlyIncomeBracket: 'No Income',
              monthlyIncomeEstimate: 0,
              mainSourceOfIncome: 'Farming',
              govAssistance: '4Ps',
              fatherFullName: 'Pedro Reyes',
              motherFullName: 'Maria Reyes',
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
          ],
        }),
      });
    });

    await page.goto('/admin/decision-support');
    await expect(page.locator('h1')).toContainText(/Decision Support/i);

    // Step 2 (Criteria List Builder) is active by default
    await expect(page.getByText('Criteria Selection')).toBeVisible();
    await expect(page.getByText('Reyes, Ana M.')).toBeVisible();

    // Switch to Step 1 (Screen Duplicates)
    await page.getByRole('tab', { name: /Screen Duplicates/i }).click();
    await expect(page.getByText('Upload Official Masterlist')).toBeVisible();
    await expect(page.locator('text=CHED_Official_List_2026.xlsx')).toBeVisible();
    await expect(page.locator('text=APP-2026-5555')).toBeVisible();
    await expect(page.locator('text=CHED Tulong Dunong Program')).toBeVisible();
  });

  test('legacy /admin/reports route redirects into consolidated Decision Support', async ({ page }) => {
    await page.route('**/api/decision-support/history', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.route('**/api/decision-support/flags', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.route('**/api/decision-support/criteria-list', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          summary: { totalPool: 0, matchingCount: 0, annex1EligibleCount: 0, flaggedInPoolCount: 0, flaggedExcludedCount: 0 },
          facets: { colleges: {}, courses: {}, yearLevels: {}, sexes: {}, incomeBrackets: {}, prioritySectors: { pwd: 0, soloParent: 0, ip: 0, indigent: 0, fourPs: 0, athleteArtist: 0 }, statuses: {} },
          rows: [],
        }),
      });
    });

    await page.goto('/admin/reports');
    await expect(page).toHaveURL(/\/admin\/decision-support$/);
    await expect(page.locator('h1')).toContainText(/Decision Support/i);
    await expect(page.getByRole('link', { name: /^Reports$/i })).toHaveCount(0);
  });

  test('audit logs page renders system activity table including Export Custom List badge', async ({ page }) => {
    await page.route('**/api/audit', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            logs: [
              {
                id: 'log-1',
                createdAt: '2026-10-20T10:00:00.000Z',
                action: 'EXPORT_CUSTOM_LIST',
                targetAppId: null,
                targetDoc: 'ZPPSU_Scholarship_List_2026-12-06.xlsx',
                deviceType: 'desktop',
                os: 'Windows',
                duration: null,
                notes: 'Exported Custom XLSX List | Rows: 4',
                user: { name: 'Super Admin' },
                userRole: 'Admin',
              },
              {
                id: 'log-2',
                createdAt: '2026-10-20T09:30:00.000Z',
                action: 'APP_APPROVE',
                targetAppId: 'APP-2026-1001',
                deviceType: 'smartphone',
                os: 'Android',
                duration: 45,
                notes: 'Approved after verification',
                user: { name: 'Super Admin' },
                userRole: 'Admin',
              },
            ],
          }),
        });
      } else {
        await route.continue();
      }
    });

    await page.goto('/admin/audit-logs');
    await expect(page.locator('h1')).toContainText(/Audit/i);
    await expect(page.getByText('Export Custom List')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=APP-2026-1001')).toBeVisible();

    const searchInput = page.getByPlaceholder(/Search by user/i);
    await searchInput.fill('APP-2026-1001');
    await expect(page.locator('text=APP-2026-1001')).toBeVisible();
  });

  test('staff management allows viewing, adding, and managing staff accounts', async ({ page }) => {
    await page.route('**/api/staff', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: 101,
              name: 'John Staff',
              email: 'john.staff@zppsu.edu.ph',
              gender: 'Male',
              phone: '09123456789',
              isActive: true,
            },
          ]),
        });
      } else {
        await route.continue();
      }
    });

    await page.goto('/admin/staff-management');
    await expect(page.locator('h1')).toContainText(/Staff Accounts/i);
    await expect(page.locator('text=John Staff')).toBeVisible({ timeout: 10000 });

    const addStaffBtn = page.getByRole('button', { name: /Add New Staff/i });
    await expect(addStaffBtn).toBeVisible();
    await addStaffBtn.click();
    await expect(page.locator('text=Create Staff Account')).toBeVisible();
  });
});
