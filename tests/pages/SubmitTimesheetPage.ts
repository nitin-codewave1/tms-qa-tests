import { type Page, type Locator, expect } from '@playwright/test';

/**
 * SC-013: Timesheet Submission — Validation & Confirm
 * SC-014: Timesheet Status Detail View (employee)
 * Covers EP-005 (Validation) — US-005-01 through US-005-08
 */
export class SubmitTimesheetPage {
  readonly page: Page;

  // US-008-01 / US-005-01: Primary submit / validate-and-submit button
  readonly submitButton: Locator;

  // US-005-04: Validation summary panel listing all errors
  readonly validationSummary: Locator;

  // SC-013: Confirmation dialog before final submission
  readonly confirmDialog: Locator;
  readonly confirmSubmitButton: Locator;
  readonly cancelSubmitButton: Locator;

  // SC-014: Status badge on timesheet detail view
  readonly statusBadge: Locator;

  // US-005-02: Inline field-level error messages
  readonly fieldErrors: Locator;

  // US-005-03: Daily max exceeded error
  readonly dailyMaxError: Locator;

  constructor(page: Page) {
    this.page = page;

    // US-008-01: Validate & submit trigger
    this.submitButton = page
      .getByTestId('US-008-01-validate-submit')
      .or(page.getByTestId('US-003-05-submit-timesheet'))
      .or(page.getByRole('button', { name: /submit timesheet|submit for approval/i }));

    // US-005-04: Validation summary (list of all errors)
    this.validationSummary = page
      .getByTestId('US-005-04-validation-summary')
      .or(page.getByRole('list', { name: /validation errors|errors/i }))
      .or(page.locator('[data-testid*="validation-summary"]'));

    // SC-013: Confirm dialog
    this.confirmDialog = page
      .getByTestId('US-005-06-confirm-dialog')
      .or(page.getByRole('dialog', { name: /confirm.*submission|submit timesheet/i }));

    this.confirmSubmitButton = page
      .getByTestId('US-005-06-confirm-submit')
      .or(this.confirmDialog.getByRole('button', { name: /confirm|submit|yes/i }));

    this.cancelSubmitButton = page
      .getByTestId('US-005-06-cancel-submit')
      .or(this.confirmDialog.getByRole('button', { name: /cancel|no/i }));

    // SC-014: Status badge (Pending Approval / Approved / Returned)
    this.statusBadge = page
      .getByTestId('US-005-08-status-badge')
      .or(page.locator('[data-testid*="status-badge"]').first())
      .or(page.getByRole('status'))
      .or(page.locator('[class*="status"], [class*="badge"]').first());

    // US-005-02: Inline field errors
    this.fieldErrors = page
      .getByRole('alert')
      .or(page.locator('[class*="error-message"], [class*="field-error"]'));

    // US-005-03: Daily max exceeded specific error
    this.dailyMaxError = page
      .getByTestId('US-005-03-daily-max-error')
      .or(page.getByRole('alert').filter({ hasText: /daily.*max|exceeds.*hours|maximum.*hours/i }))
      .or(page.locator('[class*="error"]').filter({ hasText: /daily|max|24/i }));
  }

  /**
   * Click the Submit Timesheet button (US-008-01 / US-003-05).
   * May open a confirmation dialog or show validation errors.
   */
  async clickSubmit(): Promise<void> {
    await this.submitButton.click();
  }

  /**
   * Assert a validation error containing the given message text is visible.
   * US-005-04: Validation summary or inline error lists issues before submit.
   */
  async expectValidationError(msg: string): Promise<void> {
    const errorLocator = this.validationSummary
      .or(this.fieldErrors)
      .filter({ hasText: new RegExp(msg, 'i') });
    await expect(errorLocator.first()).toBeVisible();
  }

  /**
   * Confirm submission in the confirmation dialog (SC-013).
   * US-005-06: Employee confirms they want to submit.
   */
  async confirmSubmission(): Promise<void> {
    await expect(this.confirmDialog).toBeVisible();
    await this.confirmSubmitButton.click();
  }

  /**
   * Assert the timesheet status badge shows the given status.
   * SC-014 / US-005-08: Status detail view reflects current state.
   *
   * @param status  Expected text (e.g. 'Pending Approval', 'Approved', 'Returned').
   */
  async expectStatus(status: string): Promise<void> {
    await expect(this.statusBadge).toHaveText(new RegExp(status, 'i'));
  }

  /**
   * Assert the daily-max validation error is visible.
   * US-005-03: Hours entered on a single day exceed allowed maximum.
   */
  async expectDailyMaxError(): Promise<void> {
    await expect(this.dailyMaxError).toBeVisible();
  }

  /**
   * Assert validation summary lists all known errors (non-critical).
   * US-005-04: Summary panel appears and is non-empty.
   */
  async expectValidationSummaryVisible(): Promise<void> {
    await expect(this.validationSummary).toBeVisible();
    const items = this.validationSummary.locator('li, [role="listitem"]');
    await expect(items.first()).toBeVisible();
  }
}
