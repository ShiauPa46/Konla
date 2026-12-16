import { create } from 'zustand';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'konla-theme';

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'system') {
    return getSystemPrefersDark() ? 'dark' : 'light';
  }
  return mode;
}

function readStoredMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // ignore storage restriction
  }
  return 'system';
}

export function applyThemeToDocument(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(mode);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themeMode = mode;

    const schemeMeta = document.getElementById('color-scheme-meta');
    if (schemeMeta) {
      schemeMeta.setAttribute('content', mode === 'system' ? 'light dark' : resolved);
    }
    const themeMeta = document.getElementById('theme-color-meta');
    if (themeMeta) {
      themeMeta.setAttribute('content', resolved === 'dark' ? '#16202A' : '#F8F7F2');
    }
  }
  return resolved;
}

interface ThemeState {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  cycleMode: () => void;
  toggleLightDark: () => void;
  syncFromSystem: () => void;
}

const initialMode = readStoredMode();

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: initialMode,
  resolved: resolveTheme(initialMode),
  setMode: (mode) => {
    try {
      if (mode === 'system') {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, mode);
      }
    } catch {
      // ignore storage errors
    }
    const resolved = applyThemeToDocument(mode);
    set({ mode, resolved });
  },
  cycleMode: () => {
    const current = get().mode;
    const next: ThemeMode =
      current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system';
    get().setMode(next);
  },
  toggleLightDark: () => {
    const currentResolved = get().resolved;
    const target: ResolvedTheme = currentResolved === 'dark' ? 'light' : 'dark';
    const systemPrefersDark = getSystemPrefersDark();
    const systemResolved: ResolvedTheme = systemPrefersDark ? 'dark' : 'light';
    // Follow modern-web-guidance: revert to 'system' when target matches current OS preference
    if (target === systemResolved) {
      get().setMode('system');
    } else {
      get().setMode(target);
    }
  },
  syncFromSystem: () => {
    const mode = readStoredMode();
    const resolved = applyThemeToDocument(mode);
    set({ mode, resolved });
  },
}));

let listenersBound = false;

export function initThemeListeners(): () => void {
  if (typeof window === 'undefined') return () => {};
  applyThemeToDocument(useThemeStore.getState().mode);

  if (listenersBound) return () => {};
  listenersBound = true;

  const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
  const onMediaChange = () => {
    useThemeStore.getState().syncFromSystem();
  };
  const onStorageChange = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      useThemeStore.getState().syncFromSystem();
    }
  };

  mediaQuery?.addEventListener?.('change', onMediaChange);
  window.addEventListener('storage', onStorageChange);

  return () => {
    mediaQuery?.removeEventListener?.('change', onMediaChange);
    window.removeEventListener('storage', onStorageChange);
    listenersBound = false;
  };
}
