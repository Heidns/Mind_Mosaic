import { describe, it, expect, beforeEach } from 'vitest';
import { generateInsights, INSIGHTS_MIN_SESSIONS } from './insights';
import { makeSession, resetFactoryCounter } from '../test/factories';

const TODAY = new Date('2026-03-15T12:00:00');

function daysAgoIso(daysAgo, hour = 10) {
  const d = new Date(TODAY);
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

beforeEach(() => resetFactoryCounter());

describe('confidence gating', () => {
  it('reports "not ready" below the minimum sample size', () => {
    const result = generateInsights([makeSession(), makeSession()], TODAY);
    expect(result.ready).toBe(false);
    expect(result.findings).toEqual([]);
    expect(result.needed).toBe(INSIGHTS_MIN_SESSIONS - 2);
  });

  it('counts only usable sessions toward the threshold', () => {
    const junk = Array.from({ length: 20 }, () => makeSession({ duration: 0 }));
    const result = generateInsights(junk, TODAY);
    expect(result.ready).toBe(false);
    expect(result.needed).toBe(INSIGHTS_MIN_SESSIONS);
  });

  it('becomes ready once there is enough history', () => {
    const sessions = Array.from({ length: INSIGHTS_MIN_SESSIONS }, (_, i) =>
      makeSession({ date: daysAgoIso(i) })
    );
    expect(generateInsights(sessions, TODAY).ready).toBe(true);
  });

  it('never returns more findings than the limit', () => {
    const sessions = Array.from({ length: 60 }, (_, i) =>
      makeSession({
        date: daysAgoIso(i % 20, i % 2 === 0 ? 9 : 22),
        subject: i % 3 === 0 ? 'Physics' : 'History',
        focusLevel: i % 2 === 0 ? 'high' : 'low',
        duration: (i % 5) * 600 + 600,
      })
    );
    expect(generateInsights(sessions, TODAY, 3).findings.length).toBeLessThanOrEqual(3);
  });
});

describe('time-of-day rule', () => {
  it('detects a clear morning-versus-night gap', () => {
    const sessions = [
      ...Array.from({ length: 6 }, (_, i) =>
        makeSession({ date: daysAgoIso(i, 9), focusLevel: 'high' })
      ),
      ...Array.from({ length: 6 }, (_, i) =>
        makeSession({ date: daysAgoIso(i, 23), focusLevel: 'low' })
      ),
    ];

    const finding = generateInsights(sessions, TODAY, 10).findings.find(
      (f) => f.id === 'time-of-day'
    );

    expect(finding).toBeDefined();
    expect(finding.detail).toContain('100%');
    expect(finding.detail).toContain('in the morning');
    expect(finding.confidence).toBe('high');
  });

  it('stays silent when focus is uniform across the day', () => {
    const sessions = [
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession({ date: daysAgoIso(i, 9), focusLevel: 'high' })
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession({ date: daysAgoIso(i, 20), focusLevel: 'high' })
      ),
    ];

    const finding = generateInsights(sessions, TODAY, 10).findings.find(
      (f) => f.id === 'time-of-day'
    );
    expect(finding).toBeUndefined();
  });

  it('ignores a bucket with too few sessions to mean anything', () => {
    const sessions = [
      ...Array.from({ length: 10 }, (_, i) =>
        makeSession({ date: daysAgoIso(i, 9), focusLevel: 'high' })
      ),
      // A single bad night is not a pattern.
      makeSession({ date: daysAgoIso(0, 23), focusLevel: 'low' }),
    ];

    const finding = generateInsights(sessions, TODAY, 10).findings.find(
      (f) => f.id === 'time-of-day'
    );
    expect(finding).toBeUndefined();
  });
});

describe('subject rule', () => {
  it('names the subject that is harder to focus on', () => {
    const sessions = [
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession({ date: daysAgoIso(i), subject: 'Physics', focusLevel: 'high' })
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession({ date: daysAgoIso(i), subject: 'Accounting', focusLevel: 'low' })
      ),
    ];

    const finding = generateInsights(sessions, TODAY, 10).findings.find(
      (f) => f.id === 'subject-focus'
    );

    expect(finding).toBeDefined();
    expect(finding.title).toContain('Accounting');
    expect(finding.detail).toContain('Physics');
  });
});

describe('streak rule', () => {
  it('surfaces an active streak of two or more days', () => {
    const sessions = Array.from({ length: 10 }, (_, i) =>
      makeSession({ date: daysAgoIso(i % 5) })
    );
    const finding = generateInsights(sessions, TODAY, 10).findings.find((f) => f.id === 'streak');

    expect(finding).toBeDefined();
    expect(finding.title).toBe('5-day streak');
    expect(finding.confidence).toBe('high');
  });

  it('says nothing about a single day', () => {
    const sessions = Array.from({ length: 10 }, () => makeSession({ date: daysAgoIso(0) }));
    const finding = generateInsights(sessions, TODAY, 10).findings.find((f) => f.id === 'streak');
    expect(finding).toBeUndefined();
  });
});

describe('week-over-week rule', () => {
  it('reports a meaningful increase', () => {
    const sessions = [
      ...Array.from({ length: 6 }, (_, i) =>
        makeSession({ date: daysAgoIso(i), duration: 3600 })
      ),
      ...Array.from({ length: 6 }, (_, i) =>
        makeSession({ date: daysAgoIso(i + 7), duration: 900 })
      ),
    ];

    const finding = generateInsights(sessions, TODAY, 10).findings.find(
      (f) => f.id === 'week-over-week'
    );

    expect(finding).toBeDefined();
    expect(finding.kind).toBe('strength');
    expect(finding.title).toContain('ahead');
  });

  it('refuses to compute a percentage against a near-empty baseline', () => {
    const sessions = [
      ...Array.from({ length: 8 }, (_, i) =>
        makeSession({ date: daysAgoIso(i % 6), duration: 3600 })
      ),
      // Only 5 minutes last week — "up 4300%" would be a meaningless headline.
      makeSession({ date: daysAgoIso(9), duration: 300 }),
    ];

    const finding = generateInsights(sessions, TODAY, 10).findings.find(
      (f) => f.id === 'week-over-week'
    );
    expect(finding).toBeUndefined();
  });
});

describe('robustness', () => {
  it('survives malformed records without throwing', () => {
    const sessions = [
      ...Array.from({ length: 10 }, (_, i) => makeSession({ date: daysAgoIso(i) })),
      { id: 1, duration: null, date: undefined },
      { id: 2 },
      null,
    ];
    expect(() => generateInsights(sessions, TODAY)).not.toThrow();
  });

  it('handles null and undefined input', () => {
    expect(generateInsights(null, TODAY).ready).toBe(false);
    expect(generateInsights(undefined, TODAY).ready).toBe(false);
  });

  it('orders findings with the most confident first', () => {
    const sessions = Array.from({ length: 30 }, (_, i) =>
      makeSession({
        date: daysAgoIso(i % 8, i % 2 === 0 ? 9 : 23),
        focusLevel: i % 2 === 0 ? 'high' : 'low',
        subject: i % 2 === 0 ? 'Physics' : 'Accounting',
      })
    );

    const { findings } = generateInsights(sessions, TODAY, 10);
    const rank = { high: 0, medium: 1, low: 2 };
    const ranks = findings.map((f) => rank[f.confidence]);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });
});
