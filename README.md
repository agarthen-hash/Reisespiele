# Reisespiel – Spielesammlung mit einstellbaren Regeln

Mehrere Klassiker in einer App, offline spielbar auf **PC (Browser) und iPhone (Safari, zum Home-Bildschirm hinzugefügt)**. Immer mit **Computergegner**, auch alleine spielbar. Jedes Spiel hat **einstellbare Regeln**, die als **Regelprofile** gespeichert werden ("Offiziell", "Hausregeln Oma", ...).

## Spiele

| Status | Spiel | Typ |
|---|---|---|
| vorhanden (Testspiel fürs Gerüst) | Tic-Tac-Toe | Brett |
| vorhanden (v0.02) | Dame | Brett |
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
    version.js        # VERSION und CHANGELOG (einzige Quelle der Versionsnummer)
    rng.js            # Zufall mit Seed (für Tests und Replays)
    storage.js        # localStorage-Wrapper mit try/catch, Rückfall auf Arbeitsspeicher
    profiles.js       # Regelprofile laden/speichern/duplizieren, Schema-Helfer, JSON-Export/Import
    match.js          # Partie: Zugfolge, Rückgängig, Speichern/Weiterspielen (für alle Spiele gleich)
    ui-kit.js         # gemeinsame UI-Bausteine (Sheet, Toast, Segmente, Regeldialog aus dem Schema)
  games/
    index.js          # Spiele-Verzeichnis fürs Menü (fertige + geplante)
    tictactoe/        # Testspiel, Muster für alle weiteren
      index.js        # hängt das Spiel ein: { id, title, short, sides, rules, engine, ai, ui }
      rules.js        # Schema + Presets (Offiziell, ...)
      engine.js       # Zustand, legalMoves, applyMove, Spielende
      ai.js           # Computergegner (Stufen leicht/mittel/schwer)
      ui.js           # Darstellung und Eingabe: mount(root, api) -> { update, destroy }
      engine.test.js  # Node-Tests (Engine + KI)
    dame/             # Dame 8×8 / 10×10, KI mit Alpha-Beta-Suche
  app/
    main.js           # Menü, Spielvorbereitung, Spielbildschirm
    styles.css        # Optik (adrian-design, Theme chrome, iPhone zuerst)
    index.template.html
    manifest.webmanifest
    sw.js
    icon-*.png
  tools/
    build.js          # baut dist/reisespiel_vX.YY.html und dist/web/
    bundle.js         # Mini-Bundler ohne npm (ES-Module -> ein Skript)
  dist/
    reisespiel_vX.YY.html   # Einzeldatei, läuft per Doppelklick (ohne Offline-Cache)
    web/                    # zum Hochladen auf einen Webserver (mit Manifest + Service Worker)
  docs/
    RULES.md          # Regeloptionen je Spiel (Quelle der Wahrheit)
```

## Engine-Schnittstelle (für jedes Spiel gleich)

```js
createGame(rules, players, seed)    -> state
legalMoves(state)                   -> [move]
applyMove(state, move)              -> state      // rein funktional, kein Mutieren, wirft bei ungültigem Zug
status(state)                       -> { over, winner, scores, turn }  // turn: Index am Zug, null wenn vorbei
view(state, playerIndex)            -> publicState // versteckte Infos ausgeblendet
chooseMove(view, rules, level, rng) -> move        // Computergegner (ai.js), rng aus core/rng.js (makeRng)
```

`players` ist eine Liste wie `[{ type: 'human', name: 'Kreuz' }, { type: 'ai', name: 'Kreis', level: 'mittel' }]`.
Züge sind kleine JSON-Objekte (bei Tic-Tac-Toe `{ cell: 4 }`), damit sich Partien als Zugliste speichern lassen.

`view()` ist der Trick für faire KI und Handover-Bildschirm: Die KI bekommt nur `view`, nie den vollen Zustand.

## Regel-Schema (rules.js)

```js
export const schema = [
  { key: 'startCards', label: 'Startkarten', type: 'int', min: 5, max: 10, default: 7 },
  { key: 'stackDraw2', label: '+2 stapeln', type: 'bool', default: false, hint: 'Strafe summiert sich' },
  { key: 'scoring', label: 'Wertung', type: 'choice', default: 'single',
    options: [{ value: 'single', label: 'Eine Runde' }, { value: 'points', label: 'Punkte' }] },
  { key: 'targetPoints', label: 'Zielpunkte', type: 'int', min: 100, max: 1000, default: 500,
    showIf: { key: 'scoring', equals: 'points' } },   // oder showIf: { key, in: [...] }
];
export const presets = [{ id: 'offiziell', name: 'Offiziell', rules: {} }];  // rules: nur Abweichungen vom Default
```

Der Regeldialog baut sich daraus selbst: `bool` wird ein Schalter, `int` ein Plus/Minus-Stepper, `choice` Segmente
(bis 4 Optionen) oder eine Auswahlliste. Beim Start prüft `checkSchema()` jedes Schema auf Tippfehler.
Alte Profile laufen weiter, wenn ein Spiel neue Optionen bekommt (`normalizeRules` füllt Defaults auf).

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
node tools/build.js        # erzeugt dist/reisespiel_vX.YY.html und dist/web/
node --test                # führt alle *.test.js aus
```

Keine Abhängigkeiten, nur Node (getestet mit Node 22). Die Quellen sind ES-Module; `tools/bundle.js` fasst sie
ohne npm zu einem Skript zusammen. Dafür gilt eine eingeschränkte Schreibweise: Imports einzeilig am Zeilenanfang
(`import { a, b as c } from './x.js';` oder `import * as ns from './x.js';`), Exports nur als
`export function/const/let/class` oder `export { a, b as c };`, kein `export default`, keine Kreisbezüge.
Der Build bricht mit Meldung ab, wenn etwas nicht passt.

**Version erhöhen:** `VERSION` und `CHANGELOG` in `core/version.js` anpassen, dann bauen. Dateiname, `<title>`,
Manifest und Service-Worker-Cache ziehen automatisch mit.

**Offline auf dem iPhone:** Jeder Push auf `main` baut die App und veröffentlicht `dist/web/` per GitHub Actions
auf GitHub Pages (`.github/workflows/pages.yml`, einmalig Settings → Pages → Source "GitHub Actions"). Adresse:
https://agarthen-hash.github.io/Reisespiele/ in Safari öffnen, Teilen, "Zum Home-Bildschirm". Danach läuft alles
offline. Pull Requests laufen durch `node --test` und den Build (`.github/workflows/tests.yml`). Die Einzeldatei
`dist/reisespiel_vX.YY.html` läuft per Doppelklick am PC, kann aber nicht als Web-App installiert werden.
