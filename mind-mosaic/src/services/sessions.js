import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db, sessionsPath } from './firebase';

export const PAGE_SIZE = 50;

/**
 * Map a Firestore document to the shape the UI uses.
 *
 * `docId` is tracked separately from `id` because document IDs are now auto-generated. Sessions
 * written by earlier versions used a client `Date.now()` value as the document ID, so those two
 * values coincide for old records and diverge for new ones — reads must not assume they match.
 */
function toSession(snapshot) {
  const data = snapshot.data();
  return {
    ...data,
    docId: snapshot.id,
    // Old records may predate the `id` field being reliable; fall back to the document ID.
    id: data.id ?? Number(snapshot.id) ?? 0,
  };
}

/**
 * Subscribe to a user's session history.
 *
 * Returns the unsubscribe function DIRECTLY (this function is deliberately not `async`) so callers
 * can return it straight from a `useEffect`. The previous implementation was `async`, which meant
 * its `return () => unsubscribe()` resolved a Promise rather than handing back a callable — the
 * listener could never be torn down.
 *
 * Ordering uses `id` rather than the `createdAt` server timestamp because every historical record
 * has an `id`, whereas `createdAt` only exists on records written by this version. Ordering by
 * `createdAt` would silently hide a user's older sessions. `createdAt` is still written and is the
 * authoritative timestamp; `id` is the compatibility ordering key.
 */
export function subscribeToSessions(uid, { onData, onError, pageSize = PAGE_SIZE }) {
  const q = query(collection(db, sessionsPath(uid)), orderBy('id', 'desc'), limit(pageSize));

  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map(toSession)),
    (err) => onError?.(err)
  );
}

/** Fetch the page of sessions after `lastSession`, for infinite scroll. */
export async function fetchMoreSessions(uid, lastSession, pageSize = PAGE_SIZE) {
  if (!lastSession) return [];
  const q = query(
    collection(db, sessionsPath(uid)),
    orderBy('id', 'desc'),
    startAfter(lastSession.id),
    limit(pageSize)
  );
  const snap = await getDocs(q);
  return snap.docs.map(toSession);
}

/**
 * Create a session.
 *
 * Uses `addDoc` so Firestore generates the document ID. The previous implementation used the
 * client's millisecond timestamp as the document ID, so two sessions saved in the same millisecond
 * would overwrite one another.
 */
export async function createSession(uid, session) {
  const ref = await addDoc(collection(db, sessionsPath(uid)), {
    ...session,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateSession(uid, docId, fields) {
  await updateDoc(doc(db, sessionsPath(uid), docId), fields);
}

export async function deleteSession(uid, docId) {
  await deleteDoc(doc(db, sessionsPath(uid), docId));
}

/**
 * Write many sessions at once — used when migrating a guest's locally-stored sessions into
 * Firestore after they upgrade to a real account.
 *
 * Firestore caps a batch at 500 operations, so this chunks.
 */
export async function importSessions(uid, sessions) {
  const CHUNK = 400;
  const col = collection(db, sessionsPath(uid));

  for (let i = 0; i < sessions.length; i += CHUNK) {
    const batch = writeBatch(db);
    for (const session of sessions.slice(i, i + CHUNK)) {
      // Strip local-only bookkeeping fields before they reach Firestore.
      const { docId: _docId, isLocal: _isLocal, ...rest } = session;
      batch.set(doc(col), { ...rest, createdAt: serverTimestamp() });
    }
    await batch.commit();
  }

  return sessions.length;
}
