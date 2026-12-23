import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { MODES, useTimer } from './useTimer';

const settings = { work: 25, shortBreak: 5, longBreak: 15, longBreakInterval: 4 };

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** Every value the screen was asked to draw, including ones replaced within a frame. */
function setup() {
  const drawn = [];
  const { result } = renderHook(() => {
    const timer = useTimer({ settings, onPhaseEnd: vi.fn() });
    drawn.push({ seconds: timer.seconds, progress: timer.progress });
    return timer;
  });
  const during = (fn) => {
    drawn.length = 0;
    act(fn);
    return [...drawn];
  };
  return { result, during };
}

it('never draws more time than the phase has when started after sitting idle', () => {
  const { result, during } = setup();
  act(() => result.current.actions.setMode(MODES.POMODORO));
  act(() => vi.advanceTimersByTime(90_000));

  for (const frame of during(() => result.current.actions.start())) {
    expect(frame).toEqual({ seconds: 1500, progress: 0 });
  }
});

it('resumes from exactly where it was paused', () => {
  const { result, during } = setup();
  act(() => result.current.actions.setMode(MODES.POMODORO));
  act(() => result.current.actions.start());
  act(() => vi.advanceTimersByTime(60_000));
  act(() => result.current.actions.pause());
  act(() => vi.advanceTimersByTime(300_000));

  const frames = during(() => result.current.actions.start());
  expect(new Set(frames.map((f) => f.seconds))).toEqual(new Set([1440]));
});

it('goes straight to the full length of the next phase when skipped', () => {
  const { result, during } = setup();
  act(() => result.current.actions.setMode(MODES.POMODORO));
  act(() => result.current.actions.start());
  act(() => vi.advanceTimersByTime(60_000));

  expect(during(() => result.current.actions.skip()).at(-1)).toEqual({ seconds: 300, progress: 0 });
  act(() => vi.advanceTimersByTime(60_000));
  for (const frame of during(() => result.current.actions.start())) {
    expect(frame).toEqual({ seconds: 300, progress: 0 });
  }
});
