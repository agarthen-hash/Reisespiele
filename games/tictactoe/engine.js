// ── Tic-Tac-Toe: Engine ───────────────────────────────────────────
// Rein funktional, kein DOM. Spieler 0 = Kreuz (X), Spieler 1 = Kreis (O).
// Zustand: { rules, players, board[9] (0 | 1 | null), turn, moves[] }
// Zug: { cell: 0..8 }

import { rngInt, seedFrom } from '../../core/rng.js';

export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function createGame(rules, players, seed) {
  let turn = 0;
  if (rules.firstPlayer === 'o') turn = 1;
  else if (rules.firstPlayer === 'zufall') [turn] = rngInt(seedFrom(seed), 2);
  return {
    rules: { ...rules },
    players: players.map(p => ({ ...p })),
    board: Array(9).fill(null),
    turn,
    moves: [],
  };
}

/** Erste fertige Reihe: { player, line } oder null. */
export function findLine(board) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] !== null && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line };
    }
  }
  return null;
}

export function status(state) {
  const hit = findLine(state.board);
  if (hit) {
    const winner = state.rules.misere ? 1 - hit.player : hit.player;
    return { over: true, winner, scores: null, turn: null, line: hit.line };
  }
  if (state.board.every(c => c !== null)) {
    return { over: true, winner: null, scores: null, turn: null, line: null };
  }
  return { over: false, winner: null, scores: null, turn: state.turn, line: null };
}

export function legalMoves(state) {
  if (status(state).over) return [];
  const out = [];
  state.board.forEach((c, i) => { if (c === null) out.push({ cell: i }); });
  return out;
}

export function applyMove(state, move) {
  const cell = move && move.cell;
  if (!legalMoves(state).some(m => m.cell === cell)) {
    throw new Error(`Ungültiger Zug: ${JSON.stringify(move)}`);
  }
  const board = state.board.slice();
  board[cell] = state.turn;
  return {
    ...state,
    board,
    turn: 1 - state.turn,
    moves: [...state.moves, { player: state.turn, cell }],
  };
}

/** Tic-Tac-Toe hat keine versteckten Infos: die Sicht ist eine Kopie plus "me". */
export function view(state, playerIndex) {
  return {
    ...state,
    board: state.board.slice(),
    moves: state.moves.slice(),
    me: playerIndex,
  };
}
