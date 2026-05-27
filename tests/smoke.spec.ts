import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { DashboardPage } from './pages/DashboardPage';
import { TimesheetEntryPage } from './pages/TimesheetEntryPage';
import { SubmitTimesheetPage } from './pages/SubmitTimesheetPage';
import { ManagerApprovalPage } from './pages/ManagerApprovalPage';

/**
 * Smoke Tests — 3 critical-path scenarios
 *
 * These run on every build (npm run test:smoke) to verify the application
 * is fundamentally operational before running the full suite.
 *
 * Tests are intentionally broad and do not assert minute UI details —
 * they confirm the end-to-end flows complete without crashes.
 */

test.describe('Smoke: TMS Critical Paths', () => {
  // ──────────────────────────────────────────────────────────────────
  // SMOKE-01: App loads and the employee dashboard is accessible
  // ──────────────────────────────────────────────────────────────────
  test('SMOKE-01: App loads and employee dashboard is accessible', async ({ employeePage }) => {
    const dashboard = new DashboardPage(employeePage);

    await dashboard.goto();
    await dashboard.expectLoaded();

    // Soft: page title should reference TMS / Timesheet
    await expect.soft(employeePage).toHaveTitle(/timesheet|TMS/i);

    // New Timesheet button is interactive
    await expect(dashboard.newTimesheetButton).toBeEnabled();
  });

  // ──────────────────────────────────────────────────────────────────
  // SMOKE-02: Full employee happy path
  //   login → dashboard → new timesheet → enter hours → submit
  // ──────────────────────────────────────────────────────────────────
  test('SMOKE-02: Full happy path — create timesheet, enter hours, submit', async ({
    employeePage,
  }) => {
    const dashboard = new DashboardPage(employeePage);
    const entryPage = new TimesheetEntryPage(employeePage);
    const submitPage = new SubmitTimesheetPage(employeePage);

    // Step 1: Land on dashboard (authenticated)
    await dashboard.goto();
    await dashboard.expectLoaded();

    // Step 2: Start a new timesheet
    await dashboard.clickNewTimesheet();
    await expect(entryPage.periodSelector).toBeVisible();

    // Step 3: Navigate to the entry grid
    // (Select current-week period — period selector may auto-submit or need a confirm)
    const confirmPeriodBtn = employeePage
      .getByTestId('US-003-01-confirm-period')
      .or(employeePage.getByRole('button', { name: /continue|next|start/i }));

    if (await confirmPeriodBtn.isVisible().catch(() => false)) {
      await confirmPeriodBtn.click();
    }

    // Step 4: Weekly grid should be visible
    await expect(entryPage.weeklyGrid).toBeVisible();

    // Step 5: Add a project row and enter hours
    await entryPage.addProjectRow('Internal Project');
    await entryPage.enterHours('Monday', 0, 8);
    await entryPage.enterHours('Tuesday', 0, 8);

    // Step 6: Save draft
    await entryPage.saveDraft();
    await entryPage.expectDraftSaved();

    // Step 7: Submit timesheet
    await submitPage.clickSubmit();
    await submitPage.confirmSubmission();

    // Step 8: Confirm "Pending Approval" status (SC-014)
    await submitPage.expectStatus('Pending Approval');
  });

  // ──────────────────────────────────────────────────────────────────
  // SMOKE-03: Manager approves a submitted timesheet end-to-end
  // ──────────────────────────────────────────────────────────────────
  test('SMOKE-03: Manager approves submitted timesheet', async ({
    employeePage,
    managerPage,
  }) => {
    // Set up: employee submits a timesheet
    const entryPage = new TimesheetEntryPage(employeePage);
    const submitPage = new SubmitTimesheetPage(employeePage);

    await entryPage.goto();
    await entryPage.addProjectRow('Internal Project');
    await entryPage.enterHours('Monday', 0, 8);
    await entryPage.saveDraft();
    await submitPage.clickSubmit();
    await submitPage.confirmSubmission();
    await submitPage.expectStatus('Pending Approval');

    // Extract timesheet ID from URL
    const url = employeePage.url();
    const match = url.match(/\/timesheets\/([^/?#]+)/);
    const timesheetId = match?.[1] ?? 'latest';

    // Manager: open approval queue and approve
    const approvalPage = new ManagerApprovalPage(managerPage);
    await approvalPage.goto();

    await expect(approvalPage.approvalQueue).toBeVisible();
    const pendingCount = await approvalPage.getPendingCount();
    expect(pendingCount).toBeGreaterThanOrEqual(1);

    await approvalPage.approveTimesheet(timesheetId);

    // Employee: confirm status is now Approved (SC-014)
    await employeePage.goto(`/timesheets/${timesheetId}`);

    const statusBadge = employeePage
      .getByTestId('US-005-08-status-badge')
      .or(employeePage.locator('[data-testid*="status-badge"]').first())
      .or(employeePage.getByRole('status'));

    await expect(statusBadge).toHaveText(/approved/i);
  });
});
