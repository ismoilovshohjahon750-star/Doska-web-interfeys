import React, { useState } from 'react';
import { ArrowRight, Lock, Moon, Sun, User } from 'lucide-react';
import { bridgeApi } from '../lib/api';
import type { ServerStatus } from '../types/smartboard';

interface ConnectScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onConnected: (payload: {
    role: 'ADMIN' | 'TEACHER';
    username: string;
    avatarUrl: string | null;
    sessionToken: string;
    serverStatus: ServerStatus | null;
    warning?: string | null;
  }) => void;
}

export function ConnectScreen({
  isDark,
  onToggleTheme,
  onConnected,
}: ConnectScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanUser = username.trim();
    const cleanPass = password.trim();
    if (!cleanUser || !cleanPass) {
      setError('Foydalanuvçi nomi va parolni kiriting');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await bridgeApi.login({
        username: cleanUser,
        password: cleanPass,
      });
      onConnected({
        role: res.role,
        username: res.username,
        avatarUrl: res.avatarUrl,
        sessionToken: res.sessionToken,
        serverStatus: res.serverStatus,
        warning: res.warning,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tizimga kirişda xatolik yuz berdi');
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5EF] text-[#0F1F17] dark:bg-[#0F1F17] dark:text-[#ECEEE6] flex flex-col">
      <header className="border-b border-[#C7CBB8] dark:border-[#253C30] bg-[#FAFAF6] dark:bg-[#14251C]">
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#C7CBB8] dark:border-[#3D4337] flex items-center justify-center p-1 shrink-0">
              <img
                src="/assets/aistudio/1795889429398-removebg-preview_8b23da96.png"
                alt="SmartBoard 86 Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-[#0F1F17] dark:text-[#ECEEE6]">
              SmartBoard 86
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Mavzuni almaştiriş"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#1E3A2E] text-[#3D4337] dark:text-[#C7CBB8] hover:bg-[#ECEEE5] dark:hover:bg-[#294A3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Yoruḡ rejim' : 'Tungi rejim'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <form
            onSubmit={handleLogin}
            className="border border-[#C7CBB8] dark:border-[#2B4336] rounded-2xl bg-[#FAFAF6] dark:bg-[#15281F] p-8 space-y-6"
          >
            <div className="space-y-3 text-center">
              <div className="w-28 h-24 rounded-2xl bg-white border border-[#C7CBB8] dark:border-[#3D4337] p-1.5 flex items-center justify-center mx-auto mb-2 overflow-hidden">
                <img
                  src="/assets/aistudio/1795889429398-removebg-preview_8b23da96.png"
                  alt="SmartBoard 86 Logo"
                  className="w-full h-full object-contain scale-105"
                />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1F17] dark:text-[#ECEEE6]">
                Tizimga kiriş
              </h1>
              <p className="text-sm text-[#3D4337] dark:text-[#A9B8A4]">
                Admin yoki ōqituvçi ma’lumotlari bilan kiring
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="text-sm text-[#7F2F2A] dark:text-[#F0B4AE] bg-[#F8EAE8] dark:bg-[#331A18] border border-[#DFB9B5] dark:border-[#6A322D] rounded-xl px-4 py-3"
              >
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-medium text-[#3D4337] dark:text-[#C7CBB8] mb-1.5"
                >
                  Foydalanuvçi nomi (Admin yoki Ōqituvçi F.I.Ş)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#6B7F67]">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masalan: Admin yoki Ali Valiyev"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#0F1F17] text-[#0F1F17] dark:text-[#ECEEE6] placeholder:text-[#6B7F67]/80 text-sm focus:outline-none focus:ring-2 focus:ring-[#3E5A3F] dark:focus:ring-[#6B7F67] focus:border-[#3E5A3F]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-[#3D4337] dark:text-[#C7CBB8] mb-1.5"
                >
                  Parol
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#6B7F67]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-10 pr-16 rounded-xl border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#0F1F17] text-[#0F1F17] dark:text-[#ECEEE6] placeholder:text-[#6B7F67]/80 text-sm focus:outline-none focus:ring-2 focus:ring-[#3E5A3F] dark:focus:ring-[#6B7F67] focus:border-[#3E5A3F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Parolni yaşiriş' : 'Parolni kōrsatiş'}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#6B7F67] hover:text-[#1E3A2E] dark:hover:text-[#C7CBB8] cursor-pointer text-xs font-medium transition-colors"
                  >
                    {showPassword ? 'Yaşiriş' : 'Kōrsatiş'}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full h-11 px-4 rounded-xl bg-[#1E3A2E] hover:bg-[#3E5A3F] dark:bg-[#3E5A3F] dark:hover:bg-[#4D6F4E] text-[#F4F5EF] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{isLoggingIn ? 'Tekşirilmoqda...' : 'Kiriş'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
