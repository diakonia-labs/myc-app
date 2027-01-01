import i18n, { detectLanguage, resources, setLanguage } from '@/i18n';
import { saveLanguage } from '@/i18n/saved-language';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));

const locales = (...codes: string[]) => codes.map((languageCode) => ({ languageCode }));

/** Every key of a translation file. Plural forms count as one key. */
function keysOf(value: object, path = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object'
      ? keysOf(child, `${path}${key}.`)
      : [`${path}${key}`.replace(/_(zero|one|two|few|many|other)$/, '')],
  );
}

describe('detectLanguage', () => {
  it('uses the first device language that the app supports', () => {
    expect(detectLanguage(locales('fr', 'en', 'es'))).toBe('en');
  });

  it('falls back to Spanish', () => {
    expect(detectLanguage(locales('fr', 'de'))).toBe('es');
  });
});

it('has the same keys in Spanish and English', () => {
  const unique = (keys: string[]) => [...new Set(keys)].sort();
  expect(unique(keysOf(resources.en))).toEqual(unique(keysOf(resources.es)));
});

describe('the language when the app opens', () => {
  /** Loads the translations again, as when the app opens. */
  function languageAfterOpening(saved: string | null) {
    let language: string | undefined;
    jest.isolateModules(() => {
      jest
        .mocked(jest.requireMock('@/i18n/saved-language').readSavedLanguage)
        .mockReturnValue(saved);
      language = jest.requireActual('@/i18n').default.language;
    });
    return language;
  }

  it.each([
    ['the one of the device if none was chosen', null, 'en'],
    ['the chosen one', 'es', 'es'],
    ['the one of the device if the saved one is not valid', 'xx', 'en'],
  ])('is %s', (_, saved, expected) => {
    expect(languageAfterOpening(saved)).toBe(expected);
  });
});

describe('setLanguage', () => {
  it('changes it at once and saves it', () => {
    setLanguage('es');
    expect(i18n.t('settings.title')).toBe('Ajustes');
    setLanguage('en');
    expect(i18n.t('settings.title')).toBe('Settings');

    expect(saveLanguage).toHaveBeenLastCalledWith('en');
  });

  it('changes it even if it cannot be saved', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(saveLanguage).mockImplementationOnce(() => {
      throw new Error('The disk is full.');
    });

    setLanguage('es');

    expect(i18n.t('settings.title')).toBe('Ajustes');
    expect(warn).toHaveBeenCalled();
  });
});
