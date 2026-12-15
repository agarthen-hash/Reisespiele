// ── Gemeinsame UI-Bausteine ───────────────────────────────────────
// Kleine DOM-Helfer, Icons, Sheet (Modal), Toast, Segmented Control und der
// Regeldialog, der sich aus dem rules.js-Schema eines Spiels selbst baut.
// Kein Framework: h() baut Elemente, Render-Funktionen bauen ganze Bereiche neu.

import { isFieldVisible, valueLabel } from './profiles.js';

// ── DOM-Helfer ───────────────────────────────────────────────────

/** h('button.primary', { onclick }, 'Text', kind...) */
export function h(tag, attrs, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
      else if (k === 'html') el.innerHTML = v;      // nur für feste, eigene Inhalte (Icons)
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// ── Icons (eigene Pfade, 24er Raster) ─────────────────────────────

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  restart: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  rules: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M5 20h14"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'ic');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name] || '';
  return svg;
}

export function iconButton(name, label, onclick) {
  return h('button.icon-btn', { type: 'button', 'aria-label': label, title: label, onclick }, icon(name));
}

// ── Toast ────────────────────────────────────────────────────────

let toastTimer = null;
export function toast(text, kind = 'info') {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  clearTimeout(toastTimer);
  const t = h('div.toast', { class: kind, role: 'status' }, text);
  document.body.append(t);
  toastTimer = setTimeout(() => t.remove(), 2800);
}

// ── Sheet (Modal von unten) ──────────────────────────────────────

/**
 * Öffnet ein Sheet. render(api) liefert den Inhalt neu, api.rerender() baut ihn
 * neu auf, api.close() schließt. Escape und Tippen daneben schließen ebenfalls.
 */
export function openSheet({ title, render, foot, onClose }) {
  const head = h('div.sheet-head');
  const body = h('div.sheet-body');
  const footEl = h('div.sheet-foot');
  const sheet = h('div.sheet', { role: 'dialog', 'aria-modal': 'true' }, head, body, footEl);
  const overlay = h('div.overlay', null, sheet);
  let closed = false;

  const api = {
    close() {
      if (closed) return;
      closed = true;
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      if (onClose) onClose();
    },
    rerender() {
      const t = typeof title === 'function' ? title() : title;
      head.replaceChildren(h('h2', null, t), iconButton('close', 'Schließen', api.close));
      const scroll = body.scrollTop;
      body.replaceChildren(...[].concat(render(api)).filter(Boolean));
      body.scrollTop = scroll;
      const f = foot ? foot(api) : null;
      footEl.replaceChildren(...[].concat(f || []).filter(Boolean));
      footEl.hidden = !f;
    },
    body,
  };
  function onKey(e) { if (e.key === 'Escape') api.close(); }
  overlay.addEventListener('click', e => { if (e.target === overlay) api.close(); });
  document.addEventListener('keydown', onKey);
  api.rerender();
  document.body.append(overlay);
  return api;
}

// ── Eingabe-Bausteine ────────────────────────────────────────────

/** Segmented Control. options: [{ value, label }] */
export function segmented(options, value, onChange, { disabled = false, label } = {}) {
  return h('div.seg', { role: 'group', 'aria-label': label },
    options.map(o => h('button.seg-btn', {
      type: 'button',
      'aria-pressed': String(o.value === value),
      'data-value': String(o.value),
      disabled,
      onclick: () => { if (o.value !== value) onChange(o.value); },
    }, o.label)));
}

export function toggle(checked, onChange, { disabled = false, label } = {}) {
  return h('button.toggle', {
    type: 'button', role: 'switch', 'aria-checked': String(!!checked), 'aria-label': label, disabled,
    onclick: () => onChange(!checked),
  });
}

export function stepper(value, { min, max, disabled = false, label }, onChange) {
  return h('div.stepper', { role: 'group', 'aria-label': label },
    h('button.small', { type: 'button', 'aria-label': 'weniger', disabled: disabled || (min != null && value <= min), onclick: () => onChange(value - 1) }, '−'),
    h('output', null, String(value)),
    h('button.small', { type: 'button', 'aria-label': 'mehr', disabled: disabled || (max != null && value >= max), onclick: () => onChange(value + 1) }, '+'));
}

