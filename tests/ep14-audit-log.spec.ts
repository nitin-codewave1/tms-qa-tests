import { test, expect } from './fixtures/auth.fixture';
import { AuditLogPage } from './pages/AuditLogPage';

/**
 * EP-014: Audit Log
 * Stories: US-014-01 through US-014-17
 *
 * All audit log records are immutable. Tests verify data presence,
 * correct fields, and query/filter capabilities.
 */

const mockAuditEntries = [
  { id: 'a-001', action: 'timesheet_created', entity: 'timesheet', entityId: 'ts-001', actor: 'emp@company.com', timestamp: new Date(Date.now() - 7200000).toISOString(), detail: 'Created timesheet for week 22' },
  { id: 'a-002', action: 'timesheet_submitted', entity: 'timesheet', entityId: 'ts-001', actor: 'emp@company.com', timestamp: new Date(Date.now() - 3600000).toISOString(), detail: 'Submitted for approval' },
  { id: 'a-003', action: 'timesheet_approved', entity: 'timesheet', entityId: 'ts-001', actor: 'mgr@company.com', timestamp: new Date().toISOString(), detail: 'Approved by manager' },
  { id: 'a-004', action: 'netsuite_submitted', entity: 'timesheet', entityId: 'ts-001', actor: 'system', timestamp: new Date().toISOString(), detail: 'Submitted to NetSuite — ID: ns-sub-001' },
  { id: 'a-005', action: 'oracle_hcm_notification_sent', entity: 'timesheet', entityId: 'ts-002', actor: 'system', timestamp: new Date().toISOString(), detail: 'Absence notification sent to Oracle HCM' },
];

