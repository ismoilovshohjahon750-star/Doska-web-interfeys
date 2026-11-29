import React, { useState } from 'react';
import { ArrowRight, KeyRound, Monitor, Moon, Sun, User, Lock, ShieldCheck } from 'lucide-react';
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
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 dark:border-slate-700 flex items-center justify-center p-0.5 shadow-xs">
              <img
                src="/assets/aistudio/1795889429398-removebg-preview_8b23da96.png"
                alt="SmartBoard 86 Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white">
              SmartBoard 86
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Mavzuni almaştiriş"
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#111622] p-8 space-y-6 shadow-sm"
          >
            <div className="space-y-3 text-center">
              <div className="w-28 h-24 rounded-2xl bg-white border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center mx-auto mb-2 shadow-sm overflow-hidden">
                <img
                  src="/assets/aistudio/1795889429398-removebg-preview_8b23da96.png"
                  alt="SmartBoard 86 Logo"
                  className="w-full h-full object-contain scale-105"
                />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Tizimga kiriş
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Admin yoki ōqituvçi ma’lumotlari bilan kiring
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl px-4 py-3"
              >
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Foydalanuvçi nomi (Admin yoki Ōqituvçi F.I.Ş)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masalan: Admin yoki Ali Valiyev"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Parol
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Parolni yaşiriş' : 'Parolni kōrsatiş'}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer text-xs font-medium"
                  >
                    {showPassword ? 'Yaşiriş' : 'Kōrsatiş'}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full h-11 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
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
