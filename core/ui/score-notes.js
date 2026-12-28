/* NOTES BESIDE THE SCORE: hard spots, tips on musicality, rubato and theory, and the pencil rings.
   Core.boxes(first, last) says where bars stand: one box for each line of music, in % of the page. */
(() => {
  const { $, esc } = Core;

  const story = () => window.STORY[Core.song.id] || {};

  /* musicality tips and rubato marks of this song */
  const songs = () => story().sing || [];
  const rubs = () => (story().rub || { marks: [] }).marks;

  const barsButton = (bars, sign) =>
    `<button data-bars="${esc(bars[0])},${esc(bars[1])}"><i>${sign}</i><small>${UI.barsText(bars)}</small></button>`;

  const handText = hand => UI.HAND[hand].toLowerCase();

  /* where a tip comes from */
  function src(key) {
    const source = key && window.TIPSRC[key];
    return source ? `<small class="why">${UI.sourceLink(source[1], `After ${source[0]}`)}</small>` : '';
  }

  const words = spot => `<p class="bad">${esc(spot.w)}</p><p class="fix">${esc(spot.d)}</p>`;

  /* one hard spot as a written note. Tap its title to hear it */
  function note(spot, i, extra = '') {
    return `<section class="mn" data-i="${i}" ${extra}>`
      + `<button data-spot="${i}"><i>${i + 1}</i><b>${esc(spot.t)}</b>`
      + `<small>${UI.barsText(spot.b)}, ${handText(spot.h)}</small></button>`
      + `${words(spot)}${src(spot.u)}</section>`;
  }

  /* a tip on musicality, written next to its bars */
  function sing([first, last, text, source], i, extra = '') {
    return `<section class="mn mu" data-i="m${i}" ${extra}>${barsButton([first, last], '♪')}`
      + `<p>${esc(text)}</p>${src(source)}</section>`;
  }

  /* a theory tip */
  function theory([first, last, text], i, extra = '') {
    return `<section class="mn th" data-i="t${i}" ${extra}>${barsButton([first, last], '♮')}`
      + `<p>${esc(text)}</p></section>`;
  }

  const RUBATO_KIND = {
    h: 'Linger, then catch up',
    b: 'Bend, then give it back',
    p: 'Press forward',
    r: 'Slow down',
  };

  const RUBATO_REASON = {
    s: 'Printed in the score',
    m: 'Measured in a recording',
    t: 'Teaching advice',
    c: 'Where pianists usually slow',
    j: 'A suggestion from reading the score',
  };

  /* a rubato tip: Play turns rubato on, and the reason is always given */
  function rubato([first, last, , kind, , reason, text], i, extra = '') {
    // Teaching advice has its own source for each song.
    const source = reason == 't' ? window.RUBSRC.t[Core.song.id] : window.RUBSRC[reason];
    const reasonText = RUBATO_REASON[reason];
    const why = source ? UI.sourceLink(source[1], `${reasonText}: ${source[0]}`) : reasonText;
    const hands = kind == 'h' ? 'right hand only' : 'both hands';
    return `<section class="mn ru" data-i="r${i}" ${extra}>`
      + `<button data-rub="${esc(first)},${esc(last)}"><i>~</i><b>${RUBATO_KIND[kind]}</b>`
      + `<small>${UI.barsText([first, last])}, ${hands}</small></button>`
      + `<p>${esc(text)}</p><small class="why">${why}</small></section>`;
  }

  /* ---- placing ---- */

  const lineOf = (score, box) => $(`.line[data-l="${box.page}-${box.sys}"]`, score);

  // The box for notes under a line of music. It is made when the first note needs it.
  function boxUnder(line) {
    const next = line.nextElementSibling;
    if (next && next.classList.contains('under')) return next;
    const under = document.createElement('div');
    under.className = 'under';
    line.after(under);
    return under;
  }

  /* score cut into lines, with each note under a line of its bars.
     spotsAtStart: hard spots stand under the first line of their bars, otherwise under the last.
     withTheory: also write the drills and the theory tips */
  function written(score, notes, spotsAtStart, withTheory) {
    const put = (first, last, toHtml, atStart = true) => {
      const boxes = Core.boxes(first, last);
      const box = atStart ? boxes[0] : boxes[boxes.length - 1];
      const position = `data-x="${box.x}" data-w="${box.w}"`;
      boxUnder(lineOf(score, box)).insertAdjacentHTML('beforeend', toHtml(position));
    };
    notes.spots.forEach((spot, i) => {
      put(spot.b[0], spot.b[1], position => note(spot, i, position), spotsAtStart);
    });
    songs().forEach((tip, i) => put(tip[0], tip[1], position => sing(tip, i, position)));
    rubs().forEach((mark, i) => put(mark[0], mark[1], position => rubato(mark, i, position)));
    if (!withTheory) return;
    UI.tech().forEach((drill, i) => put(drill.b[0], drill.b[1], position => UI.drill(drill, i, position)));
    const harmony = window.THEORY[Core.song.id];
    if (harmony) harmony.tips.forEach((tip, i) => put(tip[0], tip[1], position => theory(tip, i, position)));
  }

  /* a wobbly pencil ring, a little different each time */
  function ring(seed) {
    const wobble = n => Math.sin(seed * 7.3 + n * 4.1) * 2.2;
    const path = `M${14 + wobble(1)} ${6 + wobble(2)}`
      + `C${45 + wobble(3)} ${-1 + wobble(4)} ${96 + wobble(5)} ${0 + wobble(6)} ${98 + wobble(7) / 2} ${44 + wobble(8)}`
      + `S${72 + wobble(9)} ${101 + wobble(1) / 2} ${40 + wobble(2)} ${98 + wobble(3) / 2}`
      + `S${0 + wobble(4) / 2} ${84 + wobble(5)} ${2 + wobble(6) / 2} ${46 + wobble(7)}`
      + `S${22 + wobble(8)} ${1 + wobble(9) / 2} ${60 + wobble(1)} ${4 + wobble(2) / 2}`;
    return '<svg viewBox="-3 -3 106 106" preserveAspectRatio="none" aria-hidden="true">'
      + `<path d="${path}"/></svg>`;
  }

  function ringElement(spot, i, box, boxNumber, isLine) {
    const el = document.createElement('div');
    el.className = `ring h${spot.h}`;
    el.dataset.i = i;
    const top = isLine ? 0 : box.y;
    const height = isLine ? 100 : box.h;
    el.style.cssText = `left:${box.x}%;width:${box.w}%;top:${top}%;height:${height}%`;
    // A spot over two lines has two rings, but only the first has the number.
    const number = `<button data-spot="${i}" aria-label="Note ${i + 1}: ${esc(spot.t)}">${i + 1}</button>`;
    el.innerHTML = ring(i * 3 + boxNumber) + (boxNumber == 0 ? number : '');
    return el;
  }

  /* draw a ring over the bars of every hard spot, with its number, and an invisible anchor for every other tip */
  function marks(score, notes) {
    // A score that is not cut into lines has whole pages instead.
    const pageOf = box => $(`.sheet[data-p="${box.page}"]`, score);

    notes.spots.forEach((spot, i) => {
      Core.boxes(spot.b[0], spot.b[1]).forEach((box, boxNumber) => {
        const line = lineOf(score, box);
        const place = line || pageOf(box);
        if (place) place.append(ringElement(spot, i, box, boxNumber, !!line));
      });
    });

    const addAnchor = ([first, last], key) => {
      const box = Core.boxes(first, last)[0];
      const line = lineOf(score, box);
      const place = line || pageOf(box);
      if (!place) return;
      const top = line ? 0 : box.y;
      place.insertAdjacentHTML('beforeend',
        `<i class="anchor" data-i="${key}" style="position:absolute;left:${box.x}%;top:${top}%"></i>`);
    };
    songs().forEach((tip, i) => addAnchor(tip, `m${i}`));
    rubs().forEach((mark, i) => addAnchor(mark, `r${i}`));
  }

  Object.assign(UI, { songs, rubs, src, words, note, sing, theory, rubato, written, ring, marks });
})();
