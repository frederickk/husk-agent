import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type {AgentIdentity} from './identity.ts';

/** Per-user state outside the repo: provider logins and settings. */
export interface Store {
  /** `$XDG_CONFIG_HOME/<name>`, or `~/.config/<name>`. */
  readonly configDir: string;
  /** Reads a JSON file from configDir; undefined when it doesn't exist. */
  readJson<T>(file: string): Promise<T | undefined>;
  /** Writes owner-only (0600) via a temp file, so a crash never leaves half a credential file. */
  writeJson(file: string, value: unknown): Promise<void>;
}

/** The config folder is read from XDG_CONFIG_HOME once, when the store is made. */
export function createStore(identity: AgentIdentity): Store {
  const configDir = path.join(
    process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'),
    identity.name
  );
  return {
    configDir,
    async readJson<T>(file: string): Promise<T | undefined> {
      try {
        return JSON.parse(
          await fs.readFile(path.join(configDir, file), 'utf8')
        ) as T;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT')
          return undefined;
        throw error;
      }
    },
    async writeJson(file: string, value: unknown): Promise<void> {
      await fs.mkdir(configDir, {recursive: true, mode: 0o700});
      const target = path.join(configDir, file);
      const temp = `${target}.${process.pid}.tmp`;
      await fs.writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, {
        mode: 0o600,
      });
      await fs.rename(temp, target);
    },
  };
}
