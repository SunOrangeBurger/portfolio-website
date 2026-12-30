import { LAND } from './land';

const W = 120, H = 60, RAD = Math.PI / 180;

/** Is there land at this longitude and latitude, in degrees? */
export function isLand(lon: number, lat: number): boolean {
  const x = Math.floor((((lon + 180) % 360) + 360) % 360 / 3), y = Math.max(0, Math.min(H - 1, Math.floor((90 - lat) / 3)));
  return ((parseInt(LAND[(y * W) / 4 + (x >> 2)], 16) >> (3 - (x & 3))) & 1) === 1;
}

export interface Satellite { label: string; run: string }

/** A globe set in terminal characters, with one satellite in orbit per project. */
export function mountGlobe(canvas: HTMLCanvasElement, sats: Satellite[], home: { label: string; lat: number; lon: number }, onPick: (run: string) => void): () => void {
  const ctx = canvas.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const TILT = 20 * RAD;
  let size = 0, raf = 0, last = 0, t = 0, shown = true, over = -1;
  let spots: { x: number; y: number; w: number; i: number }[] = [];
  const orbits = sats.map((_, i) => ({ r: 1.2 + (i % 3) * 0.13, tilt: (-62 + i * 47) * RAD, turn: i * 1.9, speed: 0.34 - (i % 3) * 0.06 }));

  const draw = () => {
    const css = getComputedStyle(canvas), v = (n: string) => css.getPropertyValue(n).trim();
    const land = v('--dir'), sea = v('--sea'), hot = v('--hot'), fg = v('--fg'), bg = v('--bg');
    const dpr = Math.min(3, devicePixelRatio || 1);
    const px = Math.round(size * dpr);
    if (canvas.width !== px) canvas.width = canvas.height = px;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const c = size / 2, R = size * 0.335, rows = size < 330 ? 25 : 31, ch = (2 * R) / rows, cw = ch * 0.54;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const place = orbits.map((o, i) => {
      const at = (a: number) => {
        const x = Math.cos(a) * o.r, z0 = Math.sin(a) * o.r;
        const y = z0 * Math.sin(o.tilt), z = z0 * Math.cos(o.tilt);
        return { x: c + (x * Math.cos(o.turn) - y * Math.sin(o.turn)) * R, y: c + (x * Math.sin(o.turn) + y * Math.cos(o.turn)) * R, z };
      };
      return { i, at, a: o.turn * 2 + t * o.speed };
    });
    const visible = (p: { x: number; y: number; z: number }) => p.z > 0 || Math.hypot(p.x - c, p.y - c) > R * 1.02;
    const trails = (front: boolean) => {
      for (const { at, a, i } of place) for (let k = 1; k < 26; k++) {
        const p = at(a - k * 0.055);
        if (!visible(p) || p.z > 0 !== front) continue;
        ctx.globalAlpha = (1 - k / 26) * (i === over ? 1 : 0.65);
        ctx.fillStyle = hot;
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
      ctx.globalAlpha = 1;
    };
    trails(false);

    ctx.font = `700 ${ch * 1.08}px "Ubuntu Mono", Menlo, monospace`;
    // Starts over the Indian Ocean, so home is in view.
    const spin = home.lon - 12 + t * 5;
    for (let j = 0; j < rows; j++) for (let i = -Math.ceil(R / cw); i <= R / cw; i++) {
      const x = (i * cw) / R, y = ((j + 0.5) * ch) / R - 1, d = x * x + y * y;
      if (d >= 1) continue;
      const z = Math.sqrt(1 - d);
      const yy = -y * Math.cos(TILT) + z * Math.sin(TILT), zz = y * Math.sin(TILT) + z * Math.cos(TILT);
      const lat = Math.asin(Math.max(-1, Math.min(1, yy))) / RAD, lon = Math.atan2(x, zz) / RAD + spin;
      const light = Math.max(0, x * -0.45 - y * 0.5 + z * 0.75);
      if (isLand(lon, lat)) {
        ctx.fillStyle = land;
        ctx.globalAlpha = 0.45 + light * 0.55;
        ctx.fillText('.:+*#%@'[Math.min(6, Math.floor(1.5 + light * 5.2))], c + i * cw, c + y * R);
      } else {
        ctx.fillStyle = sea;
        ctx.globalAlpha = 0.5 + light * 0.5;
        ctx.fillText(light > 0.55 ? '·' : '.', c + i * cw, c + y * R);
      }
    }
    ctx.globalAlpha = 1;

    const la = home.lat * RAD, lo = (home.lon - spin) * RAD;
    const hx = Math.cos(la) * Math.sin(lo), hy0 = Math.sin(la), hz0 = Math.cos(la) * Math.cos(lo);
    const hy = hy0 * Math.cos(TILT) - hz0 * Math.sin(TILT), hz = hy0 * Math.sin(TILT) + hz0 * Math.cos(TILT);
    const label = Math.max(13, Math.min(16, size / 26));
    const tag = (text: string, x: number, y: number, paper: string, inkc: string) => {
      ctx.font = `700 ${label}px "Ubuntu Mono", Menlo, monospace`;
      const w = ctx.measureText(text).width + 10, h = label + 6;
      const left = Math.max(1, Math.min(size - w - 1, x + 9 + w > size ? x - 9 - w : x + 9));
      ctx.fillStyle = paper;
      ctx.fillRect(left, y - h / 2, w, h);
      ctx.fillStyle = inkc;
      ctx.textAlign = 'left';
      ctx.fillText(text, left + 5, y + 1);
      return { left, w };
    };
    if (hz > 0.15) {
      const x = c + hx * R, y = c - hy * R;
      ctx.fillStyle = hot;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 7);
      ctx.fill();
      tag(home.label, x, y, bg, hot);
    }
    trails(true);
    spots = [];
    for (const { at, a, i } of place) {
      const p = at(a);
      if (!visible(p)) continue;
      ctx.fillStyle = i === over ? fg : hot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(orbits[i].turn);
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.fillRect(-11, -2, 6, 4);
      ctx.fillRect(5, -2, 6, 4);
      ctx.restore();
      if (i === over) tag(sats[i].label, p.x + 4, p.y, fg, bg);
      spots.push({ x: p.x, y: p.y, w: 24, i });
    }
  };

  const frame = (now: number) => {
    raf = 0;
    if (!canvas.isConnected) { stop(); return; }
    // 24 frames a second is plenty for characters. A pointed-at satellite holds still so it can be clicked.
    if (now - last > 41) {
      if (over < 0) t += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw();
    }
    next();
  };
  const next = () => { if (!raf && shown && !still.matches && !document.hidden) raf = requestAnimationFrame(frame); };
  const near = (e: PointerEvent | MouseEvent) => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = -1, d = 26;
    for (const s of spots) { const k = Math.hypot(s.x - x, s.y - y); if (k < d) { d = k; best = s.i; } }
    return best;
  };
  const point = (i: number) => { if (i !== over) { over = i; canvas.style.cursor = i < 0 ? '' : 'pointer'; draw(); } };
  canvas.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && point(near(e)));
  canvas.addEventListener('pointerleave', () => point(-1));
  canvas.addEventListener('click', (e) => { const i = near(e); if (i >= 0) onPick(sats[i].run); });
  const resize = new ResizeObserver(() => { size = canvas.clientWidth; if (size) draw(); });
  resize.observe(canvas);
  const seen = new IntersectionObserver((es) => { shown = es[es.length - 1].isIntersecting; next(); });
  seen.observe(canvas);
  const wake = () => { draw(); next(); };
  document.addEventListener('visibilitychange', wake);
  still.addEventListener('change', wake);
  document.fonts?.ready.then(() => size && draw());
  const stop = () => {
    cancelAnimationFrame(raf);
    resize.disconnect();
    seen.disconnect();
    document.removeEventListener('visibilitychange', wake);
    still.removeEventListener('change', wake);
  };
  return stop;
}
