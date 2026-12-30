import { detectLanguage, resources } from '@/i18n';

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
