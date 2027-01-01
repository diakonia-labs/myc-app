import { File, Paths } from 'expo-file-system';

const languageFile = () => new File(Paths.document, 'language.txt');

/**
 * What was saved with `saveLanguage`, or null. It is not in the database, so
 * that it is also known while the database can't be opened.
 */
export function readSavedLanguage(): string | null {
  try {
    const file = languageFile();
    return file.exists ? file.textSync() : null;
  } catch {
    return null; // The language of the device is good enough.
  }
}

export function saveLanguage(language: string): void {
  languageFile().writeSync(language);
}
