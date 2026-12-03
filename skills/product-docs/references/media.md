# Screenshots and videos from scenarios

Every screenshot and video in `guide/` is produced by a scenario the project already runs, so a changed screen shows up as a changed shot in the same branch, and a stale one fails CI. This is the contract for any stack; `web-media.md` and `mobile-media.md` show it with concrete tools.

## The source

- A **BDD scenario** tagged `@doc:<article>` (`test-driven-development/references/bdd.md`), one per article that has shots or a video; the tag goes on the scenario, not on the feature. It walks the reader's path in the article's order.
- Where the project has no BDD: its end-to-end test or mobile flow with the same tag (`doc:<article>` in a Maestro flow's `tags`). Adding BDD is the user's decision.
- `guide.json` lists the directories that hold these scenarios (`scenarios`); `guide-check` looks there for the tag and the shot names.

## Shots

- **One shared step takes a shot**, the project's snapshot step, with a name: `Then the guide shows "shift-opened"`. The file is `guide/<audience>/<locale>/images/<article>/<shot>.png`. Where a platform's screen differs, its variant is `<shot>.ios.png`, taken by the same named step.
- **Two modes.** *Check* (in CI, on every PR) compares the screen with the committed file and fails on a difference above the shot's tolerance. *Refresh* rewrites the file: only for screens the branch changed on purpose, or on the user's request. Look at every refreshed shot before committing it.
- **The same pixels on every run:** a fixed viewport or device, a frozen clock, demo data (invented names, no customer data), masks over what changes by itself (dates, counters), animations off. Canonical shots come only from a pinned container or emulator image; fonts and rendering differ between machines.
- **One run per UI locale.** Each locale's shots are taken from the UI in that language; right-to-left locales are captured, never mirrored.
- **Show what the step asks for.** Crop to the area the step is about, and optionally outline the control the reader acts on (a style the snapshot step injects).
- **Secrets stay out:** credentials come from the environment, demo accounts only; no tokens in URLs, captions or visible fields.

## Videos

- Only for articles with `video: true`, usually a how-to or a tutorial. One video per locale.
- **Built, not committed:** the publish job runs the scenarios of the `video: true` articles in *docs mode* (others are skipped) and publishes each video with the site of its article's audience, so it always shows the released product and an internal video never reaches the public site.
- **Docs mode** slows the scenario down for a person: a pause after each step, a visible cursor and a mark on each click, no test-only shortcuts on screen.
- **Captions are a separate track**, not burned in: a WebVTT file with one cue per step, from the step's start time, with the text from `guide/<audience>/<locale>/captions.json`, which maps the step's text (without its keyword) to what the viewer reads; a step without a caption gets no cue:

```json
{ "the cashier opens a shift with 150 in the drawer": "Enter the cash in the drawer, then tap Confirm." }
```

  Every locale has the same keys; `guide-check` reports a missing one.

## Checks

`guide-check` fails when a shot is taken by no scenario of its article, when an article has `video: true` but no scenario, and when a locale lacks a shot or a caption. The scenarios in check mode fail when a screen no longer matches its shot.
