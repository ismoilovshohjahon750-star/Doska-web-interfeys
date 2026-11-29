import type { BoardSnapshot, RoomRecord } from '../types/smartboard';

export function normalizeId(val: unknown): string {
  return String(val || '').trim().toUpperCase();
}

export function stripColons(val: string): string {
  return normalizeId(val).replace(/[^A-Z0-9]/g, '');
}

export function findBoardForRoom(room: RoomRecord, boards: BoardSnapshot[]): BoardSnapshot | undefined {
  const rId = normalizeId(room.id);
  const rNoColon = stripColons(rId);

  return boards.find((b) => {
    const candidates = [b.key, b.roomId, b.mac, b.boardId, b.hardwareId].map(normalizeId);
    if (candidates.includes(rId)) return true;
    if (rNoColon.length >= 6) {
      return candidates.map(stripColons).includes(rNoColon);
    }
    return false;
  });
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function getBoardDisplayTitle(board: BoardSnapshot): string {
  if (board.roomName && board.roomName !== 'Biriktirilmagan') {
    return board.roomName;
  }
  if (board.mac && board.mac !== 'N/A' && board.mac !== '02:00:00:00:00:00') {
    return board.mac;
  }
  return board.boardId !== 'N/A' ? board.boardId : board.key;
}
