# Reisespiel – Spielesammlung mit einstellbaren Regeln

Mehrere Klassiker in einer App, offline spielbar auf **PC (Browser) und iPhone (Safari, zum Home-Bildschirm hinzugefügt)**. Immer mit **Computergegner**, auch alleine spielbar. Jedes Spiel hat **einstellbare Regeln**, die als **Regelprofile** gespeichert werden ("Offiziell", "Hausregeln Oma", ...).

## Spiele

| Status | Spiel | Typ |
|---|---|---|
| geplant | Dame | Brett |
| geplant | Mühle | Brett |
| geplant | Mensch ärgere dich nicht | Brett + Würfel |
| vorhanden (aus Schachcomputer übernehmen) | Schach | Brett |
| geplant | Uno | Karten |
| geplant | Skip-Bo | Karten |
| geplant | 11er raus | Karten |
| Wunschliste | Mau-Mau, Vier gewinnt, Backgammon / Halma | frei |

## Prinzipien

- **Offline-first**: kein Server, keine Accounts. Alles läuft lokal, Speicherstand in `localStorage`.
- **Kein Framework**: Vanilla JS, keine Abhängigkeiten zur Laufzeit.
- **Auslieferung als eine einzige HTML-Datei** (per Build-Skript zusammengebaut) plus Manifest und Service Worker für den Offline-Betrieb.
- **Regeln sind Daten**: die Engine fragt das Regelobjekt ab, nirgends stehen Regeln fest im Code.
- **Engine und UI strikt getrennt**: die Engine kennt kein DOM und ist in Node testbar.
- **Computergegner schummelt nie**: bei Kartenspielen sieht die KI nur ihre eigene Hand und öffentliche Information.

## Ordnerstruktur

```
reisespiel/
  core/
    rng.js            # Zufall mit Seed (für Tests und Replays)
    profiles.js       # Regelprofile laden/speichern/duplizieren
    storage.js        # localStorage-Wrapper mit try/catch
    ui-kit.js         # gemeinsame UI-Bausteine (Menü, Regeldialog, Handover)
  games/
    dame/
      rules.js        # Schema + Defaults + Presets (Offiziell, ...)
      engine.js       # Zustand, legalMoves, applyMove, Spielende
      ai.js           # Computergegner (Stufen leicht/mittel/schwer)
      ui.js           # Darstellung und Eingabe
      engine.test.js  # Node-Tests
    muehle/ ...
    mensch-aergere-dich-nicht/ ...
    schach/ ...
    uno/ ...
    skipbo/ ...
    elfer-raus/ ...
  app/
    index.template.html
    manifest.webmanifest
    sw.js
  tools/
    build.js          # baut dist/reisespiel_vX.YY.html
  docs/
    RULES.md          # Regeloptionen je Spiel (Quelle der Wahrheit)
```

## Engine-Schnittstelle (für jedes Spiel gleich)

```js
createGame(rules, players, seed) -> state
legalMoves(state)                -> [move]
applyMove(state, move)           -> state      // rein funktional, kein Mutieren
status(state)                    -> { over, winner, scores }
view(state, playerIndex)         -> publicState // versteckte Infos ausgeblendet
chooseMove(view, rules, level)   -> move        // Computergegner (ai.js)
```

`view()` ist der Trick für faire KI und Handover-Bildschirm: Die KI bekommt nur `view`, nie den vollen Zustand.

## Regelprofile

Ein Profil ist ein Objekt `{ game, name, rules }`. Presets liefert jedes Spiel selbst mit (mindestens "Offiziell"). Eigene Profile werden dupliziert und angepasst, sie liegen in `localStorage` und lassen sich als JSON exportieren/importieren, damit man sie zwischen PC und iPhone tauschen kann.

## iPhone-Hinweise

- Installation über Safari: Teilen, "Zum Home-Bildschirm".
- Touch-Ziele mindestens 44 px, kein Hover als Pflichtinteraktion.
- `localStorage` in try/catch, Safari löscht Daten selten, aber möglich.
- Ton nur nach erster Berührung (iOS-Einschränkung).
- Safe-Area-Insets beachten (`env(safe-area-inset-*)`).

## Roadmap

1. Gerüst: `core/`, Build-Skript, App-Menü, Regeldialog, PWA-Hülle
2. Dame (erstes Spiel, schafft das Muster für alle anderen)
3. Mühle
4. Mensch ärgere dich nicht
5. Schach aus dem bestehenden Schachcomputer einhängen
6. Uno
7. Skip-Bo
8. 11er raus
9. Wunschliste-Spiele, Feinschliff (Statistik, Sound, Themes)

## Entwicklung

```
node tools/build.js        # erzeugt dist/reisespiel_vX.YY.html
node --test                # führt alle *.test.js aus
```