/**
 * Ein Formularfeld aus einem Schema-Eintrag. Wird für jedes Spiel automatisch
 * gebaut: bool → Schalter, int → Stepper, choice → Segmente (bis 4) oder Liste.
 */
export function schemaField(field, value, onChange, { readOnly = false } = {}) {
  const labelBox = h('div.grow', null, field.label, field.hint ? h('span.hint', null, field.hint) : null);
  const common = { disabled: readOnly, label: field.label };
  if (field.type === 'bool') {
    return h('div.row', { 'data-key': field.key }, labelBox, toggle(value, onChange, common));
  }
  if (field.type === 'int') {
    return h('div.row', { 'data-key': field.key }, labelBox, stepper(value, { ...common, min: field.min, max: field.max }, onChange));
  }
  if (field.type === 'choice') {
    if (field.options.length <= 4) {
      return h('div.row.stack', { 'data-key': field.key }, labelBox, segmented(field.options, value, onChange, common));
    }
    const sel = h('select.field-input', {
      disabled: readOnly, 'aria-label': field.label,
      onchange: e => {
        const o = field.options[Number(e.target.value)];
        if (o) onChange(o.value);
      },
    }, field.options.map((o, i) => h('option', { value: String(i), selected: o.value === value }, o.label)));
    return h('div.row.stack', { 'data-key': field.key }, labelBox, sel);
  }
  return h('div.row', null, labelBox, valueLabel(field, value));
}

/** Alle sichtbaren Felder eines Schemas als Liste. */
export function rulesForm(schema, rules, onChange, opts) {
  return h('div.list', null,
    schema.filter(f => isFieldVisible(f, rules))
      .map(f => schemaField(f, rules[f.key], v => onChange({ ...rules, [f.key]: v }), opts)));
}

// ── Datei-Helfer ─────────────────────────────────────────────────

export function downloadText(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function pickTextFile(accept = '.json,application/json,text/plain') {
  return new Promise(resolve => {
    const input = h('input', { type: 'file', accept, style: 'display:none' });
    input.addEventListener('change', async () => {
      const f = input.files && input.files[0];
      input.remove();
      resolve(f ? await f.text() : null);
    });
    document.body.append(input);
    input.click();
  });
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    return false;
  }
}

// ── Regeldialog ──────────────────────────────────────────────────

/**
 * Regeldialog für ein Spiel. Presets sind schreibgeschützt (Duplizieren zum
 * Anpassen), eigene Profile werden bei jeder Änderung sofort gespeichert.
 * profiles: Objekt aus createProfiles(), onChange(): Aufrufer neu zeichnen.
 */
