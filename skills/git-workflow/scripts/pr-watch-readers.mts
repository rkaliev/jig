/**
 * The platform readers of pr-watch.mts: one read of a GitHub pull request (`gh api graphql`) or a GitLab merge request
 * (`glab api`, GET only) turned into the same Snapshot. Only reads. Node built-ins only.
 */

export type Platform = "github" | "gitlab";

export interface Item {
  id: string;
  kind: "thread" | "review" | "comment";
  author: string;
  url: string;
  path?: string;
  line?: number;
  resolved: boolean;
  lastAuthor: string;
  lastId: string;
  at: string;
  /** When someone other than a bot or the viewer last edited a review body or comment; an older answer no longer covers it. */
  editedAt?: string;
  anchor: string;
  excerpt: string;
}

export interface Check {
  name: string;
  status: "pending" | "success" | "failed" | "skipped";
  /** Who set it, when the platform says: a GitHub app's bot login (`<slug>[bot]`) or status creator, a GitLab status author. */
  source?: string;
  /** A GitLab job that failed but may fail (`allow_failure`): `skipped` for the pipeline, a rejection for a reviewer. */
  allowedFailure?: true;
  /** When it finished, or started while it runs (ISO 8601), when the platform says. */
  at?: string;
}

export interface Verdict {
  author: string;
  kind: "approved" | "changes_requested";
  commit: string | null;
  /** When it was given (ISO 8601), when the platform says: a GitLab request for changes carries no time. */
  at?: string;
}

export interface Snapshot {
  platform: Platform;
  number: number;
  url: string;
  state: "open" | "merged" | "closed";
  head: string;
  /** The PR/MR's source branch. */
  branch: string;
  author: string;
  viewer: string;
  conflict: boolean | null;
  /** The platform says unresolved threads hold the merge (GitLab `blocking_discussions_resolved: false`); null: unknown. */
  threadsBlockMerge: boolean | null;
  checks: Check[];
  items: Item[];
  viewerComments: { body: string; at: string }[];
  verdicts: Verdict[];
  verdictSignals: { approval: boolean; changesRequested: boolean };
  problems: string[];
}

/** A login as both platforms and both GitHub APIs spell it: no `[bot]` suffix, lower case. */
export const login = (name: string): string => name.replace(/\[bot\]$/i, "").toLowerCase();

const isBotName = (name: string): boolean => /\[bot\]$/i.test(name);

/**
 * Whether `author` is the configured `reviewer`. On GitHub a reviewer written `X[bot]` is only the app (the reader spells
 * app authors `X[bot]`), so a user account named X can't stand in for it; a plain `X` matches either, as before. GitLab
 * logins carry no `[bot]`, so there the suffix doesn't matter.
 */
export const sameReviewer = (author: string, reviewer: string, platform: Platform): boolean =>
  login(author) === login(reviewer.replace(/^@/, "")) && (platform !== "github" || !isBotName(reviewer) || isBotName(author));

/** The key that keeps a user X and an app X[bot] apart. */
export const authorKey = (name: string): string => login(name) + (isBotName(name) ? "[bot]" : "");

export type FailureKind = "cli-missing" | "auth" | "not-found" | "transient";
export type ExecResult = { ok: true; stdout: string } | { ok: false; kind: FailureKind; error: string };
/** Runs a command with an argument array (never a shell). */
export type Exec = (cmd: string, args: string[]) => Promise<ExecResult>;
export interface Remote {
  host: string;
  path: string;
}
export type ReadResult = { snapshot: Snapshot } | { failure: { kind: FailureKind; error: string } };

/** The host and project path of a git remote URL (scp-like, ssh:// or https://), or null when it is not one. */
export function parseRemote(url: string): Remote | null {
  const full = /^(?:ssh|https?|git):\/\/(?:[^@/\s]+@)?([^:/\s]+)(?::\d+)?\/([^\s]+)$/.exec(url);
  // scp-like `[user@]host:path`: a one-letter host or a path from "/" is a Windows or local path, not a remote.
  const scp = /^(?:[\w.-]+@)?([^:/\s]{2,}):(?!\/)([^\s]+)$/.exec(url);
  const m = /^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? full : scp;
  if (m === null) return null;
  const path = m[2]!.replace(/\/+$/, "").replace(/\.git$/, "").replace(/^\/+/, "");
  if (!/^[^/]+(\/[^/]+)+$/.test(path)) return null;
  // A host never starts with "-": it is passed to ssh and the CLIs as an argument.
  if (!/^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(m[1]!)) return null;
  return { host: m[1]!.toLowerCase(), path };
}

