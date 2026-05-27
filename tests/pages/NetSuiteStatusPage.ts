import { type Page, type Locator, expect } from '@playwright/test';

/**
 * NetSuite submission status view.
 * Covers EP-011 (NetSuite Outbound) and EP-012 (NetSuite Status Tracking)
 * US-011-01..11 and US-012-01..12
 */
export class NetSuiteStatusPage {
  readonly page: Page;

  // Submission status table
  readonly submissionTable: Locator;

  // Status badge for a specific timesheet
  readonly submissionStatusBadge: Locator;

  // Resubmit button
  readonly resubmitButton: Locator;

  // Submission detail view
  readonly submissionDetail: Locator;

  // Payload inspector
  readonly payloadInspector: Locator;

  // Error message for failed submission
  readonly submissionErrorMessage: Locator;

  // Retry/resubmit confirmation
  readonly resubmitConfirmButton: Locator;

  // Failed submissions list
  readonly failedSubmissionsList: Locator;

  // Submission history / audit trail
  readonly submissionHistory: Locator;

  // Timeout indicator
  readonly timeoutIndicator: Locator;

  constructor(page: Page) {
    this.page = page;

    this.submissionTable = page
      .getByTestId('US-012-01-submission-table')
      .or(page.getByRole('table', { name: /netsuite.*submission|submission.*status/i }));

    this.submissionStatusBadge = page
      .getByTestId(/US-012-01-submission-status/)
      .or(page.locator('[data-testid*="submission-status"]'));

    this.resubmitButton = page
      .getByTestId('US-012-02-resubmit-btn')
      .or(page.getByRole('button', { name: /resubmit|retry.*submission/i }));

    this.submissionDetail = page
      .getByTestId('US-011-05-submission-detail')
      .or(page.getByRole('region', { name: /submission.*detail|netsuite.*detail/i }));

    this.payloadInspector = page
      .getByTestId('US-011-03-payload-inspector')
      .or(page.getByRole('region', { name: /payload|request.*body/i }));

    this.submissionErrorMessage = page
      .getByTestId('US-011-07-submission-error')
      .or(page.getByRole('alert').filter({ hasText: /submission.*fail|netsuite.*error/i }));

    this.resubmitConfirmButton = page
      .getByTestId('US-012-02-resubmit-confirm')
      .or(page.getByRole('button', { name: /confirm.*resubmit|yes.*resubmit/i }));

    this.failedSubmissionsList = page
      .getByTestId('US-012-04-failed-list')
      .or(page.getByRole('table', { name: /failed.*submission/i }))
      .or(page.getByRole('list', { name: /failed.*submission/i }));

    this.submissionHistory = page
      .getByTestId('US-012-03-submission-history')
      .or(page.getByRole('region', { name: /submission.*history|resubmission.*audit/i }));

    this.timeoutIndicator = page
      .getByTestId('US-011-08-timeout-indicator')
      .or(page.getByText(/timed out|timeout|no response/i));
  }

  /** Navigate to NetSuite submission status list. */
  async goto(): Promise<void> {
    await this.page.goto('/admin/netsuite/status');
  }

  /** Navigate to failed submissions. */
  async gotoFailed(): Promise<void> {
    await this.page.goto('/admin/netsuite/failed');
  }

  /** Navigate to a specific timesheet's NetSuite submission detail. */
  async gotoDetail(timesheetId: string): Promise<void> {
    await this.page.goto(`/admin/netsuite/status/${timesheetId}`);
  }

  /** Get the submission status for a specific timesheet row. */
  async getSubmissionStatus(timesheetId: string): Promise<string> {
    const row = this.submissionTable
      .getByRole('row', { name: new RegExp(timesheetId, 'i') });
    const statusCell = row
      .getByTestId(/submission-status/)
      .or(row.locator('[data-status]'));
    return (await statusCell.textContent()) ?? '';
  }

  /** Click resubmit for a specific timesheet. */
  async resubmitTimesheet(timesheetId: string): Promise<void> {
    const rowResubmit = this.submissionTable
      .getByRole('row', { name: new RegExp(timesheetId, 'i') })
      .getByRole('button', { name: /resubmit/i });

    const hasRowButton = await rowResubmit.count() > 0;
    if (hasRowButton) {
      await rowResubmit.click();
    } else {
      await this.gotoDetail(timesheetId);
      await this.resubmitButton.click();
    }

    // Confirm if dialog appears
    const confirmBtn = this.page.getByRole('button', { name: /confirm|yes/i });
    if (await confirmBtn.count() > 0) {
      await confirmBtn.click();
    }
  }

  /** Assert submission status for a timesheet equals expected value. */
  async expectSubmissionStatus(timesheetId: string, status: string): Promise<void> {
    const statusText = await this.getSubmissionStatus(timesheetId);
    expect(statusText).toMatch(new RegExp(status, 'i'));
  }
}
