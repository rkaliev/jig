---
name: docs
description: Use only when the user explicitly asks to create or refresh the project's documentation (map, topic chapter, changelog or RFC)
---

The user's request names a topic or module, `changelog`, `rfc <topic>`, or nothing.

Use the writing-documentation skill. Follow the project's existing documentation structure where there is one.

- **Nothing named: inventory and map.** Read the README, `docs/`, `rfc/`, `principles/`, CHANGELOG, the agent manifest, any task file still on the branch, and the code's modules. Propose a documentation map: what the README needs, one topic chapter per feature, module or domain (`docs/NN-topic.md`, listed in `docs/README.md`), and whether a CHANGELOG is missing. Show the map and wait for the user's yes. Then write the approved documents from the code and the RFCs.
- **A topic or module name:** create or refresh that one chapter from the code (template in the skill's references), and add it to the index.
- **`changelog`:** add entries from `git log` since the last tag. Group Conventional Commits into Added / Changed / Fixed / Removed, written for users. Don't touch released sections.
- **`rfc <topic>`:** write a Draft RFC for that topic from the template, with the options that were really considered, and add its row to `rfc/README.md`; if an RFC already owns the topic, change it instead (an Accepted one with a `version` bump and a Changelog line). When the project has a `CODE_REVIEW.md`, regenerate it (review-rulebook). Ask what you can't find in the code.

Describe what exists today, not plans. Run every command you document, check every link, then report which documents you created or changed and what you verified.
