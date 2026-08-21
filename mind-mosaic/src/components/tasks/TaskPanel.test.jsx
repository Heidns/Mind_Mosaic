import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskPanel } from './TaskPanel';
import { ThemeProvider } from '../../context/ThemeContext';

const makeTask = (over = {}) => ({
  id: 1,
  docId: 'task-1',
  text: 'Write the report',
  tag: 'work',
  priority: 'high',
  done: false,
  focusSeconds: 0,
  date: new Date().toISOString(),
  ...over,
});

function statsFor(tasks) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  return {
    total,
    done,
    remaining: total - done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    focusSeconds: tasks.reduce((s, t) => s + (t.focusSeconds || 0), 0),
  };
}

function renderPanel(tasks = [], overrides = {}) {
  const actions = {
    add: vi.fn(),
    edit: vi.fn(),
    toggle: vi.fn(),
    remove: vi.fn(),
    clearCompleted: vi.fn(),
    setActive: vi.fn(),
    ...(overrides.actions || {}),
  };
  render(
    <ThemeProvider themeId="theme-slate">
      <TaskPanel
        tasks={tasks}
        loading={overrides.loading ?? false}
        stats={overrides.stats ?? statsFor(tasks)}
        activeTask={overrides.activeTask ?? null}
        actions={actions}
      />
    </ThemeProvider>
  );
  return actions;
}

describe('adding tasks', () => {
  it('adds a task with the chosen tag and priority', async () => {
    const actions = renderPanel();

    await userEvent.type(
      screen.getByRole('textbox', { name: /what needs to be done/i }),
      'Write the report'
    );
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /tag/i }), 'work');
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: /priority/i }),
      'high'
    );
    await userEvent.click(screen.getByRole('button', { name: /add/i }));

    expect(actions.add).toHaveBeenCalledWith({
      text: 'Write the report',
      tag: 'work',
      priority: 'high',
    });
  });

  it('refuses an empty task and says so', async () => {
    const actions = renderPanel();

    await userEvent.click(screen.getByRole('button', { name: /add/i }));

    expect(actions.add).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/cannot be empty/i);
  });

  it('refuses whitespace-only input', async () => {
    const actions = renderPanel();
    await userEvent.type(screen.getByRole('textbox', { name: /what needs/i }), '    ');
    await userEvent.click(screen.getByRole('button', { name: /add/i }));
    expect(actions.add).not.toHaveBeenCalled();
  });

  it('clears the composer after adding', async () => {
    renderPanel();
    const input = screen.getByRole('textbox', { name: /what needs/i });
    await userEvent.type(input, 'Something');
    await userEvent.click(screen.getByRole('button', { name: /add/i }));
    expect(input).toHaveValue('');
  });
});

