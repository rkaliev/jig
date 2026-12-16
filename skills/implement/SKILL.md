---
name: implement
description: Use only when the user explicitly asks to implement a task file or a short request by this name; otherwise using-skills picks the path
---

The task is the user's request: a path to a task file, or a short request. If it is a path, read the file first.

1. Read the task and its criteria, and the files it touches. If it is a task file with a filled `## Plan`, use the executing-plans skill instead of the steps below.
2. Show a short design, 7 lines at most: files to change, and how each criterion will be checked, and wait for the user's yes. If the work turns out not to be bounded, stop and use brainstorming.
3. Implement with the test-driven-development skill. Keep the diff minimal and do no side refactoring.
4. Update the docs the change made stale (writing-documentation, "When code changes") in the same change.
5. Run the project's checks (the `## Commands` section of AGENTS.md, else its README or CI config) and read their output. If something fails, fix the cause and run it again.
6. Finish with the verification-before-completion report: changed files, commands run with results, each criterion and how it was verified, docs updated, and what remains unverified.

Report only checks that actually ran in this session.
