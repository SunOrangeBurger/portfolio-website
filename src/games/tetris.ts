import type { Game, GameDef, Ink, Input, Pen, Random } from './engine';

const W = 10, H = 20;
type Shape = number[][];
const PIECES: { ink: Ink; shape: Shape }[] = [
  { ink: 'cyan', shape: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]] },
  { ink: 'blue', shape: [[1, 0, 0], [1, 1, 1], [0, 0, 0]] },
  { ink: 'orange', shape: [[0, 0, 1], [1, 1, 1], [0, 0, 0]] },
  { ink: 'yellow', shape: [[1, 1], [1, 1]] },
  { ink: 'green', shape: [[0, 1, 1], [1, 1, 0], [0, 0, 0]] },
  { ink: 'magenta', shape: [[0, 1, 0], [1, 1, 1], [0, 0, 0]] },
  { ink: 'red', shape: [[1, 1, 0], [0, 1, 1], [0, 0, 0]] },
];
const SPEED: [number, number][] = [[500, 10], [1000, 9], [1500, 8], [2000, 7], [3000, 6], [4000, 5], [6000, 4], [9000, 3], [Infinity, 2]];

export class Tetris implements Game {
  readonly width = W + 6;
  readonly height = H;
  score = 0;
  over = false;
  grid: (Ink | null)[][] = Array.from({ length: H }, () => Array(W).fill(null));
  private piece = PIECES[0];
  private next: (typeof PIECES)[number];
  private shape: Shape = [];
  private x = 3;
  private y = 0;
  private beat = 0;

  constructor(private random: Random) {
    this.next = this.pick();
    this.spawn();
  }

  private pick() { return PIECES[Math.floor(this.random() * PIECES.length)]; }
  private get fall() { return SPEED.find(([below]) => this.score < below)![1]; }

  private spawn() {
    this.piece = this.next;
    this.next = this.pick();
    this.shape = this.piece.shape;
    this.x = this.shape.length === 2 ? 4 : 3;
    this.y = 0;
    this.beat = 0;
    this.over = this.hits(this.x, this.y, this.shape);
  }

  private cells(shape: Shape, x: number, y: number) { return shape.flatMap((r, j) => r.flatMap((v, i) => (v ? [[x + i, y + j]] : []))); }
  private hits(x: number, y: number, shape: Shape) { return this.cells(shape, x, y).some(([i, j]) => i < 0 || i >= W || j >= H || (j >= 0 && this.grid[j][i])); }

  private lock() {
    for (const [i, j] of this.cells(this.shape, this.x, this.y)) this.grid[j][i] = this.piece.ink;
    const kept = this.grid.filter((r) => r.some((c) => !c));
    const lines = H - kept.length;
    this.grid = [...Array.from({ length: lines }, () => Array(W).fill(null)), ...kept];
    this.score += [0, 100, 300, 500, 800][lines];
    this.spawn();
  }

  private landing() { let y = this.y; while (!this.hits(this.x, y + 1, this.shape)) y++; return y; }

  tick(inputs: Input[]) {
    for (const i of inputs) {
      if (this.over) return;
      if (i === 'left' && !this.hits(this.x - 1, this.y, this.shape)) this.x--;
      if (i === 'right' && !this.hits(this.x + 1, this.y, this.shape)) this.x++;
      if (i === 'down' && !this.hits(this.x, this.y + 1, this.shape)) this.y++;
      if (i === 'action') { this.y = this.landing(); this.lock(); }
      if (i === 'up') {
        const n = this.shape.length, turned = this.shape.map((r, y) => r.map((_, x) => this.shape[n - 1 - x][y]));
        const kick = [0, -1, 1, -2, 2].find((k) => !this.hits(this.x + k, this.y, turned));
        if (kick !== undefined) { this.shape = turned; this.x += kick; }
      }
    }
    if (this.over || ++this.beat < this.fall) return;
    this.beat = 0;
    if (this.hits(this.x, this.y + 1, this.shape)) this.lock(); else this.y++;
  }

  draw(pen: Pen) {
    const block = (x: number, y: number, ink: Ink) => pen.rect(x + 0.04, y + 0.04, 0.92, 0.92, ink);
    pen.rect(W, 0, 0.1, H, 'dim');
    this.grid.forEach((r, y) => r.forEach((c, x) => c && block(x, y, c)));
    if (!this.over) {
      const ghost = this.landing();
      for (const [x, y] of this.cells(this.shape, this.x, ghost)) pen.rect(x + 0.35, y + 0.35, 0.3, 0.3, 'dim');
      for (const [x, y] of this.cells(this.shape, this.x, this.y)) block(x, y, this.piece.ink);
    }
    pen.text(W + 1.2, 1, 'Next', 'fg');
    for (const [x, y] of this.cells(this.next.shape, W + 1.2, 3)) block(x, y, this.next.ink);
  }

  status() { return `Speed ${11 - this.fall}`; }
}

export const tetris: GameDef = {
  id: 'tetris', title: 'Tetris', note: 'seven pieces, ten columns', keys: 'Arrows to move, up to turn, space to drop', lost: "You're all bricked up... wait, no!",
  pad: [['left', 'Left'], ['right', 'Right'], ['up', 'Turn'], ['down', 'Down'], ['action', 'Drop']], repeat: ['left', 'right', 'down'],
  create: (_, random = Math.random) => new Tetris(random),
};
