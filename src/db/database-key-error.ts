export type DatabaseKeyProblem = 'missing' | 'invalid';
/** `create` chooses the password of a new database; `enter` opens an existing one. */
export type PasswordMode = 'create' | 'enter';

/**
 * There is data on the device, but not the key that opens it. Nothing may be
 * deleted or created in its place: the key could become available again.
 */
export class DatabaseKeyError extends Error {
  readonly problem: DatabaseKeyProblem;

  constructor(problem: DatabaseKeyProblem, options?: ErrorOptions) {
    super(`The database key is ${problem}.`, options);
    this.name = 'DatabaseKeyError';
    this.problem = problem;
  }
}

/**
 * The computer has nowhere safe to keep the key (Linux without a keyring), so
 * it depends on a password. Also thrown when the password is not the right one.
 */
export class PasswordNeededError extends Error {
  readonly mode: PasswordMode;

  constructor(mode: PasswordMode) {
    super('The database needs a password.');
    this.name = 'PasswordNeededError';
    this.mode = mode;
  }
}
