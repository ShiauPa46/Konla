import { create } from 'zustand';
import { en } from './en';
import { zhCN, type TranslationDict } from './zh-CN';

export type LocaleCode = 'zh-CN' | 'en';

interface I18nState {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
}

const dictionaries: Record<LocaleCode, TranslationDict> = {
  'zh-CN': zhCN,
  en,
};

export const useI18nStore = create<I18nState>((set) => ({
  locale: 'zh-CN',
  setLocale: (locale) => set({ locale }),
}));

export function useI18n() {
  const locale = useI18nStore((s) => s.locale);
  const setLocale = useI18nStore((s) => s.setLocale);
  return {
    locale,
    setLocale,
    t: dictionaries[locale],
  };
}
