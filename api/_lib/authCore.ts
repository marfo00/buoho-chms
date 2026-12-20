import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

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

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const ephemeralSecret = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || ephemeralSecret;
}

function getSupabaseUrl(): string {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
}

function getSupabaseServiceKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
}

function isServerlessRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const serviceKey = getSupabaseServiceKey();
  if (!url || !serviceKey || url.includes('your-project') || url.includes('placeholder')) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getLocalAuthFilePath(): string {
  return path.resolve(process.cwd(), 'data', 'auth-users.json');
}

export function getAuthStorageMode(): 'supabase' | 'local-file' | 'unconfigured' {
  if (getSupabaseAdmin()) return 'supabase';
  // NEVER fall back to ephemeral /tmp storage on Vercel/serverless:
  // accounts written to /tmp vanish on cold start and send admins back to setup!
  if (isServerlessRuntime()) return 'unconfigured';
  return 'local-file';
}

export function getAuthDiagnostics(): {
  mode: 'supabase' | 'local-file' | 'unconfigured';
  persistenceReady: boolean;
  isServerless: boolean;
  missingEnvVars: string[];
  configError?: string;
} {
  const isServerless = isServerlessRuntime();
  const missing: string[] = [];
  if (!getSupabaseUrl() || getSupabaseUrl().includes('your-project') || getSupabaseUrl().includes('placeholder')) {
    missing.push('SUPABASE_URL (or VITE_SUPABASE_URL)');
  }
  if (!getSupabaseServiceKey()) {
    missing.push('SUPABASE_SERVICE_ROLE_KEY');
  }
  if (isServerless && !process.env.SESSION_SECRET) {
    missing.push('SESSION_SECRET');
  }

  const mode = getAuthStorageMode();
  if (mode === 'unconfigured') {
    return {
      mode,
      persistenceReady: false,
      isServerless,
      missingEnvVars: missing,
      configError:
        'Permanent authentication database is not configured for this deployment. Add SUPABASE_URL (or VITE_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, and SESSION_SECRET in Vercel Environment Variables, run supabase/migrations/003_permanent_auth_and_family_relationships.sql, and redeploy.',
    };
  }

  return {
    mode,
    persistenceReady: true,
    isServerless,
    missingEnvVars: mode === 'supabase' ? (isServerless && !process.env.SESSION_SECRET ? ['SESSION_SECRET'] : []) : missing,
  };
}

export function assertAuthStorageReady(): void {
  const diag = getAuthDiagnostics();
  if (!diag.persistenceReady) {
    throw new AuthConfigError(
      diag.configError || 'Permanent authentication database is not configured.',
      diag.missingEnvVars
    );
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

function mapRowToUser(r: Record<string, unknown>): StoredAuthUser {
  const role = (r.role as Role) || 'local_secretary';
  return {
    id: String(r.id),
    username: String(r.username),
    name: String(r.name),
    email: String(r.email || ''),
    phone: String(r.phone || ''),
    role,
    portalType: (r.portal_type as PortalType) || ROLE_TO_PORTAL[role],
    jurisdictionLevel: (r.jurisdiction_level as StoredAuthUser['jurisdictionLevel']) || ROLE_TO_LEVEL[role],
    districtId: String(r.district_id || 'dist-buoho'),
    districtName: String(r.district_name || 'Buoho District'),
    assemblyId: r.assembly_id ? String(r.assembly_id) : undefined,
    assemblyName: r.assembly_name ? String(r.assembly_name) : undefined,
    status: (r.status as StoredAuthUser['status']) || 'active',
    passwordHash: String(r.password_hash || ''),
    passwordResetRequired: Boolean(r.password_reset_required),
    lastLogin: String(r.last_login || 'Never'),
    createdAt: String(r.created_at || new Date().toISOString()),
    linkedOfficerId: r.linked_officer_id ? String(r.linked_officer_id) : undefined,
    extraPermissions: Array.isArray(r.extra_permissions) ? r.extra_permissions.map(String) : undefined,
  };
}

function mapUserToRow(u: StoredAuthUser): Record<string, unknown> {
  return {
    id: u.id,
    username: u.username.trim().toLowerCase(),
    name: u.name,
    email: u.email || null,
    phone: u.phone || null,
    role: u.role,
    portal_type: u.portalType,
    jurisdiction_level: u.jurisdictionLevel,
    district_id: u.districtId,
    district_name: u.districtName,
    assembly_id: u.assemblyId || null,
    assembly_name: u.assemblyName || null,
    status: u.status,
    password_hash: u.passwordHash,
    password_reset_required: Boolean(u.passwordResetRequired),
    last_login: u.lastLogin,
    created_at: u.createdAt,
    linked_officer_id: u.linkedOfficerId || null,
    extra_permissions: u.extraPermissions || [],
  };
}

function formatSupabaseAuthError(err: { message?: string; code?: string }): string {
  const code = err.code || '';
  if (code === '42P01' || code === '42703' || code === 'PGRST204') {
    return 'Supabase system_users table needs updating. Run supabase/migrations/003_permanent_auth_and_family_relationships.sql in your Supabase SQL Editor.';
  }
  if (code === '23505') {
    return 'An account with this username already exists.';
  }
  return err.message || 'Database error while accessing user accounts.';
}

export async function loadUsers(): Promise<StoredAuthUser[]> {
  assertAuthStorageReady();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('system_users').select('*');
    if (error) {
      console.error('Supabase system_users read error:', error.message, error.code);
      throw new AuthConfigError(formatSupabaseAuthError(error));
    }
    return (data || []).map((row) => mapRowToUser(row as Record<string, unknown>));
  }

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
  assertAuthStorageReady();

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('system_users')
      .select('*')
      .ilike('username', normalized)
      .limit(1);
    if (error) {
      console.error('Supabase findUserByUsername error:', error.message, error.code);
      throw new AuthConfigError(formatSupabaseAuthError(error));
    }
    if (!data || data.length === 0) return null;
    return mapRowToUser(data[0] as Record<string, unknown>);
  }

  const users = await loadUsers();
  return users.find((u) => u.username.toLowerCase() === normalized) || null;
}

