import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Audit log viewer.
 * Covers EP-014 (Audit Log) — US-014-01 through US-014-17
 */
export class AuditLogPage {
  readonly page: Page;

  // Audit log table
  readonly auditTable: Locator;

  // Filters
  readonly entityTypeFilter: Locator;
  readonly actionTypeFilter: Locator;
  readonly userFilter: Locator;
  readonly dateFromFilter: Locator;
  readonly dateToFilter: Locator;
  readonly timesheetIdFilter: Locator;

  // Table columns
  readonly timestampColumn: Locator;
  readonly actorColumn: Locator;
  readonly actionColumn: Locator;
  readonly entityColumn: Locator;
  readonly detailColumn: Locator;

  // Pagination
  readonly paginationControls: Locator;
  readonly nextPageButton: Locator;

  // Export
  readonly exportAuditButton: Locator;

  // Empty state
  readonly emptyAuditMessage: Locator;

  // Detail view
  readonly auditDetailPanel: Locator;

  constructor(page: Page) {
    this.page = page;

    this.auditTable = page
      .getByTestId('US-014-01-audit-table')
      .or(page.getByRole('table', { name: /audit log|activity log|event log/i }));

    this.entityTypeFilter = page
      .getByTestId('US-014-14-entity-filter')
      .or(page.getByLabel(/entity.*type|filter.*entity/i))
      .or(page.getByRole('combobox', { name: /entity/i }));

    this.actionTypeFilter = page
      .getByTestId('US-014-15-action-filter')
      .or(page.getByLabel(/action.*type|filter.*action/i))
      .or(page.getByRole('combobox', { name: /action/i }));

    this.userFilter = page
      .getByTestId('US-014-16-user-filter')
      .or(page.getByLabel(/user|actor|performed by/i));

    this.dateFromFilter = page
      .getByTestId('US-014-17-date-from')
      .or(page.getByLabel(/from.*date|start.*date/i));

    this.dateToFilter = page
      .getByTestId('US-014-17-date-to')
      .or(page.getByLabel(/to.*date|end.*date/i));

    this.timesheetIdFilter = page
      .getByTestId('US-014-14-timesheet-filter')
      .or(page.getByLabel(/timesheet.*id|filter.*timesheet/i));

    this.timestampColumn = page
      .getByTestId('US-014-01-col-timestamp')
      .or(page.getByRole('columnheader', { name: /timestamp|time|date/i }));

    this.actorColumn = page
      .getByTestId('US-014-01-col-actor')
      .or(page.getByRole('columnheader', { name: /actor|user|performed by/i }));

    this.actionColumn = page
      .getByTestId('US-014-01-col-action')
      .or(page.getByRole('columnheader', { name: /action|event/i }));

    this.entityColumn = page
      .getByTestId('US-014-01-col-entity')
      .or(page.getByRole('columnheader', { name: /entity|resource/i }));

    this.detailColumn = page
      .getByTestId('US-014-01-col-detail')
      .or(page.getByRole('columnheader', { name: /detail|description|change/i }));

    this.paginationControls = page
      .getByTestId('US-014-01-pagination')
      .or(page.getByRole('navigation', { name: /pagination/i }));

    this.nextPageButton = page
      .getByTestId('US-014-01-next-page')
      .or(page.getByRole('button', { name: /next.*page|next/i }))
      .or(page.getByRole('link', { name: /next/i }));

    this.exportAuditButton = page
      .getByTestId('US-014-17-export-btn')
      .or(page.getByRole('button', { name: /export.*audit|download.*log/i }));

    this.emptyAuditMessage = page
      .getByTestId('US-014-01-empty-log')
      .or(page.getByText(/no.*audit.*entries|no.*events.*found|empty.*log/i));

    this.auditDetailPanel = page
      .getByTestId('US-014-01-audit-detail')
      .or(page.getByRole('dialog', { name: /audit.*detail|event.*detail/i }));
  }

  /** Navigate to the audit log. */
  async goto(): Promise<void> {
    await this.page.goto('/admin/audit-log');
  }

  /** Get the count of audit log rows on the current page. */
  async getAuditRowCount(): Promise<number> {
    const rows = this.auditTable
      .getByRole('row')
      .filter({ hasNot: this.page.getByRole('columnheader') });
    return rows.count();
  }

  /** Get the first row's action text. */
  async getFirstRowAction(): Promise<string> {
    const firstRow = this.auditTable
      .getByRole('row')
      .filter({ hasNot: this.page.getByRole('columnheader') })
      .first();
    const actionCell = firstRow
      .getByTestId(/audit-action/)
      .or(firstRow.getByRole('cell').nth(2));
    return (await actionCell.textContent()) ?? '';
  }

  /** Filter by entity type. */
  async filterByEntity(entityType: string): Promise<void> {
    await this.entityTypeFilter.selectOption(entityType).catch(async () => {
      await this.entityTypeFilter.fill(entityType);
    });
  }

  /** Filter by timesheet ID. */
  async filterByTimesheetId(timesheetId: string): Promise<void> {
    await this.timesheetIdFilter.fill(timesheetId);
    await this.page.keyboard.press('Enter');
  }

  /** Assert an audit entry exists with the given action text. */
  async expectAuditEntry(actionText: string): Promise<void> {
    await expect(
      this.auditTable.getByText(new RegExp(actionText, 'i'))
    ).toBeVisible();
  }

  /** Assert the table is not editable (read-only). */
  async expectReadOnly(): Promise<void> {
    const editButtons = this.auditTable.getByRole('button', { name: /edit|modify|delete/i });
    expect(await editButtons.count()).toBe(0);
  }
}
