import { applySecurityHeaders, GenericReq, GenericRes } from '../_lib/authCore.js';

/**
 * Stateless sign-out endpoint.
 * Intentionally NEVER deletes the authentication account, user profile, or Superadmin registration flag.
 */
export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  return res.status(200).json({ success: true });
}
