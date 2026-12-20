import {
  applySecurityHeaders,
  AuthConfigError,
  GenericReq,
  GenericRes,
  getAuthDiagnostics,
  hasExistingSuperadmin,
} from '../_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const diag = getAuthDiagnostics();
  if (!diag.persistenceReady) {
    // Do NOT report needsSetup: true when database storage is unconfigured —
    // otherwise users get stuck registering throwaway accounts!
    return res.status(200).json({
      needsSetup: false,
      persistenceReady: false,
      authMode: 'supabase-server-scrypt',
      authStorage: diag.mode,
      missingEnvVars: diag.missingEnvVars,
      configError: diag.configError,
    });
  }

  try {
    const hasSuperadmin = await hasExistingSuperadmin();
    return res.status(200).json({
      needsSetup: !hasSuperadmin,
      persistenceReady: true,
      authMode: 'supabase-server-scrypt',
      authStorage: diag.mode,
      missingEnvVars: diag.missingEnvVars,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Status check failed';
    return res.status(err instanceof AuthConfigError ? 503 : 500).json({
      needsSetup: false,
      persistenceReady: false,
      authMode: 'supabase-server-scrypt',
      authStorage: diag.mode,
      missingEnvVars: diag.missingEnvVars,
      configError: message,
      error: message,
    });
  }
}
