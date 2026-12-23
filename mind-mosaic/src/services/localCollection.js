/**
 * A localStorage-backed collection, used for guest data.
 *
 * Guests have no Firestore subtree, so their data lives here until they create an account and it
 * migrates across. Every access is wrapped: localStorage throws in private-browsing modes and when
 * a browser is configured to block site data, and neither the timer nor the task list should
 * white-screen because of it.
 */
let counter = 0;

/**
 * A unique id for a locally-stored record.
 *
 * Deliberately not derived from `Date.now()`. The Firestore path had exactly that bug — two records
 * created in the same millisecond shared an id, so editing or deleting one hit both — and it was
 * fixed there by letting Firestore generate document ids. The guest path needs the same guarantee.
 *
 * `crypto.randomUUID` needs a secure context, so a counter plus a random suffix stands in where it
 * is unavailable (plain http, older browsers).
 */
function newLocalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `local-${crypto.randomUUID()}`;
  }
  counter += 1;
  return `local-${Date.now()}-${counter}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createLocalCollection(storageKey) {
  function read() {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function write(items) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
      return true;
    } catch {
      // Quota exceeded or storage blocked. The caller keeps its in-memory copy either way.
      return false;
    }
  }

  return {
    /** All items, newest first. */
    load() {
      return read().sort((a, b) => b.id - a.id);
    },

    add(item) {
      // Always a fresh id, never one carried in on the item: a record copied from Firestore would
      // otherwise keep its remote document id locally.
      const stored = { ...item, docId: newLocalId(), isLocal: true };
      write([stored, ...read()]);
      return stored;
    },

    /** Put removed items back under the ids they had. */
    restore(items) {
      const ids = new Set(items.map((i) => i.docId));
      write([...items, ...read().filter((i) => !ids.has(i.docId))]);
    },

    update(docId, fields) {
      write(read().map((i) => (i.docId === docId ? { ...i, ...fields } : i)));
    },

    remove(docId) {
      write(read().filter((i) => i.docId !== docId));
    },

    removeWhere(predicate) {
      write(read().filter((i) => !predicate(i)));
    },

    clear() {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        /* nothing useful to do */
      }
    },

    has() {
      return read().length > 0;
    },
  };
}
