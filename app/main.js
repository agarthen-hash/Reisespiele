// ── App: Menü, Spielvorbereitung, Spielbildschirm ─────────────────
// Verdrahtet Speicher, Profile und Spiele. Render-Muster wie gewohnt:
// Daten ändern → speichern → zuständigen Bildschirm neu zeichnen.

import { VERSION, CHANGELOG } from '../core/version.js';
import { createStorage } from '../core/storage.js';
import { createProfiles, checkSchema, rulesSummary } from '../core/profiles.js';
import { newSeed, makeRng } from '../core/rng.js';
import { startMatch, currentState, currentPlayer, playMove, undoMove, toSaved, restoreMatch } from '../core/match.js';
import { h, icon, iconButton, toast, openSheet, segmented, openRulesDialog } from '../core/ui-kit.js';
import { GAMES, PLANNED } from '../games/index.js';

const AI_DELAY = 550;          // ms, damit man den Computerzug mitbekommt
const LEVELS = [
  { value: 'leicht', label: 'Leicht' },
  { value: 'mittel', label: 'Mittel' },
  { value: 'schwer', label: 'Schwer' },
];
const SETTINGS_KEY = 'einstellungen.v1';
const MATCH_KEY = 'partie.v1';

// ── Start ────────────────────────────────────────────────────────

const storage = createStorage();
const gamesById = Object.fromEntries(GAMES.map(g => [g.id, g]));
for (const g of GAMES) checkSchema(g.id, g.rules.schema, g.rules.presets);
const profiles = createProfiles({ storage, games: gamesById });
const app = document.getElementById('app');

const settings = loadSettings();
let screenCleanup = null;

function loadSettings() {
  const s = storage.load(SETTINGS_KEY, null);
  const out = { setup: {} };
  if (s && s.setup && typeof s.setup === 'object') {
    for (const [id, v] of Object.entries(s.setup)) {
      if (!gamesById[id] || !v) continue;
      out.setup[id] = {
        mode: v.mode === 'zuzweit' ? 'zuzweit' : 'computer',
        level: LEVELS.some(l => l.value === v.level) ? v.level : 'mittel',
        side: v.side === 1 ? 1 : 0,
      };
    }
  }
  return out;
}
function saveSettings() {
  if (!storage.save(SETTINGS_KEY, settings)) toast('Einstellungen konnten nicht gespeichert werden', 'error');
}
function setupOf(gameId) {
  return settings.setup[gameId] || (settings.setup[gameId] = { mode: 'computer', level: 'mittel', side: 0 });
}

function show(renderFn) {
  if (screenCleanup) { screenCleanup(); screenCleanup = null; }
  app.replaceChildren();
  window.scrollTo(0, 0);
  screenCleanup = renderFn(app) || null;
}

function topbar(title, { back, actions = [] } = {}) {
  return h('header.topbar', null,
    back ? iconButton('back', 'Zurück', back) : null,
    h('h1', null, title),
    h('div.actions', null, actions));
}

// ── Menü ─────────────────────────────────────────────────────────

function showMenu() {
  show(root => {
    const saved = storage.load(MATCH_KEY, null);
    const resumeGame = saved && gamesById[saved.gameId];
    const resumable = resumeGame ? restoreMatch(resumeGame, saved) : null;
    const resumeOpen = resumable && currentPlayer(resumeGame, resumable) !== null;

    root.append(
      topbar('Reisespiel'),
      h('main.screen', null,
        storage.persistent ? null : h('div.note.warn.section', null,
          'Der Browser lässt gerade nichts speichern (privates Surfen?). Eigene Regeln und Spielstände gehen beim Schließen verloren.'),
        resumeOpen ? h('div.section', null,
          h('button.game-card.resume', { type: 'button', onclick: () => showGame(resumeGame, resumable) },
            h('span.t', null, `Weiterspielen: ${resumeGame.title}`),
            h('span.s', null, `${resumable.profileName || 'Regeln'} · ${resumable.moves.length} Züge`))) : null,
        h('div.section', null,
          h('div.section-title', null, 'Spiele'),
          h('div.game-grid', null,
            GAMES.map(g => h('button.game-card', { type: 'button', 'data-game': g.id, onclick: () => showSetup(g) },
              h('span.t', null, g.title), h('span.s', null, g.short))),
            PLANNED.map(p => h('button.game-card', { type: 'button', disabled: true },
              h('span.t', null, p.title), h('span.s', null, 'kommt bald'))))),
        h('div.section.game-foot', null,
          h('button.link-btn', { type: 'button', onclick: showChangelog }, `Version ${VERSION} · Was ist neu?`))));
  });
}

