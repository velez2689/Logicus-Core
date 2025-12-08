import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import Login from './Login';
import * as authStore from '@/store/auth.store';

// Mock the auth store
vi.mock('@/store/auth.store', () => ({
  useAuthStore: vi.fn(),
}));

// Mock useNavigate and useParams
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: vi.fn(),
    useParams: vi.fn(),
  };
});

import { useNavigate, useParams } from 'react-router-dom';

describe('Login Component', () => {
  const mockNavigate = vi.fn();
  const mockLogin = vi.fn();
  const mockClearError = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock useParams
    (useParams as any).mockReturnValue({ tenantId: 'demo-company' });

    // Mock useNavigate
    (useNavigate as any).mockReturnValue(mockNavigate);

    // Mock useAuthStore
    (authStore.useAuthStore as any).mockReturnValue({
      login: mockLogin,
      isLoading: false,
      error: null,
      clearError: mockClearError,
    });

    // Mock localStorage
    localStorage.getItem.mockReturnValue(null);
    localStorage.setItem.mockClear();
    localStorage.removeItem.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should render login form with email and password fields', () => {
    render(<Login />);

    expect(screen.getByText('Logicus Core ERP')).toBeInTheDocument();
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('your@email.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();
  });

  it('should display remember me checkbox', () => {
    render(<Login />);

    const rememberCheckbox = screen.getByRole('checkbox', { name: /Remember me/i });
    expect(rememberCheckbox).toBeInTheDocument();
    expect(rememberCheckbox).not.toBeChecked();
  });

  it('should show sign up and forgot password links', () => {
    render(<Login />);

    expect(screen.getByText("Don't have an account?")).toBeInTheDocument();
    expect(screen.getByText('Sign up here')).toBeInTheDocument();
    expect(screen.getByText('Forgot your password?')).toBeInTheDocument();
  });

  it('should successfully submit login form with valid credentials', async () => {
    mockLogin.mockResolvedValueOnce(undefined);

    const user = userEvent.setup();
    render(<Login />);

    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Enter your password');
    const submitButton = screen.getByRole('button', { name: /Sign In/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'TestPassword123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('demo-company', 'test@example.com', 'TestPassword123!');
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard/demo-company');
    });
  });

  it('should handle login error gracefully', async () => {
    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'));
    (authStore.useAuthStore as any).mockReturnValue({
      login: mockLogin,
      isLoading: false,
      error: 'Invalid credentials',
      clearError: mockClearError,
    });

    const user = userEvent.setup();
    render(<Login />);

    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Enter your password');
    const submitButton = screen.getByRole('button', { name: /Sign In/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'WrongPassword');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  it('should save email to localStorage when remember me is checked', async () => {
    mockLogin.mockResolvedValueOnce(undefined);

    const user = userEvent.setup();
    render(<Login />);

    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Enter your password');
    const rememberCheckbox = screen.getByRole('checkbox', { name: /Remember me/i });
    const submitButton = screen.getByRole('button', { name: /Sign In/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'TestPassword123!');
    await user.click(rememberCheckbox);
    await user.click(submitButton);

    await waitFor(() => {
      expect(localStorage.setItem).toHaveBeenCalledWith('rememberEmail', 'test@example.com');
    });
  });

  it('should not save email when remember me is unchecked', async () => {
    mockLogin.mockResolvedValueOnce(undefined);

    const user = userEvent.setup();
    render(<Login />);

    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Enter your password');
    const submitButton = screen.getByRole('button', { name: /Sign In/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'TestPassword123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(localStorage.removeItem).toHaveBeenCalledWith('rememberEmail');
    });
  });

  it('should load saved email on component mount', () => {
    (localStorage.getItem as any).mockReturnValue('saved@example.com');

    render(<Login />);

    const emailInput = screen.getByPlaceholderText('your@email.com') as HTMLInputElement;
    const rememberCheckbox = screen.getByRole('checkbox', { name: /Remember me/i }) as HTMLInputElement;

    expect(emailInput.value).toBe('saved@example.com');
    expect(rememberCheckbox.checked).toBe(true);
  });

  it('should disable form inputs while loading', () => {
    (authStore.useAuthStore as any).mockReturnValue({
      login: mockLogin,
      isLoading: true,
      error: null,
      clearError: mockClearError,
    });

    render(<Login />);

    const emailInput = screen.getByPlaceholderText('your@email.com') as HTMLInputElement;
    const passwordInput = screen.getByPlaceholderText('Enter your password') as HTMLInputElement;
    const submitButton = screen.getByRole('button') as HTMLButtonElement;

    expect(emailInput.disabled).toBe(true);
    expect(passwordInput.disabled).toBe(true);
    expect(submitButton.disabled).toBe(true);
  });

  it('should display loading text on submit button during login', () => {
    (authStore.useAuthStore as any).mockReturnValue({
      login: mockLogin,
      isLoading: true,
      error: null,
      clearError: mockClearError,
    });

    render(<Login />);

    expect(screen.getByRole('button')).toHaveTextContent('Signing in...');
  });

  it('should show error alert and allow dismissal', async () => {
    (authStore.useAuthStore as any).mockReturnValue({
      login: mockLogin,
      isLoading: false,
      error: 'Login failed',
      clearError: mockClearError,
    });

    const user = userEvent.setup();
    render(<Login />);

    expect(screen.getByText('Login failed')).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: '' });
    await user.click(closeButton);

    expect(mockClearError).toHaveBeenCalled();
  });

  it('should handle missing tenantId gracefully', async () => {
    (useParams as any).mockReturnValue({ tenantId: undefined });

    const user = userEvent.setup();
    render(<Login />);

    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Enter your password');
    const submitButton = screen.getByRole('button', { name: /Sign In/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'TestPassword123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Tenant ID is required')).toBeInTheDocument();
    });
  });

  it('should navigate to signup when signup link is clicked', async () => {
    const user = userEvent.setup();
    render(<Login />);

    const signupLink = screen.getByText('Sign up here');
    await user.click(signupLink);

    expect(mockNavigate).toHaveBeenCalledWith('/signup/demo-company');
  });

  it('should navigate to password reset when forgot password link is clicked', async () => {
    const user = userEvent.setup();
    render(<Login />);

    const forgotLink = screen.getByText('Forgot your password?');
    await user.click(forgotLink);

    expect(mockNavigate).toHaveBeenCalledWith('/reset-password/demo-company');
  });
});
