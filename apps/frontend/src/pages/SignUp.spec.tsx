import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@/test/test-utils';
import SignUp from './SignUp';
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

describe('SignUp Component', () => {
  const mockNavigate = vi.fn();
  const mockSignUp = vi.fn();
  const mockClearError = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock useParams
    (useParams as any).mockReturnValue({ tenantId: 'demo-company' });

    // Mock useNavigate
    (useNavigate as any).mockReturnValue(mockNavigate);

    // Mock useAuthStore
    (authStore.useAuthStore as any).mockReturnValue({
      signUp: mockSignUp,
      isLoading: false,
      error: null,
      clearError: mockClearError,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should render signup form with all required fields', () => {
    render(<SignUp />);

    expect(screen.getByText('Create Account')).toBeInTheDocument();
    expect(screen.getByText('Join Logicus Core ERP')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('John')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Doe')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('your@email.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Create a strong password')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Confirm your password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create Account/i })).toBeInTheDocument();
  });

  it('should show sign in link', () => {
    render(<SignUp />);

    expect(screen.getByText('Already have an account?')).toBeInTheDocument();
    expect(screen.getByText('Sign in here')).toBeInTheDocument();
  });

  it('should successfully submit signup form with valid credentials', async () => {
    mockSignUp.mockResolvedValueOnce(undefined);

    const user = userEvent.setup();
    render(<SignUp />);

    const firstNameInput = screen.getByPlaceholderText('John');
    const lastNameInput = screen.getByPlaceholderText('Doe');
    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Create a strong password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm your password');
    const submitButton = screen.getByRole('button', { name: /Create Account/i });

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'john@example.com');
    await user.type(passwordInput, 'TestPassword123!');
    await user.type(confirmPasswordInput, 'TestPassword123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith(
        'demo-company',
        'john@example.com',
        'TestPassword123!',
        'John',
        'Doe',
      );
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard/demo-company');
    });
  });

  it('should show password strength indicator when typing password', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const passwordInput = screen.getByPlaceholderText('Create a strong password');

    // Initially no strength indicator
    expect(screen.queryByText('Password Strength')).not.toBeInTheDocument();

    // Type password to show indicator
    await user.type(passwordInput, 'Test');

    await waitFor(() => {
      expect(screen.getByText('Password Strength')).toBeInTheDocument();
    });
  });

  it('should validate password requirements', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const firstNameInput = screen.getByPlaceholderText('John');
    const lastNameInput = screen.getByPlaceholderText('Doe');
    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Create a strong password');
    const submitButton = screen.getByRole('button', { name: /Create Account/i });

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'john@example.com');
    await user.type(passwordInput, 'short');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    });
  });

  it('should require password to contain uppercase and lowercase letters and numbers', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const firstNameInput = screen.getByPlaceholderText('John');
    const lastNameInput = screen.getByPlaceholderText('Doe');
    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Create a strong password');
    const submitButton = screen.getByRole('button', { name: /Create Account/i });

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'john@example.com');
    await user.type(passwordInput, 'onlylowercase');
    await user.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText('Password must contain uppercase, lowercase, and numbers'),
      ).toBeInTheDocument();
    });
  });

  it('should validate that passwords match', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const firstNameInput = screen.getByPlaceholderText('John');
    const lastNameInput = screen.getByPlaceholderText('Doe');
    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Create a strong password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm your password');
    const submitButton = screen.getByRole('button', { name: /Create Account/i });

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'john@example.com');
    await user.type(passwordInput, 'TestPassword123!');
    await user.type(confirmPasswordInput, 'DifferentPassword123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    });
  });

  it('should handle signup error gracefully', async () => {
    mockSignUp.mockRejectedValueOnce(new Error('Email already exists'));
    (authStore.useAuthStore as any).mockReturnValue({
      signUp: mockSignUp,
      isLoading: false,
      error: 'Email already exists',
      clearError: mockClearError,
    });

    const user = userEvent.setup();
    render(<SignUp />);

    const firstNameInput = screen.getByPlaceholderText('John');
    const lastNameInput = screen.getByPlaceholderText('Doe');
    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Create a strong password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm your password');
    const submitButton = screen.getByRole('button', { name: /Create Account/i });

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'existing@example.com');
    await user.type(passwordInput, 'TestPassword123!');
    await user.type(confirmPasswordInput, 'TestPassword123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Email already exists')).toBeInTheDocument();
    });
  });

  it('should require all fields to be filled', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const submitButton = screen.getByRole('button', { name: /Create Account/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Please enter your first name')).toBeInTheDocument();
      expect(screen.getByText('Please enter your last name')).toBeInTheDocument();
      expect(screen.getByText('Please enter your email')).toBeInTheDocument();
      expect(screen.getByText('Please enter a password')).toBeInTheDocument();
    });
  });

  it('should validate email format', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const firstNameInput = screen.getByPlaceholderText('John');
    const lastNameInput = screen.getByPlaceholderText('Doe');
    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Create a strong password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm your password');
    const submitButton = screen.getByRole('button', { name: /Create Account/i });

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'invalid-email');
    await user.type(passwordInput, 'TestPassword123!');
    await user.type(confirmPasswordInput, 'TestPassword123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Please enter a valid email')).toBeInTheDocument();
    });
  });

  it('should disable form inputs while loading', () => {
    (authStore.useAuthStore as any).mockReturnValue({
      signUp: mockSignUp,
      isLoading: true,
      error: null,
      clearError: mockClearError,
    });

    render(<SignUp />);

    const firstNameInput = screen.getByPlaceholderText('John') as HTMLInputElement;
    const lastNameInput = screen.getByPlaceholderText('Doe') as HTMLInputElement;
    const emailInput = screen.getByPlaceholderText('your@email.com') as HTMLInputElement;
    const passwordInput = screen.getByPlaceholderText('Create a strong password') as HTMLInputElement;
    const submitButton = screen.getByRole('button') as HTMLButtonElement;

    expect(firstNameInput.disabled).toBe(true);
    expect(lastNameInput.disabled).toBe(true);
    expect(emailInput.disabled).toBe(true);
    expect(passwordInput.disabled).toBe(true);
    expect(submitButton.disabled).toBe(true);
  });

  it('should display loading text on submit button during signup', () => {
    (authStore.useAuthStore as any).mockReturnValue({
      signUp: mockSignUp,
      isLoading: true,
      error: null,
      clearError: mockClearError,
    });

    render(<SignUp />);

    expect(screen.getByRole('button')).toHaveTextContent('Creating account...');
  });

  it('should handle missing tenantId gracefully', async () => {
    (useParams as any).mockReturnValue({ tenantId: undefined });

    const user = userEvent.setup();
    render(<SignUp />);

    const firstNameInput = screen.getByPlaceholderText('John');
    const lastNameInput = screen.getByPlaceholderText('Doe');
    const emailInput = screen.getByPlaceholderText('your@email.com');
    const passwordInput = screen.getByPlaceholderText('Create a strong password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm your password');
    const submitButton = screen.getByRole('button', { name: /Create Account/i });

    await user.type(firstNameInput, 'John');
    await user.type(lastNameInput, 'Doe');
    await user.type(emailInput, 'john@example.com');
    await user.type(passwordInput, 'TestPassword123!');
    await user.type(confirmPasswordInput, 'TestPassword123!');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Tenant ID is required')).toBeInTheDocument();
    });
  });

  it('should navigate to login when signin link is clicked', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const signinLink = screen.getByText('Sign in here');
    await user.click(signinLink);

    expect(mockNavigate).toHaveBeenCalledWith('/login/demo-company');
  });

  it('should show password strength color change based on strength', async () => {
    const user = userEvent.setup();
    render(<SignUp />);

    const passwordInput = screen.getByPlaceholderText('Create a strong password');

    // Weak password
    await user.type(passwordInput, 'weak');

    await waitFor(() => {
      const progressBar = screen.getByText('Password Strength').closest('div')?.querySelector('[role="progressbar"]');
      expect(progressBar).toBeInTheDocument();
    });
  });
});
