import React, { useMemo, useState } from 'react';
import {
  Clock,
  Lock,
  Monitor,
  MonitorOff,
  Plus,
  Search,
  Unlock,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { findBoardForRoom, formatCountdown, getBoardDisplayTitle, normalizeId } from '../lib/formatters';
import type { BoardSnapshot, RoomRecord } from '../types/smartboard';

interface BoardsViewProps {
  rooms: RoomRecord[];
  boards: BoardSnapshot[];
  loading: boolean;
  actionLoadingKey: string | null;
  onUnlock: (targetRoomId: string, durationMinutes: number, teacherName?: string) => Promise<void>;
  onLock: (targetRoomId: string, reason?: string) => Promise<void>;
  onExtend: (targetRoomId: string, minutes: number) => Promise<void>;
  onAssignRoom: (deviceId: string, roomName: string) => Promise<void>;
  userRole?: 'ADMIN' | 'TEACHER' | null;
}

type BoardFilter = 'all' | 'online' | 'active' | 'locked' | 'offline';

interface DisplayItem {
  id: string;
  title: string;
  subtitleId: string;
  isRegistered: boolean;
  room?: RoomRecord;
  board?: BoardSnapshot;
}

export function BoardsView({
  rooms,
  boards,
  loading,
  actionLoadingKey,
  onUnlock,
  onLock,
  onExtend,
  onAssignRoom,
  userRole,
}: BoardsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<BoardFilter>('all');
  const [durationsByBoard, setDurationsByBoard] = useState<Record<string, number>>({});
  const [globalDuration, setGlobalDuration] = useState<number>(45);
  const [globalTeacher, setGlobalTeacher] = useState<string>('');

  // Quick assign modal state for unassigned boards
  const [assignModalBoard, setAssignModalBoard] = useState<BoardSnapshot | null>(null);
  const [assignRoomName, setAssignRoomName] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Merge registered rooms with any unassigned connected boards so every live device is controllable
  const items = useMemo<DisplayItem[]>(() => {
    const result: DisplayItem[] = [];
    const matchedBoardKeys = new Set<string>();

    for (const room of rooms) {
      const board = findBoardForRoom(room, boards);
      if (board) {
        matchedBoardKeys.add(normalizeId(board.key));
      }
      result.push({
        id: room.id,
        title: room.name,
        subtitleId: room.id,
        isRegistered: true,
        room,
        board,
      });
    }

    for (const board of boards) {
      if (!matchedBoardKeys.has(normalizeId(board.key))) {
        const title = getBoardDisplayTitle(board);
        result.push({
          id: board.key,
          title,
          subtitleId: board.mac && board.mac !== 'N/A' ? board.mac : board.key,
          isRegistered: board.isRegistered,
          board,
        });
      }
    }

    return result;
  }, [rooms, boards]);

  const unassignedOnlineBoards = useMemo(
    () => boards.filter((b) => !b.isRegistered && b.isOnline),
    [boards]
  );

  const stats = useMemo(() => {
    let onlineCount = 0;
    let activeLessons = 0;
    let lockedOnline = 0;
    for (const item of items) {
      if (item.board?.isOnline) {
        onlineCount++;
        if (item.board.isLocked) {
          lockedOnline++;
        } else {
          activeLessons++;
        }
      }
    }
    return {
      totalItems: items.length,
      onlineCount,
      activeLessons,
      lockedOnline,
      roomsCount: rooms.length,
    };
  }, [items, rooms.length]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const isOnline = Boolean(item.board?.isOnline);
      const isLocked = isOnline ? Boolean(item.board?.isLocked) : false;

      if (q) {
        const hay = `${item.title} ${item.subtitleId} ${item.board?.teacherName || ''} ${item.board?.ip || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (filter === 'online' && !isOnline) return false;
      if (filter === 'offline' && isOnline) return false;
      if (filter === 'active' && (!isOnline || isLocked)) return false;
      if (filter === 'locked' && (!isOnline || !isLocked)) return false;

      return true;
    });
  }, [items, searchQuery, filter]);

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalBoard || !assignRoomName.trim()) return;
    setAssigning(true);
    try {
      const targetId =
        assignModalBoard.mac &&
        assignModalBoard.mac !== 'N/A' &&
        assignModalBoard.mac !== '02:00:00:00:00:00'
          ? assignModalBoard.mac
          : assignModalBoard.key;
      await onAssignRoom(targetId, assignRoomName.trim());
      setAssignModalBoard(null);
      setAssignRoomName('');
    } finally {
      setAssigning(false);
    }
  };

  const filterTabs: { id: BoardFilter; label: string }[] = [
    { id: 'all', label: 'Barçasi' },
    { id: 'online', label: 'Onlayn' },
    { id: 'active', label: 'Darsda' },
    { id: 'locked', label: 'Qulfda' },
    { id: 'offline', label: 'Oflayn' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Onlayn doskalar
          </div>
          <div className="mt-1.5 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
            {stats.onlineCount} <span className="text-sm font-normal text-slate-400">/ {stats.totalItems}</span>
          </div>
        </div>
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Faol darslar
          </div>
          <div className="mt-1.5 text-2xl font-display font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {stats.activeLessons}
          </div>
        </div>
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Qulfdagi doskalar
          </div>
          <div className="mt-1.5 text-2xl font-display font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {stats.lockedOnline}
          </div>
        </div>
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Rōyxatdagi xonalar
          </div>
          <div className="mt-1.5 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
            {stats.roomsCount}
          </div>
        </div>
      </div>

      {/* Unassigned New Board Notification (Mirrors Bot's [Yangi Doska] alert) */}
      {userRole === 'ADMIN' && unassignedOnlineBoards.length > 0 && (
        <div className="space-y-2.5">
          {unassignedOnlineBoards.map((board) => (
            <div
              key={board.key}
              className="border border-sky-200 dark:border-sky-900/70 bg-sky-50/70 dark:bg-sky-950/30 rounded-xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="text-sm font-semibold text-sky-900 dark:text-sky-200">
                  Yangi interaktiv doska aniqlandi (xona biriktirilmagan)
                </div>
                <div className="text-xs text-sky-700 dark:text-sky-400 font-mono truncate">
                  ID: {board.mac !== 'N/A' ? board.mac : board.key}
                  {board.ip ? ` · IP: ${board.ip}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAssignModalBoard(board);
                  setAssignRoomName('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Xonaga biriktiriş</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Global Batch Controls (Mirrors Bot's "Barça doskalar (HAMMASI)") - Faqat Adminlar uchun */}
      {userRole === 'ADMIN' && items.length > 0 && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Barça doskalar uçun tezkor amal (Hammasi)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Bitta buyruq bilan barça ulangan doskalarni oçiş, uzaytiriş yoki qulflaş.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={globalTeacher}
              onChange={(e) => setGlobalTeacher(e.target.value)}
              placeholder="Ōqituvçi ismi (ixtiyoriy)"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 w-44"
            />
            <select
              value={globalDuration}
              onChange={(e) => setGlobalDuration(Number(e.target.value))}
              aria-label="Umumiy dars davomiyligi"
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value={15}>15 daqiqa</option>
              <option value={30}>30 daqiqa</option>
              <option value={45}>45 daqiqa</option>
              <option value={60}>60 daqiqa</option>
              <option value={90}>90 daqiqa</option>
            </select>
            <button
              type="button"
              disabled={actionLoadingKey === 'ALL:unlock'}
              onClick={() => onUnlock('ALL', globalDuration, globalTeacher.trim() || undefined)}
              className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Barçasini oçiş</span>
            </button>
            <button
              type="button"
              disabled={actionLoadingKey === 'ALL:extend'}
              onClick={() => onExtend('ALL', 10)}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>+10 daq</span>
            </button>
            <button
              type="button"
              disabled={actionLoadingKey === 'ALL:lock'}
              onClick={() => onLock('ALL', 'Veb panel orqali barçasi qulflandi')}
              className="h-9 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Barçasini qulflaş</span>
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Xona nomi, MAC yoki ōqituvçi bōyiça qidiriş..."
            className="w-full h-10 pl-9 pr-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Populated / Loading / Empty Board Grid */}
      {loading && items.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-5 space-y-4 animate-pulse"
            >
              <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-2/3" />
              <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded" />
              <div className="h-9 bg-slate-100 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-12 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto">
            <MonitorOff className="w-5 h-5" />
          </div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Hozirça ulangan doskalar yoki xonalar yōq
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            86 dyuymli Android doska ilovasida Markaziy Server manzilini ulang yoki Xonalar bōlimidan
            yangi qurilma qōşing.
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Tanlangan filtr yoki qidiruv bōyiça doska topilmadi.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const b = item.board;
            const isOnline = Boolean(b?.isOnline);
            const isLocked = Boolean(b?.isLocked);
            const selectedDuration = durationsByBoard[item.id] ?? 45;
            const targetId = item.room ? item.room.id : item.id;

            let statusText = 'Oflayn';
            let statusIcon = <WifiOff className="w-3.5 h-3.5" />;
            let statusTone = 'text-rose-700 dark:text-rose-400';

            if (isOnline && isLocked) {
              statusText = 'Qulfda (Kutish rejimi)';
              statusIcon = <Lock className="w-3.5 h-3.5" />;
              statusTone = 'text-emerald-700 dark:text-emerald-400';
            } else if (isOnline && !isLocked) {
              statusText = 'Darsda (Oçiq)';
              statusIcon = <Unlock className="w-3.5 h-3.5" />;
              statusTone = 'text-amber-700 dark:text-amber-400';
            }

            return (
              <div
                key={item.id}
                className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </h3>
                      <div className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitleId}
                        {!item.isRegistered && ' · Biriktirilmagan'}
                      </div>
                    </div>
                    <div className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${statusTone}`}>
                      {statusIcon}
                      <span>{statusText}</span>
                    </div>
                  </div>

                  {/* Clean Key-Value Spec Table (No nested rounded box cards!) */}
                  <div className="border-t border-b border-slate-100 dark:border-slate-800/80 py-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Wifi className="w-3.5 h-3.5" />
                        <span>Tarmoq holati</span>
                      </span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {isOnline ? 'Onlayn (Faol)' : 'Ulanmagan'}
                      </span>
                    </div>

                    {isOnline && !isLocked && (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Qolgan vaqt</span>
                          </span>
                          <span className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400 text-sm">
                            {formatCountdown(b?.secondsRemaining || 0)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Mas’ul ōqituvçi</span>
                          </span>
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                            {b?.teacherName || 'Belgilanmagan'}
                          </span>
                        </div>
                      </>
                    )}

                    {b?.ip && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <Monitor className="w-3.5 h-3.5" />
                          <span>IP manzil</span>
                        </span>
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {b.ip}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Controls */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedDuration}
                      onChange={(e) =>
                        setDurationsByBoard((prev) => ({
                          ...prev,
                          [item.id]: Number(e.target.value),
                        }))
                      }
                      aria-label={`${item.title} dars davomiyligi`}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500 shrink-0"
                    >
                      <option value={15}>15 daq</option>
                      <option value={30}>30 daq</option>
                      <option value={45}>45 daq</option>
                      <option value={60}>60 daq</option>
                      <option value={90}>90 daq</option>
                    </select>
                    <button
                      type="button"
                      disabled={actionLoadingKey === `${targetId}:unlock`}
                      onClick={() => onUnlock(targetId, selectedDuration)}
                      className="flex-1 h-9 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Darsni boşlaş</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={actionLoadingKey === `${targetId}:extend`}
                      onClick={() => onExtend(targetId, 10)}
                      className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>+10 daqiqa</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionLoadingKey === `${targetId}:lock`}
                      onClick={() => onLock(targetId, 'Veb boşqaruv panelidan qulflandi')}
                      className="h-9 px-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Qulflaş</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Assign Unregistered Board to Room */}
      {assignModalBoard && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAssignSubmit}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 space-y-5"
          >
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Doskani xonaga biriktiriş
              </h3>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Qurilma ID: {assignModalBoard.mac !== 'N/A' ? assignModalBoard.mac : assignModalBoard.key}
              </p>
            </div>

            <div>
              <label
                htmlFor="assignRoomName"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Xona nomi
              </label>
              <input
                id="assignRoomName"
                type="text"
                required
                minLength={2}
                autoFocus
                value={assignRoomName}
                onChange={(e) => setAssignRoomName(e.target.value)}
                placeholder="Masalan: 101-Fizika yoki 204-Informatika"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAssignModalBoard(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Bekor qiliş
              </button>
              <button
                type="submit"
                disabled={assigning}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {assigning ? 'Saqlanmoqda...' : 'Saqlaş'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
