import type { Game, GameDef, Input, Pen, Random } from './engine';

const GRAVITY = 0.8, JUMP = 3.2, X = 5;
interface Obstacle { x: number; y: number; w: number; h: number; bird: boolean }

export class Dino implements Game {
  score = 0;
  over = false;
  y = 0;
  obstacles: Obstacle[] = [];
  private vy = 0;
  private duck = 0;
  private wait = 0;
  private speed = 1.5;
  private readonly pace: number;

  constructor(readonly width: number, readonly height: number, private random: Random) {
    // Narrow screens give less warning, so the world moves a little slower on them.
    this.pace = Math.min(1, 0.5 + width / 80);
  }

  tick(inputs: Input[]) {
    if (this.over) return;
    for (const i of inputs) {
      if ((i === 'action' || i === 'up') && this.y === 0) { this.vy = JUMP + (this.speed - 1.5) * 0.8; this.duck = 0; }
      if (i === 'down') { if (this.y > 0) this.vy -= GRAVITY * 2; else this.duck = 10; }
    }
    if (this.duck) this.duck--;
    if (this.y > 0 || this.vy) { this.vy -= GRAVITY; this.y += this.vy; }
    if (this.y <= 0) { this.y = 0; this.vy = 0; }

    const step = this.speed * this.pace;
    for (const o of this.obstacles) o.x -= step;
    if (this.obstacles[0]?.x < -4) this.obstacles.shift();
    if (++this.wait > 30 / step && this.random() * 100 < Math.min(8 + this.speed, 20)) {
      const x = this.width;
      if (this.score > 150 && this.random() < 0.3) this.obstacles.push({ x, y: 1 + this.random() * 3, w: 1.5, h: 1, bird: true });
      else this.obstacles.push({ x, y: 0, w: 1 + this.random() * 1.5, h: 1 + this.random() * 3, bird: false });
      this.wait = 0;
    }

    const [w, h] = this.duck && this.y === 0 ? [3, 1.5] : [2.5, 2.5];
    if (this.obstacles.some((o) => X < o.x + o.w && X + w > o.x && this.y < o.y + o.h && this.y + h > o.y)) { this.over = true; return; }
    if (++this.score % 100 === 0) this.speed += 0.1;
  }

  draw(pen: Pen) {
    const ground = this.height - 2;
    pen.rect(0, ground + 0.4, this.width, 0.12, 'dim');
    pen.rect(0, ground + 0.7, this.width, 0.12, 'dim');
    for (const o of this.obstacles) {
      if (o.bird) pen.text(o.x, ground - 1 - Math.floor(o.y), Math.floor(this.score / 5) % 2 ? '--v--' : '\\v/', 'red');
      else pen.rect(o.x, ground - Math.ceil(o.h), o.w, Math.ceil(o.h) + 0.4, 'green');
    }
    const top = ground - this.y + 0.4;
    // Each row is one cell high, drawn as half blocks.
    const sprite = this.duck && this.y === 0 ? ['   ##.', '######', '#### #', ' # #  '] : ['  ###', '  #.#', '# ###', '#### ', ' ### ', ' # # '];
    sprite.forEach((row, r) => [...row].forEach((c, i) => c === '#' && pen.rect(X + i * 0.5, top - (sprite.length - r) * 0.5, 0.52, 0.52, 'magenta')));
  }

  status() { return `Speed ${Math.round((this.speed - 1.5) / 0.1) + 1}`; }
}

export const dino: GameDef = {
  id: 'dino', title: 'Dino', note: 'jump the cacti, duck the pterodactyls', keys: 'Space or up to jump, down to duck', lost: 'The asteroid got you!',
  pad: [['up', 'Jump'], ['down', 'Duck']], repeat: ['down'],
  create: ({ cols, rows }, random = Math.random) => new Dino(cols, Math.min(rows, 16), random),
};
