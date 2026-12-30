import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import site from '../content/site.json';
import { buildTree, frontmatter, plainText, renderMarkdown } from '../src/content';
import { GAMES } from '../src/games';
import { MARKS } from '../src/marks';
import { Shell } from '../src/shell';
import { THEMES } from '../src/themes';

const files = {
  'content/about.md': '---\ntitle: About\nsummary: who\norder: 1\n---\nHello <there>. [Go](run:projects)',
  'content/projects/_index.md': '---\ntitle: Projects\norder: 2\n---\n',
  'content/projects/two.md': '---\ntitle: Two\norder: 2\n---\n- **speed:** fast',
  'content/projects/one.md': '---\ntitle: One\norder: 1\n---\nRust here. [code](https://example.com/one)',
  'content/contact.md': '---\ntitle: Contact\norder: 3\n---\nmail me',
};
const make = () => new Shell(site, buildTree(files), THEMES, GAMES, MARKS);
const text = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

describe('content', () => {
  it('reads frontmatter, values with colons included', () => {
    expect(frontmatter('---\ntitle: A: B\n---\nbody')).toEqual({ data: { title: 'A: B' }, body: 'body' });
    expect(frontmatter('just text').body).toBe('just text');
  });
  it('orders sections and the pages in them', () => {
    expect(buildTree(files).map((e) => e.slug)).toEqual(['about', 'projects', 'contact']);
    const p = buildTree(files)[1];
    expect(p.kind === 'folder' && p.items.map((i) => i.slug)).toEqual(['one', 'two']);
  });
  it('refuses folders inside folders', () => expect(() => buildTree({ 'content/a/b/c.md': '' })).toThrow(/one level/));
  it('turns labelled list lines into rows and run: links into buttons', () => {
    expect(renderMarkdown('- **speed:** fast')).toContain('<li class="kv"><b>speed</b><span>fast</span></li>');
    expect(renderMarkdown('[Go](run:projects)')).toContain('<button type="button" data-run="projects">Go</button>');
  });
  it('strips markup for searching', () => expect(plainText({ kind: 'page', slug: 'x', title: 'X', summary: '', order: 1, body: '- **a:** [b](c)' })).toEqual(['X', 'a: b']));
  it('every real page has a title and a summary', () => {
    const real = Object.fromEntries(readdirSync('content', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')).map((f) => [`content/${f.replaceAll('\\', '/')}`, readFileSync(`content/${f}`, 'utf8')]));
    for (const e of buildTree(real)) for (const p of [e, ...(e.kind === 'folder' ? e.items : [])]) expect(p.summary, p.slug).not.toBe('');
  });
});

describe('shell', () => {
  it('walks folders', () => {
    const s = make();
    s.exec('cd projects');
    expect(s.path).toBe('~/projects');
    expect(text(s.exec('ls').html)).toBe('../ one.md two.md');
    expect(text(s.exec('cat two.md').html)).toBe('Two speed fast');
    expect(s.exec('cat ../contact.md').slug).toBe('contact');
    s.exec('cd ..');
    expect(s.path).toBe('~');
    s.exec('cd /home/arun/projects');
    expect(s.path).toBe('~/projects');
  });
  it('finds pages by bare name from anywhere', () => {
    expect(make().exec('cat one').slug).toBe('one');
    expect(make().exec('one').slug).toBe('one');
  });
  it('makes a command of every section', () => expect(text(make().exec('projects').html)).toContain('One'));
  it('says so when things are missing', () => {
    const s = make();
    expect(text(s.exec('cat nope').html)).toBe('cat: nope: no such file');
    expect(text(s.exec('cd about.md').html)).toContain('that is a file');
    expect(text(s.exec('cat projects').html)).toContain('that is a folder');
    expect(text(s.exec('projcts').html)).toContain('Did you mean projects');
  });
  it('never lets typed text become markup', () => {
    const s = make(), evil = '<img src=x onerror=alert(1)>';
    for (const c of ['', 'echo ', 'cat ', 'cd ', 'ls ', 'grep ', 'open ', 'theme ']) expect(s.exec(c + evil).html).not.toContain('<img');
    expect(s.exec('history').html).not.toContain('<img');
  });
  it('is not fooled by names every object has', () => {
    for (const c of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) expect(text(make().exec(c).html)).toContain('command not found');
  });
  it('greps with the match marked', () => {
    expect(make().exec('grep RUST').html).toContain('<mark>Rust</mark>');
    expect(text(make().exec('grep zebra').html)).toBe('Nothing here mentions zebra.');
  });
  it('completes commands, paths and themes', () => {
    const s = make();
    expect(s.complete('proj').line).toBe('projects ');
    expect(s.complete('cat projects/o').line).toBe('cat projects/one.md ');
    expect(s.complete('cd pro').line).toBe('cd projects/');
    expect(s.complete('theme cy').line).toBe('theme cyberpunk ');
    expect(s.complete('sorb-')).toMatchObject({ line: 'sorb-', options: GAMES.map((g) => `sorb-${g.id}`).sort() });
    expect(s.complete('cat zzz')).toEqual({ line: 'cat zzz', options: [] });
  });
  it('asks the page to do what only the page can', () => {
    const s = make();
    expect(s.exec('theme pastel').effect).toEqual({ type: 'theme', id: 'pastel' });
    expect(s.exec('sorb-tetris').effect).toEqual({ type: 'game', id: 'tetris' });
    expect(s.exec('snake').effect).toEqual({ type: 'game', id: 'snake' });
    expect(s.exec('open one').effect).toEqual({ type: 'open', url: 'https://example.com/one' });
    expect(s.exec('logo helmet').effect).toEqual({ type: 'logo', id: 'helmet' });
    expect(text(s.exec('logo').html)).toContain('helmet');
    expect(s.exec('clear').effect).toEqual({ type: 'clear' });
  });
});
