import type { AgentIdentity } from './identity.ts';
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
export declare function createStore(identity: AgentIdentity): Store;
