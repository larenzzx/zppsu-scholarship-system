import { test, expect } from '@playwright/test';

/**
 * Track Application: status and printing need the reference number AND the date of birth,
 * and the old GET-style printable route and /apply/print page stay removed.
 */
test.describe('Printable Application Form from Track Application', () => {
  test('Track Application shows the status and prints only after the date of birth matches', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __printCalls: number }).__printCalls = 0;
      window.print = () => {
        (window as unknown as { __printCalls: number }).__printCalls += 1;
      };
    });
    const printCalls = () => page.evaluate(() => (window as unknown as { __printCalls: number }).__printCalls);

    const noMatch = {
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, message: 'No application matches that reference number and date of birth.' }),
    };
    await page.route('**/api/applications/status', async (route) => {
      const { referenceNumber, birthdate } = route.request().postDataJSON();
      if (referenceNumber !== 'APP-2026-3201' || birthdate !== '2005-03-14') return route.fulfill(noMatch);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          application: {
            referenceNumber: 'APP-2026-3201',
            status: 'Approved',
            createdAt: '2026-12-08T08:00:00.000Z',
            remarks: null,
          },
        }),
      });
    });
    await page.route('**/api/applications/printable', async (route) => {
      const { referenceNumber, birthdate } = route.request().postDataJSON();
      if (referenceNumber !== 'APP-2026-3201' || birthdate !== '2005-03-14') {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'No application matches that reference number and date of birth.' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          application: {
            referenceNumber: 'APP-2026-3201',
            status: 'Approved',
            createdAt: '2026-12-08T08:00:00.000Z',
            schoolYear: '2026-2027',
            semester: '1st',
            studentId: '2025-3001',
            lastName: 'Amsid',
            givenName: 'Nur-Aina',
            middleName: 'Hadjirul',
            college: 'CICS',
            course: 'BSIT',
            personalInfo: { birthdate: '2005-03-14' },
            householdMembers: [],
          },
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'Check Status', exact: true }).click();
    await page.getByPlaceholder(/APP-2026-3948/i).fill('APP-2026-3201');
    await page.getByLabel('Date of Birth').fill('2001-01-01');
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText('Record Not Found')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: /Print \/ Download Application Form/i })).toHaveCount(0);

    await page.getByRole('button', { name: 'Try Again' }).click();
    await page.getByLabel('Date of Birth').fill('2005-03-14');
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByRole('heading', { name: 'Eligible' })).toBeVisible({ timeout: 10_000 });
    expect(await printCalls()).toBe(0);

    // The verified date of birth is reused, so printing is one click
    await page.getByRole('button', { name: /Print \/ Download Application Form/i }).click();
    await expect.poll(printCalls).toBe(1);
    const sheet = page.locator('.print-root');
    await expect(sheet).toContainText('APP-2026-3201');
    await expect(sheet).toContainText('Nur-Aina Hadjirul Amsid');
    await expect(page.getByText(/Printable Form — Coming Soon/i)).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test('Rejected application hides the Print/Download button in Track Application', async ({
    page,
  }) => {
    await page.route('**/api/applications/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          application: {
            referenceNumber: 'APP-2026-3247',
            status: 'Rejected',
            createdAt: '2026-12-08T08:00:00.000Z',
            remarks: 'Incomplete documents',
          },
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'Check Status', exact: true }).click();
    await page.getByPlaceholder(/APP-2026-3948/i).fill('APP-2026-3247');
    await page.getByLabel('Date of Birth').fill('2005-03-14');
    await page.locator('form button[type="submit"]').click();

    await expect(page.getByRole('heading', { name: 'Rejected' })).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByRole('button', { name: /Print \/ Download Application Form/i })
    ).toHaveCount(0);
  });

  test('Removed /api/applications/:id/printable endpoint returns 404 and /apply/print/:ref renders no form', async ({
    page,
  }) => {
    const apiRes = await page.request.post('/api/applications/APP-2026-3201/printable', {
      data: { studentId: '2025-3001', birthdate: '2007-02-11' },
    });
    expect(apiRes.status()).toBe(404);

    await page.goto('/apply/print/APP-2026-3201');
    await expect(
      page.getByRole('article', { name: /Official ZPPSU Scholarship Application Form/i })
    ).toHaveCount(0);
  });
});
