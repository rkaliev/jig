/**
 * Checks a project's product docs in guide/ for consistency (the product-docs skill). Copy it into the project and
 * run it in CI as the project's own check.
 *
 *   node guide-check.mts [<project-root>]
 *
 * Reads guide/guide.json (locales, scenario directories), walks guide/<public|internal>/<locale>/ and the scenario
 * directories (a shot is taken by a scenario tagged `@doc:<article>` or `doc:<article>` that names it), and prints one
 * "<path>: <message>" line per finding, paths relative to the root with "/". Exits 1 when there is any finding.
 * Node built-ins only; Node >= 22.18 (TypeScript run directly).
 */
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const AUDIENCES = ["public", "internal"] as const;
type Audience = (typeof AUDIENCES)[number];

interface Guide {
  locales: string[];
  scenarios: string[];
}

interface Article {
  rel: string; // project-relative posix path
  audience: Audience;
  locale: string;
  text: string;
}

/** Turns a path with either separator into a "/" path, so findings read the same on every OS. */
export function toPosix(p: string): string {
  return p.replace(/\\/g, "/");
}

function isFile(abs: string): boolean {
  try {
    return statSync(abs).isFile();
  } catch {
    return false;
  }
}

function walk(root: string, rel: string, skip: string[] = []): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
    const child = posix.join(rel, entry.name);
    if (entry.isDirectory()) {
      if (!skip.includes(entry.name)) out.push(...walk(root, child, skip));
    }
    else if (entry.isFile()) out.push(child);
  }
  return out;
}

const isArticle = (p: string) => /\.mdx?$/.test(p);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** `@doc:<article>` (BDD tags) or `doc:<article>` (Maestro tags), not a longer name that starts with it. */
const docTag = (article: string) => new RegExp(`(?<![\\w-])@?doc:${escape(article)}(?![\\w-])`);
/**
 * A shot is named in quotes (`"shift-opened"`), as a value (`: shift-opened`), or at the end of its image path
 * (`…/images/<article>/shift-opened`); other paths, such as a recording's, don't name it.
 */
const shotName = (article: string, shot: string) =>
  new RegExp(`(?:["']|:[ \\t]+|images/${escape(article)}/)${escape(shot)}(?=["'\\s]|$)`, "m");

function readScenarios(root: string, dirs: string[], findings: string[]): string[] {
  const texts: string[] = [];
  for (const dir of dirs.map(toPosix)) {
    if (!existsSync(join(root, dir))) {
      findings.push(`${dir}: scenario directory from guide.json does not exist`);
      continue;
    }
    if (!statSync(join(root, dir)).isDirectory()) {
      findings.push(`${dir}: scenario directory from guide.json is not a directory`);
      continue;
    }
    for (const f of walk(root, dir, ["node_modules", ".git"])) texts.push(readFileSync(join(root, f), "utf8"));
  }
  return texts;
}
const stem = (p: string) => posix.basename(p).replace(/\.mdx?$/, "");

function readGuide(root: string, findings: string[]): Guide | null {
  const rel = "guide/guide.json";
  if (!isFile(join(root, rel))) {
    findings.push(`${rel}: missing`);
    return null;
  }
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(join(root, rel), "utf8"));
  } catch (e) {
    findings.push(`${rel}: invalid JSON (${(e as Error).message})`);
    return null;
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    findings.push(`${rel}: must be a JSON object`);
    return null;
  }
  const { locales, defaultLocale, rtl, scenarios } = data as { locales?: unknown; defaultLocale?: unknown; rtl?: unknown; scenarios?: unknown };
  if (!Array.isArray(locales) || locales.length === 0 || !locales.every((l) => typeof l === "string" && l)) {
    findings.push(`${rel}: locales must be a non-empty list`);
    return null;
  }
  if (typeof defaultLocale !== "string" || !locales.includes(defaultLocale)) findings.push(`${rel}: defaultLocale must be one of locales`);
  for (const l of Array.isArray(rtl) ? rtl : []) if (!locales.includes(l)) findings.push(`${rel}: rtl locale ${l} is not in locales`);
  if (!Array.isArray(scenarios) || !scenarios.every((s) => typeof s === "string" && s)) {
    findings.push(`${rel}: scenarios must be a list of directories`);
    return { locales, scenarios: [] };
  }
  return { locales, scenarios };
}

