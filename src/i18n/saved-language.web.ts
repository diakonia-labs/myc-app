const KEY = 'myc.language';

/** See saved-language.ts. */
export function readSavedLanguage(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // The language of the device is good enough.
  }
}

export function saveLanguage(language: string): void {
  localStorage.setItem(KEY, language);
}
