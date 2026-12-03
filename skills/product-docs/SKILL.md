---
name: product-docs
description: Use when the user asks to create, update or publish product documentation for people (users, support staff), or when a change alters what users see in a project that has guide/guide.json
---

# Product docs

Product docs explain the product to the people who use and support it: users, support staff, and the bots trained on what support reads. They live in `guide/`, apart from the engineering docs in `docs/` (writing-documentation), with a **public** part for users and an **internal** part that support reads on top of it. They are kept current with the code: an article changes in the same branch as the screen it describes.

## On request

The user's request names nothing, an article, `media`, or `publish`.

- **Nothing named, no `guide/` yet: set it up.**
  1. Inventory the product from the code, the UI, the BDD scenarios and the existing docs: who uses it (roles), the tasks they do, the concepts they need, the messages they see, and what support deals with.
  2. Propose a docs map: the articles by audience and type (`references/articles.md`), the locales and which are right to left. Wait for the user's yes.
  3. Create `guide/guide.json` and the approved articles from the templates in every locale.
  4. Copy `scripts/guide-check.mts` into the project (for example `.ci/guide-check.mts`) and run it: `node .ci/guide-check.mts`.
  5. Set up the two sites (`references/site.md`) and propose the CI jobs one at a time (ci-quality-gates); each needs the user's yes.
  6. Add this line under the process block of the project's AGENTS.md: "Product docs live in `guide/` (product-docs): a change to what users see updates its article and shots in the same branch."
- **Nothing named, `guide/` exists:** compare the docs with the product and list what is missing or stale; fix what the user approves.
- **An article name:** write or refresh that article in every locale, from the code and the running product.
- **`media`:** refresh the screenshots, only the ones whose screens changed.
- **`publish`:** with the user's yes, run the publish job by hand on the release tag, or on the release commit where the project releases on merge (`references/site.md`, CI); it builds both sites from that commit and deploys them where the user agreed. Never publish from a laptop.

## Once `guide/` exists

Product docs are part of normal work, with no separate reminder:
- a new user-visible feature names its articles (type, audience) in its design (brainstorming);
- the plan's Post-implementation lists the articles and shots a change makes stale (writing-plans);
- the branch writes those articles and their scenarios and refreshes the shots of the screens it changed on purpose (executing-plans);
- CI fails when the docs and the product disagree (`guide-check`, the site builds, the scenarios).

## Media

Screenshots and videos come from the project's scenarios (BDD or end-to-end), never from hand-made captures, so a changed screen changes its shot in the same branch. An article without a scenario has no screenshot. The contract, for any stack: `references/media.md`; the recipes: `references/web-media.md`, `references/mobile-media.md`.

## Before calling the docs done

1. `guide-check` passes.
2. Both sites build and their link check passes (site.md).
3. You read every changed public article as a stranger would: no internal names, hosts, prices, other customers or support-only steps.
4. Report the articles created or changed, per locale, and what you checked.

## Red flags

| Thought | Reality |
|---|---|
| "I'll add the support detail to the public article" | Internal detail goes into an internal article that links to the public one. |
| "I'll paste a screenshot I took" | A hand-made shot goes stale silently. Shots come from scenarios. |
| "Refresh all the screenshots to be safe" | Only screens that changed on purpose. A refreshed shot nobody looked at hides a regression. |
| "Translate it later" | Every locale lands in the same branch; `guide-check` fails on a missing one. |
| "Publish it from here" | Publishing is outward and happens from CI, from the release commit, where the user agreed. |
