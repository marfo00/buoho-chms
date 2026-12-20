import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { LocalAssembly, Permission, PortalType, Role, User } from '../types/chms';
import { ROLE_PERMISSIONS, ROLE_TO_PORTAL } from '../lib/permissions';
import { storageService } from '../services/storageService';

export interface PerspectiveOverride {
  portalType: PortalType;
  role: Role;
  assemblyId?: string;
  assemblyName?: string;
}

interface AuthContextType {
  currentUser: User | null;
  authToken: string | null;
  needsSetup: boolean;
  persistenceReady: boolean;
  authStorage: 'supabase' | 'local-file' | 'unconfigured' | null;
  missingEnvVars: string[];
  configError: string | null;
  authLoading: boolean;
  effectivePortal: PortalType;
  effectiveRole: Role;
  effectiveAssemblyId: string | undefined;
  effectiveAssemblyName: string | undefined;
  isSimulating: boolean;
  perspective: PerspectiveOverride | null;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  setupInitialAdmin: (payload: {
    username: string;
    name: string;
    email?: string;
    phone?: string;
    password: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  hasPermission: (permission: Permission) => boolean;
  setPerspective: (override: PerspectiveOverride | null) => void;
  apiFetch: (url: string, init?: RequestInit) => Promise<Response>;
  refreshAuthStatus: () => Promise<void>;
  refreshUserFromServer: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function hydrateUser(raw: Omit<User, 'permissions'> & { permissions?: Permission[]; extraPermissions?: Permission[] }): User {
  const role = raw.role;
  const base = ROLE_PERMISSIONS[role] || [];
  const extra = Array.isArray(raw.extraPermissions) ? raw.extraPermissions : [];
  return {
    ...raw,
    portalType: raw.portalType || ROLE_TO_PORTAL[role],
    extraPermissions: extra,
    permissions: Array.from(new Set([...base, ...extra])),
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Security rule: keep Bearer session token & user strictly in React memory (never localStorage)
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [persistenceReady, setPersistenceReady] = useState(true);
  const [authStorage, setAuthStorage] = useState<'supabase' | 'local-file' | 'unconfigured' | null>(null);
  const [missingEnvVars, setMissingEnvVars] = useState<string[]>([]);
  const [configError, setConfigError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [perspective, setPerspectiveState] = useState<PerspectiveOverride | null>(null);

  const refreshAuthStatus = useCallback(async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch('/api/auth/status', { signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      const ready = data.persistenceReady !== false && res.ok;
      setPersistenceReady(ready);
      setNeedsSetup(ready && Boolean(data.needsSetup));
      if (data.authStorage === 'supabase' || data.authStorage === 'local-file' || data.authStorage === 'unconfigured') {
        setAuthStorage(data.authStorage);
      }
      setMissingEnvVars(Array.isArray(data.missingEnvVars) ? data.missingEnvVars.map(String) : []);
      setConfigError(
        !ready
          ? String(
              data.configError ||
                data.error ||
                'Permanent authentication database is unavailable. Check Supabase environment configuration.'
            )
          : null
      );
    } catch {
      // Keep existing state so the sign-in form remains usable
    } finally {
      window.clearTimeout(timer);
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  const apiFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    [authToken]
  );

  const refreshUserFromServer = useCallback(async () => {
    if (!authToken) return;
    const res = await apiFetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      setCurrentUser(hydrateUser(data.user));
    }
  }, [authToken, apiFetch]);

  const login = async (username: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 503) {
          setPersistenceReady(false);
          setConfigError(String(data.error || 'Authentication database unavailable.'));
          if (Array.isArray(data.missingEnvVars)) {
            setMissingEnvVars(data.missingEnvVars.map(String));
          }
        }
        return { success: false, error: data.error || 'Authentication failed.' };
      }
      const user = hydrateUser(data.user);
      setAuthToken(data.token);
      setCurrentUser(user);
      setPerspectiveState(null);
      setNeedsSetup(false);
      setPersistenceReady(true);
      setConfigError(null);
      storageService.addAuditLog(user, 'User Login', 'Auth', `${user.name} (${user.role}) signed in.`, 'info');
      return { success: true };
    } catch {
      return { success: false, error: 'Unable to reach authentication server.' };
    }
  };

  const setupInitialAdmin = async (payload: {
    username: string;
    name: string;
    email?: string;
    phone?: string;
    password: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 409) {
          setNeedsSetup(false);
        }
        if (res.status === 503) {
          setPersistenceReady(false);
          setNeedsSetup(false);
          setConfigError(String(data.error || 'Authentication database unavailable.'));
          if (Array.isArray(data.missingEnvVars)) {
            setMissingEnvVars(data.missingEnvVars.map(String));
          }
        }
        return { success: false, error: data.error || 'Administrator setup failed.' };
      }
      const user = hydrateUser(data.user);
      setAuthToken(data.token);
      setCurrentUser(user);
      setPerspectiveState(null);
      setNeedsSetup(false);
      setPersistenceReady(true);
      setConfigError(null);
      storageService.addAuditLog(user, 'Initial Admin Setup', 'Auth', `Created permanent Superadmin account "${user.username}".`, 'info');
      return { success: true };
    } catch {
      return { success: false, error: 'Unable to reach authentication server.' };
    }
  };

  const logout = () => {
    const tokenSnapshot = authToken;
    if (currentUser) {
      storageService.addAuditLog(currentUser, 'User Logout', 'Auth', `${currentUser.name} signed out.`, 'info');
    }
    // Notify stateless server logout endpoint; never deletes user accounts or setup flags.
    void fetch('/api/auth/logout', {
      method: 'POST',
      headers: tokenSnapshot ? { Authorization: `Bearer ${tokenSnapshot}` } : undefined,
    }).catch(() => undefined);

    setCurrentUser(null);
    setAuthToken(null);
    setPerspectiveState(null);
  };

  const effectiveRole: Role = perspective?.role || currentUser?.role || 'local_secretary';
  const effectivePortal: PortalType =
    perspective?.portalType || currentUser?.portalType || ROLE_TO_PORTAL[effectiveRole];

  const isLocalScope = effectivePortal === 'local_assembly';
  const fallbackAssembly: LocalAssembly | undefined = isLocalScope
    ? storageService.getAssemblies()[0]
    : undefined;

  const effectiveAssemblyId: string | undefined = isLocalScope
    ? perspective?.assemblyId || currentUser?.assemblyId || fallbackAssembly?.id
    : undefined;

  const effectiveAssemblyName: string | undefined = isLocalScope
    ? perspective?.assemblyName || currentUser?.assemblyName || fallbackAssembly?.name
    : undefined;

  const isSimulating = Boolean(perspective && currentUser?.role === 'superadmin');

  const hasPermission = (permission: Permission): boolean => {
    if (!currentUser) return false;
    if (isSimulating && perspective) {
      return (ROLE_PERMISSIONS[perspective.role] || []).includes(permission);
    }
    const base = ROLE_PERMISSIONS[currentUser.role] || [];
    const extra = currentUser.extraPermissions || [];
    return base.includes(permission) || extra.includes(permission);
  };

  const setPerspective = (override: PerspectiveOverride | null) => {
    if (currentUser?.role !== 'superadmin') return;
    setPerspectiveState(override);
    if (override) {
      storageService.addAuditLog(
        currentUser,
        'Perspective Changed',
        'Security',
        `Switched workspace view to ${override.role}${override.assemblyName ? ` (${override.assemblyName})` : ''}.`,
        'info'
      );
    } else {
      storageService.addAuditLog(currentUser, 'Perspective Restored', 'Security', 'Returned to Superadmin view.', 'info');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        authToken,
        needsSetup,
        persistenceReady,
        authStorage,
        missingEnvVars,
        configError,
        authLoading,
        effectivePortal,
        effectiveRole,
        effectiveAssemblyId,
        effectiveAssemblyName,
        isSimulating,
        perspective,
        login,
        setupInitialAdmin,
        logout,
        hasPermission,
        setPerspective,
        apiFetch,
        refreshAuthStatus,
        refreshUserFromServer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
