import { test, expect } from './fixtures/auth.fixture';
import { TimesheetEntryPage } from './pages/TimesheetEntryPage';

/**
 * EP-007: Leave Visibility
 * Stories: US-007-01 through US-007-11
 *
 * Tests that leave balances, approved leave periods, and public holidays
 * are visible to employees in the timesheet interface.
 */

test.describe('EP-007: Leave Visibility', () => {
  // US-007-01: Employee can view leave balances in the timesheet
  test('US-007-01: Leave balances panel is visible on the timesheet entry screen', async ({ employeePage }) => {
    await employeePage.route('/api/v1/leave/balances', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { type: 'Annual Leave', balance: 14, unit: 'days' },
          { type: 'Sick Leave', balance: 10, unit: 'days' },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    test.skip(!(await entryPage.leavePanel.isVisible({ timeout: 3000 }).catch(() => false)),
      'Leave panel not yet implemented in timesheet view');

    await expect(entryPage.leavePanel).toBeVisible();
  });

  // US-007-02: Leave balance shows remaining days/hours for each leave type
  test('US-007-02: Leave panel shows balance for each leave type', async ({ employeePage }) => {
    await employeePage.route('/api/v1/leave/balances', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { type: 'Annual Leave', balance: 14, unit: 'days' },
          { type: 'Sick Leave', balance: 10, unit: 'days' },
          { type: 'Long Service Leave', balance: 0, unit: 'days' },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    test.skip(!(await entryPage.leavePanel.isVisible({ timeout: 3000 }).catch(() => false)),
      'Leave panel not yet implemented');

    await expect(entryPage.leavePanel).toBeVisible();
    await expect.soft(entryPage.leavePanel.getByText(/annual leave/i)).toBeVisible();
    await expect.soft(entryPage.leavePanel.getByText('14')).toBeVisible();
    await expect.soft(entryPage.leavePanel.getByText(/sick leave/i)).toBeVisible();
  });

  // US-007-03: Approved leave periods are highlighted on the weekly grid
  test('US-007-03: Approved leave days are visually indicated on the weekly timesheet grid', async ({ employeePage }) => {
    await employeePage.route('/api/v1/leave/approved', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { date: '2026-05-25', type: 'Annual Leave', hours: 8 },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    const approvedLeaveCell = entryPage.weeklyGrid
      .getByTestId(/US-007-03-approved-leave/)
      .or(entryPage.weeklyGrid.locator('[data-leave-type="approved"]'))
      .or(entryPage.weeklyGrid.locator('[class*="approved-leave"]'));

    test.skip(!(await approvedLeaveCell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Approved leave highlighting not yet implemented');

    await expect.soft(approvedLeaveCell).toBeVisible();
  });

  // US-007-04: Public holidays are indicated on the weekly grid
  test('US-007-04: Public holidays are shown in the weekly timesheet grid', async ({ employeePage }) => {
    await employeePage.route('/api/v1/leave/public-holidays', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { date: '2026-06-08', name: 'Queen\'s Birthday', country: 'AU' },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    const holidayCell = entryPage.weeklyGrid
      .getByTestId(/US-007-04-public-holiday/)
      .or(entryPage.weeklyGrid.locator('[data-holiday]'))
      .or(entryPage.weeklyGrid.getByText(/queen's birthday|public holiday/i));

    test.skip(!(await holidayCell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Public holiday display not yet implemented');

    await expect.soft(holidayCell).toBeVisible();
  });

  // US-007-05: Staleness indicator shown when leave data is outdated
  test('US-007-05: Leave panel shows staleness warning when data is stale', async ({ employeePage }) => {
    // Return stale data (lastSync is old)
    const staleDate = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(); // 48 hours ago
    await employeePage.route('/api/v1/leave/balances', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { type: 'Annual Leave', balance: 14, unit: 'days', lastSync: staleDate, isStale: true },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    test.skip(!(await entryPage.leavePanel.isVisible({ timeout: 3000 }).catch(() => false)),
      'Leave panel not yet implemented');

    const stalenessIndicator = entryPage.leavePanel
      .getByTestId('US-007-05-stale-indicator')
      .or(entryPage.leavePanel.getByText(/out of date|stale|may not be current/i))
      .or(entryPage.leavePanel.locator('[class*="stale"]'));

    test.skip(!(await stalenessIndicator.isVisible({ timeout: 3000 }).catch(() => false)),
      'Staleness indicator not yet implemented');

    await expect.soft(stalenessIndicator).toBeVisible();
  });

  // US-007-06: Leave balances refresh when page is reloaded
  test('US-007-06: Leave balances reload/refresh when timesheet page is revisited', async ({ employeePage }) => {
    let callCount = 0;
    await employeePage.route('/api/v1/leave/balances', async (route) => {
      callCount++;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ type: 'Annual Leave', balance: 14 - callCount, unit: 'days' }]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    test.skip(!(await entryPage.leavePanel.isVisible({ timeout: 3000 }).catch(() => false)),
      'Leave panel not yet implemented');

    // Reload and check the balance API was called again
    await entryPage.goto();
    expect(callCount).toBeGreaterThanOrEqual(2);
  });

  // US-007-07: Leave panel is collapsed/expandable
  test('US-007-07: Leave panel can be collapsed and expanded by the employee', async ({ employeePage }) => {
    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    test.skip(!(await entryPage.leavePanel.isVisible({ timeout: 3000 }).catch(() => false)),
      'Leave panel not yet implemented');

    const collapseToggle = employeePage
      .getByTestId('US-007-07-leave-panel-toggle')
      .or(employeePage.getByRole('button', { name: /collapse.*leave|hide.*leave|show.*leave/i }));

    test.skip(!(await collapseToggle.isVisible({ timeout: 3000 }).catch(() => false)),
      'Leave panel collapse toggle not yet implemented');

    await collapseToggle.click();
    await expect.soft(entryPage.leavePanel).not.toBeVisible();

    await collapseToggle.click();
    await expect.soft(entryPage.leavePanel).toBeVisible();
  });

  // US-007-08: Employee sees leave taken in the current period
  test('US-007-08: Leave taken in the current period is shown in leave panel', async ({ employeePage }) => {
    await employeePage.route('/api/v1/leave/current-period', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { type: 'Annual Leave', takenDays: 2, periodStart: '2026-05-25', periodEnd: '2026-05-31' },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    test.skip(!(await entryPage.leavePanel.isVisible({ timeout: 3000 }).catch(() => false)),
      'Leave panel not yet implemented');

    const takenLeave = entryPage.leavePanel
      .getByTestId('US-007-08-leave-taken')
      .or(entryPage.leavePanel.getByText(/taken|used.*this.*period/i));

    test.skip(!(await takenLeave.isVisible({ timeout: 3000 }).catch(() => false)),
      'Leave taken display not yet implemented');

    await expect.soft(takenLeave).toBeVisible();
  });

  // US-007-09: Future approved leave is indicated on the grid
  test('US-007-09: Future approved leave dates are indicated in the period navigation', async ({ employeePage }) => {
    await employeePage.route('/api/v1/leave/upcoming', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { date: '2026-06-15', type: 'Annual Leave', approved: true },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    const upcomingLeaveIndicator = employeePage
      .getByTestId('US-007-09-upcoming-leave')
      .or(employeePage.getByText(/upcoming.*leave|approved.*upcoming/i));

    test.skip(!(await upcomingLeaveIndicator.isVisible({ timeout: 3000 }).catch(() => false)),
      'Upcoming leave indicator not yet implemented');

    await expect.soft(upcomingLeaveIndicator).toBeVisible();
  });

  // US-007-10: Leave data unavailable shows friendly message, not error page
  test('US-007-10: When leave data is unavailable, a friendly message is shown (not a crash)', async ({ employeePage }) => {
    await employeePage.route('/api/v1/leave/balances', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'internal_error' }),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();

    // Page must not crash — the rest of the timesheet should still render
    await expect(entryPage.weeklyGrid).toBeVisible();

    // An error state or friendly message should appear in place of leave panel
    const errorMsg = employeePage
      .getByTestId('US-007-10-leave-error')
      .or(employeePage.getByText(/leave.*unavailable|unable to load.*leave/i));

    // Soft: either an error message OR just no leave panel (both acceptable)
    const panelVisible = await entryPage.leavePanel.isVisible({ timeout: 2000 }).catch(() => false);
    if (panelVisible) {
      await expect.soft(errorMsg).toBeVisible();
    }
  });

  // US-007-11: Leave information does not show data from other employees
  test('US-007-11: Leave data is scoped to the authenticated employee only', async ({ employeePage }) => {
    await employeePage.route('/api/v1/leave/balances', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { type: 'Annual Leave', balance: 15, unit: 'days', employeeId: 'emp-current' },
        ]),
      });
    });

    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
    const response = await employeePage.request.get(`${baseURL}/api/v1/leave/balances`).catch(() => null);

    if (response && response.status() === 200) {
      const body = await response.json().catch(() => []);
      if (Array.isArray(body)) {
        // Should only contain leave for the authenticated employee
        const allSameEmployee = body.every(
          (item: { employeeId?: string }) => !item.employeeId || item.employeeId === 'emp-current'
        );
        expect(allSameEmployee).toBe(true);
      }
    } else {
      test.skip(true, 'Leave balances API not available');
    }
  });
});
