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

// =========================================================================
// WHITE-BOX TESTING: DATA FLOW TESTING (DU-Chains, All-Defs & All-Uses Coverage)
// =========================================================================
describe('WHITE-BOX: Data Flow Testing (analytics.js Data Aggregations)', () => {
  // WHITE-BOX (Data Flow - DU-Chain: computeStreak -> activeDays & streak counters)
  // Variable 'activeDays':
  //   - Def: groupByDay(sessions).keys().sort()
  //   - p-use: if (activeDays.length === 0)
  // Variable 'longest' & 'run':
  //   - Def: longest = 1, run = 1
  //   - c-use: run += 1; longest = Math.max(longest, run); when dayGap === 1
  //   - c-use: run = 1; when dayGap > 1
  // Variable 'current':
  //   - Def: current = 0
  //   - p-use: if (sinceLast === 0 || sinceLast === 1)
  //   - c-use: current = 1, then current += 1 in loop

  it('// WHITE-BOX: Data Flow - DU-Chain for empty input data structures in computeStreak', () => {
    // Def: activeDays = [] from empty sessions array.
    // p-use: activeDays.length === 0 evaluates TRUE.
    // Def-clear path directly returns { current: 0, longest: 0 }.
    const resultEmpty = computeStreak([], TODAY);
    expect(resultEmpty).toEqual({ current: 0, longest: 0 });

    // Def-clear path when sessions contain only invalid/unusable structures (duration = 0, invalid date)
    const resultUnusable = computeStreak(
      [
        makeSession({ duration: 0 }),
        makeSession({ duration: -100 }),
        makeSession({ date: 'invalid-iso-date' }),
      ],
      TODAY
    );
    expect(resultUnusable).toEqual({ current: 0, longest: 0 });
  });

  it('// WHITE-BOX: Data Flow - DU-Path: streak variable redefinitions across multiple active intervals', () => {
    // Tests definition-use pairs for 'longest' and 'run':
    // Block 1: 3-day streak (days 10, 9, 8 ago) -> run reaches 3, longest = 3
    // Gap: day 7 ago is skipped -> run redefined to 1
    // Block 2: 4-day streak (days 6, 5, 4, 3 ago) -> run reaches 4, longest redefined to 4
    // Gap: day 2 ago is skipped -> run redefined to 1
    // Block 3: 2-day active ending today (days 1, 0 ago) -> current = 2, longest remains 4
    const sessions = [
      makeSession({ date: daysAgoIso(10) }),
      makeSession({ date: daysAgoIso(9) }),
      makeSession({ date: daysAgoIso(8) }),
      makeSession({ date: daysAgoIso(6) }),
      makeSession({ date: daysAgoIso(5) }),
      makeSession({ date: daysAgoIso(4) }),
      makeSession({ date: daysAgoIso(3) }),
      makeSession({ date: daysAgoIso(1) }),
      makeSession({ date: daysAgoIso(0) }),
    ];

    const streak = computeStreak(sessions, TODAY);
    expect(streak.current).toBe(2);
    expect(streak.longest).toBe(4);
  });

  it('// WHITE-BOX: Data Flow - DU-Chain for sinceLast predicate use (active today vs yesterday vs 2 days ago)', () => {
    // DU-Path 1: sinceLast === 0 (most recent active day is TODAY)
    const todaySessions = [makeSession({ date: daysAgoIso(0) })];
    expect(computeStreak(todaySessions, TODAY).current).toBe(1);

    // DU-Path 2: sinceLast === 1 (most recent active day is YESTERDAY)
    const yesterdaySessions = [makeSession({ date: daysAgoIso(1) })];
    expect(computeStreak(yesterdaySessions, TODAY).current).toBe(1);

    // DU-Path 3: sinceLast === 2 (missed today and yesterday -> streak broken)
    const twoDaysAgoSessions = [makeSession({ date: daysAgoIso(2) })];
    expect(computeStreak(twoDaysAgoSessions, TODAY).current).toBe(0);
  });

  // WHITE-BOX (Data Flow - DU-Chain: heatmapData quartile threshold calculation & cell.level assignment)
  // Variable 'cells':
  //   - Def: recentDayKeys.map(...)
  // Variable 'active':
  //   - Def: cells.filter(c => c.minutes > 0).map(c => c.minutes)
  //   - p-use: if (active.length === 0) return cells;
  // Variables 't1', 't2', 't3' (Quartiles):
  //   - Def: quantile(0.25), quantile(0.5), quantile(0.75)
  // Variable 'cell.level':
  //   - Def: level = 0 (minutes === 0)
  //   - Def: level = 1 (minutes <= t1)
  //   - Def: level = 2 (minutes <= t2)
  //   - Def: level = 3 (minutes <= t3)
  //   - Def: level = 4 (minutes > t3)

  it('// WHITE-BOX: Data Flow - DU-Path: heatmapData with zero active sessions returns all level-0 cells', () => {
    // Def: active = [] -> p-use (active.length === 0) evaluates TRUE
    const cells = heatmapData([], 7, TODAY);
    expect(cells).toHaveLength(7);
    expect(cells.every((c) => c.level === 0)).toBe(true);
    expect(cells.every((c) => c.minutes === 0)).toBe(true);
  });

  it('// WHITE-BOX: Data Flow - All-Defs & All-Uses Coverage for heatmap intensity levels (0..4)', () => {
    // Provide a dataset where active minutes span all 4 quartiles to define every cell.level branch:
    // Sorted active minutes: [10, 20, 30, 40, 50, 60, 70, 80]
    // t1 (25th percentile) = 30
    // t2 (50th percentile) = 50
    // t3 (75th percentile) = 70
    // Level 0: 0 minutes
    // Level 1: 10, 20 <= 30
    // Level 2: 40, 50 <= 50
    // Level 3: 60, 70 <= 70
    // Level 4: 80 > 70
    const sessions = [
      makeSession({ date: daysAgoIso(1), duration: 10 * 60 }),
      makeSession({ date: daysAgoIso(2), duration: 20 * 60 }),
      makeSession({ date: daysAgoIso(3), duration: 30 * 60 }),
      makeSession({ date: daysAgoIso(4), duration: 40 * 60 }),
      makeSession({ date: daysAgoIso(5), duration: 50 * 60 }),
      makeSession({ date: daysAgoIso(6), duration: 60 * 60 }),
      makeSession({ date: daysAgoIso(7), duration: 70 * 60 }),
      makeSession({ date: daysAgoIso(8), duration: 80 * 60 }),
      // Day 0 has 0 minutes -> Level 0
    ];

    const cells = heatmapData(sessions, 9, TODAY);
    const levelsFound = new Set(cells.map((c) => c.level));

    // Assert that every definition of level (0, 1, 2, 3, 4) was executed and used
    expect(levelsFound.has(0)).toBe(true);
    expect(levelsFound.has(1)).toBe(true);
    expect(levelsFound.has(2)).toBe(true);
    expect(levelsFound.has(3)).toBe(true);
    expect(levelsFound.has(4)).toBe(true);
  });

  // WHITE-BOX (Data Flow - DU-Chain: subjectBreakdown Map aggregation & tail-truncation data flow)
  it('// WHITE-BOX: Data Flow - DU-Chain: subjectBreakdown empty dataset and tail aggregation into "Other"', () => {
    // DU-Path 1: Empty input array -> totals Map is empty -> returns []
    expect(subjectBreakdown([])).toEqual([]);

    // DU-Path 2: rows.length > topN -> data flow through tail reduction
    const multiSubjectSessions = [
      makeSession({ subject: 'Subj1', duration: 100 * 60 }),
      makeSession({ subject: 'Subj2', duration: 90 * 60 }),
      makeSession({ subject: 'Subj3', duration: 80 * 60 }),
      makeSession({ subject: 'Subj4', duration: 70 * 60 }),
      makeSession({ subject: 'Subj5', duration: 60 * 60 }),
    ];

    // Request topN = 3 -> Subj1, Subj2, Subj3 in head; Subj4, Subj5 aggregated into 'Other'
    const breakdown = subjectBreakdown(multiSubjectSessions, 3);
    expect(breakdown).toHaveLength(4); // 3 head + 1 Other
    expect(breakdown[0].subject).toBe('Subj1');
    expect(breakdown[1].subject).toBe('Subj2');
    expect(breakdown[2].subject).toBe('Subj3');

    const otherRow = breakdown[3];
    expect(otherRow.subject).toBe('Other');
    expect(otherRow.minutes).toBe(70 + 60);
    expect(otherRow.count).toBe(2);
  });

  // WHITE-BOX (Data Flow - DU-Chain: summaryStats bestDay tracking variable)
  it('// WHITE-BOX: Data Flow - DU-Chain: bestDay variable redefinition tracking the maximum daily focus', () => {
    // Def: bestDay = null
    // Iteration 1: Day 1 (30 min) -> bestDay defined as { key: '2026-03-14', minutes: 30 }
    // Iteration 2: Day 2 (60 min) -> minutes > bestDay.minutes is TRUE -> bestDay redefined to Day 2
    // Iteration 3: Day 3 (20 min) -> minutes > bestDay.minutes is FALSE -> bestDay retained
    const sessions = [
      makeSession({ date: daysAgoIso(2), duration: 30 * 60 }),
      makeSession({ date: daysAgoIso(1), duration: 60 * 60 }),
      makeSession({ date: daysAgoIso(0), duration: 20 * 60 }),
    ];

    const stats = summaryStats(sessions, TODAY);
    expect(stats.bestDay).toEqual({
      key: '2026-03-14',
      minutes: 60,
    });
    expect(stats.totalMinutes).toBe(110);
    expect(stats.totalSessions).toBe(3);
  });

  it('// WHITE-BOX: Data Flow - Ingestion of corrupted and malformed data structures', () => {
    // Verifies data flow robustness: isUsable() filters malformed elements without throwing
    const corruptedSessions = [
      null,
      undefined,
      {},
      { duration: 'not-a-number', date: daysAgoIso(0) },
      { duration: -500, date: daysAgoIso(0) },
      { duration: 0, date: daysAgoIso(0) },
      { duration: 1800, date: undefined },
      { duration: 1800, date: 'corrupt-date' },
      makeSession({ date: daysAgoIso(0), duration: 1800 }), // only valid record
    ];

    const stats = summaryStats(corruptedSessions, TODAY);
    expect(stats.totalSessions).toBe(1);
    expect(stats.totalMinutes).toBe(30);
  });
});
