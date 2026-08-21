/**
 * A localStorage-backed collection, used for guest data.
 *
 * Guests have no Firestore subtree, so their data lives here until they create an account and it
 * migrates across. Every access is wrapped: localStorage throws in private-browsing modes and when
 * a browser is configured to block site data, and neither the timer nor the task list should
 * white-screen because of it.
 */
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
      const stored = { ...item, docId: `local-${item.id}`, isLocal: true };
      write([stored, ...read()]);
      return stored;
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
