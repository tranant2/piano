/* Tests of core/app/page-text.js and core/app/pages.js. */
(() => {
  /* ---- things to test with ---- */

  const BARS = 12;
  const HEADS = '<path d="M0 0L1 1Z" id="mxtest-0"/>';
  const noteDrawing = i => `<g class="n" data-i="${i}"><use href="#mxtest-0"/></g>`;

  /* A song with 12 bars of one second on three lines: a note for each hand in every bar. */
  function songData() {
    const notes = [];
    for (let bar = 0; bar < BARS; bar++) {
      notes.push([bar, 1, 45 + bar % 3, 1, 1]);
      notes.push([bar, .5, 69 + bar, 0, .5]);
    }
    const geo = Array.from({length: BARS}, (_, i) => {
      const line = Math.floor(i / 4);
      return [i + 1, i, 0, 5 + i % 4 * 20, 25 + i % 4 * 20, line * 20, line * 20 + 20, line];
    });
    const lines = [0, 1, 2].map(line => {
      const inLine = notes.map((note, i) => i).filter(i => Math.floor(notes[i][0] / 4) === line);
      return `<g transform="translate(0 ${line * 20})">${inLine.map(noteDrawing).join('')}</g>`;
    });
    return {
      notes,
      len: BARS + .3,
      geo,
      pagesvg: [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60" fill="currentColor">${lines.join('')}</svg>`],
      own: [[0, 1, 2]],
      defs: HEADS,
      meta: {title: 'Small song', composer: 'Nobody', key: 'F major', beat: '4 beats', bpm: 240, unit: 'quarter'},
    };
  }

  const PAGE_TEXT = `key A minor
beat 4 beats
ai yes
part 1 Main tune
part 5 Second tune
before Reach | The chords stay within a seventh.
spot 3-4 R | Small notes | They come late. | Play them alone first.
spot 7 B | One bar | The hands part. | Count aloud.
sing 1-4 | Grow toward bar 3.
drill 1-2 L bass ladder | Drop and float | Let the arm carry the hand. | The chord is an echo.
ready Bar 7 arrives in time.
ready The end is quiet.
`;

  const song = (page = PAGE_TEXT) => ({t: 'Small song', by: 'Nobody', data: songData(), page});
  const copy = value => JSON.parse(JSON.stringify(value));
  const pageFile = (content, name = 'Small.pianopage.json') =>
    new File([typeof content === 'string' ? content : JSON.stringify(content)], name);
  const packed = record => pageFile({pianopage: 1, song: record});

  function musicFile({title = 'Waltz', composer = 'Someone', name = 'my file.musicxml'} = {}) {
    const note = (step, octave, staff) => `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch>`
      + `<duration>3</duration><voice>${staff}</voice><type>half</type><dot/><staff>${staff}</staff></note>`;
    const start = '<attributes><divisions>1</divisions><key><fifths>0</fifths><mode>minor</mode></key><time><beats>3</beats><beat-type>4</beat-type></time>'
      + '<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>';
    const bars = [1, 2, 3].map(number => `<measure number="${number}">${number === 1 ? start : ''}`
      + `${note('A', 4, 1)}<backup><duration>3</duration></backup>${note('A', 2, 2)}</measure>`);
    const head = (title ? `<work><work-title>${title}</work-title></work>` : '')
      + `<identification><creator type="composer">${composer}</creator></identification>`;
    return new File([`<score-partwise>${head}<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>`
      + `<part id="P1">${bars.join('')}</part></score-partwise>`], name);
  }

  /* Runs with own songs, and takes everything it made away afterwards. */
  async function withSongs(run) {
    const before = Object.keys(Core.state.user);
    const {put} = Core.store;
    const contents = [NOTES, STORY, TECH].map(content => [content, {...content}]);
    try {
      await run();
    } finally {
      Core.store.put = put;
      for (const id of Object.keys(Core.state.user).filter(other => !before.includes(other))) {
        await Core.store.remove(id);
        delete Core.state.user[id];
      }
      contents.forEach(([content, was]) => {
        Object.keys(content).forEach(id => delete content[id]);
        Object.assign(content, was);
      });
    }
  }

  /* What a new start of the app does. */
  async function reload() {
    Object.keys(Core.state.user).forEach(id => [NOTES, STORY, TECH].forEach(content => delete content[id]));
    Core.state.user = {};
    await Core.loadUser();
    Pages.registerAll();
  }

  async function errorsDuring(run) {
    const messages = [];
    const stop = Core.on('error', message => messages.push(message));
    await run();
    stop();
    return messages;
  }

  const messagesOf = (text, lastBar = BARS) => Pages.fromText(text, lastBar).errors.map(({line, message}) => `${line}: ${message}`);

  /* ---- the text ---- */

  test('page text: the example of the contract', () => {
    const {page, errors} = Pages.fromText(PAGE_TEXT, BARS);
    equal(errors, []);
    equal(page, {
      key: 'A minor',
      beat: '4 beats',
      ai: true,
      parts: [[1, 'Main tune'], [5, 'Second tune']],
      before: [['Reach', 'The chords stay within a seventh.']],
      spots: [
        {b: [3, 4], h: 'R', t: 'Small notes', w: 'They come late.', d: 'Play them alone first.'},
        {b: [7, 7], h: 'B', t: 'One bar', w: 'The hands part.', d: 'Count aloud.'},
      ],
      sing: [[1, 4, 'Grow toward bar 3.']],
      drills: [{b: [1, 2], h: 'L', skill: 'bass', mode: 'ladder', t: 'Drop and float', do: 'Let the arm carry the hand.', feel: 'The chord is an echo.'}],
      ready: ['Bar 7 arrives in time.', 'The end is quiet.'],
    });
    equal(Pages.toText(page), PAGE_TEXT);
    equal(Pages.toText({}), '');
    equal(Pages.fromText(undefined).page, Pages.fromText('').page);
  });

  test('page text: random pages come back the same', () => {
    let seed = 7;
    const random = count => {
      seed = seed * 48271 % 2147483647;
      return seed % count;
    };
    const pick = list => list[random(list.length)];
    const pieces = ['bar', 'A', 'F sharp', '3–4', '"so"', '#', '- 2', '`x`', '**', 'key', ':', 'Für', '<b>', '&amp;', '1.', "it's", '日本', '🎹', '/'];
    const words = () => 'T' + Array.from({length: 1 + random(6)}, () => ' ' + pick(pieces)).join('');
    const some = make => Array.from({length: random(5)}, make);
    const bars = () => {
      const first = 1 + random(90);
      return [first, first + random(100 - first)];
    };
    for (let round = 0; round < 400; round++) {
      const starts = [...new Set([1, ...some(() => 2 + random(98))])].sort((a, b) => a - b);
      const page = {
        key: random(3) ? words() : '',
        beat: random(3) ? words() : '',
        ai: !random(2),
        parts: random(4) ? starts.map(bar => [bar, words()]) : [],
        before: some(() => [words(), words()]),
        spots: some(() => ({b: bars(), h: pick(['R', 'L', 'B']), t: words(), w: words(), d: words()})),
        sing: some(() => [...bars(), words()]),
        drills: some(() => ({b: bars(), h: pick(['R', 'L', 'B']), skill: pick(Object.keys(SKILLS)), mode: pick(Object.keys(UI.MODE)), t: words(), do: words(), feel: words()})),
        ready: some(words),
      };
      const text = Pages.toText(page);
      const back = Pages.fromText(text, 100);
      equal(back.errors, [], text);
      equal(back.page, page);
      equal(Pages.toText(back.page), text);
    }
  });

  test('page text: | and line breaks inside a text', () => {
    const text = Pages.toText({ready: ['one | two\nready three\r\n  four']});
    equal(text, 'ready one / two ready three four\n');
  });

  test('page text: forgives the form', () => {
    const text = '```text\r\nKEY A minor\r\n\r\n# a remark\r\n  Beat: 4 beats\r\n- AI Yes\r\n1. part 1 Main tune\r\n* **part** 5 | Second tune\r\n'
      + 'Before Reach|The chords stay within a seventh.\r\nSPOT 3–4 r|Small notes  |  They come late.|Play them alone first.\r\n'
      + '• spot 7 b | One bar | The hands part. | Count aloud.\r\nsing 1 — 4 | Grow toward bar 3.\r\n'
      + 'drill 1 - 2 l Bass LADDER | Drop and float | Let the arm carry the hand. | The chord is an echo.\r\n'
      + 'ready Bar 7 arrives in time.\r\nready The end is quiet.\r\n```\r\n';
    const {page, errors} = Pages.fromText(text, BARS);
    equal(errors, []);
    equal(Pages.toText(page), PAGE_TEXT);
  });

  test('page text: mistakes are named with their line', () => {
    const cases = [
      ['Here is your page', 'Unknown first word "Here". Start the line with one of: key, beat, ai, part, before, spot, sing, drill, ready.'],
      ['constructor x', 'Unknown first word "constructor"'],
      ['spot 13 R | a | b | c', 'Bar 13 does not exist. This piece has bars 1 to 12.'],
      ['spot 0-2 R | a | b | c', 'Bar 0 does not exist.'],
      ['spot 8-4 R | a | b | c', 'Bars 8-4 are in the wrong order. Write 4-8.'],
      ['spot four R | a | b | c', '"four" is not a bar.'],
      ['spot 4 X | a | b | c', 'Unknown hand "X". Use one of: R, L, B.'],
      ['spot 4 | a | b | c', 'Write: spot 3-4 R | Title | What goes wrong | What to do'],
      ['spot 4 R | a | b', 'A text is missing.'],
      ['spot 4 R | a |  | c', 'A text is missing.'],
      ['spot 4 R | a | b | c | d', 'Too many texts: 4 instead of 3.'],
      ['sing 1-4 Grow', 'Write: sing 1-4 | Text'],
      ['sing 1-40 | Grow', 'Bar 40 does not exist.'],
      ['drill 1 L trills slow | a | b | c', 'Unknown skill "trills". Use one of: bass, voicing,'],
      ['drill 1 L constructor slow | a | b | c', 'Unknown skill "constructor"'],
      ['drill 1 L bass fast | a | b | c', 'Unknown mode "fast". Use one of: ladder, rhythm, block, back, slow.'],
      ['before Reach', 'A text is missing.'],
      ['part Main tune', 'Write: part 17 Name of the part'],
      ['part 1-4 Main tune', 'The end is worked out.'],
      ['part 1 - 4 Main tune', 'The end is worked out.'],
      ['part 13 Late', 'Bar 13 does not exist.'],
      ['part 11', 'A part has its first bar and a name.'],
      ['ready', 'A text is missing.'],
      ['ai maybe', 'Unknown answer "maybe". Use one of: yes, no.'],
    ];
    for (const [line, message] of cases) {
      const {page, errors} = Pages.fromText(`key C major\n\n${line}\nready Yes`, BARS);
      equal(errors.length, 1, line);
      equal(errors[0].line, 3, line);
      ok(errors[0].message.includes(message), `${line}: ${errors[0].message}`);
      equal([page.key, page.ready], ['C major', ['Yes']], 'the good lines are still there:');
      equal([page.spots.length, page.sing.length, page.drills.length, page.parts.length], [0, 0, 0, 0]);
    }
    equal(messagesOf('key C major\nkey D major'), ['2: There is already a line with "key". Keep only one.']);
    equal(messagesOf('part 1 A\npart 5 B\npart 5 C'), ['3: Two parts start at bar 5. Keep only one.']);
  });

  test('page text: parts are sorted, and start at bar 1', () => {
    equal(Pages.fromText('part 5 B\npart 1 A', BARS), {page: {...Pages.fromText('').page, parts: [[1, 'A'], [5, 'B']]}, errors: []});
    const {page, errors} = Pages.fromText('ready x\npart 9 C\npart 2 A', BARS);
    equal(page.parts, [[1, 'A'], [9, 'C']]);
    equal(errors, [{line: 3, message: 'The first part must start at bar 1, not at bar 2. Write: part 1 A'}]);
  });

  /* ---- checking files ---- */

  test('clean: a good song comes back the same, without unknown fields', () => {
    const good = song();
    equal(Pages.clean(good), good);
    const more = {...song(), hacked: 1, data: {...songData(), src: 'x', warnings: ['x']}};
    more.data.meta.other = 1;
    equal(Pages.clean(more), good);
    const midi = {t: 'M', by: '', data: {notes: [[0, 1, 60, 0, 1, 0, 1]], len: 1.5, beats: 1.01, barlen: 4, flats: false}};
    equal(Pages.clean(midi), midi);
  });

  test('clean: wrong types and numbers are refused', async () => {
    const changes = {
      'no data': record => { delete record.data; },
      'data is a list': record => { record.data = []; },
      'title is an object': record => { record.t = {toString: 1}; },
      'no notes': record => { record.data.notes = []; },
      'notes as an object': record => { record.data.notes = {length: 3}; },
      'a note as text': record => { record.data.notes[0] = '01234'; },
      'a short note': record => { record.data.notes[0].pop(); },
      'a long note': record => { record.data.notes[0].push('<img>'); },
      'a time as text': record => { record.data.notes[0][0] = '0'; },
      'midi 128': record => { record.data.notes[0][2] = 128; },
      'midi 60.5': record => { record.data.notes[0][2] = 60.5; },
      'hand 2': record => { record.data.notes[0][3] = 2; },
      'endless': record => { record.data.notes[0][1] = Infinity; },
      'not a number': record => { record.data.notes[0][4] = NaN; },
      'null': record => { record.data.notes[0][4] = null; },
      'notes not in order': record => { record.data.notes.reverse(); },
      'a note after the end': record => { record.data.notes.at(-1)[0] = 99; },
      'len 0': record => { record.data.len = 0; },
      'len of a year': record => { record.data.len = 3e7; },
      'huge list': record => { record.data.notes = new Array(1e6).fill(record.data.notes[0]); },
      'too many bars': record => { record.data.geo = new Array(1e5).fill(record.data.geo[0]); },
      'no bars in geo': record => { record.data.geo = []; },
      'a bar with 7 numbers': record => { record.data.geo[2].pop(); },
      'a bar with markup': record => { record.data.geo[2][3] = '"><img src=x>'; },
      'bar numbers with a gap': record => { record.data.geo[2][0] = 9; },
      'bars at the same time': record => { record.data.geo[2][1] = 1; },
      'page 1': record => { record.data.geo[2][2] = 1; },
      'a bar without width': record => { record.data.geo[2][4] = record.data.geo[2][3]; },
      'a bar far away': record => { record.data.geo[2][4] = 5000; },
      'a line that is skipped': record => { record.data.geo.slice(4).forEach(bar => { bar[7] += 1; }); },
      'own too short': record => { record.data.own[0].pop(); },
      'own names a line that is not there': record => { record.data.own[0][0] = 3; },
      'own is text': record => { record.data.own = ['012']; },
      'no drawing': record => { record.data.pagesvg = []; },
      'two pages': record => { record.data.pagesvg.push(record.data.pagesvg[0]); },
      'drawing is a number': record => { record.data.pagesvg = [7]; },
      'drawing is html': record => { record.data.pagesvg = ['<div viewBox="0 0 1 1"></div>']; },
      'no view box': record => { record.data.pagesvg[0] = record.data.pagesvg[0].replace(/ viewBox="[^"]*"/, ''); },
      'an empty view box': record => { record.data.pagesvg[0] = record.data.pagesvg[0].replace('0 0 100 60', '0 0 0 60'); },
      'a view box that is no number': record => { record.data.pagesvg[0] = record.data.pagesvg[0].replace('0 0 100 60', '0 0 1.0.0 60'); },
      'a note that is not there': record => { record.data.pagesvg[0] = record.data.pagesvg[0].replace('data-i="3"', 'data-i="24"'); },
      'a drawn note without a number': record => { record.data.pagesvg[0] = record.data.pagesvg[0].replace(' data-i="3"', ''); },
      'symbols are a list': record => { record.data.defs = [HEADS]; },
      'symbols are a page': record => { record.data.defs = record.data.pagesvg[0]; },
      'meta is text': record => { record.data.meta = 'x'; },
      'bpm is text': record => { record.data.meta.bpm = '<b>'; },
      'a page that is a list': record => { record.page = []; },
      'a page of a million letters': record => { record.page = 'ready x\n'.repeat(1e5); },
    };
    for (const [name, change] of Object.entries(changes)) {
      const record = song();
      change(record);
      let message = 'was accepted';
      try {
        Pages.clean(record);
      } catch (error) {
        message = error.message;
      }
      equal(message, 'This file is broken or was changed, so the app cannot open it.', name + ':');
    }
    await fails(() => Pages.clean(null), 'broken');
    await fails(() => Pages.clean('x'), 'broken');
  });

  test('clean: scripts, links and names of the language', async () => {
    window.hacked = undefined;
    const bad = '<script>hacked=1</script><image href="x" onerror="hacked=1"/><foreignObject><img src="x" onerror="hacked=1"/></foreignObject>'
      + '<a href="javascript:hacked=1"><path d="M0 0"/></a><use href="https://evil.example/x.svg#a"/><style>*{display:none}</style>';
    const record = song(PAGE_TEXT + 'ready <img src=x onerror="hacked=1">\nspot 3 "><script>hacked=1</script> | a | b | c\n');
    record.t = '<img src=x onerror="hacked=1">';
    record.data.pagesvg[0] = record.data.pagesvg[0].replace('<svg ', '<svg onload="hacked=1" ').replace('data-i="0">', `data-i="0" onclick="hacked=1">${bad}`);
    record.data.defs += bad;
    const clean = Pages.clean(record);
    const drawing = clean.data.pagesvg[0] + clean.data.defs;
    ok(!/script|onload|onclick|onerror|evil|image|foreign|style|<a/i.test(drawing), drawing);
    ok(!clean.page.includes('script'), 'the broken line is left out');
    const text = JSON.stringify({pianopage: 1, song: song()}).replace('{', '{"__proto__":{"polluted":1},').replace('"data":{', '"data":{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},');
    await withSongs(async () => {
      const {id} = await Pages.create(pageFile(text));
      equal({}.polluted, undefined);
      equal(Core.userSong(id).data.polluted, undefined);
      equal(Object.keys(Core.userSong(id).data).sort(), ['defs', 'geo', 'len', 'meta', 'notes', 'own', 'pagesvg']);
      const shown = await Pages.create(packed(record));
      equal(shown.warnings.length, 1);
      ok(shown.warnings[0].startsWith('Learning page, line 14: Unknown hand'), shown.warnings[0]);
      await Core.open(shown.id);
      const box = document.createElement('div');
      box.innerHTML = UI.head(Core.song, Core.notes()) + UI.end(Core.song, Core.notes()) + UI.map(Core.notes()) + Core.piece.html;
      document.body.append(box);
      await new Promise(resolve => setTimeout(resolve, 50));
      equal(box.querySelectorAll('img, script').length, 0);
      box.remove();
    });
    equal(window.hacked, undefined);
  });

  /* ---- making songs from files ---- */

  test('create: from MusicXML, with what the file says', () => withSongs(async () => {
    const {id, warnings} = await Pages.create(musicFile());
    const record = Core.userSong(id);
    equal([record.t, record.by, record.page], ['Waltz', 'Someone', 'key A minor\nbeat 3 beats\n']);
    ok(warnings.length, 'the file has no tempo');
    ok(!('warnings' in record.data), 'warnings are not stored');
    equal(NOTES[id], {key: 'A minor', beat: '3 beats', start: 60, heart: '', form: [[1, 3, 'Whole piece']], before: [], spots: [], sound: '', pedal: '', steps: [], ready: []});
    equal(STORY[id], {sing: [], rub: {how: '', marks: [], start: 0}});
    equal(TECH[id], []);
    const nameless = await Pages.create(musicFile({title: '', name: 'My waltz.musicxml'}));
    equal(Core.userSong(nameless.id).t, 'My waltz');
    // what create stores passes the same check as a file from a stranger
    equal(Pages.clean(record), record);
  }));

  test('create: files it cannot take', () => withSongs(async () => {
    const count = Object.keys(Core.state.user).length;
    await fails(() => Pages.create(pageFile('{"pianopage":1,')), 'broken');
    await fails(() => Pages.create(pageFile('{"a":1}')), 'not a page file');
    await fails(() => Pages.create(pageFile('null')), 'not a page file');
    await fails(() => Pages.create(pageFile('{"pianopage":1}')), 'broken');
    await fails(() => Pages.create(pageFile('{"pianopage":2,"song":{}}')), 'newer version');
    await fails(() => Pages.create(pageFile('['.repeat(200000))), 'broken');
    await fails(() => Pages.create(pageFile('hello', 'x.musicxml')), 'not a MusicXML file');
    await fails(() => Pages.create({name: 'a.pianopage.json', size: 20 * 1024 * 1024 + 1}), 'up to 20 MB');
    equal(Object.keys(Core.state.user).length, count, 'nothing was added:');
  }));

  test('create and save: when saving fails', () => withSongs(async () => {
    const good = Core.store.put;
    Core.store.put = () => Promise.reject(Error('full'));
    let id;
    const messages = await errorsDuring(async () => {
      ({id} = await Pages.create(packed(song())));
    });
    equal(messages.length, 1);
    ok(messages[0].includes('could not be saved'), messages[0]);
    equal(NOTES[id].spots.length, 2, 'it still works until a reload:');
    await fails(() => Pages.save(id, {ready: ['New']}), 'full');
    equal(NOTES[id].ready, ['New']);
    Core.store.put = good;
    await Pages.save(id, {ready: ['Again']});
    await reload();
    equal(NOTES[id].ready, ['Again']);
  }));

  /* Writes to the database directly, as another tab does. change(record) gives the new record, or null to remove it. */
  function inAnotherTab(id, change) {
    return new Promise((resolve, reject) => {
      const opening = indexedDB.open('piano', 1);
      opening.onerror = reject;
      opening.onsuccess = () => {
        const database = opening.result;
        const transaction = database.transaction('pdf', 'readwrite');
        const store = transaction.objectStore('pdf');
        const reading = store.get('song:' + id);
        reading.onsuccess = () => {
          const record = change(reading.result);
          if (record) store.put(record, 'song:' + id);
          else store.delete('song:' + id);
        };
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
      };
    });
  }

  test('save: the work of another tab is never written over', () => withSongs(async () => {
    const {id} = await Pages.create(packed(song()));
    await Pages.save(id, {ready: ['Mine']});
    await inAnotherTab(id, record => ({...record, page: 'ready Theirs\n', rev: record.rev + 1}));
    await fails(() => Pages.save(id, {ready: ['Mine again']}), 'another tab');
    await fails(() => Pages.save(id, {ready: ['Try again']}), 'another tab');
    await reload();
    equal(NOTES[id].ready, ['Theirs']);
    await Pages.save(id, {ready: ['After a reload']});
    await inAnotherTab(id, () => null);
    await fails(() => Pages.save(id, {ready: ['Back?']}), 'another tab');
    ok(!(id in await Core.store.all()), 'a removed song stays removed');
  }));

  test('save: a song from before this check can be saved', () => withSongs(async () => {
    const {id} = await Pages.create(packed(song()));
    await inAnotherTab(id, ({rev, ...record}) => record);
    await reload();
    await Pages.save(id, {ready: ['One']});
    await Pages.save(id, {ready: ['Two']});
    await reload();
    equal(NOTES[id].ready, ['Two']);
  }));

  test('own songs: the person hears when they cannot be read or removed', () => withSongs(async () => {
    const {id} = await Pages.create(packed(song()));
    const {all, remove} = Core.store;
    try {
      Core.store.all = () => Promise.reject(Error('off'));
      Core.store.remove = () => Promise.reject(Error('off'));
      equal((await errorsDuring(() => Core.loadUser())).length, 1);
      equal((await errorsDuring(() => Core.removeFile(id))).length, 1);
      ok(Core.userSong(id), 'the song is still there');
    } finally {
      Object.assign(Core.store, {all, remove});
    }
  }));

  test('save: a page with a mistake changes nothing', () => withSongs(async () => {
    const {id} = await Pages.create(packed(song()));
    await fails(() => Pages.save(id, {spots: [{b: [2, 99], h: 'R', t: 'a', w: 'b', d: 'c'}]}), 'Bar 99 does not exist');
    equal(Core.userSong(id).page, PAGE_TEXT);
    equal(NOTES[id].spots.length, 2);
    await fails(() => Pages.save('own_nothing', {}), 'not in your list');
  }));

  /* ---- pages in the app ---- */

  test('register: after a reload, and next to damaged songs', () => withSongs(async () => {
    const {id} = await Pages.create(packed(song()));
    const damaged = {own_a: {t: 'A', data: {geo: songData().geo}, page: {x: 1}}, own_b: null, own_c: {t: 'C'}, own_d: {...song(), page: 'spot 99 R\n<<<\nready Fine'}, own_e: {...song(), page: undefined}};
    for (const [other, record] of Object.entries(damaged)) await Core.store.put(other, record);
    const realNotes = NOTES.waltzam;
    await Core.store.put('waltzam', song());
    Core.state.user = {};
    delete NOTES[id];
    Core.state.user = await Core.store.all();
    const log = console.error;
    console.error = () => {};
    Pages.registerAll();
    console.error = log;
    equal(NOTES[id].form, [[1, 4, 'Main tune'], [5, 12, 'Second tune']]);
    equal(NOTES[id].before, [['Reach', 'The chords stay within a seventh.']]);
    equal(STORY[id].sing, [[1, 4, 'Grow toward bar 3.']]);
    equal(TECH[id][0].skill, 'bass');
    equal([NOTES.own_d.ready, NOTES.own_d.spots], [['Fine'], []]);
    equal([NOTES.own_e.form, NOTES.own_e.key], [[[1, 12, 'Whole piece']], 'F major']);
    equal(NOTES.own_c, undefined);
    ok(NOTES.waltzam === realNotes, 'the pages of the app are never written over');
    equal(Pages.get(id).parts, [[1, 'Main tune'], [5, 'Second tune']]);
    equal(Pages.get('waltzam_not_mine'), null);
  }));

  test('a page shows in the app', () => withSongs(async () => {
    const {id} = await Pages.create(packed(song()));
    const root = document.createElement('div');
    root.style.width = '1000px';
    root.innerHTML = '<article class="paper"></article><div class="dock"></div>';
    document.body.append(root);
    const paper = root.firstChild;
    const {draw} = UI.parted(root, paper, {fill(score, notes) {
      UI.marks(score, notes);
      UI.written(score, notes, true, true);
    }});
    UI.wire(root);
    await Core.open(id);
    draw();
    const texts = selector => [...paper.querySelectorAll(selector)].map(element => element.textContent);
    const shown = selector => [...paper.querySelectorAll(selector)].filter(element => !element.closest('[hidden]')).length;
    equal(texts('.map b'), ['Start', 'Main tune', 'Second tune', 'Finish']);
    equal(texts('.map small').slice(1, 3), ['1 to 4', '5 to 12']);
    equal(texts('.facts'), ['A minor4 beats']);
    ok(texts('.before')[0].includes('The chords stay within a seventh.'), 'before you play');
    paper.querySelector('[data-go="0"]').click();
    equal([shown('.line'), shown('.ring'), shown('.mn')], [1, 1, 3]);
    ok(texts('.mn').join().includes('They come late.'), 'a hard spot');
    ok(texts('.te')[0].includes('Let the arm carry the hand.'), 'a drill');
    paper.querySelector('[data-go="1"]').click();
    equal([shown('.line'), shown('.ring'), shown('.mn')], [2, 1, 1]);
    paper.querySelector('[data-go="finish"]').click();
    equal(texts('.checks li'), ['Bar 7 arrives in time.', 'The end is quiet.']);
    root.remove();
  }));

  /* ---- saving as a file ---- */

  /* Runs export and catches the file instead of downloading it. */
  async function exported(id) {
    const {createObjectURL} = URL;
    let file = null;
    let name = '';
    URL.createObjectURL = blob => {
      file = blob;
      return 'blob:none';
    };
    const catchClick = event => {
      name = event.target.download;
      event.preventDefault();
    };
    document.addEventListener('click', catchClick, true);
    try {
      Pages.export(id);
    } finally {
      URL.createObjectURL = createObjectURL;
      document.removeEventListener('click', catchClick, true);
    }
    return {name, text: await file.text()};
  }

  test('export: the file opens as the same song', () => withSongs(async () => {
    const {id} = await Pages.create(packed(song()));
    const {name, text} = await exported(id);
    equal(name, 'Small song.pianopage.json');
    equal(JSON.parse(text), {pianopage: 1, song: song()});
    const again = await Pages.create(new File([text], name));
    ok(again.id !== id, 'it is a new song');
    equal(again.warnings, []);
    equal(Core.userSong(again.id), {...Core.userSong(id), t: 'Small song (2)'}, 'only the title differs:');
  }));

  test('export: file names', () => withSongs(async () => {
    const names = [
      ['../../etc/passwd', 'etc passwd'],
      ['a:b*c?"<>|d\\e', 'a b c d e'],
      ['CON', 'Song CON'],
      ['...', 'Song'],
      ['Für Elise', 'Für Elise'],
      ['x'.repeat(150), 'x'.repeat(80)],
      ['photo\u202egnp.exe', 'photo gnp.exe'],
    ];
    for (const [title, name] of names) {
      const id = await Core.addSong({...song(), t: title});
      equal((await exported(id)).name, name + '.pianopage.json');
    }
    await fails(() => Pages.export('own_nothing'), 'not in your list');
    const id = await Core.addSong({t: 'Broken', by: '', data: {}});
    await fails(() => Pages.export(id), 'cannot be saved as a page file');
  }));

  /* ---- the text for an AI ---- */

  const notesOf = text => text.split('\nNOTES\n')[1].split('\n').slice(1).join('\n').trim();

  test('for AI: the notes in compact form', () => withSongs(async () => {
    const third = 1 / 3;
    const data = songData();
    // bar 1: triplets, a double note and a tied note; bar 2: sixteenths; bar 4 is bar 1 again
    const bar = [[0, third, 60, 0, 1], [third, third, 61, 0, 1], [2 * third, third, 63, 0, 1], [0, 1, 46, 1, 1], [0, 1, 46, 1, 1], [0, 1, 53, 1, 1], [.5, .5, 55, 1, 0]];
    const other = [[1, .25, 70, 0, 1], [1.25, .25, 71, 0, 1], [1.501, .25, 72, 0, 1], [1.75, .25, 73, 0, 1]];
    const at = (notes, time) => notes.map(([start, ...rest]) => [start + time, ...rest]);
    data.notes = [...bar, ...other, ...at(bar, 3)].sort((a, b) => a[0] - b[0]);
    data.geo = data.geo.slice(0, 5);
    data.len = 5;
    data.meta = {...data.meta, key: 'E flat major', beat: '1 beat', bpm: 60};
    const id = await Core.addSong({t: 'Notes', by: '', data});
    Pages.register(id);
    equal(notesOf(Pages.forAI(id)), [
      '1 R 1:C4 1.33:Db4 1.67:Eb4 L 1:Bb2+F3',
      '2 R 1:Bb4 1.25:B4 1.5:C5 1.75:Db5',
      '3 no new notes',
      '4 =1',
      '5 no new notes',
    ].join('\n'));
    ok(Pages.forAI(id).includes('ai yes\nkey E flat major\nbeat 1 beat\n'), 'the first lines of the page');
    ok(Pages.forAI(id).includes('Beats in a bar: 1, each one quarter note'), 'what a beat is');
  }));

  test('for AI: note names follow the key', () => withSongs(async () => {
    const names = async key => {
      const data = songData();
      data.notes = Array.from({length: 12}, (_, i) => [i / 12, .08, 60 + i, 0, .08]);
      data.meta = {...data.meta, key, beat: '1 beat'};
      const id = await Core.addSong({t: key, by: '', data});
      Pages.register(id);
      return notesOf(Pages.forAI(id)).split('\n')[0].match(/[A-G][b#]?\d/g).join(' ');
    };
    equal(await names('A minor'), 'C4 C#4 D4 D#4 E4 F4 F#4 G4 G#4 A4 Bb4 B4');
    equal(await names('C minor'), 'C4 Db4 D4 Eb4 E4 F4 F#4 G4 Ab4 A4 Bb4 B4');
    equal(await names('D flat major'), 'C4 Db4 D4 Eb4 E4 F4 Gb4 G4 Ab4 A4 Bb4 B4');
    equal(await names('F sharp minor'), 'C4 C#4 D4 D#4 E4 E#4 F#4 G4 G#4 A4 A#4 B4');
    equal(await names('C sharp minor'), 'B#3 C#4 D4 D#4 E4 E#4 F#4 G4 G#4 A4 A#4 B4');
    equal(await names('G flat major'), 'C4 Db4 D4 Eb4 E4 F4 Gb4 G4 Ab4 A4 Bb4 Cb5');
    equal(await names(''), 'C4 C#4 D4 Eb4 E4 F4 F#4 G4 G#4 A4 Bb4 B4');
  }));

  test('for AI: every classical piece, short enough and true', async () => {
    for (const {id} of Core.all().filter(entry => entry.tab === 'c')) {
      await Core.open(id);
      const text = Pages.forAI(id);
      const [head, notes] = text.split('\nNOTES\n');
      ok(head.split('\nTHE PIECE')[0].length < 2500, 'the instructions are short');
      ok(notes.length < 11000, `${id} has ${notes.length} letters of notes`);
      ok(!/NaN|undefined|null|Infinity/.test(text), id);
      const {geo} = Core.piece;
      const lines = notesOf(text).split('\n').filter(line => !line.startsWith('pickup'));
      const numbers = lines.flatMap(line => {
        const [, first, last] = line.match(/^(\d+)(?:-(\d+))?/);
        return Array.from({length: (last || first) - first + 1}, (_, i) => +first + i);
      });
      equal(numbers, geo.map(bar => bar[0]), id);
      ok(text.includes(`Bars: 1 to ${geo.at(-1)[0]}\n`), 'the number of the last bar');
      ok(text.includes(`\nai yes\nkey ${NOTES[id].key}\nbeat ${NOTES[id].beat}\n`), 'the first lines');
    }
    await Core.open('waltzam');
    ok(notesOf(Pages.forAI('waltzam')).startsWith('pickup R 3:E4\n1 R 1:A4 1.5:B4 2:C5 3:C5 L 1:A1 2:A3+C4+E4 3:A3+C4+E4\n'), 'the waltz');
  });

  test('for AI: says when there is nothing to send', () => withSongs(async () => {
    const id = await Core.addSong({t: 'M', by: '', data: {notes: [[0, 1, 60, 0, 1, 0, 1]], len: 1.5, beats: 1, barlen: 4, flats: false}});
    await fails(() => Pages.forAI(id), 'no bars');
    await fails(() => Pages.forAI('nothing'), 'Open this piece first');
  }));

  /* ---- the guide ---- */

  test('the examples in the instructions follow the format', () => {
    const example = Pages.forAI('waltzam').split('Examples from another piece:\n')[1].split('\n\n')[0];
    equal(Pages.fromText(example, 99).errors, []);
  });
})();
