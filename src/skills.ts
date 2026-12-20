import fs from 'node:fs/promises';
import path from 'node:path';
import type {AgentTool} from '@earendil-works/pi-agent-core';
import {obj, opt, str} from '@earendil-works/pi-schema';
import {defineTool, textResult} from './tools/define.ts';

/** One installed skill: `<root>/<slug>/SKILL.md`. */
export interface Skill {
  readonly name: string;
  readonly description: string;
  readonly file: string;
}

/*
 * Strips YAML quotes. Formatters such as prettier rewrite double quotes to
 * single, where a literal quote is written doubled ('').
 */
function unquote(value: string): string {
  const double = /^"(.*)"$/.exec(value);
  if (double) return double[1] ?? '';
  const single = /^'(.*)'$/.exec(value);
  if (single) return (single[1] ?? '').replace(/''/g, "'");
  return value;
}

/*
 * The frontmatter subset skills use: `key: value` lines, quoted values, and
 * `>` / `|` block scalars whose indented lines continue the value. Tolerates
 * CRLF line endings and a leading byte-order mark.
 */
function frontmatter(text: string): Record<string, string> {
  const normalized = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const match = /^---\n([\s\S]*?)\n---/.exec(normalized);
  if (!match?.[1]) return {};
  const fields: Record<string, string> = {};
  const lines = match[1].split('\n');
  for (let i = 0; i < lines.length; i++) {
    const field = /^([\w-]+):\s*(.*)$/.exec(lines[i] ?? '');
    if (!field?.[1]) continue;
    const value = (field[2] ?? '').trim();
    const block = /^([>|])[+-]?$/.exec(value);
    if (!block) {
      fields[field[1]] = unquote(value);
      continue;
    }
    const body: string[] = [];
    while (i + 1 < lines.length && /^(\s+|$)/.test(lines[i + 1] ?? '')) {
      body.push((lines[++i] ?? '').trim());
    }
    fields[field[1]] = body.join(block[1] === '>' ? ' ' : '\n').trim();
  }
  return fields;
}

/** Reads every skill folder's frontmatter; folders without SKILL.md are skipped. */
export async function indexSkills(dir: string): Promise<Skill[]> {
  const entries = await fs.readdir(dir, {withFileTypes: true}).catch(() => []);
  const skills = await Promise.all(
    entries
      .filter(entry => entry.isDirectory())
      .map(async (entry): Promise<Skill | undefined> => {
        const file = path.join(dir, entry.name, 'SKILL.md');
        const text = await fs.readFile(file, 'utf8').catch(() => undefined);
        if (!text) return undefined;
        const meta = frontmatter(text);
        return {
          name: meta.name || entry.name,
          description: meta.description ?? '',
          file,
        };
      })
  );
  return skills
    .filter((skill): skill is Skill => skill !== undefined)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The skill index for the system prompt, one line each. */
export function skillIndexText(skills: readonly Skill[]): string {
  return skills
    .map(skill => `- ${skill.name}: ${skill.description}`)
    .join('\n');
}

/**
 * Loads a skill's SKILL.md, or one of its references/ or workflows/ files by
 * relative path. Paths are confined to the skill's own folder. The names are
 * in the tool description too, for MCP clients that don't show the server's
 * instructions to their model.
 */
export function loadSkillTool(skills: readonly Skill[]): AgentTool {
  return defineTool({
    name: 'load_skill',
    label: 'Load skill',
    description:
      "Load a skill's instructions by name. Pass `file` to read a file the skill points " +
      'to, relative to the skill, e.g. references/gotchas.md. Skills: ' +
      `${skills.map(skill => skill.name).join(', ')}.`,
    parameters: obj(
      {
        name: str({description: 'Skill name from the skill index'}),
        file: opt(str({description: 'File relative to the skill folder'})),
      },
      // extra arguments are ignored, as they were under TypeBox
      {open: true}
    ),
    async execute(_id, params) {
      const skill = skills.find(candidate => candidate.name === params.name);
      if (!skill) {
        throw new Error(
          `Unknown skill "${params.name}". Known: ${skills.map(s => s.name).join(', ')}`
        );
      }
      const root = path.dirname(skill.file);
      const target = params.file ? path.resolve(root, params.file) : skill.file;
      if (params.file && !target.startsWith(`${root}${path.sep}`)) {
        throw new Error(`"${params.file}" is outside ${params.name}.`);
      }
      return textResult(await fs.readFile(target, 'utf8'), {
        details: {name: params.name, file: params.file ?? null},
      });
    },
  });
}
