import {getApps, initializeApp, type FirebaseApp} from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  indexedDBLocalPersistence,
  sendEmailVerification,
  setPersistence,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  persistentSingleTabManager,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'rehaaanwj66@gmail.com';

const app: FirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);

// Keep users signed in across app restarts/reopens (Android WebView + Desktop/Mobile browsers)
void setPersistence(auth, indexedDBLocalPersistence).catch(() =>
  setPersistence(auth, browserLocalPersistence).catch(() => {}),
);

function isSingleTabWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android.*wv|; wv\)|Capacitor|WebView/i.test(ua);
}

function initDb(): Firestore {
  try {
    const tabManager = isSingleTabWebView()
      ? persistentSingleTabManager({forceOwnership: true})
      : persistentMultipleTabManager();
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({tabManager}),
        experimentalForceLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId,
    );
  } catch (persistErr) {
    console.warn('Firestore persistent cache unavailable, falling back to memory cache:', persistErr);
    try {
      return initializeFirestore(
        app,
        {
          localCache: memoryLocalCache(),
          experimentalForceLongPolling: true,
        },
        firebaseConfig.firestoreDatabaseId,
      );
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
}

export const db: Firestore = initDb();
export {app, firebaseConfig};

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<{online: boolean; message?: string}> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {online: true};
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (/resource-exhausted|quota/i.test(msg)) {
      console.error('Firestore daily quota exceeded during connection check:', msg);
      return {online: false, message: mapFriendlyErrorMessage(error)};
    }
    if (msg.includes('the client is offline')) {
      console.error('Please check your Firebase configuration or internet connection.');
      return {online: false, message: 'Offline mode active — cached Firestore records remain safe.'};
    }
    if (/permission/i.test(msg)) {
      // Expected if test/connection is not publicly readable
      return {online: true};
    }
    console.warn('Firestore connection check warning:', msg);
    return {online: true};
  }
}

void testConnection();

export function isQuotaExceededError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err || '');
  return /resource-exhausted|quota exceeded|free daily .* units/i.test(raw);
}

const FIRESTORE_QUOTA_UPGRADE_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

export function mapFriendlyErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Unexpected error');

  if (isQuotaExceededError(raw)) {
    return `Cloud Firestore daily free-tier quota exceeded (resets daily at midnight Pacific). Upgrade or check usage here: ${FIRESTORE_QUOTA_UPGRADE_URL}`;
  }

  // Unwrap structured FirestoreErrorInfo JSON when present
  if (raw.startsWith('{') && raw.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(raw) as FirestoreErrorInfo;
      const inner = parsed.error || raw;
      if (isQuotaExceededError(inner)) {
        return `Cloud Firestore daily free-tier quota exceeded (resets daily at midnight Pacific). Upgrade or check usage here: ${FIRESTORE_QUOTA_UPGRADE_URL}`;
      }
      if (/permission|insufficient/i.test(inner)) {
        if (parsed.authInfo?.emailVerified === false) {
          return 'Please verify your email address first before saving changes to Cloud Firestore.';
        }
        return 'Access restricted for this action. Only authorized verified school staff or Admin can perform it.';
      }
      if (/offline|unavailable|network/i.test(inner)) {
        return 'You appear to be offline. Cached school records remain safe and pending writes will sync automatically.';
      }
      return inner;
    } catch {
      // fall through
    }
  }

  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many login attempts. Please wait a minute and try again.';
  }
  if (raw.includes('auth/network-request-failed') || raw.includes('the client is offline') || raw.includes('unavailable')) {
    return 'Network unavailable right now. Your Cloud Firestore data is safe and cached locally.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before finishing.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method).';
  }
  return raw;
}

export async function resetLocalFirestoreAndAppCaches(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
  } catch {
    // ignore
  }
  try {
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
    }
  } catch {
    // ignore
  }
  try {
    // Clear only offline bootstrap & portal fingerprint caches (keep school logo & auth preferences)
    window.localStorage.removeItem('pakflag_parent_portal_sync_fp_v1');
  } catch {
    // ignore
  }
  try {
    const deleteIdb = (name: string) =>
      new Promise<void>((resolve) => {
        try {
          const req = indexedDB.deleteDatabase(name);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
          req.onblocked = () => resolve();
          setTimeout(resolve, 1500);
        } catch {
          resolve();
        }
      });

    await deleteIdb('pakflag_erp_offline');
    if (typeof indexedDB.databases === 'function') {
      const dbs = await indexedDB.databases();
      const fsDbs = dbs
        .map((d) => d.name || '')
        .filter((name) => name.includes('firestore') || name.includes('pakflag'));
      await Promise.all(fsDbs.map((name) => deleteIdb(name)));
    }
  } catch {
    // ignore
  }
  window.location.reload();
}

export async function createSecondaryAuthAccount(
  email: string,
  password: string,
): Promise<{uid: string; email: string}> {
  const secondaryName = 'pakflag-user-provisioner';
  const existingApp = getApps().find((a) => a.name === secondaryName);
  const secondaryApp = existingApp || initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Non-fatal if verification email rate-limited
    }
    const uid = cred.user.uid;
    const cleanEmail = cred.user.email || email;
    await signOut(secondaryAuth);
    return {uid, email: cleanEmail};
  } catch (err) {
    try {
      await signOut(secondaryAuth);
    } catch {
      // ignore
    }
    throw new Error(mapFriendlyErrorMessage(err));
  }
}
