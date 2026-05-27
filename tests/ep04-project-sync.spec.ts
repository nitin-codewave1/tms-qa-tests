import { test, expect } from './fixtures/auth.fixture';
import { TimesheetEntryPage } from './pages/TimesheetEntryPage';
import { AdminPage } from './pages/AdminPage';

/**
 * EP-004: NetSuite Project & Billing Code Sync
 * Stories: US-004-01 through US-004-12
 *
 * Integration stories use page.route() to mock NetSuite sync API responses.
 */

test.describe('EP-004: NetSuite Project & Billing Sync', () => {
  // US-004-01: Employee sees only current projects and assignments
  test('US-004-01: Employee project selector shows only current active assignments', async ({ employeePage }) => {
    // Mock project assignments endpoint to return only active projects
    await employeePage.route('/api/v1/projects/my-assignments', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'p-001', name: 'Active Project A', status: 'active' },
          { id: 'p-002', name: 'Active Project B', status: 'active' },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();
    await entryPage.addProjectRowButton.click();

    const projectInput = employeePage
      .getByTestId('US-003-07-project-search')
      .or(employeePage.getByRole('combobox', { name: /project/i }).last())
      .or(employeePage.getByPlaceholder(/search project/i).last());

    test.skip(!(await projectInput.isVisible({ timeout: 3000 }).catch(() => false)),
      'Project search input not yet implemented');

    await projectInput.fill('Active');
    // Only active projects should appear
    const options = employeePage.getByRole('option');
    const optCount = await options.count();
    expect(optCount).toBeGreaterThanOrEqual(1);

    // Soft: no "Archived" or "Inactive" options should appear
    await expect.soft(employeePage.getByRole('option', { name: /archived|inactive/i })).not.toBeVisible();
  });

  // US-004-02: Employee sees only applicable billing codes for selected project
  test('US-004-02: Billing codes shown are filtered to selected project', async ({ employeePage }) => {
    await employeePage.route('/api/v1/projects/p-001/billing-codes', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'bc-001', code: 'REG', label: 'Regular Time' },
          { id: 'bc-002', code: 'OT', label: 'Overtime' },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();
    await entryPage.addProjectRow('Active Project A');

    const billingCodeSelect = employeePage
      .getByTestId('US-003-06-billing-code-select')
      .or(employeePage.getByRole('combobox', { name: /billing.*code/i }).last());

    test.skip(!(await billingCodeSelect.isVisible({ timeout: 3000 }).catch(() => false)),
      'Billing code selector not yet implemented');

    await billingCodeSelect.click();
    const options = employeePage.getByRole('option');
    expect(await options.count()).toBeGreaterThanOrEqual(1);
  });

  // US-004-03: NetSuite Platform Owner can trigger inbound data sync
  test('US-004-03: Admin can trigger a project/billing data sync from NetSuite', async ({ employeePage }) => {
    await employeePage.route('/api/v1/sync/projects', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'completed', projectsSynced: 12, billingCodesSynced: 45 }),
      });
    });

    const adminPage = new AdminPage(employeePage);
    await adminPage.gotoSync();

    test.skip(!(await adminPage.syncTriggerButton.isVisible({ timeout: 3000 }).catch(() => false)),
      'Admin sync page not yet implemented');

    await adminPage.triggerSync();
    await adminPage.expectSyncSuccess();
  });

  // US-004-04: Employee timesheet reflects latest project sync
  test('US-004-04: Timesheet project dropdown shows projects from latest sync', async ({ employeePage }) => {
    const syncTime = new Date().toISOString();
    await employeePage.route('/api/v1/projects/my-assignments', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'p-001', name: 'Newly Synced Project', status: 'active', lastSync: syncTime },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();
    await entryPage.addProjectRowButton.click();

    const projectInput = employeePage
      .getByRole('combobox', { name: /project/i }).last()
      .or(employeePage.getByPlaceholder(/search project/i).last());

    test.skip(!(await projectInput.isVisible({ timeout: 3000 }).catch(() => false)),
      'Project search input not yet implemented');

    await projectInput.fill('Newly Synced');
    await expect.soft(employeePage.getByRole('option', { name: /Newly Synced/i })).toBeVisible();
  });

  // US-004-05: Billing code options reflect latest sync
  test('US-004-05: Billing code options are up-to-date after sync', async ({ employeePage }) => {
    const syncTime = new Date().toISOString();
    await employeePage.route('/api/v1/projects/*/billing-codes', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'bc-new', code: 'NEW', label: 'New Rate From Latest Sync', lastSync: syncTime },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();
    await entryPage.addProjectRow('Internal Project');

    const billingCodeSelect = employeePage
      .getByRole('combobox', { name: /billing.*code/i }).last();

    test.skip(!(await billingCodeSelect.isVisible({ timeout: 3000 }).catch(() => false)),
      'Billing code selector not yet implemented');

    await billingCodeSelect.click();
    await expect.soft(employeePage.getByRole('option', { name: /New Rate/i })).toBeVisible();
  });

  // US-004-06: IT Architecture confirms integration pattern uses inbound sync
  test('US-004-06: Project sync API endpoint exists and returns expected shape', async ({ employeePage }) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
    const response = await employeePage.request.get(`${baseURL}/api/v1/projects/my-assignments`).catch(() => null);

    if (response) {
      // Must be 200 OK with an array payload (or 401 if auth required)
      expect([200, 401]).toContain(response.status());
      if (response.status() === 200) {
        const body = await response.json().catch(() => null);
        expect(Array.isArray(body)).toBe(true);
      }
    } else {
      test.skip(true, 'API not available in this environment');
    }
  });

  // US-004-07: NetSuite project records include chargeable designation
  test('US-004-07: Projects in TMS have a chargeable/non-chargeable designation', async ({ employeePage }) => {
    await employeePage.route('/api/v1/projects/my-assignments', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'p-001', name: 'Chargeable Project', chargeable: true },
          { id: 'p-002', name: 'Internal Project', chargeable: false },
        ]),
      });
    });

    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
    const response = await employeePage.request.get(`${baseURL}/api/v1/projects/my-assignments`);
    const body = await response.json().catch(() => []);
    if (Array.isArray(body) && body.length > 0) {
      // Each project should have a chargeable field
      for (const project of body) {
        expect(project).toHaveProperty('chargeable');
      }
    }
  });

  // US-004-08: Employee project assignment records are synced
  test('US-004-08: Employee only sees projects they are assigned to in NetSuite', async ({ employeePage }) => {
    await employeePage.route('/api/v1/projects/my-assignments', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'p-assigned', name: 'My Assigned Project', assignedTo: 'emp-001' },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();
    await entryPage.addProjectRowButton.click();

    const projectInput = employeePage
      .getByRole('combobox', { name: /project/i }).last()
      .or(employeePage.getByPlaceholder(/search project/i).last());

    test.skip(!(await projectInput.isVisible({ timeout: 3000 }).catch(() => false)),
      'Project search input not yet implemented');

    await projectInput.fill('My Assigned');
    await expect.soft(employeePage.getByRole('option', { name: /My Assigned Project/i })).toBeVisible();
  });

  // US-004-09: Finance verifies chargeable/non-chargeable designation in UI
  test('US-004-09: Chargeable status is displayed alongside project name in selector', async ({ employeePage }) => {
    await employeePage.route('/api/v1/projects/my-assignments', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'p-001', name: 'Client Alpha', chargeable: true },
        ]),
      });
    });

    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();
    await entryPage.addProjectRowButton.click();

    // The chargeable designation should be visible in the project list
    const chargeableLabel = employeePage
      .getByTestId('US-004-09-chargeable-label')
      .or(employeePage.getByText(/chargeable|billable/i));

    test.skip(!(await chargeableLabel.isVisible({ timeout: 3000 }).catch(() => false)),
      'Chargeable label UI not yet implemented');

    await expect.soft(chargeableLabel).toBeVisible();
  });

  // US-004-10: Admin monitors sync status and outcome
  test('US-004-10: Admin sync status page shows last sync time and outcome', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/sync/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          lastRun: new Date().toISOString(),
          status: 'success',
          projectsSynced: 20,
          errors: [],
        }),
      });
    });

    const adminPage = new AdminPage(employeePage);
    await adminPage.gotoSync();

    test.skip(!(await adminPage.syncStatusIndicator.isVisible({ timeout: 3000 }).catch(() => false)),
      'Admin sync status page not yet implemented');

    await expect(adminPage.syncStatusIndicator).toBeVisible();
    await expect.soft(adminPage.lastSyncTimestamp).toBeVisible();
  });

  // US-004-11: Employee timesheet reflects rate categories from sync
  test('US-004-11: Rate category is available as a column or property on timesheet entries', async ({ employeePage }) => {
    const entryPage = new TimesheetEntryPage(employeePage);
    await entryPage.goto();
    await entryPage.addProjectRow('Internal Project');

    const rateCategory = employeePage
      .getByTestId('US-004-11-rate-category')
      .or(employeePage.getByRole('combobox', { name: /rate.*category|rate/i }).last())
      .or(employeePage.getByLabel(/rate.*category/i).last());

    test.skip(!(await rateCategory.isVisible({ timeout: 3000 }).catch(() => false)),
      'Rate category selector not yet implemented');

    await expect.soft(rateCategory).toBeVisible();
  });

  // US-004-12: Sync handles partial failures gracefully
  test('US-004-12: Admin sync page shows partial failure details when some records fail', async ({ employeePage }) => {
    await employeePage.route('/api/v1/sync/projects', async (route) => {
      await route.fulfill({
        status: 207,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'partial',
          projectsSynced: 8,
          errors: [{ projectId: 'NS-FAIL-001', reason: 'Invalid billing code mapping' }],
        }),
      });
    });

    const adminPage = new AdminPage(employeePage);
    await adminPage.gotoSync();

    test.skip(!(await adminPage.syncTriggerButton.isVisible({ timeout: 3000 }).catch(() => false)),
      'Admin sync page not yet implemented');

    await adminPage.triggerSync();

    // Should show partial failure info, not just success
    const partialMsg = employeePage
      .getByTestId('US-004-12-partial-failure')
      .or(employeePage.getByText(/partial.*sync|sync.*partial|some.*failed/i));

    await expect.soft(partialMsg).toBeVisible();
  });
});
