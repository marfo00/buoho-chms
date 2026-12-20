import { deleteApp, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, firebaseConfig, isFirebaseConfigured } from '../lib/firebase';
import { ROLE_TO_PORTAL } from '../lib/permissions';
import { JurisdictionLevel, Permission, PortalType, Role, User } from '../types/chms';
import { COLLECTIONS, stripUndefined } from './firestoreService';

const ROLE_TO_LEVEL: Record<Role, JurisdictionLevel> = {
  superadmin: 'global',
  district_pastor: 'district',
  district_clerk: 'district',
  local_presiding_elder: 'local',
  local_secretary: 'local',
};

export const AUTH_EMAIL_DOMAIN = 'users.buoho-chms.local';

/**
 * Deterministic mapping between username and Firebase Auth email identity.
 * Avoids exposing a public Firestore users listing for username lookup.
 */
export function resolveAuthEmail(usernameOrEmail: string): string {
  const cleaned = usernameOrEmail.trim().toLowerCase();
  if (cleaned.includes('@')) return cleaned;
  return `${cleaned}@${AUTH_EMAIL_DOMAIN}`;
}

export function normalizeUsername(input: string): string {
  const raw = input.trim().toLowerCase();
  if (raw.includes('@')) {
    return raw.split('@')[0].replace(/[^a-z0-9._-]/g, '');
  }
  return raw;
}

export interface FirestoreUserProfile {
  uid: string;
  username: string;
  name: string;
  email: string;
  authEmail?: string;
  phone: string;
  role: Role;
  portalType: PortalType;
  jurisdictionLevel: JurisdictionLevel;
  districtId: string;
  districtName: string;
  assemblyId?: string;
  assemblyName?: string;
  status: 'active' | 'locked' | 'inactive';
  linkedOfficerId?: string;
  extraPermissions?: Permission[];
  lastLogin: string;
  createdAt: string;
  updatedAt: string;
}

export function profileToUser(p: FirestoreUserProfile): Omit<User, 'permissions'> & { extraPermissions?: Permission[] } {
  return {
    id: p.uid,
    username: p.username,
    name: p.name,
    email: p.email || '',
    phone: p.phone || '',
    role: p.role,
    portalType: p.portalType || ROLE_TO_PORTAL[p.role],
    jurisdictionLevel: p.jurisdictionLevel || ROLE_TO_LEVEL[p.role],
    districtId: p.districtId || 'dist-buoho',
    districtName: p.districtName || 'Buoho District',
    assemblyId: p.assemblyId,
    assemblyName: p.assemblyName,
    status: p.status,
    lastLogin: p.lastLogin || 'Never',
    createdAt: p.createdAt || new Date().toISOString(),
    linkedOfficerId: p.linkedOfficerId,
    extraPermissions: p.extraPermissions || [],
  };
}

export function formatFirebaseAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid username or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this username or email already exists.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 8 characters long.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password).';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Firebase Authentication.';
  }
  if (raw.toLowerCase().includes('permission-denied')) {
    return 'Access denied by Firestore security rules. Contact your Superadmin.';
  }
  return raw || 'Authentication failed.';
}

export async function checkBootstrapInitialized(): Promise<{
  ready: boolean;
  initialized: boolean;
  error?: string;
}> {
  if (!isFirebaseConfigured() || !db) {
    return {
      ready: false,
      initialized: true,
      error: 'Firebase configuration is missing. Configure VITE_FIREBASE_* environment variables.',
    };
  }
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.SYSTEM, 'bootstrap'));
    return { ready: true, initialized: snap.exists() && snap.data()?.initialized === true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ready: false,
      initialized: true,
      error: msg,
    };
  }
}

export async function loadUserProfile(uid: string): Promise<FirestoreUserProfile | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, COLLECTIONS.USERS, uid));
  if (!snap.exists()) return null;
  return snap.data() as FirestoreUserProfile;
}

export async function signInWithFirebase(usernameOrEmail: string, password: string): Promise<FirestoreUserProfile> {
  if (!auth || !db) {
    throw new Error('Firebase Authentication is not configured.');
  }
  await setPersistence(auth, browserLocalPersistence);
  const authEmail = resolveAuthEmail(usernameOrEmail);
  const cred = await signInWithEmailAndPassword(auth, authEmail, password);
  const profile = await loadUserProfile(cred.user.uid);
  if (!profile) {
    await signOut(auth);
    throw new Error('Account profile not found in Firestore. Contact your system administrator.');
  }
  if (profile.status !== 'active') {
    await signOut(auth);
    throw new Error(`Account is ${profile.status}. Contact your system administrator.`);
  }
  const now = new Date().toISOString();
  await updateDoc(doc(db, COLLECTIONS.USERS, cred.user.uid), {
    lastLogin: now,
    updatedAt: now,
  }).catch(() => undefined);
  return { ...profile, lastLogin: now, updatedAt: now };
}

