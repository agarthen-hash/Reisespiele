// ── Zufall mit Seed ───────────────────────────────────────────────
// Alle Spiele holen ihren Zufall nur von hier. Gleicher Seed = gleicher Ablauf,
// damit Tests und Replays reproduzierbar sind.
//
// Zwei Arten der Nutzung:
//  1. Rein funktional (für Engines, Zustand bleibt im Spielzustand):
//       const [wert, naechsterZustand] = rngNext(zustand)
//  2. Bequem mit Objekt (für KI und Tests):
//       const rng = makeRng(seed); rng.int(6)
//
// Algorithmus: mulberry32 (32 Bit, schnell, gut genug für Spiele).

/** Seed aus Zahl oder Text in eine 32-Bit-Zahl wandeln. */
export function seedFrom(input) {
  if (typeof input === 'number' && Number.isFinite(input)) return input >>> 0;
  const s = String(input ?? '');
  let h = 2166136261 >>> 0; // FNV-1a
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Nächste Zufallszahl in [0, 1) plus neuer Zustand. Mutiert nichts. */
export function rngNext(state) {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, s];
}

/** Ganze Zahl in [0, n) plus neuer Zustand. */
export function rngInt(state, n) {
  if (!(n > 0)) throw new Error('rngInt: n muss > 0 sein');
  const [v, s] = rngNext(state);
  return [Math.floor(v * n), s];
}

/** Gemischte Kopie (Fisher-Yates) plus neuer Zustand. Original bleibt unverändert. */
export function rngShuffle(state, arr) {
  const out = arr.slice();
  let s = state;
  for (let i = out.length - 1; i > 0; i--) {
    let j;
    [j, s] = rngInt(s, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return [out, s];
}

/** Bequemes Objekt mit eigenem, internem Zustand. */
export function makeRng(seed) {
  let state = seedFrom(seed);
  return {
    next() { const [v, s] = rngNext(state); state = s; return v; },
    int(n) { const [v, s] = rngInt(state, n); state = s; return v; },
    pick(arr) { return arr[this.int(arr.length)]; },
    shuffle(arr) { const [v, s] = rngShuffle(state, arr); state = s; return v; },
    get state() { return state; },
  };
}

/**
 * Frischer Seed für ein neues Spiel. Einzige Stelle, die echten Zufall holt.
 * Nur die App ruft das auf, nie eine Engine.
 */
export function newSeed() {
  try {
    const a = new Uint32Array(1);
    globalThis.crypto.getRandomValues(a);
    return a[0] >>> 0;
  } catch (e) {
    return (Math.random() * 4294967296) >>> 0;
  }
}
