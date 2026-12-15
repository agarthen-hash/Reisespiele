// ── Dame: Einhängen ins Menü ──────────────────────────────────────
import * as rules from './rules.js';
import * as engine from './engine.js';
import * as ai from './ai.js';
import * as ui from './ui.js';

export const game = {
  id: 'dame',
  title: 'Dame',
  short: 'Schlagen und Dame werden',
  sides: ['Blau', 'Rosa'],
  rules,
  engine,
  ai,
  ui,
};
