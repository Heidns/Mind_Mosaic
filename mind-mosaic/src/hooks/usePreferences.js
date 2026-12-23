import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_PREFERENCES, loadPreferences, savePreferences } from '../services/preferences';

/**
 * User preferences, loaded once per user and synced on change.
 *
 * Writes are debounced so dragging a duration input doesn't produce a Firestore write per keystroke.
 */
export function usePreferences(user) {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef(null);
  const latest = useRef(DEFAULT_PREFERENCES);
  const userRef = useRef(user);
  userRef.current = user;
  const changedBy = useRef(user);

  /** Write a pending change now. */
  const flush = useCallback(() => {
    if (!saveTimer.current) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = null;
    // Saved for whoever made the change, who may have logged in or out since.
    savePreferences(changedBy.current, latest.current);
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Choices made on the public page are saved before the signed-in copy is read.
    flush();

    loadPreferences(user).then((prefs) => {
      if (!cancelled) {
        latest.current = prefs;
        setPreferences(prefs);
        setLoaded(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user, flush]);

  const update = useCallback(
    (patch) => {
      latest.current = { ...latest.current, ...patch };
      changedBy.current = userRef.current;
      setPreferences(latest.current);
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flush, 600);
    },
    [flush]
  );

  // Don't lose a change made just before leaving. This runs on unmount only: when it also ran on
  // every change, each one cancelled its own save and wrote the previous values instead.
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  return { preferences, loaded, update };
}
