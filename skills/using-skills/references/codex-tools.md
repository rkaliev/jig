# Codex tools

The skills name actions. On Codex they map to these tools. Your tool list wins over this file.

- **Dispatch a subagent:** `spawn_agent`. Subagents are on by default (`features.multi_agent`, `agents.enabled`). jig's roles are the `reviewer` and `implementer` files the user copied into `.codex/agents/`; Codex knows a role by its `name`. Give a reviewer a clean context: the filled prompt, not this conversation.
- **Talk to a running subagent:** `send_input`; wait for results with `wait_agent`; `resume_agent` and `close_agent` manage finished ones.
- **Model and effort:** a role file can set `model` and `model_reasoning_effort`; a spawn without them uses `agents.default_subagent_model` and `agents.default_subagent_reasoning_effort` from the config, or the session's.
- **No subagents** (turned off, or you are one): do the work in this session; a review then is a separate pass (requesting-code-review).
- **Instructions file:** AGENTS.md.
