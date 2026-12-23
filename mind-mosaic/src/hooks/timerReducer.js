/**
 * Timer state machine.
 *
 * Deliberately pure and separate from React so it can be unit-tested without rendering anything,
 * and so phase transitions are functions of explicit state rather than of whatever a closure
 * happened to capture. The previous implementation ran transitions inside a `setInterval` callback
 * whose effect dependency array omitted `pomodoroStatus`, `sessionName`, and `subjectTag` — it
 * worked only because an incidental `setIsActive(false) -> true` toggle rebuilt the closure.
 *
 * Elapsed time is always derived from wall-clock timestamps, never accumulated by counting ticks,
 * so throttled or dropped intervals cannot make the timer drift.
 */

export const MODES = { TRACKER: 'tracker', POMODORO: 'pomodoro' };
export const PHASES = { WORK: 'work', SHORT_BREAK: 'shortBreak', LONG_BREAK: 'longBreak' };

export const PHASE_LABELS = {
  [PHASES.WORK]: 'Time to Focus',
  [PHASES.SHORT_BREAK]: 'Take a Short Break',
  [PHASES.LONG_BREAK]: 'Take a Long Break',
};

/** Configured length of a phase, in ms. */
export function phaseDurationMs(phase, settings) {
  const minutes =
    phase === PHASES.SHORT_BREAK
      ? settings.shortBreak
      : phase === PHASES.LONG_BREAK
        ? settings.longBreak
        : settings.work;
  // Guard against a blank or nonsensical settings value locking the timer at zero.
  return Math.max(1, Number(minutes) || 1) * 60 * 1000;
}

export function isBreakPhase(phase) {
  return phase === PHASES.SHORT_BREAK || phase === PHASES.LONG_BREAK;
}

export function createInitialState(mode, settings) {
  return {
    mode,
    phase: PHASES.WORK,
    running: false,
    startedAt: null,
    accumulatedMs: 0,
    completedPomodoros: 0,
    targetMs: mode === MODES.POMODORO ? phaseDurationMs(PHASES.WORK, settings) : 0,
  };
}

/** Total active time so far, in ms. Paused time is excluded, and it never runs backwards. */
export function elapsedMs(state, now) {
  const current = state.running && state.startedAt ? Math.max(0, now - state.startedAt) : 0;
  return state.accumulatedMs + current;
}

/** Time left in the current Pomodoro phase, in ms. Always 0 in tracker mode. */
export function remainingMs(state, now) {
  if (state.mode !== MODES.POMODORO) return 0;
  return Math.max(0, state.targetMs - elapsedMs(state, now));
}

/** Seconds to display: counting up in tracker mode, down in Pomodoro mode. */
export function displaySeconds(state, now) {
  const ms = state.mode === MODES.POMODORO ? remainingMs(state, now) : elapsedMs(state, now);
  return Math.round(ms / 1000);
}

/** Whether the current Pomodoro phase has run out. */
export function isPhaseComplete(state, now) {
  return state.mode === MODES.POMODORO && elapsedMs(state, now) >= state.targetMs;
}

/** Fraction of the current phase completed, 0..1. Drives the progress ring. */
export function progress(state, now) {
  if (state.mode !== MODES.POMODORO || state.targetMs <= 0) return 0;
  return Math.min(1, elapsedMs(state, now) / state.targetMs);
}

/** Which phase follows the current one, given how many Pomodoros are already done. */
export function nextPhase(state, settings) {
  if (!isBreakPhase(state.phase)) {
    const interval = Math.max(1, Number(settings.longBreakInterval) || 4);
    const completed = state.completedPomodoros + 1;
    return completed % interval === 0 ? PHASES.LONG_BREAK : PHASES.SHORT_BREAK;
  }
  return PHASES.WORK;
}

