import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type Role =
  | 'superadmin'
  | 'district_pastor'
  | 'district_clerk'
  | 'local_presiding_elder'
  | 'local_secretary';

export type PortalType =
  | 'superadmin'
  | 'district_pastor'
  | 'district_secretariat'
  | 'local_assembly';

export interface StoredAuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  portalType: PortalType;
  jurisdictionLevel: 'global' | 'area' | 'district' | 'local';
  districtId: string;
  districtName: string;
  assemblyId?: string;
  assemblyName?: string;
  status: 'active' | 'locked' | 'inactive';
  passwordHash: string;
  passwordResetRequired?: boolean;
  lastLogin: string;
  createdAt: string;
  linkedOfficerId?: string;
  extraPermissions?: string[];
}

export interface SessionPayload {
  userId: string;
  role: Role;
  exp: number;
}

export interface GenericReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  query?: Record<string, unknown>;
  ip?: string;
}

export interface GenericRes {
  status: (code: number) => GenericRes;
  json: (data: unknown) => unknown;
  setHeader?: (name: string, value: string) => void;
}

export class AuthConfigError extends Error {
  public readonly statusCode = 503;
  public readonly missingEnvVars: string[];
  constructor(message: string, missingEnvVars: string[] = []) {
    super(message);
    this.name = 'AuthConfigError';
    this.missingEnvVars = missingEnvVars;
  }
}

export const ROLE_TO_PORTAL: Record<Role, PortalType> = {
  superadmin: 'superadmin',
  district_pastor: 'district_pastor',
  district_clerk: 'district_secretariat',
  local_presiding_elder: 'local_assembly',
  local_secretary: 'local_assembly',
};

export const ROLE_TO_LEVEL: Record<Role, 'global' | 'district' | 'local'> = {
  superadmin: 'global',
  district_pastor: 'district',
  district_clerk: 'district',
  local_presiding_elder: 'local',
  local_secretary: 'local',
};

export const VALID_ROLES = new Set<Role>([
  'superadmin',
  'district_pastor',
  'district_clerk',
  'local_presiding_elder',
  'local_secretary',
]);

const SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const ephemeralSecret = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || ephemeralSecret;
}

function getFirebaseProjectId(): string {
  return (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '').trim();
}

function isServerlessRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function getLocalAuthFilePath(): string {
  return path.resolve(process.cwd(), 'data', 'auth-users.json');
}

function hasFirebaseAppletConfig(): boolean {
  try {
    const p = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(p)) return false;
    const raw = JSON.parse(fs.readFileSync(p, 'utf8')) as { projectId?: string };
    return Boolean(raw.projectId && raw.projectId !== 'remixed-project-id');
  } catch {
    return false;
  }
}

export function getAuthStorageMode(): 'firebase' | 'unconfigured' {
  if (getFirebaseProjectId() || hasFirebaseAppletConfig()) return 'firebase';
  return 'unconfigured';
}

export function getAuthDiagnostics(): {
  mode: 'firebase' | 'unconfigured';
  persistenceReady: boolean;
  isServerless: boolean;
  missingEnvVars: string[];
  configError?: string;
} {
  const isServerless = isServerlessRuntime();
  const mode = getAuthStorageMode();
  if (mode === 'unconfigured') {
    return {
      mode,
      persistenceReady: false,
      isServerless,
      missingEnvVars: ['VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_APP_ID'],
      configError:
        'Firebase project is not configured for this deployment. Add VITE_FIREBASE_* environment variables in Vercel and redeploy.',
    };
  }
  return {
    mode,
    persistenceReady: true,
    isServerless,
    missingEnvVars: [],
  };
}

export function assertAuthStorageReady(): void {
  const diag = getAuthDiagnostics();
  if (!diag.persistenceReady) {
    throw new AuthConfigError(diag.configError || 'Firebase is not configured.', diag.missingEnvVars);
  }
}

export function applySecurityHeaders(res: GenericRes): void {
  if (res.setHeader) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
  }
}

export function parseJsonBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derived) => {
      if (err) reject(err);
      else resolve(`${salt}:${derived.toString('hex')}`);
    });
  });
}

export function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!storedHash || !storedHash.includes(':')) return resolve(false);
    const [salt, keyHex] = storedHash.split(':');
    const expected = Buffer.from(keyHex, 'hex');
    crypto.scrypt(password, salt, 64, (err, derived) => {
      if (err || derived.length !== expected.length) return resolve(false);
      resolve(crypto.timingSafeEqual(expected, derived));
    });
  });
}

export function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!decoded.userId || !decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function sanitizeUser(u: StoredAuthUser) {
  const { passwordHash: _ignored, ...safe } = u;
  return safe;
}

// Legacy compatibility helpers (primary auth now runs through Firebase Auth + Firestore)
export async function loadUsers(): Promise<StoredAuthUser[]> {
  if (isServerlessRuntime()) return [];
  const file = getLocalAuthFilePath();
  try {
    if (!fs.existsSync(file)) return [];
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed) ? (parsed as StoredAuthUser[]) : [];
  } catch {
    return [];
  }
}

export async function findUserByUsername(username: string): Promise<StoredAuthUser | null> {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return null;
  const users = await loadUsers();
  return users.find((u) => u.username.toLowerCase() === normalized) || null;
}

export async function hasExistingSuperadmin(): Promise<boolean> {
  const users = await loadUsers();
  return users.some((u) => u.role === 'superadmin');
}

export async function claimInitialBootstrapLock(_adminUserId: string): Promise<boolean> {
  return !(await hasExistingSuperadmin());
}

export async function releaseBootstrapLockOnFailure(_adminUserId: string): Promise<void> {
  return;
}

export async function upsertUser(user: StoredAuthUser): Promise<StoredAuthUser> {
  if (isServerlessRuntime()) {
    throw new AuthConfigError(
      'Primary user management runs through Firebase Authentication and Firestore. Use the Firebase client auth service.'
    );
  }
  const users = await loadUsers();
  const idx = users.findIndex((u) => u.id === user.id);
  if (idx >= 0) users[idx] = user;
  else users.push(user);
  const file = getLocalAuthFilePath();
  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
  return user;
}

export function createSessionToken(user: StoredAuthUser): string {
  return signToken({ userId: user.id, role: user.role, exp: Date.now() + SESSION_TTL_MS });
}

export async function getAuthenticatedUser(req: GenericReq): Promise<StoredAuthUser | null> {
  const rawHeader = req.headers?.authorization || req.headers?.Authorization;
  const authHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) return null;
  const users = await loadUsers();
  return users.find((u) => u.id === payload.userId && u.status === 'active') || null;
}

const attempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 20) return false;
  entry.count += 1;
  return true;
}

export function getClientKey(req: GenericReq): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.ip || 'unknown';
}

export function createTempPassword(): string {
  return `Buoho#${crypto.randomBytes(4).toString('hex')}`;
}
