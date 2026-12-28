/* Tests of the editor in core/ui/editor*.js, without a design. Pages and the store are small stand-ins here,
   so that saving can fail on purpose. The real ones have their own tests. */
(() => {
  const here = document.currentScript.src;
  const FILES = ['editor', 'editor-rules', 'editor-dialog', 'editor-toolbar', 'editor-bars', 'editor-notes', 'editor-share', 'editor-start'];
  FILES.forEach(name => {
    const script = document.createElement('script');
    script.async = false; // in this order, and before the tests run
    script.src = new URL(`../../core/ui/${name}.js`, here).href;
    document.head.append(script);
  });

  const ID = 'own_editor_test';
  const BARS = 8;
  const spot = (first, last, t = 'Spot') => ({ b: [first, last], h: 'R', t, w: 'wrong', d: 'do' });
  const emptyPage = () => Editor.rules.complete({ key: 'C major', beat: '4 beats' });

  function songRecord() {
    const notes = [];
    const geo = [];
    for (let bar = 0; bar < BARS; bar++) {
      notes.push([bar, .9, 60 + bar, 0, .9]);
      geo.push([bar + 1, bar, 0, bar * 10 + 5, bar * 10 + 15, 0, 20, 0]);
    }
    const drawn = notes.map((_, i) => `<g class="n" data-i="${i}"><circle cx="${i * 10 + 10}" cy="10" r="1"/></g>`);
    const svg = `<svg viewBox="0 0 100 20"><g>${drawn.join('')}</g></svg>`;
    return { t: 'Test', by: 'Me', data: { notes, len: BARS, geo, pagesvg: [svg], own: [[0]], defs: '', meta: {} } };
  }

  /* Reads only "spot 1-2 R | t | w | d" and "part 1 Name", and calls every other line wrong. */
  function fromText(text, lastBar) {
    const page = emptyPage();
    const errors = [];
    text.split('\n').forEach((line, i) => {
      const spotLine = line.match(/^spot (\d+)-(\d+) R \| (.*) \| (.*) \| (.*)$/);
      const partLine = line.match(/^part (\d+) (.*)$/);
      if (spotLine && +spotLine[2] <= lastBar) page.spots.push({ ...spot(+spotLine[1], +spotLine[2], spotLine[3]) });
      else if (partLine) page.parts.push([+partLine[1], partLine[2]]);
      else if (line.trim()) errors.push({ line: i + 1, message: 'I do not know this line.' });
    });
    return { page, errors };
  }

  /* Runs with stand-ins, an own song that is open, and edit mode on. Puts everything back afterwards. */
  const editing = run => async () => {
    const before = { Pages: window.Pages, store: Core.store, user: Core.state.user };
    const saved = { page: emptyPage(), failing: false, count: 0 };
    Core.store = { put: async () => { if (saved.failing) throw Error('full'); } };
    window.Pages = {
      get: () => saved.page,
      fromText,
      save: async (id, page) => {
        if (saved.failing) throw Error('full');
        saved.page = page;
        saved.count++;
      },
    };
    Core.state.user = { [ID]: songRecord() };
    window.NOTES[ID] = { key: '', beat: '', start: 60, heart: '', form: [[1, BARS, 'Whole piece']], before: [], spots: [], steps: [], ready: [] };
    try {
      await Core.open(ID); // every test has a new record under the same id
      await Editor.edit(ID);
      ok(Editor.session, 'edit mode is on');
      await run(saved);
    } finally {
      Editor.stop();
      delete window.NOTES[ID];
      delete Core.state.saved.check[ID];
      window.Pages = before.Pages;
      Core.store = before.store;
      Core.state.user = before.user;
    }
  };

  /* ---- rules ---- */

  test('editor: parts always start at bar 1 and stay in order', () => {
    const { addPart, coverAll } = Editor.rules;
    const one = addPart(emptyPage(), 5, 'Middle');
    equal(one.parts, [[1, 'Beginning'], [5, 'Middle']]);
    equal(addPart(one, 3, 'Early').parts, [[1, 'Beginning'], [3, 'Early'], [5, 'Middle']]);
    equal(addPart(one, 5, 'New name').parts, [[1, 'Beginning'], [5, 'New name']]);
    equal(addPart(emptyPage(), 1, 'All').parts, [[1, 'All']]);
    equal(coverAll([[5, 'Middle'], [3, 'Early']]), [[1, 'Early'], [5, 'Middle']], 'without the first part');
    equal(coverAll([]), []);
  });

  test('editor: wrong bar numbers get a sentence', () => {
    const { readBars } = Editor.rules;
    equal(readBars('3', '5', 8), { bars: [3, 5] });
    equal(readBars('3', '', 8), { bars: [3, 3] });
    equal(readBars('', '5', 8).field, 'from');
    equal(readBars('0', '5', 8).field, 'from');
    equal(readBars('1.5', '5', 8).field, 'from');
    equal(readBars('two', '5', 8).field, 'from');
    equal(readBars('3', '9', 8).field, 'to');
    ok(readBars('3', '9', 8).error.includes('1 to 8'));
    ok(readBars('5', '3', 8).error.includes('before'));
  });

  test('editor: notes are added, changed and deleted in the order of the bars', () => {
    const { addNote, changeNote, removeNote } = Editor.rules;
    const empty = emptyPage();
    const two = addNote(addNote(empty, 'spots', spot(5, 6, 'B')), 'spots', spot(1, 2, 'A'));
    equal(two.spots.map(each => each.t), ['A', 'B']);
    equal(empty.spots.length, 0, 'the old page stays as it was');
    equal(changeNote(two, 'spots', 0, spot(8, 8, 'C')).spots.map(each => each.t), ['B', 'C']);
    equal(removeNote(two, 'spots', 0).spots.map(each => each.t), ['B']);
    equal(addNote(addNote(empty, 'sing', [4, 5, 'x']), 'sing', [2, 3, 'y']).sing, [[2, 3, 'y'], [4, 5, 'x']]);
  });

  test('editor: a tied note moves to the other hand as a whole', () => {
    const notes = [[0, 1, 60, 0, 3], [0, 1, 64, 0, 1], [1, 1, 60, 0, 0], [2, 1, 60, 0, 0], [3, 1, 60, 0, 1]];
    equal(Editor.rules.tiedNotes(notes, 0), [0, 2, 3]);
    equal(Editor.rules.tiedNotes(notes, 3), [0, 2, 3]);
    equal(Editor.rules.tiedNotes(notes, 1), [1]);
    equal(Editor.rules.tiedNotes(notes, 4), [4]);
  });

  /* ---- edit mode ---- */

  test('editor: two taps choose bars in any order, and a third starts again', editing(async () => {
    Editor.tapBar(5);
    equal([Editor.session.chosen, Editor.session.waiting], [[5, 5], true]);
    Editor.tapBar(3);
    equal([Editor.session.chosen, Editor.session.waiting], [[3, 5], false]);
    equal(Core.range(), [3, 5], 'what Play plays');
    Editor.tapBar(7);
    equal(Editor.session.chosen, [7, 7]);
  }));

  test('editor: a change is saved and can be undone', editing(async saved => {
    await Editor.commit({ page: Editor.rules.addNote(Editor.session.page, 'spots', spot(1, 2)) }, 'Added.');
    equal(saved.page.spots.length, 1);
    await Editor.deleteNote('spots', 0);
    equal(saved.page.spots.length, 0);
    await Editor.undo();
    equal(saved.page.spots.length, 1);
    equal(Editor.session.undo, null);
  }));

  test('editor: a failed save is told, and Try again saves the change', editing(async saved => {
    saved.failing = true;
    await Editor.commit({ page: Editor.rules.addNote(Editor.session.page, 'spots', spot(1, 2)) }, 'Added.');
    ok(Editor.session.problem.startsWith('Not saved'), Editor.session.problem);
    equal(document.querySelector('#ed-bar [data-ed=retry]').hidden, false);
    equal(saved.page.spots.length, 0);
    saved.failing = false;
    await Editor.retry();
    equal(Editor.session.problem, '');
    equal(saved.page.spots.length, 1);
  }));

  test('editor: pasting replaces the page, marks it as AI, and can be undone', editing(async saved => {
    await Editor.commit({ page: Editor.rules.addNote(Editor.session.page, 'spots', spot(1, 2, 'Mine')) }, 'Added.');
    const { page, errors } = Editor.readPage('```\npart 3 Second\nspot 4-5 R | Theirs | w | d\n```', BARS);
    equal(errors, []);
    await Editor.usePage(Editor.rules.complete(page));
    equal(saved.page.spots.map(each => each.t), ['Theirs']);
    equal(saved.page.parts, [[1, 'Second']], 'the first part covers bar 1');
    equal([saved.page.ai, saved.page.key], [true, 'C major']);
    await Editor.undo();
    equal([saved.page.spots[0].t, saved.page.ai], ['Mine', false]);
  }));

  test('editor: wrong lines keep their number, also behind a fence', editing(async () => {
    const { errors } = Editor.readPage('```text\nHere is your page!\nspot 1-2 R | t | w | d\nspot 7-99 R | t | w | d\n```', BARS);
    equal(errors.map(error => error.line), [2, 4]);
  }));

  test('editor: ticks follow their line in the checklist', editing(async () => {
    const withReady = ready => ({ page: { ...Editor.session.page, ready } });
    await Editor.commit(withReady(['one', 'two']), '');
    Core.check(ID, 'r1', true);
    await Editor.commit(withReady(['two', 'one', 'three']), '');
    equal([0, 1, 2].map(i => Core.checked(ID, `r${i}`)), [true, false, false]);
  }));

  test('editor: a note moves to the other hand and back', editing(async () => {
    const { notes } = Core.userSong(ID).data;
    await Editor.moveNote(2);
    equal([notes[2][3], Core.piece.notes[2][3]], [1, 1]);
    await Editor.moveNote(2);
    equal(notes[2][3], 0);
  }));

  test('editor: opening another song ends edit mode', editing(async () => {
    ok(document.querySelector('#ed-bar'));
    const opening = Core.open('waltzam');
    equal(Editor.session, null);
    await opening;
    ok(!document.querySelector('#ed-bar') && !document.body.classList.contains('editing'));
  }));

  test('editor: songs without bars cannot be edited', async () => {
    const messages = [];
    const stopListening = Core.on('error', message => messages.push(message));
    await Editor.edit('own_nothing');
    stopListening();
    equal([Editor.session, messages.length], [null, 1]);
  });
})();
