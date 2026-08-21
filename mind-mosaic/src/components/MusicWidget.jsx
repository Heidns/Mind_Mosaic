import { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { CloseIcon } from './Icons';

/**
 * Embedded focus playlist.
 *
 * Now collapsible and theme-aware. Previously it computed a `theme` variable it never used, carried
 * an unused `spotifyTheme` field on every theme definition, and sat permanently pinned over the
 * bottom-right corner with no way to dismiss it.
 */

const PLAYLISTS = [
  { id: '37i9dQZF1DX8wWHvPMMfNA', name: 'Instrumental Study' },
  { id: '37i9dQZF1DWZeKCadgRdKQ', name: 'Deep Focus' },
  { id: '37i9dQZF1DX4sWSpwq3LiO', name: 'Peaceful Piano' },
];

export function MusicWidget() {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [playlist, setPlaylist] = useState(PLAYLISTS[0].id);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`fixed bottom-4 right-4 z-20 rounded-full border px-4 py-2 text-sm font-semibold shadow-lg backdrop-blur-sm transition-colors ${theme.surfaceSolid} ${theme.border} ${theme.textSecondary} ${theme.hoverSurface}`}
      >
        ♫ Focus music
      </button>
    );
  }

  return (
    <div className={`fixed bottom-4 right-4 z-20 w-full max-w-sm rounded-xl border p-2 shadow-2xl ${theme.surfaceSolid} ${theme.border}`}>
      <div className="mb-2 flex items-center gap-2">
        <label htmlFor="playlist" className="sr-only-text">
          Choose a playlist
        </label>
        <select
          id="playlist"
          value={playlist}
          onChange={(e) => setPlaylist(e.target.value)}
          className={`flex-1 rounded-lg border p-1.5 text-xs ${theme.inputSolid} ${theme.border} ${theme.textPrimary} focus:outline-none focus:ring-2 focus:ring-indigo-500`}
        >
          {PLAYLISTS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Hide music player"
          className={`rounded-lg p-1 ${theme.textMuted} ${theme.hoverSurface} ${theme.hoverText}`}
        >
          <CloseIcon size={18} />
        </button>
      </div>
      <iframe
        title="Focus playlist"
        src={`https://open.spotify.com/embed/playlist/${playlist}?theme=0`}
        width="100%"
        height="152"
        style={{ borderRadius: '10px', border: 0 }}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
      />
    </div>
  );
}
