# The product docs sites

`guide/` builds two sites from one source: the **public** site from `guide/public/`, and the **internal** site from `guide/public/` and `guide/internal/`, so support sees exactly what users see plus its own articles. Every word lives in `guide/`; the site folder holds only configuration.

## Choosing the generator

1. The project's own docs generator, if it can do what the list below needs.
2. Otherwise **Starlight** (Astro), in any stack: the site is built in CI only, so a Node tool in a Java or Python project costs one CI step. It has per-locale right-to-left support, Pagefind search, a menu generated from the folders, and reads content from outside its own folder.
3. Another generator only when the project already runs it or the user asks: check that it is maintained and that it has locales with right-to-left, search, a menu from the files and file links (`x.md`) turned into page links; tell the user what you found, as `../../writing-documentation/references/docs-site.md` does.

Adding the generator and its CI jobs needs the user's agreement, like any dependency.

## Starlight setup

Checked with Astro 7.4 and Starlight 0.43. The site lives in `guide/site/`; git ignores its `dist/`, `.astro/` and `node_modules/`. It needs `astro`, `@astrojs/starlight` and `@astrojs/markdown-remark` (Astro 7 runs rehype plugins only with it), Node 22.23 or newer named in `guide/site/.nvmrc` (the project may have no Node of its own), and a `public/favicon.svg` (the default layout links it).

`guide/site/build.mjs`, run by the scripts `"build:public": "node build.mjs public"` and `"build:internal": "node build.mjs internal"`:

```js
// Builds one audience's site into dist/<audience>: `node build.mjs public` or `node build.mjs internal`.
// A script instead of `AUDIENCE=… astro build`, so the build runs the same in every shell, Windows included.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { build } from 'astro';

const audience = process.argv[2];
if (audience !== 'public' && audience !== 'internal') {
  console.error('usage: node build.mjs public|internal');
  process.exit(2);
}
process.env.AUDIENCE = audience;
// Astro caches rendered Markdown in .astro/; a build for another audience or SITE_BASE must not reuse it.
rmSync(new URL('.astro/', import.meta.url), { recursive: true, force: true });
await build({ outDir: `dist/${audience}` });

// Videos live outside Astro's public/ (which every build copies whole), per audience: videos/<audience>/<locale>/.
// The public site gets the public ones; the internal site gets both.
for (const from of audience === 'internal' ? ['public', 'internal'] : ['public']) {
  const dir = new URL(`videos/${from}/`, import.meta.url);
  if (existsSync(dir)) cpSync(dir, new URL(`dist/${audience}/videos/`, import.meta.url), { recursive: true });
}
```

`guide/site/astro.config.mjs`:

```js
// Product docs site: one Starlight project, two builds. AUDIENCE=public reads guide/public; AUDIENCE=internal
// reads guide/public and guide/internal. Locales, default locale and right-to-left locales come from guide.json.
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const guideDir = fileURLToPath(new URL('../', import.meta.url));
const guide = JSON.parse(readFileSync(resolve(guideDir, 'guide.json'), 'utf8'));
const audience = process.env.AUDIENCE === 'internal' ? 'internal' : 'public';
const audiences = audience === 'internal' ? ['public', 'internal'] : ['public'];
// SITE_BASE is the path the site is served under (`/help` on a project's Pages site); empty at the root.
const base = (process.env.SITE_BASE ?? '').replace(/\/+$/, '');

// Articles link to each other by file (`../how-to/open-a-shift.md`), which reads right on the repo host;
// this turns such links into the site's page URLs (`/en/how-to/open-a-shift/`).
function guideLinks() {
  const walk = (node, file) => {
    if (node.type === 'element' && node.tagName === 'a' && typeof node.properties?.href === 'string') {
      const m = /^([^#?:]+\.mdx?)([#?].*)?$/.exec(node.properties.href);
      if (m && file.path) {
        const rel = relative(guideDir, resolve(dirname(file.path), m[1])).replace(/\\/g, '/');
        const page = rel.replace(/^(public|internal)\//, '').replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '');
        node.properties.href = `${base}/${page}${page ? '/' : ''}${m[2] ?? ''}`;
      }
    }
    // Videos and caption tracks (raw HTML in the article) are served from the site's /videos/: keep them under the base.
    if (node.type === 'raw' && base) {
      node.value = node.value
        .replace(/(<(?:video|track|source)\b[^>]*\bsrc=")\//g, `$1${base}/`)
        .replace(/(<a\b[^>]*\bhref=")\/videos\//g, `$1${base}/videos/`);
    }
    for (const child of node.children ?? []) walk(child, file);
  };
  return (tree, file) => walk(tree, file);
}

const types = ['tutorials', 'how-to', 'concepts', 'reference', 'troubleshooting'];
const present = (type) => audiences.some((a) => existsSync(resolve(guideDir, a, guide.defaultLocale, type)));
const label = (l) => new Intl.DisplayNames([l], { type: 'language' }).of(l);

export default defineConfig({
  site: process.env.SITE_URL,
  base: base || undefined,
  markdown: { rehypePlugins: [guideLinks] },
  integrations: [
    starlight({
      title: audience === 'internal' ? '<Product> help (internal)' : '<Product> help',
      defaultLocale: guide.defaultLocale,
      locales: Object.fromEntries(guide.locales.map((l) => [l, { label: label(l), lang: l, dir: guide.rtl?.includes(l) ? 'rtl' : 'ltr' }])),
      sidebar: types.filter(present).map((type) => ({ label: type, items: [{ autogenerate: { directory: type } }] })),
    }),
  ],
});
```

