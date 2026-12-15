// ── Tic-Tac-Toe: Darstellung und Eingabe ──────────────────────────
// Bekommt vom Spielbildschirm ein api-Objekt:
//   api.state()      aktueller Zustand (nur zum Anzeigen)
//   api.status()     { over, winner, turn, line }
//   api.canPlay()    true, wenn ein Mensch am Zug ist
//   api.play(move)   Zug ausführen

const SVG_NS = 'http://www.w3.org/2000/svg';

function mark(player) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'mark');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = player === 0
    ? '<path class="x" d="M22 22L78 78M78 22L22 78"/>'
    : '<circle class="o" cx="50" cy="50" r="30"/>';
  return svg;
}

export function mount(root, api) {
  const board = document.createElement('div');
  board.className = 'ttt';
  board.setAttribute('role', 'grid');
  const cells = [];
  for (let i = 0; i < 9; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell';
    b.dataset.cell = String(i);
    b.addEventListener('click', () => {
      if (api.canPlay() && api.state().board[i] === null) api.play({ cell: i });
    });
    cells.push(b);
    board.append(b);
  }
  root.append(board);

  const shown = Array(9).fill(null);

  function update() {
    const st = api.state();
    const s = api.status();
    const playable = api.canPlay();
    st.board.forEach((c, i) => {
      const b = cells[i];
      if (shown[i] !== c) {
        b.replaceChildren(...(c === null ? [] : [mark(c)]));
        shown[i] = c;
      }
      b.disabled = !playable || c !== null;
      b.classList.toggle('win', !!(s.line && s.line.includes(i)));
      const who = c === null ? 'leer' : c === 0 ? 'Kreuz' : 'Kreis';
      b.setAttribute('aria-label', `Feld ${i + 1}: ${who}`);
    });
  }

  update();
  return { update, destroy() { board.remove(); } };
}