export function detectPlatform(host: string, override?: Platform): Platform {
  return override ?? (host === "github.com" ? "github" : "gitlab");
}

const EXCERPT_MAX = 300;
const excerpt = (body: string): string => {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length <= EXCERPT_MAX ? flat : `${flat.slice(0, EXCERPT_MAX - 1)}…`;
};
const fragment = (url: string): string => url.slice(url.indexOf("#") + 1);
const transient = (error: string): ReadResult => ({ failure: { kind: "transient", error } });
const notFound = (error: string): ReadResult => ({ failure: { kind: "not-found", error } });

/** Runs a read and parses its JSON; a failure or unparsable output becomes a ReadResult failure. */
async function readJson(exec: Exec, cmd: string, args: string[]): Promise<{ json: any } | { failure: ReadResult }> {
  const r = await exec(cmd, args);
  if (!r.ok) return { failure: { failure: { kind: r.kind, error: r.error } } };
  try {
    return { json: JSON.parse(r.stdout) };
  } catch {
    return { failure: transient(`${cmd}: output is not JSON`) };
  }
}

const GH_LOOKUP = `query($owner: String!, $name: String!, $branch: String!) {
  repository(owner: $owner, name: $name) { pullRequests(headRefName: $branch, states: OPEN, first: 20) { nodes { number isCrossRepository } } }
}`;

const GH_EDIT_NODES = "nodes { editedAt editor { login __typename } }";
/** Both ends of the edit history, so the newest edits are read whichever order GitHub pages it in. */
const GH_EDITS = `editor { login __typename } userContentEdits(last: 10) { ${GH_EDIT_NODES} } editsFirst: userContentEdits(first: 10) { ${GH_EDIT_NODES} }`;
const GH_REVIEW = `id url state body author { login __typename } commit { oid } submittedAt lastEditedAt ${GH_EDITS}`;

/** Older reviews of a pull request, 100 before `before`: replies in review threads count as reviews too. */
const GH_REVIEWS_BEFORE = `query($owner: String!, $name: String!, $number: Int!, $before: String!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviews(last: 100, before: $before) {
        pageInfo { hasPreviousPage startCursor }
        nodes { ${GH_REVIEW} }
      }
    }
  }
}`;
/** At most this many review pages in all (1,000 reviews); past that the read is partial. */
const GH_REVIEW_PAGES = 10;

const GH_PR = `query($owner: String!, $name: String!, $number: Int!) {
  viewer { login }
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      number url state headRefOid headRefName mergeable author { login }
      reviewThreads(first: 100) {
        pageInfo { hasNextPage }
        nodes {
          id isResolved path line
          opening: comments(first: 1) { nodes { id url author { login __typename } body createdAt } }
          latest: comments(last: 1) { nodes { id author { login __typename } } }
        }
      }
      reviews(last: 100) {
        pageInfo { hasPreviousPage startCursor }
        nodes { ${GH_REVIEW} }
      }
      comments(last: 100) {
        pageInfo { hasPreviousPage }
        nodes { id url body author { login __typename } createdAt lastEditedAt ${GH_EDITS} }
      }
      commits(last: 1) {
        nodes { commit { oid statusCheckRollup { contexts(first: 100) {
          pageInfo { hasNextPage }
          nodes { __typename ... on CheckRun { name status conclusion startedAt completedAt checkSuite { app { slug } } } ... on StatusContext { context state createdAt creator { login __typename } } }
        } } } }
      }
    }
  }
}`;

/** An author as GitHub's REST API spells it: an app's bot is `X[bot]`, so it doesn't pass for a user named X. */
const ghLogin = (author: { login?: string; __typename?: string } | null | undefined): string =>
  author?.login === undefined ? "ghost" : author.__typename === "Bot" && !isBotName(author.login) ? `${author.login}[bot]` : author.login;

