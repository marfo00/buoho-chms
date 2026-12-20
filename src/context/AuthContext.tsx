import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { LocalAssembly, Permission, PortalType, Role, User } from '../types/chms';
import { ROLE_PERMISSIONS, ROLE_TO_PORTAL } from '../lib/permissions';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { storageService } from '../services/storageService';
import {
  bootstrapInitialSuperadmin,
  checkBootstrapInitialized,
  formatFirebaseAuthError,
  loadUserProfile,
  profileToUser,
  signInWithFirebase,
  signOutFromFirebase,
} from '../services/firebaseAuthService';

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
  authStorage: 'firebase' | 'unconfigured' | null;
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
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [persistenceReady, setPersistenceReady] = useState(isFirebaseConfigured());
  const [authStorage, setAuthStorage] = useState<'firebase' | 'unconfigured' | null>(
    isFirebaseConfigured() ? 'firebase' : 'unconfigured'
  );
  const [missingEnvVars, setMissingEnvVars] = useState<string[]>([]);
  const [configError, setConfigError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [perspective, setPerspectiveState] = useState<PerspectiveOverride | null>(null);

  const syncAfterAuth = useCallback((user: User) => {
    void storageService.syncFromFirestore({
      role: user.role,
      districtId: user.districtId || 'dist-buoho',
      assemblyId: user.assemblyId,
    });
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    if (!isFirebaseConfigured()) {
      setPersistenceReady(false);
      setAuthStorage('unconfigured');
      setNeedsSetup(false);
      setMissingEnvVars([
        'VITE_FIREBASE_API_KEY',
        'VITE_FIREBASE_AUTH_DOMAIN',
        'VITE_FIREBASE_PROJECT_ID',
        'VITE_FIREBASE_APP_ID',
      ]);
      setConfigError(
        'Firebase configuration is missing. Add your VITE_FIREBASE_* environment variables and redeploy.'
      );
      setAuthLoading(false);
      return;
    }

    const status = await checkBootstrapInitialized();
    setPersistenceReady(status.ready);
    setAuthStorage(status.ready ? 'firebase' : 'unconfigured');
    setNeedsSetup(status.ready && !status.initialized);
    setMissingEnvVars([]);
    setConfigError(status.ready ? null : status.error || 'Unable to connect to Firebase Firestore.');
    setAuthLoading(false);
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  // Persistent session restoration across page refreshes & browser restarts
  useEffect(() => {
    if (!auth || !isFirebaseConfigured()) {
      setAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setAuthToken(null);
        setPerspectiveState(null);
        setAuthLoading(false);
        return;
      }
      try {
        const [profile, token] = await Promise.all([
          loadUserProfile(fbUser.uid),
          fbUser.getIdToken(),
        ]);
        if (!profile || profile.status !== 'active') {
          setCurrentUser(null);
          setAuthToken(null);
          await signOutFromFirebase();
          setAuthLoading(false);
          return;
        }
        const hydrated = hydrateUser(profileToUser(profile));
        setCurrentUser(hydrated);
        setAuthToken(token);
        setNeedsSetup(false);
        setPersistenceReady(true);
        setConfigError(null);
        syncAfterAuth(hydrated);
      } catch {
        setCurrentUser(null);
        setAuthToken(null);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, [syncAfterAuth]);

  const apiFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      let token = authToken;
      if (auth?.currentUser) {
        token = await auth.currentUser.getIdToken().catch(() => authToken);
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    [authToken]
  );

  const refreshUserFromServer = useCallback(async () => {
    if (!auth?.currentUser) return;
    const profile = await loadUserProfile(auth.currentUser.uid);
    if (profile && profile.status === 'active') {
      setCurrentUser(hydrateUser(profileToUser(profile)));
    }
  }, []);

  const login = async (username: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const profile = await signInWithFirebase(username, password);
      const user = hydrateUser(profileToUser(profile));
      const token = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
      setAuthToken(token);
      setCurrentUser(user);
      setPerspectiveState(null);
      setNeedsSetup(false);
      setPersistenceReady(true);
      setConfigError(null);
      storageService.addAuditLog(user, 'User Login', 'Auth', `${user.name} (${user.role}) signed in.`, 'info');
      syncAfterAuth(user);
      return { success: true };
    } catch (err) {
      return { success: false, error: formatFirebaseAuthError(err) };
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
      const profile = await bootstrapInitialSuperadmin(payload);
      const user = hydrateUser(profileToUser(profile));
      const token = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
      setAuthToken(token);
      setCurrentUser(user);
      setPerspectiveState(null);
      setNeedsSetup(false);
      setPersistenceReady(true);
      setConfigError(null);
      storageService.addAuditLog(
        user,
        'Initial Admin Setup',
        'Auth',
        `Created permanent Superadmin account "${user.username}" in Firebase.`,
        'info'
      );
      syncAfterAuth(user);
      return { success: true };
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      if (msg.toLowerCase().includes('already exists')) {
        setNeedsSetup(false);
      }
      return { success: false, error: msg };
    }
  };

  const logout = () => {
    if (currentUser) {
      storageService.addAuditLog(currentUser, 'User Logout', 'Auth', `${currentUser.name} signed out.`, 'info');
    }
    void signOutFromFirebase().catch(() => undefined);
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
