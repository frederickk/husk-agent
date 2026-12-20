/**
 * keys.test.ts — the shell wins, then the shared keys file (secrets only),
 * then the tool's own .env.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadKeys} from '../src/keys.ts';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'husk-agent-keys-'));
const shared = path.join(dir, 'keys.env');
const own = path.join(dir, '.env');
const NAMES = [
  'HA_SHELL_KEY',
  'HA_SHARED_KEY',
  'HA_BOTH_TOKEN',
  'HA_SETTING',
  'HA_OWN_SETTING',
  'HA_EMPTY_KEY',
];
const clear = () => NAMES.forEach(name => delete process.env[name]);
test.beforeEach(clear);
test.after(() => {
  clear();
  fs.rmSync(dir, {recursive: true, force: true});
});

test('precedence: shell, then the shared file, then .env', () => {
  fs.writeFileSync(
    shared,
    'HA_SHELL_KEY=shared\nHA_SHARED_KEY=shared\nHA_BOTH_TOKEN=shared\n'
  );
  fs.writeFileSync(own, 'HA_BOTH_TOKEN=own\nHA_OWN_SETTING=own\n');
  process.env.HA_SHELL_KEY = 'shell';
  const loaded = loadKeys({envFile: own, sharedKeysFile: shared});
  assert.equal(process.env.HA_SHELL_KEY, 'shell');
  assert.equal(process.env.HA_SHARED_KEY, 'shared');
  assert.equal(process.env.HA_BOTH_TOKEN, 'shared');
  assert.equal(process.env.HA_OWN_SETTING, 'own');
  assert.deepEqual(
    [...loaded].sort(),
    ['HA_BOTH_TOKEN', 'HA_OWN_SETTING', 'HA_SHARED_KEY'].sort()
  );
});

test('the shared file sets only keys, tokens and secrets, and skips empty values', () => {
  fs.writeFileSync(shared, 'HA_SETTING=x\nHA_EMPTY_KEY=\n');
  fs.writeFileSync(own, '');
  loadKeys({envFile: own, sharedKeysFile: shared});
  assert.equal(process.env.HA_SETTING, undefined);
  assert.equal(process.env.HA_EMPTY_KEY, undefined);
});

test('HUSK_KEYS_FILE is the default shared file; missing files are skipped', () => {
  fs.writeFileSync(shared, 'HA_SHARED_KEY=from-env\n');
  process.env.HUSK_KEYS_FILE = shared;
  try {
    loadKeys({envFile: path.join(dir, 'missing.env')});
    assert.equal(process.env.HA_SHARED_KEY, 'from-env');
  } finally {
    delete process.env.HUSK_KEYS_FILE;
  }
});
