# Husk Agent

v0.1.1

### The common core of Husk's command-line agents.

---

### Overview

**Husk Agent** is the shared plumbing underneath Husk's command-line agents.
Each agent is its own tool, with its own commands and model tools, but they
all need the same things: names, keys, a config store, a terminal, harness
state and output scripts can trust. Rather than copy those from repo to repo
(and watch the copies drift), they live here. A fix lands once and every tool
picks it up by bumping a tag.

| Module                               | Description                                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `defineIdentity`, `envName`          | The agent's names (command, variable prefix, harness name); every module derives its files and variables from them |
| `createStateReporter`                | Reports state to [herdr](https://herdr.dev) and `<PREFIX>_STATE_FILE`; `whileBlocked` wraps a question             |
| `loadKeys`                           | Loads `HUSK_KEYS_FILE` (`*_KEY`, `*_TOKEN`, `*_SECRET` only), then the tool's `.env`; the shell wins               |
| `createEnvFile`                      | Edits the tool's `.env` in place, owner-only; `<PREFIX>_ENV_PATH` moves it                                         |
| `createStore`                        | Per-user JSON in `$XDG_CONFIG_HOME/<name>` (default `~/.config/<name>`), written atomically, owner-only            |
| `stylesFor`, `out`, `err`, `bold`, … | ANSI styles per stream, colored only on a terminal and never with `NO_COLOR`                                       |
| `ask`, `choose`, `terminal`, …       | One shared readline on stdin; `choose` draws a numbered ❯ menu a harness can answer                                |
| `indexSkills`, `loadSkillTool`       | Indexes `<dir>/<slug>/SKILL.md` frontmatter; `load_skill` stays inside each skill's folder                         |
| `defineTool`, `textResult`           | Helpers for [pi](https://github.com/earendil-works/pi) agent tools                                                 |
| `printJson`, `isoTime`, `runMain`, … | [One-shot command](#one-shot-commands) conventions                                                                 |

---

### Getting Started

**Prerequisites**

1. Make sure you have **Node 22.19+** and **pnpm 10+** installed. I recommend
   [nvm](https://github.com/nvm-sh/nvm#installing-and-updating) for handling
   Node versioning; there's an `.nvmrc` in the repo.
2. Your tool installs the [pi](https://github.com/earendil-works/pi) peer
   dependencies
   [`@earendil-works/pi-agent-core`](https://github.com/earendil-works/pi/tree/main/packages/agent)
   and
   [`@earendil-works/pi-schema`](https://github.com/earendil-works/pi/tree/main/packages/schema).

**Install**

1. Add the core, pinned to a tag
   `pnpm add github:frederickk/husk-agent#v0.1.1`
2. Describe your agent with `defineIdentity` and hand it to the modules you
   need (see below)
3. Et voilà!

Always pin a tag. Tags never move (see [Releases](#releases)), so a tool built
from its own tag always gets the same core.

---

### Usage

```ts
import {
  ask,
  createStateReporter,
  createStore,
  defineIdentity,
  loadKeys,
  runMain,
} from 'husk-agent';

const identity = defineIdentity({
  name: 'acme-cli', // config folder, messages, MCP server name
  envPrefix: 'ACME_CLI', // ACME_CLI_STATE_FILE, ACME_CLI_ENV_PATH
  herdrAgent: 'acme', // the name herdr shows; defaults to name
});

loadKeys({envFile: new URL('./.env', import.meta.url)});
const state = createStateReporter(identity);
const store = createStore(identity);

await runMain(async () => {
  const token = await state.whileBlocked('Token needed', () => ask('Token: '));
  // …
});
```

I usually build these once in a small module of the tool's own (e.g.
`src/agent-state.ts`) and import from there, so the rest of the tool doesn't
change.

#### One-shot commands

Commands that print and exit (`info`, `list`, `cost`, …) get called by scripts
and other agents, so every Husk agent behaves the same way:

- Never prompt or read stdin.
- Results go to stdout; `--json` is indented two spaces with a trailing
  newline (`printJson`).
- Failure exits 1 with one line on stderr, `error <reason>` (`runMain`,
  `oneLine`).
- Times are UTC ISO 8601 with milliseconds and `Z` (`isoTime`).
- Keys are `snake_case`; absent values are `null`, never missing.
- Money fields end in `_usd` and hold raw numbers. Paths are absolute.
- An empty list is `[]`, exit 0.
- `--version` prints only the version.

#### Harness state

Inside a [herdr](https://herdr.dev) pane (`HERDR_ENV=1`) the agent reports via
`herdr pane report-agent`:

- **working**
- **blocked** waiting on a person mid-turn or at startup, with the question
  as the message
- **idle** waiting at the prompt between turns

It releases the pane on exit. Any other harness can set
`<PREFIX>_STATE_FILE=<path>` and get each change as JSON, ending with `done`:

```json
{
  "agent": "acme-cli",
  "state": "working",
  "message": "",
  "pid": 4242,
  "updated_at": "2026-12-20T15:00:00.000Z"
}
```

Reporting is best effort and never fails a run.

**Why Herdr?** Husk's agents are custom CLIs, and most agent managers only
treat the big built-in ones (Claude Code, Codex, …) as first-class. I looked
at [nodeterm](https://nodeterm.dev) too, but its context links skip custom
agents entirely. Herdr's controls aren't gated behind recognizing the agent:
any agent can send text to, read and wait on any pane, so one role can drive a
Husk agent exactly the way it drives Claude Code. The one thing Herdr can't
detect for an unknown CLI is whether it's working, blocked or idle, which is
why the agent reports that itself.

---

### Develop

```
$ pnpm install
```

| Command                | Description                                                |
| ---------------------- | ---------------------------------------------------------- |
| `$ pnpm test`          | Typecheck and run the test suite                           |
| `$ pnpm lint`          | Prettier and typecheck                                     |
| `$ pnpm build`         | Compile `src/` to `dist/`                                  |
| `$ pnpm check:dist`    | Make sure `dist/` matches `src/`                           |
| `$ pnpm test:consumer` | Install the packed package in a scratch project and use it |

`dist/` is committed, on purpose. Tools install from a git tag without running
install scripts, and Node won't strip types inside `node_modules`. After
changing `src/`, run `pnpm build` and commit `dist/` with it;
`pnpm check:dist` catches any drift.

---

### Releases

Each release is an annotated tag `vX.Y.Z` matching `package.json` and the
version at the top of this README.

- **Tags are immutable.** Never move, delete or re-push one, or force-push
  `main` over a tagged commit.
- **Any change after release is a new version**, docs included.
- **Breaking changes bump the minor version** while in 0.x; the tag message
  says what tools must change.
- Before tagging, `pnpm test`, `pnpm lint`, `pnpm check:dist` and
  `pnpm test:consumer` must pass.

---

### Roadmap-ish

This is stage one, just the modules every agent already shared. Here's where
I'm headed next (the full plan is in [docs/DESIGN.md](docs/DESIGN.md)).

- Settings, model choice and MCP serving
- One entry point for every agent: argument parsing, `--help` and dispatch
- A shared REPL with the common commands (`/model`, `/new`, `/help`, …)
- Building the [pi](https://github.com/earendil-works/pi) agent itself, with
  the system prompt assembled from core
  and tool
- One install/uninstall script for every tool

---

### Changelog

- v0.1.x
  - American English throughout, leaner README
  - Initial release

---

### License

[MIT](LICENSE)
