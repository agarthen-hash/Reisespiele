// ── Version und Changelog ─────────────────────────────────────────
// Einzige Quelle für die Versionsnummer. tools/build.js liest VERSION von hier
// und schreibt sie in Dateinamen, <title>, Manifest und Service-Worker-Cache.

export const VERSION = '0.02';

export const CHANGELOG = [
  {
    version: '0.02',
    datum: '15.12.2026',
    punkte: [
      'Neues Spiel: Dame auf 8 × 8 oder 10 × 10, Computergegner in drei Stufen',
      'Regeln einstellbar: Rückwärtsschlagen, fliegende Dame, Schlagpflicht oder Pusten, Mehrheitsschlag, Grundlinie, Remis',
      'Presets: Offiziell, International 10 × 10, Einfach (für Kinder)',
    ],
  },
  {
    version: '0.01',
    datum: '13.12.2026',
    punkte: [
      'Gerüst: Hauptmenü, Spielauswahl, Regelprofile mit eigenem Regeldialog',
      'Regelprofile duplizieren, umbenennen, löschen, als Datei exportieren und importieren',
      'Testspiel Tic-Tac-Toe mit Computergegner in drei Stufen',
      'Offline-fähig als Web-App (Manifest und Service Worker)',
    ],
  },
];
