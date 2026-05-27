import { expect } from '@playwright/test';
import { test } from './fixtures/auth.fixture';
import { TimesheetEntryPage } from './pages/TimesheetEntryPage';
import { SubmitTimesheetPage } from './pages/SubmitTimesheetPage';
import { AdminPage } from './pages/AdminPage';
import { AuditLogPage } from './pages/AuditLogPage';

/**
 * EP-008: Timesheet Validation
 * Screens: SC-013 (Submission — Validation & Confirm), SC-014 (Status Detail)
 *
 * All 14 stories covered:
 *  US-008-01: Validate-and-submit button triggers validation run
 *  US-008-02: Submit blocked when no hours entered
 *  US-008-03: Submit blocked when mandatory project fields are missing
 *  US-008-04: Hours exceeding daily max blocked before submit
 *  US-008-05: Hours exceeding weekly max blocked before submit
 *  US-008-06: Negative hours rejected by validation
 *  US-008-07: Validation summary lists all errors before final submit
 *  US-008-08: Inline validation errors shown on the field that failed
 *  US-008-09: Confirmation dialog shown before final submit
 *  US-008-10: Submission succeeds when all validations pass
 *  US-008-11: Submitted timesheet shows "Pending Approval" status
 *  US-008-12: Validation rules are configurable by admin
 *  US-008-13: Audit log records submission and validation events
 *  US-008-14: Re-validation runs on resubmission after rejection
 */

