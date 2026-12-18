#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { precompileString } from '../../index.js';

let out = 'window.baseTmpl = ' +
precompileString(
  readFileSync(join(import.meta.dirname, 'views/base.html'), 'utf-8'), {
    name: 'base.html',
    asFunction: true
  }
);

out += 'window.aboutTmpl = ' +
precompileString(
  readFileSync(join(import.meta.dirname, 'views/about.html'), 'utf-8'), {
    name: 'about.html',
    asFunction: true
  }
);

writeFileSync(join(import.meta.dirname, 'js/templates.js'), out, 'utf-8');
writeFileSync(
  join(import.meta.dirname, 'js/govjucks.js'),
  readFileSync(join(import.meta.dirname, '../../browser/govjucks.js'), 'utf-8'),
  'utf-8'
);
