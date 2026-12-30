export type Input = 'up' | 'down' | 'left' | 'right' | 'action';
export type Ink = 'fg' | 'dim' | 'red' | 'green' | 'lime' | 'yellow' | 'cyan' | 'blue' | 'magenta' | 'orange';
export type Random = () => number;

/** A game draws on a grid of square cells. One cell is two terminal characters wide and one tall. */
export interface Pen {
  rect(x: number, y: number, w: number, h: number, ink: Ink): void;
  dot(x: number, y: number, ink: Ink): void;
  text(x: number, y: number, s: string, ink: Ink): void;
}

export interface Game {
  readonly width: number;
  readonly height: number;
  readonly score: number;
  readonly over: boolean;
  /** Advances one 60 ms step, as sorb's runner does. */
  tick(inputs: Input[]): void;
  draw(pen: Pen): void;
  /** Extra words for the score bar, such as the wave. */
  status(): string;
}

export interface GameDef {
  id: string;
  title: string;
  note: string;
  keys: string;
  /** What sorb says when you lose. */
  lost: string;
  /** Touch buttons, in order. */
  pad: [Input, string][];
  /** Inputs that repeat while held. The others fire once a press. */
  repeat: Input[];
  create(size: { cols: number; rows: number }, random?: Random): Game;
}

export const TICK = 60;
