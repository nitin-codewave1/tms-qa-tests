import { type Page, type Locator, expect } from '@playwright/test';

/**
 * SC-008: Period Selection
 * SC-009: Weekly Timesheet Entry View
 * SC-010: Daily Timesheet Entry View
 * SC-011: Absence Entry Modal
 * Covers EP-003 (Timesheet Entry) — US-003-01 through US-003-17
 */
export class TimesheetEntryPage {
  readonly page: Page;

  // SC-008: Period / week selector
  readonly periodSelector: Locator;

  // SC-009: Weekly grid container
  readonly weeklyGrid: Locator;

  // SC-009: Add project row button
  readonly addProjectRowButton: Locator;

  // SC-009: Save As Draft button
  readonly saveAsDraftButton: Locator;

  // SC-009: Total hours summary
  readonly totalHoursDisplay: Locator;

  // SC-009: Draft status badge (after save)
  readonly draftStatusBadge: Locator;

  // SC-011: Absence modal trigger
  readonly addAbsenceButton: Locator;

  // SC-011: Absence modal container
  readonly absenceModal: Locator;

  // SC-012: Leave visibility panel
  readonly leavePanel: Locator;

  // Validation: negative hours error
  readonly hoursValidationError: Locator;

  constructor(page: Page) {
    this.page = page;

    // SC-008 — US-003-01: Period selection
    this.periodSelector = page
      .getByTestId('US-003-01-period-selector')
      .or(page.getByRole('combobox', { name: /period|week/i }))
      .or(page.getByRole('listbox', { name: /period|week/i }));

    // SC-009 — US-003-03: Weekly grid
    this.weeklyGrid = page
      .getByTestId('US-003-03-timesheet-grid')
      .or(page.getByRole('grid', { name: /timesheet|hours/i }))
      .or(page.locator('[data-testid*="timesheet-grid"]'));

    // SC-009 — US-003-07: Add project/task row
    this.addProjectRowButton = page
      .getByTestId('US-003-07-add-project-row')
      .or(page.getByRole('button', { name: /add project|add row|add task/i }));

    // SC-009 — US-003-10: Save draft
    this.saveAsDraftButton = page
      .getByTestId('US-003-10-save-draft')
      .or(page.getByRole('button', { name: /save.*draft|save/i }));

    // SC-009: Total hours readout
    this.totalHoursDisplay = page
      .getByTestId('US-003-09-total-hours')
      .or(page.getByRole('status', { name: /total hours/i }))
      .or(page.locator('[data-testid*="total-hours"]'));

    // SC-009: Draft badge shown after save
    this.draftStatusBadge = page
      .getByTestId('US-003-10-draft-badge')
      .or(page.getByText(/draft/i).filter({ hasNot: page.getByRole('button') }))
      .or(page.locator('[data-status="draft"], [class*="draft"]'));

    // SC-011: Absence entry
    this.addAbsenceButton = page
      .getByTestId('US-004-01-add-absence')
      .or(page.getByRole('button', { name: /add absence|report absence/i }));

    this.absenceModal = page
      .getByTestId('US-004-01-absence-modal')
      .or(page.getByRole('dialog', { name: /absence/i }));

    // SC-012: Leave panel
    this.leavePanel = page
      .getByTestId('US-004-03-leave-panel')
      .or(page.getByRole('region', { name: /leave|holiday/i }));

    // Negative hours validation (US-003-11)
    this.hoursValidationError = page
      .getByTestId('US-003-11-hours-error')
      .or(page.getByRole('alert').filter({ hasText: /invalid|negative|must be/i }))
      .or(page.locator('[class*="error"]').filter({ hasText: /hours/i }));
  }

  /**
   * Navigate to a new timesheet entry (period selection screen, SC-008).
   * Call DashboardPage.clickNewTimesheet() to get here via the normal flow,
   * or use this direct URL for isolated tests.
   */
  async goto(): Promise<void> {
    await this.page.goto('/timesheets/new');
  }

  /**
   * Select a pay period by its label (e.g. "Week 22 – 27 May 2026").
   * SC-008 / US-003-01: Employee selects the period for entry.
   */
  async selectPeriod(weekLabel: string): Promise<void> {
    await this.periodSelector.click();
    await this.page
      .getByRole('option', { name: new RegExp(weekLabel, 'i') })
      .or(this.page.getByText(weekLabel))
      .click();
  }

