import { useTheme } from '../context/ThemeContext';
import { ExitFullScreenIcon, FullScreenIcon, SettingsIcon, ThemeIcon } from './Icons';

/** Name, app-wide controls and account. Kept out of the timer card so the clock can lead there. */
export function AppHeader({
  accountLabel,
  onLogout,
  onOpenTheme,
  onOpenSettings,
  isFullScreen,
  onToggleFullScreen,
  className = '',
  children,
}) {
  const theme = useTheme();
  const button = `rounded-lg p-2.5 transition-colors ${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`;
  const fullScreenLabel = isFullScreen ? 'Exit fullscreen' : 'Enter fullscreen';

  return (
    <header
      className={`z-20 flex h-16 w-full items-center gap-1 px-4 transition-colors duration-700 md:sticky md:top-0 md:px-6 ${className}`}
    >
      <h1
        translate="no"
        className={`mr-auto whitespace-nowrap text-xl font-bold md:mr-6 md:text-2xl ${theme.textPrimary}`}
      >
        Mind Mosaic
      </h1>

      <div className="md:mr-auto">{children}</div>

      {/* title= as well as aria-label=: the label alone leaves a mouse user with an unexplained
          glyph and no tooltip. */}
      <button
        type="button"
        onClick={onOpenTheme}
        className={button}
        aria-label="Change theme"
        title="Change theme"
      >
        <ThemeIcon size={20} />
      </button>
      <button
        type="button"
        onClick={onToggleFullScreen}
        className={`hidden sm:block ${button}`}
        aria-label={fullScreenLabel}
        title={fullScreenLabel}
      >
        {isFullScreen ? <ExitFullScreenIcon size={20} /> : <FullScreenIcon size={20} />}
      </button>
      <button
        type="button"
        onClick={onOpenSettings}
        className={button}
        aria-label="Timer settings"
        title="Timer settings: durations, alarm, notifications"
      >
        <SettingsIcon size={20} />
      </button>

      <span className={`hidden max-w-[14rem] truncate pl-2 text-sm lg:block ${theme.textMuted}`}>
        {accountLabel}
      </span>
      <button
        type="button"
        onClick={onLogout}
        className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`}
      >
        Log out
      </button>
    </header>
  );
}
