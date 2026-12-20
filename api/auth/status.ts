import {
  applySecurityHeaders,
  GenericReq,
  GenericRes,
  getAuthDiagnostics,
} from '../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const diag = getAuthDiagnostics();
  return res.status(200).json({
    needsSetup: false,
    persistenceReady: diag.persistenceReady,
    authMode: 'firebase-auth',
    authStorage: diag.mode,
    missingEnvVars: diag.missingEnvVars,
    configError: diag.configError,
  });
}
