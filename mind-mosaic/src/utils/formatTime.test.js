import { describe, it, expect } from 'vitest';
import { formatTime, formatDuration, toMinutes, dayKey } from './formatTime';

describe('formatTime', () => {
  it('pads to HH:MM:SS', () => {
    expect(formatTime(0)).toBe('00:00:00');
    expect(formatTime(59)).toBe('00:00:59');
    expect(formatTime(60)).toBe('00:01:00');
    expect(formatTime(3600)).toBe('01:00:00');
    expect(formatTime(3661)).toBe('01:01:01');
  });

  it('clamps negatives to zero rather than rendering "-1:-1"', () => {
    expect(formatTime(-5)).toBe('00:00:00');
  });

  it('rounds up, so the final second reads 00:00:01 rather than 00:00:00', () => {
    expect(formatTime(0.4)).toBe('00:00:01');
  });

  it('handles null and undefined', () => {
    expect(formatTime(null)).toBe('00:00:00');
    expect(formatTime(undefined)).toBe('00:00:00');
  });

  it('does not roll over past 24 hours', () => {
    expect(formatTime(90000)).toBe('25:00:00');
  });
});

describe('formatDuration', () => {
  it('picks a sensible unit', () => {
    expect(formatDuration(30)).toBe('30s');
    expect(formatDuration(60)).toBe('1m');
    expect(formatDuration(1500)).toBe('25m');
    expect(formatDuration(3600)).toBe('1h');
    expect(formatDuration(5040)).toBe('1h 24m');
  });

  it('handles zero and nullish input', () => {
    expect(formatDuration(0)).toBe('0s');
    expect(formatDuration(null)).toBe('0s');
  });
});

describe('toMinutes', () => {
  it('converts and rounds to one decimal place', () => {
    expect(toMinutes(1500)).toBe(25);
    expect(toMinutes(90)).toBe(1.5);
    expect(toMinutes(100)).toBe(1.7);
  });
});

describe('dayKey', () => {
  it('produces a local YYYY-MM-DD key', () => {
    expect(dayKey(new Date('2026-03-05T14:30:00').toISOString())).toBe('2026-03-05');
  });

  it('zero-pads single-digit months and days', () => {
    expect(dayKey(new Date('2026-01-02T10:00:00').toISOString())).toBe('2026-01-02');
  });

  it('returns null for an unparseable date instead of "NaN-NaN-NaN"', () => {
    expect(dayKey('not-a-date')).toBeNull();
    expect(dayKey(undefined)).toBeNull();
  });
});
