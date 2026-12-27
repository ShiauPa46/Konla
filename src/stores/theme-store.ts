import { create } from 'zustand';
import { syncNativeStatusBar } from '@/platform/status-bar';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';
export type HeadwordFontPreference = 'serif' | 'sans';
export type UiScaleMode = 'system' | 'custom';

const STORAGE_KEY = 'konla-color-scheme';
const HEADWORD_FONT_STORAGE_KEY = 'konla-headword-font';
const UI_SCALE_STORAGE_KEY = 'konla-ui-scale';

export const UI_SCALE_MIN = 0.85;
export const UI_SCALE_MAX = 1.3;

export function clampUiScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return Math.round(Math.min(UI_SCALE_MAX, Math.max(UI_SCALE_MIN, scale)) * 100) / 100;
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === 'light' || value === 'dark') {
      return value;
    }
  } catch {
    // Ignore storage read blocks in restricted contexts
  }
  return 'system';
}

function readStoredHeadwordFont(): HeadwordFontPreference {
  if (typeof window === 'undefined') return 'sans';
  try {
    const value = window.localStorage.getItem(HEADWORD_FONT_STORAGE_KEY);
    if (value === 'sans' || value === 'serif') {
      return value;
    }
  } catch {
    // Ignore storage read blocks
  }
  return 'sans';
}

function readStoredUiScale(): { mode: UiScaleMode; scale: number } {
  if (typeof window === 'undefined') return { mode: 'system', scale: 1 };
  try {
    const raw = window.localStorage.getItem(UI_SCALE_STORAGE_KEY);
    if (!raw || raw === 'system') {
      return { mode: 'system', scale: 1 };
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= UI_SCALE_MIN && parsed <= UI_SCALE_MAX) {
      return { mode: 'custom', scale: clampUiScale(parsed) };
    }
  } catch {
    // Ignore storage read blocks
  }
  return { mode: 'system', scale: 1 };
}

export function applyUiScaleToDocument(mode: UiScaleMode, scale: number): number {
  const effective = mode === 'system' ? 1 : clampUiScale(scale);
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--konla-ui-scale', String(effective));
    document.documentElement.dataset.uiScaleMode = mode;
  }
  return effective;
}

export function applyThemeToDocument(
  preference: ThemePreference,
  systemTheme: ResolvedTheme = getSystemTheme()
): ResolvedTheme {
  const resolved: ResolvedTheme = preference === 'system' ? systemTheme : preference;

  if (typeof document !== 'undefined') {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', preference === 'system' ? 'light dark' : preference);
    }
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themeMode = preference;
    syncNativeStatusBar(resolved);
  }

  return resolved;
}

export function applyHeadwordFontToDocument(font: HeadwordFontPreference): HeadwordFontPreference {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.headwordFont = font;
  }
  return font;
}

interface ThemeState {
  preference: ThemePreference;
  systemTheme: ResolvedTheme;
  resolvedTheme: ResolvedTheme;
  headwordFont: HeadwordFontPreference;
  uiScaleMode: UiScaleMode;
  uiScale: number;
  setPreference: (preference: ThemePreference) => void;
  toggleTwoState: () => void;
  setHeadwordFont: (font: HeadwordFontPreference) => void;
  setUiScaleSystem: () => void;
  setUiScale: (scale: number) => void;
  syncFromEnvironment: () => void;
}

const initialPreference = readStoredPreference();
const initialSystem = getSystemTheme();
const initialHeadwordFont = readStoredHeadwordFont();
const initialUiScale = readStoredUiScale();

export const useThemeStore = create<ThemeState>((set, get) => ({
  preference: initialPreference,
  systemTheme: initialSystem,
  resolvedTheme: applyThemeToDocument(initialPreference, initialSystem),
  headwordFont: applyHeadwordFontToDocument(initialHeadwordFont),
  uiScaleMode: initialUiScale.mode,
  uiScale: applyUiScaleToDocument(initialUiScale.mode, initialUiScale.scale),

  setPreference: (preference) => {
    const systemTheme = getSystemTheme();
    try {
      if (preference === 'system') {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, preference);
      }
    } catch {
      // Continue applying in memory even when storage is blocked
    }
    const resolvedTheme = applyThemeToDocument(preference, systemTheme);
    set({ preference, systemTheme, resolvedTheme });
  },

  toggleTwoState: () => {
    const { resolvedTheme, systemTheme } = get();
    const target: ResolvedTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    const nextPreference: ThemePreference = target === systemTheme ? 'system' : target;
    get().setPreference(nextPreference);
  },

  setHeadwordFont: (headwordFont) => {
    try {
      window.localStorage.setItem(HEADWORD_FONT_STORAGE_KEY, headwordFont);
    } catch {
      // Continue applying in memory
    }
    applyHeadwordFontToDocument(headwordFont);
    set({ headwordFont });
  },

  setUiScaleSystem: () => {
    try {
      window.localStorage.removeItem(UI_SCALE_STORAGE_KEY);
    } catch {
      // Continue applying in memory
    }
    const effective = applyUiScaleToDocument('system', 1);
    set({ uiScaleMode: 'system', uiScale: effective });
  },

  setUiScale: (scale) => {
    const clamped = clampUiScale(scale);
    try {
      window.localStorage.setItem(UI_SCALE_STORAGE_KEY, String(clamped));
    } catch {
      // Continue applying in memory
    }
    applyUiScaleToDocument('custom', clamped);
    set({ uiScaleMode: 'custom', uiScale: clamped });
  },

  syncFromEnvironment: () => {
    const preference = readStoredPreference();
    const systemTheme = getSystemTheme();
    const resolvedTheme = applyThemeToDocument(preference, systemTheme);
    const headwordFont = applyHeadwordFontToDocument(readStoredHeadwordFont());
    const storedScale = readStoredUiScale();
    const uiScale = applyUiScaleToDocument(storedScale.mode, storedScale.scale);
    set({
      preference,
      systemTheme,
      resolvedTheme,
      headwordFont,
      uiScaleMode: storedScale.mode,
      uiScale,
    });
  },
}));

let listenersBound = false;

export function bindThemeEnvironmentListeners(): () => void {
  if (typeof window === 'undefined' || listenersBound) {
    return () => {};
  }
  listenersBound = true;

  const mediaQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  const handleMediaChange = () => {
    useThemeStore.getState().syncFromEnvironment();
  };

  const handleStorageChange = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === STORAGE_KEY ||
      event.key === HEADWORD_FONT_STORAGE_KEY ||
      event.key === UI_SCALE_STORAGE_KEY
    ) {
      useThemeStore.getState().syncFromEnvironment();
    }
  };

  mediaQuery?.addEventListener('change', handleMediaChange);
  window.addEventListener('storage', handleStorageChange);

  return () => {
    listenersBound = false;
    mediaQuery?.removeEventListener('change', handleMediaChange);
    window.removeEventListener('storage', handleStorageChange);
  };
}
