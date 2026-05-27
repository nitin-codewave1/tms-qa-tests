import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Export / reporting page.
 * Covers EP-015 (Export) — US-015-01 through US-015-06
 */
export class ExportPage {
  readonly page: Page;

  // Export form / panel
  readonly exportForm: Locator;

  // Date range filters
  readonly startDateInput: Locator;
  readonly endDateInput: Locator;

  // Employee filter
  readonly employeeFilter: Locator;

  // Format selector (CSV / Excel)
  readonly formatSelector: Locator;

  // Status filter (approved, all)
  readonly statusFilter: Locator;

  // Export / download button
  readonly exportButton: Locator;

  // Success feedback
  readonly exportSuccessMessage: Locator;

  // Error feedback
  readonly exportErrorMessage: Locator;

  // Preview table
  readonly previewTable: Locator;

  constructor(page: Page) {
    this.page = page;

    this.exportForm = page
      .getByTestId('US-015-01-export-form')
      .or(page.getByRole('form', { name: /export|download/i }))
      .or(page.locator('[data-testid*="export-form"]'));

    this.startDateInput = page
      .getByTestId('US-015-02-start-date')
      .or(page.getByLabel(/start.*date|from.*date|date.*from/i))
      .or(page.getByRole('textbox', { name: /start date/i }));

    this.endDateInput = page
      .getByTestId('US-015-02-end-date')
      .or(page.getByLabel(/end.*date|to.*date|date.*to/i))
      .or(page.getByRole('textbox', { name: /end date/i }));

    this.employeeFilter = page
      .getByTestId('US-015-03-employee-filter')
      .or(page.getByLabel(/employee|filter.*employee/i));

    this.formatSelector = page
      .getByTestId('US-015-04-format-selector')
      .or(page.getByRole('combobox', { name: /format|file format/i }))
      .or(page.getByLabel(/format/i));

    this.statusFilter = page
      .getByTestId('US-015-01-status-filter')
      .or(page.getByLabel(/status|approved only/i));

    this.exportButton = page
      .getByTestId('US-015-01-export-btn')
      .or(page.getByRole('button', { name: /export|download/i }));

    this.exportSuccessMessage = page
      .getByTestId('US-015-01-export-success')
      .or(page.getByRole('alert').filter({ hasText: /export.*success|download.*ready|file.*ready/i }))
      .or(page.getByText(/export.*complete|download.*complete/i));

    this.exportErrorMessage = page
      .getByTestId('US-015-06-export-error')
      .or(page.getByRole('alert').filter({ hasText: /export.*fail|error.*export|no.*data/i }));

    this.previewTable = page
      .getByTestId('US-015-05-preview-table')
      .or(page.getByRole('table', { name: /export.*preview|preview/i }));
  }

  /** Navigate to the export page. */
  async goto(): Promise<void> {
    await this.page.goto('/export');
  }

  /** Set the date range. */
  async setDateRange(startDate: string, endDate: string): Promise<void> {
    await this.startDateInput.fill(startDate);
    await this.endDateInput.fill(endDate);
  }

  /** Select export format. */
  async selectFormat(format: 'csv' | 'excel' | 'xlsx'): Promise<void> {
    await this.formatSelector.selectOption(format).catch(async () => {
      await this.formatSelector.click();
      await this.page.getByRole('option', { name: new RegExp(format, 'i') }).click();
    });
  }

  /** Click the export/download button. */
  async clickExport(): Promise<void> {
    await this.exportButton.click();
  }

  /** Assert export succeeded. */
  async expectExportSuccess(): Promise<void> {
    await expect(this.exportSuccessMessage).toBeVisible({ timeout: 15000 });
  }

  /** Assert export error is shown. */
  async expectExportError(): Promise<void> {
    await expect(this.exportErrorMessage).toBeVisible();
  }

  /** Assert the export button is disabled (no data scenario). */
  async expectExportDisabled(): Promise<void> {
    await expect(this.exportButton).toBeDisabled();
  }
}
