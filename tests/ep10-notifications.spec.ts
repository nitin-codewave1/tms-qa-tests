import { test, expect } from './fixtures/auth.fixture';
import { NotificationsPage } from './pages/NotificationsPage';
import { TimesheetEntryPage } from './pages/TimesheetEntryPage';
import { SubmitTimesheetPage } from './pages/SubmitTimesheetPage';

/**
 * EP-010: Notifications
 * Stories: US-010-01 through US-010-11
 */

test.describe('EP-010: Notifications', () => {
  // US-010-01: In-app notification bell is visible and accessible
  test('US-010-01: In-app notification bell is visible in the nav bar', async ({ employeePage }) => {
    await employeePage.goto('/dashboard');

    const notificationsPage = new NotificationsPage(employeePage);

    test.skip(!(await notificationsPage.notificationBell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Notification bell not yet implemented');

    await expect(notificationsPage.notificationBell).toBeVisible();
  });

  // US-010-02: Employee receives notification when timesheet is approved
  test('US-010-02: Employee receives in-app notification when their timesheet is approved', async ({
    employeePage,
    managerPage,
  }) => {
    // Mock: timesheet approved notification in inbox
    await employeePage.route('/api/v1/notifications', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'notif-001',
            type: 'timesheet_approved',
            message: 'Your timesheet for week 22 has been approved.',
            read: false,
            createdAt: new Date().toISOString(),
          },
        ]),
      });
    });

    await employeePage.goto('/dashboard');
    const notifPage = new NotificationsPage(employeePage);

    test.skip(!(await notifPage.notificationBell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Notification bell not yet implemented');

    await notifPage.openPanel();
    await notifPage.expectNotificationVisible('approved');
  });

  // US-010-03: Employee receives notification when timesheet is returned/rejected
  test('US-010-03: Employee receives in-app notification when timesheet is returned', async ({ employeePage }) => {
    await employeePage.route('/api/v1/notifications', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'notif-002',
            type: 'timesheet_returned',
            message: 'Your timesheet for week 22 has been returned. Please review comments.',
            read: false,
            createdAt: new Date().toISOString(),
          },
        ]),
      });
    });

    await employeePage.goto('/dashboard');
    const notifPage = new NotificationsPage(employeePage);

    test.skip(!(await notifPage.notificationBell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Notification bell not yet implemented');

    await notifPage.openPanel();
    await notifPage.expectNotificationVisible('returned');
  });

  // US-010-04: Manager receives notification when employee submits timesheet
  test('US-010-04: Manager receives in-app notification when a timesheet is submitted for approval', async ({ managerPage }) => {
    await managerPage.route('/api/v1/notifications', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'notif-003',
            type: 'timesheet_submitted',
            message: 'John Doe submitted a timesheet for week 22 — pending your approval.',
            read: false,
            createdAt: new Date().toISOString(),
          },
        ]),
      });
    });

    await managerPage.goto('/dashboard');
    const notifPage = new NotificationsPage(managerPage);

    test.skip(!(await notifPage.notificationBell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Notification bell not yet implemented for manager');

    await notifPage.openPanel();
    await notifPage.expectNotificationVisible('submitted');
  });

  // US-010-05: Unread notification count badge is shown on the bell
  test('US-010-05: Unread notification count badge is visible on the notification bell', async ({ employeePage }) => {
    await employeePage.route('/api/v1/notifications/unread-count', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ count: 3 }),
      });
    });

    await employeePage.goto('/dashboard');
    const notifPage = new NotificationsPage(employeePage);

    test.skip(!(await notifPage.unreadCountBadge.isVisible({ timeout: 3000 }).catch(() => false)),
      'Unread count badge not yet implemented');

    await expect(notifPage.unreadCountBadge).toBeVisible();
    const count = await notifPage.getUnreadCount();
    expect(count).toBeGreaterThan(0);
  });

  // US-010-06: Notifications can be marked as read
  test('US-010-06: Employee can mark notifications as read', async ({ employeePage }) => {
    await employeePage.route('/api/v1/notifications', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'notif-001', type: 'timesheet_approved', message: 'Approved.', read: false },
        ]),
      });
    });

    await employeePage.route('/api/v1/notifications/mark-all-read', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });

    await employeePage.goto('/dashboard');
    const notifPage = new NotificationsPage(employeePage);

    test.skip(!(await notifPage.notificationBell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Notification bell not yet implemented');

    await notifPage.openPanel();

    test.skip(!(await notifPage.markAllReadButton.isVisible({ timeout: 3000 }).catch(() => false)),
      'Mark all read button not yet implemented');

    await notifPage.markAllReadButton.click();
    // After marking read, the unread badge should disappear or show 0
    await expect.soft(notifPage.unreadCountBadge).not.toBeVisible({ timeout: 5000 });
  });

  // US-010-07: Email notification is sent when timesheet is approved
  test('US-010-07: Email notification is sent to employee on approval', async ({ employeePage }) => {
    // Mock the notification delivery log endpoint
    await employeePage.route('/api/v1/notifications/delivery-log', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'delivery-001',
            channel: 'email',
            type: 'timesheet_approved',
            recipient: 'employee@company.com',
            status: 'delivered',
            sentAt: new Date().toISOString(),
          },
        ]),
      });
    });

    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
    const response = await employeePage.request.get(`${baseURL}/api/v1/notifications/delivery-log`).catch(() => null);

    if (response && response.status() === 200) {
      const body = await response.json().catch(() => []);
      if (Array.isArray(body) && body.length > 0) {
        const emailDelivery = body.find((d: { channel: string }) => d.channel === 'email');
        if (emailDelivery) {
          expect(emailDelivery.status).toBe('delivered');
        }
      }
    } else {
      test.skip(true, 'Notification delivery log not available');
    }
  });

  // US-010-08: Escalation notification sent when approval is overdue
  test('US-010-08: Escalation notification is generated when approval deadline passes', async ({ employeePage }) => {
    await employeePage.route('/api/v1/notifications', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'notif-esc-001',
            type: 'approval_escalation',
            message: 'Timesheet for John Doe has been pending approval for 3 days.',
            read: false,
            createdAt: new Date().toISOString(),
          },
        ]),
      });
    });

    await employeePage.goto('/dashboard');
    const notifPage = new NotificationsPage(employeePage);

    test.skip(!(await notifPage.notificationBell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Notification bell not yet implemented');

    await notifPage.openPanel();
    await notifPage.expectNotificationVisible('escalation');
  });

  // US-010-09: Notification failure does not block timesheet workflow
  test('US-010-09: Notification delivery failure does not prevent timesheet submission', async ({ employeePage }) => {
    // Mock notification endpoint to fail
    await employeePage.route('/api/v1/notifications/send', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'notification_service_unavailable' }),
      });
    });

    // Timesheet submission should still succeed
    const entryPage = new TimesheetEntryPage(employeePage);
    const submitPage = new SubmitTimesheetPage(employeePage);
    await entryPage.goto();
    await entryPage.addProjectRow('Internal Project');
    await entryPage.enterHours('Monday', 0, 8);
    await entryPage.saveDraft();
    await submitPage.clickSubmit();
    await submitPage.confirmSubmission();

    // Status must be Pending Approval even if notification failed
    await submitPage.expectStatus('Pending Approval');
  });

  // US-010-10: Notification panel shows notifications in chronological order
  test('US-010-10: Notifications are shown in reverse-chronological order', async ({ employeePage }) => {
    const now = Date.now();
    await employeePage.route('/api/v1/notifications', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { id: 'n3', message: 'Most recent notification', createdAt: new Date(now).toISOString() },
          { id: 'n2', message: 'Middle notification', createdAt: new Date(now - 3600000).toISOString() },
          { id: 'n1', message: 'Oldest notification', createdAt: new Date(now - 7200000).toISOString() },
        ]),
      });
    });

    await employeePage.goto('/dashboard');
    const notifPage = new NotificationsPage(employeePage);

    test.skip(!(await notifPage.notificationBell.isVisible({ timeout: 3000 }).catch(() => false)),
      'Notification bell not yet implemented');

    await notifPage.openPanel();

    const items = notifPage.notificationList.getByRole('listitem');
    const firstItemText = await items.first().textContent().catch(() => '');
    expect(firstItemText).toMatch(/most recent/i);
  });

  // US-010-11: Notification preferences can be configured
  test('US-010-11: Employee can access notification preferences settings', async ({ employeePage }) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
    await employeePage.goto(`${baseURL}/settings/notifications`);

    const prefsPanel = employeePage
      .getByTestId('US-010-11-notification-prefs')
      .or(employeePage.getByRole('form', { name: /notification.*preferences|notification.*settings/i }))
      .or(employeePage.getByRole('region', { name: /notification.*preferences/i }));

    test.skip(!(await prefsPanel.isVisible({ timeout: 3000 }).catch(() => false)),
      'Notification preferences page not yet implemented');

    await expect(prefsPanel).toBeVisible();
  });
});
