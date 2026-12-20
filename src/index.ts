/**
 * husk-agent: the common core of Husk's command-line agents. Each tool
 * describes itself once with defineIdentity, then builds what it needs from
 * that identity.
 */

export {type AgentIdentity, defineIdentity, envName} from './identity.ts';
export {
  type AgentState,
  createStateReporter,
  type StateRecord,
  type StateReporter,
} from './agent-state.ts';
export {
  bold,
  cyan,
  dim,
  err,
  green,
  link,
  out,
  red,
  type Styles,
  stylesFor,
  yellow,
} from './colors.ts';
export {createEnvFile, type EnvFile} from './env-file.ts';
export {loadKeys} from './keys.ts';
export {errorLine, isoTime, oneLine, printJson, runMain} from './output.ts';
export {
  indexSkills,
  loadSkillTool,
  type Skill,
  skillIndexText,
} from './skills.ts';
export {createStore, type Store} from './store.ts';
export {
  ask,
  choose,
  type ChooseOptions,
  closeTerminal,
  isInteractive,
  terminal,
} from './terminal.ts';
export {defineTool, textResult} from './tools/define.ts';
