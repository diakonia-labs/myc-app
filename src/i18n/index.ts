import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import es from './locales/es.json';
import { readSavedLanguage, saveLanguage } from './saved-language';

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

/** The one chosen in Settings or, if none has been chosen yet, the one of the device. */
function initialLanguage(): Language {
  const saved = readSavedLanguage();
  return LANGUAGES.find((language) => language === saved) ?? detectLanguage();
}

/** Changes the language of the whole app and keeps it for the next time. */
export function setLanguage(language: Language): void {
  // eslint-disable-next-line import/no-named-as-default-member -- it is a method of the instance
  void i18n.changeLanguage(language);
  try {
    saveLanguage(language);
  } catch (error) {
    // The app is already in that language: the only loss is choosing it again.
    console.warn('The language could not be saved.', error);
  }
}

// Screen readers and hyphenation on web and desktop depend on <html lang>.
i18n.on('languageChanged', (language) => {
  if (typeof document !== 'undefined') document.documentElement.lang = language;
});

// eslint-disable-next-line import/no-named-as-default-member -- `use` is a method of the instance
void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES,
  // React already escapes the text.
  interpolation: { escapeValue: false },
});

export default i18n;
