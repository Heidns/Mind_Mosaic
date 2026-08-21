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
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    let cancelled = false;

    loadPreferences(user).then((prefs) => {
      if (!cancelled) {
        setPreferences(prefs);
        setLoaded(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const update = useCallback((patch) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };

      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        savePreferences(userRef.current, next);
      }, 600);

      return next;
    });
  }, []);

  // Flush a pending write on unmount so a change made just before closing the tab isn't lost.
  useEffect(
    () => () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        savePreferences(userRef.current, preferences);
      }
    },
    [preferences]
  );

  return { preferences, loaded, update };
}
