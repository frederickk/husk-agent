/**
 * Who an agent is: the names every shared module derives its files,
 * variables and messages from. One identity per command-line tool.
 */
export interface AgentIdentity {
    /** The command name, e.g. `acme-cli`: config folder, messages, MCP server name. */
    readonly name: string;
    /** Prefix for the tool's own variables, e.g. `ACME_CLI` → `ACME_CLI_STATE_FILE`. */
    readonly envPrefix: string;
    /** The short name harnesses show, e.g. `acme`. Defaults to `name`. */
    readonly herdrAgent?: string;
}
/** Checks an identity once, at startup, so a typo fails loudly rather than late. */
export declare function defineIdentity(identity: AgentIdentity): AgentIdentity;
/** `<envPrefix>_<suffix>`, e.g. envName(identity, 'STATE_FILE'). */
export declare function envName(identity: AgentIdentity, suffix: string): string;
