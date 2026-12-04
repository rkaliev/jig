---
name: finish
description: Use only when the user explicitly asks to finish the current branch - verify, review and integrate it (merge, PR, keep or discard)
---

If the branch still carries a task file (`docs/tasks/`), finish it as in executing-plans (Finish, steps 1–2): the plan's Post-implementation docs, then move what lasts into docs/ and rfc/, show the user its Follow-ups, and delete it in one commit. Rebase onto the base now if needed.

Then use the verification-before-completion skill on the current branch. If any check fails, stop and report it.

Then, unless the current HEAD already has a reviewer `Yes`, run requesting-code-review on this exact HEAD and re-review after fixes, at most two rounds: then stop and let the user decide, as requesting-code-review says. A verdict covers only the commit it reviewed: any change after it (a commit, an amend, a rebase with conflicts, a docs edit) needs a new review before a PR or a merge into the base; a conflict-free rebase keeps the `Yes` once the checks pass on it.

Then follow the finishing section of the git-workflow skill: with a reviewer `Yes` on HEAD (or the user's decision to ship without one), push the work branch and open the PR yourself, unless the user asked to merge locally, keep or discard. Merging, keeping and discarding are the user's choice: wait for it, and never merge without them. After a push, offer to follow CI as described in git-workflow ("After a push").
