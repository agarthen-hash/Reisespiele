import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStorage } from './storage.js';
import {
  createProfiles, normalizeRules, validateRules, isFieldVisible, checkSchema, defaultRules, rulesSummary,
} from './profiles.js';

// Testschema mit allen Typen und showIf (wie später bei Uno: scoring/targetPoints)
const schema = [
  { key: 'startCards', label: 'Startkarten', type: 'int', min: 5, max: 10, default: 7 },
  { key: 'stackDraw2', label: '+2 stapeln', type: 'bool', default: false },
  { key: 'scoring', label: 'Wertung', type: 'choice', default: 'single',
    options: [{ value: 'single', label: 'Eine Runde' }, { value: 'points', label: 'Punkte' }] },
  { key: 'targetPoints', label: 'Zielpunkte', type: 'int', min: 100, max: 1000, default: 500, showIf: { key: 'scoring', equals: 'points' } },
];
const presets = [
  { id: 'offiziell', name: 'Offiziell', rules: {} },
  { id: 'oma', name: 'Hausregeln Oma', rules: { stackDraw2: true } },
];
const games = { uno: { title: 'Uno', rules: { schema, presets } } };

function fakeBackend() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
const fresh = (be = fakeBackend()) => createProfiles({ storage: createStorage(be), games });

test('normalizeRules füllt Defaults, klemmt Zahlen, wirft Unbekanntes raus', () => {
  const r = normalizeRules(schema, { startCards: 99, stackDraw2: 'ja', foo: 1, scoring: 'points' });
  assert.deepEqual(r, { startCards: 10, stackDraw2: false, scoring: 'points', targetPoints: 500 });
  assert.equal(normalizeRules(schema, { startCards: 6.6 }).startCards, 7);
  assert.deepEqual(normalizeRules(schema, null), defaultRules(schema));
});

test('validateRules meldet Abweichungen', () => {
  const errs = validateRules(schema, { startCards: 3, foo: 1 });
  assert.ok(errs.some(e => e.startsWith('startCards')));
  assert.ok(errs.some(e => e.startsWith('foo')));
  assert.ok(errs.some(e => e.startsWith('scoring: fehlt')));
  assert.deepEqual(validateRules(schema, defaultRules(schema)), []);
});

test('showIf blendet Felder abhängig vom Wert ein', () => {
  const f = schema[3];
  assert.equal(isFieldVisible(f, { scoring: 'single' }), false);
  assert.equal(isFieldVisible(f, { scoring: 'points' }), true);
  assert.equal(isFieldVisible({ showIf: { key: 'a', in: [1, 2] } }, { a: 2 }), true);
  assert.equal(rulesSummary(schema, defaultRules(schema)).length, 3);
});

test('checkSchema findet Tippfehler', () => {
  assert.doesNotThrow(() => checkSchema('uno', schema, presets));
  assert.throws(() => checkSchema('x', [{ key: 'a', type: 'bool', default: 1 }], presets), /Default/);
  assert.throws(() => checkSchema('x', [{ key: 'a', type: 'text', default: '' }], presets), /Typ/);
  assert.throws(() => checkSchema('x', [{ key: 'a', type: 'bool', default: true, showIf: { key: 'b', equals: 1 } }], presets), /showIf/);
  assert.throws(() => checkSchema('uno', schema, [{ id: 'k', name: 'Kaputt', rules: { startCards: 2 } }]), /Kaputt/);
});

test('Presets sind da und schreibgeschützt', () => {
  const p = fresh();
  const list = p.list('uno');
  assert.deepEqual(list.map(x => x.name), ['Offiziell', 'Hausregeln Oma']);
  assert.ok(list.every(x => x.preset));
  assert.equal(list[1].rules.stackDraw2, true);
  assert.equal(list[1].rules.startCards, 7);
  assert.throws(() => p.update(list[0].id, { name: 'X' }), /Presets/);
  assert.throws(() => p.remove(list[0].id), /Presets/);
  assert.equal(p.active('uno').name, 'Offiziell');
});

