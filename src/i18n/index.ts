import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import es from './locales/es.json';

export const resources = { es: { translation: es }, en: { translation: en } };

export const LANGUAGES = ['es', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'es';

/** First language of the device that the app supports. */
export function detectLanguage(
  locales: { languageCode: string | null }[] = getLocales(),
): Language {
  for (const { languageCode } of locales) {
    const match = LANGUAGES.find((language) => language === languageCode);
    if (match) return match;
  }
  return DEFAULT_LANGUAGE;
}

// Screen readers and hyphenation on web and desktop depend on <html lang>.
i18n.on('languageChanged', (language) => {
  if (typeof document !== 'undefined') document.documentElement.lang = language;
});

// eslint-disable-next-line import/no-named-as-default-member -- `use` is a method of the instance
void i18n.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES,
  // React already escapes the text.
  interpolation: { escapeValue: false },
});

export default i18n;
