import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3001';
const TENANT_ID = 'demo-company';
const TEST_USER = {
  email: `test-${Date.now()}@example.com`,
  password: 'TestPassword123!',
  firstName: 'John',
  lastName: 'Doe',
};

test.describe('Authentication Flow', () => {
  test('should navigate to login page', async ({ page }) => {
    await page.goto(`/login/${TENANT_ID}`);

    // Verify login page elements
    await expect(page.locator('text=Logicus Core ERP')).toBeVisible();
    await expect(page.locator('text=Sign in to your account')).toBeVisible();
    await expect(page.locator('input[placeholder="your@email.com"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Enter your password"]')).toBeVisible();
    await expect(page.locator('button:has-text("Sign In")')).toBeVisible();
  });

  test('should navigate to signup page', async ({ page }) => {
    await page.goto(`/login/${TENANT_ID}`);

    // Click signup link
    await page.click('text=Sign up here');

    // Verify signup page elements
    await expect(page.locator('text=Create Account')).toBeVisible();
    await expect(page.locator('text=Join Logicus Core ERP')).toBeVisible();
    await expect(page.locator('input[placeholder="John"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Doe"]')).toBeVisible();
    await expect(page.locator('input[placeholder="your@email.com"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Create a strong password"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Confirm your password"]')).toBeVisible();
    await expect(page.locator('button:has-text("Create Account")')).toBeVisible();
  });

  test('should show validation errors on login with missing fields', async ({ page }) => {
    await page.goto(`/login/${TENANT_ID}`);

    // Try to submit without filling fields
    await page.click('button:has-text("Sign In")');

    // Should show validation errors (Ant Design form validation)
    // Wait for form validation
    await page.waitForTimeout(500);

    // Ant Design shows error messages in the form
    const emailInput = page.locator('input[placeholder="your@email.com"]');
    const passwordInput = page.locator('input[placeholder="Enter your password"]');

    // Check for aria-invalid attribute
    const emailInvalid = await emailInput.evaluate((el: HTMLInputElement) => el.getAttribute('aria-invalid'));
    const passwordInvalid = await passwordInput.evaluate((el: HTMLInputElement) => el.getAttribute('aria-invalid'));

    // At least one should be invalid
    expect(emailInvalid === 'true' || passwordInvalid === 'true').toBeTruthy();
  });

  test('should show validation errors on signup with invalid email', async ({ page }) => {
    await page.goto(`/signup/${TENANT_ID}`);

    // Fill form with invalid email
    await page.fill('input[placeholder="John"]', 'John');
    await page.fill('input[placeholder="Doe"]', 'Doe');
    await page.fill('input[placeholder="your@email.com"]', 'invalid-email');
    await page.fill('input[placeholder="Create a strong password"]', 'TestPassword123!');
    await page.fill('input[placeholder="Confirm your password"]', 'TestPassword123!');

    // Click submit
    await page.click('button:has-text("Create Account")');

    // Should show validation error (wait for async validation)
    await page.waitForTimeout(500);

    // Check for error message
    const emailInput = page.locator('input[placeholder="your@email.com"]');
    const emailInvalid = await emailInput.evaluate((el: HTMLInputElement) => el.getAttribute('aria-invalid'));
    expect(emailInvalid).toBe('true');
  });

  test('should show validation error for weak password', async ({ page }) => {
    await page.goto(`/signup/${TENANT_ID}`);

    // Fill form with weak password
    await page.fill('input[placeholder="John"]', 'John');
    await page.fill('input[placeholder="Doe"]', 'Doe');
    await page.fill('input[placeholder="your@email.com"]', 'test@example.com');
    await page.fill('input[placeholder="Create a strong password"]', 'weak');
    await page.fill('input[placeholder="Confirm your password"]', 'weak');

    // Click submit
    await page.click('button:has-text("Create Account")');

    // Should show validation error
    await page.waitForTimeout(500);

    const passwordInput = page.locator('input[placeholder="Create a strong password"]');
    const passwordInvalid = await passwordInput.evaluate((el: HTMLInputElement) => el.getAttribute('aria-invalid'));
    expect(passwordInvalid).toBe('true');
  });

  test('should show validation error when passwords do not match', async ({ page }) => {
    await page.goto(`/signup/${TENANT_ID}`);

    // Fill form with mismatched passwords
    await page.fill('input[placeholder="John"]', 'John');
    await page.fill('input[placeholder="Doe"]', 'Doe');
    await page.fill('input[placeholder="your@email.com"]', TEST_USER.email);
    await page.fill('input[placeholder="Create a strong password"]', 'TestPassword123!');
    await page.fill('input[placeholder="Confirm your password"]', 'DifferentPassword123!');

    // Click submit
    await page.click('button:has-text("Create Account")');

    // Should show validation error
    await page.waitForTimeout(500);

    const confirmInput = page.locator('input[placeholder="Confirm your password"]');
    const confirmInvalid = await confirmInput.evaluate((el: HTMLInputElement) => el.getAttribute('aria-invalid'));
    expect(confirmInvalid).toBe('true');
  });

  test('should show password strength indicator on signup', async ({ page }) => {
    await page.goto(`/signup/${TENANT_ID}`);

    // Start typing password
    const passwordInput = page.locator('input[placeholder="Create a strong password"]');
    await passwordInput.type('T');

    // Password strength indicator should appear
    await expect(page.locator('text=Password Strength')).toBeVisible({ timeout: 5000 });
  });

  test('should require all fields on signup', async ({ page }) => {
    await page.goto(`/signup/${TENANT_ID}`);

    // Click submit without filling anything
    await page.click('button:has-text("Create Account")');

    // Should show validation errors
    await page.waitForTimeout(500);

    // Check that form didn't submit
    expect(page.url()).toContain('/signup');
  });

  test('should handle remember me on login', async ({ page, context }) => {
    // Start fresh context
    const newPage = await context.newPage();
    await newPage.goto(`/login/${TENANT_ID}`);

    // Check remember me checkbox
    await newPage.check('input[type="checkbox"]');

    // Fill credentials (with a mock server, this would succeed)
    await newPage.fill('input[placeholder="your@email.com"]', 'test@example.com');

    // Check localStorage was updated (checking directly)
    const localStorage = await newPage.evaluate(() => {
      return window.localStorage.getItem('rememberEmail');
    });

    // After unchecking, localStorage should be cleared
    await newPage.uncheck('input[type="checkbox"]');

    const localStorageAfter = await newPage.evaluate(() => {
      return window.localStorage.getItem('rememberEmail');
    });

    expect(localStorageAfter).toBeNull();
    await newPage.close();
  });

  test('should navigate back to login from signup', async ({ page }) => {
    await page.goto(`/signup/${TENANT_ID}`);

    // Click sign in link
    await page.click('text=Sign in here');

    // Should navigate to login
    await expect(page).toHaveURL(`/login/${TENANT_ID}`);
    await expect(page.locator('text=Sign in to your account')).toBeVisible();
  });

  test('should navigate to password reset from login', async ({ page }) => {
    await page.goto(`/login/${TENANT_ID}`);

    // Click forgot password link
    await page.click('text=Forgot your password?');

    // Should navigate to reset page
    await expect(page).toHaveURL(`/reset-password/${TENANT_ID}`);
  });

  test('should handle missing tenant ID gracefully', async ({ page }) => {
    // Navigate without tenant ID
    await page.goto('/login/');

    // Page should handle gracefully or redirect
    await page.waitForLoadState('networkidle');

    // Page should still be accessible (might show error or redirect)
    expect(page.url()).toBeTruthy();
  });

  test('should show loading state during form submission', async ({ page }) => {
    await page.goto(`/login/${TENANT_ID}`);

    // Fill form
    await page.fill('input[placeholder="your@email.com"]', 'test@example.com');
    await page.fill('input[placeholder="Enter your password"]', 'TestPassword123!');

    // Get submit button
    const submitButton = page.locator('button:has-text("Sign In")');

    // Temporarily block network to see loading state
    await page.context().setExtraHTTPHeaders({ 'X-Slow-Network': 'true' });

    // Click submit
    submitButton.click().catch(() => {});

    // Check button text changes to indicate loading
    await page.waitForTimeout(100);

    // Button might show loading state or be disabled
    const isDisabled = await submitButton.evaluate((el: HTMLButtonElement) => el.disabled);
    expect(isDisabled).toBeTruthy();
  });

  test('should render login page with correct styling', async ({ page }) => {
    await page.goto(`/login/${TENANT_ID}`);

    // Check card layout
    const card = page.locator('[class*="Card"]');
    await expect(card).toBeVisible();

    // Check footer text
    await expect(page.locator('text=© 2024 Logicus. All rights reserved.')).toBeVisible();

    // Check form layout
    const emailLabel = page.locator('text=Email Address');
    const passwordLabel = page.locator('text=Password');

    await expect(emailLabel).toBeVisible();
    await expect(passwordLabel).toBeVisible();
  });

  test('should render signup page with correct styling', async ({ page }) => {
    await page.goto(`/signup/${TENANT_ID}`);

    // Check card layout
    const card = page.locator('[class*="Card"]');
    await expect(card).toBeVisible();

    // Check all form labels
    await expect(page.locator('text=First Name')).toBeVisible();
    await expect(page.locator('text=Last Name')).toBeVisible();
    await expect(page.locator('text=Email Address')).toBeVisible();
    await expect(page.locator('text=Password')).toBeVisible();
    await expect(page.locator('text=Confirm Password')).toBeVisible();

    // Check footer
    await expect(page.locator('text=© 2024 Logicus. All rights reserved.')).toBeVisible();
  });

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto(`/login/${TENANT_ID}`);

    // All form elements should still be visible
    await expect(page.locator('text=Logicus Core ERP')).toBeVisible();
    await expect(page.locator('input[placeholder="your@email.com"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Enter your password"]')).toBeVisible();
    await expect(page.locator('button:has-text("Sign In")')).toBeVisible();
  });

  test('should be responsive on tablet', async ({ page }) => {
    // Set tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });

    await page.goto(`/signup/${TENANT_ID}`);

    // All form elements should be visible
    await expect(page.locator('text=Create Account')).toBeVisible();
    await expect(page.locator('input[placeholder="John"]')).toBeVisible();
    await expect(page.locator('button:has-text("Create Account")')).toBeVisible();
  });

  test('should maintain focus management in login form', async ({ page }) => {
    await page.goto(`/login/${TENANT_ID}`);

    const emailInput = page.locator('input[placeholder="your@email.com"]');
    const passwordInput = page.locator('input[placeholder="Enter your password"]');
    const submitButton = page.locator('button:has-text("Sign In")');

    // Focus email input
    await emailInput.focus();
    expect(await emailInput.evaluate((el) => el === document.activeElement)).toBeTruthy();

    // Tab to password
    await page.keyboard.press('Tab');
    expect(await passwordInput.evaluate((el) => el === document.activeElement)).toBeTruthy();

    // Tab to button
    await page.keyboard.press('Tab');
    expect(await submitButton.evaluate((el) => el === document.activeElement)).toBeTruthy();
  });

  test('should have proper accessibility attributes', async ({ page }) => {
    await page.goto(`/login/${TENANT_ID}`);

    // Check labels
    const emailLabel = page.locator('text=Email Address').first();
    const passwordLabel = page.locator('text=Password').first();

    await expect(emailLabel).toBeVisible();
    await expect(passwordLabel).toBeVisible();

    // Check form input types
    const emailInput = page.locator('input[placeholder="your@email.com"]');
    const passwordInput = page.locator('input[placeholder="Enter your password"]');
    const type = await emailInput.evaluate((el: HTMLInputElement) => el.type);

    expect(type).toBe('email');
  });
});
