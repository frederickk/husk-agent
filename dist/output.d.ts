/** Prints a value as the JSON a one-shot `--json` command promises. */
export declare function printJson(value: unknown): void;
/**
 * A time as UTC with milliseconds and Z. A value that isn't a time passes
 * through unchanged rather than failing the command.
 */
export declare function isoTime(value: string | number | Date): string;
/** One line: newlines and runs of space collapse, so a reason never wraps the contract. */
export declare function oneLine(text: string): string;
/** The failure line: `error <reason>`, red only when stderr is a terminal. */
export declare function errorLine(error: unknown): string;
/**
 * Runs a CLI's main: a thrown error prints the failure line and sets exit
 * code 1, and `finally` runs either way (e.g. closing the terminal).
 */
export declare function runMain(main: () => Promise<void>, options?: {
    readonly finally?: () => void;
}): Promise<void>;