/**
 * The newest edit by someone other than a bot or the viewer: from both ends of the item's edit history (10 edits each)
 * and from its last edit (`lastEditedAt` + `editor`). A later edit by a bot or
 * by the viewer (ticking a box) doesn't hide a person's edit that the history shows. Missing fields mean no such edit.
 */
const ghEditedAt = (node: any, viewer: string): string | undefined => {
  const byPerson = (e: any) => typeof e?.editedAt === "string" && e.editor?.__typename === "User" && login(e.editor.login ?? "") !== login(viewer);
  const edits = [...((node?.userContentEdits?.nodes ?? []) as any[]), ...((node?.editsFirst?.nodes ?? []) as any[]), { editedAt: node?.lastEditedAt, editor: node?.editor }];
  return edits.filter(byPerson).map((e) => e.editedAt as string).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1);
};

const withEdit = (item: Item, editedAt: string | undefined): Item => (editedAt === undefined ? item : { ...item, editedAt });

function ghCheck(node: any): Check | null {
  let check: Check | null = null;
  if (node?.__typename === "CheckRun") {
    const c = node.conclusion;
    const status = node.status !== "COMPLETED" ? "pending" : c === "SUCCESS" || c === "NEUTRAL" ? "success" : c === "SKIPPED" ? "skipped" : "failed";
    check = { name: node.name, status };
    const app = node.checkSuite?.app?.slug;
    if (typeof app === "string") check.source = `${app}[bot]`;
    const at = node.completedAt ?? node.startedAt;
    if (typeof at === "string") check.at = at;
  } else if (node?.__typename === "StatusContext") {
    const st = node.state;
    const status = st === "SUCCESS" ? "success" : st === "PENDING" || st === "EXPECTED" ? "pending" : "failed";
    check = { name: node.context, status };
    if (typeof node.creator?.login === "string") check.source = ghLogin(node.creator);
    if (typeof node.createdAt === "string") check.at = node.createdAt;
  }
  return check;
}

/**
 * A pull request's reviews, oldest first: the newest page from the main query, then up to `GH_REVIEW_PAGES - 1` older
 * pages read with `readPage(before)`. `partial` when older reviews remain after that.
 */
async function readAllReviews(
  readPage: (before: string) => Promise<{ json: any } | { failure: ReadResult }>,
  newest: { nodes?: any[]; pageInfo?: { hasPreviousPage?: boolean; startCursor?: string } } | undefined,
): Promise<{ reviews: any[]; partial: boolean } | ReadResult> {
  const reviews: any[] = [...(newest?.nodes ?? [])];
  let page = newest?.pageInfo;
  for (let n = 1; page?.hasPreviousPage === true && typeof page.startCursor === "string" && n < GH_REVIEW_PAGES; n++) {
    const older = await readPage(page.startCursor);
    if ("failure" in older) return older.failure;
    const got = older.json?.data?.repository?.pullRequest?.reviews;
    if (got === undefined || got === null) return transient("unexpected GraphQL response");
    reviews.unshift(...(got.nodes ?? []));
    page = got.pageInfo;
  }
  return { reviews, partial: page?.hasPreviousPage === true };
}

