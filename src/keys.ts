import fs from 'node:fs';
import {parseEnv} from 'node:util';

/** Names a shared keys file may set: keys, tokens and secrets only. */
const SECRET_NAME = /(_KEY|_TOKEN|_SECRET)$/;

/**
 * Loads Husk's shared keys file (HUSK_KEYS_FILE, by default), then the tool's
 * own .env. The shell wins over both, and the shared file over .env, so a key
 * kept once for every Husk tool replaces an older copy in one tool. The shared
 * file may only set names ending in _KEY, _TOKEN or _SECRET. Returns the names
 * it set, so a `config` command can say where a value came from.
 */
export function loadKeys(options: {
  /** The tool's .env. */
  readonly envFile: string | URL;
  /** Defaults to process.env.HUSK_KEYS_FILE. */
  readonly sharedKeysFile?: string;
}): Set<string> {
  const loaded = new Set<string>();
  const shared = options.sharedKeysFile ?? process.env.HUSK_KEYS_FILE;
  const files: Array<{file: string | URL; keysOnly: boolean}> = [
    ...(shared ? [{file: shared, keysOnly: true}] : []),
    {file: options.envFile, keysOnly: false},
  ];
  for (const {file, keysOnly} of files) {
    if (!fs.existsSync(file)) continue;
    for (const [key, value] of Object.entries(
      parseEnv(fs.readFileSync(file, 'utf8'))
    )) {
      if (keysOnly && !SECRET_NAME.test(key)) continue;
      if (process.env[key] === undefined && value) {
        process.env[key] = value;
        loaded.add(key);
      }
    }
  }
  return loaded;
}
