import type { Game, GameDef, Input, Pen, Random } from './engine';

const GRAVITY = 0.25, FLAP = -1.5;
const step = (score: number, table: [number, number][]) => table.find(([below]) => score < below)![1];

export class Flappy implements Game {
  score = 0;
  over = false;
  y: number;
  pipes: { x: number; gap: number; size: number }[] = [];
  private from: number;
  private t = 0;
  private wait = 30;
  private readonly x: number;
  private started = false;

  constructor(readonly width: number, readonly height: number, private random: Random) {
    this.y = this.from = height / 2;
    this.x = Math.min(10, Math.floor(width / 4));
  }

  tick(inputs: Input[]) {
    if (this.over) return;
    if (inputs.includes('action') || inputs.includes('up')) { this.from = this.y; this.t = 0; this.started = true; }
    if (!this.started) return;
    this.t++;
    this.y = this.from + FLAP * this.t + 0.5 * GRAVITY * this.t * this.t;
    if (this.y >= this.height - 1 || this.y < 0) { this.y = Math.max(0, Math.min(this.height - 1, this.y)); this.over = true; return; }

    const speed = step(this.score, [[5, 0.5], [10, 0.6], [15, 0.7], [20, 0.8], [30, 0.9], [Infinity, 1]]);
    for (const p of this.pipes) {
      const before = p.x;
      p.x -= speed;
      if (before >= this.x && p.x < this.x) this.score++;
    }
    if (this.pipes[0]?.x < -2) this.pipes.shift();
    if (++this.wait > 50) {
      const size = step(this.score, [[10, 6], [20, 5.5], [30, 5], [Infinity, 4.5]]);
      this.pipes.push({ x: this.width, gap: 2 + this.random() * Math.max(1, this.height - size - 4), size });
      this.wait = 0;
    }
    this.over = this.pipes.some((p) => this.x + 1 > p.x && this.x < p.x + 2 && (this.y < p.gap || this.y + 0.8 > p.gap + p.size + 1));
  }

  draw(pen: Pen) {
    for (const p of this.pipes) {
      pen.rect(p.x, 0, 2, p.gap, 'green');
      pen.rect(p.x - 0.25, p.gap - 0.7, 2.5, 0.7, 'lime');
      const low = p.gap + p.size + 1;
      pen.rect(p.x, low, 2, this.height - low, 'green');
      pen.rect(p.x - 0.25, low, 2.5, 0.7, 'lime');
    }
    pen.rect(this.x, this.y + 0.1, 1, 0.8, 'yellow');
    pen.rect(this.x + 0.9, this.y + 0.35, 0.45, 0.3, 'orange');
    pen.rect(this.x - 0.25, this.y + (this.t < 6 ? 0.45 : 0.15), 0.6, 0.35, 'orange');
    if (!this.started) pen.text(this.x + 2, this.y - 0.1, 'Flap to start', 'fg');
  }

  status() { return this.score < 10 ? 'Easy' : this.score < 20 ? 'Medium' : this.score < 30 ? 'Hard' : 'Expert'; }
}

export const flappy: GameDef = {
  id: 'flappy', title: 'Flappy', note: 'one bird, many pipes', keys: 'Space to flap', lost: 'Two pillars, one bird.',
  pad: [['action', 'Flap']], repeat: [],
  create: ({ cols, rows }, random = Math.random) => new Flappy(cols, rows, random),
};
