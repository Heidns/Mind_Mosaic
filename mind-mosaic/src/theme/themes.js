/**
 * Theme tokens.
 *
 * Every value here is a COMPLETE Tailwind class name. Nothing in the app may build a class by
 * interpolating a fragment (`placeholder-${x}`, `hover:${y}`) — Tailwind generates CSS by scanning
 * source files for whole class strings, so a class assembled at runtime is never emitted. The
 * previous implementation had exactly that bug, which the CDN build masked by compiling at runtime.
 */

export const THEMES = [
  {
    id: 'theme-slate',
    name: 'Slate',
    dark: true,
    appBg: 'bg-slate-900',
    breakBg: 'bg-sky-900',
    surface: 'bg-slate-800/60',
    surfaceSolid: 'bg-slate-800',
    input: 'bg-slate-900/70',
    inputSolid: 'bg-slate-900',
    border: 'border-slate-700',
    text: 'text-white',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-400',
    accent: 'text-indigo-400',
    accentStrong: 'text-indigo-300',
    placeholder: 'placeholder-slate-400',
    hoverSurface: 'hover:bg-slate-700',
    hoverText: 'hover:text-white',
    chip: 'bg-slate-700',
    swatch: 'bg-slate-800',
  },
  {
    id: 'theme-ocean',
    name: 'Ocean',
    dark: true,
    appBg: 'bg-blue-900',
    breakBg: 'bg-cyan-900',
    surface: 'bg-blue-800/60',
    surfaceSolid: 'bg-blue-800',
    input: 'bg-blue-900/70',
    inputSolid: 'bg-blue-950',
    border: 'border-blue-700',
    text: 'text-white',
    textPrimary: 'text-white',
    textSecondary: 'text-blue-100',
    textMuted: 'text-blue-300',
    accent: 'text-sky-300',
    accentStrong: 'text-sky-200',
    placeholder: 'placeholder-blue-300',
    hoverSurface: 'hover:bg-blue-700',
    hoverText: 'hover:text-white',
    chip: 'bg-blue-700',
    swatch: 'bg-blue-800',
  },
  {
    id: 'theme-forest',
    name: 'Forest',
    dark: true,
    appBg: 'bg-green-900',
    breakBg: 'bg-emerald-900',
    surface: 'bg-green-800/60',
    surfaceSolid: 'bg-green-800',
    input: 'bg-green-900/70',
    inputSolid: 'bg-green-950',
    border: 'border-green-700',
    text: 'text-white',
    textPrimary: 'text-white',
    textSecondary: 'text-green-100',
    textMuted: 'text-green-300',
    accent: 'text-emerald-300',
    accentStrong: 'text-emerald-200',
    placeholder: 'placeholder-green-300',
    hoverSurface: 'hover:bg-green-700',
    hoverText: 'hover:text-white',
    chip: 'bg-green-700',
    swatch: 'bg-green-800',
  },
  {
    id: 'theme-light',
    name: 'Light',
    dark: false,
    appBg: 'bg-gray-100',
    breakBg: 'bg-sky-100',
    surface: 'bg-white/80',
    surfaceSolid: 'bg-white',
    input: 'bg-white',
    inputSolid: 'bg-gray-50',
    border: 'border-slate-300',
    text: 'text-slate-900',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-600',
    textMuted: 'text-slate-500',
    accent: 'text-indigo-600',
    accentStrong: 'text-indigo-700',
    placeholder: 'placeholder-slate-400',
    hoverSurface: 'hover:bg-slate-200',
    hoverText: 'hover:text-slate-900',
    chip: 'bg-slate-200',
    swatch: 'bg-white',
  },
];

export const DEFAULT_THEME_ID = 'theme-slate';

export function getTheme(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}
