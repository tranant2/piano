/* ONE PART OF THE PIECE AT A TIME: keeps long pieces short. The map, the pages behind it, and every tap on them.
   A part is a number (its place in notes.form), 'start' or 'finish'. notes.form = [[first bar, last bar, name], ...]
   Without the map (parts switched off, or only one part and nothing around it) everything stands on one page:
   then the part is 'all'. */
(() => {
  const { $, esc, on } = Core;

  const inPart = (bar, [first, last]) => bar >= first && bar <= last;
  const WHOLE = [1, 1e6]; // a "part" that holds every bar

  /* ---- buttons to choose a part ---- */

  /* buttons for the parts of a piece without notes */
  function sections(piece) {
    if (!piece.parts) return '';
    const buttons = piece.parts.map(([name], i) => `<button data-part="${i}">${esc(name)}</button>`);
    return `<div class="parts"><button data-part="-1">All</button>${buttons.join('')}</div>`;
  }

  /* the map: Start, every part of the music, Finish. A wider button is a longer part; a dot is a note from the teacher.
     order = the parts of this page, see partsOf */
  function map(notes, order = ['start', 'finish']) {
    const noteBars = [
      ...(View.on('spots') ? notes.spots.map(spot => spot.b[0]) : []),
      ...(View.on('sing') ? [...UI.songs(), ...UI.rubs()].map(tip => tip[0]) : []),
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
    const hasChecklist = View.on('ready') && notes.ready.length;
    const start = '<button data-go="start"><b>Start</b><small>Read first</small></button>';
    const finish = '<button data-go="finish"><b>Finish</b>'
      + `<small>${hasChecklist ? 'Checklist' : 'Read last'}</small></button>`;
    return '<nav class="map" aria-label="Parts of the piece">'
      + (order.includes('start') ? start : '')
      + notes.form.map(partButton).join('')
      + (order.includes('finish') ? finish : '')
      + '</nav>';
  }

  /* Back and Next at the foot of the page */
  function next(current, notes, order) {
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

  /* What stands before and after the music. '' when there is nothing to say, or when it is switched off */
  function startPage(song, notes) {
    return UI.before(notes)
      + (View.on('tech') ? UI.skills() : '')
      + (View.on('words') ? UI.words2() : '')
      + UI.about(song);
  }

  /* The parts to walk through, in order. An empty list means: no map, everything on one page */
  function partsOf(notes, start, finish) {
    if (!View.on('parts')) return [];
    const order = [...(start ? ['start'] : []), ...notes.form.keys(), ...(finish ? ['finish'] : [])];
    return order.length > 1 ? order : [];
  }

  function pageWithoutBars(song, piece) {
    return UI.head(song, Core.notes()) + (View.on('parts') ? sections(piece) : '')
      + `<div class="score"></div>${remark(piece.note)}` + UI.foot();
  }

  function pageWithBars({ song, piece, notes, order, start, finish, extra }) {
    return UI.head(song, notes) + (order.length ? map(notes, order) : '') + extra
      + `<div class="pstart">${start}</div>`
      + `<div class="pmusic">${remark(SCORE_REMARKS[piece.note])}`
      + `${remark(song.id == 'gnoss1' && GNOSSIENNE_REMARK)}<div class="score"></div></div>`
      + `<div class="pfinish">${finish}</div>`
      + '<div class="turnbox"></div>' + UI.foot();
  }

  /* The song as it is in the list now: its title may have changed since it was opened. */
  function freshSong() {
    return Core.all().find(song => song.id == Core.song.id) || Core.song;
  }

  /* a page with a map.
     fill(score, notes) draws on the music; after(bars) runs when another part is shown, with [first, last] or null;
     extra() gives the HTML that stays under the map; covered(score) = the pixels that the play bar hides below.
     Returns draw(place) for a new song or a changed page, place() and restore(place) to keep the place in the
     score while something changes, and goTo(bar). */
  function parted(root, paper, { fill, after, covered = () => 0, extra = () => '' }) {
    let current = 'all';
    let order = [];
    let lines = [];
    let notes = null; // null for a piece without known bars
    let choosing = false; // true while a tap on the map changes the bars, so "region" does not answer to it

    // In a low window they scroll away with the page, and then they cover nothing.
    const stickyHeight = selector => {
      const el = $(selector, paper);
      return el && getComputedStyle(el).position == 'sticky' ? el.offsetHeight : 0;
    };
    /* what sticks to the top of the window, over the score */
    const coveredAtTop = () => UI.bar() + 14 + stickyHeight('.map') + stickyHeight('.sheets');
    const coveredAtBottom = () => covered($('.score', paper));

    const markOnMap = () => {
      paper.querySelectorAll('.map [data-go]').forEach(button => {
        if (button.dataset.go == current) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
    };

    const barsShown = () => {
      if (current == 'all') return WHOLE;
      return typeof current == 'number' ? notes.form[current] : null;
    };

    const show = (to, scroll) => {
      if (!notes) return;
      current = to;
      const bars = barsShown();
      const isAll = current == 'all';
      markOnMap();
      $('.pstart', paper).hidden = current != 'start' && !isAll;
      $('.pfinish', paper).hidden = current != 'finish' && !isAll;
      $('.pmusic', paper).hidden = !bars;
      $('.turnbox', paper).innerHTML = isAll ? '' : next(current, notes, order);
      paper.classList.toggle('inmusic', !!bars);
      if (bars) showLines(paper, lines, notes, bars);
      if (after) after(bars);

      const mapBar = $('.map', paper);
      paper.style.setProperty('--map', `${mapBar ? mapBar.offsetHeight : 0}px`);
      if (!mapBar) return;
      if (scroll) {
        // The map sticks to the top, so its own place is only known after going up.
        scrollTo(0, 0);
        scrollTo(0, Math.max(0, mapBar.getBoundingClientRect().top - UI.bar()));
      }
      // On a narrow screen the map slides sideways: keep the chosen part in sight.
      const chosen = $('.map [aria-current=true]', paper);
      if (chosen && mapBar.scrollWidth > mapBar.clientWidth) mapBar.scrollLeft = chosen.offsetLeft - 60;
    };

    const partWith = bar => Math.max(0, notes.form.findIndex(each => inPart(bar, each)));

    const showPartOf = time => {
      const bar = Core.barAt(time);
      if (!bar || current == 'all') return;
      const part = partWith(bar[0]);
      if (part !== current) show(part, true);
    };

    /* ---- keeping the place ---- */

    /* The bar that matters most now: the one that sounds, or the first of the chosen bars. null = none is chosen */
    const importantBar = () => {
      const { piece } = Core;
      if (Core.playing) return Core.barAt(Core.pos)[0];
      const isWhole = piece.a == piece.all[0] && piece.b == piece.all[1];
      return isWhole ? null : Core.range()[0];
    };

    /* The line of music to hold on to: with the important bar, or the first one that is not cut off, or any in sight */
    const lineInSight = () => {
      if (!notes || paper.offsetParent === null) return null;
      const top = coveredAtTop();
      const bottom = innerHeight - coveredAtBottom();
      const seen = lines.filter(({ line }) => {
        if (line.hidden || line.offsetParent === null) return false;
        const rect = line.getBoundingClientRect();
        return rect.bottom > top + 40 && rect.top < bottom;
      });
      const bar = importantBar();
      return seen.find(({ bars }) => bars.includes(bar))
        || seen.find(({ line }) => line.getBoundingClientRect().top >= top - 20)
        || seen[0] || null;
    };

    /* The bar the person looks at or hears, or null at the start and the finish */
    const barInSight = seen => {
      if (!notes) return null;
      const important = importantBar();
      if (Core.playing || seen && seen.bars.includes(important)) return important;
      if (typeof current == 'number') {
        const [first] = notes.form[current];
        // A line can begin with bars of the part before.
        return seen ? Math.max(first, seen.bars[0]) : first;
      }
      if (current != 'all') return null;
      // The top of a page without a map is its start, although some music can already be seen there.
      return seen && scrollY > 200 ? seen.bars[0] : important;
    };

    const place = () => {
      const seen = lineInSight();
      return {
        part: current,
        bar: barInSight(seen),
        line: seen && seen.line.dataset.l,
        top: seen && seen.line.getBoundingClientRect().top,
        covered: coveredAtTop(),
        scroll: scrollY,
      };
    };

    const restore = was => {
      const same = lines.find(({ line }) => line.dataset.l == was.line);
      if (!same || same.line.hidden || same.line.offsetParent === null) {
        if (current == was.part || typeof current != 'number') scrollTo(0, was.scroll);
        else show(current, true);
        return;
      }
      // More may stick to the top now than before: do not leave the line under it.
      const isCoveredMore = coveredAtTop() > was.covered;
      const top = isCoveredMore ? Math.max(was.top, coveredAtTop()) : was.top;
      scrollBy(0, same.line.getBoundingClientRect().top - top);
    };

    const partFor = was => {
      if (!order.length) return 'all';
      if (!was) return order[0];
      if (was.bar != null) return partWith(was.bar);
      return order.includes(was.part) ? was.part : order[0];
    };

    /* ---- drawing ---- */

    const drawWithoutBars = (song, piece) => {
      notes = null;
      lines = [];
      current = 'all';
      paper.classList.remove('inmusic');
      paper.innerHTML = pageWithoutBars(song, piece);
      Core.mount($('.score', paper), document.scrollingElement, [56, coveredAtBottom]);
    };

    const draw = was => {
      const { piece } = Core;
      const song = freshSong();
      notes = Core.notes();
      if (!notes || !piece.geo) {
        drawWithoutBars(song, piece);
        return;
      }
      const start = startPage(song, notes);
      const finish = UI.end(song, notes);
      order = partsOf(notes, start, finish);
      paper.innerHTML = pageWithBars({ song, piece, notes, order, start, finish, extra: extra() });
      const score = $('.score', paper);
      Core.mount(score, document.scrollingElement, [coveredAtTop, coveredAtBottom], true);
      fill(score, notes);
      lines = linesWithBars(score);
      paper.querySelectorAll('.mn').forEach(note => {
        note.dataset.a = firstBarOf(note.dataset.i, notes);
      });
      show(partFor(was));
    };

    /* ---- choosing a part ---- */

    const choose = to => {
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
    };

    const goTo = bar => {
      if (notes && order.length) choose(partWith(bar));
    };

    root.addEventListener('click', event => {
      const button = event.target.closest('[data-go]');
      if (!button) return;
      const { go } = button.dataset;
      choose(isNaN(go) ? go : +go);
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

    return { draw, place, restore, goTo };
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
      // a drill goes on while the page is drawn again
      if (Core.opt.drill) drawDrillButtons(root, Core.opt.drill);
    };
  }

  Object.assign(UI, { map, parted, wire });
})();
