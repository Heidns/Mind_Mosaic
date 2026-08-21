/**
 * Local persistence for guest (anonymous) sessions.
 *
 * Previously, guest sessions were pushed into React state and never written anywhere. They appeared
 * in Session History looking exactly like saved records, then vanished on refresh with no warning.
 * This module gives them a real home in localStorage, and `useAuth.upgradeAccount` migrates them
 * into Firestore when the guest creates an account.
 *
 * Every access is wrapped: localStorage throws in private-browsing modes and when a browser is
 * configured to block site data, and a focus timer should not white-screen because of it.
 */

const STORAGE_KEY = 'mindmosaic.guest.sessions.v1';

function read() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(sessions) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    return true;
  } catch {
    // Quota exceeded or storage blocked. The caller keeps its in-memory copy either way.
    return false;
  }
}

/** All guest sessions, newest first. */
export function loadGuestSessions() {
  return read().sort((a, b) => b.id - a.id);
}

export function addGuestSession(session) {
  const stored = { ...session, docId: `local-${session.id}`, isLocal: true };
  write([stored, ...read()]);
  return stored;
}

export function updateGuestSession(docId, fields) {
  write(read().map((s) => (s.docId === docId ? { ...s, ...fields } : s)));
}

export function deleteGuestSession(docId) {
  write(read().filter((s) => s.docId !== docId));
}

export function clearGuestSessions() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing useful to do */
  }
}

/** True when there is guest data worth migrating on sign-up. */
export function hasGuestSessions() {
  return read().length > 0;
}
