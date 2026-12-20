/**
 * colors.test.ts — each stream decides its own colour, so piped stdout stays
 * plain while a terminal stderr keeps its styles.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {stylesFor} from '../src/colors.ts';

const ESC = '\x1b[';

test('a terminal stream gets styles; a piped one gets plain text', () => {
  assert.equal(stylesFor({isTTY: true}).bold('x'), `${ESC}1mx${ESC}0m`);
  assert.equal(stylesFor({isTTY: false}).bold('x'), 'x');
  assert.equal(stylesFor({}).dim('x'), 'x');
  assert.equal(
    stylesFor({isTTY: false}).link('https://x.test'),
    'https://x.test'
  );
});

test('NO_COLOR turns styles off even on a terminal', () => {
  process.env.NO_COLOR = '1';
  try {
    assert.equal(stylesFor({isTTY: true}).red('x'), 'x');
    assert.equal(stylesFor({isTTY: true}).link('a', 'b'), 'b');
  } finally {
    delete process.env.NO_COLOR;
  }
});
