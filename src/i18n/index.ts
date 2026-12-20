import en from './en.json';
import hi from './hi.json';

export type SupportedLocale = 'en' | 'hi';

export const translations = {
  en,
  hi,
} as const;

export type TranslationDictionary = typeof en;

export function getTranslations(locale: SupportedLocale = 'en'): TranslationDictionary {
  return translations[locale] ?? translations.en;
}
