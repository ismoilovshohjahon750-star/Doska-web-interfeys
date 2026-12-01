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
      <div className="border border-[#C7CBB8]/85 dark:border-[#263D30] rounded-xl bg-[#FAFAF6] dark:bg-[#15281F] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <User className="w-4 h-4 text-[#3E5A3F] dark:text-[#A6BE9E]" />
          <h2 className="font-display text-base font-bold text-[#0F1F17] dark:text-[#ECEEE6]">
            Profil va Rasm Sozlamalari
          </h2>
        </div>

        {avatarError && (
          <div className="text-xs text-[#7F2F2A] dark:text-[#F0B4AE] bg-[#F8EAE8] dark:bg-[#331A18] border border-[#DFB9B5] dark:border-[#6A322D] rounded-lg px-3 py-2">
            {avatarError}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative group">
            <div className="w-20 h-20 rounded-full bg-[#ECEEE4] dark:bg-[#1E3A2E] border-2 border-[#C7CBB8] dark:border-[#3D4337] overflow-hidden flex items-center justify-center text-[#3D4337] dark:text-[#C7CBB8]">
              {avatarUrl ? (
                <img src={avatarUrl} alt={username || 'Profil'} className="w-full h-full object-cover" />
              ) : (
                <User className="w-8 h-8" />
              )}
            </div>
            <label className="absolute inset-0 rounded-full bg-[#0F1F17]/50 flex items-center justify-center text-[#F4F5EF] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <Camera className="w-5 h-5" />
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div className="flex-1 space-y-3 w-full">
            <div>
              <div className="font-display font-bold text-base text-[#0F1F17] dark:text-[#ECEEE6]">
                {username || 'Foydalanuvçi'}
              </div>
              <div className="text-xs text-[#3E5A3F] dark:text-[#A6BE9E] font-medium">
                {userRole === 'ADMIN' ? 'Administrator' : 'Ōqituvçi'}
              </div>
            </div>

            <form onSubmit={handleUrlSubmit} className="flex gap-2">
              <input
                type="url"
                value={avatarInput}
                onChange={(e) => setAvatarInput(e.target.value)}
                placeholder="Rasm havolasini (URL) kiriting..."
                className="flex-1 h-9 px-3 rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#0F1F17] text-xs text-[#0F1F17] dark:text-[#ECEEE6] placeholder:text-[#6B7F67] focus:outline-none focus:ring-2 focus:ring-[#3E5A3F] dark:focus:ring-[#6B7F67]"
              />
              <button
                type="submit"
                disabled={updatingAvatar}
                className="h-9 px-3.5 rounded-lg bg-[#1E3A2E] hover:bg-[#3E5A3F] dark:bg-[#3E5A3F] dark:hover:bg-[#4D6F4E] text-[#F4F5EF] text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {updatingAvatar ? 'Saqlanmoqda...' : 'Saqlaş'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Theme & Logout Card */}
      <div className="border border-[#C7CBB8]/85 dark:border-[#263D30] rounded-xl bg-[#FAFAF6] dark:bg-[#15281F] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Moon className="w-4 h-4 text-[#3E5A3F] dark:text-[#A6BE9E]" />
          <h2 className="font-display text-base font-bold text-[#0F1F17] dark:text-[#ECEEE6]">
            Interfeys va Sessiya
          </h2>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-[#0F1F17] dark:text-[#ECEEE6]">
              Interfeys mavzusi
            </div>
            <div className="text-xs text-[#3D4337] dark:text-[#A9B8A4]">
              Yoruḡ yoki tungi iş muhitini tanlang
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#1E3A2E] hover:bg-[#ECEEE4] dark:hover:bg-[#294A3B] text-xs font-semibold text-[#0F1F17] dark:text-[#C7CBB8] cursor-pointer self-start"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Yoruḡ rejimga ōtiş' : 'Tungi rejimga ōtiş'}</span>
          </button>
        </div>

        <div className="pt-4 border-t border-[#C7CBB8]/55 dark:border-[#263D30] flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-[#7F2F2A] dark:text-[#F0B4AE]">
              Akkauntdan çiqiş
            </div>
            <div className="text-xs text-[#3D4337] dark:text-[#A9B8A4]">
              Hisobdan çiqiş va qaytadan boşqa akkauntga kiriş
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7F2F2A] hover:bg-[#66231F] text-[#F4F5EF] text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Çiqiş</span>
          </button>
        </div>
      </div>

      {/* System Connection & Sync Settings Card (ADMIN ONLY) */}
      {userRole === 'ADMIN' && (
        <div className="border border-[#C7CBB8]/85 dark:border-[#263D30] rounded-xl bg-[#FAFAF6] dark:bg-[#15281F] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Server className="w-4 h-4 text-[#3E5A3F] dark:text-[#A6BE9E]" />
            <h2 className="font-display text-base font-bold text-[#0F1F17] dark:text-[#ECEEE6]">
              Ulaniş va sinxronizatsiya sozlamalari
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-lg bg-[#ECEEE4]/70 dark:bg-[#14251C] border border-[#C7CBB8]/80 dark:border-[#263D30]">
              <div className="text-xs text-[#6B7F67] dark:text-[#9BAE97]">Ulangan server</div>
              <div className="mt-1 font-mono text-xs text-[#0F1F17] dark:text-[#ECEEE6] break-all">
                {serverUrl}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#ECEEE4]/70 dark:bg-[#14251C] border border-[#C7CBB8]/80 dark:border-[#263D30]">
              <div className="text-xs text-[#6B7F67] dark:text-[#9BAE97]">API versiyasi</div>
              <div className="mt-1 font-mono text-xs font-semibold text-[#0F1F17] dark:text-[#ECEEE6]">
                {serverStatus?.version || 'v1'} · {serverStatus?.service || 'SmartBoard 86 Cloud API'}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#C7CBB8]/55 dark:border-[#263D30] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-[#0F1F17] dark:text-[#ECEEE6]">
                Avtomatik yangilaniş oraliḡi
              </div>
              <div className="text-xs text-[#3D4337] dark:text-[#A9B8A4]">
                Doskalar holati va taymerlarni serverdan oliş tezligi
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E6E8DC] dark:bg-[#14251C] border border-[#C7CBB8] dark:border-[#263D30]">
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
                      ? 'bg-white dark:bg-[#3E5A3F] text-[#0F1F17] dark:text-[#F4F5EF] shadow-xs font-semibold'
                      : 'text-[#3D4337] dark:text-[#A9B8A4] hover:text-[#0F1F17] dark:hover:text-[#ECEEE6]'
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
        <div className="border border-[#DFB9B5] dark:border-[#6A322D] rounded-xl bg-[#FAFAF6] dark:bg-[#15281F] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#7F2F2A] dark:text-[#F0B4AE]" />
            <h2 className="font-display text-base font-bold text-[#7F2F2A] dark:text-[#F0B4AE]">
              Tizim ma’lumotlarini tozalaş (Reset)
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#0F1F17] dark:text-[#ECEEE6]">
                Barça baza ma’lumotlarini ōçiriş
              </div>
              <p className="text-xs text-[#3D4337] dark:text-[#A9B8A4]">
                Barça xonalar, ōqituvçilar, kiriş jurnali va faol dars sessiyalari tōliq tozalanadi hamda yangi davr boşlanadi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setResetError(null);
                setResetModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#DFB9B5] dark:border-[#6A322D] bg-[#F8EAE8] dark:bg-[#331A18] hover:bg-[#F1DAD7] dark:hover:bg-[#42221F] text-[#7F2F2A] dark:text-[#F0B4AE] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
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
          className="fixed inset-0 z-50 bg-[#0F1F17]/70 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-[#C7CBB8] dark:border-[#3D4337] bg-[#FAFAF6] dark:bg-[#15281F] p-6 space-y-5 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F8EAE8] dark:bg-[#331A18] text-[#7F2F2A] dark:text-[#F0B4AE] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-[#0F1F17] dark:text-[#ECEEE6]">
                  Bazani tōliq tozalaşni tasdiqlaysizmi?
                </h3>
                <p className="text-xs text-[#3D4337] dark:text-[#A9B8A4] leading-relaxed">
                  Bu amal ortga qaytarilmaydi. Barça biriktirilgan xonalar, ōqituvçilar rōyxati, parollar va kiriş jurnali ōçiriladi.
                </p>
              </div>
            </div>

            {resetError && (
              <div className="text-xs text-[#7F2F2A] dark:text-[#F0B4AE] bg-[#F8EAE8] dark:bg-[#331A18] border border-[#DFB9B5] dark:border-[#6A322D] rounded-lg px-3 py-2">
                {resetError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] text-xs font-semibold text-[#3D4337] dark:text-[#C7CBB8] hover:bg-[#ECEEE4] dark:hover:bg-[#1E3A2E] disabled:opacity-50 cursor-pointer"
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
                className="px-4 py-2 rounded-lg bg-[#7F2F2A] hover:bg-[#66231F] text-[#F4F5EF] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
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
