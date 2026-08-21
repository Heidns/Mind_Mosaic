import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

/**
 * Firebase singletons.
 *
 * This module runs exactly once, at import time. The previous implementation called
 * `initializeApp` / `getFirestore` / `getAuth` inside the App component body, so every render
 * produced fresh object identities — and because those objects were listed as `useEffect`
 * dependencies, every render re-ran the effects and opened new Firestore/Auth listeners that were
 * never torn down. Initializing at module scope makes the references stable for the process
 * lifetime, which is half the fix; the other half is returning the unsubscribe callback from the
 * effects (see hooks/useAuth.js and hooks/useSessions.js).
 */

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const missing = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missing.length > 0) {
  // Fail loudly and early rather than surfacing as a cryptic auth error later.
  console.error(
    `[Mind Mosaic] Missing Firebase configuration: ${missing.join(', ')}.\n` +
      'Copy .env.example to .env.local and fill in your Firebase project values.'
  );
}

export const APP_ID = import.meta.env.VITE_APP_ID || 'mindmosaic-dv';

export const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

/**
 * Firestore with offline persistence enabled.
 *
 * `persistentLocalCache` serves reads from IndexedDB when the network is unavailable and queues
 * writes until it returns. `persistentMultipleTabManager` keeps that cache coherent across tabs
 * instead of throwing when a second tab opens.
 */
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});

/** Firestore path for a user's session collection. */
export function sessionsPath(uid) {
  return `artifacts/${APP_ID}/users/${uid}/sessions`;
}

/** Firestore path for a user's preferences document. */
export function preferencesPath(uid) {
  return `artifacts/${APP_ID}/users/${uid}/meta`;
}
