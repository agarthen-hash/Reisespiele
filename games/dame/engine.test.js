import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, legalMoves, applyMove, status, view, sq, EMPTY } from './engine.js';
import { chooseMove } from './ai.js';
import { schema, presets } from './rules.js';
import { checkSchema, defaultRules } from '../../core/profiles.js';
import { makeRng } from '../../core/rng.js';

const OFF = defaultRules(schema);
const P = [{ type: 'human' }, { type: 'ai' }];
const W = 1, WK = 2, B = 3, BK = 4;

/** Leeres Brett mit Steinen nach Notation, z. B. { c3: W, d4: B }. */
function setup(rules, pieces, turn = 0) {
  const st = createGame({ ...OFF, ...rules }, P, 1);
  const board = Array(st.n * st.n).fill(EMPTY);
  for (const [k, v] of Object.entries(pieces)) board[sq(st.n, k)] = v;
  return { ...st, board, turn };
}
const S = (name, n = 8) => sq(n, name);
const mv = (from, ...steps) => ({ from: S(from), steps: steps.map(x => S(x)) });
const has = (moves, m) => moves.some(x => x.from === m.from && JSON.stringify(x.steps) === JSON.stringify(m.steps));

test('Schema und Presets sind gültig', () => {
  assert.doesNotThrow(() => checkSchema('dame', schema, presets));
});

test('Start 8×8: je 12 Steine, a1 dunkel, Blau zieht zuerst 7 Züge', () => {
  const s = createGame(OFF, P, 1);
  assert.deepEqual(status(s).scores, [12, 12]);
  assert.equal(s.board[S('a1')], W);
  assert.equal(s.board[S('h8')], B);
  assert.equal(status(s).turn, 0);
  assert.equal(legalMoves(s).length, 7);
});

test('Start 10×10: je 20 Steine, 9 Züge', () => {
  const s = createGame({ ...OFF, boardSize: 10 }, P, 1);
  assert.deepEqual(status(s).scores, [20, 20]);
  assert.equal(legalMoves(s).length, 9);
});

test('firstPlayer Rosa', () => {
  assert.equal(createGame({ ...OFF, firstPlayer: 'black' }, P, 1).turn, 1);
});

test('applyMove ist rein funktional und prüft Züge', () => {
  const s = createGame(OFF, P, 1);
  const n = applyMove(s, mv('c3', 'd4'));
  assert.equal(s.board[S('c3')], W);
  assert.equal(n.board[S('d4')], W);
  assert.equal(n.board[S('c3')], EMPTY);
  assert.equal(n.turn, 1);
  assert.throws(() => applyMove(n, mv('f6', 'f5')), /Ungültig/);
  assert.throws(() => applyMove(n, null), /Ungültig/);
});

test('Steine ziehen nur vorwärts', () => {
  const s = setup({}, { d4: W, h8: B });
  const m = legalMoves(s);
  assert.equal(m.length, 2);
  assert.ok(has(m, mv('d4', 'c5')) && has(m, mv('d4', 'e5')));
});

test('Schlagzwang: nur Schläge sind erlaubt', () => {
  const s = setup({}, { c3: W, a1: W, d4: B });
  const m = legalMoves(s);
  assert.deepEqual(m, [mv('c3', 'e5')]);
  const n = applyMove(s, m[0]);
  assert.equal(n.board[S('d4')], EMPTY);
  assert.deepEqual(status(n).scores, [2, 0]);
  assert.equal(status(n).over, true);
  assert.equal(status(n).winner, 0);
});

test('Rückwärts schlagen: an/aus', () => {
  const pos = { e5: W, d4: B, a7: B };
  assert.ok(has(legalMoves(setup({}, pos)), mv('e5', 'c3')));
  const m = legalMoves(setup({ menCaptureBackward: false }, pos));
  assert.ok(!has(m, mv('e5', 'c3')));
  assert.ok(m.every(x => x.steps.length === 1 && Math.abs(x.steps[0] - x.from) < 10));
});

test('Mehrfachschlag muss zu Ende geschlagen werden', () => {
  const s = setup({}, { a1: W, b2: B, d4: B, h8: B });
  assert.deepEqual(legalMoves(s), [mv('a1', 'c3', 'e5')]);
  const n = applyMove(s, mv('a1', 'c3', 'e5'));
  assert.deepEqual(status(n).scores, [1, 1]);
  assert.throws(() => applyMove(s, mv('a1', 'c3')), /Ungültig/);
});

