import type {
  BridgeConfig,
  DashboardData,
  PublicServerInfo,
  RoomRecord,
  ServerStatus,
  TeacherRecord,
} from '../types/smartboard';

let memorySessionToken: string | null = null;

export function setMemorySessionToken(token: string | null): void {
  memorySessionToken = token;
}

export function getMemorySessionToken(): string | null {
  return memorySessionToken;
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes((options.method || 'GET').toUpperCase())) {
    headers.set('X-Requested-With', 'SmartBoard-Web');
  }
  if (memorySessionToken) {
    headers.set('Authorization', `Bearer ${memorySessionToken}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorMessage =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error
        : `Server xatosi (${response.status})`;
    const err = new Error(errorMessage) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  return payload as T;
}

export const bridgeApi = {
  getConfig(): Promise<BridgeConfig> {
    return requestJson<BridgeConfig>('/api/bridge/config');
  },

  getProfile(): Promise<{ status: string; username: string; role: string; avatarUrl: string | null }> {
    return requestJson('/api/bridge/profile');
  },

  updateProfile(avatarUrl: string): Promise<{ status: string; avatarUrl: string }> {
    return requestJson('/api/bridge/profile', {
      method: 'POST',
      body: JSON.stringify({ avatarUrl }),
    });
  },

  login(payload: { username: string; password: string }): Promise<{
    status: string;
    role: 'ADMIN' | 'TEACHER';
    username: string;
    avatarUrl: string | null;
    sessionToken: string;
    serverStatus: ServerStatus | null;
    warning?: string | null;
  }> {
    return requestJson('/api/bridge/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<{ status: string }> {
    return requestJson('/api/bridge/logout', { method: 'POST' });
  },

  getStatus(): Promise<ServerStatus> {
    return requestJson<ServerStatus>('/api/bridge/status');
  },

  async getData(limit = 150): Promise<DashboardData> {
    const raw = await requestJson<Partial<DashboardData>>(`/api/bridge/data?limit=${limit}`);
    return {
      status: typeof raw?.status === 'string' ? raw.status : 'ok',
      serverTime: typeof raw?.serverTime === 'string' ? raw.serverTime : '',
      rooms: Array.isArray(raw?.rooms) ? raw.rooms : [],
      boards: Array.isArray(raw?.boards) ? raw.boards : [],
      teachers: Array.isArray(raw?.teachers) ? raw.teachers : [],
      itAdmins: Array.isArray(raw?.itAdmins) ? raw.itAdmins : [],
      logs: Array.isArray(raw?.logs) ? raw.logs : [],
    };
  },

  unlockBoard(payload: { targetRoomId: string; teacherName?: string; durationMinutes: number }): Promise<{
    status: string;
    action: string;
    targetRoomId: string;
    teacherName: string;
    durationMinutes: number;
    serverTime: string;
  }> {
    return requestJson('/api/bridge/board/unlock', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  lockBoard(payload: { targetRoomId: string; reason?: string }): Promise<{
    status: string;
    action: string;
    targetRoomId: string;
    reason: string;
    serverTime: string;
  }> {
    return requestJson('/api/bridge/board/lock', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  extendBoard(payload: { targetRoomId: string; minutes: number }): Promise<{
    status: string;
    action: string;
    targetRoomId: string;
    minutes: number;
    serverTime: string;
  }> {
    return requestJson('/api/bridge/board/extend', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getRooms(): Promise<{ status: string; rooms: RoomRecord[] }> {
    return requestJson('/api/bridge/rooms');
  },

  saveRoom(payload: { id: string; name: string }): Promise<{ status: string; id: string; name: string }> {
    return requestJson('/api/bridge/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteRoom(id: string): Promise<{ status: string; deletedId: string }> {
    return requestJson(`/api/bridge/rooms/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  getTeachers(): Promise<{ status: string; teachers: TeacherRecord[] }> {
    return requestJson('/api/bridge/teachers');
  },

  saveTeacher(payload: { id: number; name: string; password: string }): Promise<{ status: string; id: number; name: string }> {
    return requestJson('/api/bridge/teachers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteTeacher(id: number): Promise<{ status: string; deletedId: number }> {
    return requestJson(`/api/bridge/teachers/${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
    });
  },

  getLogs(limit = 150): Promise<{ status: string; logs: DashboardData['logs'] }> {
    return requestJson(`/api/bridge/logs?limit=${limit}`);
  },

  resetSystem(confirm = true): Promise<{
    status: string;
    message: string;
    deployEpoch?: string;
    serverTime?: string;
  }> {
    return requestJson('/api/bridge/reset', {
      method: 'POST',
      body: JSON.stringify({ confirm }),
    });
  },
};
