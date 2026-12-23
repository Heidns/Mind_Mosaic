import { useMemo, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { TaskItem } from './TaskItem';
import { PlusIcon } from '../Icons';
import { formatDuration } from '../../utils/formatTime';
import {
  TAG_OPTIONS,
  PRIORITY_OPTIONS,
  TASK_FILTERS,
  filterTasks,
  emptyMessage,
} from '../../utils/taskStyles';

/**
 * Task list, ported from the standalone TaskDen prototype.
 *
 * Uses the app's theme tokens, and is backed by Firestore (or localStorage for guests).
 */
export function TaskPanel({ tasks, loading, stats, activeTask, actions }) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const [tag, setTag] = useState('none');
  const [priority, setPriority] = useState('medium');
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(false);
  const headingRef = useRef(null);

  // The pressed button disappears with its task, which would drop keyboard focus to the page body.
  const removeAndKeepFocus = (task) => {
    actions.remove(task);
    headingRef.current?.focus();
  };
  const clearAndKeepFocus = () => {
    actions.clearCompleted();
    headingRef.current?.focus();
  };

  const visible = useMemo(() => filterTasks(tasks, filter), [tasks, filter]);

  const submit = (event) => {
    event.preventDefault();
    if (!text.trim()) {
      setError(true);
      setTimeout(() => setError(false), 2000);
      return;
    }
    actions.add({ text, tag, priority });
    setText('');
    setTag('none');
    setPriority('medium');
  };

  const selectClass = `rounded-lg border px-2.5 py-2 text-sm ${theme.inputSolid} ${theme.border} ${theme.textPrimary} focus:outline-none focus:ring-2 focus:ring-indigo-500`;

  return (
    <section
      className="w-full px-4 py-7 sm:px-8"
      aria-label="Tasks"
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className={`mb-4 text-4xl font-semibold ${theme.textPrimary}`}
      >
        Tasks
      </h2>

      {/* Progress */}
      <div className="mb-6">
        <div className={`mb-2 flex justify-between gap-3 text-base ${theme.textSecondary}`}>
          <span>
            {`${stats.done} of ${stats.total} done`}
            {stats.focusSeconds > 0 && ` · ${formatDuration(stats.focusSeconds)} of focus`}
          </span>
          <span className="tabular-nums">{stats.percent}%</span>
        </div>
        <div
          className={`h-3 overflow-hidden rounded-sm ${theme.chip}`}
          role="progressbar"
          aria-valuenow={stats.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tasks completed"
        >
          <div
            className="h-full origin-left bg-indigo-500 transition-transform duration-500"
            style={{ transform: `scaleX(${stats.percent / 100})` }}
          />
        </div>
      </div>

      {/* Composer */}
      <form onSubmit={submit} className="mb-5">
        <div className="mb-2 flex gap-2">
          <label htmlFor="task-text" className="sr-only-text">
            What needs to be done?
          </label>
          <input
            id="task-text"
            type="text"
            autoComplete="off"
            maxLength={120}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What needs to be done?"
            aria-invalid={error}
            className={`min-w-0 flex-1 rounded-lg border p-3 text-base ${theme.input} ${
              error ? 'border-red-500' : theme.border
            } ${theme.textPrimary} ${theme.placeholder} focus:outline-none focus:ring-2 focus:ring-indigo-500`}
          />
          <button
            type="submit"
            className="flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-5 text-base font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <PlusIcon />
            Add
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="task-tag" className="sr-only-text">
            Tag
          </label>
          <select
            id="task-tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className={selectClass}
          >
            {TAG_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <label htmlFor="task-priority" className="sr-only-text">
            Priority
          </label>
          <select
            id="task-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className={selectClass}
          >
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          {error && (
            <span role="alert" className={`ml-auto text-sm ${theme.danger}`}>
              Task cannot be empty
            </span>
          )}
        </div>
      </form>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TASK_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            aria-pressed={filter === f.value}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
              filter === f.value
                ? theme.selected
                : `${theme.chip} ${theme.textSecondary} ${theme.hoverSurface}`
            }`}
          >
            {f.label}
          </button>
        ))}
        {stats.done > 0 && (
          <button
            type="button"
            onClick={clearAndKeepFocus}
            className={`ml-auto rounded-md px-3 py-2 text-sm transition-colors ${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`}
          >
            Clear completed
          </button>
        )}
      </div>

      {/* List */}
      {loading ? (
        <p className={`py-6 text-center text-sm ${theme.textMuted}`}>Loading your tasks…</p>
      ) : visible.length === 0 ? (
        <div className="py-8">
          <p className={`text-lg ${theme.textMuted}`}>{emptyMessage(filter, tasks.length)}</p>
        </div>
      ) : (
        <ul>
          {visible.map((task) => (
            <TaskItem
              key={task.docId}
              task={task}
              isActive={activeTask?.docId === task.docId}
              onToggle={actions.toggle}
              onEdit={actions.edit}
              onDelete={removeAndKeepFocus}
              onSetActive={actions.setActive}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
