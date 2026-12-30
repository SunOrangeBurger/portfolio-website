import art from './ascii.json';
import { escapeHtml } from './content';

/** The signs that can stand beside your name, set in characters. site.json's "logo" picks the one visitors see. */
export interface Mark { id: string; note: string; label: string }

/** `frames` holds [characters, colours] pairs. Colours are the .sign classes in style.css, and capitals are the dim ones. */
interface Art { cols: number; rows: number; frames: string[][] }
const ART = art as Record<string, Art>;

export const MARKS: Mark[] = [
  { id: 'helmet', note: 'my own helmet, visor up', label: 'A red, black and silver motorcycle helmet with its visor up, set in terminal characters' },
  { id: 'visor-down', note: 'the same helmet, visor down', label: 'A red, black and silver motorcycle helmet with its visor down, set in terminal characters' },
  { id: 'wheel', note: 'a slick on its rim, always turning', label: 'A racing wheel set in terminal characters, turning' },
  { id: 'engine', note: 'one cylinder, cut open and running', label: 'A piston engine set in terminal characters, running' },
  { id: 'car', note: 'an F1 car at speed', label: 'An F1 car set in terminal characters, driving' },
];

export function frameHtml([text, tint]: string[]): string {
  let out = '';
  for (let i = 0, j = 0; i < text.length; i = j) {
    while (j < text.length && tint[j] === tint[i]) j++;
    const part = escapeHtml(text.slice(i, j)), c = tint[i];
    out += /[a-z]/i.test(c) ? `<i class="${c.toLowerCase()}${c < 'a' ? ' far' : ''}">${part}</i>` : part;
  }
  return out;
}

export const signHtml = (m: Mark) => `<div class="sign" data-sign="${m.id}" role="img" aria-label="${escapeHtml(m.label)}"><pre aria-hidden="true">${frameHtml(ART[m.id].frames[0])}</pre></div>`;

/** Fits every sign inside `root` to its box and sets the moving ones going. They stop when they leave the page. */
export function mountSigns(root: HTMLElement): void {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  for (const box of root.querySelectorAll<HTMLElement>('.sign')) {
    const { cols, frames } = ART[box.dataset.sign!], pre = box.firstElementChild as HTMLElement;
    const fit = () => {
      if (!box.clientWidth) return;
      const ctx = document.createElement('canvas').getContext('2d')!;
      ctx.font = `700 100px ${getComputedStyle(pre).fontFamily}`;
      // Characters are half as wide as the lines are tall, whatever font turned up.
      const wide = ctx.measureText('@').width / 100;
      pre.style.fontSize = `${box.clientWidth / cols / wide}px`;
      pre.style.lineHeight = String(wide * 2);
    };
    const resize = new ResizeObserver(fit);
    resize.observe(box);
    document.fonts?.ready.then(fit);
    if (frames.length < 2) continue;
    const html = frames.map(frameHtml);
    let n = 0, shown = true;
    const seen = new IntersectionObserver((es) => { shown = es[es.length - 1].isIntersecting; });
    seen.observe(box);
    const timer = setInterval(() => {
      if (!box.isConnected) { clearInterval(timer); resize.disconnect(); seen.disconnect(); return; }
      if (shown && !still.matches && !document.hidden) pre.innerHTML = html[n = (n + 1) % html.length];
    }, 80);
  }
}