describe('stats and progress', () => {
  it('reports totals and percentage complete', () => {
    renderPanel([
      makeTask({ docId: 'a', done: true }),
      makeTask({ docId: 'b', done: true }),
      makeTask({ docId: 'c', done: false }),
      makeTask({ docId: 'd', done: false }),
    ]);

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('shows accumulated focus time once a task has any', () => {
    renderPanel([makeTask({ focusSeconds: 3600 })]);
    expect(screen.getByText(/1h focused/i)).toBeInTheDocument();
  });

  it('reports zero percent for an empty list rather than NaN', () => {
    renderPanel([]);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });
});

describe('filtering', () => {
  const tasks = [
    makeTask({ docId: 'a', text: 'Active high', done: false, priority: 'high' }),
    makeTask({ docId: 'b', text: 'Completed one', done: true, priority: 'low' }),
  ];

  it('filters to active, completed and high priority', async () => {
    renderPanel(tasks);

    await userEvent.click(screen.getByRole('button', { name: 'Active' }));
    expect(screen.getByText('Active high')).toBeInTheDocument();
    expect(screen.queryByText('Completed one')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Completed' }));
    expect(screen.getByText('Completed one')).toBeInTheDocument();
    expect(screen.queryByText('Active high')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /high priority/i }));
    expect(screen.getByText('Active high')).toBeInTheDocument();
  });

  it('explains an empty filter result differently from an empty list', async () => {
    renderPanel([makeTask({ done: false })]);
    await userEvent.click(screen.getByRole('button', { name: 'Completed' }));
    expect(screen.getByText(/no completed tasks yet/i)).toBeInTheDocument();

    renderPanel([]);
    expect(screen.getByText(/your den is quiet/i)).toBeInTheDocument();
  });
});

describe('task actions', () => {
  it('toggles a task done', async () => {
    const task = makeTask();
    const actions = renderPanel([task]);

    await userEvent.click(screen.getByRole('checkbox', { name: /mark .* as done/i }));
    expect(actions.toggle).toHaveBeenCalledWith(task);
  });

  it('renders a completed task as checked and struck through', () => {
    renderPanel([makeTask({ done: true })]);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Write the report').className).toContain('line-through');
  });

  it('edits task text inline', async () => {
    const actions = renderPanel([makeTask()]);

    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    const input = screen.getByRole('textbox', { name: /task text/i });
    await userEvent.clear(input);
    await userEvent.type(input, 'Revised text{Enter}');

    expect(actions.edit).toHaveBeenCalledWith('task-1', { text: 'Revised text' });
  });

  it('abandons an edit on Escape', async () => {
    const actions = renderPanel([makeTask()]);

    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    await userEvent.type(screen.getByRole('textbox', { name: /task text/i }), ' more{Escape}');

    expect(actions.edit).not.toHaveBeenCalled();
    expect(screen.getByText('Write the report')).toBeInTheDocument();
  });

  it('deletes a task, passing something the hook can resolve to a docId', async () => {
    const task = makeTask();
    const actions = renderPanel([task]);

    await userEvent.click(screen.getByRole('button', { name: /delete/i }));

    // Asserting only that the callback fired is what let the delete bug through: the component
    // and the hook were each fine in isolation but disagreed on the argument. Pin the shape.
    expect(actions.remove).toHaveBeenCalledWith(task);
    expect(actions.remove.mock.calls[0][0]).toHaveProperty('docId', 'task-1');
  });

  it('offers Clear completed only when something is completed', async () => {
    renderPanel([makeTask({ done: false })]);
    expect(screen.queryByRole('button', { name: /clear completed/i })).not.toBeInTheDocument();

    const actions = renderPanel([makeTask({ done: true })]);
    await userEvent.click(screen.getByRole('button', { name: /clear completed/i }));
    expect(actions.clearCompleted).toHaveBeenCalled();
  });
});

describe('linking a task to the timer', () => {
  it('sets a task as the one being worked on', async () => {
    const task = makeTask();
    const actions = renderPanel([task]);

    await userEvent.click(screen.getByRole('button', { name: /focus on "write the report"/i }));
    expect(actions.setActive).toHaveBeenCalledWith(task);
  });

  it('marks the active task and lets it be unset', async () => {
    const task = makeTask();
    const actions = renderPanel([task], { activeTask: task });

    const item = screen.getByRole('listitem');
    expect(within(item).getByText(/working on this/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /stop focusing/i }));
    expect(actions.setActive).toHaveBeenCalledWith(null);
  });

  it('does not offer to focus on an already completed task', () => {
    renderPanel([makeTask({ done: true })]);
    expect(screen.queryByRole('button', { name: /focus on/i })).not.toBeInTheDocument();
  });
});

describe('loading state', () => {
  it('says it is loading rather than showing an empty list', () => {
    renderPanel([], { loading: true });
    expect(screen.getByText(/loading your tasks/i)).toBeInTheDocument();
    expect(screen.queryByText(/your den is quiet/i)).not.toBeInTheDocument();
  });
});
