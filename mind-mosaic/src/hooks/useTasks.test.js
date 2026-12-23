import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

// services/tasks pulls in Firebase at import time, so it is mocked wholesale. guestStore is left
// real: it only touches localStorage, which jsdom provides, so the guest path is exercised for
// real rather than against a stub.
vi.mock('../services/tasks', () => ({
  subscribeToTasks: vi.fn(() => vi.fn()),
  createTask: vi.fn(async () => 'new-doc'),
  updateTask: vi.fn(async () => {}),
  deleteTask: vi.fn(async () => {}),
  deleteTasks: vi.fn(async () => {}),
  restoreTasks: vi.fn(async () => {}),
  addFocusTime: vi.fn(async () => {}),
  makeTask: ({ text, tag = 'none', priority = 'medium' }) => ({
    id: 1234,
    text,
    tag,
    priority,
    done: false,
    focusSeconds: 0,
    date: new Date('2026-03-15T10:00:00').toISOString(),
    completedAt: null,
  }),
  TASK_PAGE_SIZE: 200,
}));

import { useTasks } from './useTasks';
import * as taskService from '../services/tasks';
import { loadGuestTasks } from '../services/guestStore';

const signedIn = { uid: 'user-1', isAnonymous: false };
const guest = { uid: 'guest-1', isAnonymous: true };

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe('deleting a task — signed in', () => {
  it('passes Firestore a docId string, not the task object', async () => {
    const { result } = renderHook(() => useTasks(signedIn));
    const task = { docId: 'abc123', text: 'Write the report', done: false };

    await act(async () => {
      await result.current.actions.remove(task);
    });

    // The regression: the component passes the whole task, and this used to be forwarded
    // straight through as a Firestore path segment, which throws.
    expect(taskService.deleteTask).toHaveBeenCalledWith('user-1', 'abc123');

    const [, docIdArg] = taskService.deleteTask.mock.calls[0];
    expect(typeof docIdArg).toBe('string');
  });

  it('reports a real failure to the user', async () => {
    taskService.deleteTask.mockRejectedValueOnce(new Error('permission-denied'));
    const onError = vi.fn();
    const { result } = renderHook(() => useTasks(signedIn, { onError }));

    await act(async () => {
      await result.current.actions.remove({ docId: 'abc123' });
    });

    expect(onError).toHaveBeenCalledWith(expect.stringMatching(/could not delete/i));
  });

  it('does not report an error when the delete succeeds', async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useTasks(signedIn, { onError }));

    await act(async () => {
      await result.current.actions.remove({ docId: 'abc123' });
    });

    expect(onError).not.toHaveBeenCalled();
  });

  it('ignores a call with no task rather than deleting something arbitrary', async () => {
    const { result } = renderHook(() => useTasks(signedIn));

    await act(async () => {
      await result.current.actions.remove(undefined);
      await result.current.actions.remove({});
    });

    expect(taskService.deleteTask).not.toHaveBeenCalled();
  });
});

describe('deleting a task — guest', () => {
  it('actually removes it from local storage', async () => {
    const { result } = renderHook(() => useTasks(guest));

    await act(async () => {
      await result.current.actions.add({ text: 'Buy milk', tag: 'personal', priority: 'low' });
    });
    await waitFor(() => expect(result.current.tasks).toHaveLength(1));

    const stored = result.current.tasks[0];

    await act(async () => {
      await result.current.actions.remove(stored);
    });

    // Previously this filtered on a docId that could never match, so the task survived and
    // nothing was reported — a silent no-op rather than a visible failure.
    expect(result.current.tasks).toHaveLength(0);
    expect(loadGuestTasks()).toHaveLength(0);
  });

  it('never touches Firestore for a guest', async () => {
    const { result } = renderHook(() => useTasks(guest));

    await act(async () => {
      await result.current.actions.add({ text: 'Local only' });
    });
    await waitFor(() => expect(result.current.tasks).toHaveLength(1));

    await act(async () => {
      await result.current.actions.remove(result.current.tasks[0]);
    });

    expect(taskService.createTask).not.toHaveBeenCalled();
    expect(taskService.deleteTask).not.toHaveBeenCalled();
  });
});

describe('task stats', () => {
  it('summarises an empty list without dividing by zero', () => {
    const { result } = renderHook(() => useTasks(signedIn));
    expect(result.current.stats).toMatchObject({
      total: 0,
      done: 0,
      remaining: 0,
      percent: 0,
      focusSeconds: 0,
    });
  });

  it('counts completion and accumulated focus for a guest', async () => {
    const { result } = renderHook(() => useTasks(guest));

    await act(async () => {
      await result.current.actions.add({ text: 'One' });
      await result.current.actions.add({ text: 'Two' });
    });
    await waitFor(() => expect(result.current.tasks).toHaveLength(2));

    await act(async () => {
      await result.current.actions.toggle(result.current.tasks[0]);
      await result.current.actions.logFocus(result.current.tasks[1].docId, 1800);
    });

    await waitFor(() => {
      expect(result.current.stats.done).toBe(1);
      expect(result.current.stats.remaining).toBe(1);
      expect(result.current.stats.percent).toBe(50);
      expect(result.current.stats.focusSeconds).toBe(1800);
    });
  });
});

describe('subscription lifecycle', () => {
  it('tears the Firestore listener down on unmount', () => {
    const unsubscribe = vi.fn();
    taskService.subscribeToTasks.mockReturnValueOnce(unsubscribe);

    const { unmount } = renderHook(() => useTasks(signedIn));
    expect(taskService.subscribeToTasks).toHaveBeenCalledTimes(1);

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('does not subscribe for a guest', () => {
    renderHook(() => useTasks(guest));
    expect(taskService.subscribeToTasks).not.toHaveBeenCalled();
  });

  it('does not subscribe when signed out', () => {
    renderHook(() => useTasks(null));
    expect(taskService.subscribeToTasks).not.toHaveBeenCalled();
  });
});

describe('undoing a delete', () => {
  it('puts a guest task back under the same id, on screen and in storage', async () => {
    const { result } = renderHook(() => useTasks(guest));
    await act(async () => {
      await result.current.actions.add({ text: 'Keep me', tag: 'none', priority: 'low' });
    });
    const [task] = result.current.tasks;

    await act(async () => {
      await result.current.actions.remove(task);
    });
    expect(loadGuestTasks()).toHaveLength(0);

    await act(async () => {
      await result.current.actions.restore([task]);
      await result.current.actions.restore([task]); // twice must not duplicate
    });
    expect(result.current.tasks).toEqual([task]);
    expect(loadGuestTasks()).toEqual([task]);
  });

  it('restores signed-in tasks through Firestore', async () => {
    const { result } = renderHook(() => useTasks(signedIn));
    const task = { docId: 'abc123', text: 'Write the report', done: true };
    await act(async () => {
      await result.current.actions.restore([task]);
    });
    expect(taskService.restoreTasks).toHaveBeenCalledWith('user-1', [task]);
  });
});
