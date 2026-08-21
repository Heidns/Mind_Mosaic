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
    onOpenSettings: vi.fn(),
    onOpenTheme: vi.fn(),
    onToggleAnalytics: vi.fn(),
    showAnalytics: false,
    onToggleTasks: vi.fn(),
    showTasks: false,
    onToggleHistory: vi.fn(),
    showHistory: false,
    sessionCount: 0,
    taskStats: { total: 0, done: 0, remaining: 0, percent: 0, focusSeconds: 0 },
    activeTask: null,
    onClearActiveTask: vi.fn(),
    isFullScreen: false,
    onToggleFullScreen: vi.fn(),
    ...overrides,
  };
  render(
    <ThemeProvider themeId="theme-slate">
      <TimerCard {...props} />
    </ThemeProvider>
  );
  return props;
}

/** The element carrying role="timer" sits inside the sizing container. */
function clockContainer() {
  return screen.getByRole('timer').parentElement;
}

describe('clock layout', () => {
  it('does not reserve square space in Tracker mode, where there is no ring', () => {
    renderCard(buildTimer(createTimersState(settings, MODES.TRACKER)));

    // aspect-square forced a 300px-tall box around a single line of text, leaving a large dead
    // gap and pushing the controls below the fold.
    expect(clockContainer().className).not.toContain('aspect-square');
  });

  it('reserves square space in Pomodoro mode, where the ring needs it', () => {
    renderCard(buildTimer(createTimersState(settings, MODES.POMODORO)));
    expect(clockContainer().className).toContain('aspect-square');
  });
});

describe('visible controls', () => {
  it('offers analytics as a labelled control rather than a bare glyph', async () => {
    const props = renderCard(buildTimer(createTimersState(settings)));

    const button = screen.getByRole('button', { name: /^analytics/i });
    expect(button).toBeInTheDocument();

    await userEvent.click(button);
    expect(props.onToggleAnalytics).toHaveBeenCalled();
  });

  it('offers tasks as a labelled control too', async () => {
    const props = renderCard(buildTimer(createTimersState(settings)), {
      taskStats: { total: 3, done: 1, remaining: 2, percent: 33, focusSeconds: 0 },
    });

    const button = screen.getByRole('button', { name: /^tasks/i });
    expect(button).toHaveTextContent('2'); // outstanding count badge

    await userEvent.click(button);
    expect(props.onToggleTasks).toHaveBeenCalled();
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

  it('marks a panel toggle as expanded when its panel is open', () => {
    renderCard(buildTimer(createTimersState(settings)), { showAnalytics: true });

    // The label stays constant; open state is carried by aria-expanded rather than by relabelling,
    // so the accessible name does not change under the user mid-interaction.
    expect(screen.getByRole('button', { name: /^analytics/i })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(screen.getByRole('button', { name: /^tasks/i })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('offers a history toggle so the panel is not a permanent fixture', async () => {
    const props = renderCard(buildTimer(createTimersState(settings)), { sessionCount: 7 });

    const button = screen.getByRole('button', { name: /^history/i });
    expect(button).toHaveAccessibleName(/7 outstanding/i);

    await userEvent.click(button);
    expect(props.onToggleHistory).toHaveBeenCalled();
  });

  it('keeps a count badge out of the button name', () => {
    renderCard(buildTimer(createTimersState(settings)), {
      taskStats: { total: 5, done: 3, remaining: 2, percent: 60, focusSeconds: 0 },
    });

    // Regression guard: the badge used to be glued onto the front, giving "2Tasks".
    expect(screen.getByRole('button', { name: /^tasks/i })).toBeInTheDocument();
  });

  it('gives every icon button a hover tooltip as well as an accessible name', () => {
    renderCard(buildTimer(createTimersState(settings)));

    for (const name of [/change theme/i, /enter fullscreen/i, /timer settings/i]) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('title');
    }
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

describe('mode tabs', () => {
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
