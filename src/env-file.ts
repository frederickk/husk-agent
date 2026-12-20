import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {type AgentIdentity, envName} from './identity.ts';

/** Edits a tool's .env in place: the keys it saves for the person. */
export interface EnvFile {
  /** The file's path: `<envPrefix>_ENV_PATH` when set (tests, custom locations), else the default. */
  path(): string;
  /** The file's text, or '' when it doesn't exist. */
  read(): string;
  /**
   * Sets KEY=value, replacing an existing assignment in place or appending
   * one. Comments and other keys are preserved. Creates the file if absent.
   */
  upsert(key: string, value: string): void;
  /** Removes any assignment of KEY, leaving the rest of the file untouched. */
  remove(key: string): void;
}

const keyLine = (key: string) => new RegExp(`^${key}=`);

/**
 * `defaultPath` is usually the project root's .env, e.g.
 * `new URL('../.env', import.meta.url)` from the tool's src/.
 */
export function createEnvFile(
  identity: AgentIdentity,
  defaultPath: string | URL
): EnvFile {
  const override = envName(identity, 'ENV_PATH');
  const filePath = (): string =>
    process.env[override] ||
    (typeof defaultPath === 'string'
      ? defaultPath
      : fileURLToPath(defaultPath));

  const read = (): string => {
    try {
      return fs.readFileSync(filePath(), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return '';
      throw error;
    }
  };

  /** Owner-only: the file holds secrets and lives in the project directory. */
  const write = (content: string): void => {
    const file = filePath();
    fs.writeFileSync(file, content, {mode: 0o600});
    fs.chmodSync(file, 0o600); // writeFileSync's mode is ignored when the file already exists
  };

  return {
    path: filePath,
    read,
    upsert(key, value) {
      const lines = read().split('\n');
      const index = lines.findIndex(line => keyLine(key).test(line));
      const next = `${key}=${value}`;
      if (index >= 0) {
        lines[index] = next;
      } else {
        if (lines.length > 0 && lines.at(-1) === '') lines.pop();
        lines.push(next);
      }
      write(
        `${lines.filter((line, i) => line !== '' || i < lines.length - 1).join('\n')}\n`
      );
    },
    remove(key) {
      const content = read();
      if (!content) return;
      const kept = content.split('\n').filter(line => !keyLine(key).test(line));
      write(kept.join('\n'));
    },
  };
}