/** Removes code, so brackets in examples aren't read as links. */
function stripCode(text: string): string {
  return text.replace(/^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1/gm, "").replace(/`[^`\n]*`/g, "");
}

function frontmatter(text: string): Record<string, string> | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(text);
  if (!m) return null;
  const fields: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) fields[kv[1]] = kv[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return fields;
}

/** The link target without angle brackets, title, query and fragment; null for external or same-page targets. */
function cleanTarget(raw: string): string | null {
  let t = raw.trim();
  t = t.startsWith("<") ? t.slice(1, t.indexOf(">") === -1 ? undefined : t.indexOf(">")) : t.split(/\s+/)[0] ?? "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith("//")) return null;
  t = t.replace(/[?#].*$/, "");
  return t === "" ? null : t;
}

interface Refs {
  images: { alt: string; target: string }[];
  links: string[];
  undefinedLabels: string[];
}

function references(text: string): Refs {
  const body = stripCode(text);
  const defs = new Map<string, string>();
  for (const m of body.matchAll(/^ {0,3}\[([^\]]+)\]:\s*(\S+)/gm)) defs.set(m[1].toLowerCase(), m[2]);
  const images: Refs["images"] = [];
  const links: string[] = [];
  const undefinedLabels: string[] = [];
  const ref = (text: string, label: string) => {
    const key = (label || text).toLowerCase();
    if (!defs.has(key)) undefinedLabels.push(label || text);
    return defs.get(key);
  };
  const push = (list: string[] | Refs["images"], raw: string | undefined, alt?: string) => {
    const target = raw === undefined ? null : cleanTarget(raw);
    if (target === null) return;
    if (alt === undefined) (list as string[]).push(target);
    else (list as Refs["images"]).push({ alt, target });
  };
  for (const m of body.matchAll(/!\[([^\]]*)\]\(([^)]*)\)/g)) push(images, m[2], m[1].trim());
  for (const m of body.matchAll(/!\[([^\]]*)\]\[([^\]]*)\]/g)) push(images, ref(m[1], m[2]), m[1].trim());
  for (const m of body.matchAll(/<img\b[^>]*>/gi)) {
    const src = /\bsrc\s*=\s*["']([^"']*)["']/i.exec(m[0])?.[1];
    const alt = /\balt\s*=\s*["']([^"']*)["']/i.exec(m[0])?.[1] ?? "";
    push(images, src, alt.trim());
  }
  for (const m of body.matchAll(/(?<!!)\[([^\]]*)\]\(([^)]*)\)/g)) push(links, m[2]);
  for (const m of body.matchAll(/(?<![!\]])\[([^\]]+)\]\[([^\]]*)\]/g)) push(links, ref(m[1], m[2]));
  return { images, links, undefinedLabels };
}

function articleCandidates(base: string): string[] {
  const p = base.replace(/\/+$/, "");
  if (/\.mdx?$/.test(p)) return [p];
  if (posix.extname(p) !== "") return [p];
  return [`${p}.md`, `${p}.mdx`, `${p}/index.md`, `${p}/index.mdx`];
}

/**
 * Resolves a link from an article to the project-relative path of the article (or file) it reaches, or null.
 * `x.md` targets are relative to the file; extensionless targets (`../x/`) are relative to the page's URL, as the
 * site serves them; `/en/x/` is a site path, looked up under public/ and then internal/. From an internal article a
 * page target is also looked up at the same place under public/, since the internal site serves both; a file
 * target stays exact, because the repo host follows it as written.
 */
export function resolveArticleLink(root: string, fromFile: string, target: string): string | null {
  let bases: string[];
  if (target.startsWith("/")) {
    bases = AUDIENCES.map((a) => posix.join("guide", a, target));
  } else if (/\.[A-Za-z0-9]+\/?$/.test(target)) {
    bases = [posix.join(posix.dirname(fromFile), target)];
  } else {
    const pageDir = stem(fromFile) === "index" ? posix.dirname(fromFile) : posix.join(posix.dirname(fromFile), stem(fromFile));
    bases = [posix.join(pageDir, target)];
  }
  const pageTarget = !target.startsWith("/") && !/\.[A-Za-z0-9]+\/?$/.test(target);
  if (fromFile.startsWith("guide/internal/") && pageTarget) {
    bases.push(...bases.map((b) => posix.normalize(b).replace(/^guide\/internal\//, "guide/public/")));
  }
  for (const base of bases) {
    for (const c of articleCandidates(posix.normalize(base))) if (!c.startsWith("..") && isFile(join(root, c))) return c;
  }
  return null;
}

export function check(root: string): string[] {
  const findings: string[] = [];
  const guide = readGuide(root, findings);
  if (!guide) return findings;

  const articles: Article[] = [];
  const images = new Set<string>();
  const captionFiles: { audience: Audience; locale: string; rel: string }[] = [];
  const scenarios = readScenarios(root, guide.scenarios, findings);
  const tagged = (article: string) => scenarios.filter((s) => docTag(article).test(s));
  // Article names are unique per locale across both audiences: the internal site serves them side by side.
  const namesByLocale = new Map<string, Map<string, string>>(guide.locales.map((l) => [l, new Map()]));
  for (const audience of AUDIENCES) {
    const audDir = `guide/${audience}`;
    if (!existsSync(join(root, audDir))) {
      if (audience === "public") findings.push(`${audDir}: missing`);
      continue;
    }
    const perLocale = new Map<string, Set<string>>();
    for (const locale of guide.locales) {
      const dir = `${audDir}/${locale}`;
      if (!existsSync(join(root, dir))) {
        findings.push(`${dir}: missing locale folder`);
        continue;
      }
      const files = walk(root, dir).map((f) => posix.relative(dir, f));
      perLocale.set(locale, new Set(files.filter((f) => f.startsWith("images/") || isArticle(f) || f === "captions.json")));
      if (files.includes("captions.json")) captionFiles.push({ audience, locale, rel: `${dir}/captions.json` });
      const names = namesByLocale.get(locale)!;
      for (const f of files.sort()) {
        const rel = `${dir}/${f}`;
        if (f.startsWith("images/")) {
          images.add(rel);
          continue;
        }
        if (!isArticle(f)) continue;
        articles.push({ rel, audience, locale, text: readFileSync(join(root, rel), "utf8") });
        // Index pages are keyed by their place in the locale: one per folder, and never in both audiences.
        const name = stem(f);
        const key = name === "index" ? f.replace(/\.mdx?$/, "") : name;
        const first = names.get(key);
        if (first) findings.push(`${rel}: article name ${name} is also used by ${first}`);
        else names.set(key, rel);
      }
    }
    const all = new Set([...perLocale.values()].flatMap((s) => [...s]));
    for (const f of all) {
      const has = [...perLocale].filter(([, s]) => s.has(f)).map(([l]) => l);
      for (const [locale, s] of perLocale) if (!s.has(f)) findings.push(`${audDir}/${locale}/${f}: missing; it exists in ${has.join(", ")}`);
    }
  }

  const used = new Set<string>();
  for (const a of articles) {
    const fields = frontmatter(a.text);
    if (!fields) findings.push(`${a.rel}: no frontmatter (title and summary)`);
    else {
      if (!fields.title) findings.push(`${a.rel}: no title in frontmatter`);
      if (!fields.summary) findings.push(`${a.rel}: no summary in frontmatter`);
      if (fields.video === "true" && tagged(stem(a.rel)).length === 0) {
        findings.push(`${a.rel}: video: true, but no scenario is tagged @doc:${stem(a.rel)}`);
      }
    }
    const refs = references(a.text);
    for (const label of refs.undefinedLabels) findings.push(`${a.rel}: reference [${label}] is not defined`);
    for (const img of refs.images) {
      if (!img.alt) findings.push(`${a.rel}: image ${img.target} has no alt text`);
      if (img.target.startsWith("/")) {
        findings.push(`${a.rel}: image ${img.target} uses a site path; link it relative to the article`);
        continue;
      }
      const path = posix.normalize(posix.join(posix.dirname(a.rel), img.target));
      if (!isFile(join(root, path))) findings.push(`${a.rel}: image ${img.target} does not exist`);
      else used.add(path);
      if (a.audience === "public" && path.startsWith("guide/internal/")) findings.push(`${a.rel}: image ${img.target} is in internal/`);
    }
    for (const target of refs.links) {
      const to = resolveArticleLink(root, a.rel, target);
      if (!to) findings.push(`${a.rel}: link ${target} leads to no article`);
      else if (a.audience === "public" && to.startsWith("guide/internal/")) findings.push(`${a.rel}: links into internal/ (${target})`);
    }
  }
  for (const img of images) if (!used.has(img)) findings.push(`${img}: used by no article`);

  // A shot images/<article>/<shot>[.ios].png is taken by a scenario of that article that names <shot>.
  for (const img of images) {
    const m = /\/images\/(?:(.+)\/)?([^/]+?)(?:\.ios)?\.[A-Za-z0-9]+$/.exec(img);
    const article = m?.[1] ?? "";
    const shot = m?.[2] ?? "";
    if (!article || !tagged(article).some((s) => shotName(article, shot).test(s))) {
      findings.push(`${img}: taken by no scenario tagged @doc:${article || "<article>"}`);
    }
  }

  // Video captions: step text → caption, the same keys in every locale of an audience.
  const captionKeys = new Map<string, Map<string, Set<string>>>();
  for (const c of captionFiles) {
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(join(root, c.rel), "utf8"));
    } catch {
      data = null;
    }
    if (data === null || typeof data !== "object" || Array.isArray(data) || !Object.values(data).every((v) => typeof v === "string")) {
      findings.push(`${c.rel}: must map step text to caption text`);
      continue;
    }
    const byLocale = captionKeys.get(c.audience) ?? new Map<string, Set<string>>();
    byLocale.set(c.locale, new Set(Object.keys(data)));
    captionKeys.set(c.audience, byLocale);
  }
  for (const [audience, byLocale] of captionKeys) {
    const all = new Set([...byLocale.values()].flatMap((s) => [...s]));
    for (const key of all) {
      const has = [...byLocale].filter(([, s]) => s.has(key)).map(([l]) => l);
      for (const [locale, s] of byLocale) {
        if (!s.has(key)) findings.push(`guide/${audience}/${locale}/captions.json: caption for "${key}" missing; it exists in ${has.join(", ")}`);
      }
    }
  }

  return [...new Set(findings.map(toPosix))].sort();
}

// Node runs the main module by its real path, so compare real paths: the script is often reached through a symlink.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const findings = check(resolve(process.argv[2] ?? "."));
  for (const f of findings) console.log(f);
  process.exitCode = findings.length > 0 ? 1 : 0;
}
