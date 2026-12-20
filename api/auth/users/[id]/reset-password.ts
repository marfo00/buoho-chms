import {
  applySecurityHeaders,
  AuthConfigError,
  createTempPassword,
  GenericReq,
  GenericRes,
  getAuthenticatedUser,
  hashPassword,
  loadUsers,
  parseJsonBody,
  upsertUser,
} from '../../../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authUser = await getAuthenticatedUser(req);
  if (!authUser) return res.status(401).json({ error: 'Authentication required' });
  if (authUser.role !== 'superadmin') return res.status(403).json({ error: 'Superadmin privileges required' });

  const idParam = req.query?.id;
  const id = Array.isArray(idParam) ? idParam[0] : String(idParam || '');
  if (!id) return res.status(400).json({ error: 'User ID is required' });

  try {
    const users = await loadUsers();
    const target = users.find((u) => u.id === id);
    if (!target) return res.status(404).json({ error: 'User account not found.' });

    const body = parseJsonBody(req.body);
    const supplied = typeof body.newPassword === 'string' ? body.newPassword : '';
    const temporaryPassword = supplied.length >= 8 ? supplied : createTempPassword();

    await upsertUser({
      ...target,
      passwordHash: await hashPassword(temporaryPassword),
      passwordResetRequired: true,
    });

    return res.status(200).json({
      success: true,
      username: target.username,
      temporaryPassword,
    });
  } catch (err) {
    if (err instanceof AuthConfigError) {
      return res.status(503).json({ error: err.message, missingEnvVars: err.missingEnvVars });
    }
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Password reset failed' });
  }
}
