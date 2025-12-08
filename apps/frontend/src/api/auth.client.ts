import axios, { AxiosInstance } from 'axios';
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

class AuthClient {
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
              const response = await axios.post(
                `${this.baseURL}/auth/refresh`,
                { refreshToken },
              );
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
    const response = await this.apiClient.post(`/auth/login/${tenantId}`, request);
    const { accessToken, refreshToken } = response.data;

    this.setAccessToken(accessToken);
    this.setRefreshToken(refreshToken);
    this.setTenantId(tenantId);

    return response.data;
  }

  async signUp(tenantId: string, request: SignUpRequest): Promise<AuthResponse> {
    const response = await this.apiClient.post(`/auth/signup/${tenantId}`, request);
    const { accessToken, refreshToken } = response.data;

    this.setAccessToken(accessToken);
    this.setRefreshToken(refreshToken);
    this.setTenantId(tenantId);

    return response.data;
  }

  async logout(): Promise<void> {
    try {
      await this.apiClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearTokens();
    }
  }

  async getCurrentUser() {
    const response = await this.apiClient.post('/auth/me');
    return response.data;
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
      httpOnly: false, // Set to true in production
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
}

export const authClient = new AuthClient();
