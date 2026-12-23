import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  subscribeToTasks,
  createTask,
  updateTask,
  deleteTask,
  deleteTasks,
  restoreTasks,
  addFocusTime,
  makeTask,
} from '../services/tasks';
import {
  loadGuestTasks,
  addGuestTask,
  updateGuestTask,
  deleteGuestTask,
  deleteGuestTasksWhere,
  restoreGuestTasks,
} from '../services/guestStore';

/**
 * Task list, for both signed-in users and guests.
 *
 * Mirrors useSessions: one live Firestore subscription that is actually torn down, with
 * localStorage standing in for guests so their tasks survive a refresh.
 */
export function useTasks(user, { onError } = {}) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const isGuest = Boolean(user?.isAnonymous);
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!uid) {
      setTasks([]);
      setLoading(false);
      return undefined;
    }

    if (isGuest) {
      setTasks(loadGuestTasks());
      setLoading(false);
      return undefined;
    }

    setLoading(true);

    // Returns the unsubscribe callback synchronously, so this actually tears the listener down.
    return subscribeToTasks(uid, {
      onData: (docs) => {
        setTasks(docs);
        setLoading(false);
      },
      onError: (err) => {
        console.error('[Mind Mosaic] Task subscription error:', err);
        onError?.('Could not load your tasks.');
        setLoading(false);
      },
    });
    // `onError` is excluded deliberately: it is a toast callback whose identity changes every
    // render, and including it would re-subscribe constantly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, isGuest]);

  const add = useCallback(
    async ({ text, tag, priority }) => {
      if (!uid || !text.trim()) return;
      const task = makeTask({ text, tag, priority });

      if (isGuest) {
        const stored = addGuestTask(task);
        setTasks((prev) => [stored, ...prev]);
        return;
      }
      try {
        await createTask(uid, task);
      } catch (err) {
        console.error('[Mind Mosaic] Could not create task:', err);
        onError?.('Could not add that task. Check your connection and try again.');
      }
    },
    [uid, isGuest, onError]
  );

  const edit = useCallback(
    async (docId, fields) => {
      if (!uid) return;
      if (isGuest) {
        updateGuestTask(docId, fields);
        setTasks((prev) => prev.map((t) => (t.docId === docId ? { ...t, ...fields } : t)));
        return;
      }
      try {
        await updateTask(uid, docId, fields);
      } catch (err) {
        console.error('[Mind Mosaic] Could not update task:', err);
        onError?.('Could not save that change.');
      }
    },
    [uid, isGuest, onError]
  );

  const toggle = useCallback(
    (task) =>
      edit(task.docId, {
        done: !task.done,
        completedAt: task.done ? null : new Date().toISOString(),
      }),
    [edit]
  );

  /**
   * Delete a task.
   *
   * Takes the task itself, matching `toggle` and `setActive`, so every call site in TaskItem passes
   * the same thing. It previously took a bare docId while the component passed the whole object,
   * which meant Firestore received an object as a path segment and rejected it — and the guest path
   * filtered on a docId that could never match, dropping the delete with no error at all.
   */
  const remove = useCallback(
    async (task) => {
      const docId = task?.docId;
      if (!uid || !docId) return;

      if (isGuest) {
        deleteGuestTask(docId);
        setTasks((prev) => prev.filter((t) => t.docId !== docId));
        return;
      }
      try {
        await deleteTask(uid, docId);
      } catch (err) {
        console.error('[Mind Mosaic] Could not delete task:', err);
        onError?.('Could not delete that task.');
      }
    },
    [uid, isGuest, onError]
  );

  const clearCompleted = useCallback(async () => {
    if (!uid) return;
    const completed = tasks.filter((t) => t.done);
    if (completed.length === 0) return;

    if (isGuest) {
      deleteGuestTasksWhere((t) => t.done);
      setTasks((prev) => prev.filter((t) => !t.done));
      return;
    }
    try {
      await deleteTasks(
        uid,
        completed.map((t) => t.docId)
      );
    } catch (err) {
      console.error('[Mind Mosaic] Could not clear completed tasks:', err);
      onError?.('Could not clear completed tasks.');
    }
  }, [uid, isGuest, tasks, onError]);

  /** Undo for `remove` and `clearCompleted`. */
  const restore = useCallback(
    async (removed) => {
      if (!uid || removed.length === 0) return;
      if (isGuest) {
        restoreGuestTasks(removed);
        setTasks(loadGuestTasks());
        return;
      }
      try {
        await restoreTasks(uid, removed);
      } catch (err) {
        console.error('[Mind Mosaic] Could not restore tasks:', err);
        onError?.('Could not undo that. Check your connection and try again.');
      }
    },
    [uid, isGuest, onError]
  );

  /** Credit a finished focus session to a task. */
  const logFocus = useCallback(
    async (docId, seconds) => {
      if (!uid || !docId || !seconds) return;
      if (isGuest) {
        const task = loadGuestTasks().find((t) => t.docId === docId);
        if (!task) return;
        const total = (task.focusSeconds || 0) + Math.round(seconds);
        updateGuestTask(docId, { focusSeconds: total });
        setTasks((prev) =>
          prev.map((t) => (t.docId === docId ? { ...t, focusSeconds: total } : t))
        );
        return;
      }
      try {
        await addFocusTime(uid, docId, seconds);
      } catch (err) {
        // The session itself is already saved; only the task's running total is affected.
        console.error('[Mind Mosaic] Could not credit focus time to task:', err);
      }
    },
    [uid, isGuest]
  );

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.done).length;
    return {
      total,
      done,
      remaining: total - done,
      percent: total === 0 ? 0 : Math.round((done / total) * 100),
      focusSeconds: tasks.reduce((sum, t) => sum + (t.focusSeconds || 0), 0),
    };
  }, [tasks]);

  return {
    tasks,
    loading,
    stats,
    actions: { add, edit, toggle, remove, clearCompleted, restore, logFocus },
  };
}
