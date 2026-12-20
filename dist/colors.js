/**
 * Styles for text written to `stream`: plain text when that stream is piped
 * or NO_COLOR is set. Each stream decides for itself, so `cli models | less`
 * stays plain while errors on a terminal stderr keep their colour.
 */
export function stylesFor(stream) {
    const enabled = Boolean(stream.isTTY) && !process.env.NO_COLOR;
    const wrap = (code) => (text) => enabled ? `\x1b[${code}m${text}\x1b[0m` : text;
    return {
        bold: wrap(1),
        dim: wrap(2),
        red: wrap(31),
        green: wrap(32),
        yellow: wrap(33),
        cyan: wrap(36),
        link: (target, text = target) => enabled ? `\x1b]8;;${target}\x1b\\${text}\x1b]8;;\x1b\\` : text,
    };
}
/** Styles for stdout: use these for anything written there. */
export const out = stylesFor(process.stdout);
/** Styles for stderr, where progress, prompts and errors go. */
export const err = stylesFor(process.stderr);
export const { bold, dim, red, green, yellow, cyan, link } = err;
