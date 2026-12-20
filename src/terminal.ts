import {emitKeypressEvents, type Key} from 'node:readline';
import readline from 'node:readline/promises';

let shared: readline.Interface | undefined;

/** True when a person can answer prompts: stdin is a terminal, not a pipe. */
export const isInteractive = (): boolean => Boolean(process.stdin.isTTY);

/**
 * The one readline over stdin. The REPL and tools that ask the user something
 * share it, because two interfaces on one stdin both receive every keystroke.
 */
export function terminal(): readline.Interface {
  shared ??= readline.createInterface({
    input: process.stdin,
    output: process.stderr,
  });
  return shared;
}

/** Asks one line on stderr; the signal cancels the question with the turn. */
export async function ask(
  prompt: string,
  signal?: AbortSignal
): Promise<string> {
  const answer = await terminal().question(prompt, signal ? {signal} : {});
  return answer.trim();
}

/** How `choose` may be answered besides ↑/↓ and Enter. */
export interface ChooseOptions {
  /** The option selected at first. */
  readonly initial?: number;
  /** What Esc picks. */
  readonly fallback?: number;
  readonly signal?: AbortSignal;
}

/**
 * Asks with a menu on stderr and resolves to the chosen option's index. It's
 * drawn the way Claude Code draws one, a ❯ before the selected option and
 * the options numbered, so a harness that reads the screen (such as wherdr) can show
 * the options and answer with the same keys: ↑/↓ then Enter. A number picks
 * its option, as does a letter only one option starts with (y, n).
 *
 * The shared readline keeps stdin while the menu reads it, so its keypress
 * listeners are set aside and put back after.
 */
export async function choose(
  question: string,
  options: readonly string[],
  {initial = 0, fallback = initial, signal}: ChooseOptions = {}
): Promise<number> {
  const input = process.stdin;
  let selected = initial;
  const line = (i: number): string =>
    `${i === selected ? '❯' : ' '} ${i + 1}. ${options[i]}`;
  const draw = (redraw: boolean): void => {
    if (redraw) process.stderr.write(`\x1b[${options.length}A`);
    for (let i = 0; i < options.length; i++) {
      process.stderr.write(`\r\x1b[2K${line(i)}\n`);
    }
  };
  // The blank line ends the question, for a harness that joins wrapped lines.
  process.stderr.write(`\n${question}\n`);
  draw(false);

  const saved = input.listeners('keypress') as ((...args: unknown[]) => void)[];
  const wasRaw = input.isTTY ? input.isRaw : false;
  const wasPaused = input.isPaused();
  emitKeypressEvents(input);
  input.removeAllListeners('keypress');
  if (input.isTTY) input.setRawMode(true);
  input.resume();

  try {
    return await new Promise<number>((resolve, reject) => {
      const done = (index: number): void => {
        selected = index;
        draw(true);
        cleanup();
        resolve(index);
      };
      const onAbort = (): void => {
        cleanup();
        reject(signal?.reason ?? new Error('aborted'));
      };
      const onKey = (text: string | undefined, key?: Key): void => {
        if (key?.ctrl && key.name === 'c') {
          // What readline does with Ctrl+C: the REPL's handler cancels the turn.
          if (shared && shared.listenerCount('SIGINT') > 0)
            shared.emit('SIGINT');
          else process.kill(process.pid, 'SIGINT');
          return;
        }
        if (key?.name === 'up' || key?.name === 'down') {
          const step = key.name === 'up' ? -1 : 1;
          selected = (selected + step + options.length) % options.length;
          draw(true);
          return;
        }
        if (key?.name === 'return' || key?.name === 'enter')
          return done(selected);
        if (key?.name === 'escape') return done(fallback);
        const digit = Number(text);
        if (Number.isInteger(digit) && digit >= 1 && digit <= options.length) {
          return done(digit - 1);
        }
        const letter = text?.toLowerCase();
        const matches = options.flatMap((option, i) =>
          letter && option.toLowerCase().startsWith(letter) ? [i] : []
        );
        if (matches.length === 1) done(matches[0]!);
      };
      const cleanup = (): void => {
        input.removeListener('keypress', onKey);
        signal?.removeEventListener('abort', onAbort);
      };
      if (signal?.aborted) return onAbort();
      signal?.addEventListener('abort', onAbort, {once: true});
      input.on('keypress', onKey);
    });
  } finally {
    for (const listener of saved) input.on('keypress', listener);
    if (input.isTTY) input.setRawMode(wasRaw);
    if (wasPaused) input.pause();
  }
}

/** Closes the shared readline so the process can exit. */
export function closeTerminal(): void {
  shared?.close();
  shared = undefined;
}
