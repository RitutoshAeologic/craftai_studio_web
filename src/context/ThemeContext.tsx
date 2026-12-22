'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { theme, ThemeColorSchema, ThemePresetName, THEME_PRESETS, applyThemeToCssVariables, subscribeTheme } from '@/lib/theme/themeGuard';

export type AppMode = 'basic' | 'pro';
const APP_MODE_KEY = 'craftai_app_mode_v1';

interface ThemeContextValue {
  colors: ThemeColorSchema;
  preset: ThemePresetName;
  setPreset: (preset: ThemePresetName) => void;
  availablePresets: ThemePresetName[];
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: THEME_PRESETS.defaultDark,
  preset: 'defaultDark',
  setPreset: () => {},
  availablePresets: ['obsidian', 'aurora', 'defaultDark', 'cyberpunk'],
  appMode: 'pro',
  setAppMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [colors, setColors] = useState<ThemeColorSchema>(THEME_PRESETS.defaultDark);
  const [preset, setPresetState] = useState<ThemePresetName>('defaultDark');
  const [appMode, setAppModeState] = useState<AppMode>('pro');

  useEffect(() => {
    theme.init();
    setColors({ ...theme.colors });
    setPresetState(theme.preset);
    try {
      const savedMode = localStorage.getItem(APP_MODE_KEY);
      if (savedMode === 'basic' || savedMode === 'pro') {
        setAppModeState(savedMode);
      }
    } catch {}

    const unsubscribe = subscribeTheme((updatedColors) => {
      setColors({ ...updatedColors });
      setPresetState(theme.preset);
    });

    return () => unsubscribe();
  }, []);

  const handleSetPreset = (newPreset: ThemePresetName) => {
    theme.setPreset(newPreset);
    setPresetState(newPreset);
    setColors({ ...theme.colors });
  };

  const handleSetAppMode = (mode: AppMode) => {
    setAppModeState(mode);
    try {
      localStorage.setItem(APP_MODE_KEY, mode);
    } catch {}
  };

  return (
    <ThemeContext.Provider
      value={{
        colors,
        preset,
        setPreset: handleSetPreset,
        availablePresets: ['obsidian', 'aurora', 'defaultDark', 'cyberpunk'],
        appMode,
        setAppMode: handleSetAppMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      colors: theme.colors,
      preset: theme.preset,
      setPreset: theme.setPreset,
      availablePresets: ['obsidian', 'aurora', 'defaultDark', 'cyberpunk'] as ThemePresetName[],
      appMode: 'pro' as AppMode,
      setAppMode: () => {},
    };
  }
  return context;
}