/** Reads a GitHub pull request (by number, or the open one of `branch`) into a snapshot. Read-only GraphQL. */
export async function readGitHub(exec: Exec, remote: Remote, pr: number | undefined, branch: string): Promise<ReadResult> {
  const [owner, ...rest] = remote.path.split("/");
  const name = rest.join("/");
  const base = ["api", "graphql", ...(remote.host === "github.com" ? [] : ["--hostname", remote.host])];
  const strings = (vars: Record<string, string>) => Object.entries(vars).flatMap(([k, v]) => ["-f", `${k}=${v}`]);
  let number = pr;
  if (number === undefined) {
    const r = await readJson(exec, "gh", [...base, "-f", `query=${GH_LOOKUP}`, ...strings({ owner: owner!, name, branch })]);
    if ("failure" in r) return r.failure;
    const nodes: any[] = r.json?.data?.repository?.pullRequests?.nodes ?? [];
    number = nodes.find((n) => n?.isCrossRepository !== true)?.number;
    if (typeof number !== "number") return notFound(`no open pull request for branch ${branch}`);
  }
  const r = await readJson(exec, "gh", [...base, "-f", `query=${GH_PR}`, ...strings({ owner: owner!, name }), "-F", `number=${number}`]);
  if ("failure" in r) return r.failure;
  const data = r.json?.data;
  const p = data?.repository?.pullRequest;
  if (p === null) return notFound(`pull request ${number} not found`);
  if (typeof p?.headRefOid !== "string" || typeof data?.viewer?.login !== "string") return transient("unexpected GraphQL response");
  const viewer: string = data.viewer.login;
  const problems: string[] = [];
  const items: Item[] = [];
  const viewerComments: { body: string; at: string }[] = [];
  const verdicts: Verdict[] = [];

  if (p.reviewThreads?.pageInfo?.hasNextPage) problems.push("review threads: more than 100");
  for (const t of p.reviewThreads?.nodes ?? []) {
    const first = t.opening?.nodes?.[0];
    const last = t.latest?.nodes?.[0] ?? first;
    if (first === undefined) continue;
    const it: Item = {
      id: t.id,
      kind: "thread",
      author: ghLogin(first.author),
      url: first.url,
      resolved: t.isResolved === true,
      lastAuthor: ghLogin(last.author),
      lastId: last.id,
      at: first.createdAt,
      anchor: fragment(first.url),
      excerpt: excerpt(first.body ?? ""),
    };
    if (typeof t.path === "string") it.path = t.path;
    if (typeof t.line === "number") it.line = t.line;
    items.push(it);
  }

  const all = await readAllReviews((before) => readJson(exec, "gh", [...base, "-f", `query=${GH_REVIEWS_BEFORE}`, ...strings({ owner: owner!, name, before }), "-F", `number=${number}`]), p.reviews);
  if (!("reviews" in all)) return all;
  if (all.partial) problems.push(`reviews: more than ${GH_REVIEW_PAGES * 100}`);
  for (const rv of all.reviews) {
    if (rv.state === "PENDING" || rv.state === "DISMISSED") continue;
    const author = ghLogin(rv.author);
    if (rv.state === "APPROVED" || rv.state === "CHANGES_REQUESTED") {
      const verdict: Verdict = { author, kind: rv.state === "APPROVED" ? "approved" : "changes_requested", commit: rv.commit?.oid ?? null };
      if (typeof rv.submittedAt === "string") verdict.at = rv.submittedAt;
      verdicts.push(verdict);
    }
    const body = (rv.body ?? "").trim();
    if (body === "") continue;
    if (login(author) === login(viewer)) viewerComments.push({ body, at: rv.submittedAt });
    else items.push(withEdit({ id: rv.id, kind: "review", author, url: rv.url, resolved: false, lastAuthor: author, lastId: `${rv.id}:${rv.lastEditedAt ?? rv.submittedAt}`, at: rv.submittedAt, anchor: fragment(rv.url), excerpt: excerpt(body) }, ghEditedAt(rv, viewer)));
  }

  if (p.comments?.pageInfo?.hasPreviousPage) problems.push("comments: more than 100");
  for (const c of p.comments?.nodes ?? []) {
    const author = ghLogin(c.author);
    const body = c.body ?? "";
    if (login(author) === login(viewer)) viewerComments.push({ body, at: c.createdAt });
    else items.push(withEdit({ id: c.id, kind: "comment", author, url: c.url, resolved: false, lastAuthor: author, lastId: `${c.id}:${c.lastEditedAt ?? c.createdAt}`, at: c.createdAt, anchor: fragment(c.url), excerpt: excerpt(body) }, ghEditedAt(c, viewer)));
  }

  const lastCommit = p.commits?.nodes?.[0]?.commit;
  if (lastCommit !== undefined && lastCommit.oid !== p.headRefOid) return transient("the commit list lags the head");
  const contexts = lastCommit?.statusCheckRollup?.contexts;
  if (contexts?.pageInfo?.hasNextPage) problems.push("checks: more than 100");
  const checks = ((contexts?.nodes ?? []) as unknown[]).map(ghCheck).filter((c): c is Check => c !== null);

  return {
    snapshot: {
      platform: "github",
      number: p.number,
      url: p.url,
      state: p.state === "MERGED" ? "merged" : p.state === "CLOSED" ? "closed" : "open",
      head: p.headRefOid,
      branch: typeof p.headRefName === "string" ? p.headRefName : "",
      author: ghLogin(p.author),
      viewer,
      conflict: p.mergeable === "CONFLICTING" ? true : p.mergeable === "MERGEABLE" ? false : null,
      // GitHub shows conversation resolution only in branch protection or rulesets, which need more than read access.
      threadsBlockMerge: null,
      checks,
      items,
      viewerComments,
      verdicts,
      verdictSignals: { approval: true, changesRequested: true },
      problems,
    },
  };
}

