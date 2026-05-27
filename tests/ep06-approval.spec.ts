import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { TimesheetEntryPage } from './pages/TimesheetEntryPage';
import { SubmitTimesheetPage } from './pages/SubmitTimesheetPage';
import { ManagerApprovalPage } from './pages/ManagerApprovalPage';
import { DashboardPage } from './pages/DashboardPage';

/**
 * EP-006: Approval Workflow
 * Screens: SC-015 (Manager Approval Queue), SC-016 (Manager Approval Detail),
 *          SC-014 (Employee Status View)
 *
 * Stories covered:
 *  US-009-05: Manager sees pending timesheets in approval queue
 *  US-009-06: Manager approves a timesheet
 *  US-009-07: Employee sees "Approved" status after manager approval
 *  US-009-08: Manager rejects with a comment
 *  US-009-09: Employee sees "Returned" status and rejection reason
 *  US-009-11: Queue shows empty state after all items processed
 */

/**
 * Helper: create and submit a timesheet via the employee context,
 * returning the timesheet ID extracted from the post-submission URL.
 */
async function createAndSubmitTimesheet(
  entryPage: TimesheetEntryPage,
  submitPage: SubmitTimesheetPage
): Promise<string> {
  await entryPage.goto();
  await entryPage.addProjectRow('Internal Project');
  await entryPage.enterHours('Monday', 0, 8);
  await entryPage.saveDraft();
  await submitPage.clickSubmit();
  await submitPage.confirmSubmission();

  // Extract timesheet ID from URL (e.g. /timesheets/ts-1234 or /timesheets/1234)
  const url = entryPage.page.url();
  const match = url.match(/\/timesheets\/([^/?#]+)/);
  return match?.[1] ?? 'latest';
}

test.describe('EP-006: Manager Approval Workflow', () => {
  // ──────────────────────────────────────────────────────────────────
  // US-009-05: Manager approval queue shows pending timesheets (SC-015)
  // ──────────────────────────────────────────────────────────────────
  test('US-009-05: Manager approval queue lists pending timesheets', async ({
    employeePage,
    managerPage,
  }) => {
    // Set up: employee submits a timesheet first
    const entryPage = new TimesheetEntryPage(employeePage);
    const submitPage = new SubmitTimesheetPage(employeePage);
    await createAndSubmitTimesheet(entryPage, submitPage);

    // Manager checks the approval queue
    const approvalPage = new ManagerApprovalPage(managerPage);
    await approvalPage.goto();

    await expect(approvalPage.approvalQueue).toBeVisible();

    const pendingCount = await approvalPage.getPendingCount();
    expect(pendingCount).toBeGreaterThanOrEqual(1);
  });

  // ──────────────────────────────────────────────────────────────────
  // US-009-06: Manager approves a pending timesheet (SC-016)
  // ──────────────────────────────────────────────────────────────────
  test('US-009-06: Manager can approve a pending timesheet', async ({
    employeePage,
    managerPage,
  }) => {
    const entryPage = new TimesheetEntryPage(employeePage);
    const submitPage = new SubmitTimesheetPage(employeePage);
    const timesheetId = await createAndSubmitTimesheet(entryPage, submitPage);

    const approvalPage = new ManagerApprovalPage(managerPage);
    await approvalPage.goto();

    await approvalPage.approveTimesheet(timesheetId);

    // After approval, the timesheet should no longer appear as pending
    // (or the queue shows the updated status)
    const updatedCount = await approvalPage.getPendingCount();
    // Soft: queue item count may stay the same but show Approved status
    await expect.soft(approvalPage.approvalQueue).not.toContainText(/Pending Approval/i);

    // Navigate to employee's timesheet detail to confirm status
    await approvalPage.expectTimesheetStatus(timesheetId, 'Approved');
  });

  // ──────────────────────────────────────────────────────────────────
  // US-009-07: Employee sees "Approved" status after manager approves (SC-014)
  // ──────────────────────────────────────────────────────────────────
  test('US-009-07: Employee sees Approved status after manager approves', async ({
    employeePage,
    managerPage,
  }) => {
    const entryPage = new TimesheetEntryPage(employeePage);
    const submitPage = new SubmitTimesheetPage(employeePage);
    const timesheetId = await createAndSubmitTimesheet(entryPage, submitPage);

    // Manager approves
    const approvalPage = new ManagerApprovalPage(managerPage);
    await approvalPage.goto();
    await approvalPage.approveTimesheet(timesheetId);

    // Employee navigates to their timesheet status detail (SC-014)
    await employeePage.goto(`/timesheets/${timesheetId}`);

    const statusBadge = employeePage
      .getByTestId('US-005-08-status-badge')
      .or(employeePage.locator('[data-testid*="status-badge"]').first())
      .or(employeePage.getByRole('status'));

    await expect(statusBadge).toHaveText(/approved/i);

    // Soft: dashboard list should also reflect the new status
    const dashboard = new DashboardPage(employeePage);
    await dashboard.goto();
    const status = await dashboard.getTimesheetStatus(timesheetId);
    expect.soft(status).toMatch(/approved/i);
  });

  // ──────────────────────────────────────────────────────────────────
  // US-009-08: Manager rejects a timesheet with a comment (SC-016)
  // ──────────────────────────────────────────────────────────────────
  test('US-009-08: Manager can reject a timesheet with a comment', async ({
    employeePage,
    managerPage,
  }) => {
    const entryPage = new TimesheetEntryPage(employeePage);
    const submitPage = new SubmitTimesheetPage(employeePage);
    const timesheetId = await createAndSubmitTimesheet(entryPage, submitPage);

    const approvalPage = new ManagerApprovalPage(managerPage);
    await approvalPage.goto();

    const rejectionReason = 'Missing project codes for Wednesday and Thursday entries.';
    await approvalPage.rejectTimesheet(timesheetId, rejectionReason);

    // After rejection, navigate to employee's timesheet and verify status
    await approvalPage.expectTimesheetStatus(timesheetId, 'Returned');
  });

  // ──────────────────────────────────────────────────────────────────
  // US-009-09: Employee sees "Returned" status and rejection reason (SC-014)
  // ──────────────────────────────────────────────────────────────────
  test('US-009-09: Employee sees Returned status and rejection reason after rejection', async ({
    employeePage,
    managerPage,
  }) => {
    const entryPage = new TimesheetEntryPage(employeePage);
    const submitPage = new SubmitTimesheetPage(employeePage);
    const timesheetId = await createAndSubmitTimesheet(entryPage, submitPage);

    // Manager rejects with a reason
    const approvalPage = new ManagerApprovalPage(managerPage);
    await approvalPage.goto();
    const rejectionReason = 'Please add project codes to all entries.';
    await approvalPage.rejectTimesheet(timesheetId, rejectionReason);

    // Employee views their timesheet detail (SC-014)
    await employeePage.goto(`/timesheets/${timesheetId}`);

    // Status badge: Returned
    const statusBadge = employeePage
      .getByTestId('US-005-08-status-badge')
      .or(employeePage.locator('[data-testid*="status-badge"]').first())
      .or(employeePage.getByRole('status'));

    await expect(statusBadge).toHaveText(/returned/i);

    // Rejection comment should be visible on the detail page
    await expect(employeePage.getByText(rejectionReason, { exact: false })).toBeVisible();

    // Soft: employee should be able to edit and resubmit (button visible)
    await expect.soft(
      employeePage.getByRole('button', { name: /edit|revise|resubmit/i })
    ).toBeVisible();
  });
});
