import { dayKey, toMinutes } from './formatTime';
import { computeStreak, groupByDay } from './analytics';

/**
 * Rule-based insights engine.
 *
 * Produces plain-English findings from a user's own session history — no API, no key, no backend,
 * no per-request cost, and fully deterministic. For summarising a few dozen numeric records this
 * beats a language model on every axis that matters here: it is instant, free, offline-capable,
 * and its output is exactly what the rules say it is.
 *
 * Every rule is gated behind a minimum sample size. A "finding" drawn from three sessions is noise
 * dressed as a conclusion, and surfacing it would teach the user to distrust the whole panel.
 */

const MIN_SESSIONS = 8;
const MIN_GROUP = 3;

function focusOf(session) {
  return session.focusLevel === 'low' ? 'low' : 'high';
}

function usable(session) {
  return (
    session &&
    typeof session.duration === 'number' &&
    session.duration > 0 &&
    dayKey(session.date) !== null
  );
}

function highFocusRate(sessions) {
  if (sessions.length === 0) return null;
  return sessions.filter((s) => focusOf(s) === 'high').length / sessions.length;
}

function pct(value) {
  return Math.round(value * 100);
}

/** Time-of-day bucket for a session's start. */
function timeBucket(session) {
  const hour = new Date(session.date).getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  if (hour < 21) return 'evening';
  return 'night';
}

const BUCKET_LABELS = {
  morning: 'in the morning',
  afternoon: 'in the afternoon',
  evening: 'in the evening',
  night: 'late at night',
};

/* ------------------------------------------------------------------ *
 * Rules. Each takes the usable sessions and returns a finding or null.
 * ------------------------------------------------------------------ */

/** Does focus quality vary by time of day? */
function ruleTimeOfDay(sessions) {
  const buckets = new Map();
  for (const session of sessions) {
    const bucket = timeBucket(session);
    if (!buckets.has(bucket)) buckets.set(bucket, []);
    buckets.get(bucket).push(session);
  }

  const rated = [...buckets.entries()]
    .filter(([, group]) => group.length >= MIN_GROUP)
    .map(([bucket, group]) => ({ bucket, rate: highFocusRate(group), count: group.length }))
    .sort((a, b) => b.rate - a.rate);

  if (rated.length < 2) return null;

  const best = rated[0];
  const worst = rated[rated.length - 1];
  const spread = best.rate - worst.rate;

  // Below ~20 points the difference is well within noise for these sample sizes.
  if (spread < 0.2) return null;

  return {
    id: 'time-of-day',
    kind: 'pattern',
    title: 'Your focus depends on when you work',
    detail:
      `You rate ${pct(best.rate)}% of sessions high-focus ${BUCKET_LABELS[best.bucket]}, ` +
      `but only ${pct(worst.rate)}% ${BUCKET_LABELS[worst.bucket]}.`,
    action: `Try moving demanding work ${BUCKET_LABELS[best.bucket]}.`,
    confidence: spread >= 0.35 && best.count >= 6 ? 'high' : 'medium',
    sampleSize: best.count + worst.count,
  };
}

/** Which subjects hold attention, and which don't? */
function ruleSubjectFocus(sessions) {
  const subjects = new Map();
  for (const session of sessions) {
    const subject = session.subject || 'General';
    if (!subjects.has(subject)) subjects.set(subject, []);
    subjects.get(subject).push(session);
  }

  const rated = [...subjects.entries()]
    .filter(([, group]) => group.length >= MIN_GROUP)
    .map(([subject, group]) => ({
      subject,
      rate: highFocusRate(group),
      avgMinutes: toMinutes(group.reduce((sum, s) => sum + s.duration, 0) / group.length),
      count: group.length,
    }))
    .sort((a, b) => b.rate - a.rate);

  if (rated.length < 2) return null;

  const best = rated[0];
  const worst = rated[rated.length - 1];
  if (best.rate - worst.rate < 0.25) return null;

  return {
    id: 'subject-focus',
    kind: 'pattern',
    title: `${worst.subject} is harder to focus on`,
    detail:
      `${best.subject} sessions are rated high-focus ${pct(best.rate)}% of the time, ` +
      `versus ${pct(worst.rate)}% for ${worst.subject}.`,
    action: `Consider shorter intervals for ${worst.subject}, or scheduling it when you're freshest.`,
    confidence: best.count >= 5 && worst.count >= 5 ? 'high' : 'medium',
    sampleSize: best.count + worst.count,
  };
}

/** Do longer sessions actually hold up, or does quality fall off? */
function ruleSessionLength(sessions) {
  const rated = sessions.filter((s) => s.focusLevel);
  if (rated.length < MIN_SESSIONS) return null;

  const sorted = [...rated].sort((a, b) => a.duration - b.duration);
  const mid = Math.floor(sorted.length / 2);
  const shorter = sorted.slice(0, mid);
  const longer = sorted.slice(sorted.length % 2 === 0 ? mid : mid + 1);

  if (shorter.length < MIN_GROUP || longer.length < MIN_GROUP) return null;

  const shortRate = highFocusRate(shorter);
  const longRate = highFocusRate(longer);
  const delta = shortRate - longRate;

  if (Math.abs(delta) < 0.25) return null;

  const shortAvg = toMinutes(shorter.reduce((sum, s) => sum + s.duration, 0) / shorter.length);
  const longAvg = toMinutes(longer.reduce((sum, s) => sum + s.duration, 0) / longer.length);

  return delta > 0
    ? {
        id: 'session-length',
        kind: 'pattern',
        title: 'Shorter sessions work better for you',
        detail:
          `Sessions around ${Math.round(shortAvg)} min are rated high-focus ${pct(shortRate)}% ` +
          `of the time, compared with ${pct(longRate)}% for sessions around ${Math.round(longAvg)} min.`,
        action: 'Try trimming your work interval and taking breaks more often.',
        confidence: 'medium',
        sampleSize: rated.length,
      }
    : {
        id: 'session-length',
        kind: 'strength',
        title: 'You settle into longer sessions',
        detail:
          `Sessions around ${Math.round(longAvg)} min are rated high-focus ${pct(longRate)}% of ` +
          `the time, versus ${pct(shortRate)}% for shorter ones.`,
        action: 'Consider lengthening your work interval — you seem to need the run-up.',
        confidence: 'medium',
        sampleSize: rated.length,
      };
}

