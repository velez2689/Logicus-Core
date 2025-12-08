import axios, { AxiosInstance } from 'axios';
import { supabase } from './supabase.client';
import Cookies from 'js-cookie';

interface LoginRequest {
  email: string;
  password: string;
}

interface SignUpRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
  };
}

class SupabaseAuthClient {
  private apiClient: AxiosInstance;
  private baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

  constructor() {
    this.apiClient = axios.create({
      baseURL: this.baseURL,
      withCredentials: true,
    });

    // Add token to requests
    this.apiClient.interceptors.request.use((config) => {
      const token = this.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle token refresh
    this.apiClient.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = this.getRefreshToken();
            if (refreshToken) {
              const response = await this.apiClient.post('/auth/refresh', {
                refreshToken,
              });
              const { accessToken } = response.data;
              this.setAccessToken(accessToken);
              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              return this.apiClient(originalRequest);
            }
          } catch (refreshError) {
            this.clearTokens();
            window.location.href = '/login';
          }
        }

        return Promise.reject(error);
      },
    );
  }

  async login(tenantId: string, request: LoginRequest): Promise<AuthResponse> {
    // Use Supabase for authentication
    const { data, error } = await supabase.auth.signInWithPassword({
      email: request.email,
      password: request.password,
    });

    if (error || !data.session) {
      throw new Error(error?.message || 'Login failed');
    }

    // Get user profile from backend API
    try {
      const response = await this.apiClient.post(`/auth/login/${tenantId}`, request);
      const { accessToken, refreshToken, user } = response.data;

      this.setAccessToken(accessToken);
      this.setRefreshToken(refreshToken);
      this.setTenantId(tenantId);

      return { accessToken, refreshToken, user };
    } catch (apiError) {
      // If backend call fails but Supabase succeeded, use Supabase tokens
      this.setAccessToken(data.session.access_token);
      this.setRefreshToken(data.session.refresh_token);
      this.setTenantId(tenantId);

      return {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token || '',
        user: {
          id: data.user?.id || '',
          email: data.user?.email || '',
          firstName: '',
          lastName: '',
          roles: [],
        },
      };
    }
  }

  async signUp(
    tenantId: string,
    request: SignUpRequest,
  ): Promise<AuthResponse> {
    // First create user in Supabase
    const { data, error } = await supabase.auth.signUp({
      email: request.email,
      password: request.password,
    });

    if (error || !data.user) {
      throw new Error(error?.message || 'Sign up failed');
    }

    // Then create user profile in backend
    try {
      const response = await this.apiClient.post(`/auth/signup/${tenantId}`, request);
      const { accessToken, refreshToken, user } = response.data;

      this.setAccessToken(accessToken);
      this.setRefreshToken(refreshToken);
      this.setTenantId(tenantId);

      return { accessToken, refreshToken, user };
    } catch (apiError) {
      // If backend signup fails, delete Supabase user (rollback)
      await supabase.auth.admin?.deleteUser(data.user.id);
      throw apiError;
    }
  }

  async logout(): Promise<void> {
    try {
      await this.apiClient.post('/auth/logout');
    } catch (error) {
      console.error('Backend logout error:', error);
    }

    // Sign out from Supabase
    await supabase.auth.signOut();

    // Clear all tokens
    this.clearTokens();
  }

  async getCurrentUser() {
    // Get session from Supabase
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return null;
    }

    // Get user profile from backend
    try {
      const response = await this.apiClient.post('/auth/me');
      return response.data.user;
    } catch (error) {
      console.error('Error fetching current user:', error);
      return null;
    }
  }

  private setAccessToken(token: string): void {
    Cookies.set('accessToken', token, {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      expires: 1 / 24 / 4, // 15 minutes
    });
    localStorage.setItem('accessToken', token);
  }

  private getAccessToken(): string | null {
    return localStorage.getItem('accessToken') || Cookies.get('accessToken') || null;
  }

  private setRefreshToken(token: string): void {
    Cookies.set('refreshToken', token, {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      httpOnly: false,
      expires: 7,
    });
    localStorage.setItem('refreshToken', token);
  }

  private getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken') || Cookies.get('refreshToken') || null;
  }

  private setTenantId(tenantId: string): void {
    localStorage.setItem('tenantId', tenantId);
  }

  getTenantId(): string | null {
    return localStorage.getItem('tenantId');
  }

  private clearTokens(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('tenantId');
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  /**
   * Get current Supabase session
   */
  async getSession() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session;
  }

  /**
   * Listen for auth state changes
   */
  onAuthStateChange(callback: (authenticated: boolean) => void) {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      callback(!!session);
    });

    return subscription;
  }
}

export const authClient = new SupabaseAuthClient();
