# Frontend Testing Guide

This document outlines the testing setup, conventions, and best practices for the Logicus Core ERP frontend.

## Overview

The frontend uses **Vitest** as the test runner and **React Testing Library** for component testing. This setup provides fast unit tests, component tests, and integration tests.

## Test Configuration

### Vitest Configuration
**File:** `vitest.config.ts`

```typescript
{
  globals: true,              // Global test functions (describe, it, expect)
  environment: 'jsdom',       // Browser-like environment
  setupFiles: ['./src/test/setup.ts'],  // Setup file for global mocks
  css: true,                  // Enable CSS processing
  coverage: {
    provider: 'v8',
    lines: 80,               // 80% coverage target
    functions: 80,
    branches: 80,
    statements: 80,
  },
}
```

### Setup Files
**File:** `src/test/setup.ts`

Initializes:
- `@testing-library/jest-dom` matchers
- `localStorage` mock
- `window.matchMedia` mock
- Global cleanup after each test

### Test Utilities
**File:** `src/test/test-utils.tsx`

Provides custom `render()` function that wraps components with:
- `BrowserRouter` for routing tests
- Consistent test environment

## Test Files

### 1. Login Component Tests
**File:** `src/pages/Login.spec.tsx` (290 lines)

**Coverage:**
- Form rendering with correct fields
- Form submission with valid credentials
- Error handling and display
- Remember me functionality (localStorage)
- Loading states and disabled inputs
- Navigation to signup and password reset
- Missing tenantId validation
- Error dismissal

**Key Test Patterns:**
```typescript
// Mock setup
vi.mock('@/store/auth.store');
vi.mock('react-router-dom');

// Render with custom render function
render(<Login />);

// User interactions
const user = userEvent.setup();
await user.type(emailInput, 'test@example.com');
await user.click(submitButton);

// Assertions with waitFor
await waitFor(() => {
  expect(mockNavigate).toHaveBeenCalledWith('/dashboard/demo-company');
});
```

### 2. SignUp Component Tests
**File:** `src/pages/SignUp.spec.tsx` (310 lines)

**Coverage:**
- Form rendering with all required fields
- Successful signup flow
- Password strength indicator
- Password requirement validation
- Password confirmation matching
- Error handling
- Field validation (email format, required fields)
- Loading states
- Navigation to login
- Missing tenantId handling

**Password Strength Testing:**
- Tests strength calculation algorithm
- Verifies color changes based on strength
- Validates requirements (length, uppercase, lowercase, numbers, special chars)

### 3. ProtectedRoute Component Tests
**File:** `src/components/ProtectedRoute.spec.tsx` (170 lines)

**Coverage:**
- Render children when authenticated
- Redirect to login when not authenticated
- Show loading spinner during auth check
- Handle authentication state changes
- Prioritize loading state over auth state
- Proper styling of loading spinner

**Key Testing Patterns:**
```typescript
// Test authenticated state
(authStore.useAuthStore as any).mockReturnValue({
  isAuthenticated: true,
  isLoading: false,
});

// Test loading state
(authStore.useAuthStore as any).mockReturnValue({
  isAuthenticated: false,
  isLoading: true,
});
```

### 4. Auth Store Tests
**File:** `src/store/auth.store.spec.ts` (380 lines)

**Coverage:**
- Login success and error handling
- SignUp success and error handling
- Logout functionality
- Error state management
- Authentication state checking
- Initial state verification
- Concurrent operations

**Store Methods Tested:**
- `login(tenantId, email, password)` - User authentication
- `signUp(tenantId, email, password, firstName, lastName)` - User registration
- `logout()` - Clear user session
- `clearError()` - Reset error state
- `checkAuth()` - Verify authentication status

**Test Patterns:**
```typescript
// Synchronous state checks
const state = useAuthStore.getState();
expect(state.user).toEqual(mockUser);

// Async operation tracking
let loadingState: boolean | null = null;
(authClient.authClient.login as any).mockImplementationOnce(async () => {
  loadingState = useAuthStore.getState().isLoading;
  return { user: mockUser };
});
```

## Running Tests

### Run All Tests
```bash
npm test
```

### Run Tests in Watch Mode
```bash
npm test -- --watch
```

### Run Tests with UI
```bash
npm test:ui
```

### Generate Coverage Report
```bash
npm test:coverage
```

## Coverage Targets

**Current Target:** 80% across all metrics

- **Lines:** 80% of code lines executed
- **Functions:** 80% of functions called
- **Branches:** 80% of conditional branches tested
- **Statements:** 80% of statements executed

## Test Naming Conventions

### File Naming
- Component tests: `ComponentName.spec.tsx`
- Store tests: `store-name.spec.ts`
- Utility tests: `utility-name.spec.ts`

### Test Structure
```typescript
describe('Component/Store Name', () => {
  describe('Feature/Method Name', () => {
    it('should do something specific', () => {
      // Test
    });
  });
});
```

