// ── Dame: Computergegner ──────────────────────────────────────────
// Bekommt nur die Sicht (view). Alpha-Beta-Suche mit Schlag-Verlängerung
// (rechnet Schlagfolgen am Suchende zu Ende, damit er keine Steine einstellt).
// Stufen: leicht = 2 Halbzüge mit viel Streuung und gelegentlichem Zufallszug,
//         mittel = 4 Halbzüge, schwer = iterative Vertiefung mit Knotenbudget.
// Das Budget zählt Knoten statt Zeit, damit gleiche Seeds gleiche Züge ergeben.

import { normalMoves, applyFull, owner, isKing } from './engine.js';
import { makeRng } from '../../core/rng.js';

const WIN = 100000;

function movesOf(st) {
  const m = normalMoves(st);
  if (!m.length) return m;
  const huffs = st.huffable.map(sq => ({ huff: sq, caps: [] }));
  // Schläge zuerst (bessere Schnitte), längere zuerst
  m.sort((a, b) => b.caps.length - a.caps.length);
  return [...huffs, ...m];
}

/** Bewertung aus Sicht von Spieler 0. */
function evaluate(st) {
  const { board, n, rules } = st;
  const kingVal = rules.kingFlying ? 320 : 190;
  let s = 0;
  for (let i = 0; i < board.length; i++) {
    const v = board[i];
    if (!v) continue;
    const p = owner(v);
    const sign = p === 0 ? 1 : -1;
    const r = Math.floor(i / n), c = i % n;
    if (isKing(v)) {
      s += sign * kingVal;
      // Damen auf der langen Diagonale und in der Mitte sind stärker
      if (r === c || r + c === n - 1) s += sign * 8;
    } else {
      const adv = p === 0 ? n - 1 - r : r;          // 0 auf der eigenen Grundlinie
      s += sign * (100 + adv * 4 + (adv >= n - 3 ? 6 : 0));
      if (adv === 0) s += sign * 6;                   // Grundlinie halten
      if (c === 0 || c === n - 1) s -= sign * 3;      // Rand ist schwächer
      else if (c >= 2 && c <= n - 3) s += sign * 3;
    }
  }
  return s;
}

function search(st, depth, alpha, beta, me, ctx, ply) {
  ctx.nodes++;
  const lim = st.rules.drawAfter;
  if (lim > 0 && st.quiet >= lim * 2) return 0;
  const moves = movesOf(st);
  if (!moves.length) return st.turn === me ? -WIN + ply : WIN - ply;

  const capturing = moves.some(m => m.caps.length);
  let list = moves;
  if (depth <= 0) {
    const e = evaluate(st) * (me === 0 ? 1 : -1);
    // Schlag-Verlängerung: nur wenn geschlagen werden muss oder kann
    if (!capturing || depth < -6) return e;
    if (st.rules.capture === 'pflicht') list = moves.filter(m => m.caps.length);
    else {
      // freiwillig: Stillstand ist erlaubt, also nur Schläge prüfen, die etwas bringen
      list = moves.filter(m => m.caps.length);
      if (st.turn === me) { if (e >= beta) return e; alpha = Math.max(alpha, e); }
      else { if (e <= alpha) return e; beta = Math.min(beta, e); }
    }
  }
  if (ctx.nodes > ctx.budget) ctx.out = true;

  if (st.turn === me) {
    let best = -Infinity;
    for (const m of list) {
      const v = search(applyFull(st, m), depth - 1, alpha, beta, me, ctx, ply + 1);
      if (v > best) best = v;
      if (best > alpha) alpha = best;
      if (alpha >= beta || ctx.out) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of list) {
    const v = search(applyFull(st, m), depth - 1, alpha, beta, me, ctx, ply + 1);
    if (v < best) best = v;
    if (best < beta) beta = best;
    if (alpha >= beta || ctx.out) break;
  }
  return best;
}

/** Bewertet alle Züge auf gegebener Tiefe. Liefert [{ move, v }] oder null bei Budget-Abbruch. */
// prune = true: nur der beste Wert ist exakt, schlechtere Züge sind obere Schranken (schneller).
function scoreRoot(st, moves, depth, ctx, prune = false) {
  const me = st.turn;
  const out = [];
  let bestSoFar = -Infinity;
  for (const m of moves) {
    const alpha = prune ? bestSoFar - 1 : -Infinity;
    const v = search(applyFull(st, m), depth - 1, alpha, Infinity, me, ctx, 1);
    if (v > bestSoFar) bestSoFar = v;
    if (ctx.out) return null;
    out.push({ move: m, v });
  }
  return out;
}

const toPublic = m => ('huff' in m ? { huff: m.huff } : { from: m.from, steps: m.steps.slice() });

export function chooseMove(view, rules, level = 'mittel', rng = makeRng(view.moves.length + 1)) {
  const st = view;
  const moves = movesOf(st);
  if (!moves.length) return null;
  if (moves.length === 1) return toPublic(moves[0]);

  if (level === 'leicht') {
    if (rng.next() < 0.3) return toPublic(rng.pick(moves));
    const sc = scoreRoot(st, moves, 2, { nodes: 0, budget: Infinity, out: false });
    // große Streuung: leicht übersieht gerne mal etwas
    const noisy = sc.map(x => ({ move: x.move, v: x.v + (rng.next() - 0.5) * 160 }));
    noisy.sort((a, b) => b.v - a.v);
    return toPublic(noisy[0].move);
  }

  if (level === 'mittel') {
    const sc = scoreRoot(st, moves, 4, { nodes: 0, budget: Infinity, out: false });
    const best = Math.max(...sc.map(x => x.v));
    return toPublic(rng.pick(sc.filter(x => x.v >= best - 15).map(x => x.move)));
  }

  // schwer: iterative Vertiefung, letzte vollständige Tiefe zählt
  const budget = st.n === 10 ? 60000 : 90000;
  const ctx = { nodes: 0, budget, out: false };
  let sc = scoreRoot(st, moves, 2, { nodes: 0, budget: Infinity, out: false });
  let ordered = moves;
  for (let d = 3; d <= 14; d++) {
    ordered = sc.slice().sort((a, b) => b.v - a.v).map(x => x.move);
    const next = scoreRoot(st, ordered, d, ctx, true);
    if (!next) break;
    sc = next;
    if (Math.abs(Math.max(...sc.map(x => x.v))) > WIN / 2) break;   // Matt gefunden
  }
  const best = Math.max(...sc.map(x => x.v));
  return toPublic(rng.pick(sc.filter(x => x.v === best).map(x => x.move)));
}
