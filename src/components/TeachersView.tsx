import React, { useState } from 'react';
import { Eye, EyeOff, Shield, Trash2, UserPlus, Users } from 'lucide-react';
import type { AdminRecord, TeacherRecord } from '../types/smartboard';

interface TeachersViewProps {
  teachers: TeacherRecord[];
  itAdmins: AdminRecord[];
  loading: boolean;
  onSaveTeacher: (id: number, name: string, password: string) => Promise<void>;
  onDeleteTeacher: (id: number) => Promise<void>;
}

export function TeachersView({
  teachers,
  itAdmins,
  loading,
  onSaveTeacher,
  onDeleteTeacher,
}: TeachersViewProps) {
  const [telegramId, setTelegramId] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsedId = parseInt(telegramId.trim(), 10);
    const cleanName = fullName.trim();
    const cleanPass = password.trim();

    if (!parsedId || parsedId <= 0) {
      setFormError('Telegram ID musbat raqam bōlişi kerak (masalan: 123456789)');
      return;
    }
    if (cleanName.length < 2) {
      setFormError('Ōqituvçi F.I.Ş kamida 2 ta belgidan iborat bōlişi kerak');
      return;
    }
    if (cleanPass.length < 3) {
      setFormError('Parol kamida 3 ta belgidan iborat bōlişi kerak');
      return;
    }

    setSaving(true);
    try {
      await onSaveTeacher(parsedId, cleanName, cleanPass);
      setTelegramId('');
      setFullName('');
      setPassword('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Ōqituvçini qōşişda xatolik');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await onDeleteTeacher(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Add Teacher Form */}
      <div className="lg:col-span-4 space-y-6">
        <form
          onSubmit={handleSubmit}
          className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-5 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Yangi ōqituvçi qōşiş
          </h2>

          {formError && (
            <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="teacherTelegramId"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Telegram ID raqami
            </label>
            <input
              id="teacherTelegramId"
              type="number"
              min={1}
              required
              value={telegramId}
              onChange={(e) => setTelegramId(e.target.value)}
              placeholder="Masalan: 123456789"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label
              htmlFor="teacherFullName"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              F.I.Ş (Ism Familiya) — Veb uçun login
            </label>
            <input
              id="teacherFullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Ali Valiyev"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label
              htmlFor="teacherPassword"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Parol (Vebga kiriş uçun)
            </label>
            <div className="relative">
              <input
                id="teacherPassword"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Parolni kiriting..."
                className="w-full h-10 px-3 pr-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Parolni yaşiriş' : 'Parolni kōrsatiş'}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
              >
                {showPassword ? 'Yaşiriş' : 'Kōrsatiş'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-10 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{saving ? 'Saqlanmoqda...' : 'Ōqituvçi qōşiş'}</span>
          </button>
        </form>

        {/* IT Admins read-only card */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              IT Administratorlar ({itAdmins.length})
            </h3>
          </div>
          {itAdmins.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Qōşimça IT Adminlar rōyxatga olinmagan.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {itAdmins.map((admin) => (
                <div key={admin.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">{admin.name}</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {admin.id}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Teachers Table */}
      <div className="lg:col-span-8 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Ruxsat etilgan ōqituvçilar ({teachers.length})
          </h2>
        </div>

        {loading && teachers.length === 0 ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ))}
          </div>
        ) : teachers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Hozirça ōqituvçilar qōşilmagan. Telegram botdan foydalanişga ruxsat beriş uçun
            çapdagi şakl orqali qōşing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                  <th className="py-3 px-4">F.I.Ş (Login)</th>
                  <th className="py-3 px-4">Telegram ID</th>
                  <th className="py-3 px-4">Qōşilgan sana</th>
                  <th className="py-3 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {teachers.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {t.name}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {t.id}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {t.addedAt || '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={deletingId === t.id}
                        onClick={() => handleDelete(t.id)}
                        className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-50 cursor-pointer"
                        aria-label={`${t.name} ōçiriş`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
