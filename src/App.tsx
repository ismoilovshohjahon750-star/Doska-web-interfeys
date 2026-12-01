import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  DoorOpen,
  History,
  LogOut,
  Menu,
  Monitor,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  Users,
  X,
  AlertCircle,
  User,
} from 'lucide-react';
import { BoardsView } from './components/BoardsView';
import { ConnectScreen } from './components/ConnectScreen';
import { LogsView } from './components/LogsView';
import { RoomsView } from './components/RoomsView';
import { SettingsView } from './components/SettingsView';
import { TeachersView } from './components/TeachersView';
import { bridgeApi, setMemorySessionToken } from './lib/api';
import type { DashboardData, ServerStatus, WorkspaceTab } from './types/smartboard';

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

const ALL_NAV_ITEMS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'boards', label: 'Doskalar', icon: Monitor },
  { id: 'rooms', label: 'Xonalar', icon: DoorOpen },
  { id: 'teachers', label: 'Ōqituvçilar', icon: Users },
  { id: 'logs', label: 'Kiriş jurnali', icon: History },
  { id: 'settings', label: 'Sozlamalar', icon: Settings },
];

export default function App() {
  const [bootstrapping, setBootstrapping] = useState(true);
  const [connected, setConnected] = useState(false);
  const [userRole, setUserRole] = useState<'ADMIN' | 'TEACHER' | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState('https://mukamal-doska.onrender.com');

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('boards');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null);
  const [pollIntervalMs, setPollIntervalMs] = useState<number>(4000);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        try {
          localStorage.setItem('smartboard-web-theme', 'dark');
        } catch {}
      } else {
        document.documentElement.classList.remove('dark');
        try {
          localStorage.setItem('smartboard-web-theme', 'light');
        } catch {}
      }
      return next;
    });
  };

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3500);
  }, []);

  const refreshAll = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingData(true);
    }
    setDataError(null);
    try {
      const [statusRes, dataRes] = await Promise.all([
        bridgeApi.getStatus(),
        bridgeApi.getData(150),
      ]);
      setServerStatus(statusRes);
      setData(dataRes);
    } catch (err) {
      const status = (err as Error & { status?: number })?.status;
      if (status === 401 || status === 403) {
        setMemorySessionToken(null);
        setConnected(false);
        setUserRole(null);
        setUsername(null);
        setAvatarUrl(null);
        setData(null);
        setServerStatus(null);
        return;
      }
      setDataError(err instanceof Error ? err.message : 'Ma’lumotlarni yangilab bōlmadi');
    } finally {
      if (!silent) {
        setLoadingData(false);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const cfg = await bridgeApi.getConfig();
        if (!mounted) return;
        if (cfg.defaultServerUrl) {
          setServerUrl(cfg.defaultServerUrl);
        }
        if (cfg.authenticated && cfg.sessionToken) {
          setMemorySessionToken(cfg.sessionToken);
          setUserRole(cfg.role);
          setUsername(cfg.username);
          setAvatarUrl(cfg.avatarUrl);
          setConnected(true);
        }
      } catch {
        // Initial boot fallback
      } finally {
        if (mounted) {
          setBootstrapping(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Load initial data when connected + periodic sync
  useEffect(() => {
    if (!connected) return;
    void refreshAll(false);
    if (pollIntervalMs <= 0) return;

    const interval = setInterval(() => {
      void refreshAll(true);
    }, pollIntervalMs);
    return () => clearInterval(interval);
  }, [connected, pollIntervalMs, refreshAll]);

  // Smooth 1-second local countdown tick between server polls
  useEffect(() => {
    if (!connected) return;
    const ticker = setInterval(() => {
      setData((prev) => {
        if (!prev || !Array.isArray(prev.boards)) return prev;
        let changed = false;
        const nextBoards = prev.boards.map((b) => {
          if (b.isOnline && !b.isLocked && b.secondsRemaining > 0) {
            changed = true;
            return { ...b, secondsRemaining: Math.max(0, b.secondsRemaining - 1) };
          }
          return b;
        });
        return changed ? { ...prev, boards: nextBoards } : prev;
      });
    }, 1000);
    return () => clearInterval(ticker);
  }, [connected]);

  const handleConnected = (payload: {
    role: 'ADMIN' | 'TEACHER';
    username: string;
    avatarUrl: string | null;
    sessionToken: string;
    serverStatus: ServerStatus | null;
    warning?: string | null;
  }) => {
    setMemorySessionToken(payload.sessionToken);
    setUserRole(payload.role);
    setUsername(payload.username);
    setAvatarUrl(payload.avatarUrl);
    setServerStatus(payload.serverStatus);
    setDataError(payload.warning || null);
    setConnected(true);
    setActiveTab('boards');
  };

  const handleLogout = async () => {
    try {
      await bridgeApi.logout();
    } catch {
      // ignore
    }
    setMemorySessionToken(null);
    setConnected(false);
    setUserRole(null);
    setUsername(null);
    setAvatarUrl(null);
    setData(null);
    setServerStatus(null);
  };

  const handleUpdateAvatar = async (newAvatarUrl: string) => {
    const res = await bridgeApi.updateProfile(newAvatarUrl);
    setAvatarUrl(res.avatarUrl);
    showToast('success', 'Profil rasmi muvaffaqiyatli saqlandi');
  };

  const navItems = userRole === 'TEACHER'
    ? ALL_NAV_ITEMS.filter((item) => item.id === 'boards' || item.id === 'settings')
    : ALL_NAV_ITEMS;

  const handleUnlock = async (targetRoomId: string, durationMinutes: number, teacherName?: string) => {
    const key = `${targetRoomId}:unlock`;
    setActionLoadingKey(key);
    try {
      const activeTeacherName = userRole === 'TEACHER' ? (username || 'Ōqituvçi') : (teacherName || username || 'Admin');
      const res = await bridgeApi.unlockBoard({ targetRoomId, durationMinutes, teacherName: activeTeacherName });
      showToast('success', `Dars boşlandi (${res.durationMinutes} daqiqa) · ${res.targetRoomId}`);
      await refreshAll(true);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Doskani oçib bōlmadi');
    } finally {
      setActionLoadingKey(null);
    }
  };

  const handleLock = async (targetRoomId: string, reason?: string) => {
    const key = `${targetRoomId}:lock`;
    setActionLoadingKey(key);
    try {
      const res = await bridgeApi.lockBoard({ targetRoomId, reason });
      showToast('success', `Doska qulflandi · ${res.targetRoomId}`);
      await refreshAll(true);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Doskani qulflab bōlmadi');
    } finally {
      setActionLoadingKey(null);
    }
  };

  const handleExtend = async (targetRoomId: string, minutes: number) => {
    const key = `${targetRoomId}:extend`;
    setActionLoadingKey(key);
    try {
      const res = await bridgeApi.extendBoard({ targetRoomId, minutes });
      showToast('success', `+${res.minutes} daqiqa qōşildi · ${res.targetRoomId}`);
      await refreshAll(true);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Vaqtni uzaytirib bōlmadi');
    } finally {
      setActionLoadingKey(null);
    }
  };

  const handleSaveRoom = async (id: string, name: string) => {
    await bridgeApi.saveRoom({ id, name });
    showToast('success', `Xona saqlandi: ${name}`);
    await refreshAll(true);
  };

  const handleDeleteRoom = async (id: string) => {
    await bridgeApi.deleteRoom(id);
    showToast('success', `Xona ōçirildi (${id})`);
    await refreshAll(true);
  };

  const handleSaveTeacher = async (id: number, name: string, password: string) => {
    await bridgeApi.saveTeacher({ id, name, password });
    showToast('success', `Ōqituvçi saqlandi: ${name}`);
    await refreshAll(true);
  };

  const handleDeleteTeacher = async (id: number) => {
    await bridgeApi.deleteTeacher(id);
    showToast('success', `Ōqituvçi ōçirildi (${id})`);
    await refreshAll(true);
  };

  const handleResetSystem = async () => {
    const res = await bridgeApi.resetSystem(true);
    showToast('success', res.message || 'Baza ma’lumotlari tōliq tozalandi');
    await refreshAll(true);
  };

  if (bootstrapping) {
    return (
      <div className="min-h-screen bg-[#F4F5EF] dark:bg-[#0F1F17] flex items-center justify-center">
        <div className="text-sm text-[#3D4337] dark:text-[#A9B8A4]">Yuklanmoqda...</div>
      </div>
    );
  }

  if (!connected) {
    return (
      <ConnectScreen
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onConnected={handleConnected}
      />
    );
  }

  const currentNav = navItems.find((item) => item.id === activeTab) || navItems[0];

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        <div className="px-2.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-[#C7CBB8] dark:border-[#3D4337] flex items-center justify-center p-1 shrink-0">
            <img
              src="/assets/aistudio/1795889429398-removebg-preview_8b23da96.png"
              alt="SmartBoard 86 Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-[#0F1F17] dark:text-[#ECEEE6] whitespace-nowrap">
            SmartBoard 86
          </span>
        </div>

        <nav className="space-y-1" aria-label="Asosiy menyu">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#1E3A2E] text-[#F4F5EF] dark:bg-[#3E5A3F] dark:text-[#F4F5EF] font-semibold'
                    : 'text-[#3D4337] dark:text-[#A9B8A4] hover:bg-[#ECEEE4] dark:hover:bg-[#1E3A2E]/70 hover:text-[#0F1F17] dark:hover:text-[#ECEEE6]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-[#C7CBB8]/80 dark:border-[#263D30] space-y-2.5">
        <div className="px-3 py-2.5 flex items-center gap-3 rounded-xl bg-[#ECEEE4]/70 dark:bg-[#1E3A2E]/55 border border-[#C7CBB8]/80 dark:border-[#2E493B]">
          <div className="w-9 h-9 rounded-full bg-[#C7CBB8]/60 dark:bg-[#3D4337] overflow-hidden shrink-0 flex items-center justify-center text-[#3D4337] dark:text-[#C7CBB8]">
            {avatarUrl ? (
              <img src={avatarUrl} alt={username || 'Profil'} className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-xs text-[#0F1F17] dark:text-[#ECEEE6] truncate">
              {username || (userRole === 'ADMIN' ? 'Admin' : 'Ōqituvçi')}
            </div>
            <div className="text-[11px] text-[#3E5A3F] dark:text-[#A6B9A0] font-medium truncate">
              {userRole === 'ADMIN' ? 'Administrator' : 'Ōqituvçi'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#8B322C] dark:text-[#E5A39E] hover:bg-[#F8EAE8] dark:hover:bg-[#331A18] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Çiqiş</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F5EF] text-[#0F1F17] dark:bg-[#0F1F17] dark:text-[#ECEEE6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 border-r border-[#C7CBB8]/80 dark:border-[#263D30] bg-[#FAFAF6] dark:bg-[#14251C] p-4 flex-col sticky top-0 h-screen">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F1F17]/65 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-[#FAFAF6] dark:bg-[#14251C] border-r border-[#C7CBB8]/80 dark:border-[#263D30] p-4 flex flex-col h-full">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Menyuni yopiş"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#3D4337] dark:text-[#C7CBB8] hover:bg-[#ECEEE4] dark:hover:bg-[#1E3A2E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, concise action on right */}
        <header className="sticky top-0 z-30 border-b border-[#C7CBB8]/80 dark:border-[#263D30] bg-[#FAFAF6]/95 dark:bg-[#14251C]/95 backdrop-blur-sm px-4 sm:px-6 py-3.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menyuni oçiş"
              className="lg:hidden p-2 -ml-1 rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] text-[#0F1F17] dark:text-[#ECEEE6] bg-white dark:bg-[#1E3A2E] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <img
                src="/assets/aistudio/1795889429398-removebg-preview_8b23da96.png"
                alt="SmartBoard 86 Logo"
                className="w-5 h-5 object-contain lg:hidden"
              />
              <span className="text-[#6B7F67] dark:text-[#8E9F89] hidden sm:inline whitespace-nowrap">
                SmartBoard 86
              </span>
              <span className="text-[#C7CBB8] dark:text-[#3D4337] hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-[#0F1F17] dark:text-[#ECEEE6] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {data?.serverTime && (
              <span className="hidden md:inline text-xs font-mono tabular-nums text-[#3D4337] dark:text-[#A9B8A4] whitespace-nowrap">
                {data.serverTime}
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Mavzuni almaştiriş"
              className="h-9 px-2.5 rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#1E3A2E] text-[#3D4337] dark:text-[#C7CBB8] hover:bg-[#ECEEE4] dark:hover:bg-[#294A3B] transition-colors inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              disabled={loadingData}
              onClick={() => void refreshAll(false)}
              className="h-9 px-3.5 rounded-lg bg-[#1E3A2E] dark:bg-[#3E5A3F] hover:bg-[#3E5A3F] dark:hover:bg-[#4D6F4E] text-[#F4F5EF] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Yangilaş</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-6 max-w-7xl w-full mx-auto">
          {dataError && (
            <div
              role="alert"
              className="mb-5 border border-[#DFB9B5] dark:border-[#6A322D] bg-[#F8EAE8] dark:bg-[#331A18] rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-sm text-[#7F2F2A] dark:text-[#F0B4AE]"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{dataError}</span>
              </div>
              <button
                type="button"
                onClick={() => void refreshAll(false)}
                className="text-xs font-semibold underline cursor-pointer shrink-0"
              >
                Qayta uriniş
              </button>
            </div>
          )}

          {activeTab === 'boards' && (
            <BoardsView
              rooms={Array.isArray(data?.rooms) ? data.rooms : []}
              boards={Array.isArray(data?.boards) ? data.boards : []}
              loading={loadingData}
              actionLoadingKey={actionLoadingKey}
              onUnlock={handleUnlock}
              onLock={handleLock}
              onExtend={handleExtend}
              onAssignRoom={handleSaveRoom}
              userRole={userRole}
            />
          )}

          {activeTab === 'rooms' && userRole === 'ADMIN' && (
            <RoomsView
              rooms={Array.isArray(data?.rooms) ? data.rooms : []}
              boards={Array.isArray(data?.boards) ? data.boards : []}
              loading={loadingData}
              onSaveRoom={handleSaveRoom}
              onDeleteRoom={handleDeleteRoom}
            />
          )}

          {activeTab === 'teachers' && userRole === 'ADMIN' && (
            <TeachersView
              teachers={Array.isArray(data?.teachers) ? data.teachers : []}
              itAdmins={Array.isArray(data?.itAdmins) ? data.itAdmins : []}
              loading={loadingData}
              onSaveTeacher={handleSaveTeacher}
              onDeleteTeacher={handleDeleteTeacher}
            />
          )}

          {activeTab === 'logs' && userRole === 'ADMIN' && (
            <LogsView logs={Array.isArray(data?.logs) ? data.logs : []} loading={loadingData} />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              serverUrl={serverUrl}
              serverStatus={serverStatus}
              pollIntervalMs={pollIntervalMs}
              isDark={isDark}
              username={username}
              userRole={userRole}
              avatarUrl={avatarUrl}
              onChangePollInterval={setPollIntervalMs}
              onToggleTheme={toggleTheme}
              onUpdateAvatar={handleUpdateAvatar}
              onLogout={handleLogout}
              onResetSystem={userRole === 'ADMIN' ? handleResetSystem : undefined}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg flex items-center gap-2.5 ${
            toast.type === 'success'
              ? 'bg-[#FAFAF6] dark:bg-[#16291F] border-[#6B7F67] dark:border-[#3E5A3F] text-[#1E3A2E] dark:text-[#C7CBB8]'
              : 'bg-[#FAFAF6] dark:bg-[#331A18] border-[#DFB9B5] dark:border-[#6A322D] text-[#7F2F2A] dark:text-[#F0B4AE]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
