/**
 * env-file.test.ts — a tool's .env keeps comments and other keys, stays
 * owner-only, and moves with <PREFIX>_ENV_PATH.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createEnvFile} from '../src/env-file.ts';
import {defineIdentity} from '../src/identity.ts';

const identity = defineIdentity({name: 'acme-cli', envPrefix: 'ACME_CLI'});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'husk-agent-env-'));
const file = path.join(dir, '.env');
const env = createEnvFile(identity, file);
test.after(() => fs.rmSync(dir, {recursive: true, force: true}));

test('a key is added, replaced in place, and removed', () => {
  fs.writeFileSync(file, '# keys\nA=1\nB=2\n');
  env.upsert('C', '3');
  assert.equal(fs.readFileSync(file, 'utf8'), '# keys\nA=1\nB=2\nC=3\n');
  env.upsert('A', 'one');
  assert.equal(fs.readFileSync(file, 'utf8'), '# keys\nA=one\nB=2\nC=3\n');
  env.remove('B');
  assert.equal(env.read(), '# keys\nA=one\nC=3\n');
});

test('a key is matched whole, not by prefix', () => {
  fs.writeFileSync(file, 'TOKEN_OLD=x\nTOKEN=y\n');
  env.remove('TOKEN');
  assert.equal(fs.readFileSync(file, 'utf8'), 'TOKEN_OLD=x\n');
});

test('the file is created owner-only, and made so when it exists', () => {
  fs.rmSync(file, {force: true});
  env.upsert('A', '1');
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  fs.chmodSync(file, 0o644);
  env.upsert('A', '2');
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);
});

test('a missing file reads empty, and removing from it creates nothing', () => {
  const missing = createEnvFile(identity, path.join(dir, 'none', '.env'));
  assert.equal(missing.read(), '');
  missing.remove('A');
  assert.equal(fs.existsSync(path.join(dir, 'none')), false);
});

test('<PREFIX>_ENV_PATH moves the file; a file URL works as the default', () => {
  const other = path.join(dir, 'other.env');
  const fromUrl = createEnvFile(identity, pathToFileURL(file));
  assert.equal(fromUrl.path(), file);
  process.env.ACME_CLI_ENV_PATH = other;
  try {
    assert.equal(fromUrl.path(), other);
    fromUrl.upsert('K', 'v');
    assert.equal(fs.readFileSync(other, 'utf8'), 'K=v\n');
  } finally {
    delete process.env.ACME_CLI_ENV_PATH;
  }
});
