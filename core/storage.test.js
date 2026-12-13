import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStorage } from './storage.js';

function fakeBackend() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m };
}

test('speichert und liest JSON zurück', () => {
  const be = fakeBackend();
  const s = createStorage(be);
  assert.equal(s.persistent, true);
  assert.equal(s.save('x', { a: 1 }), true);
  assert.deepEqual(s.load('x'), { a: 1 });
  assert.ok(be.m.has('reisespiel.x'));
});

test('kaputter Eintrag liefert Fallback', () => {
  const be = fakeBackend();
  be.setItem('reisespiel.x', '{kaputt');
  const s = createStorage(be);
  assert.deepEqual(s.load('x', 'leer'), 'leer');
});

test('werfendes Backend: App läuft im Arbeitsspeicher weiter', () => {
  const bad = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); }, removeItem() {} };
  const s = createStorage(bad);
  assert.equal(s.persistent, false);
  assert.equal(s.save('x', 5), true);
  assert.equal(s.load('x'), 5);
});

test('Quote voll beim Schreiben: save liefert false', () => {
  const be = fakeBackend();
  const s = createStorage(be);
  be.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.equal(s.save('x', 1), false);
  assert.ok(s.lastError);
});

test('ohne localStorage (Node): Speicher im Arbeitsspeicher', () => {
  const s = createStorage();
  assert.equal(s.persistent, false);
  s.save('y', [1, 2]);
  assert.deepEqual(s.load('y'), [1, 2]);
});
