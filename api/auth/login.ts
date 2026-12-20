import {
  applySecurityHeaders,
  assertAuthStorageReady,
  AuthConfigError,
  checkLoginRateLimit,
  createSessionToken,
  findUserByUsername,
  GenericReq,
  GenericRes,
  getClientKey,
  parseJsonBody,
  sanitizeUser,
  upsertUser,
  verifyPassword,
} from '../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!checkLoginRateLimit(getClientKey(req))) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait a minute and try again.' });
  }

  try {
    assertAuthStorageReady();

    const body = parseJsonBody(req.body);
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const found = await findUserByUsername(username);
    if (!found) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    if (found.status !== 'active') {
      return res.status(403).json({ error: `Account is ${found.status}. Contact your system administrator.` });
    }

    const valid = await verifyPassword(password, found.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const updated = await upsertUser({ ...found, lastLogin: new Date().toISOString() });

    return res.status(200).json({
      token: createSessionToken(updated),
      user: sanitizeUser(updated),
    });
  } catch (err) {
    const status = err instanceof AuthConfigError ? 503 : 500;
    return res.status(status).json({ error: err instanceof Error ? err.message : 'Login failed' });
  }
}