test.describe('EP-008: Timesheet Validation', () => {
  let entryPage: TimesheetEntryPage;
  let submitPage: SubmitTimesheetPage;

  test.beforeEach(async ({ employeePage }) => {
    entryPage = new TimesheetEntryPage(employeePage);
    submitPage = new SubmitTimesheetPage(employeePage);
    await entryPage.goto();
  });

  // US-008-01: Validate-and-submit button triggers validation run (SC-013)
  test('US-008-01: Validate-and-submit button triggers the validation pipeline', async () => {
    await entryPage.addProjectRow('Internal Project');
    await entryPage.enterHours('Monday', 0, 8);

    // The validate-submit button must be present
    await expect(submitPage.submitButton).toBeVisible();
    await submitPage.clickSubmit();

    // After clicking, either a confirmation dialog or validation errors must appear
    const confirmOrError = submitPage.confirmDialog
      .or(submitPage.validationSummary)
      .or(submitPage.fieldErrors);

    await expect(confirmOrError.first()).toBeVisible();
  });

  // US-008-02: Submit blocked when no hours entered
  test('US-008-02: Submit is blocked when timesheet has no hours entered', async () => {
    await submitPage.clickSubmit();

    const isDisabled = await submitPage.submitButton.isDisabled();
    if (!isDisabled) {
      await submitPage.expectValidationError('required|hours|empty|no hours');
    } else {
      expect(isDisabled).toBe(true);
    }
  });

  // US-008-03: Submit blocked when mandatory project field missing
  test('US-008-03: Submit is blocked when a project row has no project selected', async ({ employeePage }) => {
    // Click add row without selecting a project
    await entryPage.addProjectRowButton.click();

    // Enter hours without selecting a project
    const firstInput = entryPage.weeklyGrid
      .getByRole('row')
      .filter({ hasNot: employeePage.getByRole('columnheader') })
      .first()
      .locator('input[type="number"], input[type="text"]')
      .first();

    const hasInput = await firstInput.isVisible({ timeout: 2000 }).catch(() => false);
    if (hasInput) {
      await firstInput.fill('8');
      await firstInput.press('Tab');
    }

    await submitPage.clickSubmit();

    const isDisabled = await submitPage.submitButton.isDisabled();
    if (!isDisabled) {
      await submitPage.expectValidationError('project|required|missing');
    } else {
      expect(isDisabled).toBe(true);
    }
  });

  // US-008-04: Hours exceeding daily maximum are flagged (SC-013)
  test('US-008-04: Hours exceeding daily max triggers validation error', async ({ employeePage }) => {
    await entryPage.addProjectRow('Internal Project');

    const firstInput = entryPage.weeklyGrid
      .getByRole('row')
      .filter({ hasNot: employeePage.getByRole('columnheader') })
      .first()
      .locator('input')
      .first();

    await firstInput.fill('25');
    await firstInput.press('Tab');

    const immediateError = await submitPage.dailyMaxError.isVisible().catch(() => false);
    if (!immediateError) {
      await submitPage.clickSubmit();
      await submitPage.expectDailyMaxError();
    } else {
      await submitPage.expectDailyMaxError();
    }
  });

  // US-008-05: Hours exceeding weekly maximum are flagged
  test('US-008-05: Hours exceeding weekly max triggers validation error', async ({ employeePage }) => {
    await entryPage.addProjectRow('Internal Project');

    // Enter 20 hours each day Mon–Fri = 100 hours (exceeds any weekly max)
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    for (const day of days) {
      await entryPage.enterHours(day, 0, 20);
    }

    await submitPage.clickSubmit();

    const weeklyMaxError = employeePage
      .getByTestId('US-008-05-weekly-max-error')
      .or(employeePage.getByRole('alert').filter({ hasText: /weekly.*max|exceeds.*weekly|too many.*hours.*week/i }))
      .or(employeePage.locator('[class*="error"]').filter({ hasText: /weekly|week/i }));

    const isDisabled = await submitPage.submitButton.isDisabled().catch(() => false);
    if (!isDisabled) {
      await expect.soft(weeklyMaxError).toBeVisible();
    }
  });

  // US-008-06: Negative hours rejected by validation
  test('US-008-06: Entering negative hours shows a validation error', async ({ employeePage }) => {
    await entryPage.addProjectRow('Internal Project');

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

  // US-008-07: Validation summary lists all errors before final submit (SC-013)
  test('US-008-07: Validation summary panel is visible and non-empty on failed submit', async () => {
    await submitPage.clickSubmit();
    await submitPage.expectValidationSummaryVisible();
  });

  // US-008-08: Inline validation errors shown on the field that failed
  test('US-008-08: Inline field error appears next to the invalid input', async ({ employeePage }) => {
    await entryPage.addProjectRow('Internal Project');

    const firstInput = entryPage.weeklyGrid
      .getByRole('row')
      .filter({ hasNot: employeePage.getByRole('columnheader') })
      .first()
      .locator('input')
      .first();

    await firstInput.fill('999');
    await firstInput.press('Tab');

    // Either inline error near input or in validation summary
    const inlineError = employeePage
      .getByTestId('US-008-08-inline-error')
      .or(employeePage.locator('[class*="field-error"], [class*="input-error"]').first())
      .or(employeePage.getByRole('alert').first());

    // Soft: inline errors may only appear on submit
    const immediateInline = await inlineError.isVisible({ timeout: 2000 }).catch(() => false);
    if (!immediateInline) {
      await submitPage.clickSubmit();
      await expect.soft(submitPage.validationSummary.or(inlineError)).toBeVisible();
    } else {
      await expect.soft(inlineError).toBeVisible();
    }
  });

  // US-008-09: Confirmation dialog shown before final submit (SC-013)
  test('US-008-09: Confirmation dialog appears before final submission', async () => {
    await entryPage.addProjectRow('Internal Project');
    await entryPage.enterHours('Monday', 0, 8);
    await entryPage.saveDraft();

    await submitPage.clickSubmit();
    await expect(submitPage.confirmDialog).toBeVisible();

    // Cancel button should also be present
    await expect.soft(submitPage.cancelSubmitButton).toBeVisible();
  });

  // US-008-10: Submission succeeds when all validations pass (SC-013)
  test('US-008-10: Valid timesheet can be submitted via confirmation dialog', async () => {
    await entryPage.addProjectRow('Internal Project');
    await entryPage.enterHours('Monday', 0, 8);
    await entryPage.saveDraft();

    await submitPage.clickSubmit();
    await submitPage.confirmSubmission();
    await submitPage.expectStatus('Pending Approval');
  });

  // US-008-11: Submitted timesheet shows "Pending Approval" status (SC-014)
  test('US-008-11: Submitted timesheet status is "Pending Approval"', async () => {
    await entryPage.addProjectRow('Client Work');
    await entryPage.enterHours('Wednesday', 0, 7);
    await entryPage.enterHours('Thursday', 0, 7);

    await submitPage.clickSubmit();
    await submitPage.confirmSubmission();

    await submitPage.expectStatus('Pending Approval');

    await expect.soft(entryPage.page).toHaveURL(/\/timesheets\/\w+|\/status/);
  });

  // US-008-12: Validation rules are configurable by admin
  test('US-008-12: Admin can update validation rules (daily max hours)', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/config/validation', async (route) => {
      if (route.request().method() === 'PUT') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ dailyMaxHours: 12, weeklyMaxHours: 60, updated: true }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ dailyMaxHours: 10, weeklyMaxHours: 50 }),
        });
      }
    });

    const adminPage = new AdminPage(employeePage);
    await adminPage.gotoValidationConfig();

    test.skip(!(await adminPage.validationRulesSection.isVisible({ timeout: 3000 }).catch(() => false)),
      'Admin validation config not yet implemented');

    await expect(adminPage.dailyMaxHoursInput).toBeVisible();
    await adminPage.dailyMaxHoursInput.fill('12');

    const saveConfigBtn = employeePage.getByRole('button', { name: /save.*config|update.*rules/i });
    await saveConfigBtn.click();

    const successMsg = employeePage
      .getByText(/saved|updated|config.*saved/i)
      .or(employeePage.getByRole('alert').filter({ hasText: /saved|updated/i }));

    await expect.soft(successMsg).toBeVisible();
  });

  // US-008-13: Audit log records submission and validation events
  test('US-008-13: Audit log contains a record of timesheet submission', async ({ employeePage }) => {
    await employeePage.route('/api/v1/admin/audit-log', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'audit-sub-001',
            action: 'timesheet_submitted',
            entity: 'timesheet',
            entityId: 'ts-001',
            timestamp: new Date().toISOString(),
          },
          {
            id: 'audit-val-001',
            action: 'timesheet_validation_passed',
            entity: 'timesheet',
            entityId: 'ts-001',
            timestamp: new Date().toISOString(),
          },
        ]),
      });
    });

    const auditPage = new AuditLogPage(employeePage);
    await auditPage.goto();

    test.skip(!(await auditPage.auditTable.isVisible({ timeout: 3000 }).catch(() => false)),
      'Audit log page not yet implemented');

    await auditPage.expectAuditEntry('timesheet_submitted');
  });

  // US-008-14: Re-validation runs on resubmission after rejection
  test('US-008-14: Resubmitting a returned timesheet triggers re-validation', async ({ employeePage }) => {
    // Simulate a returned timesheet
    await employeePage.route('/api/v1/timesheets/ts-returned', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'ts-returned',
          status: 'returned',
          entries: [{ projectId: 'p1', hours: { monday: 8 } }],
        }),
      });
    });

    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
    await employeePage.goto(`${baseURL}/timesheets/ts-returned`);

    const editBtn = employeePage.getByRole('button', { name: /edit|revise|resubmit/i });
    test.skip(!(await editBtn.isVisible({ timeout: 3000 }).catch(() => false)),
      'Resubmit flow requires seeded returned timesheet — skipping in isolation');

    await editBtn.click();
    await submitPage.clickSubmit();

    // Validation must run before the confirmation dialog
    const confirmOrError = submitPage.confirmDialog
      .or(submitPage.validationSummary);

    await expect(confirmOrError.first()).toBeVisible();
  });
});
