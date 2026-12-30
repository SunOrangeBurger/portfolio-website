import { TICK, type GameDef, type Ink, type Input, type Pen } from './engine';

const KEYS: Record<string, Input> = {
  arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right',
  w: 'up', a: 'left', s: 'down', d: 'right', ' ': 'action', enter: 'action',
};
const INKS: Ink[] = ['fg', 'dim', 'red', 'green', 'lime', 'yellow', 'cyan', 'blue', 'magenta', 'orange'];

export interface Scores { best(id: string): number; save(id: string, score: number): boolean }

/** Runs a game over the terminal, the way sorb switches to the alternate screen. Resolves when the player quits. */
export function play(def: GameDef, scores: Scores): Promise<{ score: number; best: boolean }> {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'game';
    root.tabIndex = -1;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', `${def.title}. ${def.keys}. Q quits.`);
    root.innerHTML = `<div class="bar"><b>${def.title}</b><span class="score"></span><span class="status"></span><button type="button" class="quit">Quit</button></div>
<div class="stage"><canvas></canvas><div class="over" hidden><h2></h2><p></p><div><button type="button" class="again">Play again</button><button type="button" class="quit">Back to the shell</button></div></div></div>
<div class="pad">${def.pad.map(([i, l]) => `<button type="button" data-input="${i}">${l}</button>`).join('')}</div>
<p class="keys">${def.keys}. P pauses, Q quits.</p>`;
    document.body.append(root);
    const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
    const canvas = $<HTMLCanvasElement>('canvas'), ctx = canvas.getContext('2d')!, stage = $('.stage'), over = $('.over');
    const css = getComputedStyle(root);
    const ink = Object.fromEntries(INKS.map((i) => [i, css.getPropertyValue(`--g-${i}`).trim() || css.color])) as Record<Ink, string>;

    const size = () => {
      const { width, height } = stage.getBoundingClientRect();
      const cols = Math.max(18, Math.min(40, Math.floor(width / 17)));
      return { cols, rows: Math.max(14, Math.min(22, Math.floor((height * cols) / width))) };
    };
    let game = def.create(size());
    let unit = 1, paused = false, ended = false, lastScore = 0, record = false, timer = 0;
    const held = new Set<Input>(), pressed: Input[] = [], since = new Map<Input, number>();

    const fit = () => {
      const { width, height } = stage.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
      unit = Math.max(4, Math.min(width / game.width, height / game.height));
      canvas.style.width = `${unit * game.width}px`;
      canvas.style.height = `${unit * game.height}px`;
      canvas.width = Math.round(unit * game.width * dpr);
      canvas.height = Math.round(unit * game.height * dpr);
      ctx.setTransform(canvas.width / game.width, 0, 0, canvas.height / game.height, 0, 0);
      ctx.font = '700 1px "Ubuntu Mono", Menlo, Consolas, monospace';
      ctx.textBaseline = 'middle';
      draw();
    };
    const pen: Pen = {
      rect(x, y, w, h, i) { ctx.fillStyle = ink[i]; ctx.fillRect(x, y, w, h); },
      dot(x, y, i) { ctx.fillStyle = ink[i]; ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, 0.42, 0, 7); ctx.fill(); },
      text(x, y, s, i) { ctx.fillStyle = ink[i]; ctx.fillText(s, x, y + 0.5); },
    };
    const draw = () => {
      ctx.clearRect(0, 0, game.width, game.height);
      game.draw(pen);
      $('.score').textContent = `Score ${game.score}`;
      $('.status').textContent = paused ? 'Paused' : game.status();
    };
    const step = () => {
      if (paused || game.over) return;
      const inputs = pressed.splice(0), now = performance.now();
      for (const i of held) if (def.repeat.includes(i) && !inputs.includes(i) && now - since.get(i)! > (def.id === 'tetris' ? 170 : 40)) inputs.push(i);
      game.tick(inputs);
      draw();
      if (game.over) {
        lastScore = game.score;
        const best = scores.save(def.id, game.score);
        record ||= best;
        over.querySelector('h2')!.textContent = def.lost;
        over.querySelector('p')!.textContent = `Score ${game.score}. ${best ? 'A new best!' : `Your best is ${scores.best(def.id)}.`}`;
        over.hidden = false;
      }
    };
    const restart = () => {
      game = def.create(size());
      over.hidden = true;
      paused = false;
      pressed.length = 0;
      fit();
      root.focus({ preventScroll: true });
    };
    const quit = () => {
      if (ended) return;
      ended = true;
      if (!game.over) { lastScore = game.score; record ||= scores.save(def.id, game.score); }
      clearInterval(timer);
      watch.disconnect();
      removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', blur);
      root.remove();
      resolve({ score: lastScore, best: record });
    };
    const down = (i: Input) => {
      if (held.has(i)) return;
      held.add(i);
      since.set(i, performance.now());
      if (!game.over) { paused = false; pressed.push(i); }
    };
    const blur = () => { held.clear(); if (!game.over) { paused = true; draw(); } };

    let overSince = 0;
    root.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (e.key === 'Tab') {
        const all = [...root.querySelectorAll<HTMLElement>('button')].filter((b) => b.offsetParent);
        const at = all.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
        return;
      }
      if (k === 'q' || k === 'escape' || (e.ctrlKey && k === 'c')) { e.preventDefault(); quit(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (k === 'p' && !game.over) { paused = !paused; draw(); return; }
      const i = KEYS[k];
      if (!i || (i === 'action' && e.target instanceof HTMLButtonElement)) return;
      e.preventDefault();
      if (game.over) { if (i === 'action' && !e.repeat && performance.now() - overSince > 350) restart(); } else if (!e.repeat) down(i);
    });
    root.addEventListener('keyup', (e) => { const i = KEYS[e.key.toLowerCase()]; if (i) held.delete(i); });
    root.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (b?.classList.contains('quit')) quit();
      else if (b?.classList.contains('again')) restart();
      else if (b?.dataset.input && !e.detail) { pressed.push(b.dataset.input as Input); }
    });
    for (const b of root.querySelectorAll<HTMLElement>('[data-input]')) {
      const i = b.dataset.input as Input;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); down(i); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => held.delete(i));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    // A tap on the board flaps, jumps or shoots. A swipe steers.
    let from: [number, number] | null = null;
    canvas.addEventListener('pointerdown', (e) => {
      from = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
      if (def.id === 'flappy' && !game.over) { paused = false; pressed.push('action'); }
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!from || game.over || def.id === 'flappy') return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1];
      from = null;
      paused = false;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) pressed.push(def.id === 'tetris' ? 'up' : 'action');
      else pressed.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    });
    const watch = new ResizeObserver(fit);
    watch.observe(stage);
    addEventListener('blur', blur);
    document.addEventListener('visibilitychange', blur);
    timer = window.setInterval(() => { const was = game.over; step(); if (!was && game.over) overSince = performance.now(); }, TICK);
    fit();
    root.focus({ preventScroll: true });
  });
}
