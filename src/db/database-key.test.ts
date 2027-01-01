import * as SecureStore from 'expo-secure-store';

import { getDatabaseKey } from '@/db/database-key';
import { DatabaseKeyError } from '@/db/database-key-error';

jest.mock('expo-crypto', () => ({
  getRandomBytesAsync: async (size: number) =>
    new Uint8Array(jest.requireActual('crypto').randomBytes(size)),
}));
jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'this-device-only',
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

const getItem = jest.mocked(SecureStore.getItemAsync);
const setItem = jest.mocked(SecureStore.setItemAsync);
const KEY = 'ab'.repeat(32);

beforeEach(() => {
  getItem.mockReset().mockResolvedValue(null);
  setItem.mockReset().mockResolvedValue();
});

it('creates a random 256-bit key the first time and saves it only on this device', async () => {
  const key = await getDatabaseKey(() => false);
  const other = await getDatabaseKey(() => false);

  expect(key).toMatch(/^[0-9a-f]{64}$/);
  expect(other).not.toBe(key);
  expect(setItem).toHaveBeenNthCalledWith(1, expect.any(String), key, {
    keychainAccessible: 'this-device-only',
  });
});

it('uses the saved key from then on', async () => {
  getItem.mockResolvedValue(KEY);

  await expect(getDatabaseKey(() => true)).resolves.toBe(KEY);
  expect(setItem).not.toHaveBeenCalled();
});

it('does not return a key that could not be saved', async () => {
  setItem.mockRejectedValue(new Error('no space'));

  await expect(getDatabaseKey(() => false)).rejects.toThrow('no space');
});

it('creates no key if there is already a database', async () => {
  const error = await getDatabaseKey(() => true).catch((e: unknown) => e);

  expect(error).toBeInstanceOf(DatabaseKeyError);
  expect(error).toMatchObject({ problem: 'missing' });
  expect(setItem).not.toHaveBeenCalled();
});

it.each([
  ['cannot be read', () => getItem.mockRejectedValue(new Error('decrypt'))],
  ['is damaged', () => getItem.mockResolvedValue(`${KEY.slice(0, -1)}'`)],
])('keeps the saved key if it %s, and does not reveal it', async (_, arrange) => {
  arrange();
  const error = await getDatabaseKey(() => false).catch((e: unknown) => e);

  expect(error).toMatchObject({ problem: 'invalid' });
  expect(String(error)).not.toContain(KEY.slice(0, 8));
  expect(setItem).not.toHaveBeenCalled();
});
