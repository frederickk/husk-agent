import {red} from './colors.ts';

/*
 * The conventions every Husk agent's one-shot commands share, so a script or
 * another agent can call any of them the same way:
 *
 * - They never prompt and never read stdin.
 * - Results go to stdout; JSON is indented two spaces and ends in a newline.
 * - A failure exits 1 with one line on stderr: `error <reason>`.
 * - Times are UTC ISO 8601 with milliseconds and Z.
 * - Keys are snake_case; an absent value is null, never a missing key.
 * - Money fields end in _usd and hold raw numbers; paths are absolute.
 * - An empty list is [] with exit 0.
 */

/** Prints a value as the JSON a one-shot `--json` command promises. */
export function printJson(value: unknown): void {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

/**
 * A time as UTC with milliseconds and Z. A value that isn't a time passes
 * through unchanged rather than failing the command.
 */
export function isoTime(value: string | number | Date): string {
  const time =
    value instanceof Date
      ? value.getTime()
      : typeof value === 'number'
        ? value
        : Date.parse(value);
  return Number.isNaN(time) ? String(value) : new Date(time).toISOString();
}

/** One line: newlines and runs of space collapse, so a reason never wraps the contract. */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** The failure line: `error <reason>`, red only when stderr is a terminal. */
export function errorLine(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return `${red('error')} ${message}\n`;
}

/**
 * Runs a CLI's main: a thrown error prints the failure line and sets exit
 * code 1, and `finally` runs either way (e.g. closing the terminal).
 */
export async function runMain(
  main: () => Promise<void>,
  options: {readonly finally?: () => void} = {}
): Promise<void> {
  try {
    await main();
  } catch (error) {
    process.stderr.write(errorLine(error));
    process.exitCode = 1;
  } finally {
    options.finally?.();
  }
}
