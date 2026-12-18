import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { execFile } from 'node:child_process';

const rootDir = path.resolve(path.join(import.meta.dirname, '..'));
let precompileBin = path.join(rootDir, 'bin', 'precompile');

if (process.platform === 'win32') {
  precompileBin += '.cmd';
}

function execPrecompile (args, cb) {
  execFile(precompileBin, args, { cwd: rootDir, shell: true }, cb);
}

describe('precompile cli', () => {
  it('should echo a compiled template to stdout', (t, done) => {
    execPrecompile(['tests/templates/item.njk'], (err, stdout, stderr) => {
      if (err) {
        done(err);
        return;
      }
      assert.ok(stdout.includes('window.govjucksPrecompiled'));
      assert.equal(stderr, '');
      done();
    });
  });

  it('should support --name', (t, done) => {
    const args = [
      '--name', 'item.njk',
      'tests/templates/item.njk',
    ];
    execPrecompile(args, (err, stdout, stderr) => {
      if (err) {
        done(err);
        return;
      }
      assert.ok(stdout.includes('"item.njk"'));
      assert.equal(stderr, '');
      done();
    });
  });
});
