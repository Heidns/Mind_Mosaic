import { useEffect, useRef } from 'react';

const TYPING = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Global keyboard shortcuts.
 *
 * `enabled` must be false while any dialog is open, so keys cannot act on the page behind it.
 * Space is left alone on a focused button or link: there it means "press this", and taking it over
 * would leave keyboard users unable to operate the control they are on.
 */
export function useShortcuts({ enabled, onSpace, keys }) {
  const latest = useRef({ enabled, onSpace, keys });
  latest.current = { enabled, onSpace, keys };

  useEffect(() => {
    const onKeyDown = (event) => {
      const { enabled: active, onSpace: space, keys: map } = latest.current;
      if (!active || event.defaultPrevented || event.repeat) return;
      if (TYPING.has(event.target?.tagName)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.code === 'Space') {
        if (event.target?.closest?.('button, a[href], summary')) return;
        event.preventDefault(); // otherwise the page scrolls
        space();
        return;
      }
      const key = event.key.toLowerCase();
      if (Object.hasOwn(map, key)) map[key]();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
