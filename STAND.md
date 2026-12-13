# Stand Reisespiel (13.12.2026)

## Entschieden
- Plattformen: PC (Browser) und iPhone (Safari, "Zum Home-Bildschirm"), offline, PWA.
- Immer mit Computergegner, auch solo spielbar (Lina soll alleine spielen können).
- Regeln einstellbar, speicherbar als Regelprofile mit Presets ("Offiziell" als Referenz, eigene Hausregeln).
- Spiele (7 fest): Dame, Mühle, Mensch ärgere dich nicht, Schach, Uno, Skip-Bo, 11er raus. Weitere 3 offen (Vorschläge: Mau-Mau, Vier gewinnt, Backgammon/Halma).
- Reihenfolge: Gerüst, Dame, Mühle, Mensch ärgere dich nicht, Schach, Uno, Skip-Bo, 11er raus.
- Kartenspiele sind früh machbar, weil durch den Computergegner kein "Gerät weitergeben" nötig ist (nur bei mehreren Menschen an einem Gerät).
- Echtes Mehrspielen auf mehreren Geräten (WebRTC) bewusst nicht Teil des ersten Wurfs.
- GitHub-Repo ist angelegt (noch leer). Entwicklung startet zuerst im Claude-Projekt, danach kommt alles ins Repo.

## Vorhanden
- README.md (Architektur, Ordnerstruktur, Engine-Schnittstelle, Roadmap)
- RULES.md (Regeloptionen je Spiel mit Defaults)
- Alter Schachcomputer für Lina: Engine/UI liegt bei Adrian, muss noch ins Projekt geliefert werden.

## Offen
- Regeln von 11er raus bei Adrians Familie erfragen (Kartenblatt, Ablauf, Wertung).
- [klären]-Punkte in RULES.md bei Dame und Mensch ärgere dich nicht.
- Familien-Uno-Regeln als eigene Presets erfassen.
- Schachcomputer-Datei in die Wissensbasis legen.
- Restliche 3 Spiele auswählen.

## Nächster Schritt
Gerüst bauen (core/, Build-Skript, Menü, Regeldialog, PWA-Hülle), danach Dame als Mustervorlage.

## Gescheiterte Ansätze
Keine bisher.
