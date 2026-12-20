/**
 * skills.test.ts — the skill index from SKILL.md frontmatter, and
 * load_skill, which reads only inside a skill's own folder.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {indexSkills, loadSkillTool, skillIndexText} from '../src/skills.ts';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'husk-agent-skills-'));
test.after(() => fs.rmSync(dir, {recursive: true, force: true}));

function skill(slug: string, text: string): void {
  fs.mkdirSync(path.join(dir, slug, 'references'), {recursive: true});
  fs.writeFileSync(path.join(dir, slug, 'SKILL.md'), text);
}

skill(
  'b-folded',
  '﻿---\r\nname: folded\r\ndescription: >\r\n  one\r\n  two\r\n---\r\nbody\r\n'
);
skill('a-quoted', "---\nname: 'it''s quoted'\ndescription: \"plain\"\n---\n");
skill('c-bare', '# no frontmatter\n');
fs.mkdirSync(path.join(dir, 'd-empty'));
fs.writeFileSync(path.join(dir, 'b-folded', 'references', 'notes.md'), 'notes');
fs.writeFileSync(path.join(dir, 'secret.md'), 'outside');

test('the index reads frontmatter, falls back to the folder, and sorts', async () => {
  const skills = await indexSkills(dir);
  assert.deepEqual(
    skills.map(s => [s.name, s.description]),
    [
      ['c-bare', ''],
      ['folded', 'one two'],
      ["it's quoted", 'plain'],
    ]
  );
  assert.equal(skillIndexText(skills.slice(1, 2)), '- folded: one two');
  assert.deepEqual(await indexSkills(path.join(dir, 'missing')), []);
});

test('load_skill reads a skill and its files, never outside it', async () => {
  const tool = loadSkillTool(await indexSkills(dir));
  const read = async (params: object): Promise<string> => {
    const result = await tool.execute('t', params as never);
    const [first] = result.content;
    return first?.type === 'text' ? first.text : '';
  };
  assert.match(await read({name: 'folded'}), /body/);
  assert.equal(
    await read({name: 'folded', file: 'references/notes.md'}),
    'notes'
  );
  await assert.rejects(read({name: 'folded', file: '../secret.md'}), /outside/);
  await assert.rejects(read({name: 'folded', file: '/etc/hosts'}), /outside/);
  await assert.rejects(read({name: 'nope'}), /Unknown skill/);
});

test('load_skill accepts and keeps an argument it does not know', async () => {
  const {validateToolArguments} = await import('@earendil-works/pi-ai');
  const tool = loadSkillTool([]);
  const schema = JSON.parse(JSON.stringify(tool.parameters));
  assert.equal(schema.type, 'object');
  assert.deepEqual(schema.required, ['name']);
  assert.notEqual(schema.additionalProperties, false);
  assert.deepEqual(
    validateToolArguments(tool, {
      type: 'toolCall',
      id: 'call-1',
      name: tool.name,
      arguments: {name: 'x', extra: true} as never,
    }),
    {name: 'x', extra: true}
  );
});
