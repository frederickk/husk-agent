# husk-agent

v0.1.0

> The common core of Husk's command-line agents. Each agent is its own tool,
> with its own commands and model tools; the parts every one of them needs
> live here, so a fix or an upgrade happens once and each tool takes it by
> updating one dependency.

---

## What's in it

| Module                               | Does                                                                                                                                                            |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defineIdentity`, `envName`          | The agent's names: command name, variable prefix, harness name. Every module below derives its files and variables from them                                    |
| `createStateReporter`                | Reports `working`, `blocked`, `idle` and `done` to [herdr](https://herdr.dev) panes and to `<PREFIX>_STATE_FILE`; `whileBlocked` wraps a question to the person |
| `loadKeys`                           | Loads `HUSK_KEYS_FILE` (only `*_KEY`, `*_TOKEN`, `*_SECRET`), then the tool's `.env`; the shell wins over both                                                  |
| `createEnvFile`                      | Edits the tool's `.env` in place, owner-only; `<PREFIX>_ENV_PATH` moves it                                                                                      |
| `createStore`                        | Per-user JSON under `$XDG_CONFIG_HOME/<name>` (or `~/.config/<name>`), written owner-only through a temp file                                                   |
| `stylesFor`, `out`, `err`, `bold`, … | ANSI styles per stream: each of stdout and stderr is coloured only when it is a terminal, and never with `NO_COLOR`                                             |
| `ask`, `choose`, `terminal`, …       | One shared readline over stdin; `choose` draws a numbered ❯ menu a screen-reading harness can answer                                                            |
| `indexSkills`, `loadSkillTool`       | Skills from `<dir>/<slug>/SKILL.md` frontmatter, and the `load_skill` tool, confined to each skill's folder                                                     |
| `defineTool`, `textResult`           | Helpers for pi agent tools                                                                                                                                      |
| `printJson`, `isoTime`, `runMain`, … | The conventions for one-shot commands, below                                                                                                                    |

## Use it

```sh
pnpm add github:frederickk/husk-agent#v0.1.0
```

Pin a tag. Tags are immutable (see [Releases](#releases)), so a tool built
from its own tag always gets the same core. `@earendil-works/pi-agent-core`
and `@earendil-works/pi-schema` are peer dependencies: the tool installs them.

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

Tools usually keep a small module of their own, e.g. `src/agent-state.ts`,
that builds these once from the identity and exports the results, so the
rest of the tool imports what it always did.

## One-shot command conventions

Commands that print and exit (`info`, `list`, `cost`, …) are called by scripts
and other agents, so every Husk agent's behave the same way:

- They never prompt and never read stdin.
- Results go to stdout. `--json` output is indented two spaces and ends in a
  newline (`printJson`).
- A failure exits 1 with one line on stderr: `error <reason>` (`runMain`,
  `oneLine`).
- Times are UTC ISO 8601 with milliseconds and `Z` (`isoTime`).
- Keys are `snake_case`. An absent value is `null`, never a missing key.
- Money fields end in `_usd` and hold raw numbers. Paths are absolute.
- An empty list is `[]` with exit 0.
- `--version` prints only the version number.

## Harness state

Inside a herdr pane (`HERDR_ENV=1`), an agent reports `working`, `blocked` and
`idle` with `herdr pane report-agent`, and releases the pane when it exits.
`blocked` means waiting on a person in the middle of a turn or at startup,
with the question as its message; waiting at the prompt between turns is
`idle`. For any other harness, `<PREFIX>_STATE_FILE=<path>` gets the same as
JSON on every change:

```json
{
  "agent": "acme-cli",
  "state": "working",
  "message": "",
  "pid": 4242,
  "updated_at": "2026-12-20T15:00:00.000Z"
}
```

with `done` at exit. Reporting is best effort and never fails a run.

## Develop

```sh
pnpm install
pnpm test            # typecheck and the test suite
pnpm lint            # prettier and typecheck
pnpm build           # compile src/ to dist/
pnpm check:dist      # dist/ matches src/
pnpm test:consumer   # install the packed package in a scratch project and use it
```

`dist/` is committed. Tools install this package from a git tag without
running install scripts, and Node won't strip TypeScript types from files in
`node_modules`, so the compiled JavaScript has to be in the tag. After
changing `src/`, run `pnpm build` and commit `dist/` with it;
`pnpm check:dist` fails when they differ.

## Releases

Each release is an annotated git tag `vX.Y.Z` matching `package.json` and the
version at the top of this README. Tools pin the core by tag, so a tag must
mean the same code forever.

- **Tags are immutable.** Never move, delete or re-push one, and never
  force-push `main` over a tagged commit.
- **A fix after release is a new version**, even to docs.
- **Breaking changes bump the minor version** while the core is 0.x, and the
  tag's message says what a tool must change.
- Before tagging: `pnpm test`, `pnpm lint`, `pnpm check:dist` and
  `pnpm test:consumer` all pass.

[docs/DESIGN.md](docs/DESIGN.md) is the plan for what moves into the core
next.

## License

[MIT](LICENSE)
