// ── Build ─────────────────────────────────────────────────────────
// node tools/build.js
//
// Erzeugt:
//   dist/reisespiel_vX.YY.html   eine einzige Datei, läuft per Doppelklick
//                                (Icons eingebettet, ohne Offline-Cache)
//   dist/web/                    dieselbe App zum Hochladen auf einen Webserver,
//                                mit Manifest und Service Worker (iPhone: "Zum
//                                Home-Bildschirm", danach offline)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from './bundle.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

function readVersion() {
  const m = rd('core/version.js').match(/export const VERSION = '(\d+\.\d{2})';/);
  if (!m) throw new Error('VERSION in core/version.js nicht gefunden (Form: \'0.01\')');
  return m[1];
}

/** Platzhalter genau einmal ersetzen (split/join, damit $-Zeichen im Inhalt nichts anrichten). */
function fill(tpl, key, value) {
  const token = `{{${key}}}`;
  const n = tpl.split(token).length - 1;
  if (n < 1) throw new Error(`Platzhalter ${token} fehlt`);
  return tpl.split(token).join(value);
}

function checkScript(js) {
  if (/<\/script/i.test(js)) throw new Error('Im Skript steht ein schließendes script-Tag, das bricht die HTML-Datei');
  if (js.includes('<!--')) throw new Error('Im Skript steht ein HTML-Kommentaranfang');
  new Function(js); // Syntax-Check
}

export function build({ outDir = path.join(ROOT, 'dist'), quiet = false } = {}) {
  const version = readVersion();
  const js = bundle(path.join(ROOT, 'app/main.js'), ROOT);
  checkScript(js);
  const css = rd('app/styles.css');
  const tpl = rd('app/index.template.html');

  const page = links => {
    let html = fill(tpl, 'VERSION', version);
    html = fill(html, 'HEAD_LINKS', links);
    html = fill(html, 'CSS', css);
    html = fill(html, 'JS', js);   // zuletzt: Fremdinhalt kann keinen Platzhalter mehr treffen
    return html;
  };

  const iconData = f => 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'app', f)).toString('base64');
  const single = page([
    `<link rel="apple-touch-icon" href="${iconData('icon-180.png')}">`,
    `<link rel="icon" type="image/png" href="${iconData('icon-192.png')}">`,
  ].join('\n'));
  const web = page([
    '<link rel="manifest" href="manifest.webmanifest">',
    '<link rel="apple-touch-icon" href="icon-180.png">',
    '<link rel="icon" type="image/png" href="icon-192.png">',
  ].join('\n'));

  const webDir = path.join(outDir, 'web');
  fs.mkdirSync(webDir, { recursive: true });
  // alte Einzeldateien bleiben liegen (Rückfall), web/ wird komplett neu geschrieben
  for (const f of fs.readdirSync(webDir)) fs.rmSync(path.join(webDir, f), { recursive: true, force: true });

  const singleName = `reisespiel_v${version}.html`;
  fs.writeFileSync(path.join(outDir, singleName), single);
  fs.writeFileSync(path.join(webDir, 'index.html'), web);
  fs.writeFileSync(path.join(webDir, 'manifest.webmanifest'), fill(rd('app/manifest.webmanifest'), 'VERSION', version));
  fs.writeFileSync(path.join(webDir, 'sw.js'), fill(rd('app/sw.js'), 'VERSION', version));
  for (const f of ['icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png']) {
    fs.copyFileSync(path.join(ROOT, 'app', f), path.join(webDir, f));
  }

  if (!quiet) {
    const kb = n => (n / 1024).toFixed(1) + ' KB';
    console.log(`✓ dist/${singleName} (${kb(Buffer.byteLength(single))})`);
    console.log(`✓ dist/web/ (index.html ${kb(Buffer.byteLength(web))}, Manifest, Service Worker, Icons)`);
  }
  return { version, singleName, single, web };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    build();
  } catch (e) {
    console.error('✗ Build fehlgeschlagen: ' + e.message);
    process.exit(1);
  }
}
