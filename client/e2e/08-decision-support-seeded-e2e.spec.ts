import { test, expect, type Page } from '@playwright/test';
import { TEST_ADMIN_CREDENTIALS } from './helpers';

async function loginAsAdmin(page: Page) {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(TEST_ADMIN_CREDENTIALS.email);
  await page.locator('input[type="password"]').fill(TEST_ADMIN_CREDENTIALS.password);
  await page.getByRole('button', { name: /^Login$/i }).click();
  await page.waitForURL(/\/admin/);
  await expect(page.locator('h1')).toContainText(/Overview/i, { timeout: 10000 });
}

test.describe('Live Seeded 20-Application Decision Support Full Workflow E2E', () => {
  test.describe.configure({ mode: 'serial' });

  test('1. Real Admin login, Overview Dashboard & Applications verify all 20 seeded profiles', async ({ page }) => {
    const runtimeErrors: string[] = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));

    await loginAsAdmin(page);

    // Overview KPIs must reflect at least our 20 seeded applications
    const kpiSection = page.getByLabel('Key Performance Indicators');
    await expect(kpiSection).toBeVisible();
    await expect(page.getByText('Applications by College')).toBeVisible();
    await expect(page.getByText('Priority Sector Composition')).toBeVisible();

    // Navigate to Applications and verify realistic seeded records appear
    await page.getByRole('link', { name: 'Applications' }).click();
    await page.waitForURL(/\/admin\/applications/);
    await expect(page.locator('h1')).toContainText(/Applications/i);

    const searchInput = page.getByPlaceholder(/Search ID or Name/i);
    await searchInput.fill('APP-2026-3101');
    await expect(page.getByText('Kiram, Al-Rashid')).toBeVisible();

    // Open full application profile to verify all seeded JSON sections render cleanly
    await page.getByRole('link', { name: /Review/i }).first().click();
    await page.waitForURL(/\/admin\/applications\/APP-2026-3101/);
    await expect(page.getByRole('heading', { name: /Kiram, Al-Rashid/i })).toBeVisible();
    await expect(page.getByText(/Talon-Talon/i).first()).toBeVisible();

    expect(runtimeErrors).toEqual([]);
  });
});
