import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { useColorScheme, Appearance, Platform } from 'react-native';
import { lightColors, darkColors, ThemeColors, getTheme } from '@shared/theme/colors';
import { radii, spacing, controls, shadows } from '@shared/theme/spacing';
import { typography } from '@shared/theme/typography';
import Storage from '../../db/storage';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  theme: {
    colors: ThemeColors;
    spacing: typeof spacing;
    radii: typeof radii;
    radius: typeof radii;
    controls: typeof controls;
    shadows: typeof shadows;
    typography: typeof typography;
  };
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const THEME_STORAGE_KEY = '@shri_amudha_theme_pref_v2';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved preference on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const saved = await Storage.getItem(THEME_STORAGE_KEY);
        if (mounted && saved && (saved === 'light' || saved === 'dark' || saved === 'system')) {
          setMode(saved as ThemeMode);
        }
      } catch {
        // Fallback to default
      } finally {
        if (mounted) setIsLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute active dark state
  const isDark = useMemo(() => {
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return systemScheme === 'dark';
  }, [mode, systemScheme]);

  // Sync web data-theme attribute
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      // Update theme-color meta tag
      let metaTheme = document.querySelector('meta[name="theme-color"]');
      if (!metaTheme) {
        metaTheme = document.createElement('meta');
        metaTheme.setAttribute('name', 'theme-color');
        document.head.appendChild(metaTheme);
      }
      metaTheme.setAttribute('content', isDark ? '#080808' : '#D4AF37');
    }
  }, [isDark]);

  const setThemeMode = async (newMode: ThemeMode) => {
    setMode(newMode);
    try {
      await Storage.setItem(THEME_STORAGE_KEY, newMode);
    } catch {}
  };

  const toggleTheme = async () => {
    const nextMode = isDark ? 'light' : 'dark';
    await setThemeMode(nextMode);
  };

  const activeColors = useMemo(() => {
    return isDark ? darkColors : lightColors;
  }, [isDark]);

  const value = useMemo<ThemeContextValue>(() => {
    return {
      mode,
      isDark,
      colors: activeColors,
      theme: {
        colors: activeColors,
        spacing,
        radii,
        radius: radii,
        controls,
        shadows,
        typography,
      },
      setThemeMode,
      toggleTheme,
    };
  }, [mode, isDark, activeColors]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    // Graceful fallback to avoid crashes if rendered outside provider
    const isDark = false;
    return {
      mode: 'light',
      isDark,
      colors: lightColors,
      theme: {
        colors: lightColors,
        spacing,
        radii,
        radius: radii,
        controls,
        shadows,
        typography,
      },
      setThemeMode: async () => {},
      toggleTheme: async () => {},
    };
  }
  return context;
};

export default ThemeContext;
