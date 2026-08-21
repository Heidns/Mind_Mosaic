import { useMemo, useState } from 'react';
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
 * Keeps that design's structure — stat pills, progress bar, priority left-border, tag badges,
 * filter pills — but rebuilt as React over the app's theme tokens rather than a fixed palette, and
 * backed by Firestore (or localStorage for guests) rather than its own storage silo.
 */
export function TaskPanel({ tasks, loading, stats, activeTask, actions }) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const [tag, setTag] = useState('none');
  const [priority, setPriority] = useState('medium');
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(false);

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

  const selectClass = `rounded-lg border px-2.5 py-1.5 text-xs ${theme.inputSolid} ${theme.border} ${theme.textPrimary} focus:outline-none focus:ring-2 focus:ring-indigo-500`;

  return (
    <section
      className={`z-10 mx-auto mt-8 w-full max-w-md rounded-2xl border p-6 shadow-2xl backdrop-blur-sm md:p-8 ${theme.surface} ${theme.border}`}
      aria-label="Tasks"
    >
      <h2 className={`mb-4 text-center text-2xl font-bold ${theme.accent}`}>Tasks</h2>

      {/* Stats */}
      <div className="mb-4 flex flex-wrap justify-center gap-2">
        {[
          ['total', stats.total],
          ['done', stats.done],
          ['remaining', stats.remaining],
        ].map(([label, value]) => (
          <span
            key={label}
            className={`rounded-full px-3 py-1 text-xs ${theme.chip} ${theme.textSecondary}`}
          >
            <strong className={theme.textPrimary}>{value}</strong> {label}
          </span>
        ))}
        {stats.focusSeconds > 0 && (
          <span className={`rounded-full px-3 py-1 text-xs ${theme.chip} ${theme.textSecondary}`}>
            <strong className={theme.textPrimary}>{formatDuration(stats.focusSeconds)}</strong>{' '}
            focused
          </span>
        )}
      </div>

      {/* Progress */}
      <div className="mb-5">
        <div className={`mb-1.5 flex justify-between text-xs ${theme.textMuted}`}>
          <span>Progress</span>
          <span>{stats.percent}%</span>
        </div>
        <div
          className={`h-1.5 overflow-hidden rounded-full ${theme.chip}`}
          role="progressbar"
          aria-valuenow={stats.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tasks completed"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600 transition-all duration-500"
            style={{ width: `${stats.percent}%` }}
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
            maxLength={120}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What needs to be done?"
            aria-invalid={error}
            className={`flex-1 rounded-lg border p-2.5 text-sm ${theme.input} ${
              error ? 'border-red-500' : theme.border
            } ${theme.textPrimary} ${theme.placeholder} focus:outline-none focus:ring-2 focus:ring-indigo-500`}
          />
          <button
            type="submit"
            className="flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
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
            <span role="alert" className="ml-auto text-xs text-red-400">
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
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === f.value
                ? 'bg-indigo-600 text-white'
                : `${theme.chip} ${theme.textSecondary} ${theme.hoverSurface}`
            }`}
          >
            {f.label}
          </button>
        ))}
        {stats.done > 0 && (
          <button
            type="button"
            onClick={actions.clearCompleted}
            className={`ml-auto rounded-full border px-3 py-1 text-xs transition-colors ${theme.border} ${theme.textMuted} hover:border-red-500 hover:bg-red-600 hover:text-white`}
          >
            Clear completed
          </button>
        )}
      </div>

      {/* List */}
      {loading ? (
        <p className={`py-6 text-center text-sm ${theme.textMuted}`}>Loading your tasks…</p>
      ) : visible.length === 0 ? (
        <div className="py-8 text-center">
          <p className={`text-sm ${theme.textMuted}`}>{emptyMessage(filter, tasks.length)}</p>
        </div>
      ) : (
        <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
          {visible.map((task) => (
            <TaskItem
              key={task.docId}
              task={task}
              isActive={activeTask?.docId === task.docId}
              onToggle={actions.toggle}
              onEdit={actions.edit}
              onDelete={actions.remove}
              onSetActive={actions.setActive}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
