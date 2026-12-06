// Session start: put the using-skills skill into the session's context, so the agent checks the skills before it acts.
// It reads one file and prints it; it checks and blocks nothing.
// Usage: node bootstrap.mjs <claude|cursor>
//   claude: {"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":…}} (Claude Code, Devin CLI)
//   cursor: {"additional_context":…} (Cursor)
// It prints exactly one context field: Claude Code reads both and would add the text twice.
import { readFileSync } from "node:fs";

const shapes = {
  claude: (context) => ({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context } }),
  cursor: (context) => ({ additional_context: context }),
};

const format = process.argv[2];
const shape = Object.hasOwn(shapes, format ?? "") ? shapes[format] : undefined;
if (!shape) {
  process.stderr.write("usage: bootstrap.mjs <claude|cursor>\n");
  process.exit(2);
}

const skill = readFileSync(new URL("../skills/using-skills/SKILL.md", import.meta.url), "utf8").replace(/^---[\s\S]*?---\s*/, "");
const context = `<EXTREMELY_IMPORTANT>\njig bootstrap: the using-skills skill, loaded for this session. Follow it; don't load it again.\n\n${skill}\n</EXTREMELY_IMPORTANT>`;
process.stdout.write(JSON.stringify(shape(context)));
