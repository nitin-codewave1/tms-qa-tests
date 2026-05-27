import { type Page, type Locator, expect } from '@playwright/test';

/**
 * SC-007: Employee Dashboard / Home
 * Covers EP-003 (Timesheet Entry) — US-003-18 through US-003-22
 */
export class DashboardPage {
  readonly page: Page;

  // US-003-21: Timesheet list showing all employee timesheets + statuses
  readonly timesheetList: Locator;

  // US-003-18: New Timesheet CTA
  readonly newTimesheetButton: Locator;

  // US-003-22: Welcome / user identity confirmation
  readonly userGreeting: Locator;

  // SC-014: Status badge within the list (reused per row)
  readonly statusBadges: Locator;

  constructor(page: Page) {
    this.page = page;

    this.timesheetList = page
      .getByTestId('US-003-21-timesheet-list')
      .or(page.getByRole('list', { name: /timesheets/i }))
      .or(page.getByRole('table', { name: /timesheets/i }));

    this.newTimesheetButton = page
      .getByTestId('US-003-18-new-timesheet')
      .or(page.getByRole('button', { name: /new timesheet/i }))
      .or(page.getByRole('link', { name: /new timesheet/i }));

    this.userGreeting = page
      .getByTestId('US-003-22-user-greeting')
      .or(page.getByRole('heading', { name: /welcome|dashboard/i }));

    this.statusBadges = page
      .getByTestId(/US-003-21-status-badge/)
      .or(page.locator('[data-testid*="status-badge"]'));
  }

  /** Navigate to the employee dashboard (SC-007). */
  async goto(): Promise<void> {
    await this.page.goto('/dashboard');
  }

  /** Click New Timesheet and navigate to period selection (SC-008). */
  async clickNewTimesheet(): Promise<void> {
    await this.newTimesheetButton.click();
  }

  /**
   * Return the number of timesheet rows visible in the list.
   * US-003-21: Dashboard shows all employee timesheets.
   */
  async getTimesheetCount(): Promise<number> {
    // Try rows within a table body first; fall back to list items
    const tableRows = this.page.locator('tbody tr');
    const listItems = this.timesheetList.locator('li');

    const tableCount = await tableRows.count();
    if (tableCount > 0) return tableCount;
    return listItems.count();
  }

  /**
   * Return the status text of a timesheet row by its ID or week label.
   * US-003-21: Each row shows a status (Draft / Pending / Approved / Returned).
   */
  async getTimesheetStatus(idOrWeek: string): Promise<string> {
    const row = this.page
      .getByTestId(`US-003-21-timesheet-row-${idOrWeek}`)
      .or(this.page.getByRole('row', { name: new RegExp(idOrWeek, 'i') }));

    const badge = row
      .getByTestId(/status-badge/)
      .or(row.locator('[data-status], [class*="status"], [class*="badge"]'));

    return (await badge.textContent()) ?? '';
  }

  /** Assert the dashboard is fully loaded with the timesheet list visible. */
  async expectLoaded(): Promise<void> {
    await expect(this.timesheetList).toBeVisible();
    await expect(this.newTimesheetButton).toBeVisible();
  }
}
