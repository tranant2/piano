/* Tests of core/app/musicxml.js. The files are built here as text, because file:// pages cannot fetch. */
(() => {
  /* ---- building MusicXML. One quarter note lasts 12 ---- */

  const file = (content, name = 'test.musicxml') => new File([content], name);
  const load = (content, name) => importMusicXML(file(content, name));

  /* note('C#5', 12, {staff: 2, chord: true, ...}) */
  function note(name, duration, {staff = 1, voice = staff, chord, grace, tie = [], type = 'quarter', more = ''} = {}) {
    const alter = {'#': 1, b: -1}[name[1]];
    const pitch = `<pitch><step>${name[0]}</step>${alter ? `<alter>${alter}</alter>` : ''}<octave>${name.at(-1)}</octave></pitch>`;
    const ties = tie.map(end => `<tie type="${end}"/>`).join('');
    const tied = tie.map(end => `<tied type="${end}"/>`).join('');
    const length = grace ? '' : `<duration>${duration}</duration>`;
    return `<note>${grace ? '<grace/>' : ''}${chord ? '<chord/>' : ''}${pitch}${length}${ties}`
      + `<voice>${voice}</voice><type>${type}</type>${more}<staff>${staff}</staff>${tied ? `<notations>${tied}</notations>` : ''}</note>`;
  }

  const rest = (duration, staff = 1) => `<note><rest/><duration>${duration}</duration><voice>${staff}</voice><staff>${staff}</staff></note>`;
  const back = duration => `<backup><duration>${duration}</duration></backup>`;
  const tempo = bpm => `<direction><direction-type><words>Tempo</words></direction-type><sound tempo="${bpm}"/></direction>`;
  const pedal = type => `<direction><direction-type><pedal type="${type}"/></direction-type><staff>2</staff></direction>`;

  function attributes({fifths = 0, mode = '', beats = 4, type = 4, staves = 2} = {}) {
    const clefs = '<clef number="1"><sign>G</sign><line>2</line></clef>' + (staves > 1 ? '<clef number="2"><sign>F</sign><line>4</line></clef>' : '');
    return `<attributes><divisions>12</divisions><key><fifths>${fifths}</fifths>${mode ? `<mode>${mode}</mode>` : ''}</key>`
      + `<time><beats>${beats}</beats><beat-type>${type}</beat-type></time><staves>${staves}</staves>${clefs}</attributes>`;
  }

  const DOCTYPE = '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">';

  /* parts = [[name, [bar, bar, ...]], ...] */
  function scoreOf(parts, head = '') {
    const list = parts.map(([name], i) => `<score-part id="P${i + 1}"><part-name>${name}</part-name></score-part>`).join('');
    const music = parts.map(([, bars], i) => {
      const measures = bars.map((bar, n) => `<measure number="${n + 1}">${bar}</measure>`).join('');
      return `<part id="P${i + 1}">${measures}</part>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8"?>${DOCTYPE}<score-partwise version="4.0">${head}<part-list>${list}</part-list>${music}</score-partwise>`;
  }

  const piano = (bars, head) => scoreOf([['Piano', bars]], head);
  const TEMPO_60 = attributes() + tempo(60);
  /* a bar with a whole note in each hand: 4 seconds at 60 quarter notes a minute */
  const plainBar = note('C5', 48, {type: 'whole'}) + back(48) + note('C3', 48, {staff: 2, type: 'whole'});
  const simple = piano([TEMPO_60 + plainBar]);

  /* ---- looking at the result ---- */

  const svgOf = markup => new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
  const short = data => data.notes.map(([start, length, midi, hand]) => [start, length, midi, hand]);
  const isSorted = notes => notes.every((n, i) => !i || notes[i - 1][0] < n[0] || notes[i - 1][0] === n[0] && notes[i - 1][2] <= n[2]);

  /* true for every file: what the contract promises */
  function checkShape(data, bars) {
    const svg = svgOf(data.pagesvg[0]);
    const numbers = [...svg.querySelectorAll('.n')].map(element => +element.dataset.i).sort((a, b) => a - b);
    equal(numbers, data.notes.map((n, i) => i), 'every note is drawn once:');
    equal(data.geo.map(bar => bar[0]), Array.from({length: bars}, (_, i) => i + 1), 'bar numbers:');
    equal(data.own[0].length, svg.children.length, 'own and the children of the page:');
    ok(data.geo.every((bar, i) => !i || bar[1] > data.geo[i - 1][1]), 'bars start one after another');
    ok(data.geo.every(bar => bar[3] < bar[4] && bar[5] < bar[6]), 'bars have a size');
    ok(isSorted(data.notes), 'notes are in order');
    ok(data.len >= data.geo.at(-1)[1], 'the piece ends after the last bar starts');
    const width = svg.viewBox.baseVal.width;
    ok(width >= 100 && width < 104, `the page is ${width} wide`);
    ok(!/<style|<text|xlink/.test(data.pagesvg[0] + data.defs), 'only shapes');
    equal(Core.cleanSvg(data.pagesvg[0]) === data.pagesvg[0], true, 'cleaning changes nothing on the page:');
    equal(Core.cleanSvg(data.defs) === data.defs, true, 'cleaning changes nothing in the symbols:');
  }

  async function check(xml, bars) {
    const data = await load(xml);
    checkShape(data, bars);
    return data;
  }

  /* ---- safe drawings. First, so that Verovio is not loaded yet ---- */

  const PAGE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 20" fill="currentColor"><g transform="translate(1 2) scale(0.5)">'
    + '<g class="n" data-i="0"><use transform="translate(3, 4)" href="#mxabc-0"/></g><path d="M0 0 L5 5" stroke-width="13" stroke="currentColor"/></g></svg>';

  test('clean svg: works without the music library and keeps good drawings', () => {
    ok(!window.verovio, 'Verovio is not loaded');
    equal(Core.cleanSvg(PAGE), PAGE);
    const defs = '<path transform="scale(1,-1)" d="M 0 -39 Q 0 20 56 76.5" id="mxabc-0"/><path d="M1 1" id="mxabc-1"/>';
    equal(Core.cleanSvg(defs), defs);
    equal(Core.cleanSvg(''), '');
    equal(Core.cleanSvg(undefined), '');
  });

  test('clean svg: hostile drawings', () => {
    window.hacked = undefined;
    const good = '<path d="M1 1"/>';
    const wrapped = inside => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" onload="hacked=1">${inside}</svg>`;
    const parts = [
      '<script>hacked=1</script>',
      '<style>*{background:url(https://evil.example)}</style>',
      '<foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><img src="x" onerror="hacked=1"/></body></foreignObject>',
      '<a href="javascript:hacked=1"><path d="M2 2"/></a>',
      '<image href="https://evil.example/x.png"/>',
      '<animate attributeName="href" to="javascript:hacked=1"/>',
      '<set attributeName="onclick" to="hacked=1"/>',
      '<text>words</text>',
      '<svg onload="hacked=1"/>',
      '<x:script xmlns:x="http://www.w3.org/2000/svg">hacked=1</x:script>',
      '<g id="app" style="position:fixed" class="line" data-i="x" onclick="hacked=1"/>',
      '<path id="app" d="M0 0&quot; onclick=&quot;hacked=1" fill="url(https://evil.example)" stroke="url(#a)"/>',
      '<use href="https://evil.example/a.svg#x"/>',
      '<use href="data:image/svg+xml,x"/>',
      '<use href="#app"/>',
      '<use xlink:href="javascript:hacked=1"/>'
    ];
    for (const markup of [wrapped(parts.join('') + good), parts.join('').replaceAll('xlink:', '') + good]) {
      const clean = Core.cleanSvg(markup);
      ok(clean.includes(good), 'the good part stays');
      ok(!/script|style|foreign|image|animate|<set|<a\b|text|\bon|evil|javascript|app|url|words|line/i.test(clean), clean);
      equal(Core.cleanSvg(clean), clean, 'cleaning twice:');
      const box = document.createElement('div');
      box.innerHTML = clean;
      document.body.append(box);
      box.remove();
    }
    equal(window.hacked, undefined);
  });

  test('clean svg: broken drawings, entities and endless ones', () => {
    equal(Core.cleanSvg('<svg xmlns="http://www.w3.org/2000/svg"><g></svg>'), '');
    equal(Core.cleanSvg('</svg><script>hacked=1</script><svg>'), '');
    equal(Core.cleanSvg('<!DOCTYPE svg [<!ENTITY a "b">]><svg xmlns="http://www.w3.org/2000/svg"><g/></svg>'), '');
    const deep = Core.cleanSvg('<g>'.repeat(100000) + '</g>'.repeat(100000));
    ok(typeof deep === 'string', 'deep groups do not stop the app');
    /* a symbol made of symbols made of symbols could keep the browser busy for hours */
    const loop = Core.cleanSvg('<g id="mxa-1"><use href="#mxa-0"/><use href="#mxa-0"/></g>');
    ok(!loop.includes('id='), 'only a plain path can be a symbol');
  });

  /* ---- notes and time ---- */

  test('import: two staves', async () => {
    const data = await check(simple, 1);
    equal(short(data), [[0, 4, 48, 1], [0, 4, 72, 0]]);
    equal(data.notes.map(n => n[4]), [4, 4]);
    equal(data.warnings, []);
  });

  test('import: chords', async () => {
    const chord = note('C5', 24, {type: 'half'}) + note('E5', 24, {type: 'half', chord: true}) + note('G5', 24, {type: 'half', chord: true});
    const data = await check(piano([TEMPO_60 + chord + note('F#5', 24, {type: 'half'}) + back(48) + rest(48, 2)]), 1);
    equal(short(data), [[0, 2, 72, 0], [0, 2, 76, 0], [0, 2, 79, 0], [2, 2, 78, 0]]);
  });

  test('import: a tie across bar lines sounds once', async () => {
    const whole = tie => note('C5', 48, {type: 'whole', tie}) + back(48) + rest(48, 2);
    const data = await check(piano([TEMPO_60 + whole(['start']), whole(['stop', 'start']), whole(['stop'])]), 3);
    equal(data.notes, [[0, 12, 72, 0, 12], [4, 8, 72, 0, 0], [8, 4, 72, 0, 0]]);
    [0, 1, 2].forEach(i => equal(Editor.rules.tiedNotes(data.notes, i), [0, 1, 2], 'Fix hands takes the whole tie:'));
  });

  test('import: two voices tie the same key', async () => {
    const bar = tie => note('C5', 48, {type: 'whole', tie}) + back(48) + note('C5', 48, {type: 'whole', tie, voice: 2}) + back(48) + rest(48, 2);
    const data = await check(piano([TEMPO_60 + bar(['start']), bar(['stop'])]), 2);
    equal(data.notes.map(n => n[4]), [8, 8, 0, 0]);
  });

  test('import: a pickup bar is bar 1', async () => {
    const pickup = attributes({beats: 3}) + tempo(60) + note('G4', 12) + back(12) + rest(12, 2);
    const bar = note('C5', 36, {type: 'half', more: '<dot/>'}) + back(36) + rest(36, 2);
    const data = await check(piano([pickup, bar, bar]).replace('<measure number="1"', '<measure number="0" implicit="yes"'), 3);
    equal(data.geo.map(g => g[1]), [0, 1, 4]);
  });

  test('import: the tempo can change, also inside a bar', async () => {
    const half = name => note(name, 24, {type: 'half'});
    const data = await check(piano([TEMPO_60 + half('C5') + tempo(120) + half('D5') + back(48) + rest(48, 2), plainBar]), 2);
    equal(data.geo.map(g => g[1]), [0, 3]);
    equal(data.notes.slice(0, 2), [[0, 2, 72, 0, 2], [2, 1, 74, 0, 1]]);
    equal([data.meta.bpm, data.meta.unit], [60, 'quarter']);
  });

  test('import: a printed tempo in eighth notes', async () => {
    const mark = '<direction><direction-type><metronome><beat-unit>eighth</beat-unit><per-minute>ca. 120</per-minute></metronome></direction-type></direction>';
    const data = await check(piano([attributes() + mark + plainBar]), 1);
    equal(data.notes[0][1], 4);
    equal([data.meta.bpm, data.meta.unit], [120, 'eighth']);
  });

  test('import: the same tempo mark written three times is drawn once', async () => {
    const mark = '<direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>90</per-minute></metronome></direction-type></direction>';
    const once = await check(piano([attributes() + mark + plainBar]), 1);
    const threeTimes = await check(piano([attributes() + mark.repeat(3) + plainBar]), 1);
    equal(threeTimes.pagesvg[0].length, once.pagesvg[0].length);
  });

  test('import: no tempo gives 100 and a warning', async () => {
    const data = await check(piano([attributes() + plainBar]), 1);
    equal(data.notes[0][1], 2.4);
    equal(data.meta.bpm, 100);
    equal(data.warnings.length, 1);
  });

  test('import: triplets', async () => {
    const more = '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>';
    const triplet = ['C5', 'D5', 'E5'].map(name => note(name, 4, {type: 'eighth', more})).join('');
    const data = await check(piano([TEMPO_60 + triplet + rest(36) + back(48) + rest(48, 2)]), 1);
    equal(data.notes.map(n => n[0]), [0, 0.333, 0.667]);
  });

  test('import: repeats are played once, with a warning', async () => {
    const start = '<barline location="left"><repeat direction="forward"/></barline>';
    const firstEnding = '<barline location="left"><ending number="1" type="start"/></barline>';
    const end = '<barline location="right"><ending number="1" type="stop"/><repeat direction="backward"/></barline>';
    const data = await check(piano([TEMPO_60 + start + plainBar, firstEnding + plainBar + end, plainBar]), 3);
    equal(data.geo.map(g => g[1]), [0, 4, 8]);
    equal(data.notes.length, 6);
    ok(data.warnings.some(text => text.includes('repeat')));
  });

  test('import: a voice that crosses staves changes hands', async () => {
    const low = note('C3', 24, {staff: 2, voice: 5, type: 'half'}) + note('E4', 24, {staff: 1, voice: 5, type: 'half'});
    const data = await check(piano([TEMPO_60 + rest(48) + back(48) + low]), 1);
    equal(short(data), [[0, 2, 48, 1], [2, 2, 64, 0]]);
  });

  const small = name => note(name, 0, {grace: true, type: 'eighth'});

  test('import: small notes come just before their note', async () => {
    const half = name => note(name, 24, {type: 'half'});
    const bar = half('C5') + small('D5') + small('E5') + half('F5') + back(48) + rest(24, 2) + note('F3', 24, {staff: 2, type: 'half'});
    const data = await check(piano([TEMPO_60 + bar]), 1);
    equal(data.notes.map(n => [n[0], n[2]]), [[0, 72], [1.86, 74], [1.93, 76], [2, 53], [2, 77]]);
    ok(data.notes.every(n => n[4] >= 0.08), 'small notes can be heard');
  });

  test('import: small notes at the start of a bar stay in their bar', async () => {
    const data = await check(piano([TEMPO_60 + plainBar, small('B4') + plainBar]), 2);
    equal(data.notes.slice(2), [[4, 4, 48, 1, 4], [4, 0.07, 71, 0, 0.08], [4.07, 3.93, 72, 0, 3.93]]);
  });

  test('import: small notes at the end of a voice', async () => {
    const data = await check(piano([TEMPO_60 + note('C5', 48, {type: 'whole'}) + small('B4') + back(48) + rest(48, 2), plainBar]), 2);
    equal(data.notes[1].slice(0, 3), [3.93, 0.07, 71]);
    equal(data.notes.length, 4);
  });

  test('import: pedal marks make notes sound longer', async () => {
    const quarters = names => names.map(name => note(name, 12, {staff: 2})).join('');
    const low = pedal('start') + quarters(['C3', 'E3']) + pedal('change') + quarters(['G3']) + pedal('stop') + quarters(['C3']);
    const data = await check(piano([TEMPO_60 + rest(48) + back(48) + low, pedal('start') + plainBar]), 2);
    equal(data.notes.map(n => n[4]), [2, 1, 1, 1, 4, 4]);
  });

  /* ---- bars ---- */

  test('import: empty bars and rolled up rests keep their bars', async () => {
    const wholeBar = staff => `<note><rest measure="yes"/><duration>48</duration><voice>${staff}</voice><staff>${staff}</staff></note>`;
    const empty = wholeBar(1) + back(48) + wholeBar(2);
    const rolled = '<attributes><measure-style><multiple-rest>3</multiple-rest></measure-style></attributes>';
    const data = await check(piano([TEMPO_60 + plainBar, rolled + empty, empty, empty, '', plainBar]), 6);
    equal(data.geo.map(g => g[1]), [0, 4, 8, 12, 16, 20]);
  });

  /* 40 bars of running notes: several lines, and long enough to compare */
  function longPiece() {
    const names = ['C5', 'D5', 'E5', 'F5', 'G5', 'F5', 'E5', 'D5'];
    const run = names.map(name => note(name, 6, {type: 'eighth'})).join('') + back(48) + note('C3', 48, {staff: 2, type: 'whole'});
    const signs = {0: attributes() + tempo(90), 20: tempo(70)};
    return piano(Array.from({length: 40}, (_, i) => (signs[i] || '') + pedal('start') + run + pedal('stop')));
  }

  test('import: many bars make several lines that do not cover each other', async () => {
    const data = await check(longPiece(), 40);
    const lines = data.geo.at(-1)[7] + 1;
    ok(lines > 4, `${lines} lines`);
    equal(data.own, [Array.from({length: lines}, (_, i) => i)]);
    for (let line = 0; line < lines; line++) {
      const bars = data.geo.filter(g => g[7] === line);
      ok(bars.every(g => g[5] === bars[0][5] && g[6] === bars[0][6]), 'one height for a line');
      ok(bars.every((g, i) => !i || g[3] === bars[i - 1][4]), 'bars stand side by side');
      ok(!line || bars[0][5] >= data.geo.find(g => g[7] === line - 1)[6], 'lines stand under each other');
    }
  });

  test('import: times agree with the music library', async () => {
    const xml = longPiece();
    const data = await load(xml);
    const toolkit = new verovio.toolkit();
    toolkit.setOptions({expandNever: true});
    toolkit.loadData(xml);
    toolkit.renderToSVG(1);
    const map = toolkit.renderToTimemap({includeMeasures: true});
    toolkit.destroy();
    const near = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 0.005);
    ok(near(data.geo.map(g => g[1]), map.filter(e => e.measureOn).map(e => e.tstamp / 1000)), 'bars start at the same time');
    ok(near(data.notes.map(n => n[0]), map.flatMap(e => (e.on || []).map(() => e.tstamp / 1000))), 'notes start at the same time');
  });

  /* ---- staves and instruments ---- */

  test('import: one staff is split at middle C, with a warning', async () => {
    const names = ['B3', 'C4', 'C5', 'C3'];
    const data = await check(piano([attributes({staves: 1}) + tempo(60) + names.map(name => note(name, 12)).join('')]), 1);
    equal(data.notes.map(n => n[3]), [1, 0, 0, 1]);
    ok(data.warnings.some(text => text.includes('one staff')));
  });

  const oneStaff = (name, first = '') => attributes({staves: 1}) + first + note(name, 48, {type: 'whole'});

  test('import: two parts for the two hands', async () => {
    const data = await check(scoreOf([['Piano right', [oneStaff('C4', tempo(60))]], ['Piano left', [oneStaff('E4')]]]), 1);
    equal(short(data), [[0, 4, 60, 0], [0, 4, 64, 1]]);
    const turned = await check(scoreOf([['Left hand', [oneStaff('C4')]], ['Right hand', [oneStaff('E4')]]]), 1);
    equal(turned.notes.map(n => n[3]), [1, 0]);
  });

  test('import: other instruments are refused', async () => {
    const parts = ['Flute', 'Violin', 'Piano'].map(name => [name, [oneStaff('C5')]]);
    await fails(() => load(scoreOf(parts)), 'Export the piano part alone');
    await fails(() => load(scoreOf(parts.slice(0, 2))), 'Export the piano part alone');
    await fails(() => load(piano([attributes({staves: 3}) + plainBar])), 'more than two staves');
  });

  /* ---- about the piece ---- */

  test('import: title, composer, key and beat', async () => {
    const head = '<work><work-title> Waltz &amp; <!-- x -->Song </work-title></work>'
      + '<identification><creator type="lyricist">No</creator><creator type="composer">A. Person</creator></identification>';
    const bar = (fifths, mode, beats, type) => attributes({fifths, mode, beats, type}) + tempo(60) + plainBar;
    const data = await check(piano([bar(-2, 'minor', 3, 4)], head), 1);
    equal(data.meta, {title: 'Waltz & Song', composer: 'A. Person', key: 'G minor', beat: '3 beats', bpm: 60, unit: 'quarter'});
    const others = [
      [-2, '', 6, 8, 'B flat major', '6/8'],
      [6, 'major', 2, 2, 'F sharp major', '2 beats'],
      [0, 'minor', 3, 8, 'A minor', '3 beats'],
      [4, 'minor', 12, 8, 'C sharp minor', '12/8'],
      [0, 'dorian', 4, 4, 'D dorian', '4 beats']
    ];
    for (const [fifths, mode, beats, type, key, beat] of others) {
      const {meta} = await load(piano([bar(fifths, mode, beats, type)]));
      equal([meta.key, meta.beat, meta.title, meta.composer], [key, beat, '', '']);
    }
  });

  /* ---- kinds of files ---- */

  /* a zip with the parts the app reads. The check sums stay 0, because nobody looks at them */
  async function zip(files) {
    const pieces = [];
    const list = [];
    let at = 0;
    for (const [name, text, isPacked] of files) {
      const raw = new TextEncoder().encode(text);
      const packing = () => new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      const content = isPacked ? new Uint8Array(await new Response(packing()).arrayBuffer()) : raw;
      const nameBytes = new TextEncoder().encode(name);
      const head = new DataView(new ArrayBuffer(30));
      head.setUint32(0, 0x04034b50, true);
      head.setUint16(8, isPacked ? 8 : 0, true);
      head.setUint32(18, content.length, true);
      head.setUint32(22, raw.length, true);
      head.setUint16(26, nameBytes.length, true);
      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(10, isPacked ? 8 : 0, true);
      entry.setUint32(20, content.length, true);
      entry.setUint32(24, raw.length, true);
      entry.setUint16(28, nameBytes.length, true);
      entry.setUint32(42, at, true);
      pieces.push(head, nameBytes, content);
      list.push(entry, nameBytes);
      at += 30 + nameBytes.length + content.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(10, files.length, true);
    end.setUint32(16, at, true);
    return new Blob([...pieces, ...list, end]);
  }

  const CONTAINER = '<container><rootfiles><rootfile full-path="music/score.xml"/></rootfiles></container>';

  test('import: .mxl', async () => {
    for (const isPacked of [true, false]) {
      const files = [['META-INF/container.xml', CONTAINER], ['other.xml', '<no/>'], ['music/score.xml', simple]];
      const data = await load(await zip(files.map(entry => [...entry, isPacked])), 'test.mxl');
      checkShape(data, 1);
    }
    const noContainer = await load(await zip([['score.musicxml', simple, true]]), 'test.mxl');
    checkShape(noContainer, 1);
  });

  test('import: a small zip with a huge file inside is stopped', async () => {
    const huge = await zip([['score.xml', ' '.repeat(30 * 1024 * 1024), true]]);
    ok(huge.size < 100000, 'the zip is small');
    await fails(() => load(huge, 'test.mxl'), 'too large');
  });

  test('import: UTF-16 and a byte order mark', async () => {
    const xml = piano([TEMPO_60 + plainBar], '<work><work-title>Für Élise</work-title></work>');
    const wide = (text, isLittle) => {
      const view = new DataView(new ArrayBuffer(text.length * 2));
      [...text].forEach((letter, i) => view.setUint16(i * 2, letter.charCodeAt(0), isLittle));
      return view;
    };
    const wideXml = xml.replace('UTF-8', 'UTF-16');
    const contents = [wide('\ufeff' + wideXml, true), wide('\ufeff' + wideXml, false), wide(wideXml, true), wide(wideXml, false), '\ufeff' + xml, xml, wideXml];
    for (const content of contents) {
      const data = await load(content);
      equal(data.meta.title, 'Für Élise');
    }
  });

  test('import: files that are not music get a clear message', async () => {
    await fails(() => load(''), 'empty');
    await fails(() => load('%PDF-1.7 ...', 'score.pdf'), 'converted to MusicXML first');
    await fails(() => load(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10]), 'score.png'), 'converted to MusicXML first');
    await fails(() => load(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'score.musicxml'), 'converted to MusicXML first');
    await fails(() => load('MThd....'), 'MIDI');
    await fails(() => load('<html><body>score</body></html>'), 'not a MusicXML file');
    await fails(async () => load(await zip([['a.mscx', '<museScore/>', true]])), 'MuseScore');
    await fails(async () => load(await zip([['a.txt', 'hello', true]])), 'not a MusicXML file');
    await fails(() => load('PK nothing that a zip has'), 'broken');
    await fails(() => load(simple.slice(0, simple.length / 2)), 'broken');
    await fails(() => load(simple.replace('<step>C</step>', '<step>X</step>')), 'broken');
    await fails(() => load(piano([TEMPO_60 + rest(48) + back(48) + rest(48, 2)])), 'no notes');
    await fails(() => load(simple.replaceAll('score-partwise', 'score-timewise')), 'old kind');
    await fails(() => importMusicXML({size: 21 * 1024 * 1024}), 'too large');
  });

  test('import: a broken file does not break the next import', async () => {
    await fails(() => load('<score-partwise>'), 'broken');
    await check(simple, 1);
  });

  /* ---- files from strangers ---- */

  test('import: entities are refused', async () => {
    const bomb = simple.replace(DOCTYPE, '<!DOCTYPE score-partwise [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;">]>');
    await fails(() => load(bomb), 'does not accept');
  });

  test('import: scripts and links in the file do not reach the page', async () => {
    window.hacked = undefined;
    const words = '&lt;script&gt;hacked=1&lt;/script&gt;&lt;img src=x onerror=hacked=1&gt;';
    const link = 'xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="javascript:hacked=1"';
    const bad = `<direction><direction-type><words onclick="hacked=1" color="url(https://evil.example)" ${link}>${words}</words></direction-type></direction>`
      + '<script>window.hacked = 1</script><svg xmlns="http://www.w3.org/2000/svg" onload="hacked=1"><foreignObject/><script>window.hacked = 1</script></svg>';
    const badBar = plainBar.replace('<note>', '<note id="x&quot; onclick=&quot;hacked=1" onclick="hacked=1" color="#ff0000">');
    /* check also compares with Core.cleanSvg, which has its own tests above */
    const data = await check(piano([TEMPO_60 + bad + badBar]), 1);
    ok(!/script|evil|hacked|onclick|ff0000/.test(data.pagesvg[0] + data.defs), 'nothing of it is left');
    const defs = svgOf(`<svg xmlns="http://www.w3.org/2000/svg">${data.defs}</svg>`);
    const uses = [...svgOf(data.pagesvg[0]).querySelectorAll('use')];
    ok(uses.length && uses.every(use => defs.querySelector(use.getAttribute('href'))), 'every sign is one of the symbols');
    equal(window.hacked, undefined);
  });

  test('import: nothing is left on the page', async () => {
    const before = document.body.children.length;
    const styles = document.querySelectorAll('style').length;
    await load(simple);
    equal([document.body.children.length, document.querySelectorAll('style').length], [before, styles]);
  });

  /* ---- in the app ---- */

  const putSong = (id, record) => new Promise((resolve, reject) => {
    const open = indexedDB.open('piano', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('pdf');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const change = open.result.transaction('pdf', 'readwrite');
      change.objectStore('pdf').put(record, 'song:' + id);
      change.oncomplete = resolve;
      change.onerror = () => reject(change.error);
    };
  });

  test('import: the app shows, finds and cuts the lines', async () => {
    const data = await load(longPiece());
    const id = 'own_importtest';
    const box = document.createElement('div');
    box.style.width = '1000px';
    /* the app may add the symbols itself; twice does no harm, because they are the same */
    box.innerHTML = `<svg width="0" height="0"><defs>${data.defs}</defs></svg><div class="score"></div><div class="cutout"></div>`;
    document.body.append(box);
    try {
      await putSong(id, {t: 'Test', by: '', data});
      NOTES[id] = {key: 'C major', beat: '4 beats', start: 60, heart: '', form: [], before: [], spots: [], sound: '', pedal: '', steps: [], ready: []};
      await Core.loadUser();
      await Core.open(id);
      equal(Core.piece.geo.length, 40);
      const score = box.querySelector('.score');
      Core.mount(score, null, [0, 0], true);
      const lines = [...score.querySelectorAll('.line')];
      equal(lines.map(line => line.dataset.l), data.own[0].map(line => `0-${line}`));
      equal(score.querySelectorAll('.n').length, data.notes.length);
      lines.forEach(line => {
        const frame = line.querySelector('svg').getBoundingClientRect();
        const isInside = shape => shape.top >= frame.top && shape.bottom <= frame.bottom && shape.left >= frame.left && shape.right <= frame.right;
        const shapes = [...line.querySelectorAll('path, use, polyline')];
        ok(shapes.every(shape => isInside(shape.getBoundingClientRect())), 'nothing is cut at the edges');
        const notes = [...line.querySelectorAll('.n')];
        ok(notes.length, 'a line has notes');
        notes.forEach(element => {
          const i = +element.dataset.i;
          const place = Core.where(data.notes[i][0]);
          equal(place.line, line.dataset.l, `note ${i} stands on its line:`);
          const head = element.querySelector('use').getBoundingClientRect();
          const middle = ((head.left + head.right) / 2 - frame.left) / frame.width * 100;
          const [bar] = Core.boxes(place.bar, place.bar);
          ok(middle > bar.x && middle < bar.x + bar.w, `note ${i} stands in bar ${place.bar}`);
        });
      });
      equal(Core.boxes(1, 40).length, lines.length);
      const cutout = box.querySelector('.cutout');
      Core.excerpt(cutout, 1, 2);
      const inCutout = [...cutout.querySelectorAll('.n')].map(element => element.dataset.i);
      const inLine = [...lines[0].querySelectorAll('.n')].map(element => element.dataset.i);
      ok(inLine.every(i => inCutout.includes(i)), 'a cut-out holds its whole line');
      ok(inCutout.length < data.notes.length / 2, 'and leaves the other lines out');
    } finally {
      box.remove();
      delete NOTES[id];
      await Core.removeFile(id);
    }
  });
})();
