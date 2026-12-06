# Gemini CLI tools

The skills name actions. On Gemini CLI they map to these tools. Your tool list wins over this table.

| Action | Tool |
|---|---|
| Load a skill | `activate_skill` |
| Dispatch a subagent | call the agent by name: `reviewer` or `implementer` from the jig extension, `generalist` for anything else. Gemini CLI exposes each agent as a tool of that name; some versions use one `invoke_agent` tool with `agent_name` instead. Several calls in one response run side by side |
| A todo list | `write_todos` |
| Ask the user | `ask_user` |
| Read files | `read_file`, `read_many_files` |
| Create or edit a file | `write_file`, `replace` |
| Run a command | `run_shell_command` |
| Search contents, find files | `grep_search`, `glob` |
| Fetch a page, search the web | `web_fetch`, `google_web_search` |

Subagents are a preview feature, on unless `experimental.enableAgents` is `false` in settings. Without them, do the work in this session; a review then is a separate pass (requesting-code-review).

The project's instructions file is its AGENTS.md once `AGENTS.md` is in `context.fileName` in the settings; otherwise Gemini CLI reads `GEMINI.md`.
