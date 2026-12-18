import { create } from 'zustand';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';
export type HeadwordFontPreference = 'serif' | 'sans';

const STORAGE_KEY = 'konla-color-scheme';
const HEADWORD_FONT_STORAGE_KEY = 'konla-headword-font';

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
  if (typeof window === 'undefined') return 'serif';
  try {
    const value = window.localStorage.getItem(HEADWORD_FONT_STORAGE_KEY);
    if (value === 'sans' || value === 'serif') {
      return value;
    }
  } catch {
    // Ignore storage read blocks
  }
  return 'serif';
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
  setPreference: (preference: ThemePreference) => void;
  toggleTwoState: () => void;
  setHeadwordFont: (font: HeadwordFontPreference) => void;
  syncFromEnvironment: () => void;
}

const initialPreference = readStoredPreference();
const initialSystem = getSystemTheme();
const initialHeadwordFont = readStoredHeadwordFont();

export const useThemeStore = create<ThemeState>((set, get) => ({
  preference: initialPreference,
  systemTheme: initialSystem,
  resolvedTheme: applyThemeToDocument(initialPreference, initialSystem),
  headwordFont: applyHeadwordFontToDocument(initialHeadwordFont),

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

  syncFromEnvironment: () => {
    const preference = readStoredPreference();
    const systemTheme = getSystemTheme();
    const resolvedTheme = applyThemeToDocument(preference, systemTheme);
    const headwordFont = applyHeadwordFontToDocument(readStoredHeadwordFont());
    set({ preference, systemTheme, resolvedTheme, headwordFont });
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
      event.key === HEADWORD_FONT_STORAGE_KEY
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
