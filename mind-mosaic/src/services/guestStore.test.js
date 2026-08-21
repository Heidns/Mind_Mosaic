import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  loadGuestSessions,
  addGuestSession,
  updateGuestSession,
  deleteGuestSession,
  clearGuestSessions,
  hasGuestSessions,
} from './guestStore';
import { makeSession, resetFactoryCounter } from '../test/factories';

beforeEach(() => {
  window.localStorage.clear();
  resetFactoryCounter();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('guest session persistence', () => {
  it('starts empty', () => {
    expect(loadGuestSessions()).toEqual([]);
    expect(hasGuestSessions()).toBe(false);
  });

  it('persists a session across a reload', () => {
    addGuestSession(makeSession({ name: 'Chapter 5' }));

    // A fresh read simulates a page refresh — this is the data loss the old build had.
    expect(loadGuestSessions()).toHaveLength(1);
    expect(loadGuestSessions()[0].name).toBe('Chapter 5');
    expect(hasGuestSessions()).toBe(true);
  });

  it('marks stored sessions as local and gives them a docId', () => {
    const stored = addGuestSession(makeSession({ id: 12345 }));
    expect(stored.isLocal).toBe(true);
    expect(stored.docId).toMatch(/^local-/);
  });

  it('gives every record a distinct docId, even within the same millisecond', () => {
    // The docId used to be derived from the record's Date.now() timestamp, so two records created
    // in the same millisecond collided — and editing or deleting one then hit both.
    const a = addGuestSession(makeSession({ id: 12345 }));
    const b = addGuestSession(makeSession({ id: 12345 }));

    expect(a.docId).not.toBe(b.docId);
    expect(new Set(loadGuestSessions().map((s) => s.docId)).size).toBe(2);
  });

  it('deletes only the intended record when timestamps collide', () => {
    const a = addGuestSession(makeSession({ id: 999, name: 'Keep' }));
    addGuestSession(makeSession({ id: 999, name: 'Drop' }));

    deleteGuestSession(a.docId);

    const remaining = loadGuestSessions();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].name).toBe('Drop');
  });

  it('returns sessions newest first', () => {
    addGuestSession(makeSession({ id: 100, name: 'Older' }));
    addGuestSession(makeSession({ id: 300, name: 'Newest' }));
    addGuestSession(makeSession({ id: 200, name: 'Middle' }));

    expect(loadGuestSessions().map((s) => s.name)).toEqual(['Newest', 'Middle', 'Older']);
  });

  it('updates a session by docId', () => {
    const stored = addGuestSession(makeSession({ name: 'Before' }));
    updateGuestSession(stored.docId, { name: 'After', focusLevel: 'low' });

    const [session] = loadGuestSessions();
    expect(session.name).toBe('After');
    expect(session.focusLevel).toBe('low');
  });

  it('deletes only the targeted session', () => {
    const keep = addGuestSession(makeSession({ name: 'Keep' }));
    const drop = addGuestSession(makeSession({ name: 'Drop' }));

    deleteGuestSession(drop.docId);

    const remaining = loadGuestSessions();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].docId).toBe(keep.docId);
  });

  it('clears everything', () => {
    addGuestSession(makeSession());
    addGuestSession(makeSession());
    clearGuestSessions();
    expect(loadGuestSessions()).toEqual([]);
  });
});

describe('storage failure handling', () => {
  it('returns an empty list rather than throwing when storage is unreadable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError: storage blocked');
    });
    expect(() => loadGuestSessions()).not.toThrow();
    expect(loadGuestSessions()).toEqual([]);
  });

  it('does not throw when a write is rejected by quota', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() => addGuestSession(makeSession())).not.toThrow();
  });

  it('recovers from corrupted stored data', () => {
    window.localStorage.setItem('mindmosaic.guest.sessions.v1', '{not valid json');
    expect(loadGuestSessions()).toEqual([]);
  });

  it('ignores stored data of the wrong shape', () => {
    window.localStorage.setItem('mindmosaic.guest.sessions.v1', '{"not":"an array"}');
    expect(loadGuestSessions()).toEqual([]);
  });
});
