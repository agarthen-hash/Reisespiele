# Regeloptionen je Spiel

Jede Option hat einen Namen, einen Typ und einen Default. Das Preset **Offiziell** ist die Referenz. Alles Weitere sind Hausregeln.
Mit **[klären]** markierte Punkte müssen mit Adrian abgestimmt werden, weil Varianten abweichen oder die Familienregel wichtig ist.

## Tic-Tac-Toe (Testspiel fürs Gerüst)

| Option | Typ | Offiziell | Hinweis |
|---|---|---|---|
| `firstPlayer` | `x`/`o`/`zufall` | `x` | wer anfängt, Zufall über den Seed |
| `misere` | bool | false | "Verkehrt herum": wer drei in einer Reihe hat, verliert |

Presets: **Offiziell**, **Verkehrt herum** (`misere: true`).

## Uno

| Option | Typ | Offiziell | Hinweis |
|---|---|---|---|
| `startCards` | 5–10 | 7 | |
| `stackDraw2` | bool | false | +2 auf +2 legen, Strafe summiert sich |
| `stackDraw4` | bool | false | +4 auf +4 |
| `stackMixed` | bool | false | +2 auf +4 und umgekehrt |
| `drawUntilPlayable` | bool | false | ziehen, bis eine spielbare Karte kommt |
| `playDrawnCard` | bool | true | gezogene Karte sofort spielen dürfen |
| `challengeWild4` | bool | true | +4 anzweifeln |
| `wild4OnlyIfNoColor` | bool | true | +4 nur ohne passende Farbe |
| `sevenZero` | bool | false | 7: Hand tauschen, 0: Hände weiterreichen |
| `jumpIn` | bool | false | identische Karte außer der Reihe |
| `unoPenalty` | 0–4 | 2 | Strafkarten bei vergessenem "Uno" |
| `reverseIsSkipWith2` | bool | true | bei 2 Spielern wirkt Richtungswechsel wie Aussetzen |
| `endOnActionCard` | bool | true | mit Aktionskarte als letzter Karte gewinnen |
| `scoring` | `single`/`points` | `single` | `points`: Rundenpunkte bis Zielwert |
| `targetPoints` | Zahl | 500 | nur bei `points` |

## Mensch ärgere dich nicht

| Option | Typ | Offiziell | Hinweis |
|---|---|---|---|
| `players` | 2–4 | 4 | |
| `pieces` | 3–4 | 4 | |
| `sixToStart` | bool | true | |
| `threeTries` | bool | true | drei Würfe, solange keine Figur im Spiel ist |
| `extraTurnOnSix` | bool | true | |
| `mustCaptureIfPossible` | bool | true | Schlagzwang |
| `mustClearStart` | bool | true | Startfeld räumen, wenn möglich |
| `exactHome` | bool | true | nur mit passender Augenzahl ins Ziel |
| `jumpInHome` | bool | false | im Zielhaus überspringen erlaubt **[klären]** |
| `captureOnHomeEntry` | bool | false | **[klären]** |

## Mühle

| Option | Typ | Offiziell | Hinweis |
|---|---|---|---|
| `piecesPerPlayer` | 9/12 | 9 | 12 = Brett mit Diagonalen |
| `flyingAt` | 0/3 | 3 | Springen ab dieser Steinzahl, 0 = nie |
| `removeFromMillAllowed` | bool | false | Steine aus Mühlen nur, wenn keine anderen da sind |
| `blockedLoses` | bool | true | |
| `drawRule` | `none`/`repeat3`/`moves50` | `repeat3` | |
| `firstPlayer` | `white`/`random` | `white` | |

## Dame

Seiten heißen **Blau** (unten, entspricht Weiß) und **Rosa** (oben, entspricht Schwarz), passend zu den festen Spielerfarben.
Gespielt wird auf den dunklen Feldern, a1 unten links ist dunkel. Geschlagene Steine werden erst am Zugende entfernt und
dürfen im selben Zug nicht zweimal übersprungen werden. Ein Mehrfachschlag wird immer zu Ende geschlagen.
Wer am Zug ist und nicht ziehen kann (keine Steine oder blockiert), verliert.

