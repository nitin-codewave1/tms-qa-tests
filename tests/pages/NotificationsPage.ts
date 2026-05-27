import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Notification center / panel.
 * Covers EP-010 (Notifications) — US-010-01 through US-010-11
 */
export class NotificationsPage {
  readonly page: Page;

  // Notification bell / trigger in nav
  readonly notificationBell: Locator;

  // Notification panel / drawer
  readonly notificationPanel: Locator;

  // List of notification items
  readonly notificationList: Locator;

  // Unread count badge
  readonly unreadCountBadge: Locator;

  // Mark-all-read button
  readonly markAllReadButton: Locator;

  // Empty state
  readonly emptyNotificationsMessage: Locator;

  // Individual notification types
  readonly approvalNotifications: Locator;
  readonly rejectionNotifications: Locator;
  readonly submissionNotifications: Locator;
  readonly escalationNotifications: Locator;

  constructor(page: Page) {
    this.page = page;

    this.notificationBell = page
      .getByTestId('US-010-01-notification-bell')
      .or(page.getByRole('button', { name: /notifications|bell/i }))
      .or(page.locator('[data-testid*="notification-bell"]'));

    this.notificationPanel = page
      .getByTestId('US-010-01-notification-panel')
      .or(page.getByRole('dialog', { name: /notifications/i }))
      .or(page.locator('[data-testid*="notification-panel"]'));

    this.notificationList = page
      .getByTestId('US-010-01-notification-list')
      .or(page.getByRole('list', { name: /notifications/i }))
      .or(this.notificationPanel.locator('ul, [role="list"]'));

    this.unreadCountBadge = page
      .getByTestId('US-010-01-unread-count')
      .or(page.locator('[data-testid*="unread-count"]'))
      .or(page.locator('[class*="badge"][class*="unread"]'));

    this.markAllReadButton = page
      .getByTestId('US-010-01-mark-all-read')
      .or(page.getByRole('button', { name: /mark all.*read/i }));

    this.emptyNotificationsMessage = page
      .getByTestId('US-010-01-empty-notifications')
      .or(page.getByText(/no notifications|all caught up|nothing new/i));

    this.approvalNotifications = page
      .getByTestId(/US-010-02-approval-notification/)
      .or(this.notificationList.locator('[data-type="approval"]'));

    this.rejectionNotifications = page
      .getByTestId(/US-010-03-rejection-notification/)
      .or(this.notificationList.locator('[data-type="rejection"]'));

    this.submissionNotifications = page
      .getByTestId(/US-010-04-submission-notification/)
      .or(this.notificationList.locator('[data-type="submission"]'));

    this.escalationNotifications = page
      .getByTestId(/US-010-08-escalation-notification/)
      .or(this.notificationList.locator('[data-type="escalation"]'));
  }

  /** Navigate to the notifications page. */
  async goto(): Promise<void> {
    await this.page.goto('/notifications');
  }

  /** Open the notification panel via the bell icon. */
  async openPanel(): Promise<void> {
    await this.notificationBell.click();
    await expect(this.notificationPanel).toBeVisible();
  }

  /** Get count of visible notification items. */
  async getNotificationCount(): Promise<number> {
    const items = this.notificationList.getByRole('listitem');
    return items.count();
  }

  /** Get the unread notification count from the badge. */
  async getUnreadCount(): Promise<number> {
    const text = await this.unreadCountBadge.textContent().catch(() => '0');
    return parseInt(text ?? '0', 10);
  }

  /** Assert a notification with the given text is visible in the panel. */
  async expectNotificationVisible(text: string): Promise<void> {
    await expect(
      this.notificationList.getByText(new RegExp(text, 'i'))
    ).toBeVisible();
  }

  /** Assert the panel is empty. */
  async expectEmpty(): Promise<void> {
    await expect(this.emptyNotificationsMessage).toBeVisible();
  }
}
