import type { Game, GameDef, Input, Pen, Random } from './engine';

type Cell = [number, number];
const DIR: Partial<Record<Input, Cell>> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export class Snake implements Game {
  score = 0;
  over = false;
  body: Cell[];
  food: Cell = [0, 0];
  private dir: Cell = [1, 0];
  private turns: Cell[] = [];
  private beat = 0;

  constructor(readonly width: number, readonly height: number, private random: Random) {
    const x = Math.floor(width / 2), y = Math.floor(height / 2);
    this.body = [[x, y], [x - 1, y], [x - 2, y]];
    this.feed();
  }

  private feed() {
    const free: Cell[] = [];
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) if (!this.body.some((b) => b[0] === x && b[1] === y)) free.push([x, y]);
    if (free.length) this.food = free[Math.floor(this.random() * free.length)];
  }

  tick(inputs: Input[]) {
    if (this.over) return;
    for (const i of inputs) {
      const d = DIR[i], last = this.turns[this.turns.length - 1] ?? this.dir;
      if (d && this.turns.length < 2 && d[0] !== -last[0] && d[1] !== -last[1]) this.turns.push(d);
    }
    // A browser grid is smaller than a full terminal, so the snake steps every other tick.
    if (this.beat++ % 2) return;
    this.dir = this.turns.shift() ?? this.dir;
    const head: Cell = [(this.body[0][0] + this.dir[0] + this.width) % this.width, (this.body[0][1] + this.dir[1] + this.height) % this.height];
    if (this.body.some((b) => b[0] === head[0] && b[1] === head[1])) { this.over = true; return; }
    this.body.unshift(head);
    if (head[0] === this.food[0] && head[1] === this.food[1]) { this.score += 10; this.feed(); } else this.body.pop();
  }

  draw(pen: Pen) {
    pen.dot(this.food[0], this.food[1], 'red');
    this.body.forEach(([x, y], i) => pen.rect(x, y, 1, 1, i ? 'green' : 'lime'));
  }

  status() { return `Length ${this.body.length}`; }
}

export const snake: GameDef = {
  id: 'snake', title: 'Snake', note: 'the classic, with edges that wrap around', keys: 'Arrows or WASD to turn', lost: 'Ouroboros, or whatever they call it!',
  pad: [['left', 'Left'], ['up', 'Up'], ['down', 'Down'], ['right', 'Right']], repeat: [],
  create: ({ cols, rows }, random = Math.random) => new Snake(cols, rows, random),
};
