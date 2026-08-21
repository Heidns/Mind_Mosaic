import { createContext, useContext, useMemo } from 'react';
import { getTheme } from '../theme/themes';

const ThemeContext = createContext(getTheme());

/**
 * Theme via context.
 *
 * Modals previously hardcoded their colors because there was no way to reach the current theme
 * without prop-drilling through four levels — so the Light theme rendered dark dialogs. Context
 * makes the theme available to anything that renders, including portalled dialogs.
 */
export function ThemeProvider({ themeId, children }) {
  const theme = useMemo(() => getTheme(themeId), [themeId]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
