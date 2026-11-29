import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_REMOTE_SERVER_URL = (process.env.SMARTBOARD_SERVER_URL || 'https://mukamal-doska.onrender.com').replace(/\/+$/, '');
const ENV_API_KEY = (process.env.SMARTBOARD_API_KEY || '').trim();
const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || 'admin').trim();
const SESSION_COOKIE_NAME = 'sb_web_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const TEACHERS_AUTH_FILE = path.resolve(__dirname, 'data', 'teachers_auth.json');
const AVATARS_FILE = path.resolve(__dirname, 'data', 'user_avatars.json');

interface TeacherAuthRecord {
  id: number;
  name: string;
  passwordHash: string;
}

function loadTeachersAuth(): TeacherAuthRecord[] {
  try {
    if (fs.existsSync(TEACHERS_AUTH_FILE)) {
      const content = fs.readFileSync(TEACHERS_AUTH_FILE, 'utf8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error('Teachers auth load error:', err);
  }
  return [];
}

function saveTeachersAuth(records: TeacherAuthRecord[]): void {
  try {
    const dir = path.dirname(TEACHERS_AUTH_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(TEACHERS_AUTH_FILE, JSON.stringify(records, null, 2), 'utf8');
  } catch (err) {
    console.error('Teachers auth save error:', err);
  }
}

function loadAvatars(): Record<string, string> {
  try {
    if (fs.existsSync(AVATARS_FILE)) {
      const content = fs.readFileSync(AVATARS_FILE, 'utf8');
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (err) {
    console.error('Avatars load error:', err);
  }
  return {};
}

function saveAvatars(avatars: Record<string, string>): void {
  try {
    const dir = path.dirname(AVATARS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(AVATARS_FILE, JSON.stringify(avatars, null, 2), 'utf8');
  } catch (err) {
    console.error('Avatars save error:', err);
  }
}

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(String(password || ''), 'utf8').digest('hex');
}

interface BridgeSession {
  id: string;
  serverUrl: string;
  apiKey: string;
  role: 'ADMIN' | 'TEACHER';
  username: string;
  createdAt: number;
  lastActiveAt: number;
}

const sessions = new Map<string, BridgeSession>();

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();
  if (!normalized) return true;

  if (normalized.startsWith('::ffff:')) {
    const v4 = normalized.slice(7);
    if (net.isIPv4(v4)) {
      return isPrivateOrReservedIp(v4);
    }
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224) {
      return true;
    }
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80')) return true;
    return false;
  }

  return true;
}

async function validateSafeServerUrl(rawInput: string): Promise<string> {
  const trimmed = String(rawInput || DEFAULT_REMOTE_SERVER_URL).trim().replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Server manzili noto‘g‘ri formatda');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Faqat xavfsiz HTTPS server manzillariga ruxsat beriladi');
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Ichki yoki lokal server manzillariga ulanish taqiqlangan');
  }

  if (net.isIP(host) && isPrivateOrReservedIp(host)) {
    throw new Error('Xususiy yoki lokal IP manzillarga ulanish taqiqlangan');
  }

  return `${parsed.protocol}//${parsed.host}`;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function extractSessionToken(req: Request): string {
  const authHeader = String(req.get('Authorization') || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || '';
}

function setSessionCookie(res: Response, token: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function getValidSession(req: Request): BridgeSession | null {
  const token = extractSessionToken(req);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() - session.lastActiveAt > SESSION_TTL_MS) {
    sessions.delete(token);
    return null;
  }
  session.lastActiveAt = Date.now();
  return session;
}

function requireSession(req: Request, res: Response, next: NextFunction): void {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    const requestedWith = String(req.get('X-Requested-With') || '');
    const authHeader = String(req.get('Authorization') || '');
    if (requestedWith !== 'SmartBoard-Web' && !authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(403).json({ error: 'So‘rov sarlavhasi tasdiqlanmadi' });
      return;
    }
  }

  const session = getValidSession(req);
  if (!session) {
    res.status(401).json({ error: 'Sessiya muddati tugagan yoki tizimga kirmagansiz' });
    return;
  }
  (req as Request & { bridgeSession: BridgeSession }).bridgeSession = session;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  requireSession(req, res, () => {
    const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Bu amal faqat Adminlar uchun' });
      return;
    }
    next();
  });
}

async function upstreamFetch(
  serverUrl: string,
  endpointPath: string,
  options: { method?: string; apiKey?: string; body?: unknown } = {}
): Promise<{ status: number; ok: boolean; data: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (options.apiKey) {
      headers['X-API-Key'] = options.apiKey;
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const targetUrl = new URL(endpointPath, `${serverUrl}/`).toString();
    const response = await fetch(targetUrl, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      redirect: 'manual',
      signal: controller.signal,
    });

    const text = await response.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { raw: text };
    }

    return {
      status: response.status,
      ok: response.ok,
      data: parsed,
    };
  } finally {
    clearTimeout(timer);
  }
}

