/* Tests of the editor in core/ui/editor*.js, without a design. Only the store is a stand-in,
   so that saving can fail on purpose. */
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
    return { t: 'Test', by: 'Me', data: { notes, len: BARS, geo, pagesvg: [svg], own: [[0]], defs: '', meta: { key: 'C major', beat: '4 beats' } } };
  }

  /* Runs with a stand-in store, an own song that is open, and edit mode on. Puts everything back afterwards.
     run gets saved: saved.page() is the page in the store, and saved.failing makes the store fail. */
  const editing = run => async () => {
    const before = { store: Core.store, user: Core.state.user };
    let stored = null;
    const saved = { failing: false, page: () => Pages.fromText(stored.page, BARS).page };
    Core.store = {
      put: async (id, record) => {
        if (saved.failing) throw Error('full');
        stored = structuredClone(record);
      },
    };
    Core.state.user = { [ID]: songRecord() };
    Pages.register(ID);
    try {
      await Core.open(ID); // every test has a new record under the same id
      await Editor.edit(ID);
      ok(Editor.session, 'edit mode is on');
      await run(saved);
    } finally {
      Editor.stop();
      delete window.NOTES[ID];
      delete window.STORY[ID];
      delete window.TECH[ID];
      delete Core.state.saved.check[ID];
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
    // as an import gives them: every note of a tie ends when the whole tie ends
    const notes = [[0, 3, 60, 0, 3], [0, 1, 64, 0, 1], [1, 2, 60, 0, 0], [2, 1, 60, 0, 0], [3, 1, 60, 0, 1]];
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
    equal(saved.page().spots.length, 1);
    await Editor.deleteNote('spots', 0);
    equal(saved.page().spots.length, 0);
    await Editor.undo();
    equal(saved.page().spots.length, 1);
    equal(Editor.session.undo, null);
  }));

  test('editor: a failed save is told, and Try again saves the change', editing(async saved => {
    saved.failing = true;
    await Editor.commit({ page: Editor.rules.addNote(Editor.session.page, 'spots', spot(1, 2)) }, 'Added.');
    ok(Editor.session.problem.startsWith('Not saved'), Editor.session.problem);
    equal(document.querySelector('#ed-bar [data-ed=retry]').hidden, false);
    equal(Core.notes().spots.length, 1, 'the change can be seen');
    saved.failing = false;
    await Editor.retry();
    equal(Editor.session.problem, '');
    equal(saved.page().spots.length, 1);
  }));

  test('editor: pasting replaces the page, marks it as AI, and can be undone', editing(async saved => {
    await Editor.commit({ page: Editor.rules.addNote(Editor.session.page, 'spots', spot(1, 2, 'Mine')) }, 'Added.');
    const { page, errors } = Pages.fromText('```\npart 3 Second\nspot 4-5 R | Theirs | w | d\n```', BARS);
    equal(errors.map(error => error.line), [2], 'the first part is not at bar 1');
    await Editor.usePage(Editor.rules.complete(page));
    equal(saved.page().spots.map(each => each.t), ['Theirs']);
    equal(saved.page().parts, [[1, 'Second']], 'the first part covers bar 1');
    equal([saved.page().ai, saved.page().key], [true, 'C major']);
    await Editor.undo();
    equal([saved.page().spots[0].t, saved.page().ai], ['Mine', false]);
  }));

  test('editor: the paste dialog lists wrong lines and changes nothing before the person agrees', editing(async () => {
    Editor.openPaste();
    const find = selector => document.querySelector(`.ed-dialog ${selector}`);
    find('textarea').value = '```text\nHere is your page!\nspot 1-2 R | <b>t</b> | w | d\nspot 7-99 R | t | w | d\n```';
    find('[data-check]').click();
    const wrong = [...document.querySelectorAll('.ed-wrong b')].map(each => each.textContent);
    equal(wrong, ['Line 2:', 'Line 4:']);
    ok(find('.ed-preview').textContent.includes('Bars 1 to 2: <b>t</b>'));
    equal(Editor.session.page.spots.length, 0);
  }));

  test('editor: words that the text format cannot hold change nothing, and the person is told', editing(async () => {
    const { page } = Editor.session;
    equal(await Editor.commit({ page: Editor.rules.addPart(page, 3, '- 5 bars') }, 'Added.'), false);
    ok(Editor.session.message.startsWith('Nothing changed.'));
    equal([Editor.session.page.parts, Editor.session.undo], [[], null]);
  }));

  test('editor: ticks follow their line in the checklist', editing(async () => {
    const withReady = ready => ({ page: { ...Editor.session.page, ready } });
    await Editor.commit(withReady(['one', 'two']), '');
    Core.check(ID, 'r1', true);
    await Editor.commit(withReady(['two', 'one', 'three']), '');
    equal([0, 1, 2].map(i => Core.checked(ID, `r${i}`)), [true, false, false]);
  }));

  test('editor: Undo brings back the ticks of a page that was replaced', editing(async () => {
    await Editor.commit({ page: { ...Editor.session.page, ready: ['one', 'two', 'three'] } }, '');
    Core.check(ID, 'r0', true);
    Core.check(ID, 'r2', true);
    await Editor.usePage(Editor.rules.complete({ ready: ['other', 'three'] }));
    equal([0, 1].map(i => Core.checked(ID, `r${i}`)), [false, true]);
    Core.check(ID, 'r1', false); // this tick was taken away after the change, so it stays away
    await Editor.undo();
    equal([0, 1, 2].map(i => Core.checked(ID, `r${i}`)), [true, false, false]);
  }));

  test('editor: a change from another tab is told', editing(async () => {
    Core.store.put = () => Promise.reject(Object.assign(Error('changed'), { name: 'ChangedElsewhere' }));
    await Editor.commit({ page: Editor.rules.addNote(Editor.session.page, 'spots', spot(1, 2)) }, 'Added.');
    ok(Editor.session.problem.includes('another tab'), Editor.session.problem);
  }));

  test('editor: a note that moves during a slow save does not bring back an older page', editing(async saved => {
    const { put } = Core.store;
    Core.store.put = async (id, record) => {
      await new Promise(resolve => setTimeout(resolve, 20));
      return put(id, record);
    };
    const withReady = ready => ({ page: { ...Editor.session.page, ready } });
    const saves = [Editor.commit(withReady(['first']), ''), Editor.commit(withReady(['first', 'second']), ''), Editor.moveNote(0)];
    await Promise.all(saves);
    equal(saved.page().ready, ['first', 'second']);
    equal(Core.userSong(ID).data.notes[0][3], 1);
  }));

  test('editor: a dialog asks before typed words are lost', () => {
    const ask = window.confirm;
    let questions = 0;
    let answer = false;
    window.confirm = () => {
      questions++;
      return answer;
    };
    try {
      const open = () => Editor.openDialog('Test', '<input><button data-close>Cancel</button>');
      const isOpen = () => !!document.querySelector('.ed-dialog[open]');
      open().querySelector('[data-close]').click();
      equal([questions, isOpen()], [0, false], 'nothing typed:');
      const body = open();
      body.querySelector('input').dispatchEvent(new Event('input', { bubbles: true }));
      body.querySelector('[data-close]').click();
      equal([questions, isOpen()], [1, true], 'the person stays:');
      const escape = new Event('cancel', { cancelable: true });
      body.closest('dialog').dispatchEvent(escape);
      equal([questions, escape.defaultPrevented], [2, true], 'the Escape key:');
      answer = true;
      body.querySelector('[data-close]').click();
      equal(isOpen(), false);
    } finally {
      window.confirm = ask;
      Editor.closeDialog();
    }
  });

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
