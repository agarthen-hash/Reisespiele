// ── Dame: Engine ──────────────────────────────────────────────────
// Rein funktional, kein DOM. Spieler 0 = Blau (unten, zieht nach oben),
// Spieler 1 = Rosa (oben, zieht nach unten). Gespielt wird auf den dunklen
// Feldern: Feld i = Zeile * n + Spalte, Zeile 0 oben, dunkel wenn (Zeile + Spalte) ungerade.
//
// Zustand: { rules, players, n, board[n*n], turn, quiet, huffable, moves[], last }
//   board: 0 leer, 1 Stein Blau, 2 Dame Blau, 3 Stein Rosa, 4 Dame Rosa
//   quiet: Halbzüge in Folge nur mit Damen und ohne Schlagen (für Remis)
//   huffable: Felder, die der Spieler am Zug wegpusten darf (nur bei capture = 'pusten')
// Zug: { from, steps: [Landefeld, ...] }   (bei Mehrfachschlag jede Landung)
//      { huff: Feld }                       (Pusten, danach bleibt derselbe Spieler am Zug)

export const EMPTY = 0;
const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export const owner = v => (v ? (v - 1) >> 1 : -1);
export const isKing = v => v === 2 || v === 4;
const man = p => (p === 0 ? 1 : 3);
const king = p => (p === 0 ? 2 : 4);

export function rowsOf(n) { return n === 10 ? 4 : 3; }

export function createGame(rules, players, seed) {
  const n = rules.boardSize === 10 ? 10 : 8;
  const board = Array(n * n).fill(EMPTY);
  const rows = rowsOf(n);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if ((r + c) % 2 === 0) continue;
      if (r < rows) board[r * n + c] = man(1);
      else if (r >= n - rows) board[r * n + c] = man(0);
    }
  }
  return {
    rules: { ...rules },
    players: players.map(p => ({ ...p })),
    n,
    board,
    turn: rules.firstPlayer === 'black' ? 1 : 0,
    quiet: 0,
    huffable: [],
    moves: [],
    last: null,
  };
}

const forward = p => (p === 0 ? -1 : 1);
const promoRow = (p, n) => (p === 0 ? 0 : n - 1);

// ── Zuggenerator ──────────────────────────────────────────────────

/** Einfache Züge (ohne Schlagen) eines Steins. */
function simpleMovesFrom(st, sq) {
  const { n, board, rules } = st;
  const v = board[sq];
  const p = owner(v);
  const r0 = Math.floor(sq / n), c0 = sq % n;
  const out = [];
  for (const [dr, dc] of DIRS) {
    if (!isKing(v) && dr !== forward(p)) continue;
    let r = r0 + dr, c = c0 + dc;
    while (r >= 0 && r < n && c >= 0 && c < n && board[r * n + c] === EMPTY) {
      out.push({ from: sq, steps: [r * n + c], caps: [] });
      if (!isKing(v) || !rules.kingFlying) break;
      r += dr; c += dc;
    }
  }
  return out;
}

/**
 * Alle vollständigen Schlagketten eines Steins. Geschlagene Steine bleiben bis
 * zum Ende des Zuges liegen (dürfen nicht zweimal übersprungen werden).
 */
function capturesFrom(st, sq) {
  const { n, board, rules } = st;
  const v0 = board[sq];
  const p = owner(v0);
  const out = [];

  function rec(pos, asKing, steps, caps) {
    const r0 = Math.floor(pos / n), c0 = pos % n;
    let found = false;
    for (const [dr, dc] of DIRS) {
      if (!asKing && !rules.menCaptureBackward && dr !== forward(p)) continue;
      const flying = asKing && rules.kingFlying;
      let r = r0 + dr, c = c0 + dc;
      // bis zum ersten besetzten Feld laufen (nur fliegende Dame darf Abstand haben)
      if (flying) {
        while (r >= 0 && r < n && c >= 0 && c < n && (board[r * n + c] === EMPTY || r * n + c === sq)) { r += dr; c += dc; }
      }
      if (r < 0 || r >= n || c < 0 || c >= n) continue;
      const over = r * n + c;
      const ov = board[over];
      if (over === sq || ov === EMPTY || owner(ov) === p || caps.includes(over)) continue;
      // Landefelder dahinter
      r += dr; c += dc;
      while (r >= 0 && r < n && c >= 0 && c < n) {
        const land = r * n + c;
        if (board[land] !== EMPTY && land !== sq) break;
        found = true;
        const nSteps = [...steps, land];
        const nCaps = [...caps, over];
        const reachesRow = !asKing && Math.floor(land / n) === promoRow(p, n);
        if (reachesRow && rules.promotion === 'stopp') {
          out.push({ from: sq, steps: nSteps, caps: nCaps });
        } else {
          const nextKing = asKing || (reachesRow && rules.promotion === 'weiter');
          if (!rec(land, nextKing, nSteps, nCaps)) out.push({ from: sq, steps: nSteps, caps: nCaps });
        }
        if (!flying) break;
        r += dr; c += dc;
      }
    }
    return found;
  }

  rec(sq, isKing(v0), [], []);
  return out;
}

