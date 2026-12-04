# CI templates

## GitHub Actions

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@<sha>        # pin to a commit SHA
      - uses: actions/setup-node@<sha>
        with: { node-version-file: .nvmrc, cache: npm }
      - run: npm ci
      - run: npm run typecheck              # every command from AGENTS.md's Commands section, as written there
      - run: npm test
      - run: npm run build
  security:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@<sha>
        with: { fetch-depth: 0 }
      - uses: gitleaks/gitleaks-action@<sha>
      - uses: google/osv-scanner-action/osv-scanner-action@<sha>
        with: { scan-args: "--recursive ./" }
  working-docs:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@<sha>
      - run: |
          leaks=$(git ls-files 'docs/tasks/*.md')
          test -z "$leaks" || { echo "::error::Delete task files before merge; move what lasts into docs/: $leaks"; exit 1; }
  e2e:                                       # only when the project has end-to-end or BDD tests
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@<sha>
      - run: <the project's e2e command, retries off, JUnit to test-results/>   # e.g. PLAYWRIGHT_JUNIT_OUTPUT_FILE=test-results/junit.xml npx playwright test --reporter=junit
      - run: <the project's test-count check on test-results/>   # see Test-count check
        if: always()
      - uses: actions/upload-artifact@<sha>
        if: failure()
        with: { name: e2e-evidence, path: test-results/ }
  rulebook:                                  # only with CODE_REVIEW.md or rfc/ (review-rulebook)
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@<sha>
        with: { fetch-depth: 0 }             # the freshness check needs the merge base
      - uses: actions/setup-node@<sha>
        with: { node-version: <22.18 or newer> }
      - run: node .ci/rulebook-check.mts ${{ github.event_name == 'pull_request' && format('--base origin/{0} --mode same-pr', github.base_ref) || '' }}
  gate:
    if: always()
    needs: [verify, security, working-docs, e2e, rulebook]   # drop e2e and rulebook if the project has neither
    runs-on: ubuntu-latest
    steps:
      - run: test "${{ contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled') || contains(needs.*.result, 'skipped') }}" = "false"
```

The `working-docs` job enforces the rule for people and other tools too: task files never reach the base branch (`git ls-files` pathspecs also match nested folders). Point it at the project's folders if they differ; drop the job if the project turned the rule off.

Branch protection: require the `gate` check and an up-to-date branch, and block force pushes, for example with `gh api -X PUT repos/<owner>/<repo>/branches/main/protection …` (only after the user agrees).

## GitLab CI

```yaml
stages: [verify, gate]
default:
  interruptible: true
verify:
  stage: verify
  image: node:22@sha256:<digest>
  cache: { key: { files: [package-lock.json] }, paths: [.npm/] }
  script:
    - npm ci --cache .npm --prefer-offline
    - npm run typecheck
    - npm test
    - npm run build
secrets:
  stage: verify
  image: zricethezav/gitleaks@sha256:<digest>
  script: [gitleaks detect --source . --redact]
working-docs:
  stage: verify
  image: alpine/git@sha256:<digest>
  script:
    - |
      leaks=$(git ls-files 'docs/tasks/*.md')
      test -z "$leaks" || { echo "Delete task files before merge; move what lasts into docs/: $leaks"; exit 1; }
