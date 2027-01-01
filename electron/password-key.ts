import { randomBytes } from 'node:crypto';

// Node's crypto.argon2 does not work in Electron.
import sodium from 'libsodium-wrappers-sumo';

const KEY_BYTES = 32;
const SALT_BYTES = 16;

/** Nothing here is secret. Without the password, it does not give the key. */
export type PasswordSettings = {
  algorithm: 'argon2id13';
  opslimit: number;
  memlimit: number;
  salt: string;
};

/** Saved with the salt, so that they can be raised without locking anyone out. */
export function newPasswordSettings(): PasswordSettings {
  return {
    algorithm: 'argon2id13',
    opslimit: 3,
    memlimit: 64 * 1024 * 1024,
    salt: randomBytes(SALT_BYTES).toString('base64'),
  };
}

/** Throws if the file is damaged. */
export function parsePasswordSettings(text: string): PasswordSettings {
  const settings = JSON.parse(text) as PasswordSettings;
  if (
    settings.algorithm !== 'argon2id13' ||
    !Number.isInteger(settings.opslimit) ||
    !Number.isInteger(settings.memlimit) ||
    Buffer.from(settings.salt, 'base64').length !== SALT_BYTES
  ) {
    throw new Error('The password settings are damaged.');
  }
  return settings;
}

/** Slow on purpose, so that passwords can't be guessed quickly. */
export async function deriveKey(password: string, settings: PasswordSettings): Promise<string> {
  // eslint-disable-next-line import/no-named-as-default-member -- `ready` is replaced while it loads
  await sodium.ready;
  const key = sodium.crypto_pwhash(
    KEY_BYTES,
    // The same letter with an accent can be typed in more than one way.
    password.normalize('NFKC'),
    Buffer.from(settings.salt, 'base64'),
    settings.opslimit,
    settings.memlimit,
    sodium.crypto_pwhash_ALG_ARGON2ID13,
  );
  return Buffer.from(key).toString('hex');
}
