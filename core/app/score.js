/* The score on the page: showing it, cutting it into lines, cut-outs, taps, lights and scrolling. */
(() => {
  const {$, emit, state} = Core;

  const SVG = 'http://www.w3.org/2000/svg';

  function svgElement(name, attributes) {
    const element = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  /* Adds every drawn note inside root to the list: index in piece.notes → elements. */
  function collectNotes(root, elements) {
    root.querySelectorAll('.n').forEach(note => (elements[note.dataset.i] ??= []).push(note));
  }

  /* The start time of the note that was tapped, or null. */
  function tappedTime(event) {
    const note = event.target.closest('.n');
    return note ? state.piece.notes[+note.dataset.i][0] : null;
  }

  /* ---- showing the score ---- */

  /* element shows the score. scroller = what moves when the music goes on.
     covered = [top, bottom], the pixels hidden under bars; a number or a function each.
     split = cut the pages into single lines. */
  function mount(element, scroller, covered, split) {
    state.score = element;
    state.scroller = scroller || element;
    state.covered = covered || [0, 0];
    const piece = state.piece;
    if (!piece) return;

    element.innerHTML = piece.html;
    if (split && piece.geo) cutIntoLines(element);
    element.onclick = tap;
    piece.cutNotes = null;
    piece.scoreNotes = [];
    collectNotes(element, piece.scoreNotes);

    // a part of a longer score starts somewhere down the pages: go there once the pictures have their size
    if (piece.kind === 'img' && piece.all[0] > 0) {
      const first = piece.notes.find(note => note[0] >= piece.all[0]);
      const pictures = [...element.querySelectorAll('img')];
      Promise.all(pictures.map(img => img.decode ? img.decode().catch(() => {}) : 0)).then(() => {
        if (state.score === element && !state.playing) showNote(first, true);
      });
    }
    emit('score', element);
  }

  /* Cuts every page into single lines of music, so a design can write between them:
     .line[data-l="page-line"] */
  function cutIntoLines(element) {
    if (state.piece.src) addPictureLines(element);
    else cutDrawnPages(element);
  }

  function addPictureLines(element) {
    const piece = state.piece;
    let lastKey = '';
    piece.geo.forEach(bar => {
      const key = Core.lineKey(bar);
      if (key === lastKey) return;
      lastKey = key;
      const [number, , page, , , top, bottom, line] = bar;
      const height = (bottom - top).toFixed(2);
      const size = `y="${top}" width="100" height="${height}"`;
      const image = `<image href="${piece.src(page, line)}" ${size} preserveAspectRatio="none"/>`;
      const svg = `<svg viewBox="0 ${top} 100 ${height}">${image}</svg>`;
      const barNumber = `<span class="bno">${number}</span>`;
      element.insertAdjacentHTML('beforeend', `<div class="line" data-l="${key}">${svg}${barNumber}</div>`);
    });
  }

  function cutDrawnPages(element) {
    const piece = state.piece;

    // one bar of every line, for the height of the line
    const lineBars = {};
    piece.geo.forEach(bar => {
      const before = bar[8];
      if (before) lineBars[before[0] + '-' + before[5]] ??= [bar[0], bar[1], ...before];
      lineBars[Core.lineKey(bar)] ??= bar;
    });

    element.querySelectorAll('.sheet').forEach(sheet => {
      const page = +sheet.dataset.p;
      const pageSvg = $('svg', sheet);
      const box = Core.viewBox(piece.pages[page]);
      const lines = Object.values(lineBars)
        .filter(bar => bar[2] === page)
        .sort((a, b) => a[7] - b[7]);

      const lineSvgs = lines.map(bar => {
        const [, , , , , top, bottom] = bar;
        const line = document.createElement('div');
        const svg = pageSvg.cloneNode(false);
        line.className = 'line';
        line.dataset.l = Core.lineKey(bar);
        svg.setAttribute('viewBox', `${box[0]} ${top} ${box[2]} ${(bottom - top).toFixed(1)}`);
        line.append(svg);
        element.append(line);
        return svg;
      });

      const signs = [...pageSvg.children];
      // measured before anything moves
      const lineOfSign = piece.own ? piece.own[page] : findLines(signs, lines, pageSvg, box);
      signs.forEach((sign, i) => lineSvgs[lineOfSign[i]].append(sign));
      sheet.remove();
    });
  }

  /* Where each sign really sits decides its line. Notes follow their bar,
     except small notes that already stand on the next line. */
  function findLines(signs, lines, pageSvg, box) {
    const pageRect = pageSvg.getBoundingClientRect();
    return signs.map(sign => {
      const rect = sign.getBoundingClientRect();
      const y = box[1] + ((rect.top + rect.bottom) / 2 - pageRect.top) / pageRect.height * box[3];
      const nearest = lines.findIndex(bar => y < bar[6]);
      const line = nearest < 0 ? lines.length - 1 : nearest;

      const note = sign.matches('.n') ? sign : $('.n', sign);
      if (!note) return line;
      const key = Core.lineKey(Core.barAt(state.piece.notes[note.dataset.i][0]));
      const ownLine = lines.findIndex(bar => Core.lineKey(bar) === key);
      if (ownLine < 0 || line === ownLine + 1) return line;
      const [, , , , , top, bottom] = lines[ownLine];
      return y > top - 3 && y < bottom + 3 ? ownLine : line;
    });
  }

  /* ---- cut-outs ---- */

  /* The page as html, but showing only this part of it. */
  function pageWithView(page, x, y, width, height) {
    return state.piece.pages[page].replace(/viewBox="[^"]+"/, `viewBox="${x} ${y} ${width} ${height}"`);
  }

  /* A cut-out of the score showing only the lines that hold bars from to to. */
  function excerpt(element, from, to) {
    const piece = state.piece;
    element.innerHTML = '';
    if (!piece || !piece.geo) return;

    Core.boxes(from, to).forEach(box => {
      const [left, , width] = box.vb;
      const cut = document.createElement('div');
      cut.className = 'cut';
      cut.innerHTML = pageWithView(box.page, left, box.y0, width, (box.y1 - box.y0).toFixed(1));
      const svg = $('svg', cut);
      svg.prepend(svgElement('rect', {
        x: box.x0,
        y: box.y0 + .4,
        width: box.x1 - box.x0,
        height: box.y1 - box.y0 - .8,
        class: 'zone',
      }));

      // drop notes outside this line to keep it light
      const lineBars = piece.geo.filter(bar => bar[2] === box.page && bar[7] === box.sys);
      const start = lineBars[0][1] - .02;
      const next = piece.geo[piece.geo.indexOf(lineBars[lineBars.length - 1]) + 1];
      const end = next ? next[1] : 1e9;
      svg.querySelectorAll('.n').forEach(note => {
        const time = piece.notes[note.dataset.i][0];
        if (time < start || time >= end + .02) note.remove();
      });

      element.append(cut);
      cut.scrollLeft = (box.x0 - left) / width * cut.scrollWidth - 20;
    });

    piece.cutNotes = [];
    collectNotes(element, piece.cutNotes);
    element.onclick = event => {
      const time = tappedTime(event);
      if (time !== null) Core.start(time);
    };
  }

  /* Only the chosen bars, cut out of the score at one common size.
     list = [[element, from, to], ...] */
  function snips(list) {
    const piece = state.piece;
    state.score = null;
    piece.scoreNotes = null;
    piece.cutNotes = [];
    if (!piece.geo) return;

    list.forEach(([element, from, to]) => {
      element.innerHTML = Core.boxes(from, to).map(box => {
        // the first bar of a line keeps its clef and key
        const firstOfLine = piece.geo.find(bar => bar[2] === box.page && bar[7] === box.sys);
        const x0 = firstOfLine && firstOfLine[3] >= box.x0 - .1 ? 2 : box.x0;
        const width = (box.x1 - x0 + 1.5).toFixed(1);
        const svg = pageWithView(box.page, (x0 - 1).toFixed(1), box.y0, width, (box.y1 - box.y0).toFixed(1));
        return `<div class="snip" style="--mm:${width}">${svg}</div>`;
      }).join('');

      const start = Core.barTime(from) - .35;
      const end = Core.barTime(to + 1) + .02;
      element.querySelectorAll('.n').forEach(note => {
        const time = piece.notes[note.dataset.i][0];
        if (time < start || time > end) note.remove();
      });
      collectNotes(element, piece.cutNotes);
      element.onclick = event => {
        const time = tappedTime(event);
        if (time !== null) Core.playFrom(time);
      };
    });
  }

  /* ---- lighting the notes that sound ---- */

  /* Lights a note and returns the elements to give to unlightNote later.
     Drawn notes change colour; on a picture a dot is added. */
  function lightNote(index) {
    const piece = state.piece;
    const note = piece.notes[index];

    if (piece.src) {
      const bar = Core.barAt(note[0]);
      const svg = state.score && $(`.line[data-l="${Core.lineKey(bar)}"]>svg`, state.score);
      if (!svg || note[5] !== bar[2]) return [];
      const dot = svgElement('circle', {cx: note[6], cy: note[7] * piece.tall, r: .85, class: 'hotdot hot'});
      svg.append(dot);
      return [dot];
    }

    if (piece.kind === 'img') {
      const sheet = state.score && $(`.sheet[data-p="${note[5]}"]`, state.score);
      if (!sheet) return [];
      const dot = document.createElement('i');
      dot.className = 'dot';
      dot.style.left = note[6] + '%';
      dot.style.top = note[7] + '%';
      sheet.append(dot);
      return [dot];
    }

    const elements = [
      ...((piece.scoreNotes && piece.scoreNotes[index]) || []),
      ...((piece.cutNotes && piece.cutNotes[index]) || []),
    ];
    elements.forEach(element => element.classList.add('hot'));
    return elements;
  }

  function unlightNote(elements) {
    elements.forEach(element => {
      if (element.matches('.dot, .hotdot')) element.remove();
      else element.classList.remove('hot');
    });
  }

  /* ---- scrolling ---- */

  /* The element that holds a note, and which part of its height matters (0 = top, 1 = bottom). */
  function findPlace(note) {
    const {piece, score} = state;

    if (piece.geo) {
      const bar = Core.barAt(note[0]);
      // small notes before a bar line can be printed on the next line of music
      const drawn = firstElementOf(note);
      const printedOn = drawn && drawn.closest('.line');
      const line = printedOn && !printedOn.hidden ? printedOn : $(`.line[data-l="${Core.lineKey(bar)}"]`, score);
      if (line) return {element: line, from: 0, to: 1};
      const [, , page, , , top, bottom] = bar;
      const [, pageTop, , pageHeight] = Core.viewBox(piece.pages[page]);
      return {
        element: $(`.sheet[data-p="${page}"]`, score),
        from: (top - pageTop) / pageHeight,
        to: (bottom - pageTop) / pageHeight,
      };
    }

    if (piece.kind === 'img') {
      const [, , , , , page, , y] = note;
      const bar = piece.bars.find(other => other[1] === page && y >= other[4] - 1 && y <= other[5] + 1);
      return {
        element: $(`.sheet[data-p="${page}"]`, score),
        from: (bar ? bar[4] : y - 5) / 100,
        to: (bar ? bar[5] : y + 7) / 100,
      };
    }

    return {element: firstElementOf(note), from: 0, to: 1};
  }

  function firstElementOf(note) {
    const {notes, scoreNotes} = state.piece;
    return (scoreNotes[notes.indexOf(note)] || [])[0];
  }

  const inPixels = size => typeof size === 'function' ? size() : +size;

  /* Scrolls so that a note can be seen. jump = move even when it can be seen already. */
  function showNote(note, jump) {
    const {piece, score, scroller, covered} = state;
    if (!score || !note || !score.isConnected || score.offsetParent === null) return;
    const {element, from, to} = findPlace(note);
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (!rect.width) return;

    const isWholePage = scroller === document.scrollingElement;
    const scrollerTop = isWholePage ? 0 : scroller.getBoundingClientRect().top;
    const scrollerHeight = isWholePage ? innerHeight : scroller.clientHeight;
    const y = rect.top + rect.height * from - scrollerTop + scroller.scrollTop;
    const isSingleNote = !piece.geo && piece.kind === 'svg';
    const height = Math.max(rect.height * (to - from), isSingleNote ? 110 : 0);
    const coveredTop = inPixels(covered[0]);
    const top = scroller.scrollTop + coveredTop;
    const bottom = scroller.scrollTop + scrollerHeight - inPixels(covered[1]);

    // on a small screen a line can be wider than the page
    if (piece.geo && score.scrollWidth > score.clientWidth + 4) scrollSideways(note, element, jump);

    if (jump || y < top - 2 || y + height > bottom) scroller.scrollTop = Math.max(0, y - coveredTop - 10);
  }

  function scrollSideways(note, element, jump) {
    const {piece, score} = state;
    let x;
    let leftEdge;
    let rightEdge;
    if (piece.src) {
      x = Core.where(note[0]).x / 100 * element.offsetWidth - score.scrollLeft;
      leftEdge = 20;
      rightEdge = score.clientWidth - 60;
    } else {
      const noteElement = firstElementOf(note);
      if (!noteElement) return;
      x = noteElement.getBoundingClientRect().left - score.getBoundingClientRect().left;
      leftEdge = 10;
      rightEdge = score.clientWidth - 40;
    }
    if (jump || x < leftEdge || x > rightEdge) score.scrollLeft += x - 60;
  }

  /* ---- taps: play from the note that was tapped ---- */

  function tap(event) {
    const piece = state.piece;
    if (piece.src) return tapPictureLine(event);
    if (piece.kind === 'img') return tapPicturePage(event);
    const time = tappedTime(event);
    if (time !== null) Core.playFrom(time);
  }

  function tapPictureLine(event) {
    const piece = state.piece;
    const svg = event.target.closest('.line>svg');
    if (!svg) return;
    const [page, line] = svg.parentNode.dataset.l.split('-').map(Number);
    const rect = svg.getBoundingClientRect();
    const box = svg.viewBox.baseVal;
    const x = (event.clientX - rect.left) / rect.width * 100;
    const y = box.y + (event.clientY - rect.top) / rect.height * box.height;
    playNearest(
      note => note[5] === page && Core.barAt(note[0])[7] === line,
      note => (note[6] - x) ** 2 + (note[7] * piece.tall - y) ** 2,
    );
  }

  function tapPicturePage(event) {
    const sheet = event.target.closest('.sheet');
    if (!sheet) return;
    const page = +sheet.dataset.p;
    const rect = sheet.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 100;
    const y = (event.clientY - rect.top) / rect.height * 100;
    // a page is 1.41 times as tall as it is wide
    playNearest(
      note => note[5] === page,
      note => (note[6] - x) ** 2 + ((note[7] - y) * 1.41) ** 2,
    );
  }

  /* On a picture the notes are only places. Plays from the nearest one, if it is near enough. */
  function playNearest(isHere, distanceTo) {
    const {notes, all} = state.piece;
    let nearest = null;
    let smallest = 60;
    notes.forEach(note => {
      if (note[0] < all[0] || note[0] >= all[1] || !isHere(note)) return;
      const distance = distanceTo(note);
      if (distance < smallest) {
        smallest = distance;
        nearest = note;
      }
    });
    if (nearest) Core.playFrom(nearest[0]);
  }

  Object.assign(Core, {mount, excerpt, snips, lightNote, unlightNote, showNote});
})();
