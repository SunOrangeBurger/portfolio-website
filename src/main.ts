import './style.css';
import siteJson from '../content/site.json';
import { buildTree, escapeHtml, type Site } from './content';
import { GAMES } from './games';
import { play, type Scores } from './games/runner';
import { mountGlobe } from './globe';
import { MARKS, mountSigns, signHtml } from './marks';
import { Shell } from './shell';
import { THEMES } from './themes';

const site = siteJson as Site;
const tree = buildTree(import.meta.glob('../content/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>);

/** localStorage can be missing or refuse, in private windows and embeds. The site works without it. */
const store = {
  get<T>(key: string, fallback: T): T { try { return JSON.parse(localStorage.getItem(`sorb.${key}`) ?? '') as T; } catch { return fallback; } },
  set(key: string, value: unknown) { try { localStorage.setItem(`sorb.${key}`, JSON.stringify(value)); } catch { /* nothing to keep it in */ } },
};
const kept = store.get<Record<string, number>>('scores', {});
const scores: Scores = {
  best: (id) => Number(kept[id]) || 0,
  save(id, score) {
    if (score <= scores.best(id)) return false;
    kept[id] = score;
    store.set('scores', kept);
    return true;
  },
};

const shell = new Shell(site, tree, THEMES, GAMES, MARKS, scores.best);
let logo = store.get<string>('logo', site.logo);
const old = store.get<unknown>('history', []);
if (Array.isArray(old)) shell.history.push(...old.filter((h): h is string => typeof h === 'string').slice(-50));

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const screen = $('screen'), log = $('log'), form = $<HTMLFormElement>('prompt'), input = $<HTMLInputElement>('cmd'), hint = $('hint'), bar = $('bar');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)');
let recall = shell.history.length, typing = 0, playing = false;

const promptHtml = (path: string) => `<span class="who">sorb:</span><span class="where">${escapeHtml(path)}</span> $`;
const showPrompt = () => { $('ps1').innerHTML = promptHtml(shell.path); };

function setTheme(id: string) {
  document.documentElement.dataset.look = id;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg);
}

function setHash(slug: string) {
  try { history.replaceState(null, '', slug ? `#${slug}` : location.pathname + location.search); } catch { /* not allowed in some embeds */ }
}

async function exec(line: string) {
  window.clearInterval(typing);
  hint.textContent = '';
  const path = shell.path;
  const result = shell.exec(line);
  recall = shell.history.length;
  store.set('history', shell.history.slice(-50));
  input.value = '';
  showPrompt();
  const { effect } = result;
  if (effect?.type === 'clear') { log.replaceChildren(); setHash(''); screen.scrollTop = 0; return; }

  if (effect?.type === 'logo') { logo = effect.id; store.set('logo', logo); }
  const entry = document.createElement('section');
  entry.className = 'entry';
  entry.innerHTML = `<div class="line">${promptHtml(path)} ${escapeHtml(line)}</div>`;
  const out = document.createElement('div');
  out.className = 'out';
  if (result.art) {
    entry.classList.add('hero');
    const art = document.createElement('div');
    art.className = 'art';
    if (logo !== 'globe') art.innerHTML = signHtml(MARKS.find((m) => m.id === logo) ?? MARKS.find((m) => m.id === site.logo) ?? MARKS[0]);
    else {
      const projects = tree.find((e) => e.slug === 'projects');
      const canvas = document.createElement('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `A turning globe set in terminal characters. ${site.home.label} is marked, and a satellite orbits for each project.`);
      art.append(canvas);
      mountGlobe(canvas, projects?.kind === 'folder' ? projects.items.map((i) => ({ label: i.title, run: `cat ~/projects/${i.slug}.md` })) : [], site.home, auto);
    }
    entry.append(art);
  }
  out.innerHTML = result.html;
  entry.append(out);
  log.append(entry);
  mountSigns(entry);
  while (log.children.length > 60) log.firstElementChild!.remove();
  if (effect?.type === 'theme') { setTheme(effect.id); store.set('theme', effect.id); }
  if (effect?.type === 'open') window.open(effect.url, '_blank', 'noopener');
  if (result.slug) setHash(result.slug);
  // The command that was just run goes to the top, so long output starts at its beginning.
  screen.scrollTop = entry.offsetTop - 16;

  if (effect?.type === 'game') {
    playing = true;
    const { score, best } = await play(GAMES.find((g) => g.id === effect.id)!, scores);
    playing = false;
    out.innerHTML = `<p>${score ? `You scored ${score}.${best ? ' <b>That is a new best.</b>' : ` Your best is ${scores.best(effect.id)}.`}` : 'Back so soon?'} <button type="button" data-run="sorb-${effect.id}">Play again</button> <button type="button" data-run="games">games</button></p>`;
    screen.scrollTop = screen.scrollHeight;
    focus();
  }
}

/** Types a command out before it runs, so that a click teaches the command. */
function auto(cmd: string) {
  if (playing) return;
  window.clearInterval(typing);
  if (calm.matches) { void exec(cmd); return; }
  let n = 0;
  typing = window.setInterval(() => {
    if (n < cmd.length) input.value = cmd.slice(0, ++n);
    else void exec(cmd);
  }, Math.min(26, 360 / cmd.length));
}

/** Puts the caret in the prompt, except on touch screens, where that would raise the keyboard. */
function focus() { if (!touch.matches) input.focus({ preventScroll: true }); }

form.addEventListener('submit', (e) => { e.preventDefault(); void exec(input.value); });
input.addEventListener('input', () => { window.clearInterval(typing); hint.textContent = ''; });
input.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !e.shiftKey && input.value.trim()) {
    e.preventDefault();
    window.clearInterval(typing);
    const { line, options } = shell.complete(input.value);
    input.value = line;
    hint.textContent = options.join('  ');
    if (options.length) screen.scrollTop = screen.scrollHeight;
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    recall = Math.max(0, Math.min(shell.history.length, recall + (e.key === 'ArrowUp' ? -1 : 1)));
    input.value = shell.history[recall] ?? '';
  } else if (e.ctrlKey && e.key === 'l') {
    e.preventDefault();
    void exec('clear');
  } else if (e.ctrlKey && e.key === 'c' && input.selectionStart === input.selectionEnd) {
    input.value = '';
    hint.textContent = '';
  }
});
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-run]');
  if (b && !playing) { auto(b.dataset.run!); focus(); }
});
// A click on empty terminal goes to the prompt, but selecting text to copy does not.
screen.addEventListener('click', (e) => { if (!(e.target as Element).closest('a,button,canvas') && !getSelection()?.toString()) input.focus({ preventScroll: true }); });
addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (h && !playing) void exec(h); });

bar.innerHTML = ['help', ...tree.map((e) => e.slug), 'games', 'theme', 'resume', 'clear'].map((c) => `<button type="button" data-run="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('');
const saved = store.get<unknown>('theme', site.defaultTheme);
setTheme(THEMES.some((t) => t.id === saved) ? (saved as string) : site.defaultTheme);
showPrompt();
const start = decodeURIComponent(location.hash.slice(1));
void exec('neofetch');
shell.history.pop();
if (/^[\w-]+$/.test(start)) void exec(start);
recall = shell.history.length;
focus();
