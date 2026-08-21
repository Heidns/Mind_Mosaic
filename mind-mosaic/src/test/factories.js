/** Builders for test session data, so tests state only what they care about. */

let counter = 0;

/**
 * @param {object} overrides
 * @param {string} overrides.date ISO string
 * @param {number} overrides.duration seconds
 */
export function makeSession(overrides = {}) {
  counter += 1;
  return {
    id: 1_700_000_000_000 + counter,
    docId: `doc-${counter}`,
    duration: 25 * 60,
    date: new Date('2026-03-10T09:00:00').toISOString(),
    type: 'Pomodoro',
    name: `Session ${counter}`,
    subject: 'General',
    focusLevel: 'high',
    ...overrides,
  };
}

/** `count` sessions on a given local date, at a given hour. */
export function makeSessionsOnDay(dateString, count, overrides = {}) {
  return Array.from({ length: count }, (_, i) =>
    makeSession({
      date: new Date(`${dateString}T${String(9 + i).padStart(2, '0')}:00:00`).toISOString(),
      ...overrides,
    })
  );
}

export function resetFactoryCounter() {
  counter = 0;
}
