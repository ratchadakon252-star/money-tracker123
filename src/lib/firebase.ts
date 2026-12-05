import { initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAuth, type Auth } from 'firebase/auth';
import {
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
  type FirestoreSettings,
} from 'firebase/firestore';

const env = import.meta.env;

interface AppletConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

// AI Studio writes firebase-applet-config.json when it links a Firebase project.
// glob() returns nothing when the file is missing, so the build never breaks.
const applet = Object.values(
  import.meta.glob<AppletConfig>('../../firebase-applet-config.json', { eager: true, import: 'default' }),
)[0];

const pick = (fromFile: string | undefined, fromEnv: unknown) =>
  (typeof fromEnv === 'string' && fromEnv.trim()) || fromFile || undefined;

const config = {
  apiKey: pick(applet?.apiKey, env.VITE_FIREBASE_API_KEY),
  authDomain: pick(applet?.authDomain, env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: pick(applet?.projectId, env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: pick(applet?.storageBucket, env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: pick(applet?.messagingSenderId, env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: pick(applet?.appId, env.VITE_FIREBASE_APP_ID),
};

// AI Studio projects use a named database, not "(default)".
const databaseId = pick(applet?.firestoreDatabaseId, env.VITE_FIREBASE_DATABASE_ID);

/** False until Firebase is linked. The app shows a setup page instead of crashing. */
export const firebaseReady = Boolean(config.apiKey && config.projectId && config.appId);

/** AI advice is on by default. Set VITE_AI_MODEL=off to hide the button. */
const rawModel = (typeof env.VITE_AI_MODEL === 'string' ? env.VITE_AI_MODEL : '').trim();
export const aiModel = rawModel.toLowerCase() === 'off' ? '' : rawModel || 'gemini-3.8-flash';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (firebaseReady) {
  app = initializeApp(config);

  const siteKey = env.VITE_APPCHECK_SITE_KEY as string | undefined;
  if (siteKey) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }

  auth = getAuth(app);
  auth.languageCode = 'th';

  const open = (settings: FirestoreSettings) =>
    databaseId && databaseId !== '(default)'
      ? initializeFirestore(app!, settings, databaseId)
      : initializeFirestore(app!, settings);

  // Offline cache shared by all open tabs. Some browsers (private mode, some iframes)
  // refuse IndexedDB; then we keep working from memory instead of failing to start.
  try {
    db = open({ localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch {
    db = open({ localCache: memoryLocalCache() });
  }
}

export function firebaseApp(): FirebaseApp {
  if (!app) throw new Error('Firebase is not configured');
  return app;
}

export function firebaseAuth(): Auth {
  if (!auth) throw new Error('Firebase is not configured');
  return auth;
}

export function firestore(): Firestore {
  if (!db) throw new Error('Firebase is not configured');
  return db;
}
