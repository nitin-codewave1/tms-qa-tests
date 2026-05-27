import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { DashboardPage } from './pages/DashboardPage';
import { TimesheetEntryPage } from './pages/TimesheetEntryPage';

/**
 * EP-003: Timesheet Entry
 * Screens: SC-007 (Dashboard), SC-008 (Period Selection),
 *          SC-009 (Weekly Entry), SC-010 (Daily Entry)
 *
 * Stories covered:
 *  US-003-01: Period selection defaults to current week
 *  US-003-03: Weekly grid renders Mon–Sun columns
 *  US-003-07: Employee can add a project row
 *  US-003-08: Employee can enter hours in a grid cell
 *  US-003-09: Running total updates as hours are entered
 *  US-003-10: Save as Draft persists state and shows Draft badge
 *  US-003-11: Negative hours rejected by UI validation
 *  US-003-18: New Timesheet button navigates to period selection
 *  US-003-21: Dashboard shows the employee's timesheet list
 */

test.describe('EP-003: Timesheet Entry', () => {
  let dashboard: DashboardPage;
  let entryPage: TimesheetEntryPage;

  test.beforeEach(async ({ employeePage }) => {
    dashboard = new DashboardPage(employeePage);
    entryPage = new TimesheetEntryPage(employeePage);
    await dashboard.goto();
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-21: Employee dashboard shows the timesheet list (SC-007)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-21: Dashboard displays employee timesheet list', async () => {
    await dashboard.expectLoaded();

    // At least the list container must be visible (may be empty for new users)
    await expect(dashboard.timesheetList).toBeVisible();

    // Soft: check that each visible row has a status badge
    const rowCount = await dashboard.getTimesheetCount();
    if (rowCount > 0) {
      await expect.soft(dashboard.statusBadges.first()).toBeVisible();
    }
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-18: New Timesheet button navigates to period selection (SC-008)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-18: New Timesheet button opens period selection', async ({ employeePage }) => {
    await dashboard.clickNewTimesheet();

    // Should land on the period selection screen
    await expect.soft(employeePage).toHaveURL(/\/timesheets\/new|\/timesheet\/create|\/period/i);
    await expect(entryPage.periodSelector).toBeVisible();
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-01: Period selection defaults to current week (SC-008)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-01: Period selector pre-selects the current week', async ({ employeePage }) => {
    await dashboard.clickNewTimesheet();
    await expect(entryPage.periodSelector).toBeVisible();

    // The currently selected option should reference the current week/month
    const selectedText = await entryPage.periodSelector.inputValue().catch(async () =>
      entryPage.periodSelector.textContent()
    );

    // Current year must appear in the selected period label
    const currentYear = new Date().getFullYear().toString();
    expect(selectedText).toMatch(new RegExp(currentYear));
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-03: Weekly grid renders Mon–Sun column headers (SC-009)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-03: Weekly grid displays Mon–Sun column headers', async ({ employeePage }) => {
    await entryPage.goto();
    await expect(entryPage.weeklyGrid).toBeVisible();

    // Verify each day column is present (soft — implementation may use short names)
    await entryPage.expectWeekDayColumns();

    // Also assert the grid contains at least one editable input cell
    const anyInput = entryPage.weeklyGrid.locator('input').first();
    await expect.soft(anyInput).toBeVisible();
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-08: Employee can enter hours in a grid cell (SC-009)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-08: Employee can enter hours in a weekly grid cell', async ({ employeePage }) => {
    await entryPage.goto();

    // Add a project row so there is at least one row to enter hours in
    await entryPage.addProjectRow('Internal Project');

    // Enter 8 hours on Monday (column 0), row 0
    await entryPage.enterHours('Monday', 0, 8);

    // Verify the cell retains the value
    const mondayInput = entryPage.weeklyGrid
      .getByRole('row')
      .filter({ hasNot: employeePage.getByRole('columnheader') })
      .first()
      .getByRole('spinbutton')
      .or(
        entryPage.weeklyGrid
          .getByRole('row')
          .filter({ hasNot: employeePage.getByRole('columnheader') })
          .first()
          .locator('input')
          .first()
      );

    await expect(mondayInput).toHaveValue('8');
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-07: Employee can add a project/task row (SC-009)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-07: Add project row appends a new row to the grid', async () => {
    await entryPage.goto();

    const rowsBefore = await entryPage.weeklyGrid
      .getByRole('row')
      .filter({ hasNot: entryPage.weeklyGrid.getByRole('columnheader') })
      .count();

    await entryPage.addProjectRow('Client Work');

    const rowsAfter = await entryPage.weeklyGrid
      .getByRole('row')
      .filter({ hasNot: entryPage.weeklyGrid.getByRole('columnheader') })
      .count();

    expect(rowsAfter).toBeGreaterThan(rowsBefore);
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-10: Save as Draft persists state and shows Draft badge (SC-009)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-10: Saving as draft shows Draft status badge', async () => {
    await entryPage.goto();
    await entryPage.addProjectRow('Internal Project');
    await entryPage.enterHours('Monday', 0, 6);

    await entryPage.saveDraft();
    await entryPage.expectDraftSaved();
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-09: Running total updates as hours are entered (SC-009)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-09: Total hours display updates when hours are entered', async () => {
    await entryPage.goto();
    await entryPage.addProjectRow('Internal Project');

    await entryPage.enterHours('Monday', 0, 4);
    await entryPage.enterHours('Tuesday', 0, 4);

    // Total should be 8h after entering 4+4
    await entryPage.expectTotalHours(8);
  });

  // ──────────────────────────────────────────────────────────────────
  // US-003-11: Negative hours are rejected (SC-009)
  // ──────────────────────────────────────────────────────────────────
  test('US-003-11: Entering negative hours shows a validation error', async ({ employeePage }) => {
    await entryPage.goto();
    await entryPage.addProjectRow('Internal Project');

    // Enter a negative value directly
    const firstInput = entryPage.weeklyGrid
      .getByRole('row')
      .filter({ hasNot: employeePage.getByRole('columnheader') })
      .first()
      .locator('input')
      .first();

    await firstInput.fill('-5');
    await firstInput.press('Tab');

    await entryPage.expectNegativeHoursError();
  });
});
