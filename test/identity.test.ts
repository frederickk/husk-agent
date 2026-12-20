/**
 * identity.test.ts — an agent's names, checked once at startup.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {defineIdentity, envName} from '../src/identity.ts';

test('a valid identity is frozen and names its variables', () => {
  const identity = defineIdentity({name: 'acme-cli', envPrefix: 'ACME_CLI'});
  assert.ok(Object.isFrozen(identity));
  assert.equal(envName(identity, 'STATE_FILE'), 'ACME_CLI_STATE_FILE');
});

test('a malformed name, prefix or harness name fails at startup', () => {
  assert.throws(
    () => defineIdentity({name: 'Acme CLI', envPrefix: 'ACME'}),
    /name/
  );
  assert.throws(
    () => defineIdentity({name: 'acme', envPrefix: 'acme'}),
    /envPrefix/
  );
  assert.throws(
    () => defineIdentity({name: 'acme', envPrefix: 'ACME', herdrAgent: 'A B'}),
    /herdrAgent/
  );
});
