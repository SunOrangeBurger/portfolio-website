import { signHtml } from './marks';
import { escapeHtml, plainText, renderPage, type Entry, type Folder, type Page, type Site } from './content';

export interface ThemeInfo { id: string; note: string }
export interface MarkInfo { id: string; note: string; label: string }
export interface GameInfo { id: string; title: string; note: string }

export type Effect =
  | { type: 'clear' }
  | { type: 'theme'; id: string }
  | { type: 'game'; id: string }
  | { type: 'open'; url: string }
  | { type: 'logo'; id: string };

export interface Result {
  html: string;
  effect?: Effect;
  /** Which picture stands beside the output. */
  art?: boolean;
  /** The page that was opened, for the address bar. */
  slug?: string;
}

const run = (cmd: string, label = cmd) => `<button type="button" data-run="${escapeHtml(cmd)}">${escapeHtml(label)}</button>`;
const dir = (cmd: string, label: string) => run(cmd, label).replace('<button', '<button class="dir"');
const p = (html: string) => `<p>${html}</p>`;
const rows = (list: [string, string][]) => `<ul class="rows">${list.map(([a, b]) => `<li>${a}<span>${b}</span></li>`).join('')}</ul>`;

/** Splits a command line into words, keeping quoted parts whole. */
export function words(line: string): string[] {
  return [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

export class Shell {
  cwd: string[] = [];
  history: string[] = [];

  constructor(
    readonly site: Site,
    readonly tree: Entry[],
    readonly themes: ThemeInfo[],
    readonly games: GameInfo[],
    readonly marks: MarkInfo[] = [],
    readonly bestScore: (game: string) => number = () => 0,
  ) {}

  get path() { return ['~', ...this.cwd].join('/'); }

  private readonly builtins: Record<string, (args: string[]) => Result> = {
    help: () => ({
      html:
        rows([
          ...this.tree.map((e): [string, string] => [run(e.slug), escapeHtml(e.summary)]),
          [run('resume'), 'everything at once, no typing'],
          [run('games'), 'five games, ported from sorb'],
          [run('theme'), 'change how this looks'],
        ]) +
        '<p class="dim">ls, cd, cat, tree, grep, open, pwd, whoami, history, neofetch and clear work too. Tab completes, the up arrow recalls, Ctrl+L clears.</p>',
    }),
    neofetch: () => ({
      art: true,
      html:
        `<h2>${escapeHtml(this.site.name)}</h2><p class="dim">${escapeHtml(this.site.role)}</p><ul>` +
        this.site.neofetch.map(([k, v]) => `<li class="kv"><b>${escapeHtml(k)}</b><span>${escapeHtml(v)}</span></li>`).join('') +
        `</ul><p>Start with ${this.site.startWith.map((c) => run(c)).join(' ')}</p>`,
    }),
    logo: (args) => {
      const all = [...this.marks, { id: 'globe', note: 'a turning globe with a satellite per project', label: '' }];
      const m = all.find((x) => x.id === args[0]?.toLowerCase());
      if (m) return { ...this.builtins.neofetch([]), effect: { type: 'logo', id: m.id } };
      return { html: `<ul class="marks">${this.marks.map((x) => `<li>${signHtml(x)}${run(`logo ${x.id}`, x.id)}<span>${escapeHtml(x.note)}</span></li>`).join('')}</ul><p>There is also ${run('logo globe', 'globe')}, with a satellite for each project.</p>` };
    },
    whoami: () => ({ html: p(`A guest, for now. ${run(this.tree[0]?.slug ?? 'help')} says who the owner is.`) }),
    pwd: () => ({ html: p(['/home/arun', ...this.cwd].join('/')) }),
    history: () => ({ html: `<ol>${this.history.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ol>` }),
    echo: (args) => ({ html: p(escapeHtml(args.join(' '))) }),
    date: () => ({ html: p(new Date().toString()) }),
    clear: () => ({ html: '', effect: { type: 'clear' } }),
    ls: (args) => {
      const at = this.resolve(args.find((a) => a[0] !== '-') ?? '.');
      if (!at) return this.fail(`ls: ${args[0]}: no such file or folder`);
      return { html: at.page ? p(this.link(at.path)) : this.listing(at.path) };
    },
    cd: (args) => {
      const at = this.resolve(args[0] ?? '~');
      if (!at) return this.fail(`cd: ${args[0]}: no such folder`);
      if (at.page) return this.fail(`cd: ${args[0]}: that is a file. Try ${run(`cat ${args[0]}`)}`, true);
      this.cwd = at.path;
      return { html: this.listing(at.path) };
    },
    tree: () => ({
      html: `<ul class="tree">${this.tree.map((e) => `<li>${this.link([e.slug])}${e.kind === 'folder' ? `<ul>${e.items.map((i) => `<li>${this.link([e.slug, i.slug])}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>`,
    }),
    cat: (args) => {
      if (!args.length) return { html: p('cat: which file?') + this.listing(this.cwd) };
      const pages = args.map((a) => this.page(a));
      const missing = args.findIndex((_, i) => !pages[i]);
      if (missing >= 0) {
        const at = this.resolve(args[missing]);
        return at ? { html: p(`cat: ${escapeHtml(args[missing])}: that is a folder`) + this.listing(at.path) } : this.fail(`cat: ${args[missing]}: no such file`);
      }
      return { html: pages.map((x) => renderPage(x!)).join(''), slug: pages[0]!.slug };
    },
    grep: (args) => {
      const q = args.filter((a) => a[0] !== '-').join(' ').toLowerCase();
      if (!q) return this.fail('grep: search for what? Try grep rust');
      const mark = (line: string) => {
        let out = '', from = 0;
        for (let i = line.toLowerCase().indexOf(q); i >= 0; i = line.toLowerCase().indexOf(q, from)) {
          out += `${escapeHtml(line.slice(from, i))}<mark>${escapeHtml(line.slice(i, i + q.length))}</mark>`;
          from = i + q.length;
        }
        return out + escapeHtml(line.slice(from));
      };
      const hits = this.pages().flatMap(({ path, page }) => plainText(page).filter((l) => l.toLowerCase().includes(q)).map((l): [string, string] => [this.link(path), mark(l)]));
      return hits.length ? { html: rows(hits) } : this.fail(`Nothing here mentions ${q}.`);
    },
    open: (args) => {
      const page = args[0] ? this.page(args[0]) : null;
      if (!page) return args[0] ? this.fail(`open: ${args[0]}: no such file`) : this.fail('open: which page? Try open voltflow');
      const url = /\]\((https?:[^)]+)\)/.exec(page.body)?.[1];
      return url ? { html: p(`Opening <a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(url)}</a>`), effect: { type: 'open', url } } : { html: renderPage(page), slug: page.slug };
    },
    resume: () => ({ html: this.pages().map(({ page }) => renderPage(page)).join('<hr>') }),
    theme: (args) => {
      const t = this.themes.find((x) => x.id === args[0]?.toLowerCase());
      if (t) return { html: p(`Now wearing ${t.id}.`), effect: { type: 'theme', id: t.id } };
      return { html: (args[0] ? p(`No theme called ${escapeHtml(args[0])}. These exist:`) : '') + rows(this.themes.map((x) => [run(`theme ${x.id}`, x.id), escapeHtml(x.note)])) };
    },
    games: () => ({
      html: rows(this.games.map((g) => [run(`sorb-${g.id}`), escapeHtml(g.note) + (this.bestScore(g.id) ? ` <b>Best ${this.bestScore(g.id)}</b>` : '')])) + '<p class="dim">Same rules as the terminal versions. Your best scores stay in this browser.</p>',
    }),
    sudo: () => ({ html: p('guest is not in the sudoers file. Asking nicely works better:') + (this.page('contact') ? renderPage(this.page('contact')!) : '') }),
    exit: () => ({ html: p('There is no exit, only contact.') + (this.page('contact') ? renderPage(this.page('contact')!) : '') }),
    rm: () => this.fail('rm: nice try. This portfolio is read-only.'),
  };

  private readonly aliases: Record<string, string> = { '?': 'help', man: 'help', dir: 'ls', less: 'cat', more: 'cat', cv: 'resume', themes: 'theme', logout: 'exit', quit: 'exit', find: 'grep' };

  /** Every command that Tab can complete. */
  get commands(): string[] {
    const hidden = new Set(['logo', 'rm', 'sudo', 'exit', 'echo', 'date']);
    return [...new Set([...this.tree.map((e) => e.slug), ...Object.keys(this.builtins).filter((b) => !hidden.has(b)), ...this.games.map((g) => `sorb-${g.id}`)])].sort();
  }

  exec(line: string): Result {
    const [name = '', ...args] = words(line);
    if (!name) return { html: '' };
    this.history.push(line.trim());
    const cmd = name.toLowerCase();
    const own = (o: Record<string, unknown>, k: string) => Object.prototype.hasOwnProperty.call(o, k);
    // A section of your own comes before a built-in, so content/history.md would win over `history`.
    const section = this.tree.find((e) => e.slug === cmd);
    if (section && !args.length) return this.show(section);
    const builtin = own(this.aliases, cmd) ? this.aliases[cmd] : cmd;
    if (own(this.builtins, builtin)) return this.builtins[builtin](args);
    const game = this.games.find((g) => cmd === g.id || cmd === `sorb-${g.id}`);
    if (game) return { html: '', effect: { type: 'game', id: game.id } };
    const page = this.page(cmd);
    if (page) return { html: renderPage(page), slug: page.slug };
    const near = this.commands.map((c) => [distance(cmd, c), c] as const).sort((a, b) => a[0] - b[0])[0];
    return this.fail(`sorb: ${escapeHtml(name)}: command not found. ${near && near[0] <= 2 ? `Did you mean ${run(near[1])}?` : `The full list is in ${run('help')}`}`, true);
  }

  /** Completes the last word. Returns the new line, and the choices when there is more than one. */
  complete(line: string): { line: string; options: string[] } {
    const at = line.lastIndexOf(' ') + 1;
    const last = line.slice(at);
    let stem = '', pool: string[];
    if (!at) pool = this.commands;
    else if (/^\s*themes?\s/.test(line)) pool = this.themes.map((t) => t.id);
    else {
      stem = last.slice(0, last.lastIndexOf('/') + 1);
      const here = this.resolve(stem || '.');
      pool = !here || here.page ? [] : here.path.length ? this.folder(here.path[0])!.items.map((i) => `${i.slug}.md`) : this.tree.map((e) => (e.kind === 'folder' ? `${e.slug}/` : `${e.slug}.md`));
    }
    const word = last.slice(stem.length).toLowerCase();
    const options = pool.filter((o) => o.startsWith(word));
    if (!options.length) return { line, options: [] };
    let common = options[0];
    for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
    const done = options.length === 1 && !common.endsWith('/') ? ' ' : '';
    return { line: line.slice(0, at) + stem + common + done, options: options.length > 1 ? options : [] };
  }

  private fail(text: string, html = false): Result { return { html: p(html ? text : escapeHtml(text)) }; }

  private show(e: Entry): Result {
    if (e.kind === 'page') return { html: renderPage(e), slug: e.slug };
    if (e.items.length === 1) return { html: renderPage(e.items[0]), slug: e.slug };
    return { html: `<h2>${escapeHtml(e.title)}</h2>` + rows(e.items.map((i) => [run(`cat ~/${e.slug}/${i.slug}.md`, i.title), escapeHtml(i.summary)])), slug: e.slug };
  }

  private folder(slug: string): Folder | undefined { return this.tree.find((e): e is Folder => e.kind === 'folder' && e.slug === slug); }

  private pages(): { path: string[]; page: Page }[] {
    return this.tree.flatMap((e) => (e.kind === 'page' ? [{ path: [e.slug], page: e }] : e.items.map((page) => ({ path: [e.slug, page.slug], page }))));
  }

  private resolve(arg: string): { path: string[]; page?: Page } | null {
    const out = /^[~/]/.test(arg) ? [] : [...this.cwd];
    for (const s of arg.replace(/^~/, '').replace(/^\/home\/arun/, '').toLowerCase().split('/')) {
      if (s === '..') out.pop();
      else if (s && s !== '.') out.push(s.replace(/\.md$/, ''));
    }
    if (!out.length) return { path: out };
    const top = this.tree.find((e) => e.slug === out[0]);
    if (!top || out.length > 2) return null;
    if (out.length === 1) return top.kind === 'page' ? { path: out, page: top } : { path: out };
    const page = top.kind === 'folder' ? top.items.find((i) => i.slug === out[1]) : undefined;
    return page ? { path: out, page } : null;
  }

  /** Finds a page by path, or by its name alone from anywhere. */
  private page(arg: string): Page | null {
    const at = this.resolve(arg);
    if (at) return at.page ?? null;
    const name = arg.toLowerCase().replace(/\.md$/, '');
    return this.pages().find((x) => x.page.slug === name)?.page ?? null;
  }

  private link(path: string[]): string {
    const full = `~/${path.join('/')}`;
    return path.length === 1 && this.folder(path[0]) ? dir(`cd ${full}`, `${path[0]}/`) : run(`cat ${full}.md`, `${path[path.length - 1]}.md`);
  }

  private listing(path: string[]): string {
    const items = path.length ? this.folder(path[0])!.items.map((i) => [...path, i.slug]) : this.tree.map((e) => [e.slug]);
    return `<p class="ls">${path.length ? dir('cd ..', '../') : ''}${items.map((x) => this.link(x)).join('')}</p>`;
  }
}
