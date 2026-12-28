/* ONE PART OF THE PIECE AT A TIME: keeps long pieces short. The map, the pages behind it, and every tap on them.
   A part is a number (its place in notes.form), 'start' or 'finish'. notes.form = [[first bar, last bar, name], ...] */
(() => {
  const { $, esc, on } = Core;

  const inPart = (bar, [first, last]) => bar >= first && bar <= last;

  /* ---- buttons to choose a part ---- */

  /* buttons for the parts of a piece without notes */
  function sections(piece) {
    if (!piece.parts) return '';
    const buttons = piece.parts.map(([name], i) => `<button data-part="${i}">${esc(name)}</button>`);
    return `<div class="parts"><button data-part="-1">All</button>${buttons.join('')}</div>`;
  }

  /* the map: Start, every part of the music, Finish. A wider button is a longer part; a dot is a note from the teacher */
  function map(notes) {
    const noteBars = [
      ...notes.spots.map(spot => spot.b[0]),
      ...UI.songs().map(tip => tip[0]),
      ...UI.rubs().map(mark => mark[0]),
    ];
    const partButton = (part, i) => {
      const [first, last, name] = part;
      const length = last - first + 1;
      const dots = noteBars
        .filter(bar => inPart(bar, part))
        .map(bar => `<i style="left:${((bar - first + .5) / length * 100).toFixed(1)}%"></i>`);
      return `<button data-go="${i}" style="flex-grow:${Math.sqrt(length).toFixed(1)}">`
        + `<b>${esc(name)}</b><small>${esc(first)} to ${esc(last)}</small>`
        + `<span class="dots" aria-hidden="true">${dots.join('')}</span></button>`;
    };
    return '<nav class="map" aria-label="Parts of the piece">'
      + '<button data-go="start"><b>Start</b><small>Read first</small></button>'
      + notes.form.map(partButton).join('')
      + '<button data-go="finish"><b>Finish</b><small>Checklist</small></button></nav>';
  }

  /* Back and Next at the foot of the page */
  function next(current, notes) {
    const order = ['start', ...notes.form.keys(), 'finish'];
    const position = order.indexOf(current);
    const nameOf = part => ({ start: 'Start', finish: 'Finish' })[part] || notes.form[part][2];
    const button = (part, word, className) =>
      `<button ${className}data-go="${part}">${word}: ${esc(nameOf(part))}</button>`;
    // The empty span keeps Next on the right side.
    const back = position > 0 ? button(order[position - 1], 'Back', '') : '<span></span>';
    const forward = position < order.length - 1 ? button(order[position + 1], 'Next', 'class="on" ') : '';
    return `<div class="turn">${back}${forward}</div>`;
  }

  /* ---- showing only the music of one part ---- */

  // Every line of music with its bars. A bar can run on into the next line; then g[8] is its first piece.
  function linesWithBars(score) {
    return [...score.querySelectorAll('.line')].map(line => {
      const id = line.dataset.l;
      const bars = Core.piece.geo
        .filter(g => `${g[2]}-${g[7]}` == id || g[8] && `${g[8][0]}-${g[8][5]}` == id)
        .map(g => g[0]);
      return { line, bars };
    });
  }

  // Bars of the neighbour parts on a shared line stay visible, but pale.
  function paleNeighbours(paper, lines, [first, last]) {
    paper.querySelectorAll('.outside').forEach(el => el.remove());
    const cover = (from, to) => {
      if (from > to) return;
      Core.boxes(from, to).forEach(box => {
        const shown = lines.find(({ line }) => line.dataset.l == `${box.page}-${box.sys}`);
        if (!shown || shown.line.hidden) return;
        shown.line.insertAdjacentHTML('beforeend',
          `<div class="outside" style="left:${box.x}%;width:${box.w}%"></div>`);
      });
    };
    cover(1, first - 1);
    cover(last + 1, 10000);
  }

  function showLines(paper, lines, notes, part) {
    lines.forEach(({ line, bars }) => {
      line.hidden = !bars.some(bar => inPart(bar, part));
    });
    paleNeighbours(paper, lines, part);
    paper.querySelectorAll('.ring').forEach(ring => {
      const [first, last] = notes.spots[ring.dataset.i].b;
      ring.hidden = first > part[1] || last < part[0];
    });
    // Notes belong to the part where their bars start.
    paper.querySelectorAll('.under').forEach(under => {
      let anyShown = false;
      under.querySelectorAll('.mn').forEach(note => {
        note.hidden = !inPart(+note.dataset.a, part);
        if (!note.hidden) anyShown = true;
      });
      under.dataset.any = anyShown ? 1 : 0;
      under.hidden = !anyShown;
    });
  }

  /* ---- the page ---- */

  // The first bar of a note, from its id: a letter for the kind and a number, or only a number for hard spots
  function firstBarOf(noteId, notes) {
    const i = noteId.slice(1);
    switch (noteId[0]) {
      case 'm': return UI.songs()[i][0];
      case 'r': return UI.rubs()[i][0];
      case 't': return window.THEORY[Core.song.id].tips[i][0];
      case 'd': return UI.tech()[i].b[0];
      default: return notes.spots[noteId].b[0];
    }
  }

  const SCORE_REMARKS = {
    heard: 'A computer wrote this score down from a live performance. The bar lines follow the player\'s beat, '
      + 'and some rhythms look more complicated than they are.',
    midi: 'Made from a MIDI file, so it has no fingerings or loudness signs, '
      + 'and some rhythms or hand splits may differ from the original.',
  };
  const GNOSSIENNE_REMARK = 'Satie printed no bar lines. The dotted ones are added here, one after every four beats, '
    + 'to help you count.';

  const remark = text => text ? `<p class="src">${esc(text)}</p>` : '';

  function pageWithoutMap(song, piece) {
    return UI.head(song, Core.notes()) + sections(piece)
      + `<div class="score"></div>${remark(piece.note)}` + UI.habits();
  }

  function pageWithMap(song, piece, notes, extra) {
    return UI.head(song, notes) + map(notes) + extra
      + `<div class="pstart">${UI.before(notes)}${UI.skills()}${UI.words2()}${UI.about(song)}</div>`
      + `<div class="pmusic">${remark(SCORE_REMARKS[piece.note])}`
      + `${remark(song.id == 'gnoss1' && GNOSSIENNE_REMARK)}<div class="score"></div></div>`
      + `<div class="pfinish">${UI.end(song, notes)}${UI.habits()}</div>`
      + '<div class="turnbox"></div>';
  }

  /* a page with a map. Returns a function that draws a song.
     fill(score, notes) draws on the music; after(current, part) runs when another part is shown;
     extra is HTML that stays under the map */
  function parted(root, paper, { fill, after, extra = '' }) {
    let current = 'start';
    let lines = [];
    let notes = null; // null for a piece without a map
    let choosing = false; // true while a tap on the map changes the bars, so "region" does not answer to it

    const dockHeight = () => $('.dock', root).offsetHeight;

    const markOnMap = () => {
      paper.querySelectorAll('.map [data-go]').forEach(button => {
        if (button.dataset.go == current) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
    };

    const show = (to, scroll) => {
      if (!notes) return;
      current = to;
      const part = typeof current == 'number' ? notes.form[current] : null;
      markOnMap();
      $('.pstart', paper).hidden = current != 'start';
      $('.pfinish', paper).hidden = current != 'finish';
      $('.pmusic', paper).hidden = !part;
      $('.turnbox', paper).innerHTML = next(current, notes);
      paper.classList.toggle('inmusic', !!part);
      if (part) showLines(paper, lines, notes, part);
      if (after) after(current, part);

      const mapBar = $('.map', paper);
      paper.style.setProperty('--map', `${mapBar.offsetHeight}px`);
      if (scroll) {
        // The map sticks to the top, so its own place is only known after going up.
        scrollTo(0, 0);
        scrollTo(0, Math.max(0, mapBar.getBoundingClientRect().top - UI.bar()));
      }
      // On a narrow screen the map slides sideways: keep the chosen part in sight.
      const chosen = $('.map [aria-current=true]', paper);
      if (chosen && mapBar.scrollWidth > mapBar.clientWidth) mapBar.scrollLeft = chosen.offsetLeft - 60;
    };

    const showPartOf = time => {
      const bar = Core.barAt(time);
      if (!bar) return;
      const part = Math.max(0, notes.form.findIndex(each => inPart(bar[0], each)));
      if (part !== current) show(part, true);
    };

    root.addEventListener('click', event => {
      const button = event.target.closest('[data-go]');
      if (!button) return;
      const { go } = button.dataset;
      const to = isNaN(go) ? go : +go;
      Core.stop();
      choosing = true;
      if (typeof to == 'number') {
        const [first, last] = notes.form[to];
        Core.set('hand', 'b');
        Core.bars(first, last, false);
      } else {
        Core.whole();
      }
      choosing = false;
      show(to, true);
    });

    // Other buttons can choose bars too: go to the part where they stand.
    on('region', () => {
      const { piece } = Core;
      if (choosing || !notes || !piece.geo) return;
      const isWholePiece = piece.a == piece.all[0] && piece.b == piece.all[1];
      if (!isWholePiece) showPartOf(piece.a + .05);
    });
    // Turn the page with the music.
    on('tick', time => {
      if (notes && Core.playing) showPartOf(time);
    });

    return song => {
      const { piece } = Core;
      notes = Core.notes();
      current = 'start';
      if (!notes || !piece.geo) {
        notes = null;
        paper.classList.remove('inmusic');
        paper.innerHTML = pageWithoutMap(song, piece);
        Core.mount($('.score', paper), document.scrollingElement, [56, dockHeight]);
        return;
      }
      paper.innerHTML = pageWithMap(song, piece, notes, extra);
      const score = $('.score', paper);
      const coveredAtTop = () => {
        const sheets = $('.sheets', paper);
        return UI.bar() + 14 + $('.map', paper).offsetHeight + (sheets ? sheets.offsetHeight : 0);
      };
      Core.mount(score, document.scrollingElement, [coveredAtTop, dockHeight], true);
      fill(score, notes);
      lines = linesWithBars(score);
      paper.querySelectorAll('.mn').forEach(note => {
        note.dataset.a = firstBarOf(note.dataset.i, notes);
      });
      show('start');
    };
  }

  /* ---- taps ---- */

  const barPair = text => text.split(',').map(Number);

  function toggleDrill(i) {
    const running = Core.opt.drill;
    if (Core.playing && running && running.ix == i) {
      Core.stop();
      Core.endDrill();
    } else {
      Core.drill(UI.tech()[i], i);
    }
  }

  function toggleSpot(i) {
    if (Core.playing && Core.spotIx == i) Core.stop();
    else Core.spot(i, true);
  }

  // Rubato is heard best with one bar before it, but not from another part.
  function toggleRubato([first, last]) {
    const range = Core.range();
    const part = Core.notes().form.find(each => inPart(first, each));
    const from = Math.max(part ? part[0] : 1, first - 1);
    const isPlaying = Core.playing && Core.spotIx < 0 && Core.opt.rub && range[0] == from && range[1] == last;
    Core.stop();
    if (isPlaying) return;
    Core.set('hand', 'b');
    Core.set('rub', true);
    Core.bars(from, last, true);
    Core.start(Core.piece.a);
  }

  function toggleBars([first, last]) {
    const range = Core.range();
    // Core.range can give an end that is one bar early, so accept that too.
    const sameEnd = range[1] >= last - 1 && range[1] <= last;
    const isPlaying = Core.playing && Core.spotIx < 0 && range[0] == first && sameEnd;
    Core.stop();
    if (isPlaying) return;
    Core.set('hand', 'b');
    Core.bars(first, last, false);
    Core.start(Core.piece.a);
  }

  function handleTap(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const { drill, spot, part, rub, bars } = button.dataset;
    if (drill) toggleDrill(+drill);
    else if (spot) toggleSpot(+spot);
    else if (part) Core.part(+part);
    else if (rub) toggleRubato(barPair(rub));
    else if (bars) toggleBars(barPair(bars));
  }

  /* ---- what is playing now ---- */

  // The words on the button of the running drill
  function runningText(drill) {
    let detail = '';
    if (drill.mode == 'ladder') detail = `, ${Core.opt.speed}% speed`;
    else if (drill.mode == 'rhythm') detail = drill.round % 2 ? ', long-short' : ', short-long';
    else if (drill.mode == 'back') detail = `, ${UI.barsText(Core.range()).toLowerCase()}`;
    return `<b>Stop</b> <span>Round ${drill.round}${detail}</span>`;
  }

  function drawDrillButtons(root, running) {
    root.querySelectorAll('[data-drill]').forEach(button => {
      const drill = UI.tech()[button.dataset.drill];
      if (!drill) return;
      const isRunning = !!running && running.ix == button.dataset.drill;
      button.classList.toggle('run', isRunning);
      button.innerHTML = isRunning ? runningText(running) : UI.drillText(drill.mode);
    });
  }

  // The chosen hard spot, or the one that the music is in, or -1
  function currentSpot(notes) {
    if (Core.spotIx >= 0 || !Core.playing) return Core.spotIx;
    const bar = Core.barAt(Core.pos);
    return bar ? notes.spots.findIndex(spot => inPart(bar[0], spot.b)) : -1;
  }

  /* taps, chosen spot, and the note for the bars being played.
     Returns a function to call after a new song is drawn. then(spot, notes) runs when the spot changes */
  function wire(root, then) {
    let shownSpot = null;
    let firstNote = null;

    const show = () => {
      const notes = Core.notes();
      if (!notes) return;
      const spot = currentSpot(notes);
      // This runs many times a second. Do nothing while the same spot is shown on the same page.
      if (spot === shownSpot && root.contains(firstNote)) return;
      shownSpot = spot;
      firstNote = $('.mn', root);
      root.querySelectorAll('.ring,.mn').forEach(el => {
        el.classList.toggle('sel', el.dataset.i == spot);
      });
      if (then) then(spot, notes);
    };

    root.addEventListener('click', handleTap);
    on('drill', running => drawDrillButtons(root, running));
    on('play', state => {
      if (state != 'off' || Core.playing || Core.opt.drill) return;
      root.querySelectorAll('.run').forEach(button => button.classList.remove('run'));
    });
    on('region', show);
    on('tick', show);
    on('play', show);
    return () => {
      shownSpot = null;
      show();
    };
  }

  Object.assign(UI, { sections, map, next, parted, wire });
})();
