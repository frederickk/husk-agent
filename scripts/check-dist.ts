/**
 * check-dist.ts — fails when the committed dist/ differs from a fresh build.
 *
 * Consumers install this package from a git tag with --ignore-scripts, and
 * Node won't strip types inside node_modules, so dist/ is committed and must
 * match src/. Run `pnpm build` and commit dist/ to fix a failure.
 */

import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const fresh = fs.mkdtempSync(path.join(os.tmpdir(), 'husk-agent-dist-'));

function list(dir: string, base = dir): string[] {
  return fs
    .readdirSync(dir, {withFileTypes: true})
    .flatMap(entry => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory()
        ? list(full, base)
        : [path.relative(base, full)];
    })
    .sort();
}

try {
  execFileSync(
    path.join(root, 'node_modules', '.bin', 'tsc'),
    ['-p', path.join(root, 'tsconfig.build.json'), '--outDir', fresh],
    {stdio: 'inherit'}
  );
  const committed = path.join(root, 'dist');
  const expected = list(fresh);
  const actual = fs.existsSync(committed) ? list(committed) : [];
  const problems = [
    ...expected
      .filter(file => !actual.includes(file))
      .map(file => `missing: dist/${file}`),
    ...actual
      .filter(file => !expected.includes(file))
      .map(file => `stale: dist/${file}`),
    ...expected
      .filter(file => actual.includes(file))
      .filter(
        file =>
          fs.readFileSync(path.join(fresh, file), 'utf8') !==
          fs.readFileSync(path.join(committed, file), 'utf8')
      )
      .map(file => `out of date: dist/${file}`),
  ];
  if (problems.length > 0) {
    process.stderr.write(
      `${problems.join('\n')}\ndist/ doesn't match src/. Run: pnpm build, then commit dist/.\n`
    );
    process.exitCode = 1;
  } else {
    process.stdout.write(`dist/ matches src/ (${expected.length} files)\n`);
  }
} finally {
  fs.rmSync(fresh, {recursive: true, force: true});
}
