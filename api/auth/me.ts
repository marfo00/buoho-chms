import { applySecurityHeaders, GenericReq, GenericRes, getAuthenticatedUser, sanitizeUser } from '../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return res.status(200).json({ user: sanitizeUser(user) });
}