| Option | Typ | Offiziell (deutsch) | Hinweis |
|---|---|---|---|
| `boardSize` | 8/10 | 8 | 10 = internationale Variante, 4 statt 3 Reihen Steine |
| `menCaptureBackward` | bool | true | einfache Steine dürfen rückwärts schlagen (ziehen nur vorwärts) |
| `kingFlying` | bool | true | Dame zieht und schlägt über beliebig viele freie Felder, landet beliebig weit dahinter |
| `capture` | `pflicht`/`pusten`/`frei` | `pflicht` | Pusten: wer einen möglichen Schlag auslässt, dem darf der Gegner vor seinem Zug einen der Steine wegnehmen, die hätten schlagen können (freiwillig, verfällt sonst) |
| `majorityCapture` | bool | false | nur bei `pflicht`: Schlag mit den meisten Steinen ist Pflicht (international true) |
| `promotion` | `durch`/`weiter`/`stopp` | `durch` | Stein erreicht beim Schlagen die Grundlinie: `durch` = schlägt als Stein weiter, Dame nur wenn er dort stehen bleibt (international); `weiter` = wird sofort Dame und schlägt als Dame weiter (russisch); `stopp` = wird Dame, Zug endet (englisch) |
| `drawAfter` | 0–50 | 25 | Remis nach so vielen Zügen je Seite nur mit Damen und ohne Schlagen, 0 = nie |
| `firstPlayer` | `white`/`black` | `white` | `white` = Blau beginnt |

Presets: **Offiziell**, **International 10 × 10** (`boardSize: 10`, `majorityCapture: true`),
**Einfach (für Kinder)** (kein Rückwärtsschlagen, Dame nur ein Feld, Schlagen freiwillig, Zug endet auf der Grundlinie).
**Hausregeln** folgt, sobald Adrian die Familienregeln beschrieben hat **[klären]**.

Annahme: `promotion: durch` als deutsche Regel übernommen von der internationalen Variante, Quelle nicht eindeutig.

## Schach

Das bestehende Schachcomputer-Projekt wird übernommen. Optionen: `level`, `undo`, `hints`, `clock` (Zeit pro Spieler), `playerColor`. Sonderregeln (Remis durch Wiederholung, 50 Züge) bleiben fest.

## Skip-Bo

| Option | Typ | Offiziell | Hinweis |
|---|---|---|---|
| `stockSize` | 10–30 | 30 (2–4 Spieler) / 20 (5–6) | |
| `handSize` | 3–7 | 5 | |
| `buildPiles` | 3–6 | 4 | |
| `discardPiles` | 2–6 | 4 | |
| `pileMax` | 8–12 | 12 | volle Stapel werden abgeräumt |
| `drawAfterEmptyHand` | bool | true | bei leerer Hand sofort 5 neue |
| `wildCount` | 0–18 | 18 | Anzahl Skip-Bo-Joker |
| `playFromDiscardTop` | bool | true | |

## 11er raus

**[klären]** Hier gibt es viele Familienvarianten. Bitte Adrian beschreiben lassen, wie bei euch gespielt wird, bevor das Schema festgelegt wird. Offene Fragen: Kartenblatt (32/52/Skat-Blatt?), wie die Startkarte "11" funktioniert, Auf- und Abwärtsreihen, Strafen beim Nicht-Legen-Können, Wertung am Rundenende.

## Wunschliste (Beispiele für Hausregeln)

**Mau-Mau:** `sevenDrawTwo`, `stackSevens`, `eightSkips`, `jackWish`, `jackOnJack`, `aceSkips`, `cannotWinOnJack`. Gutes Testspiel für das Regelprofil-Konzept, weil fast jede Familie anders spielt.
