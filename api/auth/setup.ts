import crypto from 'crypto';
import {
  applySecurityHeaders,
  assertAuthStorageReady,
  AuthConfigError,
  claimInitialBootstrapLock,
  createSessionToken,
  findUserByUsername,
  GenericReq,
  GenericRes,
  hashPassword,
  hasExistingSuperadmin,
  parseJsonBody,
  releaseBootstrapLockOnFailure,
  sanitizeUser,
  StoredAuthUser,
  upsertUser,
} from '../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let claimedAdminId: string | null = null;
  try {
    assertAuthStorageReady();

    if (await hasExistingSuperadmin()) {
      return res.status(409).json({
        error: 'Initial Superadmin account already exists. Please sign in with your existing credentials.',
      });
    }

    const body = parseJsonBody(req.body);
    const username = String(body.username || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');

    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      return res.status(400).json({
        error: 'Username must be at least 3 characters (letters, numbers, dot, underscore, hyphen).',
      });
    }
    if (name.length < 2) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const adminId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const lockAcquired = await claimInitialBootstrapLock(adminId);
    if (!lockAcquired) {
      return res.status(409).json({
        error: 'Initial Superadmin account has already been initialized. Please sign in.',
      });
    }
    claimedAdminId = adminId;

    // Double-check after lock acquisition
    if (await hasExistingSuperadmin()) {
      return res.status(409).json({
        error: 'Initial Superadmin account already exists. Please sign in.',
      });
    }

    const now = new Date().toISOString();
    // Server always enforces Superadmin role strictly during one-time bootstrap
    // — any role field supplied by the browser is ignored.
    const admin: StoredAuthUser = {
      id: adminId,
      username,
      name,
      email,
      phone,
      role: 'superadmin',
      portalType: 'superadmin',
      jurisdictionLevel: 'global',
      districtId: 'dist-buoho',
      districtName: 'Buoho District',
      status: 'active',
      passwordHash: await hashPassword(password),
      lastLogin: now,
      createdAt: now,
    };

    const persisted = await upsertUser(admin);
    const verified = await findUserByUsername(persisted.username);
    if (!verified || verified.role !== 'superadmin') {
      throw new Error('Account persistence could not be confirmed. Please retry.');
    }

    claimedAdminId = null; // keep lock permanently claimed once Superadmin is verified
    return res.status(201).json({
      token: createSessionToken(verified),
      user: sanitizeUser(verified),
    });
  } catch (err) {
    if (claimedAdminId) {
      await releaseBootstrapLockOnFailure(claimedAdminId);
    }
    const status = err instanceof AuthConfigError ? 503 : 500;
    return res.status(status).json({ error: err instanceof Error ? err.message : 'Setup failed' });
  }
}
