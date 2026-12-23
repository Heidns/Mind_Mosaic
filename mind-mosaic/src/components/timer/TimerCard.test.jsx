import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TimerCard } from './TimerCard';
import { ThemeProvider } from '../../context/ThemeContext';
import {
  MODES,
  createTimersState,
  displaySeconds,
  progress as progressOf,
  isBreakPhase,
  timersReducer,
} from '../../hooks/timerReducer';

const settings = { work: 25, shortBreak: 5, longBreak: 15, longBreakInterval: 4 };
const NOW = 1_700_000_000_000;

/** Build the `timer` prop the way useTimer would, without running the hook. */
function buildTimer(timers, now = NOW, actions = {}) {
  const active = timers[timers.mode];
  return {
    state: active,
    timers,
    now,
    seconds: displaySeconds(active, now),
    elapsedSeconds: 0,
    progress: progressOf(active, now),
    isBreak: isBreakPhase(active.phase) && active.mode === MODES.POMODORO,
    actions: {
      start: vi.fn(),
      pause: vi.fn(),
      toggle: vi.fn(),
      setMode: vi.fn(),
      clear: vi.fn(),
      resetPhase: vi.fn(),
      advance: vi.fn(),
      skip: vi.fn(),
      ...actions,
    },
  };
}

function renderCard(timer, overrides = {}) {
  const props = {
    timer,
    sessionName: '',
    subjectTag: '',
    onNameChange: vi.fn(),
    onSubjectChange: vi.fn(),
    onSave: vi.fn(),
    activeTask: null,
    onClearActiveTask: vi.fn(),
    ...overrides,
  };
  render(
    <ThemeProvider themeId="theme-slate">
      <TimerCard {...props} />
    </ThemeProvider>
  );
  return props;
}

describe('visible controls', () => {
  it('drops the hours from a countdown until there are some', () => {
    renderCard(buildTimer(createTimersState(settings, MODES.POMODORO)));
    expect(screen.getByRole('timer')).toHaveTextContent(/^25:00$/);
  });

  it('names the task being worked on, and lets it be cleared', async () => {
    const props = renderCard(buildTimer(createTimersState(settings)), {
      activeTask: { docId: 't1', text: 'Write the report' },
    });

    expect(screen.getByText('Write the report')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /stop working on this task/i }));
    expect(props.onClearActiveTask).toHaveBeenCalled();
  });

  it('shows no "working on" row when no task is selected', () => {
    renderCard(buildTimer(createTimersState(settings)));
    expect(screen.queryByText(/working on/i)).not.toBeInTheDocument();
  });

  it('shows Pomodoro-only controls only in Pomodoro mode', () => {
    renderCard(buildTimer(createTimersState(settings, MODES.TRACKER)));
    expect(screen.queryByRole('button', { name: /skip/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /finish & save/i })).toBeInTheDocument();

    renderCard(buildTimer(createTimersState(settings, MODES.POMODORO)));
    expect(screen.getByRole('button', { name: /skip to break/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /restart this phase/i })).toBeInTheDocument();
  });
});

describe('session details', () => {
  it('shows an example of what goes in the name and topic', () => {
    renderCard(buildTimer(createTimersState(settings)));
    expect(screen.getByRole('textbox', { name: 'Session name' })).toHaveAttribute('placeholder', 'e.g. Essay draft');
    expect(screen.getByRole('textbox', { name: 'Topic' })).toHaveAttribute('placeholder', 'e.g. History');
  });
});

describe('Pomodoro guide', () => {
  const intervals = { work: 50, shortBreak: 10, longBreak: 30, longBreakInterval: 3 };

  it('explains the method with the lengths that are actually set', () => {
    renderCard(buildTimer(createTimersState(settings, MODES.POMODORO)), { intervals });
    expect(screen.getByText('50 min of work, then a 10 min break.')).toBeInTheDocument();
    expect(screen.getByText(/after 3 work sessions, take a longer 30 min break/i)).toBeInTheDocument();
  });

  it('stays out of the Tracker', () => {
    renderCard(buildTimer(createTimersState(settings, MODES.TRACKER)), { intervals });
    expect(screen.queryByText('How Pomodoro works')).not.toBeInTheDocument();
  });
});

describe('mode tabs', () => {
  it('moves between modes with the arrow keys', async () => {
    const setMode = vi.fn();
    renderCard(buildTimer(createTimersState(settings, MODES.TRACKER), NOW, { setMode }));

    screen.getByRole('tab', { name: /tracker/i }).focus();
    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByRole('tab', { name: /pomodoro/i })).toHaveFocus();
    expect(setMode).toHaveBeenCalledWith(MODES.POMODORO);
  });

  it('marks the visible mode as selected', () => {
    renderCard(buildTimer(createTimersState(settings, MODES.TRACKER)));

    expect(screen.getByRole('tab', { name: /tracker/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /pomodoro/i })).toHaveAttribute(
      'aria-selected',
      'false'
    );
  });

  it('surfaces a hidden timer that is still running', () => {
    // Start the Tracker, then switch to Pomodoro: the Tracker keeps counting out of sight.
    let timers = createTimersState(settings, MODES.TRACKER);
    timers = timersReducer(timers, { type: 'START', now: NOW });
    timers = timersReducer(timers, { type: 'SET_MODE', mode: MODES.POMODORO });

    renderCard(buildTimer(timers, NOW + 65_000));

    const trackerTab = screen.getByRole('tab', { name: /tracker/i });
    expect(trackerTab).toHaveTextContent('00:01:05');
    expect(trackerTab).toHaveTextContent(/running in the background/i);
  });

  it('does not clutter the tab of an idle hidden timer', () => {
    renderCard(buildTimer(createTimersState(settings, MODES.TRACKER)));
    expect(screen.getByRole('tab', { name: /pomodoro/i })).not.toHaveTextContent('00:');
  });
});