const GL_PAGES = 5;
const GL_PER_PAGE = 100;

function glCheck(name: string, status: string, allowFailure: boolean, source?: unknown, at?: unknown): Check {
  const check: Check = { name, status: "pending" }; // created, waiting_for_resource, preparing, pending, running, scheduled, waiting_for_callback
  if (status === "success") check.status = "success";
  else if (status === "skipped") check.status = "skipped";
  else if (status === "failed" && allowFailure) {
    check.status = "skipped";
    check.allowedFailure = true;
  } else if (status === "failed" || status === "canceled" || status === "canceling") check.status = "failed";
  else if (status === "manual" && allowFailure) check.status = "skipped";
  if (typeof source === "string") check.source = source;
  if (typeof at === "string") check.at = at;
  return check;
}

const CONFLICT_UNKNOWN = new Set(["checking", "unchecked", "preparing", "approvals_syncing"]);

/** Review items, the viewer's own comments, and when each user last approved, from an MR's discussions. */
export function glItems(discussions: any[], url: string, viewer: string) {
  const items: Item[] = [];
  const viewerComments: { body: string; at: string }[] = [];
  const approvedAt = new Map<string, string>();
  for (const d of discussions) {
    for (const n of d.notes ?? []) {
      if (n.system === true && /^approved this merge request/.test(n.body ?? "")) {
        const who = login(n.author?.username ?? "ghost");
        const prev = approvedAt.get(who);
        if (prev === undefined || Date.parse(n.created_at) > Date.parse(prev)) approvedAt.set(who, n.created_at);
      }
    }
    const notes: any[] = (d.notes ?? []).filter((n: any) => n.system !== true);
    if (notes.length === 0) continue;
    for (const n of notes) if (login(n.author?.username ?? "ghost") === login(viewer)) viewerComments.push({ body: n.body ?? "", at: n.created_at });
    const first = notes[0];
    const last = notes[notes.length - 1];
    const author: string = first.author?.username ?? "ghost";
    const noteUrl = `${url}#note_${first.id}`;
    if (d.individual_note === true) {
      if (login(author) === login(viewer)) continue;
      items.push({ id: String(d.id), kind: "comment", author, url: noteUrl, resolved: false, lastAuthor: author, lastId: `${first.id}:${first.updated_at ?? first.created_at}`, at: first.created_at, anchor: `note_${first.id}`, excerpt: excerpt(first.body ?? "") });
      continue;
    }
    const resolvable = notes.filter((n) => n.resolvable === true);
    const it: Item = {
      id: String(d.id),
      kind: "thread",
      author,
      url: noteUrl,
      resolved: resolvable.length > 0 && resolvable.every((n) => n.resolved === true),
      lastAuthor: last.author?.username ?? "ghost",
      lastId: String(last.id),
      at: first.created_at,
      anchor: `note_${first.id}`,
      excerpt: excerpt(first.body ?? ""),
    };
    const pos = first.position;
    if (typeof pos?.new_path === "string" || typeof pos?.old_path === "string") it.path = pos.new_path ?? pos.old_path;
    const line = pos?.new_line ?? pos?.old_line;
    if (typeof line === "number") it.line = line;
    items.push(it);
  }
  return { items, viewerComments, approvedAt };
}

