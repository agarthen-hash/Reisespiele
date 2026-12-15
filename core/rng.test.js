import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedFrom, rngNext, rngInt, rngShuffle, makeRng } from './rng.js';

test('gleicher Seed, gleiche Folge', () => {
  const a = makeRng(42), b = makeRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test('verschiedene Seeds, verschiedene Folgen', () => {
  const a = makeRng(1), b = makeRng(2);
  const fa = Array.from({ length: 5 }, () => a.next());
  const fb = Array.from({ length: 5 }, () => b.next());
  assert.notDeepEqual(fa, fb);
});

test('Text-Seeds sind stabil', () => {
  assert.equal(seedFrom('Lina'), seedFrom('Lina'));
  assert.notEqual(seedFrom('Lina'), seedFrom('lina'));
});

test('rngNext liefert Werte in [0,1) und verändert nichts', () => {
  let s = 123;
  for (let i = 0; i < 1000; i++) {
    const [v, n] = rngNext(s);
    assert.ok(v >= 0 && v < 1);
    s = n;
  }
});

test('rngInt ist grob gleichverteilt', () => {
  let s = seedFrom('wuerfel');
  const count = Array(6).fill(0);
  for (let i = 0; i < 6000; i++) { let v; [v, s] = rngInt(s, 6); count[v]++; }
  for (const c of count) assert.ok(c > 850 && c < 1150, `Verteilung schief: ${count}`);
});

test('rngShuffle mischt, lässt Original unverändert und ist reproduzierbar', () => {
  const arr = [1, 2, 3, 4, 5, 6, 7, 8];
  const [a] = rngShuffle(7, arr);
  const [b] = rngShuffle(7, arr);
  assert.deepEqual(arr, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(a, b);
  assert.deepEqual([...a].sort(), arr);
});
