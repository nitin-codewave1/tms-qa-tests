import { type Page, type Locator, expect } from '@playwright/test';

/**
 * SC-001: SSO Login / Entra ID redirect
 * Covers EP-002 (Auth) — US-002-01 through US-002-06
 */
export class LoginPage {
  readonly page: Page;

  // US-002-01: SSO login trigger — testId-first, role fallback
  readonly ssoLoginButton: Locator;

  // US-002-03: Local credential fields (SSO_BYPASS environments)
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly localLoginButton: Locator;

  // US-002-05: Access denied / no NetSuite record message
  readonly accessDeniedMessage: Locator;

  // Session expiry banner
  readonly sessionExpiredBanner: Locator;

  constructor(page: Page) {
    this.page = page;

    this.ssoLoginButton = page
      .getByTestId('US-002-01-sso-login-btn')
      .or(page.getByRole('button', { name: /sign in with microsoft/i }))
      .or(page.getByRole('button', { name: /sign in/i }));

    this.emailInput = page
      .getByTestId('US-002-03-email-input')
      .or(page.getByLabel(/email/i));

    this.passwordInput = page
      .getByTestId('US-002-03-password-input')
      .or(page.getByLabel(/password/i));

    this.localLoginButton = page
      .getByTestId('US-002-03-local-login-btn')
      .or(page.getByRole('button', { name: /log in/i }));

    this.accessDeniedMessage = page
      .getByTestId('US-002-05-access-denied')
      .or(page.getByRole('alert').filter({ hasText: /access denied|not provisioned|no account/i }));

    this.sessionExpiredBanner = page
      .getByTestId('US-002-06-session-expired')
      .or(page.getByRole('alert').filter({ hasText: /session expired|signed out/i }));
  }

  /** Navigate to the login page (SC-001). */
  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  /** Click the SSO button — triggers Entra ID redirect (US-002-01). */
  async clickSSOLogin(): Promise<void> {
    await this.ssoLoginButton.click();
  }

  /**
   * Fill local credentials for SSO-bypass environments (SSO_BYPASS=true).
   * US-002-03: Employee uses mock credentials in test environment.
   */
  async fillLocalCredentials(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
  }

  /** Submit local credentials form (SSO_BYPASS environments). */
  async submitLocalLogin(): Promise<void> {
    await this.localLoginButton.click();
  }

  /**
   * Assert the page redirected to Microsoft Entra ID (login.microsoftonline.com).
   * US-002-01: Clicking SSO button initiates Entra redirect.
   */
  async expectRedirectToSSO(): Promise<void> {
    await expect(this.page).toHaveURL(/login\.microsoftonline\.com|microsoftonline\.com/i);
  }

  /**
   * Assert access-denied UI is visible.
   * US-002-05: Users without a NetSuite record see an access-denied screen (SC-002).
   */
  async expectAccessDenied(): Promise<void> {
    await expect(this.accessDeniedMessage).toBeVisible();
  }

  /** Assert session-expired banner is visible (US-002-06). */
  async expectSessionExpiredBanner(): Promise<void> {
    await expect(this.sessionExpiredBanner).toBeVisible();
  }
}
