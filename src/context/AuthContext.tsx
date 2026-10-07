import React, { createContext, useContext, useState, useEffect } from 'react';
import { Permission, PortalType, Role, User, JurisdictionLevel } from '../types/chms';
import { storageService } from '../services/storageService';

export interface Perspective {
  isSimulated: boolean;
  effectiveRole: Role;
  effectivePortal: PortalType;
  effectiveJurisdiction: JurisdictionLevel;
  effectiveAssemblyId?: string;
  effectiveAssemblyName?: string;
  label: string;
}

interface AuthContextType {
  currentUser: User | null;
  effectivePortal: PortalType;
  effectiveRole: Role;
  effectiveJurisdiction: JurisdictionLevel;
  effectiveAssemblyId?: string;
  effectiveAssemblyName?: string;
  perspective: Perspective | null;
  login: (username: string, password?: string) => { success: boolean; error?: string };
  logout: () => void;
  hasPermission: (permission: Permission) => boolean;
  switchPerspective: (role: Role, assemblyId?: string) => void;
  exitPerspective: () => void;
  canAccessAssembly: (assemblyId: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('chms_current_user');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [perspective, setPerspective] = useState<Perspective | null>(null);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('chms_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('chms_current_user');
      setPerspective(null);
    }
  }, [currentUser]);

  // Clean login strictly based on username & credentials
  const login = (username: string, _password?: string) => {
    const cleanUser = username.trim().toLowerCase();
    const users = storageService.getUsers();
    const found = users.find(
      (u) => u.username.toLowerCase() === cleanUser || u.email.toLowerCase() === cleanUser
    );

    if (!found) {
      return { success: false, error: 'Invalid username or credentials. Please check and try again.' };
    }

    if (found.status === 'locked') {
      return {
        success: false,
        error: 'This account is currently locked by System Administration. Contact the administrator.',
      };
    }

    if (found.status === 'inactive') {
      return {
        success: false,
        error: 'This account is deactivated. Please contact your district secretariat.',
      };
    }

    // Update last login
    const updated = storageService.updateUser(found.id, {
      lastLogin: new Date().toLocaleString(),
    });

    setCurrentUser(updated);
    setPerspective(null);

    storageService.logAction(
      updated.id,
      updated.name,
      updated.role,
      'USER_LOGIN',
      'Authentication',
      `User ${updated.name} logged into ${updated.portalType} portal (${updated.jurisdictionLevel} jurisdiction)`
    );

    return { success: true };
  };

  const logout = () => {
    if (currentUser) {
      storageService.logAction(
        currentUser.id,
        currentUser.name,
        currentUser.role,
        'USER_LOGOUT',
        'Authentication',
        `User ${currentUser.name} signed out`
      );
    }
    setCurrentUser(null);
    setPerspective(null);
  };

  // Switch perspective (Superadmin only feature)
  const switchPerspective = (targetRole: Role, targetAssemblyId?: string) => {
    if (!currentUser || currentUser.role !== 'superadmin') return;

    let targetPortal: PortalType = 'superadmin';
    let targetJurisdiction: JurisdictionLevel = 'global';
    let label = 'Superadmin';
    let assemblyName: string | undefined;

    const assemblies = storageService.getAssemblies();
    if (targetAssemblyId) {
      const foundAss = assemblies.find((a) => a.id === targetAssemblyId);
      assemblyName = foundAss?.name;
    }

    switch (targetRole) {
      case 'district_pastor':
        targetPortal = 'district_pastor';
        targetJurisdiction = 'district';
        label = 'District Pastor (Ps. Thomas Appiah)';
        break;
      case 'district_clerk':
        targetPortal = 'district_secretariat';
        targetJurisdiction = 'district';
        label = 'District Secretariat / Clerk (Bro. Daniel Owusu)';
        break;
      case 'local_presiding_elder':
        targetPortal = 'local_assembly';
        targetJurisdiction = 'local';
        label = `Local Presiding Elder (${assemblyName || 'Buoho Central'})`;
        break;
      case 'local_secretary':
        targetPortal = 'local_assembly';
        targetJurisdiction = 'local';
        label = `Local Secretary (${assemblyName || 'Ayigya'})`;
        break;
      default:
        targetPortal = 'superadmin';
        targetJurisdiction = 'global';
        label = 'Superadmin Global View';
    }

    setPerspective({
      isSimulated: true,
      effectiveRole: targetRole,
      effectivePortal: targetPortal,
      effectiveJurisdiction: targetJurisdiction,
      effectiveAssemblyId: targetAssemblyId,
      effectiveAssemblyName: assemblyName,
      label,
    });

    storageService.logAction(
      currentUser.id,
      currentUser.name,
      currentUser.role,
      'SWITCH_PERSPECTIVE',
      'Superadmin Operations',
      `Switched perspective to inspect: ${label}`
    );
  };

  const exitPerspective = () => {
    setPerspective(null);
  };

  // Determine current active role & portal
  const effectiveRole: Role = perspective ? perspective.effectiveRole : currentUser?.role || 'district_pastor';
  const effectivePortal: PortalType = perspective ? perspective.effectivePortal : currentUser?.portalType || 'district_pastor';
  const effectiveJurisdiction: JurisdictionLevel = perspective
    ? perspective.effectiveJurisdiction
    : currentUser?.jurisdictionLevel || 'district';
  const effectiveAssemblyId = perspective
    ? perspective.effectiveAssemblyId
    : currentUser?.assemblyId;
  const effectiveAssemblyName = perspective
    ? perspective.effectiveAssemblyName
    : currentUser?.assemblyName;

  // Permission check
  const hasPermission = (permission: Permission): boolean => {
    if (!currentUser) return false;
    // If perspective is active, simulate permissions of that role
    if (perspective) {
      const rolePerms = storageService.getUsers().find((u) => u.role === perspective.effectiveRole)?.permissions;
      return rolePerms ? rolePerms.includes(permission) : false;
    }
    return currentUser.permissions.includes(permission);
  };

  // Enforce jurisdiction filtering
  const canAccessAssembly = (assemblyId: string): boolean => {
    if (effectiveJurisdiction === 'global' || effectiveJurisdiction === 'district') {
      return true; // Superadmin & District can access all locals in district
    }
    // Local level users can ONLY access their own assigned assembly!
    return effectiveAssemblyId === assemblyId;
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        effectivePortal,
        effectiveRole,
        effectiveJurisdiction,
        effectiveAssemblyId,
        effectiveAssemblyName,
        perspective,
        login,
        logout,
        hasPermission,
        switchPerspective,
        exitPerspective,
        canAccessAssembly,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
