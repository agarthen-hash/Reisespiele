# Stand Reisespiel (13.12.2026, v0.01)

## Entschieden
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

## Offen
- [klären] Wo wird `dist/web/` gehostet, damit es aufs iPhone kommt? (Optionen: GitHub Pages, eigener Webspace, Netlify o. ä.) Ohne https-Adresse keine Installation als Web-App.
- Regeln von 11er raus bei Adrians Familie erfragen (Kartenblatt, Ablauf, Wertung).
- [klären]-Punkte in RULES.md bei Dame und Mensch ärgere dich nicht.
- Familien-Uno-Regeln als eigene Presets erfassen.
- Schachcomputer-Datei ins Projekt legen.
- Restliche 3 Spiele auswählen.
- Handover-Bildschirm (Gerät weitergeben bei versteckten Karten) kommt mit dem ersten Kartenspiel.
- Auf echtem iPhone noch nicht getestet.

## Nächster Schritt
Dame: zuerst die [klären]-Punkte in RULES.md abstimmen (`menCaptureBackward`), dann Engine plus Node-Tests, dann KI, dann UI.

## Gescheiterte Ansätze
Keine bisher.
