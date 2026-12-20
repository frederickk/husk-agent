/**
 * agent-state.test.ts — what a harness reads from <PREFIX>_STATE_FILE:
 * blocked while a person is asked something, then the state from before.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createStateReporter} from '../src/agent-state.ts';
import {defineIdentity} from '../src/identity.ts';

const identity = defineIdentity({
  name: 'acme-cli',
  envPrefix: 'ACME_CLI',
  herdrAgent: 'acme',
});

function withStateFile(run: (read: () => any) => Promise<void>) {
  return async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'husk-agent-state-'));
    const file = path.join(dir, 'nested', 'state.json');
    process.env.ACME_CLI_STATE_FILE = file;
    try {
      await run(() => JSON.parse(fs.readFileSync(file, 'utf8')));
    } finally {
      delete process.env.ACME_CLI_STATE_FILE;
      fs.rmSync(dir, {recursive: true, force: true});
    }
  };
}

test(
  'the record names the agent and uses the prefix for its file',
  withStateFile(async read => {
    const state = createStateReporter(identity);
    state.report('working', 'reading');
    const record = read();
    assert.equal(record.agent, 'acme-cli');
    assert.equal(record.state, 'working');
    assert.equal(record.message, 'reading');
    assert.equal(record.pid, process.pid);
    assert.match(record.updated_at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
    assert.deepEqual(Object.keys(record).sort(), [
      'agent',
      'message',
      'pid',
      'state',
      'updated_at',
    ]);
  })
);

test(
  'whileBlocked reports its question, then restores the state, even on failure',
  withStateFile(async read => {
    const state = createStateReporter(identity);
    state.report('working');
    const answer = await state.whileBlocked('Token needed', async () => {
      assert.equal(read().state, 'blocked');
      assert.equal(read().message, 'Token needed');
      return 'tok';
    });
    assert.equal(answer, 'tok');
    assert.equal(read().state, 'working');
    assert.equal(state.current(), 'working');

    await assert.rejects(
      state.whileBlocked('again', async () => {
        throw new Error('closed');
      })
    );
    assert.equal(read().state, 'working');
  })
);

test(
  'release reports done',
  withStateFile(async read => {
    const state = createStateReporter(identity);
    state.release();
    assert.equal(read().state, 'done');
    assert.equal(read().message, 'session ended');
  })
);

test('without a state file or herdr, reporting does nothing and never throws', () => {
  delete process.env.ACME_CLI_STATE_FILE;
  const state = createStateReporter(identity);
  state.report('working');
  state.release();
  assert.equal(state.current(), 'done');
});
