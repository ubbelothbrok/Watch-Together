import type {
  RegisterInput,
  LoginInput,
  UserPublic,
  UpdateProfileInput,
  CreateRoomInput,
  JoinRoomInput,
  UpdateRoomInput,
  RoomPublic,
  RoomWithMembers,
  VideoPublic,
  AddVideoInput,
  ChatMessagePublic,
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

  // --- Room Endpoints ---
  async createRoom(input: CreateRoomInput): Promise<RoomPublic> {
    return this.request<RoomPublic>('/api/v1/rooms', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getRoom(roomId: string): Promise<RoomWithMembers> {
    return this.request<RoomWithMembers>(`/api/v1/rooms/${roomId}`);
  }

  async getUserRooms(): Promise<RoomPublic[]> {
    return this.request<RoomPublic[]>('/api/v1/rooms');
  }

  async getPublicRooms(): Promise<RoomWithMembers[]> {
    return this.request<RoomWithMembers[]>('/api/v1/rooms/public');
  }

  async joinRoom(input: JoinRoomInput): Promise<RoomWithMembers> {
    return this.request<RoomWithMembers>('/api/v1/rooms/join', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async leaveRoom(roomId: string): Promise<void> {
    await this.request<{ message: string }>(`/api/v1/rooms/${roomId}/members/me`, {
      method: 'DELETE',
    });
  }

  async updateRoom(roomId: string, input: UpdateRoomInput): Promise<RoomPublic> {
    return this.request<RoomPublic>(`/api/v1/rooms/${roomId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }

  async deleteRoom(roomId: string): Promise<void> {
    await this.request<{ message: string }>(`/api/v1/rooms/${roomId}`, {
      method: 'DELETE',
    });
  }

  async kickMember(roomId: string, userId: string): Promise<void> {
    await this.request<{ message: string }>(`/api/v1/rooms/${roomId}/members/${userId}`, {
      method: 'DELETE',
    });
  }

  async transferOwnership(roomId: string, newOwnerId: string): Promise<void> {
    await this.request<{ message: string }>(`/api/v1/rooms/${roomId}/transfer-owner`, {
      method: 'POST',
      body: JSON.stringify({ newOwnerId }),
    });
  }

  // --- Video Endpoints ---
  async addVideo(roomId: string, input: AddVideoInput): Promise<VideoPublic> {
    return this.request<VideoPublic>(`/api/v1/rooms/${roomId}/videos`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getRoomVideos(roomId: string): Promise<VideoPublic[]> {
    return this.request<VideoPublic[]>(`/api/v1/rooms/${roomId}/videos`);
  }

  async selectVideo(roomId: string, videoId: string): Promise<VideoPublic> {
    return this.request<VideoPublic>(`/api/v1/rooms/${roomId}/videos/${videoId}/select`, {
      method: 'POST',
    });
  }

  async removeVideo(roomId: string, videoId: string): Promise<void> {
    await this.request<{ message: string }>(`/api/v1/rooms/${roomId}/videos/${videoId}`, {
      method: 'DELETE',
    });
  }

  // --- Chat Endpoints ---
  async getRoomMessages(roomId: string, page = 1, perPage = 50): Promise<ChatMessagePublic[]> {
    return this.request<ChatMessagePublic[]>(`/api/v1/rooms/${roomId}/messages?page=${page}&perPage=${perPage}`);
  }
}

export const api = new ApiClient();
