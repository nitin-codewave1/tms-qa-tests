import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Manager team timesheet status view.
 * Covers EP-013 (Team Timesheet Status) — US-013-01 through US-013-13
 */
export class TeamStatusPage {
  readonly page: Page;

  // Team timesheet table / list
  readonly teamTimesheetTable: Locator;

  // Period filter
  readonly periodFilter: Locator;

  // Status filter
  readonly statusFilter: Locator;

  // Employee filter / search
  readonly employeeFilter: Locator;

  // Overdue indicator
  readonly overdueIndicators: Locator;

  // Summary stats
  readonly summaryStats: Locator;
  readonly submittedCount: Locator;
  readonly pendingCount: Locator;
  readonly notStartedCount: Locator;
  readonly overdueCount: Locator;

  // NetSuite status column
  readonly netSuiteStatusColumn: Locator;

  // Empty state
  readonly emptyStateMessage: Locator;

  constructor(page: Page) {
    this.page = page;

    this.teamTimesheetTable = page
      .getByTestId('US-013-01-team-timesheet-table')
      .or(page.getByRole('table', { name: /team.*timesheet|team.*status/i }));

    this.periodFilter = page
      .getByTestId('US-013-02-period-filter')
      .or(page.getByRole('combobox', { name: /period|week|filter/i }))
      .or(page.getByLabel(/period|filter by week/i));

    this.statusFilter = page
      .getByTestId('US-013-03-status-filter')
      .or(page.getByRole('combobox', { name: /status/i }))
      .or(page.getByLabel(/filter.*status/i));

    this.employeeFilter = page
      .getByTestId('US-013-04-employee-filter')
      .or(page.getByRole('searchbox', { name: /employee|search/i }))
      .or(page.getByLabel(/search employee/i));

    this.overdueIndicators = page
      .getByTestId(/US-013-07-overdue/)
      .or(page.locator('[data-testid*="overdue"]'))
      .or(page.locator('[class*="overdue"]'));

    this.summaryStats = page
      .getByTestId('US-013-05-summary-stats')
      .or(page.getByRole('region', { name: /summary|stats/i }));

    this.submittedCount = page
      .getByTestId('US-013-05-submitted-count')
      .or(page.locator('[data-testid*="submitted-count"]'));

    this.pendingCount = page
      .getByTestId('US-013-05-pending-count')
      .or(page.locator('[data-testid*="pending-count"]'));

    this.notStartedCount = page
      .getByTestId('US-013-05-not-started-count')
      .or(page.locator('[data-testid*="not-started-count"]'));

    this.overdueCount = page
      .getByTestId('US-013-07-overdue-count')
      .or(page.locator('[data-testid*="overdue-count"]'));

    this.netSuiteStatusColumn = page
      .getByTestId('US-013-12-netsuite-status-col')
      .or(page.getByRole('columnheader', { name: /netsuite.*status|submission.*status/i }));

    this.emptyStateMessage = page
      .getByTestId('US-013-01-empty-state')
      .or(page.getByText(/no timesheets|no team members|nothing to show/i));
  }

  /** Navigate to the team status page. */
  async goto(): Promise<void> {
    await this.page.goto('/manager/team-status');
  }

  /** Get the number of visible team member rows. */
  async getTeamMemberCount(): Promise<number> {
    const rows = this.teamTimesheetTable
      .getByRole('row')
      .filter({ hasNot: this.page.getByRole('columnheader') });
    return rows.count();
  }

  /** Filter by pay period. */
  async filterByPeriod(periodLabel: string): Promise<void> {
    await this.periodFilter.selectOption(periodLabel).catch(async () => {
      await this.periodFilter.click();
      await this.page.getByRole('option', { name: new RegExp(periodLabel, 'i') }).click();
    });
  }

  /** Filter by status. */
  async filterByStatus(status: string): Promise<void> {
    await this.statusFilter.selectOption(status).catch(async () => {
      await this.statusFilter.click();
      await this.page.getByRole('option', { name: new RegExp(status, 'i') }).click();
    });
  }

  /** Search by employee name. */
  async searchEmployee(name: string): Promise<void> {
    await this.employeeFilter.fill(name);
  }

  /** Get the status for a specific employee row. */
  async getEmployeeTimesheetStatus(employeeName: string): Promise<string> {
    const row = this.teamTimesheetTable
      .getByRole('row', { name: new RegExp(employeeName, 'i') });
    const statusCell = row
      .getByTestId(/status/)
      .or(row.locator('[data-status], [class*="status"]'));
    return (await statusCell.textContent()) ?? '';
  }

  /** Assert the team table is loaded and visible. */
  async expectLoaded(): Promise<void> {
    await expect(this.teamTimesheetTable).toBeVisible();
  }
}
