// ── Tic-Tac-Toe: Computergegner ───────────────────────────────────
// Bekommt nur die Sicht (view), nie den vollen Zustand.
// Stufen: leicht = meist zufällig, mittel = gewinnt und blockt, schwer = perfekt (Minimax).

import { legalMoves, applyMove, status } from './engine.js';
import { makeRng } from '../../core/rng.js';

function scoreFor(st, me, depth) {
  const s = status(st);
  if (!s.over) return null;
  if (s.winner === null) return 0;
  return s.winner === me ? 10 - depth : depth - 10;
}

function minimax(st, me, depth, memo) {
  const key = st.board.map(c => (c === null ? '-' : c)).join('') + st.turn;
  if (memo.has(key)) return memo.get(key);
  let val = scoreFor(st, me, depth);
  if (val === null) {
    const vals = legalMoves(st).map(m => minimax(applyMove(st, m), me, depth + 1, memo));
    val = st.turn === me ? Math.max(...vals) : Math.min(...vals);
  }
  memo.set(key, val);
  return val;
}

/** Alle Züge, die den Spieler am Zug sofort gewinnen lassen. */
function winningMoves(st) {
  const me = st.turn;
  return legalMoves(st).filter(m => status(applyMove(st, m)).winner === me);
}

/** Züge, die nicht sofort verlieren und nach denen der Gegner nicht sofort gewinnen kann. */
function safeMoves(st) {
  const opp = 1 - st.turn;
  return legalMoves(st).filter(m => {
    const next = applyMove(st, m);
    if (status(next).winner === opp) return false; // z. B. bei "Verkehrt herum" eigene Reihe
    return winningMoves(next).length === 0;
  });
}

export function chooseMove(view, rules, level = 'mittel', rng = makeRng(view.moves.length + 1)) {
  const st = view;
  const moves = legalMoves(st);
  if (!moves.length) return null;
  const me = st.turn;

  if (level === 'leicht') {
    // Ab und zu sieht auch der leichte Gegner einen Gewinnzug.
    const win = winningMoves(st);
    if (win.length && rng.next() < 0.5) return rng.pick(win);
    return rng.pick(moves);
  }

  if (level === 'mittel') {
    const win = winningMoves(st);
    if (win.length) return rng.pick(win);
    const safe = safeMoves(st);
    if (safe.length) return rng.pick(safe);
    return rng.pick(moves);
  }

  // schwer: perfekter Zug, bei Gleichstand zufällig unter den besten
  // Tiefe steckt im Wert (schneller Sieg besser), deshalb Memo je Zugzahl eindeutig.
  const memo = new Map();
  let best = -Infinity;
  let bestMoves = [];
  for (const m of moves) {
    const v = minimax(applyMove(st, m), me, 1, memo);
    if (v > best) { best = v; bestMoves = [m]; }
    else if (v === best) bestMoves.push(m);
  }
  return rng.pick(bestMoves);
}
