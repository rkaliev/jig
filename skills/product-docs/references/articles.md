# Articles

Product docs are for people who use or support the product, not for its developers: users, cashiers and owners, support staff, and the bots trained on what support reads. Engineering docs stay in `docs/` (writing-documentation).

## Layout

```text
guide/
├── guide.json
├── public/<locale>/                 # what users read
│   ├── index.md                     # the start page: who this is for, where to begin
│   ├── tutorials/  how-to/  concepts/  reference/  troubleshooting/
│   ├── images/<article>/<shot>.png  # taken by scenarios (media.md), never placed by hand
│   └── captions.json                # video captions (media.md)
└── internal/<locale>/               # what support and operations read on top of public
```

```json
{ "locales": ["en", "ar"], "defaultLocale": "en", "rtl": ["ar"], "generator": "starlight",
  "scenarios": ["e2e/features", ".maestro"] }
```

- **The folder says the audience and the type.** Don't repeat them in frontmatter. An article is public or internal as a whole: internal detail never goes into a public article, it gets an internal article that links to the public one. Internal may link to public; public never links to internal.
- **Frontmatter:** `title`, `summary` (one sentence a search result, a support agent or a bot can show alone), and `video: true` where the article has a video (media.md). Nothing else.
- **One article, one task or one concept.** Its name is the task in the reader's words (`open-a-shift`, not `shift-module`). Names are unique within a locale across both audiences: images are filed under the article name, and the internal site serves both audiences side by side.
- **The same word for the same thing everywhere.** Keep a short glossary as a reference article and use its terms in every article, menu and caption. Support staff and bots answer from these words; two names for one thing become two answers.

## The five types

Pick the type by what the reader is doing. Mixing them makes an article nobody can scan.

| Type | The reader | Holds |
|---|---|---|
| Tutorial | is learning, start to finish | one guided path to a first success |
| How-to | has a task now | the steps for that task |
| Concept | wants to understand | how the product works: entities, states, rules |
| Reference | looks something up | tables: settings, roles and permissions, statuses, messages |
| Troubleshooting | has a problem | symptom → cause → fix |

### Tutorial

```markdown
---
title: Your first day at the till
summary: Sign in, open a shift, make a sale and close the shift, start to finish.
---

You will <outcome>. It takes about <N> minutes. You need <account, device, role>.

## 1. <Step in the reader's words>
<One action. The shot that shows where it is.>

## What you learned
<Two or three lines, each linking to the how-to or concept to read next.>
```

### How-to

```markdown
---
title: Open a shift
summary: Start a shift so the till can take payments.
---

<When you need this, one line.>

**Before you start:** <role, device, what must already be true>

1. Tap **Open shift**.
2. Count the cash in the drawer and enter the amount.
3. Tap **Confirm**.

![The shift screen after opening, showing the start time and the cash amount](../images/open-a-shift/shift-opened.png)

**Result:** <what the reader sees when it worked>

**If it doesn't work:** <the two most common cases, each linking to a troubleshooting article>
```

### Concept

```markdown
---
title: Shifts
summary: What a shift is, its states, and what you can and can't do in each.
---

<What it is, in two sentences, in the reader's terms.>

## How it works
<The states and what moves between them; a diagram if it saves words (writing-documentation, diagrams).>

## Rules
<What the product enforces and why it matters to the reader.>

## Related tasks
<Links to the how-to articles.>
```

### Reference

A table per subject, sorted the way readers look things up. Messages are quoted exactly as the product shows them, with what to do next:

```markdown
---
title: Messages at the till
summary: Every message the till shows, what it means and what to do.
---

| Message | What it means | What to do |
|---|---|---|
| "The drawer amount doesn't match" | The counted cash differs from the expected amount | Recount; if it still differs, see [Cash difference](../troubleshooting/cash-difference.md) |
```

### Troubleshooting

```markdown
---
title: The shift won't open
summary: Why opening a shift fails and how to fix each cause.
---

## Symptom
<What the reader sees, with the exact message.>

## Causes and fixes
### <Cause 1>
<How to tell it's this one, then the fix.>
```

An internal troubleshooting article adds what only support may do or see: where to look (logs, admin screens), the limits and timings, and **when to escalate, to whom, with what details**.

## Writing for people

- Write for the reader who will act: lead with the task, one action per step, the reader's words, not the code's (`shift`, not `session_id`).
- UI labels exactly as on screen, in bold. When the UI text changes, the article changes in the same branch.
- Present tense, what the product does today. No "new", no "we improved"; what changed per release goes to the release notes.
- No internal names, hosts, prices or other customers in public articles; read each public article as a stranger before it ships.
- Alt text says what the shot shows and why it's there ("the shift screen after opening, showing the start time"), never "screenshot".

## Locales

- Every locale has the same articles, the same shots and the same caption keys; `guide-check` reports what one locale has and another lacks. Translate the meaning, not word by word, and keep UI labels as the product shows them in that language.
- Locales listed in `rtl` are right to left: the site sets the direction, and their shots are captured from the UI in that locale, never mirrored.
- Write the default locale first, then translate: a new article lands in every locale in the same branch, since `guide-check` fails on a locale that lacks it.