export function openRulesDialog({ game, profiles, profileId, onChange }) {
  let id = profileId;
  let confirmDelete = false;
  const schema = game.rules.schema;

  const changed = () => { if (onChange) onChange(id); };
  const checkSave = () => { if (!profiles.saveOk) toast('Speichern hat nicht geklappt. Änderung gilt nur bis zum Schließen.', 'error'); };

  return openSheet({
    title: () => `Regeln: ${game.title}`,
    render: api => {
      const p = profiles.get(id) || profiles.active(game.id);
      id = p.id;
      const parts = [];

      // Profilauswahl
      parts.push(h('div', null,
        h('div.section-title', null, 'Regelprofil'),
        h('div.list', { role: 'radiogroup' }, profiles.list(game.id).map(q =>
          h('button.row-btn', {
            type: 'button', role: 'radio', 'aria-checked': String(q.id === id), 'data-profile': q.id,
            onclick: () => { id = q.id; confirmDelete = false; profiles.setActive(game.id, id); checkSave(); changed(); api.rerender(); },
          },
          h('span.radio'), h('span.grow', null, q.name), q.preset ? h('span.chip', null, icon('lock'), ' fest') : null)))));

      // Name (nur eigene Profile)
      if (!p.preset) {
        const nameInput = h('input.field-input', {
          type: 'text', value: p.name, maxlength: '40', 'aria-label': 'Name des Profils', enterkeyhint: 'done',
        });
        const commit = () => {
          const n = nameInput.value.trim();
          if (n === p.name) return;
          try { profiles.update(id, { name: n }); checkSave(); changed(); api.rerender(); }
          catch (e) { toast(e.message, 'error'); nameInput.value = p.name; }
        };
        nameInput.addEventListener('change', commit);
        nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') nameInput.blur(); });
        parts.push(h('div', null, h('div.section-title', null, 'Name'), nameInput));
      }

      // Optionen
      parts.push(h('div', null,
        h('div.section-title', null, 'Optionen'),
        p.preset ? h('p.meta', { style: 'margin-bottom:8px' }, 'Dieses Profil ist fest. Zum Ändern erst duplizieren.') : null,
        rulesForm(schema, p.rules, rules => {
          profiles.update(id, { rules });
          checkSave();
          changed();
          api.rerender();
        }, { readOnly: p.preset })));

      // Aktionen am Profil
      const actions = [
        h('button', {
          type: 'button',
          onclick: () => {
            const np = profiles.duplicate(id);
            id = np.id;
            profiles.setActive(game.id, id);
            checkSave();
            changed();
            api.rerender();
            toast(`"${np.name}" angelegt`, 'ok');
          },
        }, icon('copy'), p.preset ? 'Duplizieren und anpassen' : 'Duplizieren'),
      ];
      if (!p.preset) {
        actions.push(h('button.danger', {
          type: 'button',
          onclick: () => {
            if (!confirmDelete) { confirmDelete = true; api.rerender(); return; }
            const name = p.name;
            profiles.remove(id);
            id = profiles.active(game.id).id;
            confirmDelete = false;
            checkSave();
            changed();
            api.rerender();
            toast(`"${name}" gelöscht`, 'ok');
          },
        }, icon('trash'), confirmDelete ? 'Wirklich löschen?' : 'Löschen'));
      }
      parts.push(h('div.btn-row', null, actions));

      // Tauschen zwischen Geräten
      parts.push(h('div', null,
        h('div.section-title', null, 'Eigene Profile tauschen'),
        h('div.btn-row', null,
          h('button', {
            type: 'button',
            onclick: () => exportProfiles(game, profiles),
          }, icon('download'), 'Exportieren'),
          h('button', {
            type: 'button',
            onclick: async () => {
              const text = await pickTextFile();
              if (text != null) { importProfiles(profiles, text); changed(); api.rerender(); }
            },
          }, icon('upload'), 'Datei importieren'),
          h('button', {
            type: 'button',
            onclick: () => openPasteSheet(profiles, () => { changed(); api.rerender(); }),
          }, 'Text einfügen')),
        h('p.meta', { style: 'margin-top:8px' }, 'Export enthält nur eigene Profile. Am iPhone: Datei in "Dateien" sichern oder per AirDrop schicken.')));

      return parts;
    },
    foot: api => h('button.primary.wide', { type: 'button', onclick: api.close }, 'Fertig'),
  });
}

function exportProfiles(game, profiles) {
  const own = profiles.list(game.id).filter(p => !p.preset);
  if (!own.length) { toast('Noch keine eigenen Profile. Erst ein Preset duplizieren.'); return; }
  const text = profiles.exportJSON(game.id);
  downloadText(`reisespiel-regeln-${game.id}.json`, text);
  copyText(text).then(ok => toast(ok ? 'Exportiert und in die Zwischenablage kopiert' : 'Exportiert', 'ok'));
}

function importProfiles(profiles, text) {
  try {
    const res = profiles.importJSON(text);
    const parts = [];
    if (res.added.length) parts.push(`${res.added.length} neu: ${res.added.join(', ')}`);
    if (res.skipped.length) parts.push(`${res.skipped.length} übersprungen (${res.skipped.map(s => `${s.name}: ${s.reason}`).join('; ')})`);
    if (res.warnings.length) parts.push(`${res.warnings.length} Werte auf Standard gesetzt`);
    toast(parts.join(' · ') || 'Nichts zu importieren', res.added.length ? 'ok' : 'info');
    return true;
  } catch (e) {
    toast(e.message, 'error');
    return false;
  }
}

function openPasteSheet(profiles, done) {
  const ta = h('textarea.field-input', { placeholder: 'Exportierten Text hier einfügen', 'aria-label': 'Profil-Text' });
  openSheet({
    title: 'Profile aus Text',
    render: () => [ta],
    foot: api => h('button.primary.wide', {
      type: 'button',
      onclick: () => { if (importProfiles(profiles, ta.value)) { api.close(); done(); } },
    }, 'Importieren'),
  });
}
