import { isSQLCipher } from '@op-engineering/op-sqlite';
import { PowerSyncDatabase } from '@powersync/react-native';

import { getDatabaseKey } from '@/db/database-key';
import { openDatabase } from '@/db/open-database';

const mockInit = jest.fn();
jest.mock('@op-engineering/op-sqlite', () => ({
  ANDROID_DATABASE_PATH: '/data/databases/',
  IOS_LIBRARY_PATH: '/Library',
  isSQLCipher: jest.fn(),
}));
jest.mock('@powersync/react-native', () => ({
  PowerSyncDatabase: jest.fn(() => ({ init: mockInit })),
}));
jest.mock('expo-file-system', () => ({ File: jest.fn(() => ({ exists: true })) }));
jest.mock('@/db/database-key', () => ({ getDatabaseKey: jest.fn() }));

const KEY = 'ab'.repeat(32);

beforeEach(() => {
  jest.mocked(PowerSyncDatabase).mockClear();
  jest.mocked(isSQLCipher).mockReturnValue(true);
  jest.mocked(getDatabaseKey).mockResolvedValue(KEY);
  mockInit.mockReset().mockResolvedValue(undefined);
});

it('opens the database with the key of the device', async () => {
  await openDatabase();

  expect(PowerSyncDatabase).toHaveBeenCalledWith(
    expect.objectContaining({
      database: expect.objectContaining({ sqliteOptions: { encryptionKey: `x'${KEY}'` } }),
    }),
  );
});

it('never opens it in a build that would not encrypt it', async () => {
  jest.mocked(isSQLCipher).mockReturnValue(false);

  await expect(openDatabase()).rejects.toThrow('SQLCipher');
  expect(PowerSyncDatabase).not.toHaveBeenCalled();
});

it('reports that the key does not open the database', async () => {
  mockInit.mockRejectedValue(new Error('[op-sqlite] file is not a database'));

  await expect(openDatabase()).rejects.toMatchObject({
    name: 'DatabaseKeyError',
    problem: 'invalid',
  });
});

it('does not blame the key for other errors', async () => {
  const error = new Error('database or disk is full');
  mockInit.mockRejectedValue(error);

  await expect(openDatabase()).rejects.toBe(error);
});
