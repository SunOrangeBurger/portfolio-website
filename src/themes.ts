import type { ThemeInfo } from './shell';

/** The colours live in style.css, one [data-look] block each. */
export const THEMES: ThemeInfo[] = [
  { id: 'sorb', note: 'helmet red and grey on black, the default' },
  { id: 'cyberpunk', note: 'wet teal streets, acid yellow' },
  { id: 'pastel', note: 'pink, mint and lilac' },
  { id: 'paper', note: 'dark ink on white' },
];
