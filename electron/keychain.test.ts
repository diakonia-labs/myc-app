import { isKeychainWeak } from './keychain';

type Backend = 'basic_text' | 'gnome_libsecret' | 'kwallet6' | 'unknown';

function keychain(backend: Backend, prefix = 'v11', available = true) {
  return {
    getSelectedStorageBackend: () => backend,
    isAsyncEncryptionAvailable: async () => available,
    encryptStringAsync: async () => Buffer.from(`${prefix}data`),
  };
}

it.each([
  ['a working keyring', keychain('gnome_libsecret'), false],
  ['a working wallet', keychain('kwallet6'), false],
  ['no keyring', keychain('basic_text'), true],
  ['an unknown keyring', keychain('unknown'), true],
  ['a keyring whose service is missing', keychain('gnome_libsecret', 'v10'), true],
  ['a keyring that does not work', keychain('gnome_libsecret', 'v11', false), true],
])('on Linux with %s', async (_, chain, weak) => {
  expect(await isKeychainWeak(chain, 'linux')).toBe(weak);
});

it.each(['darwin', 'win32'] as const)('always trusts the keychain of %s', async (platform) => {
  expect(await isKeychainWeak(keychain('unknown', 'v10'), platform)).toBe(false);
});