test('Geschlagene Steine bleiben bis Zugende liegen (kein Doppelsprung)', () => {
  // Dame (nicht fliegend) im Kreis um vier Steine: darf keinen zweimal überspringen
  const s = setup({ kingFlying: false }, { c3: WK, d4: B, d6: B, b6: B, b4: B });
  for (const m of legalMoves(s)) assert.ok(m.steps.length <= 4);
  assert.ok(legalMoves(s).some(m => m.steps.length === 4));
});

test('Fliegende Dame: zieht weit und landet beliebig hinter dem geschlagenen Stein', () => {
  const s = setup({}, { a1: WK, e5: B, a7: B });
  const m = legalMoves(s);
  assert.ok(has(m, mv('a1', 'f6')) && has(m, mv('a1', 'g7')) && has(m, mv('a1', 'h8')));
  const quiet = legalMoves(setup({}, { a1: WK, h6: B }));
  assert.equal(quiet.length, 7);
  const short = legalMoves(setup({ kingFlying: false }, { a1: WK, h6: B }));
  assert.equal(short.length, 1);
  assert.deepEqual(legalMoves(setup({ kingFlying: false }, { a1: WK, e5: B, a7: B })), [mv('a1', 'b2')]);
});

test('Umwandlung am Ende eines einfachen Zuges', () => {
  const n = applyMove(setup({}, { a7: W, h2: B }), mv('a7', 'b8'));
  assert.equal(n.board[S('b8')], WK);
  assert.equal(n.last.promoted, true);
});

test('Grundlinie beim Schlagen: durch / weiter / stopp', () => {
  // Blau b6 schlägt c7 → d8 (Grundlinie), von dort könnte er e7 rückwärts schlagen → f6.
  const pos = { b6: W, c7: B, e7: B, a1: B };
  const durch = setup({ promotion: 'durch' }, pos);
  assert.deepEqual(legalMoves(durch), [mv('b6', 'd8', 'f6')]);
  assert.equal(applyMove(durch, mv('b6', 'd8', 'f6')).board[S('f6')], W, 'bleibt Stein');

  const stopp = setup({ promotion: 'stopp' }, pos);
  assert.deepEqual(legalMoves(stopp), [mv('b6', 'd8')]);
  assert.equal(applyMove(stopp, mv('b6', 'd8')).board[S('d8')], WK);

  // weiter: wird Dame und schlägt als fliegende Dame weiter (e7, Landung f6/g5/h4)
  const weiter = setup({ promotion: 'weiter' }, pos);
  const m = legalMoves(weiter);
  assert.equal(m.length, 3);
  assert.equal(applyMove(weiter, mv('b6', 'd8', 'h4')).board[S('h4')], WK);
});

test('Mehrheitsschlag', () => {
  // a3 kann einen Stein schlagen, e3 kann zwei
  const pos = { a3: W, b4: B, e3: W, f4: B, f6: B, h8: B };
  const free = legalMoves(setup({}, pos));
  assert.ok(has(free, mv('a3', 'c5')) && has(free, mv('e3', 'g5', 'e7')));
  assert.deepEqual(legalMoves(setup({ majorityCapture: true }, pos)), [mv('e3', 'g5', 'e7')]);
});

test('Freiwillig schlagen', () => {
  const m = legalMoves(setup({ capture: 'frei' }, { c3: W, d4: B }));
  assert.ok(has(m, mv('c3', 'e5')) && has(m, mv('c3', 'b4')));
});

test('Pusten: wer nicht schlägt, dem wird der Stein weggepustet', () => {
  const s = setup({ capture: 'pusten' }, { c3: W, a1: W, d4: B, h8: B });
  assert.ok(has(legalMoves(s), mv('a1', 'b2')));
  const n = applyMove(s, mv('a1', 'b2'));            // Schlag verweigert
  assert.deepEqual(n.huffable, [S('c3')]);
  assert.ok(legalMoves(n).some(m => m.huff === S('c3')));
  const h = applyMove(n, { huff: S('c3') });
  assert.equal(h.board[S('c3')], EMPTY);
  assert.equal(h.turn, 1, 'nach dem Pusten zieht Rosa normal weiter');
  assert.equal(legalMoves(h).some(m => 'huff' in m), false);
  // Pusten ist freiwillig: Rosa kann auch direkt ziehen, dann verfällt es
  const z = applyMove(n, legalMoves(n).find(m => !('huff' in m)));
  assert.deepEqual(z.huffable, []);
});