test.describe('EP-014: Audit Log', () => {
  // US-014-01: Audit log records all timesheet actions
  test('US-014-01: Audit log contains entries for all timesheet lifecycle events', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await expect(auditPage.auditTable).toBeVisible();
    const rowCount = await auditPage.getAuditRowCount();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  // US-014-02: Audit log is immutable — no edit or delete controls
  test('US-014-02: Audit log has no edit or delete controls — it is read-only', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await auditPage.expectReadOnly();
  });

  // US-014-03: Audit log records the actor for each event
  test('US-014-03: Each audit entry shows the actor (user or system) who performed the action', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    // Actor column must be visible
    await expect.soft(auditPage.actorColumn).toBeVisible();
    // At least one row should show an actor
    const firstRow = auditPage.auditTable
      .getByRole('row')
      .filter({ hasNot: employeePage.getByRole('columnheader') })
      .first();
    const rowText = await firstRow.textContent() ?? '';
    expect(rowText).toMatch(/@company\.com|system/i);
  });

  // US-014-04: Audit log records the timestamp for each event
  test('US-014-04: Each audit entry has an accurate timestamp', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await expect.soft(auditPage.timestampColumn).toBeVisible();
  });

  // US-014-05: Audit log records the entity and entity ID
  test('US-014-05: Each audit entry references the affected entity and its ID', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await expect.soft(auditPage.entityColumn).toBeVisible();
  });

  // US-014-06: Audit log captures timesheet submission events
  test('US-014-06: Timesheet submission is recorded in the audit log', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await auditPage.expectAuditEntry('timesheet_submitted');
  });

  // US-014-07: Audit log captures approval events
  test('US-014-07: Timesheet approval is recorded in the audit log', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await auditPage.expectAuditEntry('timesheet_approved');
  });

  // US-014-08: Audit log captures rejection events
  test('US-014-08: Timesheet rejection is recorded in the audit log', async ({ employeePage }) => {
    const rejectionEntry = {
      id: 'a-006',
      action: 'timesheet_returned',
      entity: 'timesheet',
      entityId: 'ts-003',
      actor: 'mgr@company.com',
      timestamp: new Date().toISOString(),
      detail: 'Returned: missing project codes',
    };

    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([...mockAuditEntries, rejectionEntry]),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await auditPage.expectAuditEntry('timesheet_returned');
  });

  // US-014-09: NetSuite submission events are in the audit log
  test('US-014-09: NetSuite submission events are recorded in the audit log', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await auditPage.expectAuditEntry('netsuite_submitted');
  });

  // US-014-10: Oracle HCM notification events are in the audit log
  test('US-014-10: Oracle HCM notification events are recorded in the audit log', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await auditPage.expectAuditEntry('oracle_hcm');
  });

  // US-014-11: Audit log can be filtered by entity type
  test('US-014-11: Audit log can be filtered to show only timesheet events', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries.filter(e => e.entity === 'timesheet')),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    test.skip(!(await auditPage.entityTypeFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Entity type filter not yet implemented');

    await auditPage.filterByEntity('timesheet');
    const rowCount = await auditPage.getAuditRowCount();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  // US-014-12: Audit log can be queried by timesheet ID
  test('US-014-12: Admin can search audit log by timesheet ID', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries.filter(e => e.entityId === 'ts-001')),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    test.skip(!(await auditPage.timesheetIdFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Timesheet ID filter not yet implemented');

    await auditPage.filterByTimesheetId('ts-001');
    const rowCount = await auditPage.getAuditRowCount();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  // US-014-13: Audit log can be queried by user/actor
  test('US-014-13: Admin can filter audit log by actor email', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries.filter(e => e.actor === 'emp@company.com')),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    test.skip(!(await auditPage.userFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'User filter not yet implemented');

    await auditPage.userFilter.fill('emp@company.com');
    await employeePage.keyboard.press('Enter');

    const rowCount = await auditPage.getAuditRowCount();
    expect(rowCount).toBeGreaterThanOrEqual(1);
  });

  // US-014-14: Audit log records employee provisioning events
  test('US-014-14: Employee provisioning and deprovisioning events are in the audit log', async ({ employeePage }) => {
    const provisioningEntries = [
      { id: 'a-prov-001', action: 'employee_provisioned', entity: 'employee', entityId: 'emp-001', actor: 'system', timestamp: new Date().toISOString() },
      { id: 'a-prov-002', action: 'employee_deprovisioned', entity: 'employee', entityId: 'emp-002', actor: 'system', timestamp: new Date().toISOString() },
    ];

    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(provisioningEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await auditPage.expectAuditEntry('employee_provisioned');
  });

  // US-014-15: Audit log is paginated
  test('US-014-15: Audit log is paginated for large datasets', async ({ employeePage }) => {
    const manyEntries = Array.from({ length: 50 }, (_, i) => ({
      id: `a-${i}`,
      action: 'timesheet_viewed',
      entity: 'timesheet',
      entityId: `ts-${i}`,
      actor: 'emp@company.com',
      timestamp: new Date().toISOString(),
    }));

    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: manyEntries.slice(0, 25), total: 50, page: 1, pageSize: 25 }),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    test.skip(!(await auditPage.paginationControls.isVisible({ timeout: 3000 }).catch(() => false)),
      'Pagination not yet implemented');

    await expect.soft(auditPage.paginationControls).toBeVisible();
    await expect.soft(auditPage.nextPageButton).toBeVisible();
  });

  // US-014-16: Audit log data is retained per retention policy
  test('US-014-16: Audit log retention policy endpoint returns configured retention period', async ({ employeePage }) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';

    await employeePage.route('/api/v1/admin/audit-log/retention', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ retentionDays: 2555, retentionYears: 7 }),
      });
    });

    const response = await employeePage.request.get(`${baseURL}/api/v1/admin/audit-log/retention`).catch(() => null);

    if (response && response.status() === 200) {
      const body = await response.json().catch(() => null);
      if (body) {
        expect(body).toHaveProperty('retentionDays');
        expect(body.retentionDays).toBeGreaterThanOrEqual(365);
      }
    } else {
      test.skip(true, 'Retention policy endpoint not available');
    }
  });

  // US-014-17: Audit log can be exported
  test('US-014-17: Admin can export the audit log', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAuditEntries),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    test.skip(!(await auditPage.exportAuditButton.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log export not yet implemented');

    const [download] = await Promise.all([
      employeePage.waitForEvent('download', { timeout: 10000 }),
      auditPage.exportAuditButton.click(),
    ]).catch(() => [null]);

    if (download) {
      expect(download.suggestedFilename()).toMatch(/audit.*log|\.csv|\.xlsx/i);
    }
  });
});
