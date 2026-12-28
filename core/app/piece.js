/* Opening a song: loading its score and working out where every bar stands on the page.

   A piece is {kind, notes, all, html, ...}:
     kind   'svg' for drawn music, 'img' for pictures of a printed score
     notes  [start, length, midi, hand, heard, ...]. Pictures add page, x and y in % of the page
     all    [start, end] of the whole piece in seconds
     html   the pages, ready to show
     geo    [bar, start, page, x0, x1, top, bottom, line, before], one per bar, or missing.
            A bar that begins on the line above has that first half in "before":
            [page, x0, x1, top, bottom, line]
     pages  the svg of every page; for pictures only its view box */
(() => {
  const {emit, state} = Core;

  // this file is in core/app, the scores are in core/scores. An address made here also works from file://
  const SCORE_FOLDER = new URL('../scores/', document.currentScript.src).href;

  const HEARD_NOTE = 'Written down by computer from a live performance. ' +
    "The bar lines follow the player's beat, and a few rhythms are approximate.";
  const MIDI_NOTE = 'Made from a MIDI file, so some rhythms and hand splits may differ from the original.';
  const FREE_NOTE = 'A recorded performance with free timing, so there are no bar lines.';
  const STAFF_NOTE = 'Drawn from a MIDI file, without rests or fingering.';

  /* ---- loading ---- */

  const loading = {};

  /* The scores are script files, because a page opened from disk may not read other files. */
  function loadScore(id) {
    if (window.SCORES && window.SCORES[id]) return Promise.resolve(window.SCORES[id]);
    return loading[id] ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCORE_FOLDER + id + '.js';
      script.onload = () => resolve(window.SCORES[id]);
      script.onerror = () => {
        delete loading[id]; // so the next try loads it again
        reject(Error('score'));
      };
      document.head.append(script);
    });
  }

  /* Puts the symbols that a score shares between its pages into the document, once.
     Found by id and not by selector, because ids of own songs can contain any characters. */
  function addSymbols(id, defs) {
    if (!defs || document.getElementById('defs-' + id)) return;
    const holder = document.createElement('div');
    holder.id = 'defs-' + id;
    holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    holder.setAttribute('aria-hidden', 'true');
    holder.innerHTML = `<svg width="0" height="0"><defs>${defs}</defs></svg>`;
    document.body.append(holder);
  }

  /* ---- pages ---- */

  const drawnSheets = pages => pages
    .map((page, i) => `<div class="sheet" data-p="${i}">${page}</div>`)
    .join('');

  const pictureSheet = (page, file) =>
    `<div class="sheet" data-p="${page}"><img src="scores/${file}.png" alt="Page ${page} of the score"></div>`;

  /* Where every bar and line of a printed page (a picture) stands. Units: page width = 100.
     bars = [start, page, x0, x1, top, bottom] in % of the page.
     cuts = for each page the [top, bottom] of its lines, where the halfway point is not good enough.
     tall = height of a page divided by its width. */
  function pictureGeometry(bars, from, to, cuts = {}, tall = 1.4146) {
    const pages = [];
    const geo = [];
    const lineTops = {}; // for each page the top of every line
    bars.forEach(([, page, , , top]) => {
      const tops = lineTops[page] ??= [];
      if (!tops.includes(top)) tops.push(top);
    });

    let number = 0;
    bars.forEach(([start, page, x0, x1, barTop, barBottom]) => {
      if (start < from - .05 || start >= to - .05) return;
      pages[page] ??= `viewBox="0 0 100 ${100 * tall}"`;

      const tops = lineTops[page];
      const line = tops.indexOf(barTop);
      const cut = (cuts[page] || [])[line];
      let top;
      let bottom;
      if (cut) {
        [top, bottom] = cut;
      } else {
        // cut halfway between two lines; the first and last line get some room at the edge
        const nextTop = tops[line + 1];
        if (line) {
          const above = bars.find(bar => bar[1] === page && bar[4] === tops[line - 1]);
          top = (above[5] + barTop) / 2;
        } else {
          top = Math.max(0, barTop - 4.4);
        }
        bottom = nextTop != null ? (barBottom + nextTop) / 2 : Math.min(95.5, barBottom + 2.6);
      }
      number++;
      geo.push([number, start, page, x0, x1, +(top * tall).toFixed(2), +(bottom * tall).toFixed(2), line]);
    });
    return {geo, pages, tall};
  }

  /* ---- the kinds of songs ---- */

  async function classicalPiece(song) {
    const data = await loadScore(song.id);
    addSymbols(song.id, data.defs);
    return {
      kind: 'svg',
      notes: data.notes,
      all: [0, data.len],
      geo: data.bars,
      pages: data.pages,
      own: data.own,
      html: drawnSheets(data.pages),
    };
  }

  /* A bought score, or one part of it. */
  function boughtPiece(song) {
    const data = window.MUSIC[song.m];
    let from = 0;
    let to = data.len;
    if (song.part != null) {
      const next = data.parts[song.part + 1];
      from = data.parts[song.part][1];
      if (next) to = next[1];
    }
    const piece = {
      kind: 'img',
      notes: data.notes,
      all: [Math.max(0, from - .15), to],
      bars: data.bars,
    };

    // with teacher's notes it is shown line by line, otherwise as whole pages
    if (window.NOTES[song.id]) {
      return {
        ...piece,
        ...pictureGeometry(data.bars, from, to, (window.MUSIC.cuts || {})[song.m]),
        src: (page, line) => `scores/lines/${song.m}-${page}-${line}.png`,
        html: '',
      };
    }
    const inside = data.notes.filter(note => note[0] >= from - .3 && note[0] < to - .3);
    const pages = [...new Set(inside.map(note => note[5]))].sort((a, b) => a - b);
    const fileName = page => song.m + '-' + (song.m === 'medley' ? String(page).padStart(2, '0') : page);
    return {
      ...piece,
      parts: song.goal ? data.parts : null,
      html: pages.map(page => pictureSheet(page, fileName(page))).join(''),
    };
  }

  /* An own song, or one from music/songs.js. */
  function otherPiece(song) {
    const data = song.user ? state.user[song.id].data : song.e;
    const hasNotes = !!window.NOTES[song.id];
    const base = {notes: data.notes, all: [0, data.len]};
    addSymbols(song.id, data.defs);

    if (data.pages && hasNotes) {
      return {
        ...base,
        kind: 'img',
        bars: data.bars,
        ...pictureGeometry(data.bars, 0, data.len, ((window.MUSIC || {}).cuts || {})[song.id], data.tall),
        src: (page, line) => `scores/lines/${song.id}-${page}-${line}.png`,
        html: '',
      };
    }
    if (data.pages) {
      return {
        ...base,
        kind: 'img',
        bars: data.bars,
        html: data.pages.map((file, i) => pictureSheet(i + 1, file)).join(''),
      };
    }

    // songs with meta come from MusicXML, so nothing about them is a guess
    const drawn = {...base, kind: 'svg'};
    if (data.geo && hasNotes) {
      const origin = data.heard ? 'heard' : 'midi';
      return {
        ...drawn,
        geo: data.geo,
        pages: data.pagesvg,
        own: data.own,
        html: drawnSheets(data.pagesvg),
        note: data.meta ? undefined : origin,
      };
    }
    if (data.pagesvg) {
      return {
        ...drawn,
        html: `<div class="sheet">${data.pagesvg[0]}</div>`,
        note: data.meta ? undefined : MIDI_NOTE,
      };
    }
    if (data.svg) {
      return {
        ...drawn,
        html: `<div class="sheet">${data.svg}</div>`,
        note: data.heard ? HEARD_NOTE : MIDI_NOTE,
      };
    }
    return {
      ...drawn,
      html: `<div class="sheet">${Core.drawStaff(data)}</div>`,
      note: data.free ? FREE_NOTE : STAFF_NOTE,
    };
  }

  function loadPiece(song) {
    if (song.tab === 'c') return classicalPiece(song);
    return song.m ? boughtPiece(song) : otherPiece(song);
  }

  /* ---- opening ---- */

  let openings = 0;

  async function open(id) {
    Core.stop();
    const song = Core.all().find(other => other.id === id);
    if (!song) return;

    // say so at once, and let the page show it before the work starts
    emit('opening', song);
    if (state.piece) await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)));

    const mine = ++openings;
    let piece;
    try {
      piece = await loadPiece(song);
    } catch (e) {
      emit('error', 'This score did not load. Check that the “core/scores” folder is still next to the app.');
      return;
    }
    if (mine !== openings) return; // another song was chosen in the meantime

    [piece.a, piece.b] = piece.all;
    state.song = song;
    state.piece = piece;
    state.pos = piece.a;
    state.spotIx = -1;
    state.opt = {speed: 100, hand: 'b', loop: false, rub: state.opt.rub, drill: null};
    state.saved.last = id;
    Core.save();
    emit('song', song);
  }

  /* ---- where things stand ---- */

  const viewBoxes = new Map();

  /* The view box of a page as [x, y, width, height]. */
  function viewBox(page) {
    let box = viewBoxes.get(page);
    if (!box) {
      box = page.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
      viewBoxes.set(page, box);
    }
    return box;
  }

  /* The bar that sounds at this time, as an entry of geo. */
  function barAt(time) {
    const geo = state.piece && state.piece.geo;
    if (!geo) return null;
    let low = 0;
    let high = geo.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (geo[middle][1] <= time + .02) low = middle;
      else high = middle - 1;
    }
    return geo[low];
  }

  /* When the bar at this place in geo ends. */
  function barEnd(index) {
    const next = state.piece.geo[index + 1];
    return next ? next[1] : state.piece.all[1];
  }

  /* When a bar starts. A bar after the last one starts at the end of the piece. */
  function barTime(number) {
    const bar = state.piece.geo.find(other => other[0] >= number);
    return bar ? bar[1] : state.piece.all[1];
  }

  /* The name of the line a bar stands on: page-line, as in .line[data-l="0-2"] */
  const lineKey = bar => bar[2] + '-' + bar[7];

  /* Where a moment sits on the page: line, and % across. */
  function where(time) {
    const bar = barAt(time);
    if (!bar) return null;
    const [number, start, page, x0, x1] = bar;
    const end = barEnd(state.piece.geo.indexOf(bar));
    const progress = Math.min(1, Math.max(0, (time - start) / (end - start || 1)));
    const [left, , width] = viewBox(state.piece.pages[page]);
    return {
      line: lineKey(bar),
      x: (x0 + progress * (x1 - x0) - left) / width * 100,
      bar: number,
    };
  }

  /* Bars from to to as boxes, one per line of music: x, y, w, h in % of the page,
     and x0, x1, y0, y1 in the units of the view box (vb). */
  function boxes(from, to, geo = state.piece && state.piece.geo, pages = state.piece && state.piece.pages) {
    const found = [];
    (geo || []).filter(bar => bar[0] >= from && bar[0] <= to).forEach(bar => {
      const [, , page, x0, x1, top, bottom, line, before] = bar;
      if (before) {
        found.push({page: before[0], sys: before[5], x0: before[1], x1: before[2], y0: before[3], y1: before[4]});
      }
      const last = found[found.length - 1];
      if (last && last.page === page && last.sys === line) last.x1 = x1;
      else found.push({page, sys: line, x0, x1, y0: top, y1: bottom});
    });
    return found.map(box => {
      const vb = viewBox(pages[box.page]);
      const [left, top, width, height] = vb;
      return {
        ...box,
        vb,
        x: (box.x0 - left) / width * 100,
        y: (box.y0 - top) / height * 100,
        w: (box.x1 - box.x0) / width * 100,
        h: (box.y1 - box.y0) / height * 100,
      };
    });
  }

  Object.assign(Core, {open, viewBox, lineKey, barAt, barEnd, barTime, where, boxes});
})();
