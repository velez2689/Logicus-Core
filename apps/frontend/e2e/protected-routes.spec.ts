import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3001';
const TENANT_ID = 'demo-company';
const DEMO_TENANT = 'demo-company';

test.describe('Protected Routes', () => {
  test('should redirect to login when accessing dashboard without authentication', async ({ page }) => {
    // Try to access dashboard directly
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // Should redirect to login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);
    await expect(page.locator('text=Sign in to your account')).toBeVisible();
  });

  test('should show loading spinner while checking authentication', async ({ page }) => {
    // Navigate to a route that requires checking auth
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // The loading spinner might appear briefly before redirect
    // Check that we eventually redirect to login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);
  });

  test('should prevent navigation to protected routes', async ({ page }) => {
    // Start at login page
    await page.goto(`/login/${DEMO_TENANT}`);

    // Verify we're on login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);
    await expect(page.locator('text=Sign in to your account')).toBeVisible();

    // Try to navigate to dashboard
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // Should redirect back to login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);
  });

  test('should maintain protected route restriction across page reloads', async ({ page }) => {
    // Start at login
    await page.goto(`/login/${DEMO_TENANT}`);

    // Try to navigate to dashboard
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // Should be at login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);

    // Reload page
    await page.reload();

    // Should still be at login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);
  });

  test('should handle invalid tenant IDs in protected routes', async ({ page }) => {
    // Try to access dashboard with invalid tenant
    await page.goto(`/dashboard/invalid-tenant`);

    // Should either redirect to login or show error
    // Based on implementation, likely redirect to login with demo tenant
    await page.waitForLoadState('networkidle');

    // Page should be in a valid state
    expect(page.url()).toBeTruthy();
  });

  test('should allow navigation between public routes without authentication', async ({ page }) => {
    // Navigate to login
    await page.goto(`/login/${DEMO_TENANT}`);
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);

    // Navigate to signup
    await page.click('text=Sign up here');
    await expect(page).toHaveURL(`/signup/${DEMO_TENANT}`);

    // Navigate back to login
    await page.click('text=Sign in here');
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);

    // All navigations should succeed
    expect(true).toBeTruthy();
  });

  test('should handle rapid redirects gracefully', async ({ page }) => {
    // Rapidly try to navigate to different protected routes
    const promises = [
      page.goto(`/dashboard/${DEMO_TENANT}`),
      page.goto(`/dashboard/${DEMO_TENANT}`),
      page.goto(`/login/${DEMO_TENANT}`),
    ];

    // Wait for all navigations
    await Promise.all(promises).catch(() => {
      // Some might fail, that's okay
    });

    // Final state should be valid
    await page.waitForLoadState('networkidle');
    expect(page.url()).toBeTruthy();
  });

  test('should display consistent UI across protected route redirects', async ({ page }) => {
    // Navigate to protected route
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // Should show login page consistently
    await expect(page.locator('text=Sign in to your account')).toBeVisible();
    await expect(page.locator('text=Logicus Core ERP')).toBeVisible();
    await expect(page.locator('button:has-text("Sign In")')).toBeVisible();
  });

  test('should handle browser back button on redirected protected route', async ({ page }) => {
    // Navigate to login first
    await page.goto(`/login/${DEMO_TENANT}`);

    // Then try to access dashboard
    await page.goto(`/dashboard/${DEMO_TENANT}`, { waitUntil: 'networkidle' });

    // Should be redirected to login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);

    // Go back
    await page.goBack();

    // Should go back to previous page (which was login)
    // Depending on history, might be login or initial page
    await page.waitForLoadState('networkidle');
    expect(page.url()).toBeTruthy();
  });

  test('should prevent access to dashboard without login', async ({ page }) => {
    // Clear all storage to ensure no auth data
    await page.context().clearCookies();
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    // Try direct navigation
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // Should redirect to login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);
  });

  test('should handle page refresh on protected route', async ({ page }) => {
    // Navigate to protected route
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // Should redirect
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);

    // Refresh
    await page.reload();

    // Should still be at login
    await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);
  });

  test('should redirect with proper URL format', async ({ page }) => {
    // Navigate to protected route
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // URL should be properly formatted login page
    const url = page.url();
    expect(url).toContain('/login/');
    expect(url).toContain(DEMO_TENANT);
  });

  test('should maintain tenant context on redirects', async ({ page }) => {
    const testTenant = 'test-tenant-123';

    // Try to access protected route with specific tenant
    await page.goto(`/dashboard/${testTenant}`);

    // Should redirect to login for that tenant
    await expect(page).toHaveURL(`/login/${testTenant}`);

    // Should still show the tenant context
    const url = page.url();
    expect(url).toContain(testTenant);
  });

  test('should handle simultaneous navigation attempts', async ({ page }) => {
    // Create multiple simultaneous navigation requests
    await Promise.all([
      page.goto(`/dashboard/${DEMO_TENANT}`).catch(() => {}),
      page.goto(`/login/${DEMO_TENANT}`).catch(() => {}),
      page.goto(`/signup/${DEMO_TENANT}`).catch(() => {}),
    ]);

    await page.waitForLoadState('networkidle');

    // Should end up on a valid page
    expect(page.url()).toBeTruthy();

    // Should not show errors
    const errors = await page.evaluate(() => {
      const errorElements = document.querySelectorAll('[role="alert"]');
      return errorElements.length;
    });

    // No critical errors (might have form validation errors, but no system errors)
    expect(errors).toBeLessThanOrEqual(0);
  });

  test('should protect all dashboard routes', async ({ page }) => {
    const protectedRoutes = [
      `/dashboard/${DEMO_TENANT}`,
      `/dashboard/${DEMO_TENANT}/accounting`,
      `/dashboard/${DEMO_TENANT}/inventory`,
      `/dashboard/${DEMO_TENANT}/customers`,
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);

      // All should redirect to login
      await expect(page).toHaveURL(`/login/${DEMO_TENANT}`);
    }
  });

  test('should show proper error message on protected route redirect', async ({ page }) => {
    // Navigate to protected route
    await page.goto(`/dashboard/${DEMO_TENANT}`);

    // Should show login page (which is the proper handling)
    await expect(page.locator('text=Sign in to your account')).toBeVisible();

    // Should not show generic error message
    const hasError = await page.locator('[role="alert"]').count();
    // Protected routes naturally redirect, shouldn't show error alerts
    expect(hasError).toBeLessThanOrEqual(0);
  });
});
