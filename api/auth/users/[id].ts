import {
  applySecurityHeaders,
  AuthConfigError,
  GenericReq,
  GenericRes,
  getAuthenticatedUser,
  loadUsers,
  parseJsonBody,
  Role,
  ROLE_TO_LEVEL,
  ROLE_TO_PORTAL,
  sanitizeUser,
  upsertUser,
  VALID_ROLES,
} from '../../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'PATCH') {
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
    const updated = { ...target };

    const nextStatus = body.status;
    if (typeof nextStatus === 'string' && ['active', 'locked', 'inactive'].includes(nextStatus)) {
      if (target.id === authUser.id && nextStatus !== 'active') {
        return res.status(400).json({ error: 'You cannot lock or deactivate your own administrator account.' });
      }
      updated.status = nextStatus as typeof updated.status;
    }

    if (typeof body.name === 'string' && body.name.trim()) updated.name = body.name.trim();
    if (typeof body.email === 'string') updated.email = body.email.trim();
    if (typeof body.phone === 'string') updated.phone = body.phone.trim();
    if (typeof body.role === 'string' && VALID_ROLES.has(body.role as Role)) {
      const r = body.role as Role;
      updated.role = r;
      updated.portalType = ROLE_TO_PORTAL[r];
      updated.jurisdictionLevel = ROLE_TO_LEVEL[r];
    }
    if (typeof body.assemblyId === 'string') updated.assemblyId = body.assemblyId || undefined;
    if (typeof body.assemblyName === 'string') updated.assemblyName = body.assemblyName || undefined;
    if (Array.isArray(body.extraPermissions)) {
      const ALLOWED = new Set(['membership_form.configure']);
      updated.extraPermissions = body.extraPermissions
        .filter((p): p is string => typeof p === 'string' && ALLOWED.has(p));
    }

    await upsertUser(updated);
    return res.status(200).json({ user: sanitizeUser(updated) });
  } catch (err) {
    if (err instanceof AuthConfigError) {
      return res.status(503).json({ error: err.message, missingEnvVars: err.missingEnvVars });
    }
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Update failed' });
  }
}
