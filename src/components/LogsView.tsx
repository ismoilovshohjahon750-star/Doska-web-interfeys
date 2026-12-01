import React, { useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import type { LogEntry } from '../types/smartboard';

interface LogsViewProps {
  logs: LogEntry[];
  loading: boolean;
}

export function LogsView({ logs, loading }: LogsViewProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'API' | 'admin' | 'teacher'>('all');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      const roleLower = (entry.role || '').toLowerCase();
      if (roleFilter === 'API' && !roleLower.includes('api')) return false;
      if (roleFilter === 'admin' && !roleLower.includes('admin')) return false;
      if (roleFilter === 'teacher' && !roleLower.includes('o‘qituv') && !roleLower.includes('oqituv') && !roleLower.includes('ōqituv')) {
        return false;
      }

      if (q) {
        const hay = `${entry.userName} ${entry.role} ${entry.action} ${entry.timestamp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, roleFilter]);

  const roleTabs: { id: 'all' | 'API' | 'admin' | 'teacher'; label: string }[] = [
    { id: 'all', label: 'Barçasi' },
    { id: 'API', label: 'API' },
    { id: 'admin', label: 'Adminlar' },
    { id: 'teacher', label: 'Ōqituvçilar' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#6B7F67] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Foydalanuvçi yoki amal bōyiça qidiriş..."
            className="w-full h-10 pl-9 pr-3.5 rounded-lg border border-[#C7CBB8] dark:border-[#2C4436] bg-[#FAFAF6] dark:bg-[#15281F] text-sm text-[#0F1F17] dark:text-[#ECEEE6] placeholder:text-[#6B7F67] focus:outline-none focus:ring-2 focus:ring-[#3E5A3F] dark:focus:ring-[#6B7F67]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E6E8DC] dark:bg-[#14251C] border border-[#C7CBB8] dark:border-[#263D30] overflow-x-auto">
          {roleTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                roleFilter === tab.id
                  ? 'bg-white dark:bg-[#3E5A3F] text-[#0F1F17] dark:text-[#F4F5EF] shadow-xs font-semibold'
                  : 'text-[#3D4337] dark:text-[#A9B8A4] hover:text-[#0F1F17] dark:hover:text-[#ECEEE6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-[#C7CBB8]/85 dark:border-[#263D30] rounded-xl bg-[#FAFAF6] dark:bg-[#15281F] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#C7CBB8]/80 dark:border-[#263D30] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#3E5A3F] dark:text-[#A6BE9E]" />
            <h2 className="font-display text-base font-bold text-[#0F1F17] dark:text-[#ECEEE6]">
              Kiriş va amallar jurnali ({filteredLogs.length})
            </h2>
          </div>
        </div>

        {loading && logs.length === 0 ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-9 bg-[#E6E8DC] dark:bg-[#1E3A2E] rounded animate-pulse" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#3D4337] dark:text-[#A9B8A4]">
            Jurnal yozuvlari topilmadi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C7CBB8]/80 dark:border-[#263D30] text-xs font-semibold text-[#3D4337] dark:text-[#A9B8A4] bg-[#ECEEE4]/70 dark:bg-[#14251C]">
                  <th className="py-3 px-4 whitespace-nowrap">Vaqt</th>
                  <th className="py-3 px-4 whitespace-nowrap">Foydalanuvçi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Rol</th>
                  <th className="py-3 px-4">Amal tafsiloti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7CBB8]/50 dark:divide-[#263D30] text-sm">
                {filteredLogs.map((entry, idx) => (
                  <tr
                    key={`${entry.timestamp}-${idx}`}
                    className="hover:bg-[#ECEEE4]/50 dark:hover:bg-[#1E3A2E]/45 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-[#6B7F67] dark:text-[#9BAE97] whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0F1F17] dark:text-[#ECEEE6] whitespace-nowrap">
                      {entry.userName}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#3D4337] dark:text-[#C7CBB8] whitespace-nowrap">
                      {entry.role}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#3D4337] dark:text-[#C7CBB8]">
                      {entry.action}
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
