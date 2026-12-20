/** ANSI styles for one output stream. */
export interface Styles {
    readonly bold: (text: string) => string;
    readonly dim: (text: string) => string;
    readonly red: (text: string) => string;
    readonly green: (text: string) => string;
    readonly yellow: (text: string) => string;
    readonly cyan: (text: string) => string;
    /** An OSC 8 terminal hyperlink, so paths and URLs are clickable. */
    readonly link: (target: string, text?: string) => string;
}
/**
 * Styles for text written to `stream`: plain text when that stream is piped
 * or NO_COLOR is set. Each stream decides for itself, so `cli models | less`
 * stays plain while errors on a terminal stderr keep their colour.
 */
export declare function stylesFor(stream: {
    readonly isTTY?: boolean;
}): Styles;
/** Styles for stdout: use these for anything written there. */
export declare const out: Styles;
/** Styles for stderr, where progress, prompts and errors go. */
export declare const err: Styles;
export declare const { bold, dim, red, green, yellow, cyan, link }: Styles;
