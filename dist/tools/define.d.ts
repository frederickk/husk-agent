import type { AgentTool, AgentToolResult } from '@earendil-works/pi-agent-core';
import type { Schema } from '@earendil-works/pi-schema';
export declare function defineTool<T extends Schema>(tool: AgentTool<T>): AgentTool;
/** A plain-text tool result. */
export declare function textResult(text: string, options?: {
    readonly isError?: boolean;
    readonly details?: unknown;
}): AgentToolResult<unknown>;
