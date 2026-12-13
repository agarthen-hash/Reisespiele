// ── Mini-Bundler ──────────────────────────────────────────────────
// Fasst die ES-Module ab einem Einstiegspunkt zu einem einzigen Skript zusammen,
// ohne npm und ohne fremde Werkzeuge. Bewusst klein gehalten, deshalb gilt
// eine eingeschränkte Schreibweise (sonst bricht der Build mit Meldung ab):
//
//   import { a, b as c } from './datei.js';      (am Zeilenanfang, eine Zeile)
//   import * as ns from './datei.js';
//   export function / export const / export let / export class name ...
//   export { a, b as c };
//
// Kein export default, keine dynamischen Imports, keine Kreisbezüge.

import fs from 'node:fs';
import path from 'node:path';

const IMPORT_RE = /^import\s+(.+?)\s+from\s+['"](.+?)['"];?\s*$/;
const EXPORT_DECL_RE = /^export\s+(async\s+function\*?|function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/;
const EXPORT_LIST_RE = /^export\s*\{([^}]*)\}\s*;?\s*$/;

function varName(file, root) {
  return '__m_' + path.relative(root, file).replace(/\.js$/, '').replace(/[^A-Za-z0-9]/g, '_');
}

function parseSpecifiers(spec, file) {
  // "{ a, b as c }" -> [['a','a'], ['b','c']]
  const m = spec.match(/^\{([^}]*)\}$/);
  if (!m) throw new Error(`${file}: Import-Form nicht unterstützt: ${spec}`);
  return m[1].split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const parts = s.split(/\s+as\s+/);
    return [parts[0].trim(), (parts[1] || parts[0]).trim()];
  });
}

export function bundle(entry, root = path.dirname(entry)) {
  const modules = new Map();   // Datei -> { code, deps }
  const order = [];
  const visiting = new Set();

  function visit(file) {
    if (modules.has(file)) return;
    if (visiting.has(file)) throw new Error(`Kreisbezug bei ${path.relative(root, file)}`);
    visiting.add(file);
    const src = fs.readFileSync(file, 'utf8');
    const rel = path.relative(root, file);
    const out = [];
    const exportsList = [];
    const deps = [];
    for (const line of src.split('\n')) {
      if (/^import\b/.test(line)) {
        const m = line.match(IMPORT_RE);
        if (!m) throw new Error(`${rel}: Import muss in einer Zeile stehen: ${line}`);
        const target = path.resolve(path.dirname(file), m[2]);
        if (!m[2].startsWith('.')) throw new Error(`${rel}: nur relative Imports erlaubt: ${m[2]}`);
        deps.push(target);
        visit(target);
        const v = varName(target, root);
        const spec = m[1].trim();
        const ns = spec.match(/^\*\s+as\s+([A-Za-z_$][\w$]*)$/);
        if (ns) out.push(`const ${ns[1]} = ${v};`);
        else out.push(`const { ${parseSpecifiers(spec, rel).map(([a, b]) => (a === b ? a : `${a}: ${b}`)).join(', ')} } = ${v};`);
        continue;
      }
      if (/^export\b/.test(line)) {
        let m = line.match(EXPORT_DECL_RE);
        if (m) { exportsList.push([m[2], m[2]]); out.push(line.replace(/^export\s+/, '')); continue; }
        m = line.match(EXPORT_LIST_RE);
        if (m) {
          for (const s of m[1].split(',').map(x => x.trim()).filter(Boolean)) {
            const parts = s.split(/\s+as\s+/);
            exportsList.push([parts[0].trim(), (parts[1] || parts[0]).trim()]);
          }
          continue;
        }
        throw new Error(`${rel}: Export-Form nicht unterstützt: ${line}`);
      }
      if (/\bimport\s*\(/.test(line)) throw new Error(`${rel}: dynamischer Import nicht unterstützt`);
      out.push(line);
    }
    visiting.delete(file);
    modules.set(file, { rel, code: out.join('\n'), exportsList, deps });
    order.push(file);
  }

  visit(path.resolve(entry));

  const parts = order.map(file => {
    const { rel, code, exportsList } = modules.get(file);
    const ret = exportsList.map(([local, name]) => (local === name ? local : `${name}: ${local}`)).join(', ');
    return `// ═══ ${rel.split(path.sep).join('/')} ═══\nconst ${varName(file, root)} = (() => {\n${code}\nreturn Object.freeze({ ${ret} });\n})();`;
  });
  return `(() => {\n'use strict';\n${parts.join('\n\n')}\n})();`;
}