test('duplizieren, ändern, umbenennen, löschen und nach Neustart noch da', () => {
  const be = fakeBackend();
  let p = fresh(be);
  const oma = p.list('uno')[1];
  const d = p.duplicate(oma.id);
  assert.equal(d.name, 'Hausregeln Oma (Kopie)');
  assert.equal(d.preset, false);
  p.update(d.id, { rules: { ...d.rules, startCards: 5 }, name: 'Linas Uno' });
  p.setActive('uno', d.id);
  const d2 = p.duplicate(d.id);
  assert.equal(d2.name, 'Linas Uno (Kopie)');
  assert.throws(() => p.update(d2.id, { name: 'linas uno' }), /gibt es schon/);
  assert.throws(() => p.update(d2.id, { name: '  ' }), /leer/);

  p = fresh(be);            // "App neu gestartet"
  const mine = p.get(d.id);
  assert.equal(mine.name, 'Linas Uno');
  assert.equal(mine.rules.startCards, 5);
  assert.equal(p.active('uno').id, d.id);

  p.remove(d.id);
  assert.equal(p.get(d.id), null);
  assert.equal(p.active('uno').name, 'Offiziell');
  assert.equal(p.list('uno').length, 3);
});

test('Export und Import zwischen zwei Geräten', () => {
  const pc = fresh();
  const d = pc.duplicate('uno:preset:oma', 'Familie');
  pc.update(d.id, { rules: { ...d.rules, scoring: 'points', targetPoints: 300 } });
  const json = pc.exportJSON('uno');
  const parsed = JSON.parse(json);
  assert.equal(parsed.format, 'reisespiel-profile');
  assert.equal(parsed.profiles.length, 1);

  const phone = fresh();
  const res = phone.importJSON(json);
  assert.deepEqual(res.added, ['Familie']);
  const imp = phone.list('uno').find(x => x.name === 'Familie');
  assert.equal(imp.rules.targetPoints, 300);

  // zweites Mal: identisch → übersprungen
  const again = phone.importJSON(json);
  assert.equal(again.added.length, 0);
  assert.equal(again.skipped[0].reason, 'schon vorhanden');

  // gleicher Name, andere Regeln → umbenannt
  parsed.profiles[0].rules.targetPoints = 400;
  const third = phone.importJSON(JSON.stringify(parsed));
  assert.deepEqual(third.added, ['Familie (2)']);
});

test('Import ist tolerant bei kaputten Werten, streng bei falschen Dateien', () => {
  const p = fresh();
  const res = p.importJSON(JSON.stringify({
    format: 'reisespiel-profile', version: 1,
    profiles: [
      { game: 'uno', name: 'Alt', rules: { startCards: 50, neu: true } },
      { game: 'schach', name: 'Fremd', rules: {} },
      { game: 'uno', name: '', rules: {} },
    ],
  }));
  assert.deepEqual(res.added, ['Alt']);
  assert.equal(res.skipped.length, 2);
  assert.ok(res.warnings.length >= 2);
  assert.equal(p.list('uno').find(x => x.name === 'Alt').rules.startCards, 10);

  assert.throws(() => p.importJSON('kein json'), /JSON/);
  assert.throws(() => p.importJSON('{"a":1}'), /keine Regelprofil-Datei/);
  assert.throws(() => p.importJSON(JSON.stringify({ format: 'reisespiel-profile', version: 99, profiles: [] })), /neueren/);
});

test('alte gespeicherte Profile bekommen neue Optionen per Default', () => {
  const be = fakeBackend();
  be.setItem('reisespiel.profile.v1', JSON.stringify({
    custom: [{ id: 'uno:alt1', game: 'uno', name: 'Alt', rules: { startCards: 8 } },
      { id: 'weg:1', game: 'gibtsnicht', name: 'X', rules: {} }],
    active: { uno: 'uno:alt1' },
  }));
  const p = fresh(be);
  const alt = p.get('uno:alt1');
  assert.deepEqual(alt.rules, { startCards: 8, stackDraw2: false, scoring: 'single', targetPoints: 500 });
  assert.equal(p.list('uno').length, 3);
});
