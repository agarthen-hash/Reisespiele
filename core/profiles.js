// ── Regelprofile ──────────────────────────────────────────────────
// Ein Profil ist { id, game, name, rules }. Presets liefert jedes Spiel in
// seiner rules.js selbst mit (mindestens "Offiziell"), sie sind schreibgeschützt.
// Eigene Profile entstehen durch Duplizieren, liegen im Speicher und lassen sich
// als JSON exportieren und importieren (Tausch zwischen PC und iPhone).
//
// Schema-Format (in games/<spiel>/rules.js):
//   { key, label, type: 'bool' | 'int' | 'choice', default, hint?,
//     min?, max?            (int)
//     options?: [{ value, label }]   (choice)
//     showIf?: { key, equals } | { key, in: [...] } }   (nur sichtbar, wenn ...)

export const EXPORT_FORMAT = 'reisespiel-profile';
export const EXPORT_VERSION = 1;
const STORE_KEY = 'profile.v1';

// ── Schema-Helfer (rein, ohne Speicher) ─────────────────────────────

function fieldValid(field, v) {
  switch (field.type) {
    case 'bool': return typeof v === 'boolean';
    case 'int':
      return Number.isInteger(v)
        && (field.min == null || v >= field.min)
        && (field.max == null || v <= field.max);
    case 'choice': return field.options.some(o => o.value === v);
    default: return false;
  }
}

/** Defaults aus dem Schema. */
export function defaultRules(schema) {
  const r = {};
  for (const f of schema) r[f.key] = f.default;
  return r;
}

/**
 * Regeln gegen das Schema glätten: fehlende oder ungültige Werte bekommen den
 * Default, Zahlen werden in den Bereich geklemmt, unbekannte Schlüssel fliegen raus.
 * Damit laufen auch alte Profile weiter, wenn ein Spiel neue Optionen bekommt.
 */
export function normalizeRules(schema, rules) {
  const src = rules && typeof rules === 'object' ? rules : {};
  const out = {};
  for (const f of schema) {
    let v = src[f.key];
    if (f.type === 'int' && typeof v === 'number' && Number.isFinite(v)) {
      v = Math.round(v);
      if (f.min != null) v = Math.max(f.min, v);
      if (f.max != null) v = Math.min(f.max, v);
    }
    out[f.key] = fieldValid(f, v) ? v : f.default;
  }
  return out;
}

/** Liste der Abweichungen (für Import-Meldungen). Leer = alles sauber. */
export function validateRules(schema, rules) {
  const errs = [];
  const src = rules && typeof rules === 'object' ? rules : {};
  for (const f of schema) {
    if (!(f.key in src)) errs.push(`${f.key}: fehlt, Standard wird genommen`);
    else if (!fieldValid(f, src[f.key])) errs.push(`${f.key}: ungültiger Wert ${JSON.stringify(src[f.key])}`);
  }
  for (const k of Object.keys(src)) {
    if (!schema.some(f => f.key === k)) errs.push(`${k}: unbekannte Option, wird ignoriert`);
  }
  return errs;
}

/** Ist ein Feld bei diesen Regeln sichtbar (showIf)? */
export function isFieldVisible(field, rules) {
  const c = field.showIf;
  if (!c) return true;
  const v = rules[c.key];
  if ('equals' in c) return v === c.equals;
  if (Array.isArray(c.in)) return c.in.includes(v);
  return true;
}

