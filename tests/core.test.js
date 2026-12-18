import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import * as govjucks from '../index.js';

describe('govjucks.configure', () => {
  let tempdir;

  before(() => {
    tempdir = fs.mkdtempSync(path.join(os.tmpdir(), 'templates'));
  });

  after(() => {
    govjucks.reset();
    fs.rmSync(tempdir, { recursive: true, force: true });
  });

  it('should cache templates by default', () => {
    govjucks.configure(tempdir);

    fs.writeFileSync(tempdir + '/test.html', '{{ name }}', 'utf-8');
    assert.equal(govjucks.render('test.html', { name: 'foo' }), 'foo');

    fs.writeFileSync(tempdir + '/test.html', '{{ name }}-changed', 'utf-8');
    assert.equal(govjucks.render('test.html', { name: 'foo' }), 'foo');
  });

  it('should not cache templates with {noCache: true}', () => {
    govjucks.configure(tempdir, { noCache: true });

    fs.writeFileSync(tempdir + '/test.html', '{{ name }}', 'utf-8');
    assert.equal(govjucks.render('test.html', { name: 'foo' }), 'foo');

    fs.writeFileSync(tempdir + '/test.html', '{{ name }}-changed', 'utf-8');
    assert.equal(govjucks.render('test.html', { name: 'foo' }), 'foo-changed');
  });
});
