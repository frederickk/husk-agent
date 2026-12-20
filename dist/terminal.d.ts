import readline from 'node:readline/promises';
/** True when a person can answer prompts: stdin is a terminal, not a pipe. */
export declare const isInteractive: () => boolean;
/**
 * The one readline over stdin. The REPL and tools that ask the user something
 * share it, because two interfaces on one stdin both receive every keystroke.
 */
export declare function terminal(): readline.Interface;
/** Asks one line on stderr; the signal cancels the question with the turn. */
export declare function ask(prompt: string, signal?: AbortSignal): Promise<string>;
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
export declare function choose(question: string, options: readonly string[], { initial, fallback, signal }?: ChooseOptions): Promise<number>;
/** Closes the shared readline so the process can exit. */
export declare function closeTerminal(): void;
