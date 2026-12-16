import { test, expect } from '@playwright/test';
import { TEST_ADMIN_CREDENTIALS } from './helpers';

test.describe('Admin Offline Portal QR & Office Wi-Fi QR Generator', () => {
  test('1. Protects /api/system/network-info from unauthenticated access', async ({ request }) => {
    const unauthRes = await request.get('/api/system/network-info');
    expect(unauthRes.status()).toBe(401);
  });

  test('2. Detects LAN IP, renders offline Portal QR + Office Wi-Fi QR, and never stores password in localStorage', async ({
    page,
  }) => {
    // Authenticate as Admin via API and seed client session
    const loginRes = await page.request.post('/api/auth/login', {
      data: TEST_ADMIN_CREDENTIALS,
    });
    expect(loginRes.ok()).toBeTruthy();
    const loginData = await loginRes.json();

    const netRes = await page.request.get('/api/system/network-info');
    expect(netRes.ok()).toBeTruthy();
    const netJson = await netRes.json();
    expect(netJson.success).toBe(true);
    expect(Array.isArray(netJson.interfaces)).toBe(true);

    await page.addInitScript((user) => {
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('userRole', String(user?.role || 'admin').toLowerCase());
      localStorage.setItem('userName', String(user?.name || 'Super Admin'));
      localStorage.setItem('user', JSON.stringify(user || { id: 1, role: 'admin' }));
    }, loginData.user);

    await page.goto('/admin');
    await expect(page.getByRole('button', { name: /Portal QR/i })).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: /Portal QR/i }).click();

    const sheet = page.getByRole('dialog');
    await expect(sheet.getByText(/Offline Portal & Wi-Fi QR/i)).toBeVisible();

    // Portal QR image must render locally as a PNG Data URL inside the visible Sheet
    const portalQrImg = sheet.getByAltText('ZPPSU Scholarship Portal QR Code');
    await expect(portalQrImg).toBeVisible({ timeout: 10_000 });
    const portalSrc = await portalQrImg.getAttribute('src');
    expect(portalSrc).toMatch(/^data:image\/png;base64,/);

    // Default target route is /apply
    await expect(sheet.getByText(/Scan to Apply for ZPPSU Scholarship/i)).toBeVisible();
    if (netJson.recommendedIp) {
      await expect(sheet.getByLabel('Base Portal URL')).toHaveValue(
        new RegExp(netJson.recommendedIp.replace(/\./g, '\\.'))
      );
    }

    // Switch destination to Portal Home (/)
    await sheet.getByRole('button', { name: /Portal Home \(\/\)/i }).click();
    await expect(sheet.getByText(/Scan to Access ZPPSU Scholarship Portal/i)).toBeVisible();

    // Enable Step 1 Office Wi-Fi QR
    await sheet.getByText(/Include Office Wi-Fi QR/i).click();
    await sheet.locator('#qr-wifi-ssid').fill('ZPPSU-Scholarship-Desk');
    await sheet.locator('#qr-wifi-password').fill('SecretRouterPass99');

    const wifiQrImg = sheet.getByAltText('Office Wi-Fi QR Code');
    await expect(wifiQrImg).toBeVisible({ timeout: 10_000 });
    const wifiSrc = await wifiQrImg.getAttribute('src');
    expect(wifiSrc).toMatch(/^data:image\/png;base64,/);
    await expect(sheet.getByText(/Step 1 · Join Office Wi-Fi/i)).toBeVisible();
    await expect(sheet.getByText(/Step 2 · Open Portal/i)).toBeVisible();

    // Verify password is NEVER persisted to localStorage (only SSID & security)
    const savedPrefs = await page.evaluate(() => localStorage.getItem('zppsu-admin-wifi-qr-prefs') || '');
    expect(savedPrefs).toContain('ZPPSU-Scholarship-Desk');
    expect(savedPrefs).not.toContain('SecretRouterPass99');
  });
});
