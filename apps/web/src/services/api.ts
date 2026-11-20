import type {
  RegisterInput,
  LoginInput,
  UserPublic,
  UpdateProfileInput,
  ApiResponse,
} from '@watch-together/shared';

const API_BASE_URL = process.env['NEXT_PUBLIC_API_URL'] || 'http://localhost:4000';

class ApiClient {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    const data: ApiResponse<T> = await res.json();

    if (!res.ok || !data.success) {
      const errorMsg = data.error?.message || `Request failed with status ${res.status}`;
      const err = new Error(errorMsg) as Error & { code?: string; details?: Record<string, string[]> };
      err.code = data.error?.code;
      err.details = data.error?.details;
      throw err;
    }

    return data.data as T;
  }

  // --- Auth Endpoints ---
  async register(input: RegisterInput): Promise<UserPublic> {
    return this.request<UserPublic>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async login(input: LoginInput): Promise<UserPublic> {
    return this.request<UserPublic>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async logout(): Promise<void> {
    await this.request<{ message: string }>('/api/v1/auth/logout', {
      method: 'POST',
    });
  }

  async getMe(): Promise<UserPublic> {
    return this.request<UserPublic>('/api/v1/auth/me');
  }

  // --- User Profile ---
  async updateProfile(input: UpdateProfileInput): Promise<UserPublic> {
    return this.request<UserPublic>('/api/v1/users/me', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }
}

export const api = new ApiClient();
