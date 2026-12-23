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
  writeBatch,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import { db, APP_ID } from './firebase';

export const TASK_PAGE_SIZE = 200;

export const TAGS = ['none', 'work', 'personal', 'urgent'];
export const PRIORITIES = ['low', 'medium', 'high'];

export function tasksPath(uid) {
  return `artifacts/${APP_ID}/users/${uid}/tasks`;
}

function toTask(snapshot) {
  const data = snapshot.data();
  return {
    ...data,
    docId: snapshot.id,
    id: data.id ?? Number(snapshot.id) ?? 0,
    focusSeconds: data.focusSeconds || 0,
  };
}

/** Shape a new task. Kept separate so guest and cloud paths cannot drift. */
export function makeTask({ text, tag = 'none', priority = 'medium' }) {
  return {
    id: Date.now(),
    text: text.trim(),
    tag: TAGS.includes(tag) ? tag : 'none',
    priority: PRIORITIES.includes(priority) ? priority : 'medium',
    done: false,
    focusSeconds: 0,
    date: new Date().toISOString(),
    completedAt: null,
  };
}

/**
 * Subscribe to a user's tasks.
 *
 * Synchronous by design — it returns the unsubscribe callback directly so callers can return it
 * straight from a `useEffect`, the same contract as `subscribeToSessions`.
 */
export function subscribeToTasks(uid, { onData, onError, pageSize = TASK_PAGE_SIZE }) {
  const q = query(collection(db, tasksPath(uid)), orderBy('id', 'desc'), limit(pageSize));

  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map(toTask)),
    (err) => onError?.(err)
  );
}

export async function createTask(uid, task) {
  const ref = await addDoc(collection(db, tasksPath(uid)), {
    ...task,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateTask(uid, docId, fields) {
  await updateDoc(doc(db, tasksPath(uid), docId), fields);
}

export async function deleteTask(uid, docId) {
  await deleteDoc(doc(db, tasksPath(uid), docId));
}

/**
 * Add focus time to a task.
 *
 * Uses Firestore's atomic `increment` rather than read-modify-write, so two tabs finishing sessions
 * at the same moment cannot clobber each other's totals — and it needs no server-side compute,
 * which keeps the whole feature on the free Spark plan.
 */
export async function addFocusTime(uid, docId, seconds) {
  if (!docId || !seconds) return;
  await updateDoc(doc(db, tasksPath(uid), docId), {
    focusSeconds: increment(Math.max(0, Math.round(seconds))),
  });
}

/** Delete many tasks at once — used by "Clear completed". */
export async function deleteTasks(uid, docIds) {
  const CHUNK = 400; // Firestore caps a batch at 500 operations.
  for (let i = 0; i < docIds.length; i += CHUNK) {
    const batch = writeBatch(db);
    for (const docId of docIds.slice(i, i + CHUNK)) {
      batch.delete(doc(db, tasksPath(uid), docId));
    }
    await batch.commit();
  }
}

/**
 * Put deleted tasks back.
 *
 * Written under their original ids, so undoing twice, or undoing a delete that never reached the
 * server, cannot create duplicates.
 */
export async function restoreTasks(uid, tasks) {
  const CHUNK = 400;
  for (let i = 0; i < tasks.length; i += CHUNK) {
    const batch = writeBatch(db);
    for (const { docId, isLocal: _isLocal, ...rest } of tasks.slice(i, i + CHUNK)) {
      batch.set(doc(db, tasksPath(uid), docId), rest);
    }
    await batch.commit();
  }
}

/** Carry a guest's locally-stored tasks into Firestore after they create an account. */
export async function importTasks(uid, tasks) {
  const CHUNK = 400;
  const col = collection(db, tasksPath(uid));

  for (let i = 0; i < tasks.length; i += CHUNK) {
    const batch = writeBatch(db);
    for (const task of tasks.slice(i, i + CHUNK)) {
      const { docId: _docId, isLocal: _isLocal, ...rest } = task;
      batch.set(doc(col), { ...rest, createdAt: serverTimestamp() });
    }
    await batch.commit();
  }

  return tasks.length;
}
