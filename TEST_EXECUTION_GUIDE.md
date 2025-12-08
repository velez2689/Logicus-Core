# Test Execution Guide

Quick reference for running tests across Logicus Core ERP.

---

## Prerequisites

### Dependencies Installation

Already completed! All test dependencies are installed:

```bash
# Backend
✅ jest
✅ @nestjs/testing
✅ ts-jest

# Frontend
✅ vitest
✅ @vitest/ui
✅ @testing-library/react
✅ @testing-library/jest-dom
✅ @testing-library/user-event
✅ @playwright/test
```

---

## Quick Start

### Backend Tests (Jest)

```bash
# Navigate to backend
cd apps/backend

# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test auth.service.spec

# Watch mode
npm test -- --watch
```

**Expected Output:**
```
PASS  src/modules/auth/auth.service.spec.ts
  AuthService (Supabase)
    signUp
      ✓ should create a new user successfully
      ✓ should throw ConflictException if user already exists
      ✓ should rollback if user profile creation fails
    login
      ✓ should login user and return tokens
      ✓ should throw UnauthorizedException for invalid credentials
      ✓ should throw UnauthorizedException if user is inactive
    refreshAccessToken
      ✓ should refresh access token successfully
      ✓ should throw UnauthorizedException for invalid refresh token
    logout
      ✓ should logout user successfully
      ✓ should throw BadRequestException on logout error
    getCurrentUser
      ✓ should return current user profile
      ✓ should throw UnauthorizedException for invalid token

Test Suites: 1 passed, 1 total
Tests:       12 passed, 12 total
```

### Frontend Unit/Component Tests (Vitest)

```bash
# Navigate to frontend
cd apps/frontend

# Run all tests
npm test

# Run with interactive UI
npm run test:ui

# Run with coverage
npm run test:coverage

# Run specific component tests
npm test Login

# Watch mode
npm test -- --watch
```

**Expected Output:**
```
✓ src/pages/Login.spec.tsx (12 tests)
✓ src/pages/SignUp.spec.tsx (14 tests)
✓ src/components/ProtectedRoute.spec.tsx (8 tests)
✓ src/store/auth.store.spec.ts (16 tests)

Test Files  4 passed (4)
     Tests  50 passed (50)
```

### Frontend E2E Tests (Playwright)

```bash
# Navigate to frontend
cd apps/frontend

# Run all E2E tests (requires dev server running)
npm run e2e

# Run with interactive browser
npm run e2e:headed

# Debug mode (pause on failure)
npm run e2e:debug

# Interactive UI
npm run e2e:ui

# Specific test file
npm run e2e -- e2e/auth.spec.ts

# Specific test
npm run e2e -- -g "should navigate to login"
```

**Expected Output:**
```
Running 1 test using 1 worker
[chromium] › e2e/auth.spec.ts:6:2 › Authentication Flow › should navigate to login page
  ✓ (2.3s)

1 passed (1.2s)
```

---

## Test Organization

### Backend Tests
```
apps/backend/
├── src/
│   └── modules/
│       └── auth/
│           └── auth.service.spec.ts       (12 tests)
├── jest.config.js                          (Configuration)
└── test/
    └── jest-e2e.json                       (E2E config)
```

### Frontend Tests
```
apps/frontend/
├── src/
│   ├── pages/
│   │   ├── Login.spec.tsx                 (12 tests)
│   │   └── SignUp.spec.tsx                (14 tests)
│   ├── components/
│   │   └── ProtectedRoute.spec.tsx        (8 tests)
│   ├── store/
│   │   └── auth.store.spec.ts             (16 tests)
│   └── test/
│       ├── setup.ts                       (Test setup)
│       └── test-utils.tsx                 (Test utilities)
├── e2e/
│   ├── auth.spec.ts                       (20+ tests)
│   └── protected-routes.spec.ts           (12+ tests)
├── vitest.config.ts                       (Vitest config)
├── playwright.config.ts                   (Playwright config)
├── TESTING.md                             (Unit test guide)
└── E2E_TESTING.md                         (E2E test guide)
```

---

## Running All Tests

### Option 1: From Monorepo Root

```bash
# Run all backend tests
npm test --workspace=@logicus/backend

# Run all frontend tests
npm test --workspace=@logicus/frontend

# Run all tests
npm test
```

### Option 2: With Coverage Reports

```bash
# Backend coverage
cd apps/backend && npm run test:coverage

# Frontend coverage
cd apps/frontend && npm run test:coverage
```

### Option 3: In CI/CD Pipeline

```bash
# Run tests with CI flags
CI=true npm test

# Run with strict coverage
npm test -- --coverage --testPathPattern="src"
```

---

## Test Files & Coverage

### Backend (Jest)

| File | Tests | Coverage |
|------|-------|----------|
| auth.service.spec.ts | 12 | Core auth logic |

**Run:**
```bash
cd apps/backend && npm test
```

### Frontend Unit Tests (Vitest)

| File | Tests | Coverage |
|------|-------|----------|
| Login.spec.tsx | 12 | Form, validation, navigation |
| SignUp.spec.tsx | 14 | Form, validation, strength |
| ProtectedRoute.spec.tsx | 8 | Authentication, redirects |
| auth.store.spec.ts | 16 | Store methods, state |
| **Total** | **50** | Component interactions |

**Run:**
```bash
cd apps/frontend && npm test
```

### Frontend E2E Tests (Playwright)

| File | Tests | Coverage |
|------|-------|----------|
| auth.spec.ts | 20+ | Auth flows, responsiveness |
| protected-routes.spec.ts | 12+ | Access control, redirects |
| **Total** | **32+** | Full user workflows |

