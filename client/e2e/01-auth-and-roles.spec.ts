import { test, expect } from '@playwright/test';
import { mockAuthenticatedState, TEST_ADMIN_CREDENTIALS, TEST_STAFF_CREDENTIALS } from './helpers';

test.describe('Authentication and Role-Based Access Control', () => {
  test('redirects unauthenticated users trying to access /admin to /login', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('h1')).toContainText(/Login to your account/i);
  });

  test('displays error message on invalid login credentials', async ({ page }) => {
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Invalid email or password' }),
      });
    });

    await page.goto('/login');

    await page.locator('input[type="email"]').fill('nonexistent@zppsu.edu.ph');
    await page.locator('input[type="password"]').fill('WrongPassword123!');
    await page.locator('button[type="submit"]').click();

    // Verify error box is rendered with the error message
    const errorBox = page.locator('.text-destructive');
    await expect(errorBox).toBeVisible({ timeout: 5000 });
    await expect(errorBox).toContainText(/Invalid email or password/i);
  });

  test('admin logs in successfully and sees admin-specific navigation items', async ({ page }) => {
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          user: {
            id: 1,
            email: TEST_ADMIN_CREDENTIALS.email,
            name: 'Super Admin',
            role: 'admin',
          },
        }),
      });
    });

    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.route('**/api/applications/stats', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          stats: { total: 0, pending: 0, accepted: 0, approved: 0, rejected: 0 },
          priorityGroups: {},
        }),
      });
    });

    await page.route(/\/api\/applications(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, applications: [] }),
      });
    });

    await page.goto('/login');
    await page.locator('input[type="email"]').fill(TEST_ADMIN_CREDENTIALS.email);
    await page.locator('input[type="password"]').fill(TEST_ADMIN_CREDENTIALS.password);
    await page.locator('button[type="submit"]').click();

    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
    await expect(page.locator('h1')).toContainText(/Overview/i);

    // Verify Admin sees "Staff Accounts" and other navigation items in sidebar
    await expect(page.getByRole('link', { name: /Staff Accounts/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Applications/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Decision Support/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Audit Logs/i })).toBeVisible();
  });

  test('staff logs in and sees only Overview and Applications', async ({ page }) => {
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          user: { id: 2, email: TEST_STAFF_CREDENTIALS.email, name: 'Office Assistant', role: 'staff' },
        }),
      });
    });
    await page.route('**/api/auth/refresh', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) })
    );
    await page.route('**/api/applications/stats', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, stats: { total: 0, pending: 0, approved: 0, rejected: 0 }, priorityGroups: {} }),
      })
    );
    await page.route(/\/api\/applications(\?.*)?$/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, applications: [] }) })
    );
    await page.route('**/api/system/settings', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, currentSchoolYear: '2026-2027', currentSemester: '1st' }),
      })
    );

    await page.goto('/login');
    await page.locator('input[type="email"]').fill(TEST_STAFF_CREDENTIALS.email);
    await page.locator('input[type="password"]').fill(TEST_STAFF_CREDENTIALS.password);
    await page.locator('button[type="submit"]').click();

    await expect(page).toHaveURL(/\/admin$/, { timeout: 10000 });
    await expect(page.locator('h1')).toContainText(/Overview/i);
    await expect(page.getByText('ZPPSU Staff')).toBeVisible();
    await expect(page.getByRole('link', { name: /Overview/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Applications/i })).toBeVisible();
    for (const adminOnly of [/Decision Support/i, /Generated Lists/i, /Audit Logs/i, /Staff Accounts/i]) {
      await expect(page.getByRole('link', { name: adminOnly })).toHaveCount(0);
    }
    // Staff see the current term but cannot change it
    await expect(page.getByText('SY 2026-2027 · 1st Semester')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Change' })).toHaveCount(0);
  });

  test('staff typing an admin-only address is sent back to the Overview and stays signed in', async ({ page }) => {
    await mockAuthenticatedState(page, 'staff');

    for (const path of [
      '/admin/decision-support',
      '/admin/generated-lists',
      '/admin/generated-lists/1',
      '/admin/audit-logs',
      '/admin/staff-management',
    ]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin$/);
    }
    await page.goto('/admin/applications');
    await expect(page).toHaveURL(/\/admin\/applications$/);

    const isLoggedIn = await page.evaluate(() => localStorage.getItem('isLoggedIn'));
    expect(isLoggedIn).toBe('true');
  });

  test('logout prompts confirmation dialog and clears session', async ({ page }) => {
    await mockAuthenticatedState(page, 'admin');

    await page.route('**/api/applications/stats', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          stats: { total: 0, pending: 0, accepted: 0, approved: 0, rejected: 0 },
          priorityGroups: {},
        }),
      });
    });

    await page.route(/\/api\/applications(\?.*)?$/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, applications: [] }),
      });
    });

    await page.route('**/api/auth/logout', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Logged out' }),
      });
    });

    await page.goto('/admin');
    await expect(page.locator('h1')).toContainText(/Overview/i);

    // Click Sign Out in sidebar
    const signOutBtn = page.getByRole('button', { name: /Sign Out/i });
    await signOutBtn.click();

    // Confirm dialog appears
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/Are you sure you want to log out/i);

    // Click Confirm Sign Out inside dialog
    const confirmBtn = dialog.getByRole('button', { name: /Sign Out/i });
    await confirmBtn.click();

    // Must be redirected to /login
    await expect(page).toHaveURL(/\/login/);

    // Verify localStorage is cleared
    const isLoggedIn = await page.evaluate(() => localStorage.getItem('isLoggedIn'));
    expect(isLoggedIn).toBeNull();
  });
});
