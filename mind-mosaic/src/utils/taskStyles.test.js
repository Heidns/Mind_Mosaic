import { describe, it, expect } from 'vitest';
import { getTagStyle, getPriorityStyle, filterTasks, emptyMessage } from './taskStyles';

const task = (over = {}) => ({
  docId: 'x',
  text: 'Task',
  tag: 'none',
  priority: 'medium',
  done: false,
  ...over,
});

describe('getTagStyle', () => {
  it('renders no badge for an untagged task', () => {
    expect(getTagStyle('none', true)).toBeNull();
    expect(getTagStyle(undefined, true)).toBeNull();
    expect(getTagStyle('nonsense', true)).toBeNull();
  });

  it('picks a readable variant per theme', () => {
    // The source design assumed one light background; pastels on a dark surface are unreadable.
    expect(getTagStyle('work', true).className).toContain('bg-sky-900');
    expect(getTagStyle('work', false).className).toContain('bg-sky-100');
  });

  it('labels every supported tag', () => {
    expect(getTagStyle('work', true).label).toBe('Work');
    expect(getTagStyle('personal', true).label).toBe('Personal');
    expect(getTagStyle('urgent', true).label).toBe('Urgent');
  });
});

describe('getPriorityStyle', () => {
  it('falls back to medium for an unknown priority', () => {
    expect(getPriorityStyle('nonsense', true).label).toBe('Medium');
    expect(getPriorityStyle(undefined, true).label).toBe('Medium');
  });

  it('gives each priority its own left border', () => {
    expect(getPriorityStyle('high', true).bar).toContain('red');
    expect(getPriorityStyle('medium', true).bar).toContain('amber');
    expect(getPriorityStyle('low', true).bar).toContain('emerald');
  });
});

describe('filterTasks', () => {
  const tasks = [
    task({ docId: '1', done: false, priority: 'high' }),
    task({ docId: '2', done: true, priority: 'low' }),
    task({ docId: '3', done: false, priority: 'medium' }),
  ];

  it('returns everything for "all" and anything unrecognised', () => {
    expect(filterTasks(tasks, 'all')).toHaveLength(3);
    expect(filterTasks(tasks, 'nonsense')).toHaveLength(3);
  });

  it('splits active from completed', () => {
    expect(filterTasks(tasks, 'active').map((t) => t.docId)).toEqual(['1', '3']);
    expect(filterTasks(tasks, 'done').map((t) => t.docId)).toEqual(['2']);
  });

  it('filters by high priority regardless of completion', () => {
    expect(filterTasks(tasks, 'high').map((t) => t.docId)).toEqual(['1']);
  });
});

describe('emptyMessage', () => {
  it('distinguishes an empty list from an empty filter result', () => {
    expect(emptyMessage('all', 0)).toMatch(/quiet/i);
    expect(emptyMessage('done', 5)).toMatch(/no completed/i);
    expect(emptyMessage('high', 5)).toMatch(/no high priority/i);
    expect(emptyMessage('active', 5)).toMatch(/everything is done/i);
  });

  it('prefers the no-tasks-at-all message over any filter message', () => {
    expect(emptyMessage('high', 0)).toMatch(/quiet/i);
  });
});
