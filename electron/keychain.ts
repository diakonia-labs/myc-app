import type { SafeStorage } from 'electron';

type Keychain = Pick<
  SafeStorage,
  'encryptStringAsync' | 'getSelectedStorageBackend' | 'isAsyncEncryptionAvailable'
>;

/**
 * On Linux without a keyring, Chromium encrypts with a fixed password that
 * anyone can look up, so a key saved that way would not be protected.
 */
export async function isKeychainWeak(
  keychain: Keychain,
  platform: NodeJS.Platform = process.platform,
): Promise<boolean> {
  if (platform !== 'linux') return false;
  const backend = keychain.getSelectedStorageBackend();
  if (backend === 'basic_text' || backend === 'unknown') return true;
  try {
    if (!(await keychain.isAsyncEncryptionAvailable())) return true;
    // The name alone is not enough: it is the same when the keyring service is
    // missing. What was encrypted with the fixed password starts with v10.
    const sample = await keychain.encryptStringAsync('sample');
    return sample.subarray(0, 3).toString() === 'v10';
  } catch {
    return true;
  }
}
