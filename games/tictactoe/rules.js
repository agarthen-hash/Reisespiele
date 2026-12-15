// ── Tic-Tac-Toe: Regeloptionen ────────────────────────────────────
// Testspiel für das Gerüst. Quelle der Wahrheit: docs/RULES.md

export const schema = [
  {
    key: 'firstPlayer',
    label: 'Wer fängt an',
    type: 'choice',
    default: 'x',
    options: [
      { value: 'x', label: 'Kreuz' },
      { value: 'o', label: 'Kreis' },
      { value: 'zufall', label: 'Zufall' },
    ],
  },
  {
    key: 'misere',
    label: 'Verkehrt herum',
    type: 'bool',
    default: false,
    hint: 'Wer drei in einer Reihe hat, verliert.',
  },
];

export const presets = [
  { id: 'offiziell', name: 'Offiziell', rules: {} },
  { id: 'verkehrt', name: 'Verkehrt herum', rules: { misere: true } },
];
