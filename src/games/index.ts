import type { GameDef } from './engine';
import { dino } from './dino';
import { flappy } from './flappy';
import { invaders } from './invaders';
import { snake } from './snake';
import { tetris } from './tetris';

export const GAMES: GameDef[] = [snake, dino, flappy, tetris, invaders];
