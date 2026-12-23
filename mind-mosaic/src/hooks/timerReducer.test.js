import { describe, it, expect } from 'vitest';
import {
  MODES,
  PHASES,
  activeTimer,
  anyRunning,
  createInitialState,
  createTimersState,
  displaySeconds,
  elapsedMs,
  isBreakPhase,
  isPhaseComplete,
  nextPhase,
  phaseDurationMs,
  progress,
  remainingMs,
  timerReducer,
  timersReducer,
} from './timerReducer';

const settings = { work: 25, shortBreak: 5, longBreak: 15, longBreakInterval: 4 };
const T0 = 1_700_000_000_000;
const MIN = 60_000;

describe('phaseDurationMs', () => {
  it('maps each phase to its configured length', () => {
    expect(phaseDurationMs(PHASES.WORK, settings)).toBe(25 * MIN);
    expect(phaseDurationMs(PHASES.SHORT_BREAK, settings)).toBe(5 * MIN);
    expect(phaseDurationMs(PHASES.LONG_BREAK, settings)).toBe(15 * MIN);
  });

  it('floors at one minute so a blank or zero setting cannot lock the timer', () => {
    expect(phaseDurationMs(PHASES.WORK, { work: 0 })).toBe(MIN);
    expect(phaseDurationMs(PHASES.WORK, { work: '' })).toBe(MIN);
    expect(phaseDurationMs(PHASES.WORK, { work: -5 })).toBe(MIN);
  });
});

describe('elapsed time', () => {
  it('derives elapsed from wall-clock, not from tick counting', () => {
    const state = { ...createInitialState(MODES.TRACKER, settings), running: true, startedAt: T0 };
    // A dropped or throttled tick cannot change this: the answer depends only on `now`.
    expect(elapsedMs(state, T0 + 90_000)).toBe(90_000);
    expect(elapsedMs(state, T0 + 3_600_000)).toBe(3_600_000);
  });

  it('excludes paused time', () => {
    let state = createInitialState(MODES.TRACKER, settings);
    state = timerReducer(state, { type: 'START', now: T0 });
    state = timerReducer(state, { type: 'PAUSE', now: T0 + 10_000 });

    // Ten minutes pass while paused.
    expect(elapsedMs(state, T0 + 610_000)).toBe(10_000);

    state = timerReducer(state, { type: 'START', now: T0 + 610_000 });
    expect(elapsedMs(state, T0 + 615_000)).toBe(15_000);
  });

  it('counts up in tracker mode and down in pomodoro mode', () => {
    const tracker = { ...createInitialState(MODES.TRACKER, settings), running: true, startedAt: T0 };
    expect(displaySeconds(tracker, T0 + 60_000)).toBe(60);

    const pomo = { ...createInitialState(MODES.POMODORO, settings), running: true, startedAt: T0 };
    expect(displaySeconds(pomo, T0 + 60_000)).toBe(24 * 60);
  });

  it('never reports negative remaining time', () => {
    const state = { ...createInitialState(MODES.POMODORO, settings), running: true, startedAt: T0 };
    expect(remainingMs(state, T0 + 99 * MIN)).toBe(0);
  });
});

describe('START / PAUSE / TOGGLE', () => {
  it('ignores START while already running so the origin is not reset', () => {
    let state = timerReducer(createInitialState(MODES.TRACKER, settings), {
      type: 'START',
      now: T0,
    });
    state = timerReducer(state, { type: 'START', now: T0 + 5_000 });
    expect(state.startedAt).toBe(T0);
  });

  it('ignores PAUSE while already paused', () => {
    const state = createInitialState(MODES.TRACKER, settings);
    expect(timerReducer(state, { type: 'PAUSE', now: T0 })).toBe(state);
  });

  it('TOGGLE alternates', () => {
    let state = createInitialState(MODES.TRACKER, settings);
    state = timerReducer(state, { type: 'TOGGLE', now: T0 });
    expect(state.running).toBe(true);
    state = timerReducer(state, { type: 'TOGGLE', now: T0 + 1_000 });
    expect(state.running).toBe(false);
    expect(state.accumulatedMs).toBe(1_000);
  });
});

