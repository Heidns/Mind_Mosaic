/**
 * Tag and priority styling.
 *
 * Complete Tailwind class strings only — nothing is assembled from fragments at runtime, since
 * Tailwind generates CSS by scanning source for whole class names. Two variants per token because
 * the source design assumed a single light background, whereas Mind Mosaic has three dark themes
 * and one light one; the muted pastels it used are unreadable on a dark surface.
 */

const TAG_STYLES = {
  work: {
    dark: 'bg-sky-900 text-sky-200',
    light: 'bg-sky-100 text-sky-800',
    label: 'Work',
  },
  personal: {
    dark: 'bg-violet-900 text-violet-200',
    light: 'bg-violet-100 text-violet-800',
    label: 'Personal',
  },
  urgent: {
    dark: 'bg-rose-900 text-rose-200',
    light: 'bg-rose-100 text-rose-800',
    label: 'Urgent',
  },
};

const PRIORITY_STYLES = {
  high: {
    dark: 'bg-red-900 text-red-200',
    light: 'bg-red-100 text-red-800',
    bar: 'border-l-red-500',
    label: 'High',
  },
  medium: {
    dark: 'bg-amber-900 text-amber-200',
    light: 'bg-amber-100 text-amber-800',
    bar: 'border-l-amber-500',
    label: 'Medium',
  },
  low: {
    dark: 'bg-emerald-900 text-emerald-200',
    light: 'bg-emerald-100 text-emerald-800',
    bar: 'border-l-emerald-500',
    label: 'Low',
  },
};

export function getTagStyle(tag, isDark) {
  const style = TAG_STYLES[tag];
  if (!style) return null; // 'none' and anything unrecognised render no badge at all
  return { className: isDark ? style.dark : style.light, label: style.label };
}

export function getPriorityStyle(priority, isDark) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
  return { className: isDark ? style.dark : style.light, bar: style.bar, label: style.label };
}

export const TAG_OPTIONS = [
  { value: 'none', label: 'No tag' },
  { value: 'work', label: 'Work' },
  { value: 'personal', label: 'Personal' },
  { value: 'urgent', label: 'Urgent' },
];

export const PRIORITY_OPTIONS = [
  { value: 'medium', label: 'Medium priority' },
  { value: 'high', label: 'High priority' },
  { value: 'low', label: 'Low priority' },
];

export const TASK_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'done', label: 'Completed' },
  { value: 'high', label: 'High priority' },
];

/** Apply a filter to the task list. */
export function filterTasks(tasks, filter) {
  switch (filter) {
    case 'active':
      return tasks.filter((t) => !t.done);
    case 'done':
      return tasks.filter((t) => t.done);
    case 'high':
      return tasks.filter((t) => t.priority === 'high');
    default:
      return tasks;
  }
}

/** The message shown when a filter yields nothing. */
export function emptyMessage(filter, totalTasks) {
  if (totalTasks === 0) return 'Your den is quiet — add a task to get started.';
  switch (filter) {
    case 'done':
      return 'No completed tasks yet.';
    case 'high':
      return 'No high priority tasks.';
    case 'active':
      return 'Everything is done. Nice.';
    default:
      return 'Nothing to show here.';
  }
}