/** Prüft ein Schema beim Start auf Tippfehler. Wirft bei Fehlern. */
export function checkSchema(gameId, schema, presets) {
  const keys = new Set();
  for (const f of schema) {
    if (!f.key || keys.has(f.key)) throw new Error(`${gameId}: Schlüssel fehlt oder doppelt: ${f.key}`);
    keys.add(f.key);
    if (!['bool', 'int', 'choice'].includes(f.type)) throw new Error(`${gameId}.${f.key}: unbekannter Typ ${f.type}`);
    if (f.type === 'choice' && !(Array.isArray(f.options) && f.options.length >= 2)) throw new Error(`${gameId}.${f.key}: choice braucht options`);
    if (!fieldValid(f, f.default)) throw new Error(`${gameId}.${f.key}: Default passt nicht zum Typ`);
  }
  for (const f of schema) {
    if (f.showIf && !keys.has(f.showIf.key)) throw new Error(`${gameId}.${f.key}: showIf zeigt auf unbekannten Schlüssel`);
  }
  if (!presets || !presets.length) throw new Error(`${gameId}: mindestens ein Preset nötig`);
  for (const p of presets) {
    const errs = validateRules(schema, { ...defaultRules(schema), ...p.rules });
    if (errs.length) throw new Error(`${gameId}: Preset ${p.name}: ${errs.join('; ')}`);
  }
}

// ── Profil-Speicher ───────────────────────────────────────────────

/**
 * games: { [gameId]: { title, rules: { schema, presets } } }
 * storage: Objekt aus createStorage()
 */