`guide/site/src/content.config.ts`:

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

const audiences = process.env.AUDIENCE === 'internal' ? ['public', 'internal'] : ['public'];

export const collections = {
  docs: defineCollection({
    // Starlight ids are the page paths: `en/how-to/open-a-shift`, `en` for a locale's index.
    loader: glob({
      base: '..',
      pattern: audiences.map((a) => `${a}/**/*.{md,mdx}`),
      generateId: ({ entry }) => entry.replace(/^(public|internal)\//, '').replace(/\.mdx?$/, '').replace(/(^|\/)index$/, ''),
    }),
    schema: docsSchema(),
  }),
};
```

- **Links** are written by file in articles; the config turns them into page URLs, and an internal article's link to `../../../public/<locale>/…` lands on the same page in the internal site.
- **Sidebar group labels** are the type folders; translate them through the group's `translations` when the locales need it.
- **Article names** are unique per locale across both audiences, since the internal site serves them side by side; so are index pages: `internal/` has no `index.md` where `public/` has one, and the internal site starts on the public start page (`guide-check` reports a clash).
- **Videos** (`media.md`) are built into `guide/site/videos/<audience>/<locale>/<article>.webm` (web) or `.mp4` (mobile), with a `.vtt` caption track beside each; git ignores `guide/site/videos/`. They stay out of Astro's `public/`, which every build copies whole: `build.mjs` copies the public videos into both sites and the internal ones into the internal site only. The article embeds its video by the site path, with a fallback link for readers whose browser can't play it:

  ```html
  <video controls preload="metadata" src="/videos/en/open-a-shift.webm">
    <track kind="captions" srclang="en" label="English" src="/videos/en/open-a-shift.vtt" default>
    <a href="/videos/en/open-a-shift.webm">Watch the video</a>
  </video>
  ```

  For a mobile recording, put `<source src="/videos/en/open-settings.mp4" type="video/mp4">` inside `<video>` instead of its `src`.

- **Images** sit next to the articles and are linked relative to the article: the build bundles them from `guide/`, so an image in `internal/` linked from a public article would be published (`guide-check` reports it).

## Builds are checks

A missing image fails the Starlight build; a dead link doesn't, so each build is followed by an offline link check of its output: `lychee --offline --root-dir <absolute path to the build> <build>`, which exits 2 on a dead link. Check a build made without `SITE_BASE`, so its links match the output folder. On a PR the videos aren't built, so that check skips them (`--exclude videos/`); the publish job checks again without the exclusion after it has built them. `guide-check` covers the sources: links between articles, images, locales and audiences. Both run on every PR.

## Who may read it

- The **public** site is for anyone. Before the first publication, read every public article as a stranger would (articles.md, "Writing for people").
- The **internal** site is never at a public URL: it goes behind the company's sign-in (an identity-aware proxy, a hosting provider's access control, or the internal network). A repository being private doesn't make its Pages site private; check the hosting's access settings and tell the user what they are.
- Where and how each site is hosted is the user's decision, agreed once per project before the first publication.

## CI

Add the `guide` and `guide-shots` jobs (and `guide-mobile` below for a mobile app) to the project's CI (ci-quality-gates, `../../ci-quality-gates/references/ci-templates.md`) and to the `gate` job's `needs`. `guide-check.mts` is the copy in the project (here `.ci/`); `guide-shots` runs the `@doc` scenarios in check mode in the pinned Playwright container (`web-media.md`; mobile: `mobile-media.md`).

GitHub Actions:

```yaml
  guide:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@<sha>
      - uses: actions/setup-node@<sha>
        with: { node-version-file: guide/site/.nvmrc }
      - run: node .ci/guide-check.mts
      - run: npm ci && npm run build:public && npm run build:internal
        working-directory: guide/site
      - uses: lycheeverse/lychee-action@<sha>
        with:
          fail: true
          args: --offline --no-progress --exclude videos/ --root-dir ${{ github.workspace }}/guide/site/dist/public guide/site/dist/public
      - uses: lycheeverse/lychee-action@<sha>
        with:
          fail: true
          args: --offline --no-progress --exclude videos/ --root-dir ${{ github.workspace }}/guide/site/dist/internal guide/site/dist/internal
  guide-shots:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    container: mcr.microsoft.com/playwright:v<version>-noble   # the version the project's @playwright/test pins
    steps:
      - uses: actions/checkout@<sha>
      - run: npm ci && npx bddgen && npx playwright test --grep '@doc:'
        working-directory: web
      - uses: actions/upload-artifact@<sha>
        if: failure()
        with: { name: guide-shot-diffs, path: web/test-results/ }
```

For a mobile app, add `guide-mobile` (`mobile-media.md`): one Android emulator per locale, the shots in check mode. It always runs, so the `gate` never sees it skipped, but stops early when neither the app nor `guide/` changed; a nightly run on the base branch catches drift from outside (a new emulator image). Canonical shots come from this job's emulator image, not from a laptop: refresh them by running the job by hand with `mode: refresh`, which uploads the new shots as an artifact for the agent to commit after looking at them. The job is shown for GitHub Actions; on GitLab, run the same steps on a runner with KVM.

```yaml
  guide-mobile:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    strategy:
      matrix: { locale: [en, ar] }           # guide.json locales
    steps:
      - uses: actions/checkout@<sha>
        with: { fetch-depth: 0 }
      - id: changes
        run: |
          base=${{ github.event.pull_request.base.sha || 'HEAD~1' }}
          if git diff --quiet "$base" HEAD -- <app source folders> guide/ .maestro/; then echo "run=false" >> "$GITHUB_OUTPUT"; else echo "run=true" >> "$GITHUB_OUTPUT"; fi
      - if: steps.changes.outputs.run == 'true' || github.event_name != 'pull_request'
        run: <install Maestro at the version the project pins>
      - if: steps.changes.outputs.run == 'true' || github.event_name != 'pull_request'
        run: |
          echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
          sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
      - if: steps.changes.outputs.run == 'true' || github.event_name != 'pull_request'
        uses: reactivecircus/android-emulator-runner@<sha>
        with:
          api-level: <the API level of the canonical image>
          target: google_apis
          arch: x86_64
          script: ./shots.sh ${{ inputs.mode || 'check' }} ${{ matrix.locale }}
      - if: always() && inputs.mode == 'refresh'
        uses: actions/upload-artifact@<sha>
        with:
          name: guide-shots-${{ matrix.locale }}
          path: guide/*/${{ matrix.locale }}/images/
```

`inputs.mode` comes from a `workflow_dispatch` input (`mode`, `check` or `refresh`) on the workflow that holds the job; the nightly run is a `schedule` trigger on it.

Publication follows the project's releases, so the public docs match the version users have: on a release tag where the project releases by tags, else on a push to the base branch. It can also be run by hand on the release (GitHub: `workflow_dispatch` on the tag; GitLab: run a pipeline for the tag), which is how the agent publishes on request after the user's yes. A separate workflow, with the deploy credentials in a protected environment:

```yaml
name: Guide publish
on:
  push:
    tags: ['v*']                             # or branches: [main] when the project releases on merge
  workflow_dispatch:                         # by hand, on a release tag only: gh workflow run guide-publish.yml --ref v1.2.0
permissions:
  contents: read
jobs:
  mobile-videos:                             # only for a mobile app; drop it and publish's needs otherwise
    if: github.event_name != 'workflow_dispatch' || github.ref_type == 'tag'   # same rule as publish: drop the tag check in both when releases are merges
    runs-on: ubuntu-latest
    timeout-minutes: 30
    strategy:
      matrix: { locale: [en, ar] }           # guide.json locales
    steps:
      - uses: actions/checkout@<sha>
      - run: <install Maestro at the version the project pins>
      - run: |
          echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
          sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
      - uses: reactivecircus/android-emulator-runner@<sha>
        with:
          api-level: <the API level of the canonical image>
          target: google_apis
          arch: x86_64
          script: ./shots.sh docs ${{ matrix.locale }}
      - uses: actions/upload-artifact@<sha>
        with:
          name: guide-videos-${{ matrix.locale }}
          path: guide/site/videos/
  publish:
    needs: [mobile-videos]
    if: github.event_name != 'workflow_dispatch' || github.ref_type == 'tag'   # drop the tag check when releases are merges
    runs-on: ubuntu-latest
    timeout-minutes: 20
    environment: guide
    steps:
      - uses: actions/checkout@<sha>
      - uses: actions/setup-node@<sha>
        with: { node-version-file: guide/site/.nvmrc }
      - uses: actions/download-artifact@<sha>   # first, so the runner owns guide/site/videos/ before the container writes as root
        with: { pattern: guide-videos-*, path: guide/site/videos/, merge-multiple: true }
      - run: >-                                  # web videos; drop this step for a mobile-only app
          docker run --rm --ipc=host -e DOCS_MODE=1 -v "$PWD":/work -w /work/web mcr.microsoft.com/playwright:v<version>-noble
          sh -c "npm ci && npx bddgen && npx playwright test --grep '@doc:'"
      - run: npm ci && npm run build:public && npm run build:internal
        working-directory: guide/site
      - uses: lycheeverse/lychee-action@<sha>       # with the videos built, nothing is excluded
        with:
          fail: true
          args: --offline --no-progress --root-dir ${{ github.workspace }}/guide/site/dist/public guide/site/dist/public
      - uses: lycheeverse/lychee-action@<sha>
        with:
          fail: true
          args: --offline --no-progress --root-dir ${{ github.workspace }}/guide/site/dist/internal guide/site/dist/internal
      - run: npm run build:public && npm run build:internal   # again under the served path
        working-directory: guide/site
        env: { SITE_BASE: "<the path the sites are served under, or empty>" }
      - run: <deploy guide/site/dist/public to the public host>
      - run: <deploy guide/site/dist/internal behind the company sign-in>
```

GitLab CI:

```yaml
guide:
  stage: verify
  image: node:22@sha256:<digest>
  script:
    - node .ci/guide-check.mts
    - cd guide/site && npm ci && npm run build:public && npm run build:internal
  artifacts:
    paths: [guide/site/dist/]
guide-shots:
  stage: verify
  image: mcr.microsoft.com/playwright:v<version>-noble
  script:
    - cd web && npm ci && npx bddgen && npx playwright test --grep '@doc:'
  artifacts:
    when: on_failure
    paths: [web/test-results/]
guide-links:
  stage: verify
  image:
    name: lycheeverse/lychee@sha256:<digest>
    entrypoint: [""]
  needs: [guide]
  script:
    - lychee --offline --no-progress --exclude videos/ --root-dir "$CI_PROJECT_DIR/guide/site/dist/public" guide/site/dist/public
    - lychee --offline --no-progress --exclude videos/ --root-dir "$CI_PROJECT_DIR/guide/site/dist/internal" guide/site/dist/internal
.guide-release: &guide-release              # one release rule for the three publish jobs
  - if: $CI_COMMIT_TAG                       # or: if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH when the project releases on merge
guide-build:
  stage: deploy
  image: mcr.microsoft.com/playwright:v<version>-noble   # its browsers record the videos; it has Node too
  rules: *guide-release
  script:
    - (cd web && npm ci && npx bddgen && DOCS_MODE=1 npx playwright test --grep '@doc:')   # a mobile app's videos come from a job with an emulator (KVM runner), passed on as artifacts into guide/site/videos/
    - cd guide/site && npm ci && npm run build:public && npm run build:internal
  artifacts:
    paths: [guide/site/videos/, guide/site/dist/]
guide-publish-links:                         # with the videos built, nothing is excluded
  stage: deploy
  image:
    name: lycheeverse/lychee@sha256:<digest>
    entrypoint: [""]
  rules: *guide-release
  needs: [guide-build]
  script:
    - lychee --offline --no-progress --root-dir "$CI_PROJECT_DIR/guide/site/dist/public" guide/site/dist/public
    - lychee --offline --no-progress --root-dir "$CI_PROJECT_DIR/guide/site/dist/internal" guide/site/dist/internal
guide-publish:
  stage: deploy
  image: mcr.microsoft.com/playwright:v<version>-noble
  rules: *guide-release
  needs: [guide-build, guide-publish-links]
  environment: guide
  variables: { SITE_BASE: "<the path the sites are served under, or empty>" }
  script:
    - cd guide/site && npm ci && npm run build:public && npm run build:internal   # again under the served path, with the built videos
    - <deploy dist/public to the public host>
    - <deploy dist/internal behind the company sign-in>
```

Add `guide`, `guide-shots` and `guide-links` (and the mobile shots job, for a mobile app) to the `gate` job's `needs`, and a `deploy` stage to `stages`. CI never commits or pushes anything to the repository.
