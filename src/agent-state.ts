import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {type AgentIdentity, envName} from './identity.ts';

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

/*
 * herdr drops a report whose seq is below the highest it has seen from this
 * source on the pane, even after a release. A counter from 1 meant a
 * relaunched agent was ignored until it caught up, so its prompts never
 * showed as blocked. Microseconds since the epoch keep rising across runs.
 */
let seq = 0;
function nextSeq(): number {
  seq = Math.max(seq + 1, Date.now() * 1000);
  return seq;
}

/*
 * herdr tells panes apart by HERDR_PANE_ID and only listens inside its own
 * panes (HERDR_ENV=1). It has no "done"; a finished agent reports idle and
 * then releases the pane on exit.
 */
function herdrPane(): string | undefined {
  return process.env.HERDR_ENV === '1' ? process.env.HERDR_PANE_ID : undefined;
}

/*
 * Detached and unwaited, so the last report still lands when the agent exits
 * straight after it. A missing or older herdr must never break a run.
 */
function herdr(args: readonly string[]): void {
  try {
    spawn('herdr', [...args], {detached: true, stdio: 'ignore'})
      .on('error', () => undefined)
      .unref();
  } catch {
    // best effort
  }
}

export function createStateReporter(identity: AgentIdentity): StateReporter {
  const source = identity.name;
  const agent = identity.herdrAgent ?? identity.name;
  const stateFileVar = envName(identity, 'STATE_FILE');
  let current: AgentState = 'idle';

  /*
   * Written whole to a temp file and renamed, so a reader never sees half a
   * record.
   */
  const writeStateFile = (record: StateRecord): void => {
    const file = process.env[stateFileVar];
    if (!file) return;
    try {
      fs.mkdirSync(path.dirname(file), {recursive: true});
      const temp = `${file}.${process.pid}.tmp`;
      fs.writeFileSync(temp, `${JSON.stringify(record)}\n`);
      fs.renameSync(temp, file);
    } catch {
      // reporting is best effort
    }
  };

  const report = (state: AgentState, message = ''): void => {
    current = state;
    writeStateFile({
      agent: source,
      state,
      message,
      pid: process.pid,
      updated_at: new Date().toISOString(),
    });
    const pane = herdrPane();
    if (!pane) return;
    herdr([
      'pane',
      'report-agent',
      '--source',
      source,
      '--agent',
      agent,
      '--state',
      state === 'done' ? 'idle' : state,
      '--seq',
      String(nextSeq()),
      ...(message ? ['--message', message] : []),
      pane,
    ]);
  };

  return {
    current: () => current,
    report,
    async whileBlocked(message, ask) {
      const before = current;
      report('blocked', message);
      try {
        return await ask();
      } finally {
        report(before);
      }
    },
    release(message = 'session ended') {
      report('done', message);
      const pane = herdrPane();
      if (!pane) return;
      // herdr 0.9.5 refuses release-agent's options before the pane id
      herdr([
        'pane',
        'release-agent',
        pane,
        '--source',
        source,
        '--agent',
        agent,
        '--seq',
        String(nextSeq()),
      ]);
    },
  };
}
