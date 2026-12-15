# Stand Reisespiel (15.12.2026, v0.02)

## Entschieden
- Hosting: GitHub Pages per Actions (wie bei Schachcomputer und Filmster), veröffentlicht wird `dist/web/` bei jedem Push auf main: https://agarthen-hash.github.io/Reisespiele/
- Plattformen: PC (Browser) und iPhone (Safari, "Zum Home-Bildschirm"), offline, PWA.
- Immer mit Computergegner, auch solo spielbar (Lina soll alleine spielen können).
- Regeln einstellbar, speicherbar als Regelprofile mit Presets ("Offiziell" als Referenz, eigene Hausregeln).
- Spiele (7 fest): Dame, Mühle, Mensch ärgere dich nicht, Schach, Uno, Skip-Bo, 11er raus. Weitere 3 offen (Vorschläge: Mau-Mau, Vier gewinnt, Backgammon/Halma).
- Reihenfolge: Gerüst, Dame, Mühle, Mensch ärgere dich nicht, Schach, Uno, Skip-Bo, 11er raus.
- Kartenspiele sind früh machbar, weil durch den Computergegner kein "Gerät weitergeben" nötig ist (nur bei mehreren Menschen an einem Gerät).
- Echtes Mehrspielen auf mehreren Geräten (WebRTC) bewusst nicht Teil des ersten Wurfs.
- Quellen als ES-Module, eigener Mini-Bundler in `tools/bundle.js` (kein npm). Schreibweise für Imports/Exports siehe README.
- Engine-Schnittstelle erweitert: `status()` liefert zusätzlich `turn`, `chooseMove()` bekommt als 4. Argument ein `rng` (makeRng). Züge sind JSON-Objekte.
- Partien werden als Startwerte plus Zugliste gespeichert und beim Öffnen nachgespielt ("Weiterspielen"). Rückgängig geht bis zum letzten eigenen Zug, Computerzüge dazwischen werden mit zurückgenommen.
- Presets sind schreibgeschützt, Ändern nur über "Duplizieren". Export/Import enthält nur eigene Profile.
- Optik: adrian-design, Theme chrome (dunkel), Touch-Ziele 44 px, Spielerfarben fest (Blau/Rosa), nicht der Akzent.

## Vorhanden (v0.01)
- Gerüst: `core/` (version, rng, storage, profiles, match, ui-kit), Hauptmenü, Spielvorbereitung (Gegner, Stärke, Seite, Regelprofil), Spielbildschirm mit Rückgängig, Neu, Weiterspielen.
- Regeldialog, der sich aus dem Schema baut (bool, int mit min/max, choice, showIf).
- PWA-Hülle (`app/`), Build `node tools/build.js` → `dist/reisespiel_v0.01.html` (Einzeldatei) und `dist/web/` (mit Manifest + Service Worker).
- Testspiel Tic-Tac-Toe mit 2 Optionen (`firstPlayer`, `misere`), KI leicht/mittel/schwer (schwer = perfekt).
- 40 Node-Tests (`node --test`), dazu im Browser getestet: iPhone-13-Ansicht und Desktop, Profil anlegen/ändern/umbenennen/löschen, Neuladen, Export/Import, Rückgängig, Weiterspielen, Offline über Service Worker.
- README.md, docs/RULES.md (mit Tic-Tac-Toe), STAND.md im Repo.

## Vorhanden (v0.02)
- Dame: 8×8 und 10×10, Optionen Rückwärtsschlagen, fliegende Dame, Schlagen Pflicht/Pusten/Freiwillig, Mehrheitsschlag, Grundlinie beim Schlagen (durch/weiter/stopp), Remis nach Damenzügen, wer fängt an.
- Presets Offiziell, International 10 × 10, Einfach (für Kinder). Seiten heißen Blau/Rosa (Blau = Weiß).
- KI: Alpha-Beta mit Schlag-Verlängerung; leicht (2 Halbzüge, Streuung), mittel (4), schwer (iterative Vertiefung, Knotenbudget statt Zeit, ca. 0,1 bis 0,4 s je Zug am PC).
- Bedienung: Stein antippen, Ziel antippen; bei Mehrfachschlag reicht das Endfeld, sonst Landung für Landung. Brett dreht sich, wenn man allein als Rosa spielt.
- 23 Node-Tests für Dame, im Browser getestet (iPhone-13-Ansicht und Desktop, 10×10, Seite Rosa).

## Offen
- Regeln von 11er raus bei Adrians Familie erfragen (Kartenblatt, Ablauf, Wertung).
- Dame: Preset "Hausregeln" nach Adrians Antwort (fliegende Dame? Pusten? rückwärts schlagen?).
- [klären]-Punkte in RULES.md bei Mensch ärgere dich nicht.
- Familien-Uno-Regeln als eigene Presets erfassen.
- Schachcomputer-Datei ins Projekt legen.
- Restliche 3 Spiele auswählen.
- Handover-Bildschirm (Gerät weitergeben bei versteckten Karten) kommt mit dem ersten Kartenspiel.
- Auf echtem iPhone noch nicht getestet.

## Nächster Schritt
Dame-Hausregeln eintragen, dann Mühle (Regeln klären, Engine, Tests, KI, UI).

## Gescheiterte Ansätze
Keine bisher.