export async function bootstrapInitialSuperadmin(payload: {
  username: string;
  name: string;
  email?: string;
  phone?: string;
  password: string;
}): Promise<FirestoreUserProfile> {
  if (!auth || !db) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const username = normalizeUsername(payload.username);
  if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
    throw new Error('Username must be at least 3 characters (letters, numbers, dot, underscore, hyphen).');
  }
  if (payload.name.trim().length < 2) {
    throw new Error('Full name is required.');
  }
  if (payload.password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }

  // Re-check permanent bootstrap sentinel before creating Auth user
  const status = await checkBootstrapInitialized();
  if (!status.ready) {
    throw new Error(status.error || 'Firestore is unavailable.');
  }
  if (status.initialized) {
    throw new Error('Initial Superadmin account already exists. Please sign in with your existing credentials.');
  }

  await setPersistence(auth, browserLocalPersistence);
  const authEmail = resolveAuthEmail(username);
  const cred = await createUserWithEmailAndPassword(auth, authEmail, payload.password);
  const now = new Date().toISOString();

  const profile: FirestoreUserProfile = {
    uid: cred.user.uid,
    username,
    name: payload.name.trim(),
    email: payload.email?.trim() || '',
    authEmail,
    phone: payload.phone?.trim() || '',
    role: 'superadmin',
    portalType: 'superadmin',
    jurisdictionLevel: 'global',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    status: 'active',
    extraPermissions: [],
    lastLogin: now,
    createdAt: now,
    updatedAt: now,
  };

  // Atomic batch write: BOTH /system/bootstrap AND /users/{uid} must succeed together.
  // Security rules reject both if /system/bootstrap already exists.
  const batch = writeBatch(db);
  batch.set(doc(db, COLLECTIONS.SYSTEM, 'bootstrap'), {
    initialized: true,
    superadminUid: cred.user.uid,
    initializedAt: now,
  });
  batch.set(doc(db, COLLECTIONS.USERS, cred.user.uid), stripUndefined({ ...profile }) as Record<string, unknown>);
  try {
    await batch.commit();
  } catch (err) {
    await signOut(auth).catch(() => undefined);
    throw err;
  }

  return profile;
}

export async function signOutFromFirebase(): Promise<void> {
  if (!auth) return;
  // Sign out clears ONLY the local auth session — NEVER deletes Firestore user profiles or bootstrap locks.
  await signOut(auth);
}

export async function changeCurrentUserPassword(newPassword: string): Promise<void> {
  if (!auth?.currentUser) throw new Error('No active session.');
  if (newPassword.length < 8) throw new Error('Password must be at least 8 characters long.');
  await updatePassword(auth.currentUser, newPassword);
}

export async function sendResetEmailForAccount(emailOrUsername: string): Promise<void> {
  if (!auth) throw new Error('Firebase Authentication is not configured.');
  const trimmed = emailOrUsername.trim().toLowerCase();
  if (!trimmed.includes('@')) {
    throw new Error('Password reset email requires a valid email address.');
  }
  await sendPasswordResetEmail(auth, trimmed);
}

export async function listAllUsers(): Promise<FirestoreUserProfile[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, COLLECTIONS.USERS));
  return snap.docs
    .map((d) => d.data() as FirestoreUserProfile)
    .sort((a, b) => a.username.localeCompare(b.username));
}

/**
 * Creates a new Firebase Auth account using an isolated secondary Firebase app
 * so the active Superadmin stays signed in, then stores the profile in Firestore.
 * Note: For user-owned backends with Firebase Admin SDK, this can be moved server-side.
 */
export async function createManagedUser(payload: {
  name: string;
  username: string;
  email?: string;
  phone?: string;
  role: Role;
  password: string;
  districtId?: string;
  districtName?: string;
  assemblyId?: string;
  assemblyName?: string;
  linkedOfficerId?: string;
}): Promise<FirestoreUserProfile> {
  if (!db || !isFirebaseConfigured()) {
    throw new Error('Firebase is not configured.');
  }
  const username = normalizeUsername(payload.username);
  if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
    throw new Error('Username must be at least 3 characters (letters, numbers, dot, underscore, hyphen).');
  }
  if (payload.password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }

  const authEmail = resolveAuthEmail(username);
  const secondaryName = `chms-provisioner-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);
  let newUid = '';

  try {
    await setPersistence(secondaryAuth, inMemoryPersistence);
    const cred = await createUserWithEmailAndPassword(secondaryAuth, authEmail, payload.password);
    newUid = cred.user.uid;
    await signOut(secondaryAuth);
  } finally {
    await deleteApp(secondaryApp).catch(() => undefined);
  }

  const now = new Date().toISOString();
  const profile: FirestoreUserProfile = {
    uid: newUid,
    username,
    name: payload.name.trim(),
    email: payload.email?.trim() || '',
    authEmail,
    phone: payload.phone?.trim() || '',
    role: payload.role,
    portalType: ROLE_TO_PORTAL[payload.role],
    jurisdictionLevel: ROLE_TO_LEVEL[payload.role],
    districtId: payload.districtId || 'dist-buoho',
    districtName: payload.districtName || 'Buoho District',
    assemblyId: payload.assemblyId,
    assemblyName: payload.assemblyName,
    status: 'active',
    linkedOfficerId: payload.linkedOfficerId,
    extraPermissions: [],
    lastLogin: 'Never',
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, COLLECTIONS.USERS, newUid), stripUndefined({ ...profile }) as Record<string, unknown>);
  await batch.commit();
  return profile;
}

export async function updateManagedUser(
  uid: string,
  patch: Partial<Pick<FirestoreUserProfile, 'status' | 'role' | 'portalType' | 'jurisdictionLevel' | 'assemblyId' | 'assemblyName' | 'extraPermissions' | 'name' | 'phone' | 'email'>>
): Promise<void> {
  if (!db) throw new Error('Firestore is not configured.');
  const updates: Record<string, unknown> = {
    ...stripUndefined(patch),
    updatedAt: new Date().toISOString(),
  };
  if (patch.role) {
    updates.portalType = ROLE_TO_PORTAL[patch.role];
    updates.jurisdictionLevel = ROLE_TO_LEVEL[patch.role];
  }
  await updateDoc(doc(db, COLLECTIONS.USERS, uid), updates);
}
