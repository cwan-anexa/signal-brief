# User Journey End-to-End Test

## Overview

The `user-journey.spec.ts` test provides comprehensive coverage of the complete user flow from signup to asking questions about a signal.

## Test Coverage

### Main Test: Complete User Journey

**Test:** `should complete full journey from signup to asking questions`

This test covers the entire user journey:

1. **Signup with email/password**
   - Creates a new account
   - Verifies profile creation with free tier defaults

2. **Complete onboarding**
   - Sets up user preferences (topics, locale, timeframe)
   - Verifies preferences are saved to localStorage

3. **Navigate to briefs page**
   - Verifies user is redirected after onboarding
   - Displays brief config management interface

4. **Create a brief config**
   - Creates a brief config via database helper
   - Verifies brief config appears on the page

5. **Generate brief**
   - Calls `/api/brief/generate` with user preferences
   - Verifies brief contains signals

6. **View signal detail**
   - Navigates to signal detail page
   - Verifies summary, "why it matters", and sources sections
   - Verifies "Ask a Question" button

7. **Navigate to chat/Q&A page**
   - Clicks "Ask a Question" button
   - Verifies chat interface loads

8. **Submit a question**
   - Enters a question in the chat input
   - Verifies user message appears
   - Verifies assistant response appears
   - Verifies chat state is maintained

### Additional Tests

1. **should handle missing preferences gracefully**
   - Tests error handling when localStorage is empty
   - Verifies appropriate error message

2. **should handle non-existent signal gracefully**
   - Tests error handling for invalid signal IDs
   - Verifies "signal not found" error message

3. **should maintain chat state during conversation**
   - Tests multiple message exchanges
   - Verifies all messages remain visible
   - Verifies conversation history is preserved

4. **should allow navigation between detail and chat pages**
   - Tests bidirectional navigation
   - Verifies state is maintained across navigation

## Running the Tests

### Run all user journey tests

```bash
pnpm exec playwright test e2e/user-journey.spec.ts
```

### Run a specific test

```bash
pnpm exec playwright test e2e/user-journey.spec.ts:21  # Main journey test
```

### Run with UI mode (interactive debugging)

```bash
pnpm exec playwright test e2e/user-journey.spec.ts --ui
```

### Run in headed mode (see browser)

```bash
pnpm exec playwright test e2e/user-journey.spec.ts --headed
```

### Run with debug mode

```bash
pnpm exec playwright test e2e/user-journey.spec.ts --debug
```

### Generate test report

```bash
pnpm exec playwright test e2e/user-journey.spec.ts --reporter=html
pnpm exec playwright show-report
```

## Test Statistics

- **Total Tests:** 5
- **Lines of Code:** ~400
- **Average Duration:** 25-35 seconds (for main test)
- **Dependencies:**
  - Playwright Test
  - Test fixtures (authenticatedUser, db)
  - Auth helpers
  - Database helpers

## Key Features

### Deterministic IDs

The test uses real API calls to generate briefs with deterministic signal IDs based on topic configuration. This allows for:

- Consistent test results
- Deep linking without server state
- Reproducible test scenarios

### Database Helpers

Uses database helpers for test data setup:

- `createBriefConfig()` - Creates test brief configs
- `deleteBriefConfig()` - Cleans up test data
- `getProfile()` - Verifies user profile state

### Fixtures

Leverages Playwright fixtures for:

- `authenticatedUser` - Auto-creates and logs in test user
- `db` - Database helper utilities
- `page` - Playwright page instance

### Cleanup

Automatic cleanup in `finally` block:

- Deletes test brief configs
- Deletes test users
- Ensures no test data pollution

## Known Limitations

### Rate Limiting

Some tests may fail due to Supabase rate limiting when creating multiple test users rapidly. Solutions:

- Run tests with `--workers=1` to serialize execution
- Add delays between user creation
- Use retries: `--retries=1`

### Simulated Chat Responses

The chat feature uses simulated responses (setTimeout) rather than real AI. This is by design for:

- Faster test execution
- Deterministic behavior
- No dependency on external AI services

### localStorage Dependency

Tests rely on localStorage for preferences. This means:

- Tests must run in browser context
- Preferences must be set before brief generation
- Server-side rendering may not reflect localStorage state

## Debugging

### View test artifacts

After a failed test, view artifacts:

```bash
# Screenshots
open test-results/<test-name>/test-failed-1.png

# Videos
open test-results/<test-name>/video.webm

# Trace (detailed timeline)
pnpm exec playwright show-trace test-results/<test-name>/trace.zip
```

### Console output

The main test logs success information:

```
✅ Complete user journey test passed!
- User: journey-test-1234567890@example.com
- Brief Config: <brief-config-id>
- Signal: <signal-id>
```

### Error context

Failed tests generate error context files:

```bash
cat test-results/<test-name>/error-context.md
```

## Maintenance

### Updating selectors

If UI components change, update selectors in the test:

- Use `getByRole()` for semantic elements
- Use `getByLabel()` for form inputs
- Use `getByText()` with `.first()` for non-unique text
- Avoid CSS selectors when possible

### Adding new steps

To add new steps to the user journey:

1. Add step comment with section header
2. Implement step with page interactions
3. Add assertions to verify step completion
4. Update cleanup to handle new data
5. Update this documentation

### Test data

Test data is generated dynamically:

- Email: `journey-test-<timestamp>@example.com`
- Topics: "Artificial Intelligence", "Climate Technology"
- Brief configs: Created via database helpers
- Briefs: Generated via API calls

## Architecture Alignment

This test validates the following architectural patterns:

### Cache-First Brief Generation

- Tests verify brief API responds correctly
- Validates deterministic signal IDs
- Ensures cache hit behavior

### Client-Side Preferences

- Verifies localStorage integration
- Tests preference migration
- Validates locale/timeframe handling

### Signal Detail Flow

- Tests deep linking to signals
- Verifies source clustering display
- Validates "why it matters" content

### Chat Q&A Interface

- Tests chat UI interaction
- Verifies message state management
- Validates conversation history

## Future Enhancements

Potential improvements:

1. Add test for real AI chat integration (when implemented)
2. Test brief caching behavior
3. Test offline/error scenarios
4. Add performance benchmarks
5. Test mobile responsive behavior
6. Add accessibility tests (ARIA, keyboard navigation)
7. Test with multiple locales
8. Test with different timeframes
9. Add visual regression tests
10. Test brief sharing functionality
