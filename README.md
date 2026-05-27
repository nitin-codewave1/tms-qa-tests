# TMS QA Tests

**Auto-generated from TMS Business Analysis by Goggles AI pipeline**

Playwright TypeScript acceptance test suite for the **Timesheet Management System (TMS)** web application. Tests cover the full employee and manager workflows across six epics.

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Install Playwright browser (Chromium only by default)
npx playwright install chromium

# 3. Configure environment
cp .env.example .env
# Edit .env — set BASE_URL and credentials (see Configuration below)
```

---

## Configuration

Copy `.env.example` to `.env` and fill in the values:

| Variable | Description | Default |
|---|---|---|
| `BASE_URL` | URL of the TMS web app under test | `http://localhost:3000` |
| `TEST_USER_EMAIL` | Email for the employee test user | `employee@company.com` |
| `TEST_USER_PASSWORD` | Password (leave empty if using SSO_BYPASS) | — |
| `MANAGER_USER_EMAIL` | Email for the manager test user | `manager@company.com` |
| `SSO_BYPASS` | Set to `true` to bypass Microsoft Entra ID in test envs | unset |

### SSO Bypass

When `SSO_BYPASS=true`, tests authenticate via `POST /auth/bypass` — a mock endpoint that issues a session cookie without going through Entra ID. The TMS application must expose this endpoint in non-production deployments.

When `SSO_BYPASS` is unset, the auth fixture performs a real Entra ID login using `TEST_USER_EMAIL` / `TEST_USER_PASSWORD`. This requires:
- A test-only Entra app registration with Resource Owner Password Credentials (ROPC) enabled.
- Test user accounts with known passwords.

---

## Run Commands

```bash
# Run all tests (headless, 1 worker, retries=1)
npm test

# Run smoke tests only (fastest CI check — 3 critical paths)
npm run test:smoke

# Run with browser visible (useful for debugging)
npm run test:headed

# Open the HTML test report
npm run report

# Run a specific epic
npx playwright test tests/ep03-timesheet-entry.spec.ts

# Run with trace viewer on failure
npx playwright test --trace retain-on-failure
```

---

## Test Coverage

| Epic | Screen(s) | Spec File | Stories Covered |
|---|---|---|---|
| EP-002: Authentication | SC-001, SC-002 | `ep02-auth.spec.ts` | US-002-01 to US-002-06 (5 tests) |
| EP-003: Timesheet Entry | SC-007, SC-008, SC-009, SC-010 | `ep03-timesheet-entry.spec.ts` | US-003-01 to US-003-21 (8 tests) |
| EP-005: Validation | SC-013, SC-014 | `ep05-validation.spec.ts` | US-005-01 to US-008-01 (5 tests) |
| EP-006: Approval | SC-015, SC-016 | `ep06-approval.spec.ts` | US-009-05 to US-009-11 (5 tests) |
| Smoke | All critical paths | `smoke.spec.ts` | End-to-end (3 tests) |

**Total: 26 tests across 5 spec files covering 4 epics.**

---

## data-testid Convention

All interactive elements in the TMS follow:

```
data-testid="{story-id}-{element-slug}"
```

Examples used in this suite:

| testId | Element |
|---|---|
| `US-002-01-sso-login-btn` | SSO login button (SC-001) |
| `US-003-21-timesheet-list` | Timesheet list on dashboard (SC-007) |
| `US-003-18-new-timesheet` | New Timesheet CTA (SC-007) |
| `US-003-03-timesheet-grid` | Weekly hours grid (SC-009) |
| `US-003-10-save-draft` | Save as Draft button (SC-009) |
| `US-008-01-validate-submit` | Validate & submit trigger (SC-013) |
| `US-005-04-validation-summary` | Validation error summary (SC-013) |
| `US-005-08-status-badge` | Status badge (SC-014) |
| `US-009-05-approval-queue` | Manager approval queue (SC-015) |
| `US-009-06-approve-btn` | Approve button (SC-016) |
| `US-009-08-reject-btn` | Reject button (SC-016) |
| `US-009-08-comment-field` | Rejection reason field (SC-016) |

**For developers implementing the TMS UI:** ensure every interactive element listed above has the corresponding `data-testid` attribute. Page objects also include `.or(getByRole(...))` fallbacks for resilience, but testId is the primary selector strategy.

---

## Architecture

```
tests/
├── fixtures/
│   └── auth.fixture.ts     # Playwright test extension: employeePage + managerPage
├── pages/                  # Page Object Model
│   ├── LoginPage.ts        # SC-001
│   ├── DashboardPage.ts    # SC-007
│   ├── TimesheetEntryPage.ts  # SC-008, SC-009, SC-010, SC-011
│   ├── SubmitTimesheetPage.ts # SC-013, SC-014
│   └── ManagerApprovalPage.ts # SC-015, SC-016
├── ep02-auth.spec.ts
├── ep03-timesheet-entry.spec.ts
├── ep05-validation.spec.ts
├── ep06-approval.spec.ts
└── smoke.spec.ts
```

### Design decisions

- **testId-first selectors** — every locator tries `getByTestId` first, with a `getByRole` fallback. This keeps tests working even before all testIds are implemented.
- **`expect.soft()`** — used for non-critical assertions (page title, URL shape) so one soft failure doesn't abort the whole test.
- **Auth fixture** — `employeePage` and `managerPage` are pre-authenticated `Page` instances injected by Playwright's fixture system. Each has its own browser context (separate sessions).
- **Story ID comments** — every key assertion references its business story (e.g. `// US-003-05`) for traceability back to the BA.

---

## Generated by

Goggles AI pipeline — acceptance tests derived from TMS Business Analysis documents.
Model: Claude Sonnet 4.6
