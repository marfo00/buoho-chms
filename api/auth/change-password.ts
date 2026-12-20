import {
  applySecurityHeaders,
  AuthConfigError,
  GenericReq,
  GenericRes,
  getAuthenticatedUser,
  hashPassword,
  parseJsonBody,
  upsertUser,
  verifyPassword,
} from '../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Authentication required' });

    const body = parseJsonBody(req.body);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    }

    const ok = await verifyPassword(currentPassword, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    await upsertUser({
      ...user,
      passwordHash: await hashPassword(newPassword),
      passwordResetRequired: false,
    });

    return res.status(200).json({ success: true });
  } catch (err) {
    if (err instanceof AuthConfigError) {
      return res.status(503).json({ error: err.message, missingEnvVars: err.missingEnvVars });
    }
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Password change failed' });
  }
}