### Test Names
- Use "should" for component behavior
- Use "should handle" for error cases
- Be specific and descriptive
- Example: `should show error alert and allow dismissal`

## Mocking Patterns

### Mocking External Dependencies
```typescript
vi.mock('@/store/auth.store', () => ({
  useAuthStore: vi.fn(),
}));

// Reset mocks
beforeEach(() => {
  vi.clearAllMocks();
});
```

### Mocking Store Methods
```typescript
(authStore.useAuthStore as any).mockReturnValue({
  login: mockLogin,
  isLoading: false,
  error: null,
  clearError: mockClearError,
});
```

### Mocking Router
```typescript
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: vi.fn(),
    useParams: vi.fn(),
  };
});

(useNavigate as any).mockReturnValue(mockNavigate);
(useParams as any).mockReturnValue({ tenantId: 'demo-company' });
```

## Best Practices

### 1. Test User Interactions
Always use `@testing-library/user-event` for realistic interactions:
```typescript
const user = userEvent.setup();
await user.type(input, 'text');
await user.click(button);
```

### 2. Test Async Operations
Use `waitFor` for async state updates:
```typescript
await waitFor(() => {
  expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
});
```

### 3. Mock External APIs
Mock API calls through the store/client:
```typescript
(authClient.authClient.login as any).mockResolvedValueOnce({
  user: mockUser,
});
```

### 4. Test Component Interface
Test what users see and do, not implementation details:
```typescript
// Good: Test visible text and buttons
expect(screen.getByText('Sign In')).toBeInTheDocument();

// Avoid: Test internal component state
expect(component.state.isLoading).toBe(true);
```

### 5. Cleanup Between Tests
Use `beforeEach` and `afterEach`:
```typescript
beforeEach(() => {
  vi.clearAllMocks();
  (authStore.useAuthStore as any).mockReturnValue(...);
});

afterEach(() => {
  vi.clearAllMocks();
});
```

## Common Testing Scenarios

### Testing Form Submission
```typescript
const user = userEvent.setup();
await user.type(emailInput, 'test@example.com');
await user.type(passwordInput, 'Password123!');
await user.click(submitButton);

await waitFor(() => {
  expect(mockLogin).toHaveBeenCalledWith('tenant-123', 'test@example.com', 'Password123!');
});
```

### Testing Error States
```typescript
(authStore.useAuthStore as any).mockReturnValue({
  error: 'Invalid credentials',
  isLoading: false,
});

render(<Login />);
expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
```

### Testing Navigation
```typescript
await user.click(signupLink);
expect(mockNavigate).toHaveBeenCalledWith('/signup/demo-company');
```

### Testing Conditional Rendering
```typescript
// Test authenticated state
(authStore.useAuthStore as any).mockReturnValue({ isAuthenticated: true, isLoading: false });
expect(screen.getByTestId('protected-content')).toBeInTheDocument();

// Test unauthenticated state
(authStore.useAuthStore as any).mockReturnValue({ isAuthenticated: false, isLoading: false });
expect(screen.getByTestId('navigate')).toBeInTheDocument();
```

## Debugging Tests

### Enable Debug Output
```typescript
import { render, screen } from '@testing-library/react';

render(<Component />);
screen.debug(); // Prints DOM
```

### Use Vitest UI
```bash
npm run test:ui
```

Provides interactive UI for running and debugging tests.

### Query Debugging
```typescript
// These help find elements
screen.getByRole('button', { name: /Sign In/i });
screen.getByPlaceholderText('Enter email');
screen.getByTestId('submit-button');
```

## Continuous Integration

Tests run automatically on:
- Pull requests
- Commits to main/develop branches
- Pre-commit hooks (if configured)

### CI Configuration
Located in `.github/workflows/ci.yml`

Runs:
- `npm test` - Full test suite
- `npm test:coverage` - Coverage report
- Uploads coverage to coverage service (optional)

## Next Steps

### Expanding Test Coverage

1. **Add E2E Tests with Playwright**
   - Test complete user flows
   - Test across browsers
   - Test responsive design

2. **Add Integration Tests**
   - Test multiple components working together
   - Test store interactions
   - Test API integration

3. **Performance Tests**
   - Test render times
   - Test bundle size impact
   - Test memory leaks

### Component Test Templates

Ready to add tests for:
- `Dashboard.tsx`
- `App.tsx`
- Design system components
- Form components
- Modal components
- Table/List components

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [Ant Design Testing](https://ant.design/docs/react/testing)

## Summary

**Current Frontend Test Coverage:**
- ✅ Login component (12 tests)
- ✅ SignUp component (14 tests)
- ✅ ProtectedRoute component (8 tests)
- ✅ Auth store (16 tests)

**Total Frontend Tests:** 50 tests
**Target Coverage:** 80%+

**Next Phase:** E2E testing with Playwright for full user workflows
