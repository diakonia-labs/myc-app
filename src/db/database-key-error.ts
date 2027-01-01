export type DatabaseKeyProblem = 'missing' | 'invalid';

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