export function createProfiles({ storage, games }) {
  let counter = 0;
  const data = load();

  function load() {
    const d = storage.load(STORE_KEY, null);
    const out = { custom: [], active: {} };
    if (d && Array.isArray(d.custom)) {
      for (const p of d.custom) {
        const g = games[p && p.game];
        if (!g || typeof p.id !== 'string' || typeof p.name !== 'string') continue;
        out.custom.push({ id: p.id, game: p.game, name: p.name, rules: normalizeRules(g.rules.schema, p.rules) });
      }
    }
    if (d && d.active && typeof d.active === 'object') out.active = { ...d.active };
    return out;
  }

  function persist() { return storage.save(STORE_KEY, data); }

  function schemaOf(game) {
    const g = games[game];
    if (!g) throw new Error(`Unbekanntes Spiel: ${game}`);
    return g.rules.schema;
  }

  function presetsOf(game) {
    const g = games[game];
    return g.rules.presets.map(p => ({
      id: `${game}:preset:${p.id}`,
      game,
      name: p.name,
      preset: true,
      rules: normalizeRules(g.rules.schema, { ...defaultRules(g.rules.schema), ...p.rules }),
    }));
  }

  function list(game) {
    return [...presetsOf(game), ...data.custom.filter(p => p.game === game).map(p => ({ ...p, preset: false }))];
  }

  function get(id) {
    const game = String(id).split(':')[0];
    if (!games[game]) return null;
    return list(game).find(p => p.id === id) || null;
  }

  function nameTaken(game, name, exceptId) {
    const n = name.trim().toLowerCase();
    return list(game).some(p => p.id !== exceptId && p.name.trim().toLowerCase() === n);
  }

  function uniqueName(game, base, exceptId) {
    const b = (base || 'Eigene Regeln').trim() || 'Eigene Regeln';
    if (!nameTaken(game, b, exceptId)) return b;
    for (let i = 2; ; i++) {
      const n = `${b} (${i})`;
      if (!nameTaken(game, n, exceptId)) return n;
    }
  }

  function newId(game) {
    counter++;
    return `${game}:${Date.now().toString(36)}${counter.toString(36)}`;
  }

  function addCustom(game, name, rules) {
    const p = { id: newId(game), game, name: uniqueName(game, name), rules: normalizeRules(schemaOf(game), rules) };
    data.custom.push(p);
    return p;
  }

  return {
    /** true, wenn der letzte Schreibvorgang geklappt hat. */
    get saveOk() { return !storage.lastError; },
    persistent: storage.persistent,
    list,
    get,
    uniqueName,

    active(game) {
      const id = data.active[game];
      return (id && get(id)) || list(game)[0];
    },

    setActive(game, id) {
      if (!get(id)) throw new Error(`Profil nicht gefunden: ${id}`);
      data.active[game] = id;
      return persist();
    },

    /** Kopie als eigenes Profil anlegen. Liefert das neue Profil. */
    duplicate(id, name) {
      const src = get(id);
      if (!src) throw new Error(`Profil nicht gefunden: ${id}`);
      const p = addCustom(src.game, name || `${src.name} (Kopie)`, src.rules);
      persist();
      return { ...p, preset: false };
    },

    /** Eigenes Profil ändern (Name und/oder Regeln). Presets sind gesperrt. */
    update(id, changes) {
      const p = data.custom.find(x => x.id === id);
      if (!p) throw new Error('Presets können nicht geändert werden, bitte erst duplizieren');
      if (changes.name != null) {
        const n = String(changes.name).trim();
        if (!n) throw new Error('Name darf nicht leer sein');
        if (nameTaken(p.game, n, p.id)) throw new Error(`Name "${n}" gibt es schon`);
        p.name = n;
      }
      if (changes.rules) p.rules = normalizeRules(schemaOf(p.game), changes.rules);
      persist();
      return { ...p, preset: false };
    },

    remove(id) {
      const i = data.custom.findIndex(x => x.id === id);
      if (i < 0) throw new Error('Presets können nicht gelöscht werden');
      const [p] = data.custom.splice(i, 1);
      if (data.active[p.game] === id) delete data.active[p.game];
      return persist();
    },

    /** Eigene Profile als JSON-Text. Ohne game: alle Spiele. */
    exportJSON(game) {
      const profiles = data.custom
        .filter(p => !game || p.game === game)
        .map(p => ({ game: p.game, name: p.name, rules: p.rules }));
      return JSON.stringify({ format: EXPORT_FORMAT, version: EXPORT_VERSION, profiles }, null, 2);
    },

    /**
     * JSON-Text einlesen. Doppelte Namen bekommen " (2)" usw., identische
     * Profile (gleicher Name, gleiche Regeln) werden übersprungen.
     * Liefert { added: [name], skipped: [{ name, reason }], warnings: [text] }.
     */
    importJSON(text) {
      let d;
      try { d = JSON.parse(text); } catch (e) { throw new Error('Keine gültige JSON-Datei'); }
      if (!d || d.format !== EXPORT_FORMAT || !Array.isArray(d.profiles)) {
        throw new Error('Das ist keine Regelprofil-Datei vom Reisespiel');
      }
      if (d.version > EXPORT_VERSION) throw new Error('Datei stammt von einer neueren Version, bitte App aktualisieren');
      const res = { added: [], skipped: [], warnings: [] };
      for (const raw of d.profiles) {
        const name = raw && typeof raw.name === 'string' ? raw.name.trim() : '';
        const game = raw && raw.game;
        if (!games[game]) { res.skipped.push({ name: name || '?', reason: `unbekanntes Spiel "${game}"` }); continue; }
        if (!name) { res.skipped.push({ name: '?', reason: 'Name fehlt' }); continue; }
        const schema = schemaOf(game);
        const rules = normalizeRules(schema, raw.rules);
        const same = list(game).find(p => p.name.trim().toLowerCase() === name.toLowerCase());
        if (same && JSON.stringify(same.rules) === JSON.stringify(rules)) {
          res.skipped.push({ name, reason: 'schon vorhanden' });
          continue;
        }
        for (const w of validateRules(schema, raw.rules)) res.warnings.push(`${name}: ${w}`);
        const p = addCustom(game, name, rules);
        res.added.push(p.name);
      }
      persist();
      return res;
    },
  };
}

/** Kurzfassung für die Anzeige, z. B. "Wer fängt an: Kreuz · Verkehrt herum: aus". */
export function rulesSummary(schema, rules) {
  return schema
    .filter(f => isFieldVisible(f, rules))
    .map(f => `${f.label}: ${valueLabel(f, rules[f.key])}`);
}

export function valueLabel(field, v) {
  if (field.type === 'bool') return v ? 'an' : 'aus';
  if (field.type === 'choice') {
    const o = field.options.find(x => x.value === v);
    return o ? o.label : String(v);
  }
  return String(v);
}
