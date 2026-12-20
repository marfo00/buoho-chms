import { applySecurityHeaders, GenericReq, GenericRes, getAuthStorageMode, loadUsers } from '../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const users = await loadUsers();
    const hasSuperadmin = users.some((u) => u.role === 'superadmin');
    return res.status(200).json({
      needsSetup: !hasSuperadmin,
      userCount: users.length,
      authMode: 'server-scrypt',
      authStorage: getAuthStorageMode(),
    });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Status check failed' });
  }
}
