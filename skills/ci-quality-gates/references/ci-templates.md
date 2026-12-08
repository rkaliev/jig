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
          test -z "$leaks" || { echo "::error::Delete task files before merge; move what lasts into docs/ and rfc/: $leaks"; exit 1; }
  e2e:                                       # only when the project has end-to-end or BDD tests
    needs: [verify]                          # verify is the code gate: the expensive jobs (e2e, AI review) wait for it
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
      test -z "$leaks" || { echo "Delete task files before merge; move what lasts into docs/ and rfc/: $leaks"; exit 1; }
e2e:                                         # only when the project has end-to-end or BDD tests
  stage: verify
  needs: [verify]                            # verify is the code gate: the expensive jobs (e2e, AI review) wait for it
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
| JS/TS | `@vitest/eslint-plugin` or `eslint-plugin-jest` (`no-focused-tests`, `no-disabled-tests`, `expect-expect`, `valid-expect`, `no-standalone-expect`, `no-conditional-expect`, `no-large-snapshots`); Playwright `forbidOnly: true`, `retries: 0` | `npm audit`, osv-scanner | `tsc --noEmit` as its own step |
| JVM / Kotlin / Android | detekt or ktlint; JUnit `@Disabled` needs a reason | OWASP dependency-check, osv-scanner | `./gradlew check`; Android: `assembleRelease`, lint, instrumented tests on an emulator |
| Swift / iOS | SwiftLint | osv-scanner (SwiftPM) | `xcodebuild test` on a simulator; signing from CI secrets |
| Go | `go vet`, staticcheck | `govulncheck` | `go test -race ./...` |
| Python | ruff (including `PT` rules) | `pip-audit` | `pytest -p no:cacheprovider`; randomized order with pytest-randomly |
| .NET | analyzers as errors | `dotnet list package --vulnerable` | `dotnet test` |

## Bundle and size budgets

Measure the built, compressed artifact itself (for example the `.br` or `.gz` files, or the APK/IPA size), not the bundler's own summary, and fail when the measurement is empty. Keep the budget in a committed file; raising it is a reviewed diff that states the measurement and the reason. Report deltas on every PR, but ignore noise: flag a change only when it is both at least 1 KiB and at least 5 %.

## Test-count check

The count check compares the declared test count in the JUnit reports with the cases that ran and fails on an empty report. The expected number comes from the runner's own listing, not from the report it checks: `npx playwright test --list`, `vitest list`, `pytest --collect-only -q`, `go test -list '^(Test|Fuzz|Example)' ./...` (Go lists top-level tests, fuzz targets and examples with output: count only report cases without `/`), with the same filters and projects as the run. It fails unless executed plus allowed skips equals expected and every skipped test is on a committed allow list; an entry is added only in the skip's own commit, with its reason and the user's agreement (test-standard, "Changing tests"), and removed with the skip. With shards, also check that their manifests are disjoint and together cover every test found, so a crashed shard can't pass silently.
