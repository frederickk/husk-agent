/**
 * consumer-check.ts — installs the packed package into a scratch project, the
 * way a tool consumes it (no install scripts), and runs a TypeScript consumer
 * against it with Node's type stripping, then typechecks that consumer.
 *
 * This is the check that dist/ is what consumers actually load: Node refuses
 * to strip types from .ts files inside node_modules.
 */

import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'husk-agent-consumer-'));
const run = (command: string, args: string[], cwd: string): string =>
  execFileSync(command, args, {cwd, encoding: 'utf8'});

try {
  const packed = run('pnpm', ['pack', '--pack-destination', work], root)
    .trim()
    .split('\n')
    .at(-1)!;
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8')
  ) as {devDependencies: Record<string, string>};
  const dev = pkg.devDependencies;
  fs.writeFileSync(
    path.join(work, 'package.json'),
    JSON.stringify(
      {
        name: 'consumer',
        private: true,
        type: 'module',
        dependencies: {
          'husk-agent': `file:${packed}`,
          '@earendil-works/pi-agent-core': dev['@earendil-works/pi-agent-core'],
          '@earendil-works/pi-schema': dev['@earendil-works/pi-schema'],
        },
        devDependencies: {
          '@types/node': dev['@types/node'],
          typescript: dev.typescript,
        },
      },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(work, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2023',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        types: ['node'],
        strict: true,
        noEmit: true,
        allowImportingTsExtensions: true,
        erasableSyntaxOnly: true,
        verbatimModuleSyntax: true,
      },
      include: ['consumer.ts'],
    })
  );
  fs.writeFileSync(
    path.join(work, 'consumer.ts'),
    `import {
  createStateReporter,
  defineIdentity,
  isoTime,
  loadSkillTool,
  type StateReporter,
} from 'husk-agent';

const identity = defineIdentity({name: 'acme-cli', envPrefix: 'ACME_CLI'});
const state: StateReporter = createStateReporter(identity);
state.report('working');
const tool = loadSkillTool([]);
if (tool.name !== 'load_skill') throw new Error('load_skill missing');
if (isoTime('2026-12-01T12:00:00+02:00') !== '2026-12-01T10:00:00.000Z') {
  throw new Error('isoTime');
}
console.log('consumer ok', identity.name, state.current());
`
  );
  run(
    'pnpm',
    ['install', '--ignore-scripts', '--config.auto-install-peers=false'],
    work
  );
  process.stdout.write(run('node', ['consumer.ts'], work));
  run(path.join(work, 'node_modules', '.bin', 'tsc'), ['-p', '.'], work);
  process.stdout.write('consumer typechecks\n');
} finally {
  fs.rmSync(work, {recursive: true, force: true});
}
