import { create } from 'zustand';
import { en } from '@/i18n/en';
import type { AppLocale, LocaleMessages } from '@/i18n/types';
import { zhCN } from '@/i18n/zh-CN';
import { zhTW } from '@/i18n/zh-TW';

export const LOCALE_STORAGE_KEY = 'konla-locale';

export const MESSAGES_BY_LOCALE: Record<AppLocale, LocaleMessages> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  en,
};

function readInitialLocale(): AppLocale {
  try {
    const stored =
      typeof localStorage !== 'undefined' ? localStorage.getItem(LOCALE_STORAGE_KEY) : null;
    if (stored === 'zh-TW' || stored === 'en' || stored === 'zh-CN') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'zh-CN';
}

function applyLocaleToDocument(locale: AppLocale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  document.title = MESSAGES_BY_LOCALE[locale].app.documentTitle;
}

export interface LocaleState {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
}

const initialLocale = readInitialLocale();
applyLocaleToDocument(initialLocale);

export const useLocaleStore = create<LocaleState>((set) => ({
  locale: initialLocale,
  setLocale: (locale) => {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage errors
    }
    applyLocaleToDocument(locale);
    set({ locale });
  },
}));
