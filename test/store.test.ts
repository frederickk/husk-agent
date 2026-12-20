/**
 * store.test.ts — per-user JSON under XDG_CONFIG_HOME/<name>, owner-only.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {defineIdentity} from '../src/identity.ts';
import {createStore} from '../src/store.ts';

const identity = defineIdentity({name: 'acme-cli', envPrefix: 'ACME_CLI'});

test('JSON round-trips under XDG_CONFIG_HOME/<name>, owner-only', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'husk-agent-store-'));
  const before = process.env.XDG_CONFIG_HOME;
  process.env.XDG_CONFIG_HOME = dir;
  try {
    const store = createStore(identity);
    assert.equal(store.configDir, path.join(dir, 'acme-cli'));
    assert.equal(await store.readJson('none.json'), undefined);
    await store.writeJson('login.json', {token: 'x'});
    assert.deepEqual(await store.readJson('login.json'), {token: 'x'});
    const file = path.join(store.configDir, 'login.json');
    assert.equal(fs.statSync(file).mode & 0o777, 0o600);
    assert.equal(fs.statSync(store.configDir).mode & 0o777, 0o700);
    assert.deepEqual(fs.readdirSync(store.configDir), ['login.json']);
  } finally {
    if (before === undefined) delete process.env.XDG_CONFIG_HOME;
    else process.env.XDG_CONFIG_HOME = before;
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('an empty XDG_CONFIG_HOME counts as unset', () => {
  const before = process.env.XDG_CONFIG_HOME;
  process.env.XDG_CONFIG_HOME = '';
  try {
    assert.equal(
      createStore(identity).configDir,
      path.join(os.homedir(), '.config', 'acme-cli')
    );
  } finally {
    if (before === undefined) delete process.env.XDG_CONFIG_HOME;
    else process.env.XDG_CONFIG_HOME = before;
  }
});
