// ── Spiele-Verzeichnis ────────────────────────────────────────────
// Neue Spiele hier eintragen. Geplante Spiele erscheinen im Menü als "kommt bald".
import { game as tictactoe } from './tictactoe/index.js';

export const GAMES = [tictactoe];

export const PLANNED = [
  { title: 'Dame', short: 'Brettspiel' },
  { title: 'Mühle', short: 'Brettspiel' },
  { title: 'Mensch ärgere dich nicht', short: 'Würfeln und rauswerfen' },
  { title: 'Schach', short: 'Brettspiel' },
  { title: 'Uno', short: 'Kartenspiel' },
  { title: 'Skip-Bo', short: 'Kartenspiel' },
  { title: '11er raus', short: 'Kartenspiel' },
];