function sendUpstreamResponse(res: Response, upstream: { status: number; ok: boolean; data: unknown }): void {
  if (upstream.status === 401 || upstream.status === 403) {
    const rawMsg =
      upstream.data && typeof upstream.data === 'object' && 'error' in upstream.data
        ? String((upstream.data as { error?: unknown }).error || '')
        : '';
    res.status(502).json({
      error: rawMsg
        ? `Markaziy server API xatosi: ${rawMsg}. Yangi API kalitni SMARTBOARD_API_KEY ga kiriting.`
        : 'Markaziy server API kaliti notōḡri yoki bekor qilingan. Yangi API kalitni SMARTBOARD_API_KEY ga kiriting.',
    });
    return;
  }
  if (upstream.ok && upstream.data && typeof upstream.data === 'object' && 'raw' in upstream.data) {
    res.status(502).json({
      error: 'Markaziy serverdan kutilmagan javob keldi.',
    });
    return;
  }
  res.status(upstream.status).json(upstream.data);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'SmartBoard 86 Web Bridge' });
  });

  app.get('/api/bridge/config', (req: Request, res: Response) => {
    const existing = getValidSession(req);
    const avatars = loadAvatars();
    const avatarUrl = existing ? (avatars[existing.username] || null) : null;
    res.json({
      defaultServerUrl: DEFAULT_REMOTE_SERVER_URL,
      hasEnvApiKey: Boolean(ENV_API_KEY),
      authenticated: Boolean(existing),
      role: existing ? existing.role : null,
      username: existing ? existing.username : null,
      avatarUrl,
      sessionToken: existing ? existing.id : null,
    });
  });

  // Profile endpoint to get & update avatar
  app.get('/api/bridge/profile', requireSession, (req: Request, res: Response) => {
    const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
    const avatars = loadAvatars();
    res.json({
      status: 'ok',
      username: session.username,
      role: session.role,
      avatarUrl: avatars[session.username] || null,
    });
  });

  app.post('/api/bridge/profile', requireSession, (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const { avatarUrl } = (req.body || {}) as { avatarUrl?: string };
      const avatars = loadAvatars();
      avatars[session.username] = String(avatarUrl || '').trim();
      saveAvatars(avatars);
      res.json({ status: 'ok', avatarUrl: avatars[session.username] });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Profil rasmini saqlashda xatolik' });
    }
  });

  app.post('/api/bridge/login', async (req: Request, res: Response) => {
    try {
      const { username, password } = (req.body || {}) as { username?: string; password?: string };
      const cleanUser = String(username || '').replace(/\s+/g, ' ').trim();
      const cleanPass = String(password || '').trim();

      if (!cleanUser || !cleanPass) {
        res.status(400).json({ error: 'Foydalanuvçi nomi va parol kiritilişi şart' });
        return;
      }

      let role: 'ADMIN' | 'TEACHER' = 'TEACHER';
      let authUsername = cleanUser;

      const userLower = cleanUser.toLowerCase();
      const isSuperAdmin =
        userLower === 'ismoilov shohjahon' ||
        userLower === 'ismoilov şohjahon' ||
        userLower === 'admin' ||
        userLower === 'superadmin';
      const isItAdmin =
        userLower === 'bohodirov husniddin' ||
        userLower === 'husniddin' ||
        userLower === 'itadmin';

      if (isSuperAdmin) {
        if (cleanPass !== '1264' && cleanPass !== ADMIN_PASSWORD) {
          res.status(401).json({ error: 'Super Admin paroli notōḡri' });
          return;
        }
        role = 'ADMIN';
        authUsername = 'Ismoilov Şohjahon';
      } else if (isItAdmin) {
        if (cleanPass !== '2323' && cleanPass !== ADMIN_PASSWORD) {
          res.status(401).json({ error: 'IT Admin paroli notōḡri' });
          return;
        }
        role = 'ADMIN';
        authUsername = 'Bohodirov Husniddin';
      } else {
        const teachersAuth = loadTeachersAuth();
        const normalizeTeacherName = (s: string) =>
          s.toLowerCase().replace(/ş/g, 'sh').replace(/ç/g, 'ch').replace(/ō/g, "o'").replace(/ḡ/g, "g'").replace(/o‘/g, "o'").replace(/g‘/g, "g'");
        const foundTeacher = teachersAuth.find(
          (t) => normalizeTeacherName(t.name) === normalizeTeacherName(cleanUser)
        );
        if (!foundTeacher || foundTeacher.passwordHash !== hashPassword(cleanPass)) {
          if (cleanPass === ADMIN_PASSWORD) {
            role = 'ADMIN';
            authUsername = cleanUser;
          } else {
            res.status(401).json({ error: 'Foydalanuvçi nomi yoki parol notōḡri' });
            return;
          }
        } else {
          role = 'TEACHER';
          authUsername = foundTeacher.name;
        }
      }

      const safeUrl = await validateSafeServerUrl(DEFAULT_REMOTE_SERVER_URL);

      let serverStatus: unknown = null;
      let warning: string | null = null;

      if (!ENV_API_KEY) {
        warning = 'SMARTBOARD_API_KEY sozlanmagan. Server bilan aloqa mavjud emas.';
      } else {
        try {
          const verify = await upstreamFetch(safeUrl, '/api/v1/status', {
            method: 'GET',
            apiKey: ENV_API_KEY,
          });
          if (verify.ok) {
            serverStatus = verify.data;
          } else if (verify.status === 401 || verify.status === 403) {
            const upstreamErr =
              verify.data && typeof verify.data === 'object' && 'error' in verify.data
                ? String((verify.data as { error?: unknown }).error || '')
                : '';
            warning = upstreamErr
              ? `Markaziy server API kaliti rad etildi: ${upstreamErr}. Telegram botdan yangi API kalit olib, SMARTBOARD_API_KEY ni yangilang.`
              : 'Markaziy server API kaliti notōḡri yoki bekor qilingan.';
          } else {
            warning = `Markaziy server javob bermadi (${verify.status}).`;
          }
        } catch {
          warning = 'Markaziy server bilan vaqtinça aloqa ōrnatib bōlmadi.';
        }
      }

      const sessionId = crypto.randomBytes(32).toString('hex');
      const now = Date.now();
      sessions.set(sessionId, {
        id: sessionId,
        serverUrl: safeUrl,
        apiKey: ENV_API_KEY,
        role,
        username: authUsername,
        createdAt: now,
        lastActiveAt: now,
      });

      setSessionCookie(res, sessionId);
      const avatars = loadAvatars();
      res.json({
        status: 'authenticated',
        role,
        username: authUsername,
        avatarUrl: avatars[authUsername] || avatars[cleanUser] || null,
        sessionToken: sessionId,
        serverStatus,
        warning,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Tizimga kirişda xatolik',
      });
    }
  });

  app.post('/api/bridge/logout', (req: Request, res: Response) => {
    const token = extractSessionToken(req);
    if (token) {
      sessions.delete(token);
    }
    clearSessionCookie(res);
    res.json({ status: 'logged_out' });
  });

  app.get('/api/bridge/status', requireSession, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/status', {
        apiKey: session.apiKey,
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Server javob bermadi' });
    }
  });

  app.get('/api/bridge/data', requireSession, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const limit = Math.min(500, Math.max(1, parseInt(String(req.query.limit || '150'), 10) || 150));
      const upstream = await upstreamFetch(session.serverUrl, `/api/v1/data?limit=${limit}`, {
        apiKey: session.apiKey,
      });
      if (upstream.ok && upstream.data && typeof upstream.data === 'object' && !('raw' in upstream.data)) {
        const d = upstream.data as Record<string, unknown>;
        res.json({
          ...d,
          status: typeof d.status === 'string' ? d.status : 'ok',
          serverTime: typeof d.serverTime === 'string' ? d.serverTime : '',
          rooms: Array.isArray(d.rooms) ? d.rooms : [],
          boards: Array.isArray(d.boards) ? d.boards : [],
          teachers: Array.isArray(d.teachers) ? d.teachers : [],
          itAdmins: Array.isArray(d.itAdmins) ? d.itAdmins : [],
          logs: Array.isArray(d.logs) ? d.logs : [],
        });
        return;
      }
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Ma’lumotlarni olib bōlmadi' });
    }
  });

  app.post('/api/bridge/board/unlock', requireSession, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const { targetRoomId, teacherName, durationMinutes } = (req.body || {}) as {
        targetRoomId?: string;
        teacherName?: string;
        durationMinutes?: number;
      };
      const activeTeacher = session.role === 'TEACHER' ? session.username : (teacherName || session.username);
      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/board/unlock', {
        method: 'POST',
        apiKey: session.apiKey,
        body: {
          targetRoomId: String(targetRoomId || 'ALL').trim(),
          teacherName: String(activeTeacher || '').trim(),
          durationMinutes: Math.min(240, Math.max(1, Number(durationMinutes) || 45)),
        },
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Doskani oçişda xatolik' });
    }
  });

  app.post('/api/bridge/board/lock', requireSession, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const { targetRoomId, reason } = (req.body || {}) as {
        targetRoomId?: string;
        reason?: string;
      };
      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/board/lock', {
        method: 'POST',
        apiKey: session.apiKey,
        body: {
          targetRoomId: String(targetRoomId || 'ALL').trim(),
          reason: String(reason || '').trim(),
        },
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Doskani qulflaşda xatolik' });
    }
  });

  app.post('/api/bridge/board/extend', requireSession, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const { targetRoomId, minutes } = (req.body || {}) as {
        targetRoomId?: string;
        minutes?: number;
      };
      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/board/extend', {
        method: 'POST',
        apiKey: session.apiKey,
        body: {
          targetRoomId: String(targetRoomId || 'ALL').trim(),
          minutes: Math.min(120, Math.max(1, Number(minutes) || 10)),
        },
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Vaqtni uzaytirişda xatolik' });
    }
  });

  app.get('/api/bridge/rooms', requireAdmin, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/rooms', {
        apiKey: session.apiKey,
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Xonalarni olib bōlmadi' });
    }
  });

  app.post('/api/bridge/rooms', requireAdmin, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const { id, name } = (req.body || {}) as { id?: string; name?: string };
      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/rooms', {
        method: 'POST',
        apiKey: session.apiKey,
        body: {
          id: String(id || '').trim(),
          name: String(name || '').trim(),
        },
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Xonani saqlaşda xatolik' });
    }
  });

  app.delete('/api/bridge/rooms/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const roomId = encodeURIComponent(String(req.params.id || '').trim());
      const upstream = await upstreamFetch(session.serverUrl, `/api/v1/rooms/${roomId}`, {
        method: 'DELETE',
        apiKey: session.apiKey,
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Xonani ōçirişda xatolik' });
    }
  });

  app.get('/api/bridge/teachers', requireAdmin, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/teachers', {
        apiKey: session.apiKey,
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Ōqituvçilarni olib bōlmadi' });
    }
  });

  app.post('/api/bridge/teachers', requireAdmin, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const { id, name, password } = (req.body || {}) as { id?: number | string; name?: string; password?: string };
      const cleanName = String(name || '').trim();
      const cleanPass = String(password || '').trim();
      const numericId = Number(id);

      if (!numericId || numericId <= 0 || !cleanName || !cleanPass) {
        res.status(400).json({ error: 'Telegram ID, ism va parol kiritilişi şart' });
        return;
      }

      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/teachers', {
        method: 'POST',
        apiKey: session.apiKey,
        body: {
          id: numericId,
          name: cleanName,
        },
      });

      if (!upstream.ok) {
        sendUpstreamResponse(res, upstream);
        return;
      }

      const teachersAuth = loadTeachersAuth();
      const existingIdx = teachersAuth.findIndex((t) => Number(t.id) === numericId);
      const newRecord: TeacherAuthRecord = {
        id: numericId,
        name: cleanName,
        passwordHash: hashPassword(cleanPass),
      };
      if (existingIdx !== -1) {
        teachersAuth[existingIdx] = newRecord;
      } else {
        teachersAuth.push(newRecord);
      }
      saveTeachersAuth(teachersAuth);

      res.json({ status: 'ok', id: numericId, name: cleanName });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Ōqituvçini saqlaşda xatolik' });
    }
  });

  app.delete('/api/bridge/teachers/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const targetIdStr = String(req.params.id || '').trim();
      const targetIdNum = parseInt(targetIdStr, 10);
      const teacherId = encodeURIComponent(targetIdStr);

      const upstream = await upstreamFetch(session.serverUrl, `/api/v1/teachers/${teacherId}`, {
        method: 'DELETE',
        apiKey: session.apiKey,
      });

      if (!upstream.ok) {
        sendUpstreamResponse(res, upstream);
        return;
      }

      const teachersAuth = loadTeachersAuth();
      const filtered = teachersAuth.filter((t) => Number(t.id) !== targetIdNum);
      saveTeachersAuth(filtered);

      res.json({ status: 'ok', deletedId: targetIdNum });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Ōqituvçini ōçirişda xatolik' });
    }
  });

  app.get('/api/bridge/logs', requireAdmin, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const limit = Math.min(500, Math.max(1, parseInt(String(req.query.limit || '100'), 10) || 100));
      const upstream = await upstreamFetch(session.serverUrl, `/api/v1/logs?limit=${limit}`, {
        apiKey: session.apiKey,
      });
      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Jurnalni olib bōlmadi' });
    }
  });

  app.post('/api/bridge/reset', requireAdmin, async (req: Request, res: Response) => {
    try {
      const session = (req as Request & { bridgeSession: BridgeSession }).bridgeSession;
      const confirm = (req.body || {}).confirm;
      if (confirm !== true && confirm !== 'true') {
        res.status(400).json({ error: 'Tasdiqlaş talab qilinadi' });
        return;
      }

      const upstream = await upstreamFetch(session.serverUrl, '/api/v1/reset', {
        method: 'POST',
        apiKey: session.apiKey,
        body: { confirm: true },
      });

      if (upstream.ok) {
        saveTeachersAuth([]);
      }

      sendUpstreamResponse(res, upstream);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Bazani tozalaşda xatolik' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartBoard 86 Web Bridge running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
