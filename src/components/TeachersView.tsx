import React, { useState } from 'react';
import { Shield, Trash2, UserPlus, Users } from 'lucide-react';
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
          className="border border-[#C7CBB8]/85 dark:border-[#263D30] rounded-xl bg-[#FAFAF6] dark:bg-[#15281F] p-5 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-[#0F1F17] dark:text-[#ECEEE6]">
            Yangi ōqituvçi qōşiş
          </h2>

          {formError && (
            <div className="text-xs text-[#7F2F2A] dark:text-[#F0B4AE] bg-[#F8EAE8] dark:bg-[#331A18] border border-[#DFB9B5] dark:border-[#6A322D] rounded-lg px-3 py-2">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="teacherTelegramId"
              className="block text-xs font-medium text-[#3D4337] dark:text-[#C7CBB8] mb-1.5"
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
              className="w-full h-10 px-3 rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#0F1F17] text-sm font-mono tabular-nums text-[#0F1F17] dark:text-[#ECEEE6] placeholder:text-[#6B7F67] focus:outline-none focus:ring-2 focus:ring-[#3E5A3F] dark:focus:ring-[#6B7F67]"
            />
          </div>

          <div>
            <label
              htmlFor="teacherFullName"
              className="block text-xs font-medium text-[#3D4337] dark:text-[#C7CBB8] mb-1.5"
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
              className="w-full h-10 px-3 rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#0F1F17] text-sm text-[#0F1F17] dark:text-[#ECEEE6] placeholder:text-[#6B7F67] focus:outline-none focus:ring-2 focus:ring-[#3E5A3F] dark:focus:ring-[#6B7F67]"
            />
          </div>

          <div>
            <label
              htmlFor="teacherPassword"
              className="block text-xs font-medium text-[#3D4337] dark:text-[#C7CBB8] mb-1.5"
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
                className="w-full h-10 px-3 pr-16 rounded-lg border border-[#C7CBB8] dark:border-[#3D4337] bg-white dark:bg-[#0F1F17] text-sm text-[#0F1F17] dark:text-[#ECEEE6] placeholder:text-[#6B7F67] focus:outline-none focus:ring-2 focus:ring-[#3E5A3F] dark:focus:ring-[#6B7F67]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Parolni yaşiriş' : 'Parolni kōrsatiş'}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-medium text-[#6B7F67] hover:text-[#1E3A2E] dark:hover:text-[#C7CBB8] cursor-pointer"
              >
                {showPassword ? 'Yaşiriş' : 'Kōrsatiş'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-10 px-4 rounded-lg bg-[#1E3A2E] hover:bg-[#3E5A3F] dark:bg-[#3E5A3F] dark:hover:bg-[#4D6F4E] text-[#F4F5EF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{saving ? 'Saqlanmoqda...' : 'Ōqituvçi qōşiş'}</span>
          </button>
        </form>

        {/* IT Admins read-only card */}
        <div className="border border-[#C7CBB8]/85 dark:border-[#263D30] rounded-xl bg-[#FAFAF6] dark:bg-[#15281F] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#3E5A3F] dark:text-[#A6BE9E]" />
            <h3 className="font-display text-sm font-bold text-[#0F1F17] dark:text-[#ECEEE6]">
              IT Administratorlar ({itAdmins.length})
            </h3>
          </div>
          {itAdmins.length === 0 ? (
            <p className="text-xs text-[#3D4337] dark:text-[#A9B8A4]">
              Qōşimça IT Adminlar rōyxatga olinmagan.
            </p>
          ) : (
            <div className="divide-y divide-[#C7CBB8]/50 dark:divide-[#263D30]">
              {itAdmins.map((admin) => (
                <div key={admin.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0F1F17] dark:text-[#ECEEE6]">{admin.name}</span>
                  <span className="font-mono tabular-nums text-[#6B7F67] dark:text-[#9BAE97]">
                    {admin.id}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Teachers Table */}
      <div className="lg:col-span-8 border border-[#C7CBB8]/85 dark:border-[#263D30] rounded-xl bg-[#FAFAF6] dark:bg-[#15281F] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#C7CBB8]/80 dark:border-[#263D30] flex items-center gap-2">
          <Users className="w-4 h-4 text-[#3E5A3F] dark:text-[#A6BE9E]" />
          <h2 className="font-display text-base font-bold text-[#0F1F17] dark:text-[#ECEEE6]">
            Ruxsat etilgan ōqituvçilar ({teachers.length})
          </h2>
        </div>

        {loading && teachers.length === 0 ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-[#E6E8DC] dark:bg-[#1E3A2E] rounded animate-pulse" />
            ))}
          </div>
        ) : teachers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#3D4337] dark:text-[#A9B8A4]">
            Hozirça ōqituvçilar qōşilmagan. Telegram botdan foydalanişga ruxsat beriş uçun
            çapdagi şakl orqali qōşing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C7CBB8]/80 dark:border-[#263D30] text-xs font-semibold text-[#3D4337] dark:text-[#A9B8A4] bg-[#ECEEE4]/70 dark:bg-[#14251C]">
                  <th className="py-3 px-4">F.I.Ş (Login)</th>
                  <th className="py-3 px-4">Telegram ID</th>
                  <th className="py-3 px-4">Qōşilgan sana</th>
                  <th className="py-3 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7CBB8]/50 dark:divide-[#263D30] text-sm">
                {teachers.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-[#ECEEE4]/50 dark:hover:bg-[#1E3A2E]/45 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-[#0F1F17] dark:text-[#ECEEE6]">
                      {t.name}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#3D4337] dark:text-[#C7CBB8]">
                      {t.id}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#6B7F67] dark:text-[#9BAE97]">
                      {t.addedAt || '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={deletingId === t.id}
                        onClick={() => handleDelete(t.id)}
                        className="p-1.5 rounded-md border border-[#DFB9B5] dark:border-[#6A322D] text-[#7F2F2A] dark:text-[#F0B4AE] hover:bg-[#F8EAE8] dark:hover:bg-[#331A18] disabled:opacity-50 cursor-pointer"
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
