import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Admin panel: sync triggers, config management, audit log view.
 * Covers EP-002, EP-004, EP-005, EP-006, EP-008, EP-014
 */
export class AdminPage {
  readonly page: Page;

  // Sync management
  readonly syncTriggerButton: Locator;
  readonly syncStatusIndicator: Locator;
  readonly lastSyncTimestamp: Locator;
  readonly syncErrorMessage: Locator;

  // Employee provisioning
  readonly provisioningStatusTable: Locator;
  readonly employeeStatusRows: Locator;

  // Config panel
  readonly validationRulesSection: Locator;
  readonly approvalChainConfig: Locator;
  readonly dailyMaxHoursInput: Locator;
  readonly weeklyMaxHoursInput: Locator;

  // Audit log
  readonly auditLogTable: Locator;
  readonly auditLogFilters: Locator;
  readonly auditLogExportButton: Locator;

  // NetSuite sync status
  readonly netSuiteSyncStatus: Locator;
  readonly netSuiteLastSync: Locator;
  readonly netSuiteErrorList: Locator;

  // Oracle HCM sync status
  readonly oracleHcmSyncStatus: Locator;
  readonly oracleHcmLastSync: Locator;

  // Failed submissions list
  readonly failedSubmissionsList: Locator;

  constructor(page: Page) {
    this.page = page;

    // Sync triggers
    this.syncTriggerButton = page
      .getByTestId('admin-sync-trigger-btn')
      .or(page.getByRole('button', { name: /trigger.*sync|run sync|sync now/i }));

    this.syncStatusIndicator = page
      .getByTestId('admin-sync-status')
      .or(page.locator('[data-testid*="sync-status"]'));

    this.lastSyncTimestamp = page
      .getByTestId('admin-last-sync-time')
      .or(page.locator('[data-testid*="last-sync"]'));

    this.syncErrorMessage = page
      .getByTestId('admin-sync-error')
      .or(page.getByRole('alert').filter({ hasText: /sync.*fail|error.*sync/i }));

    // Provisioning
    this.provisioningStatusTable = page
      .getByTestId('admin-provisioning-table')
      .or(page.getByRole('table', { name: /provisioning|employee status/i }));

    this.employeeStatusRows = page
      .getByTestId(/admin-employee-row-/)
      .or(this.provisioningStatusTable.getByRole('row').filter({ hasNot: page.getByRole('columnheader') }));

    // Config
    this.validationRulesSection = page
      .getByTestId('admin-validation-rules')
      .or(page.getByRole('region', { name: /validation rules|time rules/i }));

    this.approvalChainConfig = page
      .getByTestId('admin-approval-chain')
      .or(page.getByRole('region', { name: /approval chain|approval workflow/i }));

    this.dailyMaxHoursInput = page
      .getByTestId('admin-daily-max-hours')
      .or(page.getByLabel(/daily.*max.*hours|max.*hours.*day/i));

    this.weeklyMaxHoursInput = page
      .getByTestId('admin-weekly-max-hours')
      .or(page.getByLabel(/weekly.*max.*hours|max.*hours.*week/i));

    // Audit log
    this.auditLogTable = page
      .getByTestId('admin-audit-log-table')
      .or(page.getByRole('table', { name: /audit log|activity log/i }));

    this.auditLogFilters = page
      .getByTestId('admin-audit-filters')
      .or(page.getByRole('form', { name: /filter.*audit|search.*audit/i }));

    this.auditLogExportButton = page
      .getByTestId('admin-audit-export')
      .or(page.getByRole('button', { name: /export.*audit|download.*log/i }));

    // NetSuite
    this.netSuiteSyncStatus = page
      .getByTestId('admin-netsuite-sync-status')
      .or(page.locator('[data-testid*="netsuite-sync"]'));

    this.netSuiteLastSync = page
      .getByTestId('admin-netsuite-last-sync')
      .or(page.locator('[data-testid*="netsuite-last-sync"]'));

    this.netSuiteErrorList = page
      .getByTestId('admin-netsuite-errors')
      .or(page.getByRole('list', { name: /netsuite.*error|sync.*error/i }));

    // Oracle HCM
    this.oracleHcmSyncStatus = page
      .getByTestId('admin-oracle-hcm-status')
      .or(page.locator('[data-testid*="oracle-hcm-status"]'));

    this.oracleHcmLastSync = page
      .getByTestId('admin-oracle-hcm-last-sync')
      .or(page.locator('[data-testid*="oracle-hcm-last-sync"]'));

    // Failed submissions
    this.failedSubmissionsList = page
      .getByTestId('admin-failed-submissions')
      .or(page.getByRole('table', { name: /failed.*submission|submission.*error/i }));
  }

  /** Navigate to admin dashboard. */
  async goto(): Promise<void> {
    await this.page.goto('/admin');
  }

  /** Navigate to sync management section. */
  async gotoSync(): Promise<void> {
    await this.page.goto('/admin/sync');
  }

  /** Navigate to provisioning status. */
  async gotoProvisioning(): Promise<void> {
    await this.page.goto('/admin/provisioning');
  }

  /** Navigate to audit log. */
  async gotoAuditLog(): Promise<void> {
    await this.page.goto('/admin/audit-log');
  }

  /** Navigate to validation config. */
  async gotoValidationConfig(): Promise<void> {
    await this.page.goto('/admin/config/validation');
  }

  /** Navigate to NetSuite submission status. */
  async gotoNetSuiteStatus(): Promise<void> {
    await this.page.goto('/admin/netsuite/status');
  }

  /** Navigate to failed NetSuite submissions. */
  async gotoFailedSubmissions(): Promise<void> {
    await this.page.goto('/admin/netsuite/failed');
  }

  /** Trigger a manual data sync. */
  async triggerSync(): Promise<void> {
    await this.syncTriggerButton.click();
  }

  /** Assert sync status shows success/completion. */
  async expectSyncSuccess(): Promise<void> {
    await expect(
      this.syncStatusIndicator.or(
        this.page.getByText(/sync.*complete|sync.*success|last synced/i)
      )
    ).toBeVisible();
  }

  /** Get count of audit log rows. */
  async getAuditLogRowCount(): Promise<number> {
    const rows = this.auditLogTable.getByRole('row').filter({ hasNot: this.page.getByRole('columnheader') });
    return rows.count();
  }

  /** Filter audit log by entity type. */
  async filterAuditLog(entityType: string): Promise<void> {
    const filterInput = this.auditLogFilters
      .getByRole('combobox', { name: /entity|type/i })
      .or(this.auditLogFilters.getByLabel(/entity|type/i));
    await filterInput.selectOption(entityType);
  }
}
