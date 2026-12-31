import path from 'node:path';

import { resolveAppFile } from './app-protocol';

const root = path.resolve('/app/dist');

describe('resolveAppFile', () => {
  it('serves the files of the web build', () => {
    expect(resolveAppFile(root, 'app://bundle/@powersync/worker.js')).toBe(
      path.join(root, '@powersync', 'worker.js'),
    );
  });

  it('answers every route with index.html', () => {
    const index = path.join(root, 'index.html');
    expect(resolveAppFile(root, 'app://bundle/')).toBe(index);
    expect(resolveAppFile(root, 'app://bundle/welcome')).toBe(index);
  });

  it.each([
    'app://bundle/..%2f..%2fsecret.txt',
    'app://bundle/%2e%2e%2fdist-other/file.js',
    'app://other/index.html',
    'app://bundle/%E0%A4%A.js',
    'app://bundle/index.html%00.js',
  ])('rejects %s', (url) => {
    expect(resolveAppFile(root, url)).toBeNull();
  });
});
