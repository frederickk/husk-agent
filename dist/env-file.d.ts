import { type AgentIdentity } from './identity.ts';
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
/**
 * `defaultPath` is usually the project root's .env, e.g.
 * `new URL('../.env', import.meta.url)` from the tool's src/.
 */
export declare function createEnvFile(identity: AgentIdentity, defaultPath: string | URL): EnvFile;
