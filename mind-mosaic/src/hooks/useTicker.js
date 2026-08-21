import { useEffect, useRef } from 'react';

/**
 * Drives a callback on a heartbeat while `active`.
 *
 * Prefers a Web Worker (far less throttled in background tabs than a main-thread interval) and
 * falls back to `setInterval` where Workers are unavailable — jsdom under test, and any browser
 * that blocks them.
 *
 * Also fires on `visibilitychange`, so returning to a backgrounded tab reconciles immediately
 * rather than waiting for the next scheduled tick.
 */
export function useTicker(active, onTick, intervalMs = 250) {
  // Held in a ref so changing the callback identity doesn't tear down and rebuild the worker.
  const callbackRef = useRef(onTick);
  callbackRef.current = onTick;

  useEffect(() => {
    if (!active) return undefined;

    const fire = () => callbackRef.current?.(Date.now());

    let worker = null;
    let fallbackId = null;

    try {
      if (typeof Worker !== 'undefined') {
        worker = new Worker(new URL('../workers/ticker.js', import.meta.url), { type: 'module' });
        worker.onmessage = fire;
        worker.postMessage({ type: 'start', intervalMs });
      }
    } catch {
      worker = null; // fall through to the interval below
    }

    if (!worker) {
      fallbackId = setInterval(fire, intervalMs);
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') fire();
    };
    document.addEventListener('visibilitychange', onVisibility);

    fire(); // settle immediately rather than waiting a full interval

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (worker) {
        worker.postMessage({ type: 'stop' });
        worker.terminate();
      }
      if (fallbackId !== null) clearInterval(fallbackId);
    };
  }, [active, intervalMs]);
}
