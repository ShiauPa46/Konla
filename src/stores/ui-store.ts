import { create } from 'zustand';

const CHRISTMAS_ENABLED_KEY = 'konla-christmas-enabled';
const CHRISTMAS_SNOW_KEY = 'konla-christmas-snow';
const CHRISTMAS_GREETING_KEY = 'konla-christmas-greeting';

function readBoolPref(key: string, fallback: boolean): boolean {
  try {
    const val = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (val === '0') return false;
    if (val === '1') return true;
  } catch {
    // Ignore storage access errors
  }
  return fallback;
}

function writeBoolPref(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export interface UiState {
  /** 移动端是否处于二级详情页（如词条编辑区），用于隐藏底部 Tab Bar 与子工具栏 */
  mobileDetailOpen: boolean;
  setMobileDetailOpen: (open: boolean) => void;

  /** 轻量 Toast 提示（如双击返回退出提示） */
  toastMessage: string | null;
  showToast: (message: string, durationMs?: number) => void;
  clearToast: () => void;

  /** 圣诞节彩蛋与菜单总开关 */
  christmasEnabled: boolean;
  christmasSnowEnabled: boolean;
  christmasGreetingEnabled: boolean;
  setChristmasEnabled: (enabled: boolean) => void;
  setChristmasSnowEnabled: (enabled: boolean) => void;
  setChristmasGreetingEnabled: (enabled: boolean) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiState>((set) => ({
  mobileDetailOpen: false,
  setMobileDetailOpen: (open) => set({ mobileDetailOpen: open }),

  toastMessage: null,
  showToast: (message, durationMs = 2000) => {
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    set({ toastMessage: message });
    toastTimer = setTimeout(() => {
      toastTimer = null;
      set({ toastMessage: null });
    }, durationMs);
  },
  clearToast: () => {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    set({ toastMessage: null });
  },

  christmasEnabled: readBoolPref(CHRISTMAS_ENABLED_KEY, true),
  christmasSnowEnabled: readBoolPref(CHRISTMAS_SNOW_KEY, true),
  christmasGreetingEnabled: readBoolPref(CHRISTMAS_GREETING_KEY, true),

  setChristmasEnabled: (enabled) => {
    writeBoolPref(CHRISTMAS_ENABLED_KEY, enabled);
    set({ christmasEnabled: enabled });
  },
  setChristmasSnowEnabled: (enabled) => {
    writeBoolPref(CHRISTMAS_SNOW_KEY, enabled);
    set({ christmasSnowEnabled: enabled });
  },
  setChristmasGreetingEnabled: (enabled) => {
    writeBoolPref(CHRISTMAS_GREETING_KEY, enabled);
    set({ christmasGreetingEnabled: enabled });
  },
}));
