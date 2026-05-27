# Test Data

This directory holds static test data files consumed by the TMS acceptance test suite.

## What goes here

| File / Folder | Purpose |
|---|---|
| `employees.json` | Sample employee records (email, role, NetSuite ID) for seeding |
| `timesheets/` | JSON fixtures for pre-built timesheet payloads (draft, submitted, approved) |
| `projects.json` | Project/task codes used in grid entry tests |

## Seed vs. fixture approach

- **Seed scripts** (to be added): POST fixtures directly to the TMS API before a test run,
  so the database starts in a known state.
- **JSON fixtures**: Used by individual tests via `page.route()` to mock API responses
  without requiring a live backend.

## Usage example

```typescript
// In a spec file — intercept the timesheets list API and return fixture data
await page.route('**/api/timesheets', async (route) => {
  const data = JSON.parse(
    await fs.readFile('./test-data/timesheets/submitted-list.json', 'utf-8')
  );
  await route.fulfill({ json: data });
});
```

## Adding new fixtures

1. Create your JSON file in the appropriate subdirectory.
2. Follow the TMS API response schema (see `/api/docs` on a running instance).
3. Reference the file path relative to the project root in your spec.
