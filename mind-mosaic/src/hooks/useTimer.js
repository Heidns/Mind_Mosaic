import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTicker } from './useTicker';
import {
  MODES,
  PHASES,
  activeTimer,
  anyRunning,
  createTimersState,
  displaySeconds,
  elapsedMs,
  isBreakPhase,
  isPhaseComplete,
  nextPhase,
  progress,
  timersReducer,
} from './timerReducer';

/**
 * Timer hook: binds the pure state machine in timerReducer.js to a heartbeat and to phase-end
 * side effects.
 *
 * Tracker and Pomodoro run as two independent timers. Switching modes changes only which one is
 * displayed — neither is reset and neither is stopped — so a running stopwatch survives a look at
 * the Pomodoro tab and vice versa.
 *
 * `onPhaseEnd` is called with `{ phase, elapsedSeconds, wasWork }` when a Pomodoro phase runs out,
 * and fires whether or not Pomodoro is the mode on screen: a completed session should not be lost
 * because the user happened to be looking at the other tab. `elapsedSeconds` is measured rather
 * than assumed — the original implementation always logged the full configured work duration
 * regardless of pauses, which corrupted the field the analytics depend on.
 */
export function useTimer({ settings, onPhaseEnd }) {
  const [timers, dispatch] = useReducer(timersReducer, settings, createTimersState);

  // Re-rendered once per tick so the displayed value tracks wall-clock time.
  const [now, setNow] = useState(() => Date.now());

  // Guards against a phase firing its completion callback more than once when several ticks land
  // after the deadline before the state transition commits.
  const completionGuard = useRef(null);

  const onPhaseEndRef = useRef(onPhaseEnd);
  onPhaseEndRef.current = onPhaseEnd;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const tick = useCallback((currentNow) => setNow(currentNow), []);

  // Tick while EITHER timer is running, not just the visible one.
  useTicker(anyRunning(timers), tick);

  // Re-target phases when durations change while paused.
  useEffect(() => {
    dispatch({ type: 'SYNC_SETTINGS', settings });
  }, [settings]);

  // Pomodoro phase completion — watched independently of the displayed mode.
  useEffect(() => {
    const pomodoro = timers[MODES.POMODORO];
    if (!pomodoro.running || !isPhaseComplete(pomodoro, now)) return;

    const key = `${pomodoro.phase}:${pomodoro.startedAt}`;
    if (completionGuard.current === key) return;
    completionGuard.current = key;

    const wasWork = !isBreakPhase(pomodoro.phase);
    // Cap at the phase target: a tick arriving late from a throttled background tab would
    // otherwise report more elapsed time than the phase actually allowed.
    const measured = Math.min(elapsedMs(pomodoro, now), pomodoro.targetMs);

    onPhaseEndRef.current?.({
      phase: pomodoro.phase,
      elapsedSeconds: Math.round(measured / 1000),
      wasWork,
    });
  }, [timers, now]);

  /** Build an action creator that targets a specific mode, or the visible one by default. */
  const send = useCallback((type, extra = {}) => {
    // The clock only ticks while a timer runs, so `now` is stale by the time one is started. Moving
    // it with the action keeps the two together; otherwise one frame is drawn from before the start.
    const at = Date.now();
    setNow(at);
    dispatch({ type, now: at, settings: settingsRef.current, ...extra });
  }, []);

  const start = useCallback((mode) => send('START', { mode }), [send]);
  const pause = useCallback((mode) => send('PAUSE', { mode }), [send]);
  const toggle = useCallback((mode) => send('TOGGLE', { mode }), [send]);

  /** Switch which timer is on screen. Neither timer is reset or stopped. */
  const setMode = useCallback((mode) => dispatch({ type: 'SET_MODE', mode }), []);

  const clear = useCallback(
    (mode) => {
      completionGuard.current = null;
      send('CLEAR', { mode });
    },
    [send]
  );

  const resetPhase = useCallback(
    (mode) => {
      completionGuard.current = null;
      send('RESET_PHASE', { mode });
    },
    [send]
  );

  /**
   * Move the Pomodoro cycle to its next phase. Always targets Pomodoro, since it is called after a
   * Pomodoro phase ends — which can happen while the Tracker is on screen.
   */
  const advance = useCallback(
    (options = {}) => {
      completionGuard.current = null;
      send('ADVANCE', {
        mode: MODES.POMODORO,
        autoStart: options.autoStart ?? true,
        phase: options.phase,
        countCompletion: options.countCompletion,
      });
    },
    [send]
  );

  /**
   * Skip the current phase without counting it as completed.
   *
   * Previously there was no way out of a break at all — the start/pause button was disabled during
   * one, and the only escape was switching modes, which reset the Pomodoro count to zero.
   */
  const skip = useCallback(() => {
    completionGuard.current = null;
    send('ADVANCE', { mode: MODES.POMODORO, autoStart: false, countCompletion: false });
  }, [send]);

  const active = activeTimer(timers);

  /** Whether the mode NOT on screen is still counting — the UI badges this so it isn't a surprise. */
  const background = useMemo(() => {
    const other = timers[active.mode === MODES.TRACKER ? MODES.POMODORO : MODES.TRACKER];
    return {
      mode: other.mode,
      running: other.running,
      seconds: displaySeconds(other, now),
      hasProgress: elapsedMs(other, now) > 0,
    };
  }, [timers, active.mode, now]);

  return {
    state: active,
    timers,
    now,
    seconds: displaySeconds(active, now),
    elapsedSeconds: Math.round(elapsedMs(active, now) / 1000),
    progress: progress(active, now),
    isBreak: isBreakPhase(active.phase) && active.mode === MODES.POMODORO,
    upcomingPhase: nextPhase(timers[MODES.POMODORO], settings),
    background,
    actions: { start, pause, toggle, setMode, clear, resetPhase, advance, skip },
  };
}

export { MODES, PHASES };
