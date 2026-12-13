// ── Version und Changelog ─────────────────────────────────────────
// Einzige Quelle für die Versionsnummer. tools/build.js liest VERSION von hier
// und schreibt sie in Dateinamen, <title>, Manifest und Service-Worker-Cache.

export const VERSION = '0.01';

export const CHANGELOG = [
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
