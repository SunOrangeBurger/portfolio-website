import { Marked } from 'marked';

export interface Page {
  kind: 'page';
  slug: string;
  title: string;
  summary: string;
  order: number;
  body: string;
}
export interface Folder {
  kind: 'folder';
  slug: string;
  title: string;
  summary: string;
  order: number;
  items: Page[];
}
export type Entry = Page | Folder;

export interface Site {
  name: string;
  role: string;
  description: string;
  neofetch: string[][];
  home: { label: string; lat: number; lon: number };
  startWith: string[];
  logo: string;
  defaultTheme: string;
}

/** Splits the `key: value` lines between the two `---` marks from the text under them. */
export function frontmatter(raw: string): { data: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) data[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { data, body: m[2] };
}

const byOrder = (a: Entry, b: Entry) => a.order - b.order || a.title.localeCompare(b.title);

/** Turns Markdown files, keyed by their path under content/, into the site's sections. */
export function buildTree(files: Record<string, string>): Entry[] {
  const top: Entry[] = [];
  const folders = new Map<string, Folder>();
  const folder = (slug: string) => {
    let f = folders.get(slug);
    if (!f) {
      f = { kind: 'folder', slug, title: slug, summary: '', order: 50, items: [] };
      folders.set(slug, f);
      top.push(f);
    }
    return f;
  };
  for (const [path, raw] of Object.entries(files)) {
    const parts = path.replace(/^.*content\//, '').replace(/\.md$/, '').split('/');
    if (parts.length > 2) throw new Error(`${path}: content folders can only be one level deep`);
    const slug = parts[parts.length - 1].toLowerCase();
    const { data, body } = frontmatter(raw);
    const meta = { title: data.title || slug, summary: data.summary || '', order: Number(data.order ?? 50) };
    if (parts.length === 1) top.push({ kind: 'page', slug, body, ...meta });
    else if (slug === '_index') Object.assign(folder(parts[0].toLowerCase()), meta);
    else folder(parts[0].toLowerCase()).items.push({ kind: 'page', slug, body, ...meta });
  }
  for (const f of folders.values()) f.items.sort(byOrder);
  return top.sort(byOrder);
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const marked = new Marked({
  renderer: {
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      return href.startsWith('run:')
        ? `<button type="button" data-run="${escapeHtml(decodeURIComponent(href.slice(4)))}">${text}</button>`
        : `<a href="${escapeHtml(href)}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
    },
  },
});

/** Renders one page's Markdown. A list line that starts `**label:**` becomes a label and value row. */
export function renderMarkdown(body: string): string {
  return (marked.parse(body, { async: false }) as string).replace(
    /<li>\s*<strong>([^<]*?):<\/strong>\s*([\s\S]*?)<\/li>/g,
    '<li class="kv"><b>$1</b><span>$2</span></li>',
  );
}

export const renderPage = (p: Page) => `<h2>${escapeHtml(p.title)}</h2>${renderMarkdown(p.body)}`;

/** The page's words without markup, for grep. */
export const plainText = (p: Page) =>
  [p.title, ...p.body.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`#>]/g, '').split('\n')]
    .map((l) => l.replace(/^\s*-\s+/, '').trim())
    .filter(Boolean);
