// ── Spiele-Verzeichnis ────────────────────────────────────────────
// Neue Spiele hier eintragen. Geplante Spiele erscheinen im Menü als "kommt bald".
import { game as dame } from './dame/index.js';
import { game as tictactoe } from './tictactoe/index.js';

export const GAMES = [dame, tictactoe];

export const PLANNED = [
  { title: 'Mühle', short: 'Brettspiel' },
  { title: 'Mensch ärgere dich nicht', short: 'Würfeln und rauswerfen' },
  { title: 'Schach', short: 'Brettspiel' },
  { title: 'Uno', short: 'Kartenspiel' },
  { title: 'Skip-Bo', short: 'Kartenspiel' },
  { title: '11er raus', short: 'Kartenspiel' },
];
