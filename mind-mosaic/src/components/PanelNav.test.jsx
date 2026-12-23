import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PanelNav } from './PanelNav';

const closed = { tasks: false, history: false, analytics: false };

it('toggles each panel from a labelled button', async () => {
  const onToggle = vi.fn();
  render(<PanelNav open={closed} onToggle={onToggle} />);
  for (const name of ['Tasks', 'History', 'Analytics']) {
    await userEvent.click(screen.getByRole('button', { name }));
  }
  expect(onToggle.mock.calls).toEqual([['tasks'], ['history'], ['analytics']]);
});

it('carries the open state in aria-expanded, not in a changing label', () => {
  render(<PanelNav open={{ ...closed, analytics: true }} onToggle={vi.fn()} />);
  expect(screen.getByRole('button', { name: 'Analytics' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Tasks' })).toHaveAttribute('aria-expanded', 'false');
});

it('says how many tasks are left', () => {
  render(<PanelNav open={closed} onToggle={vi.fn()} tasksLeft={2} />);
  expect(screen.getByRole('button', { name: /^tasks.*2 left to do/i })).toBeInTheDocument();
});
