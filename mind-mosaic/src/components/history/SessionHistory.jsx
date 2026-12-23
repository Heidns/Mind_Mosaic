import { useMemo, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { SessionItem } from './SessionItem';
import { SearchIcon, HighFocusIcon, LowFocusIcon } from '../Icons';
import { dayKey, formatDuration } from '../../utils/formatTime';

function dayName(date) {
  const key = dayKey(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (key === dayKey(today.toISOString())) return 'Today';
  if (key === dayKey(yesterday.toISOString())) return 'Yesterday';
  const day = new Date(date);
  if (Number.isNaN(day.getTime())) return 'No date';
  return day.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: day.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
}

export function SessionHistory({
  sessions,
  loading,
  hasMore,
  loadingMore,
  onLoadMore,
  onEdit,
  onDelete,
}) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [focusFilter, setFocusFilter] = useState('all');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return sessions.filter((session) => {
      const matchesText =
        !needle ||
        (session.name || '').toLowerCase().includes(needle) ||
        (session.subject || '').toLowerCase().includes(needle);

      // Records written before ratings existed are treated as high-focus, matching how they display.
      const focus = session.focusLevel === 'low' ? 'low' : 'high';
      return matchesText && (focusFilter === 'all' || focus === focusFilter);
    });
  }, [sessions, query, focusFilter]);

  const totalSeconds = useMemo(
    () => filtered.reduce((sum, s) => sum + (s.duration || 0), 0),
    [filtered]
  );

  const days = useMemo(() => {
    const groups = [];
    for (const session of filtered) {
      const key = dayKey(session.date);
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.sessions.push(session);
      else groups.push({ key, name: dayName(session.date), sessions: [session] });
    }
    return groups;
  }, [filtered]);
  const longest = Math.max(1, ...filtered.map((s) => s.duration || 0));

  if (loading) {
    return (
      <section
        className="w-full px-4 py-7 sm:px-8"
      >
        <p className={`text-base ${theme.textSecondary}`}>Loading your sessions…</p>
      </section>
    );
  }

  // A new user previously saw nothing here at all, which read as a missing feature rather than an
  // empty one. Say what this panel is and what will fill it.
  if (sessions.length === 0) {
    return (
      <section
        className="w-full px-4 py-7 sm:px-8"
        aria-label="Session history"
      >
        <h2 className={`mb-3 text-4xl font-semibold ${theme.textPrimary}`}>Session History</h2>
        <p className={`text-lg ${theme.textSecondary}`}>
          Finish a session and it lands here — searchable, filterable by focus level, and editable.
        </p>
      </section>
    );
  }

  const filterButton = (value, label, Icon) => {
    const active = focusFilter === value;
    return (
      <button
        key={value}
        type="button"
        onClick={() => setFocusFilter(value)}
        aria-pressed={active}
        className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
          active ? theme.selected : `${theme.chip} ${theme.textSecondary} ${theme.hoverSurface}`
        }`}
      >
        {Icon && <Icon />}
        {label}
      </button>
    );
  };

  return (
    <section
      className="w-full px-4 py-7 sm:px-8"
      aria-label="Session history"
    >
      <h2 className={`mb-4 text-4xl font-semibold ${theme.textPrimary}`}>Session History</h2>

      <div className="relative mb-4">
        <label htmlFor="session-search" className="sr-only-text">
          Search sessions
        </label>
        <input
          id="session-search"
          type="search"
          autoComplete="off"
          placeholder="Find a session by name or subject…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`w-full rounded-lg border p-3 pl-10 ${theme.input} ${theme.border} ${theme.textPrimary} ${theme.placeholder} focus:outline-none focus:ring-2 focus:ring-indigo-500`}
        />
        <span
          className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${theme.textMuted}`}
        >
          <SearchIcon />
        </span>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {filterButton('all', 'All', null)}
        {filterButton('high', 'High Focus', HighFocusIcon)}
        {filterButton('low', 'Low Focus', LowFocusIcon)}
      </div>

      <p className={`text-base ${theme.textSecondary}`}>
        {filtered.length} session{filtered.length === 1 ? '' : 's'} ·{' '}
        {formatDuration(totalSeconds)} total
      </p>

      {filtered.length === 0 ? (
        <p className={`py-6 text-center text-sm ${theme.textMuted}`}>
          No sessions match those filters.
        </p>
      ) : (
        days.map((day) => (
          <div key={`${day.key}-${day.sessions[0].docId}`} className="mt-7">
            <h3 className={`mb-1 text-lg font-semibold ${theme.textPrimary}`}>{day.name}</h3>
            <ul>
              {day.sessions.map((session) => (
                <SessionItem
                  key={session.docId}
                  session={session}
                  share={(session.duration || 0) / longest}
                  onSave={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </ul>
          </div>
        ))
      )}

      {hasMore && !query && focusFilter === 'all' && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loadingMore}
          className={`mt-6 w-full rounded-lg border py-3 text-base font-semibold transition-colors ${theme.border} ${theme.textSecondary} ${theme.hoverSurface} disabled:opacity-50`}
        >
          {loadingMore ? 'Loading…' : 'Load older sessions'}
        </button>
      )}
    </section>
  );
}
