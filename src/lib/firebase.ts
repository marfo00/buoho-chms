import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  browserLocalPersistence,
  setPersistence,
} from 'firebase/auth';
import {
  getFirestore,
  Firestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import appletConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface PublicFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

const hasMetaEnv = typeof import.meta !== 'undefined' && Boolean((import.meta as { env?: unknown }).env);

const envConfig: Partial<PublicFirebaseConfig> = {
  apiKey: hasMetaEnv ? import.meta.env.VITE_FIREBASE_API_KEY : undefined,
  authDomain: hasMetaEnv ? import.meta.env.VITE_FIREBASE_AUTH_DOMAIN : undefined,
  projectId: hasMetaEnv ? import.meta.env.VITE_FIREBASE_PROJECT_ID : undefined,
  storageBucket: hasMetaEnv ? import.meta.env.VITE_FIREBASE_STORAGE_BUCKET : undefined,
  messagingSenderId: hasMetaEnv ? import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID : undefined,
  appId: hasMetaEnv ? import.meta.env.VITE_FIREBASE_APP_ID : undefined,
  firestoreDatabaseId: hasMetaEnv ? import.meta.env.VITE_FIREBASE_DATABASE_ID : undefined,
};

function resolveFirebaseConfig(): PublicFirebaseConfig {
  const projectId = (envConfig.projectId || appletConfig.projectId || '').trim();
  const apiKey = (envConfig.apiKey || appletConfig.apiKey || '').trim();
  const authDomain = (envConfig.authDomain || appletConfig.authDomain || '').trim();
  const storageBucket = (envConfig.storageBucket || appletConfig.storageBucket || '').trim();
  const messagingSenderId = (envConfig.messagingSenderId || appletConfig.messagingSenderId || '').trim();
  const appId = (envConfig.appId || appletConfig.appId || '').trim();
  const firestoreDatabaseId = (
    envConfig.firestoreDatabaseId ||
    (appletConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
    ''
  ).trim();

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    firestoreDatabaseId: firestoreDatabaseId || undefined,
  };
}

export const firebaseConfig = resolveFirebaseConfig();

export const isFirebaseConfigured = (): boolean => {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.appId &&
      firebaseConfig.projectId !== 'remixed-project-id' &&
      !firebaseConfig.projectId.includes('placeholder')
  );
};

let _app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;
let _storage: FirebaseStorage | null = null;

if (isFirebaseConfigured()) {
  _app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  _auth = getAuth(_app);
  // Persist sessions securely across refreshes & browser restarts
  void setPersistence(_auth, browserLocalPersistence).catch(() => undefined);
  // Pass firestoreDatabaseId explicitly when present (never silently rely on default)
  _db =
    firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
      ? getFirestore(_app, firebaseConfig.firestoreDatabaseId)
      : getFirestore(_app);
  _storage = getStorage(_app);
}

export const firebaseApp = _app;
export const auth = _auth;
export const db = _db;
export const storage = _storage;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<{ ok: boolean; message: string }> {
  if (!isFirebaseConfigured() || !db) {
    return {
      ok: false,
      message: 'Firebase is not configured. Check VITE_FIREBASE_* variables or firebase-applet-config.json.',
    };
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true, message: `Connected to Firebase Firestore (${firebaseConfig.projectId}).` };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('offline')) {
      return {
        ok: false,
        message: 'Firebase client is offline or misconfigured. Check network connectivity and project settings.',
      };
    }
    // A permission-denied response still proves Firestore is reachable and rules are actively enforcing access
    if (msg.toLowerCase().includes('permission')) {
      return { ok: true, message: `Connected to Firebase Firestore (${firebaseConfig.projectId}). Security rules active.` };
    }
    return { ok: false, message: msg };
  }
}

if (typeof window !== 'undefined' && isFirebaseConfigured() && db) {
  void testConnection();
}
