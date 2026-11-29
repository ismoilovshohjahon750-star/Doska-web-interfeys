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
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Foydalanuvçi yoki amal bōyiça qidiriş..."
            className="w-full h-10 pl-9 pr-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {roleTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                roleFilter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Kiriş va amallar jurnali ({filteredLogs.length})
            </h2>
          </div>
        </div>

        {loading && logs.length === 0 ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-9 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Jurnal yozuvlari topilmadi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                  <th className="py-3 px-4 whitespace-nowrap">Vaqt</th>
                  <th className="py-3 px-4 whitespace-nowrap">Foydalanuvçi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Rol</th>
                  <th className="py-3 px-4">Amal tafsiloti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {filteredLogs.map((entry, idx) => (
                  <tr
                    key={`${entry.timestamp}-${idx}`}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {entry.userName}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {entry.role}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700 dark:text-slate-300">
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
