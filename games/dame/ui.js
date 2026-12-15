// ── Dame: Darstellung und Eingabe ─────────────────────────────────
// api.state(), api.status(), api.canPlay(), api.play(move) wie bei Tic-Tac-Toe.
// Bedienung: eigenen Stein antippen, dann Zielfeld. Bei Mehrfachschlag reicht
// das Endfeld, wenn der Weg eindeutig ist, sonst Landung für Landung tippen.

import { legalMovesFull, owner, isKing } from './engine.js';

const SIDE = ['Blau', 'Rosa'];
const CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18l-1.6-9.5-4.6 4L12 5l-2.8 7.5-4.6-4z"/></svg>';

function el(tag, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

export function mount(root, api) {
  const wrap = el('div', 'dame-wrap');
  const board = el('div', 'dame');
  const info = el('div', 'dame-info');
  const hint = el('p', 'dame-hint');
  wrap.append(info, board, hint);
  root.append(wrap);

  let n = 0;
  let cells = [];
  let flipped = false;
  let sel = null;        // gewähltes Startfeld
  let partial = [];      // bisher getippte Landefelder
  let shownBoard = null;

  function build(st) {
    n = st.n;
    const ps = st.players || [];
    flipped = !!(ps[1] && ps[1].type === 'human' && ps[0] && ps[0].type !== 'human');
    board.replaceChildren();
    board.style.setProperty('--n', String(n));
    cells = [];
    for (let vr = 0; vr < n; vr++) {
      for (let vc = 0; vc < n; vc++) {
        const r = flipped ? n - 1 - vr : vr;
        const c = flipped ? n - 1 - vc : vc;
        const i = r * n + c;
        if ((r + c) % 2 === 0) {
          board.append(el('div', 'sq light'));
          continue;
        }
        const b = el('button', 'sq dark');
        b.type = 'button';
        b.dataset.sq = String(i);
        b.addEventListener('click', () => tap(i));
        cells[i] = b;
        board.append(b);
      }
    }
    shownBoard = null;
  }

  const moves = () => (api.canPlay() ? legalMovesFull(api.state()) : []);
  const candidates = all => all.filter(m => 'from' in m && m.from === sel
    && partial.every((s, k) => m.steps[k] === s));

  function reset() { sel = null; partial = []; }

  function tap(i) {
    if (!api.canPlay()) return;
    const st = api.state();
    const all = moves();

    const huff = all.find(m => m.huff === i);
    if (huff) { reset(); api.play({ huff: i }); return; }

    if (sel !== null) {
      const cand = candidates(all);
      const next = cand.filter(m => m.steps[partial.length] === i);
      if (next.length) {
        partial = [...partial, i];
        const done = next.find(m => m.steps.length === partial.length);
        if (done) { const mv = { from: sel, steps: partial.slice() }; reset(); api.play(mv); return; }
        update();
        return;
      }
      const fin = cand.filter(m => m.steps[m.steps.length - 1] === i);
      if (fin.length === 1) { const mv = { from: sel, steps: fin[0].steps.slice() }; reset(); api.play(mv); return; }
      if (fin.length > 1) {
        hint.textContent = 'Mehrere Wege führen dorthin. Tippe die Landefelder einzeln an.';
        return;
      }
    }
    if (owner(st.board[i]) === st.turn && all.some(m => m.from === i)) {
      sel = sel === i && !partial.length ? null : i;
      partial = [];
    } else {
      reset();
    }
    update();
  }

  function update() {
    const st = api.state();
    const s = api.status();
    if (st.n !== n || !cells.length) build(st);
    const all = moves();
    if (sel !== null && !all.some(m => m.from === sel)) reset();
    const cand = sel !== null ? candidates(all) : [];
    const nextSteps = new Set(cand.map(m => m.steps[partial.length]));
    const finals = new Set(cand.map(m => m.steps[m.steps.length - 1]));
    const movable = new Set(all.filter(m => 'from' in m).map(m => m.from));
    const huffs = new Set(all.filter(m => 'huff' in m).map(m => m.huff));
    const mustCapture = all.some(m => m.caps && m.caps.length) && st.rules.capture === 'pflicht';
    const last = st.last;
    const lastSqs = new Set(last && !('huff' in last) ? [last.from, ...last.steps] : []);
    const lastCaps = new Set(last && last.caps ? last.caps : []);
    const selCaps = new Set(cand.filter(m => partial.length).flatMap(m => m.caps.slice(0, partial.length)));

    cells.forEach((b, i) => {
      if (!b) return;
      const v = st.board[i];
      if (!shownBoard || shownBoard[i] !== v) {
        b.replaceChildren();
        if (v) {
          const pc = el('span', `pc p${owner(v)}${isKing(v) ? ' king' : ''}`);
          if (isKing(v)) pc.innerHTML = CROWN;
          b.append(pc);
        }
      }
      const pos = partial.length ? partial[partial.length - 1] : sel;
      b.classList.toggle('sel', i === sel);
      b.classList.toggle('path', partial.includes(i));
      b.classList.toggle('ghost', i === pos && partial.length > 0);
      b.classList.toggle('target', nextSteps.has(i));
      b.classList.toggle('final', finals.has(i) && !nextSteps.has(i));
      b.classList.toggle('can', sel === null && movable.has(i) && (mustCapture || huffs.size > 0));
      b.classList.toggle('huff', huffs.has(i));
      b.classList.toggle('last', lastSqs.has(i));
      b.classList.toggle('lastcap', lastCaps.has(i) && !v);
      b.classList.toggle('doomed', selCaps.has(i));
      b.disabled = !api.canPlay();
      const who = v ? `${SIDE[owner(v)]}${isKing(v) ? ' Dame' : ''}` : 'leer';
      b.setAttribute('aria-label', `Feld ${String.fromCharCode(97 + (i % n))}${n - Math.floor(i / n)}: ${who}`);
    });
    shownBoard = st.board.slice();

    const sc = s.scores || [0, 0];
    info.innerHTML = '';
    for (const p of [0, 1]) {
      const t = el('span', `cnt p${p}`);
      t.textContent = `${SIDE[p]} ${sc[p]}`;
      info.append(t);
    }

    let h = '';
    if (api.canPlay()) {
      if (huffs.size) h = 'Pusten erlaubt: tippe den markierten Stein an, um ihn wegzunehmen. Oder zieh einfach.';
      else if (sel !== null && partial.length) h = 'Weiter schlagen: tippe das nächste Landefeld an.';
      else if (mustCapture) h = 'Schlagpflicht: einer der markierten Steine muss schlagen.';
    } else if (s.over && s.reason === 'blockiert') h = 'Keine Züge mehr möglich.';
    else if (s.over && s.reason === 'remis') h = 'Zu lange nur Damenzüge ohne Schlagen.';
    if (last && 'huff' in last && !h) h = `${SIDE[last.player]} hat einen Stein weggepustet.`;
    hint.textContent = h;
  }

  update();
  return { update, destroy() { wrap.remove(); } };
}