export async function hasExistingSuperadmin(): Promise<boolean> {
  assertAuthStorageReady();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('system_users')
      .select('id')
      .eq('role', 'superadmin')
      .limit(1);
    if (error) {
      console.error('Supabase hasExistingSuperadmin error:', error.message, error.code);
      throw new AuthConfigError(formatSupabaseAuthError(error));
    }
    return Boolean(data && data.length > 0);
  }
  const users = await loadUsers();
  return users.some((u) => u.role === 'superadmin');
}

/**
 * Attempts to claim an atomic database lock row before initial Superadmin bootstrap.
 * Returns true if allowed to proceed; false if another administrator already claimed it.
 */
export async function claimInitialBootstrapLock(adminUserId: string): Promise<boolean> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const users = await loadUsers();
    return !users.some((u) => u.role === 'superadmin');
  }
  try {
    const { error } = await sb
      .from('auth_bootstrap_lock')
      .insert({ id: 'initial_superadmin', admin_user_id: adminUserId });
    if (!error) return true;
    // Duplicate primary key => already claimed
    if (error.code === '23505') return false;
    // If lock table isn't migrated yet, fall back to checking system_users directly
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return !(await hasExistingSuperadmin());
    }
    throw new AuthConfigError(formatSupabaseAuthError(error));
  } catch (err) {
    if (err instanceof AuthConfigError) throw err;
    return !(await hasExistingSuperadmin());
  }
}

export async function releaseBootstrapLockOnFailure(adminUserId: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb
      .from('auth_bootstrap_lock')
      .delete()
      .eq('id', 'initial_superadmin')
      .eq('admin_user_id', adminUserId);
  } catch {
    // non-fatal cleanup
  }
}

export async function upsertUser(user: StoredAuthUser): Promise<StoredAuthUser> {
  assertAuthStorageReady();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('system_users')
      .upsert(mapUserToRow(user), { onConflict: 'id' })
      .select('*')
      .single();
    if (error || !data) {
      console.error('Supabase system_users write error:', error?.message, error?.code);
      throw new Error(error ? formatSupabaseAuthError(error) : 'Could not confirm account write in Supabase.');
    }
    return mapRowToUser(data as Record<string, unknown>);
  }

  const users = await loadUsers();
  const idx = users.findIndex((u) => u.id === user.id);
  if (idx >= 0) users[idx] = user;
  else users.push(user);

  const file = getLocalAuthFilePath();
  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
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
  try {
    const users = await loadUsers();
    return users.find((u) => u.id === payload.userId && u.status === 'active') || null;
  } catch {
    return null;
  }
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
