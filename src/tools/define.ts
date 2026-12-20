import type {AgentTool, AgentToolResult} from '@earendil-works/pi-agent-core';
import type {Schema} from '@earendil-works/pi-schema';

/*
 * Pi types a tool by its parameter schema, but the agent holds a mixed list.
 * This is the one place that widens a typed tool into that list.
 */
export function defineTool<T extends Schema>(tool: AgentTool<T>): AgentTool {
  return tool as unknown as AgentTool;
}

/** A plain-text tool result. */
export function textResult(
  text: string,
  options: {readonly isError?: boolean; readonly details?: unknown} = {}
): AgentToolResult<unknown> {
  return {
    content: [{type: 'text', text}],
    details: options.details,
    ...(options.isError ? {isError: true} : {}),
  };
}