e2e:                                         # only when the project has end-to-end or BDD tests
  stage: verify
  image: <the project's e2e image>@sha256:<digest>
  script:                                    # after_script can't fail a job, so the count check runs in script
    - status=0; <the project's e2e command, retries off, JUnit to test-results/> || status=$?
    - <the project's test-count check on test-results/>
    - exit $status
  artifacts:
    when: always
    paths: [test-results/]
    reports: { junit: test-results/*.xml }
rulebook:                                    # only with CODE_REVIEW.md or rfc/ (review-rulebook)
  stage: verify
  image: node:22@sha256:<digest>             # Node 22.18 or newer
  variables: { GIT_DEPTH: 0 }                # the freshness check needs the merge base
  script:
    - |
      if [ "${CI_COMMIT_BRANCH:-}" = "$CI_DEFAULT_BRANCH" ]; then
        node .ci/rulebook-check.mts
      else
        target="${CI_MERGE_REQUEST_TARGET_BRANCH_NAME:-$CI_DEFAULT_BRANCH}"
        git fetch --quiet origin "+refs/heads/$target:refs/remotes/origin/$target"
        node .ci/rulebook-check.mts --base "origin/$target" --mode same-pr
      fi
gate:
  stage: gate
  script: [echo "all checks passed"]
  needs: [verify, secrets, working-docs, e2e, rulebook]   # drop e2e and rulebook if the project has neither
```

Protect the main branch and require the pipeline to succeed before merge (Settings → Merge requests), with the user's agreement.

## Scheduled rulebook regeneration

Only for a project that already runs a coding agent in CI and wants the rulebook (review-rulebook) regenerated by a job instead of in each branch that changes an RFC. With it on, run the rulebook check with `--mode scheduled` in place of `--mode same-pr`: a stale rulebook then warns instead of failing. Everything here is the user's to switch on: the tokens, the model key and the schedule.

- **Once a day, or by hand.** A cheap step without the model skips the run when the newest commit touching `rfc/` or `principles/` is already an ancestor of the newest commit touching the rulebook and no PR or MR from `maintenance/review-rulebook` is open. A run by hand always regenerates (after a new jig version, for example).
- **The agent** has jig installed (as jig's README says) and gets the prompt below. Examples, to check against the pinned CLI's docs: `claude -p "<prompt>" --permission-mode acceptEdits --allowedTools "Read,Write,Edit,Glob,Grep,Bash(git:*),Bash(gh:*),Bash(glab:*),Bash(node:*)"`, or `codex exec --full-auto "<prompt>"`.
- **One branch, one PR or MR,** `maintenance/review-rulebook`, updated in place; nothing when the rulebook didn't change. A person reviews and merges it.
- **Tokens.** GitHub: a GitHub App token or a fine-grained personal access token with contents and pull-request write on this repository, never `GITHUB_TOKEN` (a pull request it opens doesn't start workflows, so the required `gate` never reports). GitLab: a project access token with `api` and `write_repository`. The model key is an environment secret (GitHub) or a masked, protected variable (GitLab); the schedule runs on the protected default branch, which can read it.

Prompt: `Use the review-rulebook skill: regenerate the rulebook in scheduled mode, push the branch maintenance/review-rulebook, and open or update its pull request (merge request) with the Rulebook report. Never merge.`

GitHub Actions (`.github/workflows/review-rulebook.yml`):

```yaml
name: Review rulebook
on:
  schedule: [{ cron: "17 3 * * *" }]
  workflow_dispatch:
permissions:
  contents: read
concurrency: { group: review-rulebook, cancel-in-progress: false }
jobs:
  regenerate:
    runs-on: ubuntu-latest
    timeout-minutes: 60
    environment: review-rulebook             # holds the app key and the model key
    steps:
      - uses: actions/create-github-app-token@<sha>
        id: app
        with: { app-id: "${{ vars.RULEBOOK_APP_ID }}", private-key: "${{ secrets.RULEBOOK_APP_KEY }}" }
      - uses: actions/checkout@<sha>
        with: { fetch-depth: 0, token: "${{ steps.app.outputs.token }}" }
      - uses: actions/setup-node@<sha>
        with: { node-version: <22.18 or newer> }
      - id: stale
        env: { GH_TOKEN: "${{ steps.app.outputs.token }}", EVENT: "${{ github.event_name }}" }
        run: |
          src=$(git log -1 --format=%H -- rfc principles)
          book=$(git log -1 --format=%H -- CODE_REVIEW.md code-review)
          open=$(gh pr list --head maintenance/review-rulebook --state open --json number --jq length)
          if [ "$EVENT" = workflow_dispatch ] || [ "$open" != 0 ] || [ -z "$book" ] || ! git merge-base --is-ancestor "$src" "$book"; then
            echo "run=true" >> "$GITHUB_OUTPUT"
          fi
      - if: steps.stale.outputs.run == 'true'
        env:
          GH_TOKEN: "${{ steps.app.outputs.token }}"
          ANTHROPIC_API_KEY: "${{ secrets.ANTHROPIC_API_KEY }}"   # the key your agent uses
        run: <agent command with the prompt above>
```

GitLab CI (a job in `.gitlab-ci.yml`, plus a pipeline schedule with the variable `RULEBOOK_REGEN=1`; give the other jobs `rules` that leave this pipeline out if they shouldn't run in it):

```yaml
review-rulebook:
  stage: verify
  image: <an image with Node 22.18 or newer, git, glab and your agent>@sha256:<digest>
  rules:
    - if: '($CI_PIPELINE_SOURCE == "schedule" || $CI_PIPELINE_SOURCE == "web") && $RULEBOOK_REGEN == "1"'
  variables: { GIT_DEPTH: 0 }
  script:
    - |
      src=$(git log -1 --format=%H -- rfc principles)
      book=$(git log -1 --format=%H -- CODE_REVIEW.md code-review)
      open=$(GITLAB_TOKEN="$RULEBOOK_TOKEN" glab api "projects/:id/merge_requests?state=opened&source_branch=maintenance%2Freview-rulebook" | grep -o '"iid"' | wc -l | tr -d ' ')
      if [ "$CI_PIPELINE_SOURCE" = schedule ] && [ "$open" = 0 ] && [ -n "$book" ] && git merge-base --is-ancestor "$src" "$book"; then
        echo "The rulebook is current."; exit 0
      fi
      git remote set-url origin "https://oauth2:${RULEBOOK_TOKEN}@${CI_SERVER_HOST}/${CI_PROJECT_PATH}.git"
      <agent command with the prompt above>   # it pushes with -o merge_request.create -o merge_request.target=$CI_DEFAULT_BRANCH
```

## Monorepo

For a workspace of packages, keep one `gate` and make the checks affected-only:

- **Pull requests:** `turbo run <tasks> --affected` (or the tool's equivalent: `nx affected`), with `fetch-depth: 0`. Set `TURBO_SCM_BASE` to the PR base SHA. A shallow checkout makes Turborepo treat every package as changed, so it falls back to everything, which is slow but safe.
- **Main:** run everything, with no filter.
- **Cache:** restore it on pull requests and save it only from main, so a branch can't poison it. Turborepo's local cache is `.turbo/cache`.
- **Slow job:** once one job is the bottleneck, give it a per-package matrix built from the affected list. If the list can't be computed, the fallback is the full matrix, never an empty one.

```yaml
      - uses: actions/cache/restore@<sha>
        if: github.event_name == 'pull_request'
        with: { path: .turbo/cache, key: "turbo-${{ github.sha }}", restore-keys: "turbo-" }
      - run: pnpm turbo run typecheck lint test build --affected
        if: github.event_name == 'pull_request'
        env: { TURBO_SCM_BASE: "${{ github.event.pull_request.base.sha }}" }
      - run: pnpm turbo run typecheck lint test build
        if: github.event_name != 'pull_request'
      - uses: actions/cache/save@<sha>
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
        with: { path: .turbo/cache, key: "turbo-${{ github.sha }}" }
```

## Code owners

`.github/CODEOWNERS` (GitHub) or `CODEOWNERS` (GitLab). The last matching line wins, so the catch-all goes first. Keep only the lines for files the project has, and use real team handles; never guess them.

```
*                     @org/maintainers
/AGENTS.md            @org/maintainers
/CLAUDE.md               @org/maintainers
/.claude/             @org/maintainers
/.github/             @org/platform
/.gitlab-ci.yml       @org/platform
/rfc/                 @org/architects
/principles/          @org/architects
/CODE_REVIEW.md       @org/architects
/code-review/         @org/architects
/eslint.config.*      @org/maintainers
/tsconfig*.json       @org/maintainers
```

Then turn on "Require review from Code Owners" (GitHub branch protection) or "Code owner approval" (GitLab protected branches), with the user's agreement.

## Test hygiene

Focused tests, skips without a linked issue, fixed sleeps and retries are caught by the stack's lint rules where it has them (see `result-checks.md` and the table in Tools by stack); where it has none, and for deleted or weakened tests, review catches them.

JUnit reports by stack (each must write a file, not print to the console): Playwright `--reporter=junit` with `PLAYWRIGHT_JUNIT_OUTPUT_FILE=test-results/junit.xml`, Vitest `--reporter=junit --outputFile.junit=test-results/junit.xml`, Jest `jest-junit` with `JEST_JUNIT_OUTPUT_DIR=test-results`, pytest `--junitxml=test-results/junit.xml`, Gradle `build/test-results/`, Go `gotestsum --junitfile test-results/junit.xml`, Xcode `xcresult` → `xcbeautify --report junit`, .NET `--logger "junit;LogFilePath=test-results/junit.xml"`.

## Tools by stack

| Stack | Test hygiene | Dependency audit | Notes |
|---|---|---|---|
| JS/TS | eslint-plugin-vitest or eslint-plugin-jest (`no-focused-tests`, `no-disabled-tests`, `expect-expect`, `no-conditional-expect`); Playwright `forbidOnly: true`, `retries: 0` | `npm audit`, osv-scanner | `tsc --noEmit` as its own step |
| JVM / Kotlin / Android | detekt or ktlint; JUnit `@Disabled` needs a reason | OWASP dependency-check, osv-scanner | `./gradlew check`; Android: `assembleRelease`, lint, instrumented tests on an emulator |
| Swift / iOS | SwiftLint | osv-scanner (SwiftPM) | `xcodebuild test` on a simulator; signing from CI secrets |
| Go | `go vet`, staticcheck | `govulncheck` | `go test -race ./...` |
| Python | ruff (including `PT` rules) | `pip-audit` | `pytest -p no:cacheprovider`; randomized order with pytest-randomly |
| .NET | analyzers as errors | `dotnet list package --vulnerable` | `dotnet test` |

## Bundle and size budgets

Measure the built, compressed artifact itself (for example the `.br` or `.gz` files, or the APK/IPA size), not the bundler's own summary, and fail when the measurement is empty. Keep the budget in a committed file; raising it is a reviewed diff that states the measurement and the reason. Report deltas on every PR, but ignore noise: flag a change only when it is both at least 1 KiB and at least 5 %.

## Test-count check

The count check compares the declared test count in the JUnit reports with the cases that ran and fails on an empty report. With shards, also check that their manifests are disjoint and together cover every test found, so a crashed shard can't pass silently.
