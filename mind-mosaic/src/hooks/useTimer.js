import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useTicker } from './useTicker';
import {
  MODES,
  PHASES,
  createInitialState,
  displaySeconds,
  elapsedMs,
  isBreakPhase,
  isPhaseComplete,
  nextPhase,
  progress,
  timerReducer,
} from './timerReducer';

/**
 * Timer hook: binds the pure state machine in timerReducer.js to a heartbeat and to phase-end
 * side effects.
 *
 * `onPhaseEnd` is called with `{ phase, elapsedSeconds, wasWork }` when a Pomodoro phase runs out.
 * Note that `elapsedSeconds` is measured, not assumed — the previous implementation always logged
 * the full configured work duration regardless of pauses or mid-phase settings changes, which
 * corrupted the very field the analytics features depend on.
 */
export function useTimer({ settings, onPhaseEnd }) {
  const [state, dispatch] = useReducer(timerReducer, MODES.TRACKER, (mode) =>
    createInitialState(mode, settings)
  );

  // Re-rendered once per tick so the displayed value tracks wall-clock time.
  const [now, setNow] = useState(() => Date.now());

  // Guards against a phase firing its completion callback more than once if several ticks land
  // after the deadline before the state transition commits.
  const completionGuard = useRef(null);

  const onPhaseEndRef = useRef(onPhaseEnd);
  onPhaseEndRef.current = onPhaseEnd;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const tick = useCallback((currentNow) => setNow(currentNow), []);

  // Keep the timer ticking while running; when idle, one render is enough.
  useTicker(state.running, tick);

  // Re-target the phase when durations change while paused.
  useEffect(() => {
    dispatch({ type: 'SYNC_SETTINGS', settings });
  }, [settings]);

  // Phase completion.
  useEffect(() => {
    if (!state.running || !isPhaseComplete(state, now)) return;

    const key = `${state.phase}:${state.startedAt}`;
    if (completionGuard.current === key) return;
    completionGuard.current = key;

    const wasWork = !isBreakPhase(state.phase);
    // Cap at the phase target: a tick arriving late (a throttled background tab) would otherwise
    // report more elapsed time than the phase actually allowed.
    const measured = Math.min(elapsedMs(state, now), state.targetMs);

    onPhaseEndRef.current?.({
      phase: state.phase,
      elapsedSeconds: Math.round(measured / 1000),
      wasWork,
    });
  }, [state, now]);

  const start = useCallback(() => dispatch({ type: 'START', now: Date.now() }), []);
  const pause = useCallback(() => dispatch({ type: 'PAUSE', now: Date.now() }), []);
  const toggle = useCallback(() => dispatch({ type: 'TOGGLE', now: Date.now() }), []);

  const setMode = useCallback((mode) => {
    completionGuard.current = null;
    dispatch({ type: 'SET_MODE', mode, settings: settingsRef.current });
  }, []);

  const clear = useCallback(() => {
    completionGuard.current = null;
    dispatch({ type: 'CLEAR' });
  }, []);

  const resetPhase = useCallback(() => {
    completionGuard.current = null;
    dispatch({ type: 'RESET_PHASE', settings: settingsRef.current });
  }, []);

  /** Move to the next phase. `autoStart` continues immediately, as a Pomodoro cycle should. */
  const advance = useCallback((options = {}) => {
    completionGuard.current = null;
    dispatch({
      type: 'ADVANCE',
      now: Date.now(),
      settings: settingsRef.current,
      autoStart: options.autoStart ?? true,
      phase: options.phase,
      countCompletion: options.countCompletion,
    });
  }, []);

  /**
   * Skip the current phase without counting it as completed.
   *
   * Previously there was no way out of a break at all — the start/pause button was disabled during
   * one, and the only escape was switching modes, which reset the Pomodoro count to zero.
   */
  const skip = useCallback(() => {
    completionGuard.current = null;
    dispatch({
      type: 'ADVANCE',
      now: Date.now(),
      settings: settingsRef.current,
      autoStart: false,
      countCompletion: false,
    });
  }, []);

  return {
    state,
    now,
    seconds: displaySeconds(state, now),
    elapsedSeconds: Math.round(elapsedMs(state, now) / 1000),
    progress: progress(state, now),
    isBreak: isBreakPhase(state.phase) && state.mode === MODES.POMODORO,
    upcomingPhase: nextPhase(state, settings),
    actions: { start, pause, toggle, setMode, clear, resetPhase, advance, skip },
  };
}

export { MODES, PHASES };
