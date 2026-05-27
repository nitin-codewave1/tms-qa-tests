import { type Page, type Locator, expect } from '@playwright/test';

/**
 * SC-015: Manager Approval Queue
 * SC-016: Manager Approval Detail
 * Covers EP-006 (Approval) — US-009-01 through US-009-12
 */
export class ManagerApprovalPage {
  readonly page: Page;

  // SC-015 — US-009-05: Approval queue list
  readonly approvalQueue: Locator;

  // SC-015: Empty state when no pending timesheets
  readonly emptyQueueMessage: Locator;

  // SC-016: Approve button on the detail view
  readonly approveButton: Locator;

  // SC-016: Reject button on the detail view
  readonly rejectButton: Locator;

  // SC-016 — US-009-08: Comment field for rejection reason
  readonly commentField: Locator;

  // SC-016: Confirm rejection button (within rejection dialog/form)
  readonly confirmRejectButton: Locator;

  // SC-015: Pending count indicator / badge
  readonly pendingCountBadge: Locator;

  constructor(page: Page) {
    this.page = page;

    // US-009-05: Approval queue list
    this.approvalQueue = page
      .getByTestId('US-009-05-approval-queue')
      .or(page.getByRole('list', { name: /approval queue|pending timesheets/i }))
      .or(page.getByRole('table', { name: /approval queue|pending/i }));

    // Empty queue state
    this.emptyQueueMessage = page
      .getByTestId('US-009-05-empty-queue')
      .or(page.getByText(/no pending timesheets|queue is empty|nothing to approve/i));

    // US-009-06: Approve action (on detail page or inline)
    this.approveButton = page
      .getByTestId('US-009-06-approve-btn')
      .or(page.getByRole('button', { name: /^approve$/i }));

    // US-009-08: Reject action
    this.rejectButton = page
      .getByTestId('US-009-08-reject-btn')
      .or(page.getByRole('button', { name: /^reject|return to employee/i }));

    // US-009-08: Manager comment / rejection reason field
    this.commentField = page
      .getByTestId('US-009-08-comment-field')
      .or(page.getByRole('textbox', { name: /comment|reason|rejection/i }))
      .or(page.getByLabel(/comment|reason|rejection/i));

    // Confirm reject (in dialog or inline submit)
    this.confirmRejectButton = page
      .getByTestId('US-009-08-confirm-reject')
      .or(page.getByRole('button', { name: /confirm reject|send rejection|submit/i }));

    // Pending count badge in nav or queue header
    this.pendingCountBadge = page
      .getByTestId('US-009-05-pending-count')
      .or(page.locator('[data-testid*="pending-count"]'))
      .or(page.locator('[class*="badge"][class*="count"]'));
  }

  /** Navigate to the manager approval queue (SC-015). */
  async goto(): Promise<void> {
    await this.page.goto('/manager/approvals');
  }

  /**
   * Return the number of pending timesheets shown in the queue.
   * US-009-05: Manager sees all pending submissions.
   */
  async getPendingCount(): Promise<number> {
    const rows = this.approvalQueue
      .getByRole('row')
      .filter({ hasNot: this.page.getByRole('columnheader') });
    const listItems = this.approvalQueue.getByRole('listitem');

    const rowCount = await rows.count();
    if (rowCount > 0) return rowCount;
    return listItems.count();
  }

  /**
   * Open a specific timesheet in the approval detail view.
   * SC-015→SC-016 navigation.
   */
  async openTimesheetDetail(timesheetId: string): Promise<void> {
    const row = this.approvalQueue
      .getByTestId(`US-009-05-queue-row-${timesheetId}`)
      .or(this.approvalQueue.getByRole('row', { name: new RegExp(timesheetId, 'i') }))
      .or(this.approvalQueue.getByRole('listitem').filter({ hasText: timesheetId }));

    // Click row or the view/details link within it
    const viewLink = row.getByRole('link', { name: /view|review|details/i });
    const hasLink = await viewLink.count() > 0;
    if (hasLink) {
      await viewLink.click();
    } else {
      await row.click();
    }
  }

  /**
   * Approve a timesheet — opens the detail view first if needed, then clicks Approve.
   * US-009-06: Manager approves a pending timesheet.
   */
  async approveTimesheet(timesheetId: string): Promise<void> {
    // Try inline approve button on queue row first
    const inlineApprove = this.approvalQueue
      .getByTestId(`US-009-06-approve-${timesheetId}`)
      .or(
        this.approvalQueue
          .getByRole('row', { name: new RegExp(timesheetId, 'i') })
          .getByRole('button', { name: /approve/i })
      );

    const hasInline = await inlineApprove.count() > 0;
    if (hasInline) {
      await inlineApprove.click();
    } else {
      await this.openTimesheetDetail(timesheetId);
      await this.approveButton.click();
    }

    // Handle confirmation dialog if present
    const confirmBtn = this.page.getByRole('button', { name: /confirm|yes/i });
    if (await confirmBtn.count() > 0) {
      await confirmBtn.click();
    }
  }

  /**
   * Reject a timesheet with a mandatory comment.
   * US-009-08: Manager returns timesheet to employee with reason.
   */
  async rejectTimesheet(timesheetId: string, comment: string): Promise<void> {
    const inlineReject = this.approvalQueue
      .getByTestId(`US-009-08-reject-${timesheetId}`)
      .or(
        this.approvalQueue
          .getByRole('row', { name: new RegExp(timesheetId, 'i') })
          .getByRole('button', { name: /reject|return/i })
      );

    const hasInline = await inlineReject.count() > 0;
    if (hasInline) {
      await inlineReject.click();
    } else {
      await this.openTimesheetDetail(timesheetId);
      await this.rejectButton.click();
    }

    // Fill rejection reason
    await expect(this.commentField).toBeVisible();
    await this.commentField.fill(comment);
    await this.confirmRejectButton.click();
  }

  /**
   * Assert the approval queue is empty.
   * US-009-11: After processing all items, queue shows empty state.
   */
  async expectQueueEmpty(): Promise<void> {
    const count = await this.getPendingCount();
    if (count === 0) {
      // Table/list has no data rows — also check for empty state message
      await expect.soft(this.emptyQueueMessage).toBeVisible();
    } else {
      throw new Error(`Expected empty queue but found ${count} item(s)`);
    }
  }

  /**
   * Navigate to the employee-facing status view and assert the given status.
   * US-009-07 / US-009-09: Status propagates to employee detail view (SC-014).
   */
  async expectTimesheetStatus(timesheetId: string, status: string): Promise<void> {
    // Navigate to the employee-facing status detail page
    await this.page.goto(`/timesheets/${timesheetId}`);

    const statusLocator = this.page
      .getByTestId('US-005-08-status-badge')
      .or(this.page.locator('[data-testid*="status-badge"]').first())
      .or(this.page.getByRole('status'));

    await expect(statusLocator).toHaveText(new RegExp(status, 'i'));
  }
}
