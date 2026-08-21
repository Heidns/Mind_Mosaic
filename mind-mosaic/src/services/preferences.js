import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, preferencesPath } from './firebase';

/**
 * User preferences (Pomodoro durations, alarm choice, theme).
 *
 * These previously lived in React state only, so every reload reset them to 25/5/15 and the Slate
 * theme despite a per-user database being available.
 *
 * Signed-in users get cloud sync; guests fall back to localStorage. Reads and writes are best
 * effort — a preference failing to save should never block the timer.
 */

const LOCAL_KEY = 'mindmosaic.preferences.v1';
const PREFS_DOC = 'preferences';

export const DEFAULT_PREFERENCES = {
  work: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakInterval: 4,
  alarmId: 'chime',
  volume: 0.7,
  themeId: 'theme-slate',
  notificationsEnabled: false,
};

function readLocal() {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    return raw ? { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) } : { ...DEFAULT_PREFERENCES };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

function writeLocal(prefs) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(prefs));
  } catch {
    /* storage blocked — in-memory state still applies for this session */
  }
}

export async function loadPreferences(user) {
  const local = readLocal();
  if (!user || user.isAnonymous) return local;

  try {
    const snap = await getDoc(doc(db, preferencesPath(user.uid), PREFS_DOC));
    if (snap.exists()) {
      const merged = { ...DEFAULT_PREFERENCES, ...snap.data() };
      writeLocal(merged); // keep the local copy warm for the next cold start
      return merged;
    }
  } catch (err) {
    console.warn('[Mind Mosaic] Could not load preferences, using local copy.', err);
  }
  return local;
}

export async function savePreferences(user, prefs) {
  writeLocal(prefs);
  if (!user || user.isAnonymous) return;

  try {
    await setDoc(doc(db, preferencesPath(user.uid), PREFS_DOC), prefs, { merge: true });
  } catch (err) {
    console.warn('[Mind Mosaic] Could not sync preferences to the cloud.', err);
  }
}
