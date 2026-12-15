// ── Dame: Regeloptionen ───────────────────────────────────────────
// Quelle der Wahrheit: docs/RULES.md (Abschnitt Dame)
// Seiten: 0 = Blau (zieht wie Weiß, unten), 1 = Rosa (zieht wie Schwarz, oben).

export const schema = [
  {
    key: 'boardSize',
    label: 'Brett',
    type: 'choice',
    default: 8,
    options: [
      { value: 8, label: '8 × 8' },
      { value: 10, label: '10 × 10' },
    ],
    hint: '10 × 10 ist die internationale Variante mit 20 Steinen je Seite.',
  },
  {
    key: 'menCaptureBackward',
    label: 'Steine schlagen rückwärts',
    type: 'bool',
    default: true,
    hint: 'Einfache Steine dürfen beim Schlagen auch nach hinten springen.',
  },
  {
    key: 'kingFlying',
    label: 'Fliegende Dame',
    type: 'bool',
    default: true,
    hint: 'Die Dame zieht und schlägt über beliebig viele freie Felder. Aus: nur ein Feld weit.',
  },
  {
    key: 'capture',
    label: 'Schlagen',
    type: 'choice',
    default: 'pflicht',
    options: [
      { value: 'pflicht', label: 'Pflicht' },
      { value: 'pusten', label: 'Pusten' },
      { value: 'frei', label: 'Freiwillig' },
    ],
    hint: 'Pusten: Wer nicht schlägt, obwohl er könnte, dem darf der Gegner den Stein wegnehmen.',
  },
  {
    key: 'majorityCapture',
    label: 'Mehrheit schlagen',
    type: 'bool',
    default: false,
    hint: 'Man muss den Schlag wählen, der die meisten Steine nimmt.',
    showIf: { key: 'capture', equals: 'pflicht' },
  },
  {
    key: 'promotion',
    label: 'Grundlinie beim Schlagen',
    type: 'choice',
    default: 'durch',
    options: [
      { value: 'durch', label: 'Weiterschlagen' },
      { value: 'weiter', label: 'Sofort Dame' },
      { value: 'stopp', label: 'Zug endet' },
    ],
    hint: 'Weiterschlagen: Stein schlägt weiter und wird nur Dame, wenn er auf der Grundlinie stehen bleibt. '
      + 'Sofort Dame: wird Dame und schlägt als Dame weiter. Zug endet: wird Dame, Schluss.',
  },
  {
    key: 'drawAfter',
    label: 'Remis nach Zügen',
    type: 'int',
    min: 0,
    max: 50,
    default: 25,
    hint: 'Unentschieden, wenn so viele Züge je Seite nur Damen ziehen, ohne zu schlagen. 0 = nie.',
  },
  {
    key: 'firstPlayer',
    label: 'Wer fängt an',
    type: 'choice',
    default: 'white',
    options: [
      { value: 'white', label: 'Blau' },
      { value: 'black', label: 'Rosa' },
    ],
  },
];

export const presets = [
  { id: 'offiziell', name: 'Offiziell', rules: {} },
  {
    id: 'international',
    name: 'International 10 × 10',
    rules: { boardSize: 10, majorityCapture: true },
  },
  {
    id: 'einfach',
    name: 'Einfach (für Kinder)',
    rules: { menCaptureBackward: false, kingFlying: false, capture: 'frei', promotion: 'stopp' },
  },
];
