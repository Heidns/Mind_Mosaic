import { createLocalCollection } from './localCollection';

/**
 * Local persistence for guest (anonymous) data.
 *
 * Previously, guest sessions were pushed into React state and never written anywhere. They appeared
 * in Session History looking exactly like saved records, then vanished on refresh with no warning.
 * This gives them a real home, and `useAuth.signUp` migrates them into Firestore when the guest
 * creates an account.
 */

const sessions = createLocalCollection('mindmosaic.guest.sessions.v1');
const tasks = createLocalCollection('mindmosaic.guest.tasks.v1');

/* — Sessions — */
export const loadGuestSessions = () => sessions.load();
export const addGuestSession = (session) => sessions.add(session);
export const updateGuestSession = (docId, fields) => sessions.update(docId, fields);
export const deleteGuestSession = (docId) => sessions.remove(docId);
export const clearGuestSessions = () => sessions.clear();
export const hasGuestSessions = () => sessions.has();

/* — Tasks — */
export const loadGuestTasks = () => tasks.load();
export const addGuestTask = (task) => tasks.add(task);
export const restoreGuestTasks = (items) => tasks.restore(items);
export const updateGuestTask = (docId, fields) => tasks.update(docId, fields);
export const deleteGuestTask = (docId) => tasks.remove(docId);
export const deleteGuestTasksWhere = (predicate) => tasks.removeWhere(predicate);
export const clearGuestTasks = () => tasks.clear();
export const hasGuestTasks = () => tasks.has();
