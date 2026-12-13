import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, legalMoves, applyMove, status, view } from './engine.js';
import { chooseMove } from './ai.js';
import { schema, presets } from './rules.js';
import { checkSchema, defaultRules } from '../../core/profiles.js';
import { makeRng } from '../../core/rng.js';

const OFF = defaultRules(schema);
const MIS = { ...OFF, misere: true };
const P = [{ type: 'human' }, { type: 'ai' }];
const play = (st, cells) => cells.reduce((s, c) => applyMove(s, { cell: c }), st);

test('Schema und Presets sind gültig', () => {
  assert.doesNotThrow(() => checkSchema('tictactoe', schema, presets));
});

test('Start: leeres Brett, 9 Züge, Kreuz beginnt', () => {
  const s = createGame(OFF, P, 1);
  assert.equal(legalMoves(s).length, 9);
  assert.equal(status(s).turn, 0);
  assert.equal(status(s).over, false);
});

test('firstPlayer: Kreis und Zufall (mit Seed reproduzierbar)', () => {
  assert.equal(createGame({ ...OFF, firstPlayer: 'o' }, P, 1).turn, 1);
  const seen = new Set();
  for (let seed = 0; seed < 20; seed++) {
    const a = createGame({ ...OFF, firstPlayer: 'zufall' }, P, seed).turn;
    assert.equal(createGame({ ...OFF, firstPlayer: 'zufall' }, P, seed).turn, a);
    seen.add(a);
  }
  assert.deepEqual([...seen].sort(), [0, 1]);
});

test('applyMove ist rein funktional und prüft Züge', () => {
  const s = createGame(OFF, P, 1);
  const n = applyMove(s, { cell: 4 });
  assert.equal(s.board[4], null);
  assert.equal(n.board[4], 0);
  assert.equal(n.turn, 1);
  assert.throws(() => applyMove(n, { cell: 4 }), /Ungültig/);
  assert.throws(() => applyMove(n, { cell: 9 }), /Ungültig/);
});

test('Sieg, Unentschieden, keine Züge nach Ende', () => {
  // X: 0,1,2 · O: 3,4
  const win = play(createGame(OFF, P, 1), [0, 3, 1, 4, 2]);
  assert.deepEqual(status(win), { over: true, winner: 0, scores: null, turn: null, line: [0, 1, 2] });
  assert.equal(legalMoves(win).length, 0);
  // X O X / X O O / O X X
  const draw = play(createGame(OFF, P, 1), [0, 1, 2, 4, 3, 5, 7, 6, 8]);
  assert.equal(status(draw).over, true);
  assert.equal(status(draw).winner, null);
});

test('Verkehrt herum: wer drei hat, verliert', () => {
  const s = play(createGame(MIS, P, 1), [0, 3, 1, 4, 2]);
  assert.equal(status(s).winner, 1);
});

test('view gibt eine Kopie mit "me"', () => {
  const s = createGame(OFF, P, 1);
  const v = view(s, 1);
  assert.equal(v.me, 1);
  v.board[0] = 0;
  assert.equal(s.board[0], null);
});

// ── KI ──
test('KI wählt immer einen legalen Zug', () => {
  for (const level of ['leicht', 'mittel', 'schwer']) {
    for (const rules of [OFF, MIS]) {
      let s = createGame(rules, P, 3);
      const rng = makeRng(level);
      while (!status(s).over) {
        const m = chooseMove(view(s, s.turn), rules, level, rng);
        assert.ok(legalMoves(s).some(x => x.cell === m.cell));
        s = applyMove(s, m);
      }
    }
  }
});

test('mittel gewinnt sofort und blockt', () => {
  // X: 0,1 · O: 3,4 · X am Zug → 2 gewinnt
  const s = play(createGame(OFF, P, 1), [0, 3, 1, 4]);
  assert.equal(chooseMove(view(s, 0), OFF, 'mittel', makeRng(1)).cell, 2);
  // X: 0,1 · O: 4 · O am Zug → muss 2 blocken
  const b = play(createGame(OFF, P, 1), [0, 4, 1]);
  assert.equal(chooseMove(view(b, 1), OFF, 'mittel', makeRng(1)).cell, 2);
});

test('mittel legt bei "Verkehrt herum" nicht freiwillig die dritte in eine Reihe', () => {
  // X: 0,1 · O: 4,8 · X am Zug: 2 wäre Selbstmord
  const s = play(createGame(MIS, P, 1), [0, 4, 1, 8]);
  for (let i = 0; i < 20; i++) assert.notEqual(chooseMove(view(s, 0), MIS, 'mittel', makeRng(i)).cell, 2);
});

function selfPlay(rules, lvlX, lvlO, seed) {
  let s = createGame(rules, P, seed);
  const rng = makeRng(seed);
  const lv = [lvlX, lvlO];
  while (!status(s).over) s = applyMove(s, chooseMove(view(s, s.turn), rules, lv[s.turn], rng));
  return status(s).winner;
}

test('schwer gegen schwer: immer Unentschieden', () => {
  for (let i = 0; i < 10; i++) assert.equal(selfPlay(OFF, 'schwer', 'schwer', i), null);
});

test('schwer verliert nie gegen leicht oder mittel (beide Seiten, beide Regeln)', () => {
  for (const rules of [OFF, MIS]) {
    for (let i = 0; i < 25; i++) {
      assert.notEqual(selfPlay(rules, 'leicht', 'schwer', i), 0);
      assert.notEqual(selfPlay(rules, 'schwer', 'mittel', i), 1);
    }
  }
});

test('schwer rechnet den ersten Zug schnell genug (< 300 ms)', () => {
  const s = createGame(OFF, P, 1);
  const t = Date.now();
  chooseMove(view(s, 0), OFF, 'schwer', makeRng(1));
  assert.ok(Date.now() - t < 300, `${Date.now() - t} ms`);
});
