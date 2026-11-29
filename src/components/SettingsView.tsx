import React, { useState } from 'react';
import { AlertTriangle, Camera, LogOut, Moon, RotateCcw, Server, Sun, User } from 'lucide-react';
import type { ServerStatus } from '../types/smartboard';

interface SettingsViewProps {
  serverUrl: string;
  serverStatus: ServerStatus | null;
  pollIntervalMs: number;
  isDark: boolean;
  username: string | null;
  userRole: 'ADMIN' | 'TEACHER' | null;
  avatarUrl: string | null;
  onChangePollInterval: (ms: number) => void;
  onToggleTheme: () => void;
  onUpdateAvatar: (newAvatarUrl: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onResetSystem?: () => Promise<void>;
}

export function SettingsView({
  serverUrl,
  serverStatus,
  pollIntervalMs,
  isDark,
  username,
  userRole,
  avatarUrl,
  onChangePollInterval,
  onToggleTheme,
  onUpdateAvatar,
  onLogout,
  onResetSystem,
}: SettingsViewProps) {
  const [avatarInput, setAvatarInput] = useState(avatarUrl || '');
  const [updatingAvatar, setUpdatingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024 * 2) {
      setAvatarError('Rasm hajmi 2MB dan oşmasligi kerak');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result || '');
      setAvatarInput(result);
      setAvatarError(null);
      setUpdatingAvatar(true);
      try {
        await onUpdateAvatar(result);
      } catch (err) {
        setAvatarError(err instanceof Error ? err.message : 'Rasmni saqlab bōlmadi');
      } finally {
        setUpdatingAvatar(false);
      }
    };
    reader.onerror = () => {
      setAvatarError('Rasmni ōqişda xatolik');
    };
    reader.readAsDataURL(file);
  };

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAvatarError(null);
    setUpdatingAvatar(true);
    try {
      await onUpdateAvatar(avatarInput.trim());
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Rasmni saqlab bōlmadi');
    } finally {
      setUpdatingAvatar(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Profile Picture Card */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <User className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Profil va Rasm Sozlamalari
          </h2>
        </div>

        {avatarError && (
          <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
            {avatarError}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative group">
            <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center text-slate-500 dark:text-slate-400">
              {avatarUrl ? (
                <img src={avatarUrl} alt={username || 'Profil'} className="w-full h-full object-cover" />
              ) : (
                <User className="w-8 h-8" />
              )}
            </div>
            <label className="absolute inset-0 rounded-full bg-slate-950/40 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <Camera className="w-5 h-5" />
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div className="flex-1 space-y-3 w-full">
            <div>
              <div className="font-display font-bold text-base text-slate-900 dark:text-white">
                {username || 'Foydalanuvçi'}
              </div>
              <div className="text-xs text-sky-600 dark:text-sky-400 font-medium">
                {userRole === 'ADMIN' ? 'Administrator' : 'Ōqituvçi'}
              </div>
            </div>

            <form onSubmit={handleUrlSubmit} className="flex gap-2">
              <input
                type="url"
                value={avatarInput}
                onChange={(e) => setAvatarInput(e.target.value)}
                placeholder="Rasm havolasini (URL) kiriting..."
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                disabled={updatingAvatar}
                className="h-9 px-3.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {updatingAvatar ? 'Saqlanmoqda...' : 'Saqlaş'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Theme & Logout Card for Teachers */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Moon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Interfeys va Sessiya
          </h2>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Interfeys mavzusi
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Yoruḡ yoki tungi iş muhitini tanlang
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer self-start"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Yoruḡ rejimga ōtiş' : 'Tungi rejimga ōtiş'}</span>
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-rose-700 dark:text-rose-400">
              Akkauntdan çiqiş
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Hisobdan çiqiş va qaytadan boşqa akkauntga kiriş
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Çiqiş</span>
          </button>
        </div>
      </div>

      {/* System Connection & Sync Settings Card (ADMIN ONLY) */}
      {userRole === 'ADMIN' && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Server className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Ulaniş va sinxronizatsiya sozlamalari
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Ulangan server</div>
              <div className="mt-1 font-mono text-xs text-slate-900 dark:text-slate-100 break-all">
                {serverUrl}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">API versiyasi</div>
              <div className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                {serverStatus?.version || 'v1'} · {serverStatus?.service || 'SmartBoard 86 Cloud API'}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Avtomatik yangilaniş oraliḡi
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Doskalar holati va taymerlarni serverdan oliş tezligi
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {[
                { ms: 4000, label: '4 soniya' },
                { ms: 10000, label: '10 soniya' },
                { ms: 0, label: 'Qōlda' },
              ].map((opt) => (
                <button
                  key={opt.ms}
                  type="button"
                  onClick={() => onChangePollInterval(opt.ms)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    pollIntervalMs === opt.ms
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* System Database Reset Card (ADMIN ONLY) */}
      {userRole === 'ADMIN' && onResetSystem && (
        <div className="border border-rose-200 dark:border-rose-900/70 rounded-xl bg-white dark:bg-[#111622] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <h2 className="font-display text-base font-bold text-rose-700 dark:text-rose-400">
              Tizim ma’lumotlarini tozalaş (Reset)
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Barça baza ma’lumotlarini ōçiriş
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Barça xonalar, ōqituvçilar, kiriş jurnali va faol dars sessiyalari tōliq tozalanadi hamda yangi davr boşlanadi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setResetError(null);
                setResetModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Bazani tozalaş</span>
            </button>
          </div>
        </div>
      )}

      {/* Confirm Reset Modal */}
      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 space-y-5 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Bazani tōliq tozalaşni tasdiqlaysizmi?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Bu amal ortga qaytarilmaydi. Barça biriktirilgan xonalar, ōqituvçilar rōyxati, parollar va kiriş jurnali ōçiriladi.
                </p>
              </div>
            </div>

            {resetError && (
              <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
                {resetError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                Bekor qiliş
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={async () => {
                  setResetting(true);
                  setResetError(null);
                  try {
                    await onResetSystem?.();
                    setResetModalOpen(false);
                  } catch (err) {
                    setResetError(err instanceof Error ? err.message : 'Bazani tozalaşda xatolik');
                  } finally {
                    setResetting(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                <span>{resetting ? 'Tozalanmoqda...' : 'Ha, tōliq tozalaş'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
