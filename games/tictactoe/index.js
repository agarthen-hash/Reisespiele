// ── Tic-Tac-Toe: Einhängen ins Menü ───────────────────────────────
import * as rules from './rules.js';
import * as engine from './engine.js';
import * as ai from './ai.js';
import * as ui from './ui.js';

export const game = {
  id: 'tictactoe',
  title: 'Tic-Tac-Toe',
  short: 'Drei in einer Reihe',
  sides: ['Kreuz', 'Kreis'],
  rules,
  engine,
  ai,
  ui,
};
