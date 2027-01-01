import { File } from 'expo-file-system';

type SavedLanguage = typeof import('./saved-language');

// jest.setup.ts replaces the mobile one.
const native = jest.requireActual<SavedLanguage>('./saved-language');
const web = jest.requireActual<SavedLanguage>('./saved-language.web');

// A disk with room for the only file that is used.
let mockContent: string | null = null;
jest.mock('expo-file-system', () => ({
  Paths: { document: 'documents' },
  File: jest.fn(() => ({
    get exists() {
      return mockContent !== null;
    },
    textSync: () => mockContent,
    writeSync: (content: string) => {
      mockContent = content;
    },
  })),
}));

const items = new Map<string, string>();
const storage = {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
};

beforeEach(() => {
  mockContent = null;
  items.clear();
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
});

describe.each([
  ['mobile', native],
  ['web', web],
])('on %s', (_, { readSavedLanguage, saveLanguage }) => {
  it('has none until one is saved', () => {
    expect(readSavedLanguage()).toBeNull();
  });

  it('keeps the last one', () => {
    saveLanguage('es');
    saveLanguage('en');
    expect(readSavedLanguage()).toBe('en');
  });
});

it('does not stop the app if it cannot be read', () => {
  jest.mocked(File).mockImplementationOnce(() => {
    throw new Error('Not available.');
  });
  Object.defineProperty(globalThis, 'localStorage', {
    get() {
      throw new Error('Not available.');
    },
    configurable: true,
  });

  expect(native.readSavedLanguage()).toBeNull();
  expect(web.readSavedLanguage()).toBeNull();
});
