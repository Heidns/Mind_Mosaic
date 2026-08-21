import { useCallback, useEffect, useState } from 'react';
import {
  subscribeToSessions,
  fetchMoreSessions,
  createSession,
  updateSession,
  deleteSession,
  PAGE_SIZE,
} from '../services/sessions';
import {
  loadGuestSessions,
  addGuestSession,
  updateGuestSession,
  deleteGuestSession,
} from '../services/guestStore';

/**
 * Session history, for both signed-in users and guests.
 *
 * Signed-in: a single live Firestore subscription, torn down properly on unmount or user change.
 * Guest: localStorage, so sessions survive a refresh instead of silently disappearing.
 *
 * Writes go to the store and the snapshot listener is the single source of truth for signed-in
 * users. The previous implementation wrote to Firestore AND pushed into local state, leaving two
 * writers racing over the same array.
 */
export function useSessions(user, { onError } = {}) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const isGuest = Boolean(user?.isAnonymous);
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!uid) {
      setSessions([]);
      setLoading(false);
      return undefined;
    }

    if (isGuest) {
      setSessions(loadGuestSessions());
      setLoading(false);
      setHasMore(false);
      return undefined;
    }

    setLoading(true);

    // subscribeToSessions returns the unsubscribe callback synchronously, so returning it here
    // actually tears the listener down. This is the fix for the leak that opened a new Firestore
    // subscription on every single render.
    const unsubscribe = subscribeToSessions(uid, {
      onData: (docs) => {
        setSessions(docs);
        setHasMore(docs.length >= PAGE_SIZE);
        setLoading(false);
      },
      onError: (err) => {
        console.error('[Mind Mosaic] Session subscription error:', err);
        onError?.('Could not load your session history.');
        setLoading(false);
      },
    });

    return unsubscribe;
    // `onError` is intentionally excluded: it is a toast callback whose identity changes per
    // render, and including it would re-subscribe constantly — the exact bug this replaces.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, isGuest]);

  const add = useCallback(
    async (session) => {
      if (!uid) return;
      if (isGuest) {
        const stored = addGuestSession(session);
        setSessions((prev) => [stored, ...prev]);
        return;
      }
      try {
        await createSession(uid, session);
      } catch (err) {
        console.error('[Mind Mosaic] Could not save session:', err);
        onError?.('Could not save that session. Check your connection and try again.');
      }
    },
    [uid, isGuest, onError]
  );

  const edit = useCallback(
    async (docId, fields) => {
      if (!uid) return;
      if (isGuest) {
        updateGuestSession(docId, fields);
        setSessions((prev) => prev.map((s) => (s.docId === docId ? { ...s, ...fields } : s)));
        return;
      }
      try {
        await updateSession(uid, docId, fields);
      } catch (err) {
        console.error('[Mind Mosaic] Could not update session:', err);
        onError?.('Could not save your changes.');
      }
    },
    [uid, isGuest, onError]
  );

  const remove = useCallback(
    async (docId) => {
      if (!uid) return;
      if (isGuest) {
        deleteGuestSession(docId);
        setSessions((prev) => prev.filter((s) => s.docId !== docId));
        return;
      }
      try {
        await deleteSession(uid, docId);
      } catch (err) {
        console.error('[Mind Mosaic] Could not delete session:', err);
        onError?.('Could not delete that session.');
      }
    },
    [uid, isGuest, onError]
  );

  /** Append the next page. Guests hold everything in memory, so this is a no-op for them. */
  const loadMore = useCallback(async () => {
    if (!uid || isGuest || loadingMore || sessions.length === 0) return;
    setLoadingMore(true);
    try {
      const older = await fetchMoreSessions(uid, sessions[sessions.length - 1]);
      setSessions((prev) => [...prev, ...older]);
      setHasMore(older.length >= PAGE_SIZE);
    } catch (err) {
      console.error('[Mind Mosaic] Could not load more sessions:', err);
      onError?.('Could not load older sessions.');
    } finally {
      setLoadingMore(false);
    }
  }, [uid, isGuest, loadingMore, sessions, onError]);

  return { sessions, loading, hasMore, loadingMore, actions: { add, edit, remove, loadMore } };
}
