/**
 * Checks a project's product docs in guide/ for consistency (the product-docs skill). Copy it into the project and
 * run it in CI as the project's own check.
 *
 *   node guide-check.mts [<project-root>]
 *
 * Reads guide/guide.json (locales, scenario directories), walks guide/<public|internal>/<locale>/ and prints one
 * "<path>: <message>" line per finding, paths relative to the root with "/". Exits 1 when there is any finding.
 * Node built-ins only; Node >= 22.18 (TypeScript run directly).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, posix, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const AUDIENCES = ["public", "internal"] as const;
type Audience = (typeof AUDIENCES)[number];

interface Guide {
  locales: string[];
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

function walk(root: string, rel: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
    const child = posix.join(rel, entry.name);
    if (entry.isDirectory()) out.push(...walk(root, child));
    else if (entry.isFile()) out.push(child);
  }
  return out;
}

const isArticle = (p: string) => /\.mdx?$/.test(p);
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
  const locales = (data as { locales?: unknown }).locales;
  if (!Array.isArray(locales) || locales.length === 0 || !locales.every((l) => typeof l === "string" && l)) {
    findings.push(`${rel}: locales must be a non-empty list`);
    return null;
  }
  return { locales };
}

/** Removes code, so brackets in examples aren't read as links. */
function stripCode(text: string): string {
  return text.replace(/^(```|~~~)[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, "");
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
}

function references(text: string): Refs {
  const body = stripCode(text);
  const defs = new Map<string, string>();
  for (const m of body.matchAll(/^ {0,3}\[([^\]]+)\]:\s*(\S+)/gm)) defs.set(m[1].toLowerCase(), m[2]);
  const images: Refs["images"] = [];
  const links: string[] = [];
  const push = (list: string[] | Refs["images"], raw: string | undefined, alt?: string) => {
    const target = raw === undefined ? null : cleanTarget(raw);
    if (target === null) return;
    if (alt === undefined) (list as string[]).push(target);
    else (list as Refs["images"]).push({ alt, target });
  };
  for (const m of body.matchAll(/!\[([^\]]*)\]\(([^)]*)\)/g)) push(images, m[2], m[1].trim());
  for (const m of body.matchAll(/!\[([^\]]*)\]\[([^\]]*)\]/g)) push(images, defs.get((m[2] || m[1]).toLowerCase()), m[1].trim());
  for (const m of body.matchAll(/<img\b[^>]*>/gi)) {
    const src = /\bsrc\s*=\s*["']([^"']*)["']/i.exec(m[0])?.[1];
    const alt = /\balt\s*=\s*["']([^"']*)["']/i.exec(m[0])?.[1] ?? "";
    push(images, src, alt.trim());
  }
  for (const m of body.matchAll(/(?<!!)\[([^\]]*)\]\(([^)]*)\)/g)) push(links, m[2]);
  for (const m of body.matchAll(/(?<![!\]])\[([^\]]+)\]\[([^\]]*)\]/g)) push(links, defs.get((m[2] || m[1]).toLowerCase()));
  return { images, links };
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
 * site serves them; `/en/x/` is a site path, looked up under public/ and then internal/.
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
      perLocale.set(locale, new Set(files.filter((f) => f.startsWith("images/") || isArticle(f))));
      const names = namesByLocale.get(locale)!;
      for (const f of files.sort()) {
        const rel = `${dir}/${f}`;
        if (f.startsWith("images/")) {
          images.add(rel);
          continue;
        }
        if (!isArticle(f)) continue;
        articles.push({ rel, audience, locale, text: readFileSync(join(root, rel), "utf8") });
        const name = stem(f);
        if (name === "index") continue;
        const first = names.get(name);
        if (first) findings.push(`${rel}: article name ${name} is also used by ${first}`);
        else names.set(name, rel);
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
    }
    const refs = references(a.text);
    for (const img of refs.images) {
      const path = img.target.startsWith("/")
        ? AUDIENCES.map((aud) => posix.join("guide", aud, img.target)).find((p) => isFile(join(root, p))) ?? null
        : posix.normalize(posix.join(posix.dirname(a.rel), img.target));
      if (!path || !isFile(join(root, path))) findings.push(`${a.rel}: image ${img.target} does not exist`);
      else used.add(path);
      if (!img.alt) findings.push(`${a.rel}: image ${img.target} has no alt text`);
    }
    for (const target of refs.links) {
      const to = resolveArticleLink(root, a.rel, target);
      if (!to) findings.push(`${a.rel}: link ${target} leads to no article`);
      else if (a.audience === "public" && to.startsWith("guide/internal/")) findings.push(`${a.rel}: links into internal/ (${target})`);
    }
  }
  for (const img of images) if (!used.has(img)) findings.push(`${img}: used by no article`);

  return [...new Set(findings.map(toPosix))].sort();
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const findings = check(resolve(process.argv[2] ?? "."));
  for (const f of findings) console.log(f);
  process.exitCode = findings.length > 0 ? 1 : 0;
}
