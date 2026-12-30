import type { Game, GameDef, Input, Pen, Random } from './engine';

const SHIP_Y = 18;
interface Alien { x: number; y: number; boom: number }
interface Shot { x: number; y: number; vx: number }

export class Invaders implements Game {
  readonly height = 20;
  score = 0;
  over = false;
  lives = 3;
  wave = 1;
  aliens: Alien[] = [];
  shots: Shot[] = [];
  bombs: { x: number; y: number }[] = [];
  private sparks: { x: number; y: number; t: number }[] = [];
  private ship: number;
  private cool = 0;
  private dir = 1;
  private beat = 0;
  private combo = 0;
  /** Ticks left of the beam that ten hits in a row earn. */
  private beam = 0;

  constructor(readonly width: number, private random: Random) {
    this.ship = Math.floor(width / 2);
    this.muster();
  }

  private muster() {
    this.shots = [];
    this.bombs = [];
    this.dir = 1;
    this.aliens = Array.from({ length: 32 }, (_, i) => ({ x: (this.width > 32 ? 5 : 1) + (i % 8) * 3, y: 2 + Math.floor(i / 8) * 2, boom: 0 }));
  }

  private hit(a: Alien) { a.boom = 1; this.score += 10 * this.wave; }

  tick(inputs: Input[]) {
    if (this.over) return;
    const was = this.ship;
    if (inputs.includes('left')) this.ship = Math.max(0, this.ship - 1);
    if (inputs.includes('right')) this.ship = Math.min(this.width - 2, this.ship + 1);
    if (this.cool) this.cool--;
    if ((inputs.includes('action') || inputs.includes('up')) && !this.cool && !this.beam) {
      this.shots.push({ x: this.ship + 0.5, y: SHIP_Y - 1, vx: this.ship - was });
      this.cool = 5;
    }
    const alive = () => this.aliens.filter((a) => !a.boom);

    if (this.beam) {
      this.beam--;
      for (const a of alive()) if (this.ship + 0.5 >= a.x && this.ship + 0.5 <= a.x + 2) this.hit(a);
    }
    for (const s of this.shots) { s.y -= 1; s.x += s.vx * 0.5; }
    this.shots = this.shots.filter((s) => {
      const gone = s.y < 0 || s.x < 0 || s.x >= this.width;
      if (gone) this.combo = 0;
      return !gone;
    });
    for (const b of this.bombs) b.y += 0.5;

    this.shots = this.shots.filter((s) => {
      const b = this.bombs.findIndex((o) => Math.abs(o.x - s.x) < 1 && Math.abs(o.y - s.y) < 1);
      if (b >= 0) { this.sparks.push({ x: s.x, y: s.y, t: 0 }); this.bombs.splice(b, 1); return false; }
      const a = alive().find((o) => s.x >= o.x && s.x <= o.x + 2 && s.y >= o.y && s.y <= o.y + 1);
      if (!a) return true;
      this.hit(a);
      if (++this.combo >= 10 && !this.beam) { this.beam = 60; this.combo = 0; }
      return false;
    });
    this.bombs = this.bombs.filter((b) => {
      if (b.y >= SHIP_Y && b.y <= SHIP_Y + 1 && b.x >= this.ship && b.x <= this.ship + 2) { this.lives--; this.sparks.push({ x: b.x, y: b.y, t: 0 }); return false; }
      return b.y <= this.height;
    });
    if (this.lives <= 0) { this.over = true; return; }

    this.sparks = this.sparks.filter((s) => ++s.t < 8);
    this.aliens = this.aliens.filter((a) => !a.boom || ++a.boom < 10);
    if (!this.aliens.length) { this.wave++; this.muster(); return; }

    if (++this.beat < Math.max(2, 15 - this.wave)) return;
    this.beat = 0;
    const group = alive();
    if (group.some((a) => a.x + this.dir < 0 || a.x + 2 + this.dir > this.width)) {
      this.dir *= -1;
      for (const a of group) { a.y++; if (a.y + 1 >= SHIP_Y) { this.lives = 0; this.over = true; } }
    } else for (const a of group) a.x += this.dir;
    if (group.length && this.random() * 100 < 15 + this.wave * 2) {
      const a = group[Math.floor(this.random() * group.length)];
      this.bombs.push({ x: a.x + 1, y: a.y + 1 });
    }
  }

  draw(pen: Pen) {
    if (this.beam) pen.rect(this.ship + 0.6, 0, this.beam % 4 < 2 ? 0.5 : 0.25, SHIP_Y, 'yellow');
    for (const a of this.aliens) pen.text(a.x, a.y, a.boom ? (a.boom < 4 ? '***' : a.boom < 7 ? '*+*' : ' + ') : 'M-M', a.boom ? 'red' : 'green');
    for (const s of this.shots) pen.rect(s.x + 0.2, s.y, 0.16, 0.8, 'yellow');
    for (const b of this.bombs) pen.text(b.x, b.y, 'v', 'red');
    for (const s of this.sparks) pen.text(s.x, s.y, s.t < 3 ? '*' : s.t < 6 ? '+' : '.', 'yellow');
    const [x, y] = [this.ship, SHIP_Y];
    pen.rect(x, y + 0.5, 1.5, 0.5, 'cyan');
    pen.rect(x + 0.5, y, 0.5, 0.5, 'cyan');
    for (let i = 0; i < this.lives; i++) pen.rect(0.3 + i * 0.9, this.height - 0.6, 0.6, 0.35, 'cyan');
  }

  status() { return `Wave ${this.wave}, ${this.beam ? 'beam active' : `combo ${this.combo}/10`}`; }
}

export const invaders: GameDef = {
  id: 'invaders', title: 'Invaders', note: 'ten hits in a row charge the beam', keys: 'Arrows to move, space to shoot', lost: 'Are they some kind of space invaders?!',
  pad: [['left', 'Left'], ['right', 'Right'], ['action', 'Shoot']], repeat: ['left', 'right', 'action', 'up'],
  create: ({ cols }, random = Math.random) => new Invaders(cols < 34 ? 28 : 40, random),
};
