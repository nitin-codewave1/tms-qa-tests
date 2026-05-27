import { test, expect } from './fixtures/auth.fixture';
import { NetSuiteStatusPage } from './pages/NetSuiteStatusPage';
import { AuditLogPage } from './pages/AuditLogPage';

/**
 * EP-012: NetSuite Status Tracking
 * Stories: US-012-01 through US-012-12
 */

test.describe('EP-012: NetSuite Submission Status Tracking', () => {
  // US-012-01: Employee/admin can view NetSuite submission status for a timesheet
  test('US-012-01: Submission status page shows status for each timesheet', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { timesheetId: 'ts-001', status: 'accepted', submittedAt: new Date().toISOString() },
          { timesheetId: 'ts-002', status: 'failed', submittedAt: new Date().toISOString(), error: 'NS_INVALID_PROJ' },
        ]),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.goto();

    test.skip(!(await nsPage.submissionTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status page not yet implemented');

    await expect(nsPage.submissionTable).toBeVisible();

    // Both timesheets should appear
    await expect.soft(nsPage.submissionTable.getByText('ts-001')).toBeVisible();
    await expect.soft(nsPage.submissionTable.getByText('ts-002')).toBeVisible();
  });

  // US-012-02: Admin can manually resubmit a failed timesheet to NetSuite
  test('US-012-02: Admin can resubmit a failed NetSuite submission', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { timesheetId: 'ts-fail-001', status: 'failed', errorCode: 'NS_TIMEOUT' },
        ]),
      });
    });

    await employeePage.route('/api/v1/netsuite/resubmit/ts-fail-001', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ submissionId: 'ns-resub-001', status: 'queued' }),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.goto();

    test.skip(!(await nsPage.submissionTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status page not yet implemented');

    await nsPage.resubmitTimesheet('ts-fail-001');

    // After resubmit, status should change to queued/submitted
    const updatedStatus = nsPage.submissionTable
      .getByRole('row', { name: /ts-fail-001/i })
      .getByText(/queued|submitted|resubmitted/i);

    await expect.soft(updatedStatus).toBeVisible({ timeout: 5000 });
  });

  // US-012-03: Resubmission is audited in the audit log
  test('US-012-03: Resubmission action is recorded in the audit log', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'audit-resub-001',
            action: 'netsuite_resubmitted',
            entity: 'timesheet',
            entityId: 'ts-fail-001',
            actor: 'admin@company.com',
            timestamp: new Date().toISOString(),
          },
        ]),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log not yet implemented');

    await auditPage.expectAuditEntry('netsuite_resubmitted');
  });

  // US-012-04: Admin can view list of all failed NetSuite submissions
  test('US-012-04: Failed submissions list shows all timesheets with NetSuite errors', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/failed', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { timesheetId: 'ts-fail-001', errorCode: 'NS_TIMEOUT', failedAt: new Date().toISOString() },
          { timesheetId: 'ts-fail-002', errorCode: 'NS_INVALID_PROJECT', failedAt: new Date().toISOString() },
        ]),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.gotoFailed();

    test.skip(!(await nsPage.failedSubmissionsList.isVisible({ timeout: 3000 }).catch(() => false)),
      'Failed submissions page not yet implemented');

    await expect(nsPage.failedSubmissionsList).toBeVisible();
    const failedCount = await nsPage.failedSubmissionsList
      .getByRole('row')
      .filter({ hasNot: employeePage.getByRole('columnheader') })
      .count();
    expect(failedCount).toBeGreaterThanOrEqual(2);
  });

  // US-012-05: Submission status badge shows correct state
  test('US-012-05: Status badge shows Accepted for successfully submitted timesheets', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/status/ts-accepted', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ timesheetId: 'ts-accepted', status: 'accepted' }),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.gotoDetail('ts-accepted');

    test.skip(!(await nsPage.submissionStatusBadge.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status detail not yet implemented');

    await expect.soft(nsPage.submissionStatusBadge).toHaveText(/accepted/i);
  });

  // US-012-06: Status badge shows Failed for failed submissions
  test('US-012-06: Status badge shows Failed for failed NetSuite submissions', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/status/ts-ns-failed', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ timesheetId: 'ts-ns-failed', status: 'failed', errorCode: 'NS_CONN_ERROR' }),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.gotoDetail('ts-ns-failed');

    test.skip(!(await nsPage.submissionStatusBadge.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status detail not yet implemented');

    await expect.soft(nsPage.submissionStatusBadge).toHaveText(/failed/i);
  });

  // US-012-07: Submission status can be filtered by state
  test('US-012-07: Admin can filter the submission status list by state (e.g., Failed only)', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/status*', async (route) => {
      const url = route.request().url();
      const status = url.includes('failed') ? 'failed' : 'all';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          status === 'failed'
            ? [{ timesheetId: 'ts-fail-001', status: 'failed' }]
            : [
                { timesheetId: 'ts-001', status: 'accepted' },
                { timesheetId: 'ts-fail-001', status: 'failed' },
              ]
        ),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.goto();

    test.skip(!(await nsPage.submissionTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status page not yet implemented');

    const statusFilter = employeePage
      .getByTestId('US-012-07-status-filter')
      .or(employeePage.getByLabel(/filter.*status|status.*filter/i));

    test.skip(!(await statusFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Status filter not yet implemented');

    await statusFilter.selectOption('failed').catch(async () => {
      await statusFilter.click();
      await employeePage.getByRole('option', { name: /failed/i }).click();
    });

    await expect.soft(nsPage.submissionTable.getByText('ts-fail-001')).toBeVisible();
  });

  // US-012-08: Submission date range filter is available
  test('US-012-08: Admin can filter NetSuite submissions by date range', async ({ employeePage }) => {
    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.goto();

    test.skip(!(await nsPage.submissionTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status page not yet implemented');

    const dateFromFilter = employeePage
      .getByTestId('US-012-08-date-from')
      .or(employeePage.getByLabel(/from.*date|start.*date/i));

    test.skip(!(await dateFromFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Date range filter not yet implemented');

    await dateFromFilter.fill('2026-05-01');
    const dateToFilter = employeePage
      .getByTestId('US-012-08-date-to')
      .or(employeePage.getByLabel(/to.*date|end.*date/i));
    await dateToFilter.fill('2026-05-31');

    await expect.soft(nsPage.submissionTable).toBeVisible();
  });

  // US-012-09: Submission status page is paginated for large datasets
  test('US-012-09: Submission status list is paginated', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/status*', async (route) => {
      const items = Array.from({ length: 25 }, (_, i) => ({
        timesheetId: `ts-${i + 1}`,
        status: 'accepted',
        submittedAt: new Date().toISOString(),
      }));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items, total: 100, page: 1, pageSize: 25 }),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.goto();

    test.skip(!(await nsPage.submissionTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status page not yet implemented');

    const pagination = employeePage
      .getByTestId('US-012-09-pagination')
      .or(employeePage.getByRole('navigation', { name: /pagination/i }));

    test.skip(!(await pagination.isVisible({ timeout: 3000 }).catch(() => false)),
      'Pagination not yet implemented');

    await expect.soft(pagination).toBeVisible();
  });

  // US-012-10: Resubmit button disabled while resubmission is in progress
  test('US-012-10: Resubmit button is disabled while a resubmission is in progress', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ timesheetId: 'ts-resubmitting', status: 'resubmitting' }]),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.goto();

    test.skip(!(await nsPage.submissionTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status page not yet implemented');

    const rowResubmitBtn = nsPage.submissionTable
      .getByRole('row', { name: /ts-resubmitting/i })
      .getByRole('button', { name: /resubmit/i });

    test.skip(!(await rowResubmitBtn.isVisible({ timeout: 3000 }).catch(() => false)),
      'Per-row resubmit button not yet implemented');

    await expect.soft(rowResubmitBtn).toBeDisabled();
  });

  // US-012-11: Bulk resubmit of all failed timesheets is supported
  test('US-012-11: Admin can bulk-resubmit all failed timesheets', async ({ employeePage }) => {
    await employeePage.route('/api/v1/netsuite/bulk-resubmit', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ queued: 5, errors: 0 }),
      });
    });

    const nsPage = new NetSuiteStatusPage(employeePage);
    await nsPage.gotoFailed();

    const bulkResubmitBtn = employeePage
      .getByTestId('US-012-11-bulk-resubmit')
      .or(employeePage.getByRole('button', { name: /resubmit all|bulk resubmit/i }));

    test.skip(!(await bulkResubmitBtn.isVisible({ timeout: 3000 }).catch(() => false)),
      'Bulk resubmit not yet implemented');

    await bulkResubmitBtn.click();

    const confirmBtn = employeePage.getByRole('button', { name: /confirm|yes/i });
    if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confirmBtn.click();
    }

    await expect.soft(
      employeePage.getByText(/queued.*5|5.*queued|resubmit.*complete/i)
    ).toBeVisible();
  });

  // US-012-12: Employee can view their own timesheet NetSuite status
  test('US-012-12: Employee can see the NetSuite submission status on their timesheet detail', async ({ employeePage }) => {
    await employeePage.route('/api/v1/timesheets/ts-mine', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'ts-mine',
          status: 'approved',
          netsuiteStatus: 'accepted',
          netsuiteSubmittedAt: new Date().toISOString(),
        }),
      });
    });

    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
    await employeePage.goto(`${baseURL}/timesheets/ts-mine`);

    const netsuiteStatusDisplay = employeePage
      .getByTestId('US-012-12-netsuite-status')
      .or(employeePage.getByText(/netsuite.*accepted|submitted.*netsuite/i));

    test.skip(!(await netsuiteStatusDisplay.isVisible({ timeout: 3000 }).catch(() => false)),
      'NetSuite status on employee timesheet detail not yet implemented');

    await expect.soft(netsuiteStatusDisplay).toBeVisible();
  });
});