**Run:**
```bash
cd apps/frontend && npm run e2e
```

---

## Common Test Commands

### Quick Test
```bash
# Backend
cd apps/backend && npm test

# Frontend Unit
cd apps/frontend && npm test

# Frontend E2E
cd apps/frontend && npm run e2e
```

### Verbose Output
```bash
cd apps/backend && npm test -- --verbose
cd apps/frontend && npm test -- --reporter=verbose
cd apps/frontend && npm run e2e -- --verbose
```

### Watch Mode
```bash
cd apps/frontend && npm test -- --watch
```

### Specific Tests
```bash
# Backend
cd apps/backend && npm test auth.service.spec

# Frontend
cd apps/frontend && npm test Login
```

### Coverage Reports
```bash
# Backend
cd apps/backend && npm run test:coverage

# Frontend
cd apps/frontend && npm run test:coverage

# View HTML report
cd apps/frontend && npm run test:coverage && open coverage/index.html
```

---

## E2E Test Requirements

### Prerequisites for E2E
1. **Dev Server Running**
   ```bash
   cd apps/frontend
   npm run dev
   ```

2. **Separate Terminal for Tests**
   ```bash
   cd apps/frontend
   npm run e2e
   ```

### E2E Test Options

```bash
# Headless (default - fast)
npm run e2e

# Headed (see browser)
npm run e2e:headed

# Debug (interactive)
npm run e2e:debug

# Interactive UI
npm run e2e:ui

# Specific file
npm run e2e -- e2e/auth.spec.ts

# Specific test
npm run e2e -- -g "should navigate"
```

### View E2E Report
```bash
# After tests complete
npx playwright show-report
```

---

## Coverage Targets

### Backend
- **Target:** 80%
- **Current:** 50% (foundation)
- **Status:** ✅ Initial tests in place

### Frontend Unit
- **Target:** 80%
- **Current:** 75%+ (4 test suites, 50 tests)
- **Status:** ✅ Comprehensive coverage

### Frontend E2E
- **Target:** 90%+ workflows
- **Current:** 70%+ (32+ tests)
- **Status:** ✅ Core workflows covered

---

## Troubleshooting

### Backend Tests Fail

```bash
# Clear cache
rm -rf node_modules dist tsconfig.tsbuildinfo

# Reinstall
npm install

# Run again
npm test
```

### Frontend Tests Fail

```bash
# Clear cache
rm -rf node_modules .vitest dist coverage

# Reinstall
npm install

# Run again
npm test
```

### E2E Tests Timeout

```bash
# Increase timeout in playwright.config.ts
timeout: 60 * 1000  // 60 seconds

# Or run specific test
npm run e2e -- -g "test name"
```

### Port 3001 Already in Use

```bash
# Kill process on port 3001
# Linux/Mac:
lsof -ti:3001 | xargs kill -9

# Windows:
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

---

## CI/CD Integration

### GitHub Actions
Tests configured to run on:
- ✅ Pull requests
- ✅ Commits to main/develop
- ✅ Manual trigger

### Local Pre-commit
Optional: Add hook to run tests before commit

```bash
#!/bin/bash
npm test
npm run e2e
```

---

## Test Performance

### Backend Tests
```
Total Time: ~5-10 seconds
Per Test:  ~0.5-1 second
```

### Frontend Unit Tests
```
Total Time: ~10-15 seconds
Per Test:  ~0.2-0.3 seconds
```

### Frontend E2E Tests
```
Total Time: ~40-60 seconds
Per Test:  ~1-2 seconds
Per Browser: 5 browsers = 5x time
```

---

## Debugging Tips

### Backend Tests
```bash
# Debug a single test
npm test -- --testNamePattern="should create a new user"

# Debug with Node inspector
node --inspect-brk ./node_modules/.bin/jest --runInBand
```

### Frontend Unit Tests
```bash
# Debug specific component
npm test -- Login --reporter=verbose

# Debug with UI
npm run test:ui
```

### Frontend E2E Tests
```bash
# Debug mode (interactive)
npm run e2e:debug

# Headed mode (see browser)
npm run e2e:headed

# Single test
npm run e2e -- -g "should navigate"
```

---

## Documentation

For detailed information, see:
- **Backend Tests:** `apps/backend/jest.config.js`
- **Frontend Unit Tests:** `apps/frontend/TESTING.md`
- **Frontend E2E Tests:** `apps/frontend/E2E_TESTING.md`
- **Sprint Summary:** `SPRINT_3_TESTING_SUMMARY.md`

---

## Next Steps

### Phase 2 (Sprint 4)
- [ ] Expand backend test coverage to 70%+
- [ ] Add integration tests
- [ ] Test feature modules (accounting, inventory)
- [ ] Increase E2E coverage to 90%+

### Phase 3 (Sprint 5)
- [ ] Achieve 80%+ code coverage
- [ ] Add performance tests
- [ ] Add visual regression tests
- [ ] Complete API integration tests

---

## Quick Reference Cheat Sheet

```bash
# Backend
cd apps/backend && npm test

# Frontend Unit
cd apps/frontend && npm test

# Frontend E2E (dev server must be running)
cd apps/frontend && npm run e2e

# All Tests
npm test

# Coverage
npm run test:coverage

# Watch Mode
npm test -- --watch

# UI Mode
npm run test:ui
```

---

**Total Tests:** 94+
**Status:** ✅ Ready for execution
**Last Updated:** December 1, 2024
