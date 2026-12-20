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

const NAME = /^[a-z][a-z0-9-]*$/;
const PREFIX = /^[A-Z][A-Z0-9_]*$/;

/** Checks an identity once, at startup, so a typo fails loudly rather than late. */
export function defineIdentity(identity: AgentIdentity): AgentIdentity {
  if (!NAME.test(identity.name)) {
    throw new Error(
      `Agent name must be lowercase letters, digits and dashes: ${identity.name}`
    );
  }
  if (!PREFIX.test(identity.envPrefix)) {
    throw new Error(
      `Agent envPrefix must be uppercase letters, digits and underscores: ${identity.envPrefix}`
    );
  }
  if (identity.herdrAgent !== undefined && !NAME.test(identity.herdrAgent)) {
    throw new Error(
      `Agent herdrAgent must be lowercase letters, digits and dashes: ${identity.herdrAgent}`
    );
  }
  return Object.freeze({...identity});
}

/** `<envPrefix>_<suffix>`, e.g. envName(identity, 'STATE_FILE'). */
export function envName(identity: AgentIdentity, suffix: string): string {
  return `${identity.envPrefix}_${suffix}`;
}
