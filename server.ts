import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

interface StoredStudentAccount {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'student';
  passwordHash: string;
  createdAt: string;
}

interface StoredAttempt {
  id: string;
  studentId: string;
  cuadernilloId: string;
  cuadernilloTitulo: string;
  anio: number;
  bloque: string;
  especialidad: string;
  modo: 'simulacro' | 'practica';
  puntajeObtenido: number;
  puntajeTotal: number;
  totalPreguntas: number;
  correctas: number;
  incorrectas: number;
  omitidas: number;
  porcentajeAcierto: number;
  tiempoUtilizadoSegundos: number;
  duracionTotalSegundos: number;
  respuestasUsuario: Record<string, string>;
  marcadas: string[];
  completadoEnISO: string;
}

interface AuthStoreData {
  accessCodeHash: string | null;
  users: StoredStudentAccount[];
  attempts: StoredAttempt[];
}

interface SessionUser {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'student';
  authMethod: 'code' | 'credentials';
}

interface AuthenticatedRequest extends Request {
  sessionUser?: SessionUser;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET && process.env.AUTH_SESSION_SECRET.length >= 16
    ? process.env.AUTH_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'magisterprep_store.json');
if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid data store path');
}

const UPSTASH_KEY = 'magisterprep:store:v1';

// In-memory cache so ephemeral/read-only containers never crash on disk writes
let memoryStore: AuthStoreData = {
  accessCodeHash: null,
  users: [],
  attempts: [],
};

function hasUpstashConfig(): boolean {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim() || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || '';
  return url.startsWith('https://') && token.length > 0;
}

function getStorageMode(): 'upstash-redis' | 'ephemeral-local' {
  return hasUpstashConfig() ? 'upstash-redis' : 'ephemeral-local';
}

function normalizeStoreData(parsed: Partial<AuthStoreData> | null | undefined): AuthStoreData {
  return {
    accessCodeHash: typeof parsed?.accessCodeHash === 'string' ? parsed.accessCodeHash : null,
    users: Array.isArray(parsed?.users) ? parsed.users : [],
    attempts: Array.isArray(parsed?.attempts) ? parsed.attempts : [],
  };
}

