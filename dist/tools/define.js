/*
 * Pi types a tool by its parameter schema, but the agent holds a mixed list.
 * This is the one place that widens a typed tool into that list.
 */
export function defineTool(tool) {
    return tool;
}
/** A plain-text tool result. */
export function textResult(text, options = {}) {
    return {
        content: [{ type: 'text', text }],
        details: options.details,
        ...(options.isError ? { isError: true } : {}),
    };
}
