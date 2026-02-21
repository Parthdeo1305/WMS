import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { PaletteMode } from '@mui/material';

type ModeSetting = PaletteMode | 'system';

type ColorModeContextValue = {
  mode: PaletteMode;
  setting: ModeSetting;
  setSetting: (setting: ModeSetting) => void;
  toggle: () => void;
};

const ColorModeContext = createContext<ColorModeContextValue | null>(null);

const STORAGE_KEY = 'wms.colorMode';

function readInitialSetting(): ModeSetting {
  if (typeof window === 'undefined') return 'system';
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') return value;
  } catch {
    // ignore
  }
  return 'system';
}

export function ColorModeProvider({ children }: { children: React.ReactNode }) {
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)', { defaultMatches: false });
  const [setting, setSetting] = useState<ModeSetting>(() => readInitialSetting());

  const mode: PaletteMode = setting === 'system' ? (prefersDark ? 'dark' : 'light') : setting;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, setting);
    } catch {
      // ignore
    }
  }, [setting]);

  const toggle = useCallback(() => {
    setSetting((prev) => {
      const resolved: PaletteMode = prev === 'system' ? (prefersDark ? 'dark' : 'light') : prev;
      return resolved === 'dark' ? 'light' : 'dark';
    });
  }, [prefersDark]);

  const value = useMemo(() => ({ mode, setting, setSetting, toggle }), [mode, setting, toggle]);
  return <ColorModeContext.Provider value={value}>{children}</ColorModeContext.Provider>;
}

export function useColorMode() {
  const ctx = useContext(ColorModeContext);
  if (!ctx) throw new Error('useColorMode must be used within ColorModeProvider');
  return ctx;
}

