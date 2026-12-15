import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bundle } from './bundle.js';
import { build } from './build.js';

function tmpProject(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-bundle-'));
  for (const [f, c] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), c);
  }
  return dir;
}

test('Bundler: Imports, Umbenennung, Namensraum, Reihenfolge', () => {
  const dir = tmpProject({
    'a.js': "export const A = 1;\nexport function twice(x) { return x * 2; }\nconst intern = 3;\nexport { intern as drei };",
    'b.js': "import { A, twice as t } from './a.js';\nexport const B = t(A) + 1;",
    'main.js': "import * as a from './a.js';\nimport { B } from './b.js';\nglobalThis.__out = [a.A, a.drei, B];",
  });
  const js = bundle(path.join(dir, 'main.js'), dir);
  new Function(js)();
  assert.deepEqual(globalThis.__out, [1, 3, 3]);
  delete globalThis.__out;
});

test('Bundler: verbotene Formen brechen mit Meldung ab', () => {
  const d1 = tmpProject({ 'main.js': 'export default 1;' });
  assert.throws(() => bundle(path.join(d1, 'main.js'), d1), /nicht unterstützt/);
  const d2 = tmpProject({ 'main.js': "import { x } from './b.js';", 'b.js': "import { y } from './main.js';\nexport const x = 1;" });
  assert.throws(() => bundle(path.join(d2, 'main.js'), d2), /Kreisbezug/);
});

test('Build erzeugt Einzeldatei und Web-Ordner', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-dist-'));
  const r = build({ outDir: out, quiet: true });
  const html = fs.readFileSync(path.join(out, r.singleName), 'utf8');
  assert.match(r.singleName, /^reisespiel_v\d+\.\d{2}\.html$/);
  assert.ok(html.includes(`<title>Reisespiel v${r.version}</title>`));
  assert.ok(!html.includes('{{'), 'Platzhalter übrig');
  assert.ok(!html.includes('manifest.webmanifest'), 'Einzeldatei braucht kein Manifest');
  // Syntax-Check wie in webtool-basics: erstes <script> ohne Attribute ist das Hauptskript und steht am Ende
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  new Function(m[1]);
  const rest = html.slice(html.indexOf(m[0]) + m[0].length).replace(/<\/body>|<\/html>|\s/g, '');
  assert.equal(rest, '');
  for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'icon-180.png', 'icon-512-maskable.png']) {
    assert.ok(fs.existsSync(path.join(out, 'web', f)), f);
  }
  const sw = fs.readFileSync(path.join(out, 'web', 'sw.js'), 'utf8');
  assert.ok(sw.includes(`reisespiel-v${r.version}`));
  JSON.parse(fs.readFileSync(path.join(out, 'web', 'manifest.webmanifest'), 'utf8'));
});
