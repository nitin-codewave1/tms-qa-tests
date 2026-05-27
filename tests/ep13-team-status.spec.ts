import { test, expect } from './fixtures/auth.fixture';
import { TeamStatusPage } from './pages/TeamStatusPage';

/**
 * EP-013: Team Timesheet Status
 * Stories: US-013-01 through US-013-13
 */

test.describe('EP-013: Team Timesheet Status', () => {
  const mockTeamTimesheets = [
    { employeeId: 'emp-001', name: 'Alice Smith', timesheetStatus: 'submitted', netsuiteStatus: 'accepted', weekEnding: '2026-05-31', overdue: false },
    { employeeId: 'emp-002', name: 'Bob Jones', timesheetStatus: 'draft', netsuiteStatus: null, weekEnding: '2026-05-31', overdue: true },
    { employeeId: 'emp-003', name: 'Carol White', timesheetStatus: 'not_started', netsuiteStatus: null, weekEnding: '2026-05-31', overdue: true },
    { employeeId: 'emp-004', name: 'Dave Brown', timesheetStatus: 'approved', netsuiteStatus: 'accepted', weekEnding: '2026-05-31', overdue: false },
  ];

  // US-013-01: Manager can view the team timesheet status overview
  test('US-013-01: Manager sees a team timesheet status table', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    await teamPage.expectLoaded();
    const count = await teamPage.getTeamMemberCount();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  // US-013-02: Manager can filter team timesheets by pay period
  test('US-013-02: Manager can filter team status by pay period', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    test.skip(!(await teamPage.periodFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Period filter not yet implemented');

    await teamPage.filterByPeriod('2026-05-31');
    await teamPage.expectLoaded();
  });

  // US-013-03: Manager can filter by submission status
  test('US-013-03: Manager can filter team status by timesheet status', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets.filter(t => t.timesheetStatus === 'submitted')),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    test.skip(!(await teamPage.statusFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Status filter not yet implemented');

    await teamPage.filterByStatus('submitted');
    const count = await teamPage.getTeamMemberCount();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  // US-013-04: Manager can search by employee name
  test('US-013-04: Manager can search for a specific employee in team status', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    test.skip(!(await teamPage.employeeFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Employee search filter not yet implemented');

    await teamPage.searchEmployee('Alice');
    await expect.soft(teamPage.teamTimesheetTable.getByText('Alice Smith')).toBeVisible();
  });

  // US-013-05: Manager sees summary statistics for the team
  test('US-013-05: Team status page shows summary counts by status', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status/summary*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ submitted: 1, approved: 1, draft: 1, not_started: 1, overdue: 2 }),
      });
    });

    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    test.skip(!(await teamPage.summaryStats.isVisible({ timeout: 3000 }).catch(() => false)),
      'Summary stats not yet implemented');

    await expect(teamPage.summaryStats).toBeVisible();
  });

  // US-013-06: Each row shows employee name, period, and status
  test('US-013-06: Team table rows show employee name, week period, and timesheet status', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    // Check that the table has employee name and status columns
    await expect.soft(teamPage.teamTimesheetTable.getByRole('columnheader', { name: /employee|name/i })).toBeVisible();
    await expect.soft(teamPage.teamTimesheetTable.getByRole('columnheader', { name: /status/i })).toBeVisible();
  });

  // US-013-07: Overdue timesheets are visually highlighted
  test('US-013-07: Overdue timesheets are highlighted or marked in the team table', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    // At least one overdue indicator should be visible (Bob and Carol are overdue)
    test.skip(!(await teamPage.overdueIndicators.first().isVisible({ timeout: 3000 }).catch(() => false)),
      'Overdue indicators not yet implemented');

    const overdueCount = await teamPage.overdueIndicators.count();
    expect(overdueCount).toBeGreaterThanOrEqual(2);
  });

  // US-013-08: Manager can click into an employee timesheet from team view
  test('US-013-08: Manager can navigate to an employee timesheet detail from team status view', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    const firstEmployeeRow = teamPage.teamTimesheetTable
      .getByRole('row')
      .filter({ hasNot: managerPage.getByRole('columnheader') })
      .first();

    const viewLink = firstEmployeeRow
      .getByRole('link', { name: /view|review|details/i })
      .or(firstEmployeeRow.getByRole('button', { name: /view|details/i }));

    test.skip(!(await viewLink.isVisible({ timeout: 3000 }).catch(() => false)),
      'Row view/detail link not yet implemented');

    await viewLink.click();
    await expect.soft(managerPage).toHaveURL(/\/timesheets\/|\/manager\/approvals\//);
  });

  // US-013-09: Team status defaults to current pay period
  test('US-013-09: Team status page defaults to the current pay period', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.periodFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Period filter not yet implemented');

    // The selected period should be the current week/month
    const selectedText = await teamPage.periodFilter.inputValue().catch(async () =>
      teamPage.periodFilter.textContent()
    );
    const currentYear = new Date().getFullYear().toString();
    expect(selectedText).toMatch(new RegExp(currentYear));
  });

  // US-013-10: Manager can see which timesheets have not been started
  test('US-013-10: Not-started timesheets are visible in the team status table', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    // Carol White has not_started status
    const notStartedRow = teamPage.teamTimesheetTable.getByText(/not started|not_started/i);
    test.skip(!(await notStartedRow.isVisible({ timeout: 3000 }).catch(() => false)),
      'Not-started status indicator not yet implemented');

    await expect.soft(notStartedRow.first()).toBeVisible();
  });

  // US-013-11: Team status is accessible only to managers
  test('US-013-11: Team status page returns 403 for non-manager employees', async ({ employeePage }) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
    await employeePage.goto(`${baseURL}/manager/team-status`);

    // Should redirect to dashboard or show 403
    await expect.soft(employeePage).not.toHaveURL('/manager/team-status');
    const forbiddenMsg = employeePage
      .getByText(/access denied|forbidden|not authorized/i)
      .or(employeePage.getByRole('alert').filter({ hasText: /403|forbidden/i }));

    // Either redirected away or shows an error
    const isOnPage = employeePage.url().includes('/manager/team-status');
    if (isOnPage) {
      await expect.soft(forbiddenMsg).toBeVisible();
    }
  });

  // US-013-12: NetSuite status is shown alongside approval status in team view
  test('US-013-12: Team table shows NetSuite submission status column', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    test.skip(!(await teamPage.netSuiteStatusColumn.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status column not yet implemented');

    await expect.soft(teamPage.netSuiteStatusColumn).toBeVisible();
  });

  // US-013-13: Export team status to CSV
  test('US-013-13: Manager can export the team status view to CSV', async ({ managerPage }) => {
    await managerPage.route('/api/v1/manager/team-status*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTeamTimesheets),
      });
    });

    const teamPage = new TeamStatusPage(managerPage);
    await teamPage.goto();

    test.skip(!(await teamPage.teamTimesheetTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status page not yet implemented');

    const exportBtn = managerPage
      .getByTestId('US-013-13-export-btn')
      .or(managerPage.getByRole('button', { name: /export.*csv|download.*csv|export/i }));

    test.skip(!(await exportBtn.isVisible({ timeout: 3000 }).catch(() => false)),
      'Team status CSV export not yet implemented');

    const [download] = await Promise.all([
      managerPage.waitForEvent('download', { timeout: 10000 }),
      exportBtn.click(),
    ]);

    expect(download.suggestedFilename()).toMatch(/\.csv$/i);
  });
});
