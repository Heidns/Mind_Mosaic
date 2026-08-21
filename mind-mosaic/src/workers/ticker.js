/**
 * Ticker worker.
 *
 * Browsers throttle `setInterval` on the main thread of a hidden tab aggressively — commonly to
 * once per second, and after a few minutes of backgrounding to once per minute or worse. For a
 * Pomodoro app that means the alarm fires late precisely when the user is working in another tab,
 * which is the case that matters most.
 *
 * Worker timers are throttled far less. This worker does nothing but emit a heartbeat; all state
 * lives on the main thread, and the elapsed time is always recomputed from `Date.now()` rather than
 * accumulated from tick counts, so even a badly delayed tick produces a correct reading rather than
 * a drifted one.
 */

let intervalId = null;

self.onmessage = (event) => {
  const { type, intervalMs } = event.data || {};

  if (type === 'start') {
    if (intervalId !== null) clearInterval(intervalId);
    intervalId = setInterval(() => {
      self.postMessage({ type: 'tick', now: Date.now() });
    }, intervalMs || 250);
  }

  if (type === 'stop' && intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
};
