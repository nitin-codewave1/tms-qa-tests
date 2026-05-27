import { test as base, expect } from '@playwright/test';
import { ssoBypass, testUsers } from './fixtures/auth.fixture';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';

/**
 * EP-002: Authentication
 * Screens: SC-001 (SSO Login), SC-002 (Access Denied)
 *
 * Stories covered:
 *  US-002-01: Employee clicks SSO login button
 *  US-002-02: Entra ID redirects authenticated user back to TMS
 *  US-002-03: Mock / bypass login for test environments
 *  US-002-05: User without NetSuite record sees access-denied screen
 *  US-002-06: Expired session redirects back to login
 */

test.describe('EP-002: Authentication', () => {
  let loginPage: LoginPage;
  let dashboardPage: DashboardPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
  });

  // ──────────────────────────────────────────────────────────────────
  // US-002-01: SSO login button is visible on the login screen (SC-001)
  // ──────────────────────────────────────────────────────────────────
  test('US-002-01: SSO login button is visible on /login', async ({ page }) => {
    await loginPage.goto();

    await expect(loginPage.ssoLoginButton).toBeVisible();
    // Soft: also check the page title / heading identifies this as TMS
    await expect.soft(page).toHaveTitle(/timesheet|TMS/i);
  });

  // ──────────────────────────────────────────────────────────────────
  // US-002-01: Clicking SSO button triggers Microsoft Entra ID redirect
  // Skipped when SSO_BYPASS=true — mock login doesn't redirect to Entra
  // ──────────────────────────────────────────────────────────────────
  test('US-002-01: SSO button redirects to Microsoft Entra ID', async ({ page }) => {
    test.skip(ssoBypass, 'SSO_BYPASS=true — Entra redirect not applicable');

    await loginPage.goto();
    await loginPage.clickSSOLogin();
    await loginPage.expectRedirectToSSO();
  });

  // ──────────────────────────────────────────────────────────────────
  // US-002-02: Authenticated user is redirected to the dashboard after SSO
  // Uses SSO bypass for test environment repeatability
  // ──────────────────────────────────────────────────────────────────
  test('US-002-02: Authenticated user lands on dashboard after login', async ({ page }) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';

    if (ssoBypass) {
      // Bypass path: mock login endpoint
      await page.goto(`${baseURL}/auth/bypass`);
      await loginPage.fillLocalCredentials(testUsers.employee.email, testUsers.employee.password);
      await page.getByRole('button', { name: /sign in|log in/i }).click();
    } else {
      // Direct navigation with valid session cookie (pre-seeded in CI)
      await page.goto(`${baseURL}/login`);
      await loginPage.clickSSOLogin();
      // CI has a pre-authenticated cookie — Entra completes silently
    }

    await page.waitForURL(/\/dashboard/, { timeout: 20000 });
    await dashboardPage.expectLoaded();
  });

  // ──────────────────────────────────────────────────────────────────
  // US-002-05: User not provisioned in NetSuite sees access-denied (SC-002)
  // ──────────────────────────────────────────────────────────────────
  test('US-002-05: Unprovisioned user sees access-denied screen', async ({ page }) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';

    // The test environment has a special route that simulates a successful
    // Entra authentication for a user who has no NetSuite record.
    await page.goto(`${baseURL}/auth/test/unprovisioned-user`);

    await loginPage.expectAccessDenied();

    // Soft: ensure there is a contact/support link or message
    await expect.soft(
      page.getByRole('link', { name: /contact|support/i })
        .or(page.getByText(/contact your administrator/i))
    ).toBeVisible();
  });

  // ──────────────────────────────────────────────────────────────────
  // US-002-06: Expired session shows session-expired banner and prompts re-login
  // ──────────────────────────────────────────────────────────────────
  test('US-002-06: Expired session redirects to login with expiry banner', async ({ page }) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';

    // Simulate session expiry: navigate to a protected route with an expired token.
    // The test environment exposes a helper route that clears/invalidates the session.
    await page.goto(`${baseURL}/auth/test/expire-session`);

    // After expiry, any protected route should redirect to /login
    await page.goto(`${baseURL}/dashboard`);
    await page.waitForURL(/\/login/, { timeout: 10000 });

    // Check that the session-expired banner is shown
    await loginPage.expectSessionExpiredBanner();
  });

  // ──────────────────────────────────────────────────────────────────
  // US-002-03: Root URL redirects unauthenticated users to /login
  // ──────────────────────────────────────────────────────────────────
  test('US-002-03: Unauthenticated access to root redirects to login', async ({ page }) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';

    // Clear all cookies to ensure no session
    await page.context().clearCookies();

    await page.goto(`${baseURL}/`);

    await page.waitForURL(/\/login/, { timeout: 10000 });
    await expect(loginPage.ssoLoginButton).toBeVisible();
  });
});