function showChangelog() {
  openSheet({
    title: 'Was ist neu?',
    render: () => CHANGELOG.map(c => h('div', null,
      h('div.section-title', null, `Version ${c.version} · ${c.datum}`),
      h('ul', { style: 'margin:0;padding-left:20px' }, c.punkte.map(p => h('li', null, p))))),
  });
}

// ── Spielvorbereitung ────────────────────────────────────────────

function showSetup(game) {
  show(root => {
    const main = h('main.screen');
    root.append(topbar(game.title, { back: showMenu }), main);

    function render() {
      const su = setupOf(game.id);
      const prof = profiles.active(game.id);
      const set = (k, v) => { su[k] = v; saveSettings(); render(); };

      main.replaceChildren(...[
        h('div.section', null,
          h('div.section-title', null, 'Gegner'),
          segmented([{ value: 'computer', label: 'Computer' }, { value: 'zuzweit', label: 'Zu zweit' }],
            su.mode, v => set('mode', v), { label: 'Gegner' })),
        su.mode === 'computer' ? h('div.section', null,
          h('div.section-title', null, 'Stärke'),
          segmented(LEVELS, su.level, v => set('level', v), { label: 'Stärke' })) : null,
        su.mode === 'computer' ? h('div.section', null,
          h('div.section-title', null, 'Du spielst'),
          segmented(game.sides.map((s, i) => ({ value: i, label: s })), su.side, v => set('side', v), { label: 'Du spielst' })) : null,
        h('div.section', null,
          h('div.section-title', null, 'Regeln'),
          h('div.list', null,
            h('button.row-btn', {
              type: 'button', 'data-action': 'regeln',
              onclick: () => openRulesDialog({ game, profiles, profileId: prof.id, onChange: render }),
            },
            icon('rules'),
            h('span.grow', null, prof.name, h('span.hint', null, rulesSummary(game.rules.schema, prof.rules).join(' · '))),
            icon('chevron')))),
        h('div.section', null,
          h('button.primary.wide', { type: 'button', 'data-action': 'start', onclick: () => newMatch(game) }, 'Los geht’s')),
      ].filter(Boolean));
    }
    render();
  });
}

function playersFor(game, su) {
  if (su.mode === 'zuzweit') return game.sides.map(name => ({ type: 'human', name }));
  return game.sides.map((name, i) => (i === su.side
    ? { type: 'human', name }
    : { type: 'ai', name, level: su.level }));
}

function newMatch(game) {
  const su = setupOf(game.id);
  const prof = profiles.active(game.id);
  const m = startMatch(game, prof.rules, playersFor(game, su), newSeed(), { profileName: prof.name, mode: su.mode });
  showGame(game, m);
}

// ── Spielbildschirm ──────────────────────────────────────────────

