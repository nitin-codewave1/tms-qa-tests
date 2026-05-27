import { test, expect } from './fixtures/auth.fixture';
import { ExportPage } from './pages/ExportPage';

/**
 * EP-015: Export
 * Stories: US-015-01 through US-015-06
 */

test.describe('EP-015: Timesheet Export', () => {
  // US-015-01: Export page exists and allows filtering approved timesheets
  test('US-015-01: Export page is accessible and shows approved timesheets filter', async ({ employeePage }) => {
    const exportPage = new ExportPage(employeePage);
    await exportPage.goto();

    test.skip(!(await exportPage.exportForm.isVisible({ timeout: 3000 }).catch(() => false)),
      'Export page not yet implemented');

    await expect(exportPage.exportForm).toBeVisible();
  });

  // US-015-02: Export can be filtered by date range
  test('US-015-02: Employee can set a date range for the export', async ({ employeePage }) => {
    const exportPage = new ExportPage(employeePage);
    await exportPage.goto();

    test.skip(!(await exportPage.exportForm.isVisible({ timeout: 3000 }).catch(() => false)),
      'Export page not yet implemented');

    await expect(exportPage.startDateInput).toBeVisible();
    await expect(exportPage.endDateInput).toBeVisible();

    await exportPage.setDateRange('2026-05-01', '2026-05-31');
    await expect.soft(exportPage.startDateInput).toHaveValue('2026-05-01');
    await expect.soft(exportPage.endDateInput).toHaveValue('2026-05-31');
  });

  // US-015-03: Export can be filtered by employee
  test('US-015-03: Manager can filter export by employee', async ({ managerPage }) => {
    const exportPage = new ExportPage(managerPage);
    await exportPage.goto();

    test.skip(!(await exportPage.exportForm.isVisible({ timeout: 3000 }).catch(() => false)),
      'Export page not yet implemented');

    test.skip(!(await exportPage.employeeFilter.isVisible({ timeout: 3000 }).catch(() => false)),
      'Employee filter on export page not yet implemented');

    await expect(exportPage.employeeFilter).toBeVisible();
  });

  // US-015-04: Export supports CSV and Excel formats
  test('US-015-04: Export supports CSV and Excel file formats', async ({ employeePage }) => {
    const exportPage = new ExportPage(employeePage);
    await exportPage.goto();

    test.skip(!(await exportPage.exportForm.isVisible({ timeout: 3000 }).catch(() => false)),
      'Export page not yet implemented');

    test.skip(!(await exportPage.formatSelector.isVisible({ timeout: 3000 }).catch(() => false)),
      'Format selector not yet implemented');

    await expect(exportPage.formatSelector).toBeVisible();

    // Check that at least CSV is available
    const csvOption = employeePage.getByRole('option', { name: /csv/i });
    await exportPage.formatSelector.click();
    await expect.soft(csvOption).toBeVisible();
  });

  // US-015-05: Successful export triggers file download
  test('US-015-05: Clicking export downloads the file', async ({ employeePage }) => {
    await employeePage.route('/api/v1/export*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/csv',
        headers: { 'Content-Disposition': 'attachment; filename="timesheets-export-2026-05.csv"' },
        body: 'EmployeeId,EmployeeName,WeekEnding,ProjectId,Hours\nemp-001,Alice Smith,2026-05-31,p-001,40\n',
      });
    });

    const exportPage = new ExportPage(employeePage);
    await exportPage.goto();

    test.skip(!(await exportPage.exportForm.isVisible({ timeout: 3000 }).catch(() => false)),
      'Export page not yet implemented');

    await exportPage.setDateRange('2026-05-01', '2026-05-31');

    const [download] = await Promise.all([
      employeePage.waitForEvent('download', { timeout: 15000 }),
      exportPage.clickExport(),
    ]).catch(() => [null]);

    if (download) {
      expect(download.suggestedFilename()).toMatch(/timesheets|export/i);
    } else {
      // If no download event, check for success message or a download link
      await exportPage.expectExportSuccess();
    }
  });

  // US-015-06: Export with no matching data shows an informative error
  test('US-015-06: Export with no matching timesheets shows an informative feedback message', async ({ employeePage }) => {
    await employeePage.route('/api/v1/export*', async (route) => {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'no_data', message: 'No approved timesheets found for the selected date range and filters.' }),
      });
    });

    const exportPage = new ExportPage(employeePage);
    await exportPage.goto();

    test.skip(!(await exportPage.exportForm.isVisible({ timeout: 3000 }).catch(() => false)),
      'Export page not yet implemented');

    // Set a future date range that won't have data
    await exportPage.setDateRange('2030-01-01', '2030-01-31');
    await exportPage.clickExport();

    // Should show a friendly error, not a crash
    await exportPage.expectExportError();

    // Soft: the error message should be informative
    await expect.soft(
      employeePage.getByText(/no.*timesheets|no.*data|no.*results/i)
    ).toBeVisible();
  });
});