test('Pusten trifft den gezogenen Stein auf seinem neuen Feld', () => {
  const s = setup({ capture: 'pusten' }, { c3: W, d4: B, h8: B });
  const n = applyMove(s, mv('c3', 'b4'));
  assert.deepEqual(n.huffable, [S('b4')]);
});

test('Blockiert verliert, Remis nach Damenzügen', () => {
  // Rosa h8 hat keine Züge? h8 Stein Rosa zieht nach unten: g7 besetzt durch Blau, f6 besetzt → blockiert
  const s = setup({}, { g7: W, f6: W }, 1);
  assert.equal(status({ ...s, board: s.board.map((v, i) => (i === S('h8') ? B : v)) }).winner, 0);
  let r = setup({ drawAfter: 1 }, { a1: WK, h6: BK });
  r = applyMove(r, mv('a1', 'b2'));
  assert.equal(status(r).over, false);
  r = applyMove(r, legalMoves(r)[0]);
  assert.equal(status(r).over, true);
  assert.equal(status(r).winner, null);
});

test('view gibt eine Kopie mit "me"', () => {
  const s = createGame(OFF, P, 1);
  const v = view(s, 1);
  assert.equal(v.me, 1);
  v.board[0] = 9;
  assert.equal(s.board[0], 0);
});

// ── KI ──

function selfPlay(rules, lv, seed, maxPlies = 300) {
  let s = createGame(rules, P, seed);
  const rng = makeRng(seed);
  let plies = 0;
  while (!status(s).over && plies < maxPlies) {
    const m = chooseMove(view(s, s.turn), rules, lv[s.turn], rng);
    assert.ok(legalMoves(s).some(x => JSON.stringify(x) === JSON.stringify(m)), `illegal ${JSON.stringify(m)}`);
    s = applyMove(s, m);
    plies++;
  }
  return status(s);
}

test('KI zieht in allen Presets legal bis zum Ende', () => {
  for (const p of presets) {
    const rules = { ...OFF, ...p.rules };
    selfPlay(rules, ['leicht', 'mittel'], 7);
  }
  selfPlay({ ...OFF, capture: 'pusten' }, ['leicht', 'leicht'], 3);
});

test('KI nimmt einen freien Stein und stellt keinen ein', () => {
  // Rosa am Zug kann b4 gratis schlagen? Freiwillig-Modus, damit es eine echte Wahl ist.
  const s = setup({ capture: 'frei' }, { c3: W, b4: B, h8: B, g1: W }, 0);
  for (const lv of ['mittel', 'schwer']) {
    assert.deepEqual(chooseMove(view(s, 0), s.rules, lv, makeRng(1)), mv('c3', 'a5'));
  }
});

test('schwer schlägt mittel deutlich (je Seite)', () => {
  let schwer = 0, mittel = 0;
  for (let i = 0; i < 2; i++) {
    const a = selfPlay(OFF, ['schwer', 'mittel'], i, 200);
    const b = selfPlay(OFF, ['mittel', 'schwer'], i, 200);
    if (a.winner === 0) schwer++; else if (a.winner === 1) mittel++;
    if (b.winner === 1) schwer++; else if (b.winner === 0) mittel++;
  }
  assert.ok(schwer > mittel, `schwer ${schwer} : mittel ${mittel}`);
});

test('schwer rechnet einen Zug schnell genug (< 1500 ms, 8×8 und 10×10)', () => {
  for (const size of [8, 10]) {
    const r = { ...OFF, boardSize: size };
    let s = createGame(r, P, 1);
    const rng = makeRng(2);
    for (let i = 0; i < 10; i++) s = applyMove(s, chooseMove(view(s, s.turn), r, 'leicht', rng));
    const t = Date.now();
    chooseMove(view(s, s.turn), r, 'schwer', makeRng(1));
    assert.ok(Date.now() - t < 1500, `${size}: ${Date.now() - t} ms`);
  }
});
