// SessionStart: put the using-skills skill into the session's context, so the agent checks the skills before it acts.
// It reads one file and prints it; it checks and blocks nothing.
import { readFileSync } from "node:fs";

const skill = readFileSync(new URL("../../skills/using-skills/SKILL.md", import.meta.url), "utf8").replace(/^---[\s\S]*?---\s*/, "");
const context = `<EXTREMELY_IMPORTANT>\njig bootstrap: the using-skills skill, loaded for this session. Follow it; don't load it again.\n\n${skill}\n</EXTREMELY_IMPORTANT>`;
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context } }));
