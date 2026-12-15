// ── Partie-Verwaltung ─────────────────────────────────────────────
// Rein funktional und für alle Spiele gleich: hält die Zugfolge, erlaubt
// Rückgängig und lässt sich als kleines JSON speichern (Weiterspielen nach
// dem Schließen der App). Gespeichert werden nur Startwerte und Züge,
// der Zustand wird beim Laden nachgespielt.
//
// game = { id, engine: { createGame, applyMove, status, ... } }

export function startMatch(game, rules, players, seed, extra = {}) {
  const s0 = game.engine.createGame(rules, players, seed);
  return { gameId: game.id, rules, players, seed, moves: [], states: [s0], ...extra };
}

export function currentState(m) {
  return m.states[m.states.length - 1];
}

/** Index des Spielers am Zug oder null, wenn die Partie vorbei ist. */
export function currentPlayer(game, m) {
  const st = game.engine.status(currentState(m));
  return st.over ? null : st.turn;
}

export function playMove(game, m, move) {
  const next = game.engine.applyMove(currentState(m), move);
  return { ...m, moves: [...m.moves, move], states: [...m.states, next] };
}

/**
 * Zurück bis vor den letzten Zug eines Menschen (Züge des Computers dazwischen
 * werden mit zurückgenommen). Liefert null, wenn es nichts zurückzunehmen gibt.
 */
export function undoMove(game, m) {
  const isHuman = st => {
    const s = game.engine.status(st);
    return !s.over && m.players[s.turn] && m.players[s.turn].type === 'human';
  };
  for (let n = m.states.length - 2; n >= 0; n--) {
    if (isHuman(m.states[n])) {
      return { ...m, moves: m.moves.slice(0, n), states: m.states.slice(0, n + 1) };
    }
  }
  return null;
}

export function canUndo(game, m) {
  return undoMove(game, m) !== null;
}

/** Speicherbares Objekt (ohne Zustände). */
export function toSaved(m) {
  const { states, ...rest } = m;
  return rest;
}

/** Aus gespeicherter Form nachspielen. Liefert null, wenn das nicht mehr klappt. */
export function restoreMatch(game, saved) {
  try {
    if (!saved || saved.gameId !== game.id || !Array.isArray(saved.moves)) return null;
    const { moves, ...rest } = saved;
    let m = startMatch(game, saved.rules, saved.players, saved.seed, {});
    m = { ...rest, moves: [], states: m.states };
    for (const mv of moves) m = playMove(game, m, mv);
    return m;
  } catch (e) {
    return null;
  }
}