export function timerReducer(state, action) {
  switch (action.type) {
    case 'START': {
      if (state.running) return state;
      return { ...state, running: true, startedAt: action.now };
    }

    case 'PAUSE': {
      if (!state.running) return state;
      return {
        ...state,
        running: false,
        accumulatedMs: elapsedMs(state, action.now),
        startedAt: null,
      };
    }

    case 'TOGGLE': {
      return timerReducer(state, { type: state.running ? 'PAUSE' : 'START', now: action.now });
    }

    /**
     * Advance to the next phase. `completedWork` reflects whether the phase that just ended was a
     * work phase that ran to completion — only those increment the Pomodoro count.
     */
    case 'ADVANCE': {
      const wasWork = !isBreakPhase(state.phase);
      const phase = action.phase ?? nextPhase(state, action.settings);
      return {
        ...state,
        phase,
        running: Boolean(action.autoStart),
        startedAt: action.autoStart ? action.now : null,
        accumulatedMs: 0,
        completedPomodoros:
          wasWork && action.countCompletion !== false
            ? state.completedPomodoros + 1
            : state.completedPomodoros,
        targetMs: phaseDurationMs(phase, action.settings),
      };
    }

    /** Reset the current phase back to its start without changing which phase it is. */
    case 'RESET_PHASE': {
      return {
        ...state,
        running: false,
        startedAt: null,
        accumulatedMs: 0,
        targetMs:
          state.mode === MODES.POMODORO ? phaseDurationMs(state.phase, action.settings) : 0,
      };
    }


    /** Clear tracker time after a session is saved. */
    case 'CLEAR': {
      return { ...state, running: false, startedAt: null, accumulatedMs: 0 };
    }

    /**
     * Settings changed. Only re-target while paused — rescaling a phase mid-run would make the
     * remaining time jump under the user.
     */
    case 'SYNC_SETTINGS': {
      if (state.running || state.mode !== MODES.POMODORO) return state;
      return { ...state, targetMs: phaseDurationMs(state.phase, action.settings) };
    }

    default:
      return state;
  }
}

/* ================================================================== *
 * Multi-mode timer
 *
 * Tracker and Pomodoro each keep their own independent state, and
 * switching between them is only a change of which one you are LOOKING
 * at. Neither is reset, and neither is stopped.
 *
 * The previous implementation rebuilt state from scratch on every mode
 * change, so flipping to the other tab and back threw away a running
 * stopwatch, an in-progress Pomodoro phase, and the completed-Pomodoro
 * count. Because elapsed time is derived from wall-clock timestamps
 * rather than accumulated tick-by-tick, letting the inactive mode keep
 * running costs nothing — its value is simply correct whenever you look
 * at it again.
 * ================================================================== */

export function createTimersState(settings, mode = MODES.TRACKER) {
  return {
    mode,
    [MODES.TRACKER]: createInitialState(MODES.TRACKER, settings),
    [MODES.POMODORO]: createInitialState(MODES.POMODORO, settings),
  };
}

/** The state of whichever mode is currently on screen. */
export function activeTimer(state) {
  return state[state.mode];
}

/** True if either mode is counting, regardless of which one is on screen. */
export function anyRunning(state) {
  return state[MODES.TRACKER].running || state[MODES.POMODORO].running;
}

/**
 * Delegates to `timerReducer` for whichever mode an action targets.
 *
 * Actions carry an optional `mode`; without one they apply to the mode on screen. That lets the
 * app advance the Pomodoro cycle even while the user is looking at the Tracker.
 */
export function timersReducer(state, action) {
  switch (action.type) {
    case 'SET_MODE': {
      // Only ever changes which timer is displayed. Deliberately touches neither timer's state.
      if (action.mode === state.mode) return state;
      return { ...state, mode: action.mode };
    }

    case 'SYNC_SETTINGS': {
      // Durations changed — both timers need re-targeting, not just the visible one.
      const tracker = timerReducer(state[MODES.TRACKER], action);
      const pomodoro = timerReducer(state[MODES.POMODORO], action);
      if (tracker === state[MODES.TRACKER] && pomodoro === state[MODES.POMODORO]) return state;
      return { ...state, [MODES.TRACKER]: tracker, [MODES.POMODORO]: pomodoro };
    }

    default: {
      const target = action.mode ?? state.mode;
      const current = state[target];
      if (!current) return state;

      const next = timerReducer(current, action);
      // Preserve referential equality when nothing changed, so React can skip the re-render.
      if (next === current) return state;
      return { ...state, [target]: next };
    }
  }
}
