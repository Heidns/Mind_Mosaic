import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DayWall } from './DayWall';
import { MODES } from '../../hooks/timerReducer';

const tracker = (seconds) => ({
  state: { mode: MODES.TRACKER, targetMs: 0 },
  seconds,
  progress: 0,
  isBreak: false,
});
const session = (docId, daysAgo, minutes) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return { docId, date: date.toISOString(), duration: minutes * 60, subject: 'Physics', name: docId };
};
const wall = (props) =>
  render(<DayWall timer={tracker(0)} subject="" sessions={[]} {...props} />).container;

it('lays one tile for each whole minute', () => {
  const container = wall({ timer: tracker(3 * 60 + 20) });
  expect(container.querySelectorAll('.wall-minute')).toHaveLength(3);
  expect(screen.getByRole('img', { name: /3 minutes laid in the current session/i })).toBeInTheDocument();
});

it('keeps going past an hour', () => {
  expect(wall({ timer: tracker(75 * 60) }).querySelectorAll('.wall-minute')).toHaveLength(75);
});

it('finishes a countdown with every tile laid', () => {
  const timer = {
    state: { mode: MODES.POMODORO, targetMs: 25 * 60000 },
    seconds: 0,
    progress: 1,
    isBreak: false,
  };
  expect(wall({ timer }).querySelectorAll('.wall-minute')).toHaveLength(25);
});

it('rests on the sessions finished today, and only those', () => {
  const container = wall({
    sessions: [session('b', 0, 30), session('a', 0, 20), session('old', 1, 60)],
  });
  expect(container.querySelectorAll('.wall-tile')).toHaveLength(2);
  expect(screen.getByText('Today: 50m in 2 sessions.')).toBeInTheDocument();
});
