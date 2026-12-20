import { type AgentIdentity } from './identity.ts';
/**
 * What the agent is doing, for whatever harness hosts it: working on a turn,
 * blocked on the person, idle waiting for a prompt, or done.
 */
export type AgentState = 'working' | 'blocked' | 'idle' | 'done';
/** The JSON written to `<envPrefix>_STATE_FILE` on every change. */
export interface StateRecord {
    readonly agent: string;
    readonly state: AgentState;
    readonly message: string;
    readonly pid: number;
    readonly updated_at: string;
}
/** Reports to herdr (inside its panes) and to `<envPrefix>_STATE_FILE`. */
export interface StateReporter {
    /** The state last reported. */
    current(): AgentState;
    /** Reports a state change to herdr and the state file, when either is set. */
    report(state: AgentState, message?: string): void;
    /**
     * Reports blocked while the person is asked something, then restores the
     * state from before, so a harness can tell a waiting pane from a busy one.
     * Use it for a question in the middle of a turn or at startup; waiting at
     * the prompt between turns is idle, not blocked.
     */
    whileBlocked<T>(message: string, ask: () => Promise<T>): Promise<T>;
    /** Reports done and hands the pane back to herdr; call once, on exit. */
    release(message?: string): void;
}
export declare function createStateReporter(identity: AgentIdentity): StateReporter;
