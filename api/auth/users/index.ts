import crypto from 'crypto';
import {
  applySecurityHeaders,
  AuthConfigError,
  findUserByUsername,
  GenericReq,
  GenericRes,
  getAuthenticatedUser,
  hashPassword,
  loadUsers,
  parseJsonBody,
  Role,
  ROLE_TO_LEVEL,
  ROLE_TO_PORTAL,
  sanitizeUser,
  StoredAuthUser,
  upsertUser,
  VALID_ROLES,
} from '../../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  const authUser = await getAuthenticatedUser(req);
  if (!authUser) return res.status(401).json({ error: 'Authentication required' });
  if (authUser.role !== 'superadmin') return res.status(403).json({ error: 'Superadmin privileges required' });

  try {
    if (req.method === 'GET') {
      const users = await loadUsers();
      return res.status(200).json({ users: users.map(sanitizeUser) });
    }

    if (req.method === 'POST') {
      const body = parseJsonBody(req.body);
      const username = String(body.username || '').trim().toLowerCase();
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const phone = String(body.phone || '').trim();
      const role = String(body.role || '') as Role;
      const password = String(body.password || '');
      const assemblyId = body.assemblyId ? String(body.assemblyId).trim() : undefined;
      const assemblyName = body.assemblyName ? String(body.assemblyName).trim() : undefined;
      const linkedOfficerId = body.linkedOfficerId ? String(body.linkedOfficerId).trim() : undefined;

      if (!VALID_ROLES.has(role)) return res.status(400).json({ error: 'Invalid role selected.' });
      if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
        return res.status(400).json({ error: 'Username must be at least 3 characters (letters, numbers, dot, underscore, hyphen).' });
      }
      if (name.length < 2) return res.status(400).json({ error: 'Full name is required.' });
      if (password.length < 8) return res.status(400).json({ error: 'Initial password must be at least 8 characters long.' });
      if ((role === 'local_presiding_elder' || role === 'local_secretary') && !assemblyId) {
        return res.status(400).json({ error: 'Local assembly assignment is required for local accounts.' });
      }

      const existing = await findUserByUsername(username);
      if (existing) {
        return res.status(409).json({ error: `Username "${username}" is already taken.` });
      }

      const now = new Date().toISOString();
      const newUser: StoredAuthUser = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        username,
        name,
        email,
        phone,
        role,
        portalType: ROLE_TO_PORTAL[role],
        jurisdictionLevel: ROLE_TO_LEVEL[role],
        districtId: 'dist-buoho',
        districtName: 'Buoho District',
        assemblyId: ROLE_TO_LEVEL[role] === 'local' ? assemblyId : undefined,
        assemblyName: ROLE_TO_LEVEL[role] === 'local' ? assemblyName : undefined,
        status: 'active',
        passwordHash: await hashPassword(password),
        passwordResetRequired: true,
        lastLogin: 'Never',
        createdAt: now,
        linkedOfficerId,
      };

      await upsertUser(newUser);
      return res.status(201).json({ user: sanitizeUser(newUser) });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    if (err instanceof AuthConfigError) {
      return res.status(503).json({ error: err.message, missingEnvVars: err.missingEnvVars });
    }
    return res.status(500).json({ error: err instanceof Error ? err.message : 'User request failed' });
  }
}