/** Alle Schlagzüge des Spielers am Zug (ohne Mehrheitsregel). */
function allCaptures(st, p = st.turn) {
  const out = [];
  st.board.forEach((v, sq) => { if (owner(v) === p) out.push(...capturesFrom(st, sq)); });
  return out;
}

/** Normale Züge (ohne Pusten) nach Regeln, mit Schlagliste. */
export function normalMoves(st) {
  const p = st.turn;
  const caps = allCaptures(st);
  const mode = st.rules.capture;
  if (caps.length && mode === 'pflicht') {
    if (!st.rules.majorityCapture) return caps;
    const max = Math.max(...caps.map(m => m.caps.length));
    return caps.filter(m => m.caps.length === max);
  }
  const simple = [];
  st.board.forEach((v, sq) => { if (owner(v) === p) simple.push(...simpleMovesFrom(st, sq)); });
  return [...caps, ...simple];
}

const strip = m => ({ from: m.from, steps: m.steps.slice() });

/** Legale Züge inkl. Schlagliste (für UI und KI). */
export function legalMovesFull(state) {
  if (status(state).over) return [];
  const huffs = state.huffable.map(sq => ({ huff: sq }));
  return [...huffs, ...normalMoves(state)];
}

export function legalMoves(state) {
  return legalMovesFull(state).map(m => ('huff' in m ? { huff: m.huff } : strip(m)));
}

// ── Zug ausführen ─────────────────────────────────────────────────

function sameMove(a, b) {
  if ('huff' in a || 'huff' in b) return a.huff === b.huff && ('huff' in a) && ('huff' in b);
  return a.from === b.from && a.steps.length === b.steps.length && a.steps.every((s, i) => s === b.steps[i]);
}

export function applyMove(state, move) {
  const ok = move && typeof move === 'object' && legalMovesFull(state).find(m => sameMove(m, move));
  if (!ok) throw new Error(`Ungültiger Zug: ${JSON.stringify(move)}`);
  return applyFull(state, ok);
}

/** Zug aus legalMovesFull ohne Prüfung ausführen (schnell, für die KI). */
export function applyFull(state, ok) {
  const p = state.turn;
  const n = state.n;
  const board = state.board.slice();

  if ('huff' in ok) {
    board[ok.huff] = EMPTY;
    return {
      ...state,
      board,
      huffable: [],
      quiet: 0,
      moves: [...state.moves, { player: p, huff: ok.huff }],
      last: { player: p, huff: ok.huff },
    };
  }

  // Pusten: wer hätte schlagen können? (vor dem Zug ermitteln)
  let huffable = [];
  if (state.rules.capture === 'pusten' && !ok.caps.length) {
    const could = [...new Set(allCaptures(state).map(m => m.from))];
    huffable = could.map(sq => (sq === ok.from ? ok.steps[ok.steps.length - 1] : sq));
  }

  const v = board[ok.from];
  const to = ok.steps[ok.steps.length - 1];
  board[ok.from] = EMPTY;
  for (const c of ok.caps) board[c] = EMPTY;
  let nv = v;
  if (!isKing(v)) {
    const promoteNow = Math.floor(to / n) === promoRow(p, n)
      || (state.rules.promotion === 'weiter' && ok.steps.some(s => Math.floor(s / n) === promoRow(p, n)));
    if (promoteNow) nv = king(p);
  }
  board[to] = nv;

  const quiet = ok.caps.length || !isKing(v) ? 0 : state.quiet + 1;
  const rec = { player: p, from: ok.from, steps: ok.steps.slice(), caps: ok.caps.slice() };
  return {
    ...state,
    board,
    turn: 1 - p,
    quiet,
    huffable,
    moves: [...state.moves, rec],
    last: { ...rec, promoted: nv !== v },
  };
}

// ── Status ────────────────────────────────────────────────────────

export function countPieces(board) {
  const c = [{ men: 0, kings: 0 }, { men: 0, kings: 0 }];
  for (const v of board) if (v) c[owner(v)][isKing(v) ? 'kings' : 'men']++;
  return c;
}

export function status(state) {
  const scores = countPieces(state.board).map(x => x.men + x.kings);
  const lim = state.rules.drawAfter;
  if (lim > 0 && state.quiet >= lim * 2) {
    return { over: true, winner: null, scores, turn: null, reason: 'remis' };
  }
  if (normalMoves(state).length === 0) {
    const reason = scores[state.turn] === 0 ? 'keine-steine' : 'blockiert';
    return { over: true, winner: 1 - state.turn, scores, turn: null, reason };
  }
  return { over: false, winner: null, scores, turn: state.turn, reason: null };
}

/** Dame hat keine versteckten Infos: die Sicht ist eine Kopie plus "me". */
export function view(state, playerIndex) {
  return {
    ...state,
    board: state.board.slice(),
    huffable: state.huffable.slice(),
    moves: state.moves.slice(),
    me: playerIndex,
  };
}

/** Feld aus Notation (z. B. "a1" unten links aus Sicht von Blau) – für Tests. */
export function sq(n, name) {
  const c = name.charCodeAt(0) - 97;
  const r = n - parseInt(name.slice(1), 10);
  return r * n + c;
}
