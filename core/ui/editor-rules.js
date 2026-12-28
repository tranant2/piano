/* EDITOR, rules: changes to the page object, without any looks. See "Learning page" in docs/CONTRACT.md.
   Every function gives a new page and leaves the old one as it was, so Undo can go back to it. */
(() => {
  const FIRST_PART = 'Beginning';

  /* A copy with every field, so nobody has to ask whether a list is there. */
  function complete(page) {
    const empty = { key: '', beat: '', ai: false, parts: [], before: [], spots: [], sing: [], drills: [], ready: [] };
    return { ...empty, ...JSON.parse(JSON.stringify(page || {})) };
  }

  /* ---- bars ---- */

  /* Reads two typed bar numbers. An empty last bar means one single bar.
     Gives {bars: [first, last]}, or {error, field} where field is 'from' or 'to'. */
  function readBars(from, to, lastBar) {
    const isBar = number => Number.isInteger(number) && number >= 1 && number <= lastBar;
    const read = text => String(text).trim() === '' ? NaN : Number(text);
    const error = `Type a bar number from 1 to ${lastBar}.`;
    const first = read(from);
    if (!isBar(first)) return { error, field: 'from' };
    const last = String(to).trim() === '' ? first : read(to);
    if (!isBar(last)) return { error, field: 'to' };
    if (last < first) return { error: 'The last bar comes before the first bar.', field: 'to' };
    return { bars: [first, last] };
  }

  /* ---- hard spots, tips and drills. kind is the name of the list: spots, sing or drills ---- */

  const barsOf = (kind, note) => kind === 'sing' ? [note[0], note[1]] : note.b;

  const byBar = (kind, notes) => notes.sort((a, b) => barsOf(kind, a)[0] - barsOf(kind, b)[0]);

  function addNote(page, kind, note) {
    return { ...page, [kind]: byBar(kind, [...page[kind], note]) };
  }

  function changeNote(page, kind, index, note) {
    const notes = page[kind].map((other, i) => i === index ? note : other);
    return { ...page, [kind]: byBar(kind, notes) };
  }

  function removeNote(page, kind, index) {
    return { ...page, [kind]: page[kind].filter((_, i) => i !== index) };
  }

  /* ---- parts. Only first bars are kept, so the parts always cover every bar ---- */

  /* Puts parts in order. The first one starts at bar 1, because every bar needs a part to be seen.
     So a part can be taken out of the list, and its bars go to the part before it. */
  function coverAll(parts) {
    const inOrder = parts.map(part => [...part]).sort((a, b) => a[0] - b[0]);
    if (inOrder.length) inOrder[0][0] = 1;
    return inOrder;
  }

  /* Starts a part at a bar. A part that already starts there gets the new name. */
  function addPart(page, bar, name) {
    const others = page.parts.filter(part => part[0] !== bar);
    if (!others.length && bar > 1) others.push([1, FIRST_PART]);
    return { ...page, parts: coverAll([...others, [bar, name]]) };
  }

  /* ---- notes ---- */

  /* A tied note is written as two or more notes, and all of them belong to one hand.
     Gives the places of the whole chain. note = [start, length, midi, hand, heard]; heard is 0 after a tie. */
  function tiedNotes(notes, index) {
    const near = (a, b) => Math.abs(a - b) < .02;
    const follows = (before, after) =>
      after[4] === 0 && after[2] === before[2] && after[3] === before[3] && near(before[0] + before[1], after[0]);
    const chain = [index];
    let first = notes[index];
    while (first[4] === 0) {
      const place = notes.findIndex(note => note !== first && follows(note, first));
      if (place < 0 || chain.includes(place)) break;
      chain.unshift(place);
      first = notes[place];
    }
    let last = notes[index];
    for (;;) {
      const place = notes.findIndex(note => note !== last && follows(last, note));
      if (place < 0 || chain.includes(place)) break;
      chain.push(place);
      last = notes[place];
    }
    return chain;
  }

  Editor.rules = {
    complete, readBars, barsOf, addNote, changeNote, removeNote, coverAll, addPart, tiedNotes,
  };
})();
