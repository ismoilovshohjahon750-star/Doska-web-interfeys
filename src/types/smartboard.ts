export interface BoardSnapshot {
  key: string;
  mac: string;
  boardId: string;
  hardwareId: string;
  roomId: string;
  roomName: string;
  isLocked: boolean;
  secondsRemaining: number;
  teacherName: string;
  appVersion: string;
  lastSeen: number;
  ip: string;
  isRegistered: boolean;
  isOnline: boolean;
}

export interface RoomRecord {
  id: string;
  name: string;
  addedBy?: string;
  addedAt?: string;
}

export interface TeacherRecord {
  id: number;
  name: string;
  addedAt?: string;
}

export interface AdminRecord {
  id: number;
  name: string;
  addedAt?: string;
}

export interface LogEntry {
  timestamp: string;
  userId: number;
  userName: string;
  role: string;
  action: string;
}

export interface PublicServerInfo {
  status: string;
  service: string;
  time: string;
  deployEpoch?: string;
  botConnected: boolean;
  botUsername: string;
  activeBoardsCount: number;
  onlineBoardsCount: number;
  roomsCount: number;
  apiVersion: string;
}

export interface ServerStatus {
  status: string;
  service: string;
  version: string;
  serverTime: string;
  botConnected: boolean;
  connectedBoardsCount: number;
  onlineBoardsCount: number;
  roomsCount: number;
  teachersCount: number;
  itAdminsCount: number;
}

export interface DashboardData {
  status: string;
  serverTime: string;
  rooms: RoomRecord[];
  boards: BoardSnapshot[];
  teachers: TeacherRecord[];
  itAdmins: AdminRecord[];
  logs: LogEntry[];
}

export interface BridgeConfig {
  defaultServerUrl: string;
  hasEnvApiKey: boolean;
  authenticated: boolean;
  role: 'ADMIN' | 'TEACHER' | null;
  username: string | null;
  avatarUrl: string | null;
  sessionToken: string | null;
}

export type WorkspaceTab = 'boards' | 'rooms' | 'teachers' | 'logs' | 'settings';