async function loadStore(): Promise<AuthStoreData> {
  if (hasUpstashConfig()) {
    const baseUrl = process.env.UPSTASH_REDIS_REST_URL!.trim().replace(/\/+$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN!.trim();
    try {
      const res = await fetch(`${baseUrl}/get/${encodeURIComponent(UPSTASH_KEY)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        if (typeof json.result === 'string' && json.result.length > 0) {
          let rawParsed: unknown = JSON.parse(json.result);
          if (typeof rawParsed === 'string') {
            rawParsed = JSON.parse(rawParsed);
          }
          const parsed = normalizeStoreData(rawParsed as Partial<AuthStoreData>);
          memoryStore = parsed;
          return parsed;
        }
        return memoryStore;
      }
    } catch {
      // Fallback to in-memory cache if Upstash is temporarily unreachable
      return memoryStore;
    }
  }

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = normalizeStoreData(JSON.parse(raw) as Partial<AuthStoreData>);
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // Ephemeral/read-only filesystem fallback
  }
  return memoryStore;
}

async function saveStore(store: AuthStoreData): Promise<void> {
  memoryStore = store;

  if (hasUpstashConfig()) {
    const baseUrl = process.env.UPSTASH_REDIS_REST_URL!.trim().replace(/\/+$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN!.trim();
    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', UPSTASH_KEY, JSON.stringify(store)]),
    });
    if (!res.ok) {
      throw new Error('No se pudo guardar en almacenamiento remoto sin disco.');
    }
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (json.error) {
      throw new Error(`Error al guardar en almacenamiento remoto: ${json.error}`);
    }
    return;
  }

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // On read-only ephemeral disks without Upstash configured, keep in memoryStore safely
  }
}

function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifySecretHash(secret: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(secret, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function verifyPlainSecretConstantTime(input: string, expected: string): boolean {
  const inputHash = crypto.createHash('sha256').update(input).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(inputHash, expectedHash);
}

function signToken(user: SessionUser): string {
  const payload = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 12,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyToken(token: string): SessionUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionUser & {
      exp?: number;
    };
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    if (
      typeof decoded.id !== 'string' ||
      typeof decoded.username !== 'string' ||
      typeof decoded.displayName !== 'string'
    ) {
      return null;
    }
    return {
      id: decoded.id,
      username: decoded.username,
      displayName: decoded.displayName,
      role: decoded.role === 'admin' ? 'admin' : 'student',
      authMethod: decoded.authMethod === 'code' ? 'code' : 'credentials',
    };
  } catch {
    return null;
  }
}

function getEnvStudentAccessCode(): string {
  const val = process.env.STUDENT_ACCESS_CODE;
  return typeof val === 'string' ? val.trim() : '';
}

function getEnvTeacherAccessCode(): string {
  const val = process.env.TEACHER_ACCESS_CODE;
  return typeof val === 'string' ? val.trim() : '';
}

function isValidStudentAccessCode(codeInput: string, store: AuthStoreData): boolean {
  const envStudentCode = getEnvStudentAccessCode();
  if (envStudentCode.length > 0) {
    return verifyPlainSecretConstantTime(codeInput, envStudentCode);
  }
  if (store.accessCodeHash) {
    return verifySecretHash(codeInput, store.accessCodeHash);
  }
  return false;
}

function resolveCodeLoginRole(
  codeInput: string,
  store: AuthStoreData
): { valid: true; role: 'admin' | 'student' } | { valid: false } {
  const envTeacherCode = getEnvTeacherAccessCode();
  if (envTeacherCode.length > 0 && verifyPlainSecretConstantTime(codeInput, envTeacherCode)) {
    return { valid: true, role: 'admin' };
  }
  if (isValidStudentAccessCode(codeInput, store)) {
    return { valid: true, role: 'student' };
  }
  return { valid: false };
}

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

function isValidUsernameFormat(username: string): boolean {
  return /^[a-z0-9._-]{3,40}$/.test(username);
}

function isSafePublicMonitorUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function resolvePublicHealthUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  const base =
    envUrl && envUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(envUrl)
      ? envUrl.replace(/\/+$/, '')
      : `${req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol}://${req.get('host')}`;
  return `${base}/api/health`;
}

// Simple per-IP sliding window rate limiter for auth endpoints
const authRateMap = new Map<string, number[]>();
function authRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 5 * 60 * 1000;
  const recent = (authRateMap.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 25) {
    res.status(429).json({
      error: 'Demasiados intentos en poco tiempo. Espera unos minutos antes de reintentar.',
    });
    return;
  }
  recent.push(now);
  authRateMap.set(ip, recent);
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesión no autorizada.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const sessionUser = verifyToken(token);
  if (!sessionUser) {
    res.status(401).json({ error: 'Tu sesión expiró o es inválida.' });
    return;
  }
  req.sessionUser = sessionUser;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.sessionUser || req.sessionUser.role !== 'admin') {
    res.status(403).json({ error: 'Solo el docente administrador puede gestionar accesos.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // --- Keep-Alive & Health Endpoints (for cron-job.org on ephemeral hosts) ---
  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      service: 'magisterprep',
      storageMode: getStorageMode(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/cron/ping', async (req: Request, res: Response) => {
    const expectedCronSecret = process.env.CRON_SECRET?.trim() || '';
    if (expectedCronSecret.length > 0) {
      const authHeader = req.headers.authorization || '';
      const provided = authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length).trim()
        : String(req.headers['x-cron-secret'] || '');
      if (!provided || !verifyPlainSecretConstantTime(provided, expectedCronSecret)) {
        res.status(401).json({ error: 'Token de cron inválido.' });
        return;
      }
    }

    await loadStore();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      pong: true,
      storageMode: getStorageMode(),
      timestamp: new Date().toISOString(),
    });
  });

  // --- Auth Status ---
  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    const store = await loadStore();
    const hasEnvStudentCode = getEnvStudentAccessCode().length > 0;
    const hasEnvTeacherCode = getEnvTeacherAccessCode().length > 0;
    const hasEnvCode = hasEnvStudentCode || hasEnvTeacherCode;
    const hasAccessCode = hasEnvCode || Boolean(store.accessCodeHash);
    const needsBootstrap = !hasEnvCode && !store.accessCodeHash && store.users.length === 0;

    res.json({
      needsBootstrap,
      hasEnvCode,
      hasAccessCode,
      totalStudents: store.users.filter((u) => u.role === 'student').length,
      storageMode: getStorageMode(),
    });
  });

  // --- First-run atomic bootstrap ---
  app.post('/api/auth/bootstrap', authRateLimiter, async (req: Request, res: Response) => {
    const store = await loadStore();
    const hasEnvCode =
      getEnvStudentAccessCode().length > 0 || getEnvTeacherAccessCode().length > 0;

    if (hasEnvCode || store.accessCodeHash || store.users.length > 0) {
      res.status(409).json({
        error: 'El acceso institucional ya fue configurado previamente.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const accessCode = typeof body.accessCode === 'string' ? body.accessCode.trim() : '';
    const rawUsername = typeof body.username === 'string' ? body.username : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName =
      typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 80) : '';

    const username = normalizeUsername(rawUsername);

    if (accessCode.length < 4 || accessCode.length > 40) {
      res.status(400).json({
        error: 'El código de acceso para alumnos debe tener entre 4 y 40 caracteres.',
      });
      return;
    }
    if (!isValidUsernameFormat(username)) {
      res.status(400).json({
        error:
          'El usuario administrador debe tener entre 3 y 40 caracteres (letras, números, punto, guion o guion bajo).',
      });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }

    const adminUser: StoredStudentAccount = {
      id: `adm-${crypto.randomBytes(6).toString('hex')}`,
      username,
      displayName: displayName || username,
      role: 'admin',
      passwordHash: hashSecret(password),
      createdAt: new Date().toISOString(),
    };

    const nextStore: AuthStoreData = {
      accessCodeHash: hashSecret(accessCode),
      users: [adminUser],
      attempts: store.attempts,
    };
    await saveStore(nextStore);

    const sessionUser: SessionUser = {
      id: adminUser.id,
      username: adminUser.username,
      displayName: adminUser.displayName,
      role: 'admin',
      authMethod: 'credentials',
    };
    const token = signToken(sessionUser);
    res.status(201).json({ token, user: sessionUser });
  });

  // --- Login via Student Access Code ---
  app.post('/api/auth/login-code', authRateLimiter, async (req: Request, res: Response) => {
    const store = await loadStore();
    const body = req.body as Record<string, unknown>;
    const accessCode = typeof body.accessCode === 'string' ? body.accessCode.trim() : '';
    const studentName =
      typeof body.studentName === 'string' ? body.studentName.trim().slice(0, 80) : '';

    if (!accessCode) {
      res.status(400).json({ error: 'Ingresa el código de acceso.' });
      return;
    }
    if (studentName.length < 2) {
      res.status(400).json({ error: 'Ingresa tu nombre o código de alumno (mínimo 2 caracteres).' });
      return;
    }

    const resolution = resolveCodeLoginRole(accessCode, store);
    if (!resolution.valid) {
      res.status(401).json({ error: 'El código de acceso no es válido.' });
      return;
    }

    const slug =
      studentName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32) || (resolution.role === 'admin' ? 'docente' : 'alumno');

    const sessionUser: SessionUser = {
      id: `${resolution.role === 'admin' ? 'teacher' : 'code'}-${slug}`,
      username: slug,
      displayName: studentName,
      role: resolution.role,
      authMethod: 'code',
    };
    const token = signToken(sessionUser);
    res.json({ token, user: sessionUser });
  });

  // --- Login via Username & Password ---
  app.post('/api/auth/login-credentials', authRateLimiter, async (req: Request, res: Response) => {
    const store = await loadStore();
    const body = req.body as Record<string, unknown>;
    const rawUsername = typeof body.username === 'string' ? body.username : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const username = normalizeUsername(rawUsername);

    if (!username || !password) {
      res.status(400).json({ error: 'Ingresa tu usuario y contraseña.' });
      return;
    }

    const matched = store.users.find((u) => u.username === username);
    if (!matched || !verifySecretHash(password, matched.passwordHash)) {
      res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
      return;
    }

    const sessionUser: SessionUser = {
      id: matched.id,
      username: matched.username,
      displayName: matched.displayName,
      role: matched.role,
      authMethod: 'credentials',
    };
    const token = signToken(sessionUser);
    res.json({ token, user: sessionUser });
  });

  // --- Self-Register Account (Student or Teacher via respective access code) ---
  app.post('/api/auth/register-student', authRateLimiter, async (req: Request, res: Response) => {
    const store = await loadStore();
    const body = req.body as Record<string, unknown>;
    const accessCode = typeof body.accessCode === 'string' ? body.accessCode.trim() : '';
    const rawUsername = typeof body.username === 'string' ? body.username : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName =
      typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 80) : '';

    const username = normalizeUsername(rawUsername);

    const roleResolution = resolveCodeLoginRole(accessCode, store);
    if (!roleResolution.valid) {
      res.status(401).json({ error: 'El código de autorización no es válido.' });
      return;
    }
    if (!isValidUsernameFormat(username)) {
      res.status(400).json({
        error:
          'El usuario debe tener entre 3 y 40 caracteres (letras, números, punto, guion o guion bajo).',
      });
      return;
    }
    if (displayName.length < 2) {
      res.status(400).json({ error: 'Ingresa tu nombre completo.' });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }
    if (store.users.some((u) => u.username === username)) {
      res.status(409).json({ error: 'Ese nombre de usuario ya está registrado.' });
      return;
    }

    const assignedRole = roleResolution.role;
    const newAccount: StoredStudentAccount = {
      id: `${assignedRole === 'admin' ? 'adm' : 'std'}-${crypto.randomBytes(6).toString('hex')}`,
      username,
      displayName,
      role: assignedRole,
      passwordHash: hashSecret(password),
      createdAt: new Date().toISOString(),
    };
    store.users.push(newAccount);
    await saveStore(store);

    const sessionUser: SessionUser = {
      id: newAccount.id,
      username: newAccount.username,
      displayName: newAccount.displayName,
      role: assignedRole,
      authMethod: 'credentials',
    };
    const token = signToken(sessionUser);
    res.status(201).json({ token, user: sessionUser });
  });

  // --- Verify Current Bearer Session ---
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.sessionUser });
  });

  // --- Admin Infrastructure & cron-job.org Integration ---
  app.get(
    '/api/integrations/status',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const cronKeyConfigured = Boolean(process.env.CRONJOB_API_KEY?.trim());
      const cronSecretConfigured = Boolean(process.env.CRON_SECRET?.trim());
      res.json({
        storageMode: getStorageMode(),
        cronKeyConfigured,
        cronSecretConfigured,
        healthUrl: resolvePublicHealthUrl(req),
      });
    }
  );

  app.get(
    '/api/integrations/cronjob/jobs',
    requireAuth,
    requireAdmin,
    async (_req: AuthenticatedRequest, res: Response) => {
      const apiKey = process.env.CRONJOB_API_KEY?.trim() || '';
      if (!apiKey) {
        res.status(400).json({ error: 'CRONJOB_API_KEY no está configurada en el servidor.' });
        return;
      }

      try {
        const upstream = await fetch('https://api.cron-job.org/jobs', {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (!upstream.ok) {
          res.status(502).json({
            error: `cron-job.org respondió con estado ${upstream.status}. Verifica tu clave API.`,
          });
          return;
        }
        const data = (await upstream.json()) as {
          jobs?: Array<{
            jobId: number;
            title: string;
            url: string;
            enabled: boolean;
            lastStatus: number;
          }>;
        };
        res.json({
          jobs: Array.isArray(data.jobs) ? data.jobs : [],
        });
      } catch {
        res.status(502).json({ error: 'No se pudo conectar con la API de cron-job.org.' });
      }
    }
  );

  app.post(
    '/api/integrations/cronjob/register',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const apiKey = process.env.CRONJOB_API_KEY?.trim() || '';
      if (!apiKey) {
        res.status(400).json({
          error: 'Configura CRONJOB_API_KEY en los secretos del entorno para crear monitores desde aquí.',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const intervalMinutes = Number(body.intervalMinutes);
      const allowedIntervals = [5, 10, 15, 30];
      const safeInterval = allowedIntervals.includes(intervalMinutes) ? intervalMinutes : 10;

      const targetUrl = resolvePublicHealthUrl(req);
      if (!isSafePublicMonitorUrl(targetUrl)) {
        res.status(400).json({
          error:
            'La URL pública de la aplicación no es válida para monitoreo externo. Configura APP_URL con tu dominio público HTTPS.',
        });
        return;
      }

      const minutesSchedule: number[] = [];
      for (let m = 0; m < 60; m += safeInterval) {
        minutesSchedule.push(m);
      }

      const cronSecret = process.env.CRON_SECRET?.trim() || '';
      const jobPayload: Record<string, unknown> = {
        url: cronSecret ? targetUrl.replace(/\/api\/health$/, '/api/cron/ping') : targetUrl,
        enabled: true,
        title: `ProSkill Academy Keep-Alive (${safeInterval} min)`,
        requestMethod: 0,
        schedule: {
          timezone: 'UTC',
          minutes: minutesSchedule,
          hours: [-1],
          mdays: [-1],
          months: [-1],
          wdays: [-1],
        },
      };

      if (cronSecret) {
        jobPayload.extendedData = {
          headers: {
            Authorization: `Bearer ${cronSecret}`,
          },
        };
      }

      try {
        const upstream = await fetch('https://api.cron-job.org/jobs', {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ job: jobPayload }),
        });

        if (!upstream.ok) {
          res.status(502).json({
            error: `cron-job.org rechazó el registro (${upstream.status}). Verifica tu clave API.`,
          });
          return;
        }
        const created = (await upstream.json()) as { jobId?: number };
        res.status(201).json({
          created: true,
          jobId: created.jobId,
          monitoredUrl: jobPayload.url,
          intervalMinutes: safeInterval,
        });
      } catch {
        res.status(502).json({ error: 'No se pudo conectar con cron-job.org.' });
      }
    }
  );

  // --- Admin Student Management ---
  app.get(
    '/api/students',
    requireAuth,
    requireAdmin,
    async (_req: AuthenticatedRequest, res: Response) => {
      const store = await loadStore();
      const envCodeConfigured = getEnvStudentAccessCode().length > 0;
      const envTeacherCodeConfigured = getEnvTeacherAccessCode().length > 0;
      res.json({
        envCodeConfigured,
        envTeacherCodeConfigured,
        students: store.users.map((u) => ({
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          role: u.role,
          createdAt: u.createdAt,
        })),
      });
    }
  );

  app.post(
    '/api/students',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const store = await loadStore();
      const body = req.body as Record<string, unknown>;
      const rawUsername = typeof body.username === 'string' ? body.username : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const displayName =
        typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 80) : '';
      const username = normalizeUsername(rawUsername);

      if (!isValidUsernameFormat(username)) {
        res.status(400).json({
          error:
            'Usuario inválido (3–40 caracteres: letras minúsculas, números, punto, guion o guion bajo).',
        });
        return;
      }
      if (displayName.length < 2) {
        res.status(400).json({ error: 'Ingresa el nombre del alumno.' });
        return;
      }
      if (password.length < 6 || password.length > 100) {
        res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
        return;
      }
      if (store.users.some((u) => u.username === username)) {
        res.status(409).json({ error: 'Ese usuario ya existe.' });
        return;
      }

      const newStudent: StoredStudentAccount = {
        id: `std-${crypto.randomBytes(6).toString('hex')}`,
        username,
        displayName,
        role: 'student',
        passwordHash: hashSecret(password),
        createdAt: new Date().toISOString(),
      };
      store.users.push(newStudent);
      await saveStore(store);

      res.status(201).json({
        student: {
          id: newStudent.id,
          username: newStudent.username,
          displayName: newStudent.displayName,
          role: newStudent.role,
          createdAt: newStudent.createdAt,
        },
      });
    }
  );

  app.delete(
    '/api/students/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const targetId = req.params.id;
      if (req.sessionUser?.id === targetId) {
        res.status(400).json({ error: 'No puedes eliminar tu propia cuenta de administrador.' });
        return;
      }
      const store = await loadStore();
      const idx = store.users.findIndex((u) => u.id === targetId);
      if (idx === -1) {
        res.status(404).json({ error: 'Alumno no encontrado.' });
        return;
      }
      if (store.users[idx].role === 'admin') {
        res.status(403).json({ error: 'No se permite eliminar cuentas de administrador.' });
        return;
      }
      store.users.splice(idx, 1);
      await saveStore(store);
      res.json({ deleted: true });
    }
  );

  app.put(
    '/api/auth/access-code',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      if (getEnvStudentAccessCode().length > 0) {
        res.status(400).json({
          error:
            'El código está definido por la variable de entorno STUDENT_ACCESS_CODE y tiene prioridad.',
        });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const accessCode = typeof body.accessCode === 'string' ? body.accessCode.trim() : '';
      if (accessCode.length < 4 || accessCode.length > 40) {
        res.status(400).json({
          error: 'El nuevo código debe tener entre 4 y 40 caracteres.',
        });
        return;
      }
      const store = await loadStore();
      store.accessCodeHash = hashSecret(accessCode);
      await saveStore(store);
      res.json({ updated: true });
    }
  );

  // --- Server-Side Exam Attempts ---
  app.get('/api/attempts', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const store = await loadStore();
    const studentId = req.sessionUser!.id;
    const list = store.attempts
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => (a.completadoEnISO < b.completadoEnISO ? 1 : -1))
      .slice(0, 50);
    res.json({ attempts: list });
  });

  app.post('/api/attempts', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const store = await loadStore();
    const studentId = req.sessionUser!.id;
    const body = req.body as Record<string, unknown>;

    if (
      typeof body.id !== 'string' ||
      typeof body.cuadernilloId !== 'string' ||
      typeof body.cuadernilloTitulo !== 'string' ||
      typeof body.anio !== 'number' ||
      typeof body.bloque !== 'string' ||
      typeof body.especialidad !== 'string' ||
      (body.modo !== 'simulacro' && body.modo !== 'practica') ||
      typeof body.puntajeObtenido !== 'number' ||
      typeof body.puntajeTotal !== 'number' ||
      typeof body.totalPreguntas !== 'number' ||
      typeof body.correctas !== 'number' ||
      typeof body.incorrectas !== 'number' ||
      typeof body.omitidas !== 'number' ||
      typeof body.porcentajeAcierto !== 'number' ||
      typeof body.tiempoUtilizadoSegundos !== 'number' ||
      typeof body.duracionTotalSegundos !== 'number' ||
      typeof body.completadoEnISO !== 'string'
    ) {
      res.status(400).json({ error: 'Datos de intento inválidos.' });
      return;
    }

    const sanitized: StoredAttempt = {
      id: body.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120),
      studentId,
      cuadernilloId: body.cuadernilloId.slice(0, 120),
      cuadernilloTitulo: body.cuadernilloTitulo.slice(0, 200),
      anio: Math.round(body.anio),
      bloque: body.bloque.slice(0, 120),
      especialidad: body.especialidad.slice(0, 120),
      modo: body.modo,
      puntajeObtenido: body.puntajeObtenido,
      puntajeTotal: body.puntajeTotal,
      totalPreguntas: Math.round(body.totalPreguntas),
      correctas: Math.round(body.correctas),
      incorrectas: Math.round(body.incorrectas),
      omitidas: Math.round(body.omitidas),
      porcentajeAcierto: body.porcentajeAcierto,
      tiempoUtilizadoSegundos: Math.max(0, Math.round(body.tiempoUtilizadoSegundos)),
      duracionTotalSegundos: Math.max(1, Math.round(body.duracionTotalSegundos)),
      respuestasUsuario:
        body.respuestasUsuario && typeof body.respuestasUsuario === 'object'
          ? (body.respuestasUsuario as Record<string, string>)
          : {},
      marcadas: Array.isArray(body.marcadas)
        ? body.marcadas.filter((m): m is string => typeof m === 'string').slice(0, 200)
        : [],
      completadoEnISO: body.completadoEnISO.slice(0, 40),
    };

    store.attempts.unshift(sanitized);
    if (store.attempts.length > 500) {
      store.attempts = store.attempts.slice(0, 500);
    }
    await saveStore(store);
    res.status(201).json({ attempt: sanitized });
  });

  app.delete(
    '/api/attempts/:id',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const store = await loadStore();
      const studentId = req.sessionUser!.id;
      const idx = store.attempts.findIndex(
        (a) => a.id === req.params.id && a.studentId === studentId
      );
      if (idx === -1) {
        res.status(404).json({ error: 'Intento no encontrado.' });
        return;
      }
      store.attempts.splice(idx, 1);
      await saveStore(store);
      res.json({ deleted: true });
    }
  );

  // --- Vite / Static Frontend Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ProSkill Academy server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