function showGame(game, startM) {
  show(root => {
    let m = startM;
    let aiTimer = null;
    let alive = true;

    const statusEl = h('div.game-status', { role: 'status', 'aria-live': 'polite' });
    const boardBox = h('div');
    const foot = h('div.game-foot');
    const undoBtn = iconButton('undo', 'Rückgängig', () => {
      const prev = undoMove(game, m);
      if (prev) { m = prev; afterChange(); }
    });
    const restartBtn = iconButton('restart', 'Neues Spiel', () => confirmRestart());

    root.append(
      topbar(game.title, { back: showMenu, actions: [undoBtn, restartBtn] }),
      h('main.screen', null, statusEl, boardBox, foot));

    const vsComputer = m.players.some(p => p.type === 'ai');
    const isHumanTurn = () => {
      const t = currentPlayer(game, m);
      return t !== null && m.players[t].type === 'human';
    };

    const ui = game.ui.mount(boardBox, {
      state: () => currentState(m),
      status: () => game.engine.status(currentState(m)),
      canPlay: () => alive && isHumanTurn(),
      play: move => { m = playMove(game, m, move); afterChange(); },
    });

    function sideSpan(i) { return h('span', { class: `p${i}` }, game.sides[i]); }

    function renderStatus() {
      const s = game.engine.status(currentState(m));
      statusEl.classList.remove('thinking');
      if (s.over) {
        if (s.winner === null) statusEl.replaceChildren('Unentschieden');
        else if (vsComputer) statusEl.replaceChildren(m.players[s.winner].type === 'human' ? 'Du hast gewonnen!' : 'Der Computer gewinnt');
        else statusEl.replaceChildren(sideSpan(s.winner), ' gewinnt!');
      } else if (m.players[s.turn].type === 'ai') {
        statusEl.replaceChildren('Computer denkt');
        statusEl.classList.add('thinking');
      } else if (vsComputer) {
        statusEl.replaceChildren('Du bist dran (', sideSpan(s.turn), ')');
      } else {
        statusEl.replaceChildren(sideSpan(s.turn), ' ist dran');
      }

      const summary = rulesSummary(game.rules.schema, m.rules).join(' · ');
      foot.replaceChildren(...[
        s.over ? h('div.btn-row', { style: 'width:100%;max-width:420px' },
          h('button', { type: 'button', onclick: showMenu }, 'Menü'),
          h('button.primary', { type: 'button', 'data-action': 'nochmal', onclick: () => newMatch(game) }, 'Nochmal')) : null,
        h('p.meta', null, `Regeln: ${m.profileName || 'eigene'}`, h('br'), summary),
      ].filter(Boolean));
      undoBtn.disabled = !undoMove(game, m);
    }

    function persist() {
      if (!storage.save(MATCH_KEY, toSaved(m))) {
        // Spielstand ist verzichtbar, nur einmal melden
        if (!persist.warned) { persist.warned = true; toast('Spielstand kann nicht gespeichert werden', 'error'); }
      }
    }

    function scheduleAi() {
      clearTimeout(aiTimer);
      const t = currentPlayer(game, m);
      if (t === null || m.players[t].type !== 'ai') return;
      const forM = m;
      aiTimer = setTimeout(() => {
        if (!alive || m !== forM) return;
        const p = m.players[t];
        const view = game.engine.view(currentState(m), t);
        const rng = makeRng(`${m.seed}:${m.moves.length}`);
        const move = game.ai.chooseMove(view, m.rules, p.level, rng);
        m = playMove(game, m, move);
        afterChange();
      }, AI_DELAY);
    }

    function afterChange() {
      persist();
      ui.update();
      renderStatus();
      scheduleAi();
    }

    function confirmRestart() {
      const s = game.engine.status(currentState(m));
      if (s.over || m.moves.length === 0) { newMatch(game); return; }
      openSheet({
        title: 'Neues Spiel?',
        render: () => [h('p', null, 'Das laufende Spiel wird abgebrochen.')],
        foot: api => h('div.btn-row', null,
          h('button', { type: 'button', onclick: api.close }, 'Weiterspielen'),
          h('button.primary', { type: 'button', onclick: () => { api.close(); newMatch(game); } }, 'Neues Spiel')),
      });
    }

    afterChange();

    return () => { alive = false; clearTimeout(aiTimer); ui.destroy(); };
  });
}

// ── Offline (Service Worker) ─────────────────────────────────────

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;   // als lokale Datei geöffnet: kein Offline-Cache nötig
  navigator.serviceWorker.register('sw.js').catch(() => { /* ohne SW läuft die App trotzdem */ });
}

showMenu();
registerServiceWorker();
