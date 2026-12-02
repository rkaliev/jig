# jig

## Engineering process
The jig skills come with this extension. Before you act on a request, check which skill applies and follow it; start with `using-skills`.
- Size the work: a small change to an existing flow gets a short design, the user's yes, test-driven development and verification; a new feature, subsystem or interface gets brainstorming, a task file, a plan, execution and review. CI, permissions, auth, secrets, money, schema and deploy config are never small.
- Evidence before claims: run the `## Commands` of the project's AGENTS.md and read their output before you say done, fixed or passing.
- Tests are evidence: never weaken, skip or delete a test to get green.
- Ask at real forks and before destructive or outward-facing actions (publish, deploy, migrations, payments, merging, pushing the base). Never bypass git hooks (`--no-verify`).
- Secrets stay out of context: don't read `.env`, keys or credentials.
- The project's own tools check every result: those Commands, its git hooks and its CI gate. When a check is missing, propose it (ci-quality-gates).

The project's own instructions are in its AGENTS.md; to have Gemini CLI read them, add `AGENTS.md` to `context.fileName` in its settings.