/** Verdicts: an approval counts for the MR version that was newest when it was given; requested changes carry no commit. */
export function glVerdicts(approvedBy: any[] | null, reviewers: any[] | null, versions: any[], approvedAt: Map<string, string>): Verdict[] {
  const byTime = [...versions].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const commitAt = (at: string | undefined): string | null =>
    at === undefined ? null : (byTime.find((v) => Date.parse(v.created_at) <= Date.parse(at))?.head_commit_sha ?? null);
  const verdicts: Verdict[] = [];
  for (const a of approvedBy ?? []) {
    const who: string = a.user?.username ?? "ghost";
    const at = approvedAt.get(login(who));
    const verdict: Verdict = { author: who, kind: "approved", commit: commitAt(at) };
    if (at !== undefined) verdict.at = at;
    verdicts.push(verdict);
  }
  for (const r of reviewers ?? []) {
    if (r.state === "requested_changes") verdicts.push({ author: r.user?.username ?? "ghost", kind: "changes_requested", commit: null });
  }
  return verdicts;
}

/**
 * Whether an MR conflicts: null while GitLab still computes it. `detailed_merge_status` names only the first failing
 * check, so `has_conflicts` and the older `broken_status` count too.
 */
export function glConflict(mr: any): boolean | null {
  const status: string | undefined = mr.detailed_merge_status;
  if (status !== undefined && CONFLICT_UNKNOWN.has(status)) return null;
  if (status === "conflict" || status === "broken_status" || mr.has_conflicts === true) return true;
  return status === undefined && typeof mr.has_conflicts !== "boolean" ? null : false;
}

/** A GitLab job's or status's time: when it finished, else started, else was created. */
const glTime = (x: any): unknown => x?.finished_at ?? x?.started_at ?? x?.created_at;

