import { createContext, useContext, useLayoutEffect, useMemo } from 'react';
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

  // Browser-drawn parts (scrollbars, select menus, the mobile address bar) follow the theme too.
  // Cleared on sign-out, which returns to the dark defaults in index.html.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    const previousColor = meta?.getAttribute('content');
    root.style.colorScheme = theme.dark ? 'dark' : 'light';
    root.style.backgroundColor = theme.pageColor;
    meta?.setAttribute('content', theme.pageColor);
    return () => {
      root.style.colorScheme = '';
      root.style.backgroundColor = '';
      if (previousColor) meta.setAttribute('content', previousColor);
    };
  }, [theme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
