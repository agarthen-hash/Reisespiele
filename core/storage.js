// ── Speicher ──────────────────────────────────────────────────────
// Dünner Wrapper um localStorage. Alles in try/catch, weil Safari (privates
// Surfen, volle Quote, Richtlinien) jederzeit werfen kann. Fällt localStorage
// aus, läuft die App mit einem Speicher im Arbeitsspeicher weiter und meldet
// das über lastError / persistent.

const PREFIX = 'reisespiel.';

function memoryBackend() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
  };
}

function probe(backend) {
  try {
    const k = PREFIX + '__probe';
    backend.setItem(k, '1');
    const ok = backend.getItem(k) === '1';
    backend.removeItem(k);
    return ok;
  } catch (e) {
    return false;
  }
}

/**
 * Speicher anlegen. Ohne Argument wird localStorage genommen (falls nutzbar),
 * in Tests kann ein eigenes Backend mit getItem/setItem/removeItem übergeben werden.
 */
export function createStorage(backend) {
  let be = backend;
  if (!be) {
    try { be = globalThis.localStorage; } catch (e) { be = null; }
  }
  const persistent = !!be && probe(be);
  if (!persistent) be = memoryBackend();

  const api = {
    persistent,
    lastError: null,

    /** Wert lesen (JSON). Bei fehlendem oder kaputtem Eintrag: fallback. */
    load(key, fallback = null) {
      try {
        const raw = be.getItem(PREFIX + key);
        if (raw == null) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        api.lastError = e;
        return fallback;
      }
    },

    /** Wert schreiben und zurücklesen. Liefert true, wenn er wirklich drin ist. */
    save(key, value) {
      try {
        const raw = JSON.stringify(value);
        be.setItem(PREFIX + key, raw);
        const ok = be.getItem(PREFIX + key) === raw;
        if (!ok) throw new Error('Gespeicherter Wert stimmt nicht');
        api.lastError = null;
        return true;
      } catch (e) {
        api.lastError = e;
        return false;
      }
    },

    remove(key) {
      try { be.removeItem(PREFIX + key); return true; } catch (e) { api.lastError = e; return false; }
    },
  };
  return api;
}