describe('phase completion', () => {
  it('reports complete only once the full duration has elapsed', () => {
    const state = { ...createInitialState(MODES.POMODORO, settings), running: true, startedAt: T0 };
    expect(isPhaseComplete(state, T0 + 24 * MIN)).toBe(false);
    expect(isPhaseComplete(state, T0 + 25 * MIN)).toBe(true);
  });

  it('still reports complete when a tick arrives late from a throttled background tab', () => {
    const state = { ...createInitialState(MODES.POMODORO, settings), running: true, startedAt: T0 };
    // The tab was hidden for an hour; the first tick back must still resolve the phase.
    expect(isPhaseComplete(state, T0 + 60 * MIN)).toBe(true);
  });

  it('never completes in tracker mode', () => {
    const state = { ...createInitialState(MODES.TRACKER, settings), running: true, startedAt: T0 };
    expect(isPhaseComplete(state, T0 + 100 * MIN)).toBe(false);
  });
});

describe('cycle progression', () => {
  it('gives a short break after a normal work phase', () => {
    const state = { ...createInitialState(MODES.POMODORO, settings), completedPomodoros: 0 };
    expect(nextPhase(state, settings)).toBe(PHASES.SHORT_BREAK);
  });

  it('gives a long break after every fourth work phase', () => {
    const state = { ...createInitialState(MODES.POMODORO, settings), completedPomodoros: 3 };
    expect(nextPhase(state, settings)).toBe(PHASES.LONG_BREAK);
  });

  it('honours a custom long-break interval', () => {
    const custom = { ...settings, longBreakInterval: 2 };
    const state = { ...createInitialState(MODES.POMODORO, custom), completedPomodoros: 1 };
    expect(nextPhase(state, custom)).toBe(PHASES.LONG_BREAK);
  });

  it('returns to work after any break', () => {
    for (const phase of [PHASES.SHORT_BREAK, PHASES.LONG_BREAK]) {
      const state = { ...createInitialState(MODES.POMODORO, settings), phase };
      expect(nextPhase(state, settings)).toBe(PHASES.WORK);
    }
  });

  it('walks a full four-Pomodoro cycle', () => {
    let state = createInitialState(MODES.POMODORO, settings);
    const seen = [];

    for (let i = 0; i < 8; i += 1) {
      state = timerReducer(state, { type: 'ADVANCE', now: T0, settings, autoStart: true });
      seen.push(state.phase);
    }

    expect(seen).toEqual([
      PHASES.SHORT_BREAK,
      PHASES.WORK,
      PHASES.SHORT_BREAK,
      PHASES.WORK,
      PHASES.SHORT_BREAK,
      PHASES.WORK,
      PHASES.LONG_BREAK,
      PHASES.WORK,
    ]);
    expect(state.completedPomodoros).toBe(4);
  });

  it('counts only work phases toward the Pomodoro total', () => {
    let state = createInitialState(MODES.POMODORO, settings);
    state = timerReducer(state, { type: 'ADVANCE', now: T0, settings }); // work -> break
    expect(state.completedPomodoros).toBe(1);
    state = timerReducer(state, { type: 'ADVANCE', now: T0, settings }); // break -> work
    expect(state.completedPomodoros).toBe(1);
  });

  it('does not count a skipped phase', () => {
    let state = createInitialState(MODES.POMODORO, settings);
    state = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      autoStart: false,
      countCompletion: false,
    });
    expect(state.phase).toBe(PHASES.SHORT_BREAK);
    expect(state.completedPomodoros).toBe(0);
  });

  it('resets elapsed time when advancing', () => {
    let state = { ...createInitialState(MODES.POMODORO, settings), accumulatedMs: 12_345 };
    state = timerReducer(state, { type: 'ADVANCE', now: T0, settings, autoStart: true });
    expect(state.accumulatedMs).toBe(0);
    expect(state.startedAt).toBe(T0);
  });
});

