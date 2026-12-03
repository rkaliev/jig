# Web: screenshots and videos with Playwright

The contract is in `media.md`. This recipe ran with Playwright 1.65 and playwright-bdd 9.2, in the official Playwright container of the same version (`mcr.microsoft.com/playwright:v<version>-noble`). It relies on `toHaveScreenshot` with `--update-snapshots=changed`, `snapshotPathTemplate`, the `clock` API and video recording in Playwright, and on `BeforeStep`/`AfterStep`, `$step` and `$tags` in playwright-bdd; with older versions, check each of these first. Projects on Cucumber-JS with Playwright follow the same steps with Cucumber's `BeforeStep`/`AfterStep` hooks, but compare images with their own visual-check tool: `toHaveScreenshot` belongs to the Playwright test runner. That variant was not run here.

## The scenario

```gherkin
Feature: Open a shift

  @doc:open-a-shift
  Scenario: The cashier opens a shift before the first sale
    Given the cashier is at the till with no shift open
    Then the guide shows "till-closed"
    When the cashier opens a shift with 150 in the drawer
    Then the shift is open
    And the guide shows "shift-opened"

  @doc:shift-wont-open
  Scenario: Support walks a cashier through opening the shift
    Given the cashier is at the till with no shift open
    When the cashier opens a shift with 150 in the drawer
    Then the shift is open
```

The `@doc:` tag sits on the scenario, one scenario per article; a feature can hold scenarios for several articles. Steps find elements by test ID or role, never by visible text: the same steps run in every locale.

## Config

`playwright.config.ts`: shots go straight into `guide/`, one project per locale, a fixed viewport and time zone; docs mode (`DOCS_MODE=1`) records video and slows the browser down.

```ts
import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const testDir = defineBddConfig({ features: 'features/*.feature', steps: 'features/steps/*.ts' });
const docsMode = !!process.env.DOCS_MODE;
const guide = (process.env.GUIDE_LOCALES ?? 'en,ar').split(',');

export default defineConfig({
  testDir,
  retries: 0,
  // Shots go straight into the guide: guide/<audience>/<locale>/images/<article>/<shot>.png
  snapshotPathTemplate: `${resolve(import.meta.dirname, '../guide')}/{arg}{ext}`,
  webServer: { command: 'node app/serve.mjs', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 800, height: 520 },
    timezoneId: 'UTC',
    video: docsMode ? { mode: 'on', size: { width: 800, height: 520 } } : 'off',
    launchOptions: docsMode ? { slowMo: 250 } : {},
  },
  projects: guide.map((locale) => ({ name: locale, use: { locale } })),
});
```

## The snapshot step

```ts
// The shared snapshot step: a named shot of the article tagged @doc:<article>, in the guide's images folder.
Then('the guide shows {string}', async ({ page, $tags, $testInfo }, shot: string) => {
  if (docsMode) return;
  const article = $tags.find((t) => t.startsWith('@doc:'))?.slice(5);
  if (!article) throw new Error('a guide shot needs a @doc:<article> tag');
  const locale = $testInfo.project.name;
  // Crop to the part of the screen the article is about.
  await expect(page.locator('main')).toHaveScreenshot([audienceOf(article, locale), locale, 'images', article, `${shot}.png`], {
    mask: [page.getByTestId('started')],
  });
});
```

## Fixtures: frozen clock, docs mode, captions

`features/steps/fixtures.ts`. In docs mode it skips the scenarios of articles without `video: true`, adds a visible cursor, notes when each step starts, pauses after each step, and at the end saves the video and a WebVTT track built from the article's `captions.json` into `guide/site/videos/<audience>/<locale>/` (ignored by git; `build.mjs` copies it into the right sites, `site.md`).

```ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test as base, createBdd } from 'playwright-bdd';

export const guideDir = resolve(import.meta.dirname, '../../../guide');
export const docsMode = !!process.env.DOCS_MODE;

/** The article's file: guide/<audience>/<locale>/<type>/<article>.md(x). */
export function articleFile(article: string, locale: string): { audience: string; path: string } {
  for (const audience of ['public', 'internal']) {
    for (const type of ['tutorials', 'how-to', 'concepts', 'reference', 'troubleshooting']) {
      for (const ext of ['md', 'mdx']) {
        const path = join(guideDir, audience, locale, type, `${article}.${ext}`);
        if (existsSync(path)) return { audience, path };
      }
    }
  }
  throw new Error(`no article ${article} in guide/*/${locale}/`);
}
export const audienceOf = (article: string, locale: string) => articleFile(article, locale).audience;
const hasVideo = (path: string) => /^---[\s\S]*?^video:\s*["']?true["']?\s*$[\s\S]*?^---/m.test(readFileSync(path, 'utf8'));

type Cue = { start: number; text: string };

export const test = base.extend<{ docs: { cues: Cue[]; videoStart: number } }>({
  // Same pixels on every run: a frozen clock.
  page: async ({ page }, use) => {
    await page.clock.install({ time: new Date('2026-01-05T09:00:00Z') });
    await use(page);
  },
  docs: [
    async ({ page, $tags, $testInfo }, use) => {
      const state = { cues: [] as Cue[], videoStart: Date.now() };
      const article = $tags.find((t) => t.startsWith('@doc:'))?.slice(5);
      const locale = $testInfo.project.name;
      // Docs mode records only the scenarios of articles with `video: true`.
      if (docsMode) {
        if (!article || !hasVideo(articleFile(article, locale).path)) $testInfo.skip(true, 'no video for this scenario');
        await page.addInitScript({ path: resolve(import.meta.dirname, 'cursor.js') });
      }
      await use(state);
      const video = page.video();
      if (!docsMode || !article || !video) return;
      const audience = audienceOf(article, locale);
      const captionsFile = join(guideDir, audience, locale, 'captions.json');
      const captions: Record<string, string> = existsSync(captionsFile) ? JSON.parse(readFileSync(captionsFile, 'utf8')) : {};
      const end = (Date.now() - state.videoStart) / 1000;
      const stamp = (s: number) => new Date(s * 1000).toISOString().slice(11, 23);
      const cues = state.cues.filter((c) => captions[c.text]);
      const vtt = ['WEBVTT', '', ...cues.flatMap((c, i) => [`${stamp(c.start)} --> ${stamp(cues[i + 1]?.start ?? end)}`, captions[c.text], ''])].join('\n');
      const out = join(guideDir, 'site', 'videos', audience, locale);
      mkdirSync(out, { recursive: true });
      writeFileSync(join(out, `${article}.vtt`), vtt);
      await page.close();
      await video.saveAs(join(out, `${article}.webm`));
    },
    { auto: true },
  ],
});

const { BeforeStep, AfterStep } = createBdd(test);

// Docs mode: note when each step starts (for the captions) and pause after it, so a person can follow.
BeforeStep(async ({ docs, $step }) => {
  if (docsMode) docs.cues.push({ start: (Date.now() - docs.videoStart) / 1000, text: $step.title });
});
AfterStep(async ({ page }) => {
  if (docsMode) await page.waitForTimeout(800);
});
```

`features/steps/cursor.js`, loaded only in docs mode:

```js
// Docs mode only: a visible cursor and a ring on each click, so a viewer sees where the step acts.
addEventListener('DOMContentLoaded', () => {
  const dot = Object.assign(document.createElement('div'), { id: '__docs-cursor' });
  dot.style.cssText = 'position:fixed;z-index:2147483647;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#e53e3ecc;pointer-events:none;transition:transform .15s;left:-50px;top:-50px';
  document.body.append(dot);
  addEventListener('mousemove', (e) => { dot.style.left = `${e.clientX}px`; dot.style.top = `${e.clientY}px`; }, true);
  addEventListener('mousedown', () => { dot.style.transform = 'scale(2)'; setTimeout(() => (dot.style.transform = ''), 250); }, true);
});
```

Caption keys are the step text without its keyword (`"the cashier opens a shift with 150 in the drawer"`); steps without a caption get no cue.

## Commands

Run every command in the container, so shots match on every machine (`--ipc=host` keeps Chromium stable):

```bash
docker run --rm --ipc=host -v "$PWD":/work -w /work/web mcr.microsoft.com/playwright:v<version>-noble \
  sh -c "npx bddgen && npx playwright test <options>"
```

| Run | Options | Result |
|---|---|---|
| Check (CI, every PR) | `--grep @doc:` | fails on a screen that no longer matches its shot, naming the shot and writing a diff image under `test-results/` |
| Refresh the changed shots | `--update-snapshots=changed` | rewrites only the shots that differ; look at each before committing |
| Take shots for a new article | `--update-snapshots=missing` | writes only the shots that don't exist yet; a bare `--update-snapshots` means `changed` and would also rewrite drifted shots |
| Videos (docs build) | `-e DOCS_MODE=1` on `docker run`, and `--grep @doc:` | a `.webm` and a `.vtt` per locale and article with `video: true`; other scenarios are skipped |

To look at a video, take a frame with the ffmpeg that the container ships:

```bash
docker run --rm -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v<version>-noble sh -c \
  '$(ls -d /ms-playwright/ffmpeg-*/ffmpeg-linux | head -1) -ss 3 -i guide/site/videos/public/en/open-a-shift.webm -frames:v 1 -y frame.png'
```

Git ignores `web/test-results/`, `web/.features-gen/` and `guide/site/videos/`.
