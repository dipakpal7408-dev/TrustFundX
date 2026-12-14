import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME_CONFIG, THEME_PRESETS, THEME_STORAGE_KEY } from '../config/themes';
import { getContrastTextColor } from '../utils/formatters';

const ThemeContext = createContext(null);

function loadStoredTheme() {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_CONFIG;
    const parsed = JSON.parse(raw);
    const validIds = new Set(THEME_PRESETS.map((t) => t.id));
    return {
      themeId: validIds.has(parsed.themeId) ? parsed.themeId : DEFAULT_THEME_CONFIG.themeId,
      customPrimary: typeof parsed.customPrimary === 'string' ? parsed.customPrimary : '',
      customSecondary: typeof parsed.customSecondary === 'string' ? parsed.customSecondary : '',
    };
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

function getSystemResolvedTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark-premium';
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark-premium'
    : 'clean-light';
}

export function ThemeProvider({ children }) {
  const [savedConfig, setSavedConfig] = useState(loadStoredTheme);
  const [previewConfig, setPreviewConfig] = useState(null);
  const [systemPref, setSystemPref] = useState(getSystemResolvedTheme);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (event) => setSystemPref(event.matches ? 'dark-premium' : 'clean-light');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const activeConfig = previewConfig || savedConfig;
  const resolvedThemeId =
    activeConfig.themeId === 'system' ? systemPref : activeConfig.themeId;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedThemeId);

    if (activeConfig.customPrimary) {
      root.style.setProperty('--accent-primary', activeConfig.customPrimary);
      root.style.setProperty('--accent-primary-hover', activeConfig.customPrimary);
      root.style.setProperty('--btn-primary-text', getContrastTextColor(activeConfig.customPrimary));
      root.style.setProperty('--accent-primary-soft', `${activeConfig.customPrimary}26`);
    } else {
      root.style.removeProperty('--accent-primary');
      root.style.removeProperty('--accent-primary-hover');
      root.style.removeProperty('--btn-primary-text');
      root.style.removeProperty('--accent-primary-soft');
    }

    if (activeConfig.customSecondary) {
      root.style.setProperty('--accent-secondary', activeConfig.customSecondary);
    } else {
      root.style.removeProperty('--accent-secondary');
    }
  }, [resolvedThemeId, activeConfig.customPrimary, activeConfig.customSecondary]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(savedConfig));
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, [savedConfig]);

  const value = useMemo(
    () => ({
      savedConfig,
      activeConfig,
      resolvedThemeId,
      isPreviewing: Boolean(previewConfig),
      presets: THEME_PRESETS,
      applyTheme: (themeId) => {
        setPreviewConfig(null);
        setSavedConfig((prev) => ({
          ...prev,
          themeId,
          customPrimary: '',
          customSecondary: '',
        }));
      },
      startPreview: (partialConfig) => {
        setPreviewConfig((prev) => ({
          ...(prev || savedConfig),
          ...partialConfig,
        }));
      },
      commitPreview: () => {
        if (!previewConfig) return;
        setSavedConfig(previewConfig);
        setPreviewConfig(null);
      },
      cancelPreview: () => setPreviewConfig(null),
      setCustomColors: (customPrimary, customSecondary) => {
        setPreviewConfig(null);
        setSavedConfig((prev) => ({
          ...prev,
          customPrimary: customPrimary ?? prev.customPrimary,
          customSecondary: customSecondary ?? prev.customSecondary,
        }));
      },
      resetTheme: () => {
        setPreviewConfig(null);
        setSavedConfig(DEFAULT_THEME_CONFIG);
      },
    }),
    [savedConfig, activeConfig, resolvedThemeId, previewConfig]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
