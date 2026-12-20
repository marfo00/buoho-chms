import crypto from 'crypto';
import {
  applySecurityHeaders,
  createSessionToken,
  GenericReq,
  GenericRes,
  hashPassword,
  loadUsers,
  parseJsonBody,
  sanitizeUser,
  StoredAuthUser,
  upsertUser,
} from '../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const users = await loadUsers();
    if (users.some((u) => u.role === 'superadmin')) {
      return res.status(409).json({ error: 'Initial administrator account already exists. Please sign in.' });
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

    const now = new Date().toISOString();
    const admin: StoredAuthUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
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

    await upsertUser(admin);
    return res.status(201).json({
      token: createSessionToken(admin),
      user: sanitizeUser(admin),
    });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Setup failed' });
  }
}
