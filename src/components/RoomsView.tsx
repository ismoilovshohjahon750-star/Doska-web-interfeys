import React, { useState } from 'react';
import { DoorOpen, Edit3, Plus, Trash2, Wifi, WifiOff } from 'lucide-react';
import { findBoardForRoom } from '../lib/formatters';
import type { BoardSnapshot, RoomRecord } from '../types/smartboard';

interface RoomsViewProps {
  rooms: RoomRecord[];
  boards: BoardSnapshot[];
  loading: boolean;
  onSaveRoom: (id: string, name: string) => Promise<void>;
  onDeleteRoom: (id: string) => Promise<void>;
}

export function RoomsView({
  rooms,
  boards,
  loading,
  onSaveRoom,
  onDeleteRoom,
}: RoomsViewProps) {
  const [deviceId, setDeviceId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const unassignedBoards = boards.filter((b) => !b.isRegistered);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanId = deviceId.trim().toUpperCase();
    const cleanName = roomName.trim();
    if (cleanId.length < 4) {
      setFormError('Qurilma ID kamida 4 ta belgidan iborat bōlişi kerak');
      return;
    }
    if (cleanName.length < 2) {
      setFormError('Xona nomi kamida 2 ta belgidan iborat bōlişi kerak');
      return;
    }
    setSaving(true);
    try {
      await onSaveRoom(cleanId, cleanName);
      setDeviceId('');
      setRoomName('');
      setEditingId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Xonani saqlaşda xatolik');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (room: RoomRecord) => {
    setEditingId(room.id);
    setDeviceId(room.id);
    setRoomName(room.name);
    setFormError(null);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteRoom(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Add / Edit Room Form */}
      <div className="lg:col-span-4 space-y-4">
        <form
          onSubmit={handleSubmit}
          className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {editingId ? 'Xonani tahrirlaş' : 'Yangi xona qōşiş'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setDeviceId('');
                  setRoomName('');
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Bekor qiliş
              </button>
            )}
          </div>

          {formError && (
            <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="roomDeviceId"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Qurilma ID yoki MAC manzil
            </label>
            <input
              id="roomDeviceId"
              type="text"
              required
              disabled={Boolean(editingId)}
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              placeholder="Masalan: 00:1A:2B:3C:4D:5E"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-slate-100 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label
              htmlFor="roomNameInput"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Xona nomi
            </label>
            <input
              id="roomNameInput"
              type="text"
              required
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Masalan: 101-Fizika"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-10 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saqlanmoqda...' : editingId ? 'Ōzgarişni saqlaş' : 'Xona qōşiş'}</span>
          </button>
        </form>

        {/* Quick pick unassigned boards */}
        {unassignedBoards.length > 0 && !editingId && (
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Aniqlangan biriktirilmagan doskalar
            </h3>
            <div className="space-y-2">
              {unassignedBoards.map((b) => {
                const candidateId =
                  b.mac && b.mac !== 'N/A' && b.mac !== '02:00:00:00:00:00' ? b.mac : b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setDeviceId(candidateId)}
                    className="w-full text-left px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-mono font-semibold text-slate-900 dark:text-white truncate">
                      {candidateId}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {b.isOnline ? 'Onlayn' : 'Oflayn'} {b.ip ? `· ${b.ip}` : ''} — tanlaş uçun bosing
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right: Rooms Table */}
      <div className="lg:col-span-8 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111622] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <DoorOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Rōyxatdagi xonalar ({rooms.length})
            </h2>
          </div>
        </div>

        {loading && rooms.length === 0 ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Hozirça birorta xona saqlanmagan. Çap tarafdagi şakl orqali birinçi xonani qōşing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                  <th className="py-3 px-4">Xona nomi</th>
                  <th className="py-3 px-4">Qurilma ID</th>
                  <th className="py-3 px-4">Aloqa</th>
                  <th className="py-3 px-4">Qōşilgan</th>
                  <th className="py-3 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {rooms.map((room) => {
                  const board = findBoardForRoom(room, boards);
                  const isOnline = Boolean(board?.isOnline);
                  return (
                    <tr
                      key={room.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {room.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {room.id}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {isOnline ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                            <Wifi className="w-3.5 h-3.5" />
                            <span>Onlayn</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <WifiOff className="w-3.5 h-3.5" />
                            <span>Oflayn</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {room.addedBy || 'Admin'} · {room.addedAt || '-'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(room)}
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            aria-label={`${room.name} tahrirlaş`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === room.id}
                            onClick={() => handleDelete(room.id)}
                            className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-50 cursor-pointer"
                            aria-label={`${room.name} ōçiriş`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
