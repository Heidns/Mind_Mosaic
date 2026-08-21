import { dayKey, toMinutes } from './formatTime';
import { getSubjectHex } from './colors';

/**
 * Session aggregation.
 *
 * Pure functions over the session array — no React, no Firestore — so they unit-test directly and
 * can later be moved server-side without change.
 *
 * The app has always captured duration, subject, focus rating, type, and timestamp for every
 * session and never aggregated any of it. This module is where that data finally gets used.
 */

/** Sessions are valid for analytics only if they have a parseable date and a positive duration. */
function isUsable(session) {
  return (
    session &&
    typeof session.duration === 'number' &&
    session.duration > 0 &&
    dayKey(session.date) !== null
  );
}

/** Normalize a focus rating. Records written before ratings existed default to 'high'. */
function focusOf(session) {
  return session.focusLevel === 'low' ? 'low' : 'high';
}

/** A list of the last `days` day-keys, oldest first, including today. */
export function recentDayKeys(days, today = new Date()) {
  const keys = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    keys.push(dayKey(d.toISOString()));
  }
  return keys;
}

/** Group sessions by local day. */
export function groupByDay(sessions) {
  const map = new Map();
  for (const session of sessions) {
    if (!isUsable(session)) continue;
    const key = dayKey(session.date);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(session);
  }
  return map;
}

/**
 * Focus minutes per day over a trailing window, with empty days filled in as zero — a bar chart
 * with gaps silently misrepresents a break in the habit as a shorter window.
 */
export function dailyTotals(sessions, days = 14, today = new Date()) {
  const byDay = groupByDay(sessions);

  return recentDayKeys(days, today).map((key) => {
    const daySessions = byDay.get(key) || [];
    const seconds = daySessions.reduce((sum, s) => sum + s.duration, 0);
    return {
      key,
      label: new Date(`${key}T00:00:00`).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      minutes: toMinutes(seconds),
      sessions: daySessions.length,
      highFocus: daySessions.filter((s) => focusOf(s) === 'high').length,
      lowFocus: daySessions.filter((s) => focusOf(s) === 'low').length,
    };
  });
}

/** Total minutes per subject, largest first. */
export function subjectBreakdown(sessions, topN = 8) {
  const totals = new Map();

  for (const session of sessions) {
    if (!isUsable(session)) continue;
    const subject = session.subject || 'General';
    const current = totals.get(subject) || { subject, seconds: 0, count: 0 };
    current.seconds += session.duration;
    current.count += 1;
    totals.set(subject, current);
  }

  const rows = [...totals.values()]
    .map((row) => ({
      subject: row.subject,
      minutes: toMinutes(row.seconds),
      count: row.count,
      hex: getSubjectHex(row.subject),
    }))
    .sort((a, b) => b.minutes - a.minutes);

  if (rows.length <= topN) return rows;

  // Roll the tail into "Other" rather than truncating — a chart that silently drops categories
  // misstates the totals.
  const head = rows.slice(0, topN);
  const tail = rows.slice(topN);
  head.push({
    subject: 'Other',
    minutes: toMinutes(tail.reduce((sum, r) => sum + r.minutes, 0) * 60),
    count: tail.reduce((sum, r) => sum + r.count, 0),
    hex: '#64748b',
  });
  return head;
}

/** High-focus percentage per day over a trailing window. Days with no sessions yield null. */
export function focusTrend(sessions, days = 14, today = new Date()) {
  const byDay = groupByDay(sessions);

  return recentDayKeys(days, today).map((key) => {
    const daySessions = byDay.get(key) || [];
    const high = daySessions.filter((s) => focusOf(s) === 'high').length;
    return {
      key,
      label: new Date(`${key}T00:00:00`).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      // null (not 0) so the chart draws a gap rather than implying a day of zero-quality focus.
      highFocusRate: daySessions.length === 0 ? null : Math.round((high / daySessions.length) * 100),
      sessions: daySessions.length,
    };
  });
}

