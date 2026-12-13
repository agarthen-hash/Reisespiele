import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startMatch, playMove, undoMove, currentPlayer, toSaved, restoreMatch, currentState } from './match.js';
import { game } from '../games/tictactoe/index.js';

const rules = { firstPlayer: 'x', misere: false };
const vsAi = [{ type: 'human' }, { type: 'ai', level: 'mittel' }];

test('Züge, aktueller Spieler, Speichern und Nachspielen', () => {
  let m = startMatch(game, rules, vsAi, 5, { profileName: 'Offiziell' });
  assert.equal(currentPlayer(game, m), 0);
  m = playMove(game, m, { cell: 4 });
  m = playMove(game, m, { cell: 0 });
  assert.equal(m.moves.length, 2);
  const saved = JSON.parse(JSON.stringify(toSaved(m)));
  assert.equal(saved.states, undefined);
  const back = restoreMatch(game, saved);
  assert.deepEqual(currentState(back).board, currentState(m).board);
  assert.equal(back.profileName, 'Offiziell');
});

test('Rückgängig nimmt den Computerzug mit', () => {
  let m = startMatch(game, rules, vsAi, 5);
  assert.equal(undoMove(game, m), null);
  m = playMove(game, m, { cell: 4 });   // Mensch
  m = playMove(game, m, { cell: 0 });   // Computer
  const u = undoMove(game, m);
  assert.equal(u.moves.length, 0);
  assert.equal(currentPlayer(game, u), 0);
});

test('Rückgängig bei Computer-Start: nicht vor den ersten Computerzug', () => {
  let m = startMatch(game, { ...rules, firstPlayer: 'o' }, vsAi, 5);
  m = playMove(game, m, { cell: 0 });   // Computer
  assert.equal(undoMove(game, m), null);
  m = playMove(game, m, { cell: 4 });   // Mensch
  m = playMove(game, m, { cell: 8 });   // Computer
  assert.equal(undoMove(game, m).moves.length, 1);
});

test('kaputter Spielstand wird verworfen', () => {
  assert.equal(restoreMatch(game, { gameId: 'tictactoe', rules, players: vsAi, seed: 1, moves: [{ cell: 4 }, { cell: 4 }] }), null);
  assert.equal(restoreMatch(game, { gameId: 'dame' }), null);
  assert.equal(restoreMatch(game, null), null);
});
