/**
 * Loads Husk's shared keys file (HUSK_KEYS_FILE, by default), then the tool's
 * own .env. The shell wins over both, and the shared file over .env, so a key
 * kept once for every Husk tool replaces an older copy in one tool. The shared
 * file may only set names ending in _KEY, _TOKEN or _SECRET. Returns the names
 * it set, so a `config` command can say where a value came from.
 */
export declare function loadKeys(options: {
    /** The tool's .env. */
    readonly envFile: string | URL;
    /** Defaults to process.env.HUSK_KEYS_FILE. */
    readonly sharedKeysFile?: string;
}): Set<string>;
