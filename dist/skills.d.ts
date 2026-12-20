import type { AgentTool } from '@earendil-works/pi-agent-core';
/** One installed skill: `<root>/<slug>/SKILL.md`. */
export interface Skill {
    readonly name: string;
    readonly description: string;
    readonly file: string;
}
/** Reads every skill folder's frontmatter; folders without SKILL.md are skipped. */
export declare function indexSkills(dir: string): Promise<Skill[]>;
/** The skill index for the system prompt, one line each. */
export declare function skillIndexText(skills: readonly Skill[]): string;
/**
 * Loads a skill's SKILL.md, or one of its references/ or workflows/ files by
 * relative path. Paths are confined to the skill's own folder. The names are
 * in the tool description too, for MCP clients that don't show the server's
 * instructions to their model.
 */
export declare function loadSkillTool(skills: readonly Skill[]): AgentTool;
