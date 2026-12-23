/** A steady pseudo-random number in [0, 1) for a grid position. */
export function hash(a, b) {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Lighten or darken a colour, since glass is never one flat tone. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) + amount * 255)));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

export function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Lay sessions out in justified rows: each tile's width follows its length.
 *
 * @returns {{ tiles: Array<{x, y, w, h, session}>, rowHeight: number }}
 */
export function layOutTiles(sessions, width, height) {
  const total = sessions.reduce((sum, s) => sum + s.duration, 0);
  const area = (width * height) / sessions.length;
  const rowCount = Math.max(1, Math.round(height / Math.sqrt(area / 1.6)));
  const rowHeight = height / rowCount;
  const perRow = total / rowCount;

  const rows = Array.from({ length: rowCount }, () => []);
  let run = 0;
  for (const session of sessions) {
    rows[Math.min(rowCount - 1, Math.floor((run + session.duration / 2) / perRow))].push(session);
    run += session.duration;
  }

  const tiles = [];
  rows.forEach((row, r) => {
    const rowTotal = row.reduce((sum, s) => sum + s.duration, 0);
    let x = 0;
    for (const session of row) {
      const w = (session.duration / rowTotal) * width;
      tiles.push({ x, y: r * rowHeight, w, h: rowHeight, session });
      x += w;
    }
  });
  return { tiles, rowHeight };
}