  /**
   * Add a project row to the timesheet grid.
   * SC-009 / US-003-07: Employee adds a project/task row.
   */
  async addProjectRow(projectName: string): Promise<void> {
    await this.addProjectRowButton.click();

    // Project search/select in the new row
    const projectInput = this.page
      .getByTestId('US-003-07-project-search')
      .or(this.page.getByRole('combobox', { name: /project|task/i }).last())
      .or(this.page.getByPlaceholder(/search project|select project/i).last());

    await projectInput.fill(projectName);
    await this.page
      .getByRole('option', { name: new RegExp(projectName, 'i') })
      .or(this.page.getByText(projectName).last())
      .click();
  }

  /**
   * Enter hours for a specific day column and row index.
   * SC-009 / US-003-08: Employee enters hours in a grid cell.
   *
   * @param day   Day name (e.g. 'Monday', 'Tuesday') or 0-based column index.
   * @param row   0-based row index within the project rows.
   * @param hours Number of hours to enter.
   */
  async enterHours(day: string | number, row: number, hours: number): Promise<void> {
    let cell: Locator;

    if (typeof day === 'string') {
      // Locate column header, then find input in same column position
      const headers = this.weeklyGrid.getByRole('columnheader');
      const dayHeader = headers.filter({ hasText: new RegExp(`^${day}`, 'i') });
      const colIndex = await dayHeader.evaluate((el) => {
        const header = el as HTMLTableCellElement;
        return header.cellIndex ?? Array.from(header.parentElement?.children ?? []).indexOf(header);
      });

      // Target the hours input in [row][colIndex]
      const rows = this.weeklyGrid.getByRole('row').filter({ hasNot: this.page.getByRole('columnheader') });
      const targetRow = rows.nth(row);
      cell = targetRow.getByRole('cell').nth(colIndex).getByRole('spinbutton').or(
        targetRow.getByRole('cell').nth(colIndex).locator('input[type="number"], input[type="text"]')
      );
    } else {
      // Numeric column index shorthand
      const rows = this.weeklyGrid.getByRole('row').filter({ hasNot: this.page.getByRole('columnheader') });
      const targetRow = rows.nth(row);
      cell = targetRow.getByRole('cell').nth(day).getByRole('spinbutton').or(
        targetRow.getByRole('cell').nth(day).locator('input')
      );
    }

    await cell.clear();
    await cell.fill(String(hours));
    await cell.press('Tab'); // trigger change/blur events
  }

  /**
   * Save the timesheet as a draft.
   * SC-009 / US-003-10: Employee saves in-progress timesheet.
   */
  async saveDraft(): Promise<void> {
    await this.saveAsDraftButton.click();
  }

  /**
   * Assert the draft badge / toast is visible after saving.
   * US-003-10: Confirms the saved state is "Draft".
   */
  async expectDraftSaved(): Promise<void> {
    // Accept either a persistent badge or a transient toast
    const toast = this.page
      .getByRole('status')
      .filter({ hasText: /saved|draft/i })
      .or(this.page.getByRole('alert').filter({ hasText: /saved|draft/i }));

    await expect(this.draftStatusBadge.or(toast)).toBeVisible();
  }

  /**
   * Assert the total hours display matches expected value.
   * US-003-09: Running total updates as hours are entered.
   */
  async expectTotalHours(expected: number): Promise<void> {
    await expect(this.totalHoursDisplay).toHaveText(new RegExp(`${expected}\\s*(h|hrs|hours)?`, 'i'));
  }

  /**
   * Assert that a negative-hours validation error is visible.
   * US-003-11: App prevents entry of negative hour values.
   */
  async expectNegativeHoursError(): Promise<void> {
    await expect(this.hoursValidationError).toBeVisible();
  }

  /**
   * Assert the weekly grid contains all seven day columns (Mon–Sun).
   * US-003-03: Weekly view renders a full week grid.
   */
  async expectWeekDayColumns(): Promise<void> {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (const day of days) {
      await expect.soft(
        this.weeklyGrid.getByRole('columnheader', { name: new RegExp(day, 'i') })
      ).toBeVisible();
    }
  }
}