const isJobUrl = (url: unknown): boolean => typeof url === "string" && /\/-\/jobs\/\d+(?:[/?#]|$)/.test(url);

/**
 * Maps the head pipeline's jobs and bridges, then the commit statuses: never a job's own (same id), and, except for the
 * reviewer's check where every entry counts, no other pipeline's job named like a head job (stale on the same sha). A
 * status is another pipeline's job when its URL is a job's, or, with no URL (GitLab 19.5 gives job statuses none), when
 * its `pipeline_id` isn't the head pipeline's. Any other status counts, whatever its name.
 */
export function glChecks(jobs: any[], statuses: any[], reviewerCheck?: string, headPipelineId?: number): Check[] {
  const jobIds = new Set(jobs.map((j) => j.id));
  const jobNames = new Set(jobs.map((j) => j.name));
  const otherPipelineJob = (st: any): boolean =>
    isJobUrl(st.target_url) ||
    (!st.target_url && typeof st.pipeline_id === "number" && headPipelineId !== undefined && st.pipeline_id !== headPipelineId);
  return [
    ...jobs.map((j) => glCheck(j.name, j.status, j.allow_failure === true, undefined, glTime(j))),
    ...statuses
      .filter((st) => !jobIds.has(st.id) && (st.name === reviewerCheck || !jobNames.has(st.name) || !otherPipelineJob(st)))
      .map((st) => glCheck(st.name, st.status, st.allow_failure === true, st.author?.username, glTime(st))),
  ];
}

/** Reads a GitLab merge request (by IID, or the open one of `branch` in this project) into a snapshot. GET requests only. */
export async function readGitLab(exec: Exec, remote: Remote, mr: number | undefined, branch: string, reviewerCheck?: string): Promise<ReadResult> {
  const project = `projects/${encodeURIComponent(remote.path)}`;
  const get = (path: string) => readJson(exec, "glab", ["api", "--hostname", remote.host, path]);
  const problems: string[] = [];
  /** Every page of a list, up to GL_PAGES; a full last page is recorded as a partial read. */
  const list = async (path: string, what: string): Promise<{ json: any[] } | { failure: ReadResult }> => {
    const all: any[] = [];
    for (let page = 1; page <= GL_PAGES; page++) {
      const r = await get(`${path}${path.includes("?") ? "&" : "?"}per_page=${GL_PER_PAGE}&page=${page}`);
      if ("failure" in r) return r;
      if (!Array.isArray(r.json)) return { failure: transient(`${what}: unexpected response`) };
      all.push(...r.json);
      if (r.json.length < GL_PER_PAGE) return { json: all };
    }
    problems.push(`${what}: more than ${GL_PAGES * GL_PER_PAGE}`);
    return { json: all };
  };
  /** A list API this GitLab may not have, or not let the user read: null then. */
  const optional = async (path: string): Promise<{ json: any } | { failure: ReadResult }> => {
    const r = await get(path);
    if ("failure" in r && "failure" in r.failure && r.failure.failure.kind === "not-found") return { json: null };
    return r;
  };

  const user = await get("user");
  if ("failure" in user) return user.failure;
  const viewer = user.json?.username;
  if (typeof viewer !== "string") return transient("user: unexpected response");

  let iid = mr;
  if (iid === undefined) {
    const r = await get(`${project}/merge_requests?source_branch=${encodeURIComponent(branch)}&state=opened&per_page=20`);
    if ("failure" in r) return r.failure;
    // A fork's MR may use the same branch name: only an MR from this project counts.
    const own = Array.isArray(r.json) ? r.json.find((x: any) => x?.source_project_id === undefined || x.source_project_id === x.project_id) : undefined;
    iid = own?.iid;
    if (typeof iid !== "number") return notFound(`no open merge request for branch ${branch}`);
  }
  const base = `${project}/merge_requests/${iid}`;
  const m = await get(base);
  if ("failure" in m) return m.failure;
  const head = m.json?.sha;
  if (typeof head !== "string" || typeof m.json?.web_url !== "string") return transient("merge request: unexpected response");
  const url: string = m.json.web_url;

  const versions = await list(`${base}/versions`, "versions");
  if ("failure" in versions) return versions.failure;
  const discussions = await list(`${base}/discussions`, "discussions");
  if ("failure" in discussions) return discussions.failure;
  const approvals = await optional(`${base}/approvals`);
  if ("failure" in approvals) return approvals.failure;
  const reviewers = await optional(`${base}/reviewers`);
  if ("failure" in reviewers) return reviewers.failure;

  const jobs: any[] = [];
  const pipeline = m.json.head_pipeline;
  let headPipelineId: number | undefined;
  if (pipeline !== null && pipeline !== undefined && pipeline.sha === head) {
    headPipelineId = typeof pipeline.id === "number" ? pipeline.id : undefined;
    for (const kind of ["jobs", "bridges"]) {
      const r = await list(`${project}/pipelines/${pipeline.id}/${kind}`, kind);
      if ("failure" in r) return r.failure;
      jobs.push(...r.json);
    }
  }
  const statuses = await list(`${project}/repository/commits/${head}/statuses`, "statuses");
  if ("failure" in statuses) return statuses.failure;

  const { items, viewerComments, approvedAt } = glItems(discussions.json, url, viewer);
  const approvedBy = approvals.json === null ? null : (approvals.json?.approved_by ?? []);
  const reviewerList = Array.isArray(reviewers.json) ? reviewers.json : null;
  return {
    snapshot: {
      platform: "gitlab",
      number: m.json.iid,
      url,
      state: m.json.state === "merged" ? "merged" : m.json.state === "closed" ? "closed" : "open",
      head,
      branch: typeof m.json.source_branch === "string" ? m.json.source_branch : "",
      author: m.json.author?.username ?? "ghost",
      viewer,
      conflict: glConflict(m.json),
      threadsBlockMerge: typeof m.json.blocking_discussions_resolved === "boolean" ? !m.json.blocking_discussions_resolved : null,
      checks: glChecks(jobs, statuses.json, reviewerCheck, headPipelineId),
      items,
      viewerComments,
      verdicts: glVerdicts(approvedBy, reviewerList, versions.json, approvedAt),
      verdictSignals: { approval: approvals.json !== null, changesRequested: reviewers.json !== null },
      problems,
    },
  };
}