// =========================================================================
// WHITE-BOX TESTING: CONTROL FLOW TESTING (Control Flow Graph & Branch Coverage)
// =========================================================================
describe('WHITE-BOX: Control Flow Testing (timerReducer State Machine)', () => {
  // WHITE-BOX (Control Flow - Branch Coverage):
  // Decision Point in nextPhase(): !isBreakPhase(state.phase)
  // Branch A [TRUE]: Current phase is WORK -> evaluate cycle count for Short vs Long Break
  // Branch B [FALSE]: Current phase is BREAK (Short or Long) -> unconditionally transition to WORK

  it('// WHITE-BOX: Control Flow (Branch Coverage) - Branch A1: Pomodoro -> Short Break for cycles 1, 2, and 3', () => {
    // Condition: !isBreakPhase('work') is TRUE.
    // Sub-condition: (completed + 1) % interval !== 0 (e.g. 1 % 4 !== 0, 2 % 4 !== 0, 3 % 4 !== 0)
    for (let completed = 0; completed < 3; completed += 1) {
      const state = { ...createInitialState(MODES.POMODORO, settings), completedPomodoros: completed };
      const outcome = nextPhase(state, settings);
      expect(outcome).toBe(PHASES.SHORT_BREAK);
    }
  });

  it('// WHITE-BOX: Control Flow (Branch Coverage) - Branch A2: Pomodoro -> Long Break after exactly 4 completed cycles', () => {
    // Condition: !isBreakPhase('work') is TRUE.
    // Sub-condition: (completed + 1) % interval === 0 -> 4 % 4 === 0, evaluates TRUE -> PHASES.LONG_BREAK
    const stateAtCycle3 = { ...createInitialState(MODES.POMODORO, settings), completedPomodoros: 3 };
    expect(nextPhase(stateAtCycle3, settings)).toBe(PHASES.LONG_BREAK);

    // Also verify subsequent 4-cycle interval (8th Pomodoro cycle)
    const stateAtCycle7 = { ...createInitialState(MODES.POMODORO, settings), completedPomodoros: 7 };
    expect(nextPhase(stateAtCycle7, settings)).toBe(PHASES.LONG_BREAK);
  });

  it('// WHITE-BOX: Control Flow (Branch Coverage) - Branch B: Break -> Work for both SHORT_BREAK and LONG_BREAK', () => {
    // Condition: !isBreakPhase(phase) is FALSE. Path immediately returns PHASES.WORK.
    const shortBreakState = {
      ...createInitialState(MODES.POMODORO, settings),
      phase: PHASES.SHORT_BREAK,
      completedPomodoros: 1,
    };
    expect(nextPhase(shortBreakState, settings)).toBe(PHASES.WORK);

    const longBreakState = {
      ...createInitialState(MODES.POMODORO, settings),
      phase: PHASES.LONG_BREAK,
      completedPomodoros: 4,
    };
    expect(nextPhase(longBreakState, settings)).toBe(PHASES.WORK);
  });

  // WHITE-BOX (Control Flow - Multiple Condition Coverage):
  // Decision Point in ADVANCE action:
  // Predicate: wasWork && action.countCompletion !== false
  // Condition 1: wasWork (boolean)
  // Condition 2: action.countCompletion !== false (boolean)

  it('// WHITE-BOX: Control Flow (Multiple Condition Coverage) - ADVANCE completion counter branches', () => {
    // Condition combo 1: [TRUE, TRUE] -> wasWork = true, countCompletion = true -> increments counter
    let state = createInitialState(MODES.POMODORO, settings);
    let nextState = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      countCompletion: true,
    });
    expect(nextState.completedPomodoros).toBe(1);

    // Condition combo 2: [TRUE, FALSE] -> wasWork = true, countCompletion = false -> does NOT increment
    state = createInitialState(MODES.POMODORO, settings);
    nextState = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      countCompletion: false,
    });
    expect(nextState.completedPomodoros).toBe(0);

    // Condition combo 3: [FALSE, TRUE] -> wasWork = false (break), countCompletion = true -> does NOT increment
    state = { ...createInitialState(MODES.POMODORO, settings), phase: PHASES.SHORT_BREAK, completedPomodoros: 1 };
    nextState = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      countCompletion: true,
    });
    expect(nextState.completedPomodoros).toBe(1);

    // Condition combo 4: [FALSE, FALSE] -> wasWork = false (break), countCompletion = false -> does NOT increment
    state = { ...createInitialState(MODES.POMODORO, settings), phase: PHASES.LONG_BREAK, completedPomodoros: 4 };
    nextState = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      countCompletion: false,
    });
    expect(nextState.completedPomodoros).toBe(4);
  });

  // WHITE-BOX (Control Flow - Decision / Branch Coverage):
  // Predicate: action.phase ?? nextPhase(state, action.settings)
  it('// WHITE-BOX: Control Flow (Branch Coverage) - ADVANCE handles explicit phase override vs automatic nextPhase branch', () => {
    const state = createInitialState(MODES.POMODORO, settings);

    // Branch 1: action.phase is provided (override taken)
    const overridden = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      phase: PHASES.LONG_BREAK,
    });
    expect(overridden.phase).toBe(PHASES.LONG_BREAK);

    // Branch 2: action.phase is nullish (delegates to nextPhase state machine)
    const automated = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
    });
    expect(automated.phase).toBe(PHASES.SHORT_BREAK);
  });

  // WHITE-BOX (Control Flow - Decision / Branch Coverage):
  // Predicate: Boolean(action.autoStart) drives running and startedAt
  it('// WHITE-BOX: Control Flow (Branch Coverage) - ADVANCE handles autoStart=true vs autoStart=false', () => {
    const state = createInitialState(MODES.POMODORO, settings);

    // Branch 1: autoStart is truthy -> running = true, startedAt = action.now
    const autoStarted = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      autoStart: true,
    });
    expect(autoStarted.running).toBe(true);
    expect(autoStarted.startedAt).toBe(T0);

    // Branch 2: autoStart is falsy -> running = false, startedAt = null
    const idleNext = timerReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      autoStart: false,
    });
    expect(idleNext.running).toBe(false);
    expect(idleNext.startedAt).toBeNull();
  });

  // WHITE-BOX (Control Flow - Multiple Condition Coverage):
  // SYNC_SETTINGS Predicate: if (state.running || state.mode !== MODES.POMODORO) return state;
  it('// WHITE-BOX: Control Flow (Condition Coverage) - SYNC_SETTINGS truth-table branches', () => {
    // Condition 1: running: true, mode: POMODORO (TRUE || FALSE = TRUE) -> branch returns state untouched
    const runningPomodoro = { ...createInitialState(MODES.POMODORO, settings), running: true };
    expect(
      timerReducer(runningPomodoro, { type: 'SYNC_SETTINGS', settings: { ...settings, work: 45 } })
    ).toBe(runningPomodoro);

    // Condition 2: running: false, mode: TRACKER (FALSE || TRUE = TRUE) -> branch returns state untouched
    const pausedTracker = createInitialState(MODES.TRACKER, settings);
    expect(
      timerReducer(pausedTracker, { type: 'SYNC_SETTINGS', settings: { ...settings, work: 45 } })
    ).toBe(pausedTracker);

    // Condition 3: running: true, mode: TRACKER (TRUE || TRUE = TRUE) -> branch returns state untouched
    const runningTracker = { ...createInitialState(MODES.TRACKER, settings), running: true };
    expect(
      timerReducer(runningTracker, { type: 'SYNC_SETTINGS', settings: { ...settings, work: 45 } })
    ).toBe(runningTracker);

    // Condition 4: running: false, mode: POMODORO (FALSE || FALSE = FALSE) -> executes re-target branch
    const pausedPomodoro = createInitialState(MODES.POMODORO, settings);
    const updated = timerReducer(pausedPomodoro, {
      type: 'SYNC_SETTINGS',
      settings: { ...settings, work: 45 },
    });
    expect(updated.targetMs).toBe(45 * MIN);
  });

  // WHITE-BOX (Control Flow - Branch Coverage):
  // RESET_PHASE targetMs branch: state.mode === MODES.POMODORO ? phaseDurationMs(...) : 0
  it('// WHITE-BOX: Control Flow (Branch Coverage) - RESET_PHASE targetMs branch for Pomodoro vs Tracker', () => {
    // Branch 1: Pomodoro mode recomputes targetMs
    const pomo = createInitialState(MODES.POMODORO, settings);
    const resetPomo = timerReducer(pomo, { type: 'RESET_PHASE', settings });
    expect(resetPomo.targetMs).toBe(25 * MIN);

    // Branch 2: Tracker mode zeroes targetMs
    const tracker = createInitialState(MODES.TRACKER, settings);
    const resetTracker = timerReducer(tracker, { type: 'RESET_PHASE', settings });
    expect(resetTracker.targetMs).toBe(0);
  });
});

