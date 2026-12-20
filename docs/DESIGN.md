# Design: one core, many agents

Husk's command-line agents are separate tools with separate jobs, but most of
what makes them agents is the same: how they start, take keys and settings,
talk to a person, report to a harness, choose a model, serve MCP and print
for scripts. When each tool carries its own copy, every fix lands twice and
the copies drift. This package holds the common part once.

## Principles

- **A package, not a template.** Tools depend on a tagged version of the core;
  they don't fork it. A core release reaches every tool as a dependency update
  (Dependabot opens it), never as a hand merge.
- **Configure, don't override.** A tool describes itself (`defineIdentity`) and
  hands the core what's its own: tools, commands, settings, prompt text,
  setup checks. The core never imports a tool.
- **The core owns the contracts.** Anything scripts, harnesses or other agents
  rely on (the one-shot conventions, harness state, the keys file, exit codes)
  is implemented and tested here, so no tool can drift from it alone.
- **Each tool keeps its own release.** Tools pin an exact core tag and keep
  their own version and tags; whatever pins a tool by tag still gets a
  reproducible build.

## Stages

Each stage is its own core release, and each tool adopts it in its own release
with no change in behaviour. A stage is done when every tool runs on it.

### 1. The modules that were already shared (v0.1.0)

Identity; harness state (`createStateReporter`); `loadKeys`; `createEnvFile`;
`createStore`; per-stream colours; the shared terminal (`ask`, `choose`);
skills and `load_skill`; tool helpers; the one-shot output conventions.

Adopting it: a tool adds the dependency, keeps its module files as thin
wrappers that build from its identity, and deletes its copies. Its tests keep
passing unchanged.

### 2. Settings, models and MCP serving

- **Settings:** `config.toml` storage, precedence (flag › shell › `.env` ›
  `config.toml` › built-in) and the `config` / `config set|unset|path|check`
  commands. A tool passes its own setting specs; the core adds the common ones
  (`provider`, `model`, `thinking`, `persona`, `skills`, `once`, `quiet`).
- **Models:** chat providers, credentials and `login`, model resolution
  (`--provider`, `--model`, `provider/model`), thinking levels, and the
  `models` command. The pi version moves here, so a pi upgrade is a core
  release.
- **MCP:** serving tools and skills over stdio, `--skills-only`, and the same
  argument validation the agent loop applies.
- **Setup report:** what `config check` and the `describe_setup` tool show; a
  tool adds its own checks.

### 3. The entry point and the session

- **`createAgentCli({identity, commands, replCommands, settings, tools,
prompt, setupChecks})`:** argument parsing, `--help` assembled from each
  part's own usage lines, dispatch, and `runMain`.
- **The REPL:** the loop, Ctrl+C handling, and the common commands (`/model`,
  `/models`, `/thinking`, `/new`, `/help`, `/quit`). A tool registers its own
  (`/file`, `/budget`, …) with their help lines.
- **The agent:** building the pi agent with the system prompt assembled from
  the core's sections and the tool's, narration, and compaction-safe persona.
- **Install and uninstall scripts:** one script, parameterised by the tool's
  name, repo and MCP registrations.

## Extension points

What a tool supplies, and nothing else:

| Point         | What the tool gives                                        |
| ------------- | ---------------------------------------------------------- |
| Identity      | `name`, `envPrefix`, `herdrAgent`                          |
| Tools         | Its pi agent tools, for the agent and for MCP              |
| Commands      | One-shot subcommands, each with its usage line and handler |
| REPL commands | Slash commands, each with its help line and handler        |
| Settings      | Setting specs beyond the common ones                       |
| Prompt        | Its system-prompt sections                                 |
| Setup checks  | Problems `config check` should report                      |

## A shared test suite

The contracts get one suite, exported so each tool can also run it against
its own built CLI: `--version` prints only the version; one-shot `--json`
output follows the conventions; a failure is one `error` line with exit 1;
harness state is written as documented. A tool's CI runs it, so the contract
holds end to end, not just in the core's unit tests.
