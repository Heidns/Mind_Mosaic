import { useCallback, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail,
  EmailAuthProvider,
  linkWithCredential,
} from 'firebase/auth';
import { auth } from '../services/firebase';
import { importSessions } from '../services/sessions';
import { importTasks } from '../services/tasks';
import {
  loadGuestSessions,
  clearGuestSessions,
  loadGuestTasks,
  clearGuestTasks,
} from '../services/guestStore';

/**
 * Authentication state and actions.
 *
 * The auth listener is subscribed ONCE, on mount. Previously it depended on an `auth` object that
 * was rebuilt on every render, so it re-subscribed continuously and never cleaned up.
 */
export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // onAuthStateChanged returns its own unsubscribe function — return it directly.
    return onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser ?? null);
        setLoading(false);
      },
      (err) => {
        console.error('[Mind Mosaic] Auth listener error:', err);
        setLoading(false);
      }
    );
  }, []);

  const login = useCallback(
    (email, password) => signInWithEmailAndPassword(auth, email, password),
    []
  );

  const loginAsGuest = useCallback(() => signInAnonymously(auth), []);

  const logout = useCallback(() => signOut(auth), []);

  const resetPassword = useCallback((email) => sendPasswordResetEmail(auth, email), []);

  /**
   * Create an account, migrating any locally-stored guest sessions into it.
   *
   * When the current user is anonymous this UPGRADES that account in place with
   * `linkWithCredential` rather than creating a second one — the UID is preserved, so anything
   * already keyed to it survives. Most implementations create a second account and orphan the
   * guest's data.
   *
   * Guest sessions are read from localStorage unconditionally, not only when an anonymous user is
   * signed in: a guest who signed out still has their sessions on this device, and they should
   * still come across.
   *
   * @returns {{ migrated: number }} how many guest sessions were carried over.
   */
  const signUp = useCallback(async (email, password) => {
    const current = auth.currentUser;
    const pendingGuestSessions = loadGuestSessions();
    const pendingGuestTasks = loadGuestTasks();

    let account;
    if (current?.isAnonymous) {
      const credential = EmailAuthProvider.credential(email, password);
      const result = await linkWithCredential(current, credential);
      account = result.user;
    } else {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      account = result.user;
    }

    let migrated = 0;
    if (pendingGuestSessions.length > 0) {
      try {
        migrated = await importSessions(account.uid, pendingGuestSessions);
        clearGuestSessions();
      } catch (err) {
        // The account exists and is usable; keep the local copy so nothing is lost and the user
        // can retry rather than silently dropping their history.
        console.error('[Mind Mosaic] Could not migrate guest sessions:', err);
        throw new Error(
          'Your account was created, but we could not move your guest sessions over. ' +
            'They are still saved on this device — please try again.'
        );
      }
    }

    if (pendingGuestTasks.length > 0) {
      try {
        await importTasks(account.uid, pendingGuestTasks);
        clearGuestTasks();
      } catch (err) {
        // Sessions may already have migrated; leave the local tasks in place rather than losing
        // them, and let the user retry.
        console.error('[Mind Mosaic] Could not migrate guest tasks:', err);
        throw new Error(
          'Your account was created, but we could not move your guest tasks over. ' +
            'They are still saved on this device — please try again.'
        );
      }
    }

    // `linkWithCredential` mutates the existing user rather than swapping it, so
    // `onAuthStateChanged` does not reliably fire for an in-place upgrade. Push the new state
    // through explicitly so the UI leaves guest mode immediately.
    setUser(account);

    return { migrated };
  }, []);

  return {
    user,
    loading,
    isGuest: Boolean(user?.isAnonymous),
    actions: { login, signUp, loginAsGuest, logout, resetPassword },
  };
}