describe('settings changes', () => {
  it('re-targets the current phase while paused', () => {
    let state = createInitialState(MODES.POMODORO, settings);
    state = timerReducer(state, {
      type: 'SYNC_SETTINGS',
      settings: { ...settings, work: 50 },
    });
    expect(state.targetMs).toBe(50 * MIN);
  });

  it('leaves a running phase alone, so the remaining time cannot jump mid-session', () => {
    let state = timerReducer(createInitialState(MODES.POMODORO, settings), {
      type: 'START',
      now: T0,
    });
    const before = state.targetMs;
    state = timerReducer(state, { type: 'SYNC_SETTINGS', settings: { ...settings, work: 50 } });
    expect(state.targetMs).toBe(before);
  });
});

describe('mode switching preserves both timers', () => {
  it('switching modes does not stop or reset a running tracker', () => {
    let state = createTimersState(settings);
    state = timersReducer(state, { type: 'START', now: T0 });

    // Look at Pomodoro for two minutes, then come back.
    state = timersReducer(state, { type: 'SET_MODE', mode: MODES.POMODORO });
    state = timersReducer(state, { type: 'SET_MODE', mode: MODES.TRACKER });

    const tracker = state[MODES.TRACKER];
    expect(tracker.running).toBe(true);
    expect(tracker.startedAt).toBe(T0);
    // The stopwatch kept counting across the detour rather than resetting to zero.
    expect(elapsedMs(tracker, T0 + 120_000)).toBe(120_000);
  });

  it('switching modes does not reset an in-progress Pomodoro phase', () => {
    let state = createTimersState(settings, MODES.POMODORO);
    state = timersReducer(state, { type: 'START', now: T0 });

    state = timersReducer(state, { type: 'SET_MODE', mode: MODES.TRACKER });
    state = timersReducer(state, { type: 'SET_MODE', mode: MODES.POMODORO });

    const pomodoro = state[MODES.POMODORO];
    expect(pomodoro.running).toBe(true);
    expect(remainingMs(pomodoro, T0 + 5 * MIN)).toBe(20 * MIN);
  });

  it('preserves the completed-Pomodoro count across a mode switch', () => {
    let state = createTimersState(settings, MODES.POMODORO);
    for (let i = 0; i < 3; i += 1) {
      state = timersReducer(state, { type: 'ADVANCE', now: T0, settings });
    }
    expect(state[MODES.POMODORO].completedPomodoros).toBe(2);

    state = timersReducer(state, { type: 'SET_MODE', mode: MODES.TRACKER });
    state = timersReducer(state, { type: 'SET_MODE', mode: MODES.POMODORO });

    expect(state[MODES.POMODORO].completedPomodoros).toBe(2);
  });

  it('keeps both timers running at once', () => {
    let state = createTimersState(settings);
    state = timersReducer(state, { type: 'START', now: T0 }); // tracker
    state = timersReducer(state, { type: 'SET_MODE', mode: MODES.POMODORO });
    state = timersReducer(state, { type: 'START', now: T0 + 1_000 }); // pomodoro

    expect(anyRunning(state)).toBe(true);
    expect(state[MODES.TRACKER].running).toBe(true);
    expect(state[MODES.POMODORO].running).toBe(true);
  });

  it('applies an untargeted action to the visible mode only', () => {
    let state = createTimersState(settings);
    state = timersReducer(state, { type: 'START', now: T0 });

    expect(state[MODES.TRACKER].running).toBe(true);
    expect(state[MODES.POMODORO].running).toBe(false);
  });

  it('can target the hidden mode explicitly', () => {
    let state = createTimersState(settings); // showing tracker
    state = timersReducer(state, { type: 'START', now: T0, mode: MODES.POMODORO });

    expect(state[MODES.POMODORO].running).toBe(true);
    expect(state[MODES.TRACKER].running).toBe(false);
    expect(state.mode).toBe(MODES.TRACKER);
  });

  it('is a no-op when the mode is unchanged', () => {
    const state = createTimersState(settings);
    expect(timersReducer(state, { type: 'SET_MODE', mode: MODES.TRACKER })).toBe(state);
  });

  it('preserves referential equality when a delegated action changes nothing', () => {
    const state = createTimersState(settings);
    // PAUSE on an already-paused timer is a no-op, so React can skip the re-render.
    expect(timersReducer(state, { type: 'PAUSE', now: T0 })).toBe(state);
  });

  it('re-targets both timers when durations change', () => {
    let state = createTimersState(settings);
    state = timersReducer(state, {
      type: 'SYNC_SETTINGS',
      settings: { ...settings, work: 50 },
    });
    expect(state[MODES.POMODORO].targetMs).toBe(50 * MIN);
  });

  it('advances the Pomodoro cycle while the Tracker is on screen', () => {
    let state = createTimersState(settings); // showing tracker
    state = timersReducer(state, {
      type: 'ADVANCE',
      now: T0,
      settings,
      mode: MODES.POMODORO,
      autoStart: true,
    });

    expect(state[MODES.POMODORO].phase).toBe(PHASES.SHORT_BREAK);
    expect(state[MODES.POMODORO].running).toBe(true);
    expect(state.mode).toBe(MODES.TRACKER); // the view did not jump
  });

  it('reports which timer is active', () => {
    let state = createTimersState(settings);
    expect(activeTimer(state).mode).toBe(MODES.TRACKER);
    state = timersReducer(state, { type: 'SET_MODE', mode: MODES.POMODORO });
    expect(activeTimer(state).mode).toBe(MODES.POMODORO);
  });

  it('anyRunning is false when both are idle', () => {
    expect(anyRunning(createTimersState(settings))).toBe(false);
  });
});

