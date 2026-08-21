import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeStreak,
  dailyTotals,
  focusTrend,
  groupByDay,
  heatmapData,
  recentDayKeys,
  subjectBreakdown,
  summaryStats,
} from './analytics';
import { makeSession, makeSessionsOnDay, resetFactoryCounter } from '../test/factories';

// Fixed reference date so streak and window maths are deterministic.
const TODAY = new Date('2026-03-15T12:00:00');

/** Local-midnight ISO for `daysAgo` days before TODAY — avoids UTC drift on window boundaries. */
function daysAgoIso(daysAgo, hour = 10) {
  const d = new Date(TODAY);
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

beforeEach(() => resetFactoryCounter());

describe('recentDayKeys', () => {
  it('returns the window oldest-first, including today', () => {
    const keys = recentDayKeys(3, TODAY);
    expect(keys).toEqual(['2026-03-13', '2026-03-14', '2026-03-15']);
  });
});

describe('groupByDay', () => {
  it('buckets sessions by local calendar day', () => {
    const grouped = groupByDay([
      makeSession({ date: daysAgoIso(0, 9) }),
      makeSession({ date: daysAgoIso(0, 21) }),
      makeSession({ date: daysAgoIso(1, 9) }),
    ]);
    expect(grouped.get('2026-03-15')).toHaveLength(2);
    expect(grouped.get('2026-03-14')).toHaveLength(1);
  });

  it('drops records that cannot contribute — zero duration or unparseable date', () => {
    const grouped = groupByDay([
      makeSession({ duration: 0 }),
      makeSession({ date: 'not-a-date' }),
      makeSession({ duration: -60 }),
    ]);
    expect(grouped.size).toBe(0);
  });
});

describe('dailyTotals', () => {
  it('fills empty days with zero rather than omitting them', () => {
    const rows = dailyTotals([makeSession({ date: daysAgoIso(0) })], 5, TODAY);
    expect(rows).toHaveLength(5);
    expect(rows.filter((r) => r.minutes === 0)).toHaveLength(4);
    expect(rows.at(-1).minutes).toBe(25);
  });

  it('sums multiple sessions on the same day and splits by focus rating', () => {
    const rows = dailyTotals(
      [
        makeSession({ date: daysAgoIso(0, 9), duration: 1500, focusLevel: 'high' }),
        makeSession({ date: daysAgoIso(0, 14), duration: 900, focusLevel: 'low' }),
      ],
      3,
      TODAY
    );
    const today = rows.at(-1);
    expect(today.minutes).toBe(40);
    expect(today.sessions).toBe(2);
    expect(today.highFocus).toBe(1);
    expect(today.lowFocus).toBe(1);
  });
});

describe('subjectBreakdown', () => {
  it('totals per subject, largest first', () => {
    const rows = subjectBreakdown([
      makeSession({ subject: 'Physics', duration: 3000 }),
      makeSession({ subject: 'History', duration: 600 }),
      makeSession({ subject: 'Physics', duration: 600 }),
    ]);
    expect(rows[0]).toMatchObject({ subject: 'Physics', minutes: 60, count: 2 });
    expect(rows[1]).toMatchObject({ subject: 'History', minutes: 10, count: 1 });
  });

  it('labels untagged sessions as General', () => {
    const rows = subjectBreakdown([makeSession({ subject: '' })]);
    expect(rows[0].subject).toBe('General');
  });

  it('rolls the tail into Other instead of dropping categories', () => {
    const sessions = Array.from({ length: 12 }, (_, i) =>
      makeSession({ subject: `Subject ${i}`, duration: (12 - i) * 60 })
    );
    const rows = subjectBreakdown(sessions, 5);

    expect(rows).toHaveLength(6);
    expect(rows.at(-1).subject).toBe('Other');
    expect(rows.at(-1).count).toBe(7);

    // Nothing is lost: the totals still reconcile.
    const charted = rows.reduce((sum, r) => sum + r.minutes, 0);
    const actual = sessions.reduce((sum, s) => sum + s.duration, 0) / 60;
    expect(charted).toBeCloseTo(actual, 1);
  });
});

describe('focusTrend', () => {
  it('returns null (a gap) for days with no sessions, not a misleading zero', () => {
    const rows = focusTrend([makeSession({ date: daysAgoIso(0) })], 3, TODAY);
    expect(rows[0].highFocusRate).toBeNull();
    expect(rows.at(-1).highFocusRate).toBe(100);
  });

  it('computes the high-focus percentage', () => {
    const rows = focusTrend(
      [
        makeSession({ date: daysAgoIso(0, 9), focusLevel: 'high' }),
        makeSession({ date: daysAgoIso(0, 11), focusLevel: 'high' }),
        makeSession({ date: daysAgoIso(0, 13), focusLevel: 'low' }),
        makeSession({ date: daysAgoIso(0, 15), focusLevel: 'low' }),
      ],
      2,
      TODAY
    );
    expect(rows.at(-1).highFocusRate).toBe(50);
  });
});

describe('computeStreak', () => {
  it('is zero with no sessions', () => {
    expect(computeStreak([], TODAY)).toEqual({ current: 0, longest: 0 });
  });

  it('counts consecutive days ending today', () => {
    const sessions = [0, 1, 2].map((d) => makeSession({ date: daysAgoIso(d) }));
    expect(computeStreak(sessions, TODAY).current).toBe(3);
  });

  it('keeps the streak alive if the last session was yesterday', () => {
    const sessions = [1, 2].map((d) => makeSession({ date: daysAgoIso(d) }));
    // Not yet started today — the streak should not be punished for that.
    expect(computeStreak(sessions, TODAY).current).toBe(2);
  });

  it('breaks the streak after a missed day', () => {
    const sessions = [2, 3, 4].map((d) => makeSession({ date: daysAgoIso(d) }));
    expect(computeStreak(sessions, TODAY).current).toBe(0);
  });

  it('reports the longest historical run even when the current one is shorter', () => {
    const sessions = [
      ...[10, 11, 12, 13, 14].map((d) => makeSession({ date: daysAgoIso(d) })),
      ...[0, 1].map((d) => makeSession({ date: daysAgoIso(d) })),
    ];
    const { current, longest } = computeStreak(sessions, TODAY);
    expect(current).toBe(2);
    expect(longest).toBe(5);
  });

  it('counts several sessions in one day as a single streak day', () => {
    const sessions = makeSessionsOnDay('2026-03-15', 4);
    expect(computeStreak(sessions, TODAY).current).toBe(1);
  });
});

describe('heatmapData', () => {
  it('returns one cell per day in the window', () => {
    expect(heatmapData([], 30, TODAY)).toHaveLength(30);
  });

  it('leaves empty days at level 0 and scales active days relative to each other', () => {
    const sessions = [
      makeSession({ date: daysAgoIso(0), duration: 7200 }),
      makeSession({ date: daysAgoIso(1), duration: 600 }),
    ];
    const cells = heatmapData(sessions, 5, TODAY);
    const byKey = Object.fromEntries(cells.map((c) => [c.key, c]));

    expect(byKey['2026-03-13'].level).toBe(0);
    expect(byKey['2026-03-15'].level).toBeGreaterThan(byKey['2026-03-14'].level);
  });
});

describe('summaryStats', () => {
  it('returns a well-formed empty shape rather than NaN', () => {
    const stats = summaryStats([], TODAY);
    expect(stats.totalSessions).toBe(0);
    expect(stats.totalMinutes).toBe(0);
    expect(stats.averageMinutes).toBe(0);
    expect(stats.highFocusRate).toBeNull();
    expect(stats.bestDay).toBeNull();
  });

  it('computes headline figures', () => {
    const stats = summaryStats(
      [
        makeSession({ date: daysAgoIso(0), duration: 1500, focusLevel: 'high' }),
        makeSession({ date: daysAgoIso(0), duration: 900, focusLevel: 'low' }),
        makeSession({ date: daysAgoIso(3), duration: 600, focusLevel: 'high' }),
      ],
      TODAY
    );

    expect(stats.totalSessions).toBe(3);
    expect(stats.totalMinutes).toBe(50);
    expect(stats.todayMinutes).toBe(40);
    expect(stats.highFocusRate).toBe(67);
    expect(stats.bestDay.key).toBe('2026-03-15');
  });

  it('ignores unusable records when averaging', () => {
    const stats = summaryStats(
      [makeSession({ duration: 1200, date: daysAgoIso(0) }), makeSession({ duration: 0 })],
      TODAY
    );
    expect(stats.totalSessions).toBe(1);
    expect(stats.averageMinutes).toBe(20);
  });
});
