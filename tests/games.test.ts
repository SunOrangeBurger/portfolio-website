import { describe, expect, it } from 'vitest';
import { GAMES } from '../src/games';
import { Dino } from '../src/games/dino';
import type { Input, Pen } from '../src/games/engine';
import { Flappy } from '../src/games/flappy';
import { Invaders } from '../src/games/invaders';
import { Snake } from '../src/games/snake';
import { Tetris } from '../src/games/tetris';
import { isLand } from '../src/globe';

const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const pen: Pen = { rect: (...a) => a.slice(0, 4).forEach((n) => { if (!Number.isFinite(n)) throw new Error('bad rect'); }), dot() {}, text() {} };

describe('every game', () => {
  for (const def of GAMES) for (const size of [{ cols: 40, rows: 20 }, { cols: 20, rows: 22 }]) {
    it(`${def.id} survives 4,000 random steps at ${size.cols} columns`, () => {
      const random = seeded(), keys: Input[] = ['up', 'down', 'left', 'right', 'action'];
      let g = def.create(size, random), last = 0;
      for (let i = 0; i < 4000; i++) {
        g.tick(random() < 0.3 ? [keys[Math.floor(random() * 5)]] : []);
        g.draw(pen);
        g.status();
        expect(g.score).toBeGreaterThanOrEqual(last);
        last = g.score;
        if (g.over) { g = def.create(size, random); last = 0; }
      }
    });
  }
});

describe('snake', () => {
  it('wraps at the edges, eats and grows', () => {
    const s = new Snake(10, 10, seeded());
    s.food = [7, 5];
    for (let i = 0; i < 4; i++) s.tick([]);
    expect([s.score, s.body.length]).toEqual([10, 4]);
    s.food = [0, 0];
    for (let i = 0; i < 20; i++) s.tick([]);
    expect(s.over).toBe(false);
  });
  it('cannot turn back on itself, even with two quick keys', () => {
    const s = new Snake(20, 20, seeded());
    s.food = [0, 0];
    s.tick(['left']);
    expect(s.body[0]).toEqual([11, 10]);
    s.tick(['up', 'left']);
    for (let i = 0; i < 4; i++) s.tick([]);
    expect(s.over).toBe(false);
    expect(s.body[0]).toEqual([10, 9]);
  });
});

describe('tetris', () => {
  it('clears full rows and scores them', () => {
    const t = new Tetris(() => 0.99);
    for (const y of [18, 19]) t.grid[y] = Array(10).fill('red');
    t.grid[19][9] = null;
    t.tick(['action']);
    expect(t.score).toBe(100);
    expect(t.grid).toHaveLength(20);
  });
  it('ends when the stack reaches the top', () => {
    const t = new Tetris(seeded());
    for (let i = 0; i < 40 && !t.over; i++) t.tick(['action']);
    expect(t.over).toBe(true);
  });
});

describe('dino', () => {
  it('hits a cactus standing still, and clears it jumping', () => {
    const wall = () => ({ x: 14, y: 0, w: 1.5, h: 2, bird: false });
    const stand = new Dino(40, 16, () => 0.99), jump = new Dino(40, 16, () => 0.99);
    stand.obstacles = [wall()];
    jump.obstacles = [wall()];
    for (let i = 0; i < 12; i++) { stand.tick([]); jump.tick(i === 2 ? ['action'] : []); }
    expect([stand.over, jump.over]).toEqual([true, false]);
  });
});

describe('dino, with someone at the keys', () => {
  for (const cols of [20, 40]) it(`can get past 300 at ${cols} columns`, () => {
    let best = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const d = new Dino(cols, 16, seeded(seed * 991));
      while (!d.over && d.score < 600) {
        const next = d.obstacles.find((o) => o.x + o.w > 5), near = next && next.x < (cols < 30 ? 9.7 : 11.3);
        d.tick(near ? [next.bird && next.y >= 1.5 ? 'down' : 'action'] : []);
      }
      best = Math.max(best, d.score);
    }
    expect(best).toBeGreaterThan(300);
  });
});

describe('flappy', () => {
  it('waits for the first flap, then falls', () => {
    const f = new Flappy(40, 20, seeded());
    for (let i = 0; i < 100; i++) f.tick([]);
    expect(f.over).toBe(false);
    f.tick(['action']);
    for (let i = 0; i < 60; i++) f.tick([]);
    expect(f.over).toBe(true);
  });
  it('can be won by a steady player', () => {
    for (const cols of [20, 40]) {
      const f = new Flappy(cols, 20, seeded());
      f.tick(['action']);
      let before = f.y;
      for (let i = 0; i < 1500 && !f.over; i++) {
        const p = f.pipes.find((q) => q.x + 2 > Math.min(10, cols / 4));
        const next = f.y + Math.max(0, f.y - before + 0.25);
        before = f.y;
        f.tick(next > (p ? p.gap + p.size - 0.3 : 11) ? ['action'] : []);
      }
      expect(f.score, `${cols} columns`).toBeGreaterThan(9);
    }
  });
});

describe('invaders', () => {
  it('starts a faster wave once the field is clear', () => {
    const g = new Invaders(40, () => 0.99);
    g.aliens = [{ x: 20, y: 10, boom: 0 }];
    for (let i = 0; i < 40 && g.wave === 1; i++) g.tick(['action']);
    expect([g.wave, g.score, g.aliens.length]).toEqual([2, 10, 32]);
  });
  it('ends after three hits on the ship', () => {
    const g = new Invaders(40, () => 0.99);
    for (let i = 0; i < 3; i++) { g.bombs = [{ x: 21, y: 17.5 }]; g.tick([]); }
    expect([g.lives, g.over]).toEqual([0, true]);
  });
});

it('the globe knows land from sea', () => {
  expect([isLand(77.6, 13), isLand(-100, 40), isLand(-30, 30), isLand(80, -30), isLand(77.6 + 360, 13)]).toEqual([true, true, false, false, true]);
});