/**
 * Current and longest run of consecutive days with at least one session.
 *
 * A streak stays "current" if the most recent active day is today or yesterday — breaking it at
 * midnight would punish someone who simply hasn't started yet today.
 */
export function computeStreak(sessions, today = new Date()) {
  const activeDays = [...groupByDay(sessions).keys()].sort();
  if (activeDays.length === 0) return { current: 0, longest: 0 };

  const asDate = (key) => new Date(`${key}T00:00:00`);
  const dayGap = (a, b) => Math.round((asDate(b) - asDate(a)) / 86_400_000);

  let longest = 1;
  let run = 1;
  for (let i = 1; i < activeDays.length; i += 1) {
    if (dayGap(activeDays[i - 1], activeDays[i]) === 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }

  const todayKey = dayKey(today.toISOString());
  const lastActive = activeDays[activeDays.length - 1];
  const sinceLast = dayGap(lastActive, todayKey);

  let current = 0;
  if (sinceLast === 0 || sinceLast === 1) {
    current = 1;
    for (let i = activeDays.length - 1; i > 0; i -= 1) {
      if (dayGap(activeDays[i - 1], activeDays[i]) === 1) current += 1;
      else break;
    }
  }

  return { current, longest: Math.max(longest, current) };
}

/** Calendar heatmap cells for a trailing window. `level` is 0..4 for color intensity. */
export function heatmapData(sessions, days = 91, today = new Date()) {
  const byDay = groupByDay(sessions);
  const cells = recentDayKeys(days, today).map((key) => {
    const seconds = (byDay.get(key) || []).reduce((sum, s) => sum + s.duration, 0);
    return { key, minutes: toMinutes(seconds), level: 0 };
  });

  const active = cells.filter((c) => c.minutes > 0).map((c) => c.minutes);
  if (active.length === 0) return cells;

  // Quartile thresholds rather than fixed cutoffs, so the scale adapts to how much this particular
  // user actually does. A fixed "60 min = darkest" scale is meaningless across different users.
  const sorted = [...active].sort((a, b) => a - b);
  const quantile = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
  const t1 = quantile(0.25);
  const t2 = quantile(0.5);
  const t3 = quantile(0.75);

  for (const cell of cells) {
    if (cell.minutes === 0) cell.level = 0;
    else if (cell.minutes <= t1) cell.level = 1;
    else if (cell.minutes <= t2) cell.level = 2;
    else if (cell.minutes <= t3) cell.level = 3;
    else cell.level = 4;
  }

  return cells;
}

/** Headline numbers for the dashboard tiles. */
export function summaryStats(sessions, today = new Date()) {
  const usable = sessions.filter(isUsable);

  if (usable.length === 0) {
    return {
      totalSessions: 0,
      totalMinutes: 0,
      averageMinutes: 0,
      highFocusRate: null,
      todayMinutes: 0,
      streak: { current: 0, longest: 0 },
      bestDay: null,
    };
  }

  const totalSeconds = usable.reduce((sum, s) => sum + s.duration, 0);
  const highCount = usable.filter((s) => focusOf(s) === 'high').length;
  const byDay = groupByDay(usable);
  const todayKey = dayKey(today.toISOString());

  let bestDay = null;
  for (const [key, daySessions] of byDay) {
    const minutes = toMinutes(daySessions.reduce((sum, s) => sum + s.duration, 0));
    if (!bestDay || minutes > bestDay.minutes) bestDay = { key, minutes };
  }

  return {
    totalSessions: usable.length,
    totalMinutes: toMinutes(totalSeconds),
    averageMinutes: toMinutes(totalSeconds / usable.length),
    highFocusRate: Math.round((highCount / usable.length) * 100),
    todayMinutes: toMinutes(
      (byDay.get(todayKey) || []).reduce((sum, s) => sum + s.duration, 0)
    ),
    streak: computeStreak(usable, today),
    bestDay,
  };
}
