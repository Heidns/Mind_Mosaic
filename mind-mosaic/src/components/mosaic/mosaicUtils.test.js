import { it, expect } from 'vitest';
import { layOutTiles } from './mosaicUtils';

it('lays every session once, filling each row exactly', () => {
  const sessions = Array.from({ length: 60 }, (_, i) => ({ duration: 600 + ((i * 397) % 3000) }));
  const { tiles, rowHeight } = layOutTiles(sessions, 1200, 700);
  expect(tiles.map((t) => t.session)).toEqual(sessions);

  for (const y of new Set(tiles.map((t) => t.y))) {
    const row = tiles.filter((t) => t.y === y);
    expect(row.reduce((sum, t) => sum + t.w, 0)).toBeCloseTo(1200);
  }
  expect(Math.max(...tiles.map((t) => t.y)) + rowHeight).toBeCloseTo(700);
});
