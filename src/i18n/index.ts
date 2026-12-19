import { MESSAGES_BY_LOCALE, useLocaleStore } from '@/stores/locale-store';
import type { AppLocale, LocaleMessages } from './types';

export { SUPPORTED_LOCALES, type AppLocale, type LocaleMessages } from './types';
export { zhCN } from './zh-CN';
export { zhTW } from './zh-TW';
export { en } from './en';

export function useI18n(): {
  locale: AppLocale;
  messages: LocaleMessages;
  setLocale: (locale: AppLocale) => void;
} {
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);
  return {
    locale,
    messages: MESSAGES_BY_LOCALE[locale],
    setLocale,
  };
}

export function getMessages(locale: AppLocale): LocaleMessages {
  return MESSAGES_BY_LOCALE[locale];
}
