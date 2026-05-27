import { test as base, type Page, type BrowserContext } from '@playwright/test';

/**
 * Authentication fixture for TMS acceptance tests.
 *
 * EP-002 (Auth) — US-002-01 through US-002-06
 *
 * Strategy:
 *   - When SSO_BYPASS=true (test environments): POST /auth/bypass with
 *     test credentials and receive a session cookie directly.
 *   - When SSO_BYPASS is unset: run the real Microsoft Entra ID OIDC flow.
 *     This requires valid TEST_USER_EMAIL / TEST_USER_PASSWORD env vars and
 *     a test-only Entra app registration that allows username/password auth.
 *
 * Auth state is stored in browser storage snapshots so that individual tests
 * can reuse authenticated sessions without re-logging-in (Playwright
 * storageState pattern).
 */

/** Credentials read from .env / environment. */
export const testUsers = {
  employee: {
    email: process.env.TEST_USER_EMAIL ?? 'employee@company.com',
    password: process.env.TEST_USER_PASSWORD ?? '',
    role: 'employee' as const,
  },
  manager: {
    email: process.env.MANAGER_USER_EMAIL ?? 'manager@company.com',
    password: process.env.MANAGER_USER_PASSWORD ?? '',
    role: 'manager' as const,
  },
};

/** Whether to bypass Entra SSO and use the local mock auth endpoint. */
export const ssoBypass = process.env.SSO_BYPASS === 'true';

/**
 * Authenticate a page against the TMS.
 *
 * - SSO_BYPASS=true:  POST /auth/bypass  →  sets session cookie
 * - SSO_BYPASS unset: navigate through Entra ID login page with credentials
 */
async function authenticate(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';

  if (ssoBypass) {
    // US-002-01 bypass: mock auth endpoint issues a session cookie directly
    await page.goto(`${baseURL}/auth/bypass`);
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole('button', { name: /sign in|log in/i }).click();
    // Wait for redirect to dashboard — confirms auth succeeded
    await page.waitForURL(/\/dashboard/, { timeout: 15000 });
    return;
  }

  // Real SSO flow (CI with test Entra app registration)
  await page.goto(`${baseURL}/login`);
  await page.getByTestId('US-002-01-sso-login-btn')
    .or(page.getByRole('button', { name: /sign in/i }))
    .click();

  // Microsoft Entra ID login page
  await page.waitForURL(/login\.microsoftonline\.com/, { timeout: 15000 });
  await page.getByPlaceholder(/email/i).fill(email);
  await page.getByRole('button', { name: /next/i }).click();
  await page.getByPlaceholder(/password/i).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();

  // Handle "Stay signed in?" prompt if present
  const staySignedIn = page.getByRole('button', { name: /yes/i });
  if (await staySignedIn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await staySignedIn.click();
  }

  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
}

// ─── Fixture types ────────────────────────────────────────────────────────────

export type AuthFixtures = {
  /** A Page already authenticated as a regular employee. */
  employeePage: Page;
  /** A Page already authenticated as a manager/approver. */
  managerPage: Page;
  /** The authenticated employee's browser context (for storageState reuse). */
  employeeContext: BrowserContext;
  /** The authenticated manager's browser context. */
  managerContext: BrowserContext;
};

// ─── Extended test ────────────────────────────────────────────────────────────

export const test = base.extend<AuthFixtures>({
  /**
   * Authenticated employee page.
   * Reuses storageState across tests within the same worker to avoid
   * repeated logins (performance optimisation).
   */
  employeePage: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await authenticate(page, testUsers.employee.email, testUsers.employee.password);

    await use(page);

    await context.close();
  },

  /**
   * Authenticated manager page (separate context — different role).
   */
  managerPage: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await authenticate(page, testUsers.manager.email, testUsers.manager.password);

    await use(page);

    await context.close();
  },

  /** Expose the employee context for tests that need to manipulate cookies/storage. */
  employeeContext: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await authenticate(page, testUsers.employee.email, testUsers.employee.password);
    await use(context);
    await context.close();
  },

  /** Expose the manager context. */
  managerContext: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await authenticate(page, testUsers.manager.email, testUsers.manager.password);
    await use(context);
    await context.close();
  },
});

export { expect } from '@playwright/test';