describe('RESET_PHASE and CLEAR', () => {
  it('RESET_PHASE restarts the phase without changing which phase it is', () => {
    let state = { ...createInitialState(MODES.POMODORO, settings), phase: PHASES.SHORT_BREAK };
    state = timerReducer(state, { type: 'START', now: T0 });
    state = timerReducer(state, { type: 'RESET_PHASE', settings });

    expect(state.phase).toBe(PHASES.SHORT_BREAK);
    expect(state.running).toBe(false);
    expect(state.accumulatedMs).toBe(0);
    expect(state.targetMs).toBe(5 * MIN);
  });

  it('CLEAR zeroes tracker time', () => {
    let state = timerReducer(createInitialState(MODES.TRACKER, settings), {
      type: 'START',
      now: T0,
    });
    state = timerReducer(state, { type: 'PAUSE', now: T0 + 60_000 });
    state = timerReducer(state, { type: 'CLEAR' });
    expect(elapsedMs(state, T0 + 120_000)).toBe(0);
  });
});

describe('progress', () => {
  it('runs 0 to 1 across a phase and clamps at the end', () => {
    const state = { ...createInitialState(MODES.POMODORO, settings), running: true, startedAt: T0 };
    expect(progress(state, T0)).toBe(0);
    expect(progress(state, T0 + 12.5 * MIN)).toBeCloseTo(0.5);
    expect(progress(state, T0 + 25 * MIN)).toBe(1);
    expect(progress(state, T0 + 90 * MIN)).toBe(1);
  });

  it('is zero in tracker mode, which has no target', () => {
    const state = { ...createInitialState(MODES.TRACKER, settings), running: true, startedAt: T0 };
    expect(progress(state, T0 + 60_000)).toBe(0);
  });
});

describe('isBreakPhase', () => {
  it('classifies phases', () => {
    expect(isBreakPhase(PHASES.WORK)).toBe(false);
    expect(isBreakPhase(PHASES.SHORT_BREAK)).toBe(true);
    expect(isBreakPhase(PHASES.LONG_BREAK)).toBe(true);
  });
});

describe('unknown actions', () => {
  it('returns the same state reference', () => {
    const state = createInitialState(MODES.TRACKER, settings);
    expect(timerReducer(state, { type: 'NOT_A_REAL_ACTION' })).toBe(state);
  });
});