/** Consistency: is the habit holding? */
function ruleStreak(sessions, today) {
  const { current, longest } = computeStreak(sessions, today);
  if (current < 2) return null;

  return {
    id: 'streak',
    kind: 'strength',
    title: `${current}-day streak`,
    detail:
      current >= longest
        ? `That's your longest run yet. ${current} days in a row with at least one session.`
        : `Your longest run is ${longest} days — ${longest - current} more to match it.`,
    action: null,
    confidence: 'high',
    sampleSize: sessions.length,
  };
}

/** Is this week ahead of or behind last week? */
function ruleWeekOverWeek(sessions, today) {
  const byDay = groupByDay(sessions);
  const minutesInWindow = (startDaysAgo, endDaysAgo) => {
    let total = 0;
    for (let i = startDaysAgo; i > endDaysAgo; i -= 1) {
      const d = new Date(today);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const day = byDay.get(dayKey(d.toISOString())) || [];
      total += day.reduce((sum, s) => sum + s.duration, 0);
    }
    return toMinutes(total);
  };

  const thisWeek = minutesInWindow(7, -1);
  const lastWeek = minutesInWindow(14, 7);

  // Needs a real baseline; percentage change off a near-zero week is meaningless.
  if (lastWeek < 30) return null;

  const change = (thisWeek - lastWeek) / lastWeek;
  if (Math.abs(change) < 0.2) return null;

  return {
    id: 'week-over-week',
    kind: change > 0 ? 'strength' : 'watch',
    title: change > 0 ? 'You are ahead of last week' : 'You are behind last week',
    detail:
      `${Math.round(thisWeek)} minutes over the last 7 days, versus ${Math.round(lastWeek)} ` +
      `the week before — ${change > 0 ? 'up' : 'down'} ${Math.abs(pct(change))}%.`,
    action: null,
    confidence: 'high',
    sampleSize: sessions.length,
  };
}

/** Does the day of the week matter? */
function ruleBestWeekday(sessions) {
  const days = new Map();
  for (const session of sessions) {
    const weekday = new Date(session.date).getDay();
    if (!days.has(weekday)) days.set(weekday, []);
    days.get(weekday).push(session);
  }

  const rated = [...days.entries()]
    .filter(([, group]) => group.length >= MIN_GROUP)
    .map(([weekday, group]) => ({
      weekday,
      minutes: toMinutes(group.reduce((sum, s) => sum + s.duration, 0) / group.length),
      count: group.length,
    }))
    .sort((a, b) => b.minutes - a.minutes);

  if (rated.length < 3) return null;

  const best = rated[0];
  const worst = rated[rated.length - 1];
  if (best.minutes < worst.minutes * 1.75) return null;

  const name = (weekday) =>
    ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][weekday];

  return {
    id: 'best-weekday',
    kind: 'pattern',
    title: `${name(best.weekday)} is your strongest day`,
    detail:
      `You average ${Math.round(best.minutes)} minutes per session on ${name(best.weekday)}, ` +
      `against ${Math.round(worst.minutes)} on ${name(worst.weekday)}.`,
    action: `Protect ${name(best.weekday)} for your hardest work.`,
    confidence: 'medium',
    sampleSize: best.count + worst.count,
  };
}

const RULES = [
  ruleStreak,
  ruleWeekOverWeek,
  ruleTimeOfDay,
  ruleSubjectFocus,
  ruleSessionLength,
  ruleBestWeekday,
];

const CONFIDENCE_ORDER = { high: 0, medium: 1, low: 2 };

/**
 * Run every rule and return the findings that cleared their gates.
 *
 * @returns {{ findings: Array, ready: boolean, needed: number }} `ready` is false while there is
 *   too little history to say anything honest — the UI shows how many more sessions are needed
 *   rather than inventing an insight.
 */
export function generateInsights(sessions, today = new Date(), limit = 4) {
  const clean = (sessions || []).filter(usable);

  if (clean.length < MIN_SESSIONS) {
    return { findings: [], ready: false, needed: MIN_SESSIONS - clean.length };
  }

  const findings = RULES.map((rule) => {
    try {
      return rule(clean, today);
    } catch (err) {
      // One malformed record must not take down the whole panel.
      console.warn('[Mind Mosaic] Insight rule failed:', err);
      return null;
    }
  })
    .filter(Boolean)
    .sort((a, b) => CONFIDENCE_ORDER[a.confidence] - CONFIDENCE_ORDER[b.confidence]);

  return { findings: findings.slice(0, limit), ready: true, needed: 0 };
}

export const INSIGHTS_MIN_SESSIONS = MIN_SESSIONS;
