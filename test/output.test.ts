/**
 * output.test.ts — the one-shot command conventions: JSON on stdout, UTC
 * times, and one failure line with exit 1.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  errorLine,
  isoTime,
  oneLine,
  printJson,
  runMain,
} from '../src/output.ts';

function capture(stream: NodeJS.WriteStream, run: () => Promise<void> | void) {
  const original = stream.write.bind(stream);
  let text = '';
  stream.write = ((chunk: string) => {
    text += chunk;
    return true;
  }) as typeof stream.write;
  return Promise.resolve()
    .then(run)
    .finally(() => {
      stream.write = original;
    })
    .then(() => text);
}

test('printJson indents two spaces and ends in a newline', async () => {
  const text = await capture(process.stdout, () =>
    printJson({a_b: null, list: []})
  );
  assert.equal(text, '{\n  "a_b": null,\n  "list": []\n}\n');
});

test('isoTime is UTC with milliseconds and Z, and passes a non-time through', () => {
  assert.equal(
    isoTime('2026-12-01T12:00:00+02:00'),
    '2026-12-01T10:00:00.000Z'
  );
  assert.equal(isoTime(0), '1970-01-01T00:00:00.000Z');
  assert.equal(
    isoTime(new Date(Date.UTC(2026, 0, 2))),
    '2026-01-02T00:00:00.000Z'
  );
  assert.equal(isoTime('not a time'), 'not a time');
});

test('oneLine collapses newlines and runs of space', () => {
  assert.equal(
    oneLine(' Service 500:\n  bad\tgateway '),
    'Service 500: bad gateway'
  );
});

test('a failure prints `error <reason>` on stderr and sets exit code 1', async () => {
  const before = process.exitCode;
  let finished = false;
  const text = await capture(process.stderr, () =>
    runMain(
      async () => {
        throw new Error('No token: set ACME_TOKEN');
      },
      {finally: () => (finished = true)}
    )
  );
  try {
    // stderr isn't a terminal under the test runner, so no colour
    assert.equal(text, 'error No token: set ACME_TOKEN\n');
    assert.equal(process.exitCode, 1);
    assert.ok(finished);
    assert.equal(errorLine('plain'), 'error plain\n');
  } finally {
    process.exitCode = before;
  }
});

test('success leaves the exit code alone', async () => {
  const before = process.exitCode;
  await runMain(async () => undefined);
  assert.equal(process.exitCode, before);
});
