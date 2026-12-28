/* Learning pages as text: Pages.toText, Pages.fromText and Pages.forAI. The format is in docs/CONTRACT.md,
   and explained for people in docs/MAKE-A-PAGE.md. Nothing here is stored; that is the work of pages.js. */
(() => {
  const HANDS = ['R', 'L', 'B'];
  const MODES = {
    ladder: 'half speed, a little faster each round',
    rhythm: 'uneven rhythms, for fast even notes',
    block: 'the notes of each beat together',
    back: 'last bar first, then one more',
    slow: 'half speed, again and again',
  };

  /* How every kind of line looks. Shown in error messages, so a person or an AI can copy it. */
  const FORMS = {
    key: 'key A minor',
    beat: 'beat 3 beats',
    ai: 'ai yes',
    part: 'part 17 Name of the part',
    before: 'before Title | Text',
    spot: 'spot 3-4 R | Title | What goes wrong | What to do',
    sing: 'sing 1-4 | Text',
    drill: 'drill 1-2 L bass ladder | Title | Movement | Right when',
    ready: 'ready Text',
  };

  const emptyPage = () => ({key: '', beat: '', ai: false, parts: [], before: [], spots: [], sing: [], drills: [], ready: []});

  /* ---- page to text ---- */

  /* A text must stay on its line and inside its field. */
  const tidy = text => String(text ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
  const barsToText = ([first, last]) => first === last ? String(first) : `${first}-${last}`;
  const joined = (head, ...texts) => [head, ...texts.map(tidy)].join(' | ');

  function toText(page) {
    const {key, beat, ai, parts, before, spots, sing, drills, ready} = {...emptyPage(), ...page};
    const lines = [];
    if (tidy(key)) lines.push('key ' + tidy(key));
    if (tidy(beat)) lines.push('beat ' + tidy(beat));
    if (ai) lines.push('ai yes');
    parts.forEach(([bar, name]) => lines.push(`part ${bar} ${tidy(name)}`));
    before.forEach(([title, text]) => lines.push(joined('before ' + tidy(title), text)));
    spots.forEach(spot => lines.push(joined(`spot ${barsToText(spot.b)} ${spot.h}`, spot.t, spot.w, spot.d)));
    sing.forEach(([first, last, text]) => lines.push(joined(`sing ${barsToText([first, last])}`, text)));
    drills.forEach(drill => {
      const head = `drill ${barsToText(drill.b)} ${drill.h} ${drill.skill} ${drill.mode}`;
      lines.push(joined(head, drill.t, drill.do, drill.feel));
    });
    ready.forEach(text => lines.push('ready ' + tidy(text)));
    return lines.length ? lines.join('\n') + '\n' : '';
  }

  /* ---- text to page ---- */

  /* Something is wrong with one line. The message tells how to repair it. */
  class LineError extends Error {}

  const refuse = message => {
    throw new LineError(message);
  };

  /* Long words of a broken line would hide the advice behind them. */
  const quoted = text => `"${text.length > 40 ? text.slice(0, 40) + '…' : text}"`;

  function checkBar(bar, lastBar) {
    if (bar >= 1 && bar <= lastBar) return;
    const range = lastBar === Infinity ? 'Bars are counted from 1.' : `This piece has bars 1 to ${lastBar}.`;
    refuse(`Bar ${bar} does not exist. ${range}`);
  }

  function readBars(word, kind, lastBar) {
    const match = /^(\d+)(?:-(\d+))?$/.exec(word);
    if (!match) refuse(`${quoted(word)} is not a bar. Write one bar, such as 7, or two, such as 3-4. Write: ${FORMS[kind]}`);
    const first = Number(match[1]);
    const last = match[2] ? Number(match[2]) : first;
    checkBar(first, lastBar);
    checkBar(last, lastBar);
    if (first > last) refuse(`Bars ${first}-${last} are in the wrong order. Write ${last}-${first}.`);
    return [first, last];
  }

  /* One word out of a list. what = its name in the message. */
  function readChoice(word, choices, what) {
    const choice = choices.find(other => other.toLowerCase() === word.toLowerCase());
    if (!choice) refuse(`Unknown ${what} ${quoted(word)}. Use one of: ${choices.join(', ')}.`);
    return choice;
  }

  /* The words before the first |, such as "3-4 R". */
  function readHead(field, kind, count) {
    const words = field.replace(/(\d)\s*[-‐‑‒–—−]\s*(?=\d)/g, '$1-').split(' ').filter(Boolean);
    if (words.length !== count) refuse(`The start of this line is not complete, or too long. Write: ${FORMS[kind]}`);
    return words;
  }

  function checkTexts(texts, kind, count) {
    if (texts.length > count) {
      refuse(`Too many texts: ${texts.length} instead of ${count}. Do not use | inside a text. Write: ${FORMS[kind]}`);
    }
    if (texts.length < count || texts.some(text => !text)) refuse(`A text is missing. Write: ${FORMS[kind]}`);
  }

  function readSingle(kind) {
    return (rest, page) => {
      checkTexts([rest], kind, 1);
      if (page[kind]) refuse(`There is already a line with "${kind}". Keep only one.`);
      page[kind] = tidy(rest);
    };
  }

  function readPart(rest, page, lastBar) {
    const match = /^(\d+)(?:\s*\|\s*|\s+)(.+)$/.exec(rest);
    const hasEnd = match && /^[-–—]\s*\d/.test(match[2]); // "part 1 - 16 Main tune"
    if (!match || hasEnd) refuse(`A part has its first bar and a name. The end is worked out. Write: ${FORMS.part}`);
    const bar = Number(match[1]);
    checkBar(bar, lastBar);
    if (page.parts.some(part => part[0] === bar)) refuse(`Two parts start at bar ${bar}. Keep only one.`);
    page.parts.push([bar, tidy(match[2])]);
  }

  /* One reader for every first word. They add to the page, or refuse the line. */
  const READERS = {
    key: readSingle('key'),
    beat: readSingle('beat'),
    ai(rest, page) {
      page.ai = readChoice(rest, ['yes', 'no'], 'answer') === 'yes';
    },
    part: readPart,
    before(rest, page) {
      const texts = fieldsOf(rest);
      checkTexts(texts, 'before', 2);
      page.before.push(texts);
    },
    spot(rest, page, lastBar) {
      const [head, ...texts] = fieldsOf(rest);
      const [bars, hand] = readHead(head, 'spot', 2);
      const b = readBars(bars, 'spot', lastBar);
      const h = readChoice(hand, HANDS, 'hand');
      checkTexts(texts, 'spot', 3);
      const [t, w, d] = texts;
      page.spots.push({b, h, t, w, d});
    },
    sing(rest, page, lastBar) {
      const [head, ...texts] = fieldsOf(rest);
      const [bars] = readHead(head, 'sing', 1);
      const [first, last] = readBars(bars, 'sing', lastBar);
      checkTexts(texts, 'sing', 1);
      page.sing.push([first, last, texts[0]]);
    },
    drill(rest, page, lastBar) {
      const [head, ...texts] = fieldsOf(rest);
      const [bars, hand, skillWord, modeWord] = readHead(head, 'drill', 4);
      const b = readBars(bars, 'drill', lastBar);
      const h = readChoice(hand, HANDS, 'hand');
      const skill = readChoice(skillWord, Object.keys(window.SKILLS), 'skill');
      const mode = readChoice(modeWord, Object.keys(MODES), 'mode');
      checkTexts(texts, 'drill', 3);
      const [t, movement, feel] = texts;
      page.drills.push({b, h, skill, mode, t, do: movement, feel});
    },
    ready(rest, page) {
      const text = tidy(rest);
      checkTexts([text], 'ready', 1);
      page.ready.push(text);
    },
  };

  const fieldsOf = rest => rest.split('|').map(tidy);

  /* Takes away what chat programs add: list marks, and stars or a colon around the first word. */
  const withoutMarkup = line => line
    .replace(/^\s*([-*+•]|\d+[.)])\s+/, '')
    .replace(/^\s*\*\*(\w+:?)\*\*/, '$1')
    .trim();

  function readLine(line, page, lastBar) {
    const [, word, rest] = /^([^\s:]*):?(?:\s+(.*))?$/.exec(line) || [null, line, ''];
    const kind = word.toLowerCase();
    if (!Object.hasOwn(READERS, kind)) {
      refuse(`Unknown first word ${quoted(word)}. Start the line with one of: ${Object.keys(READERS).join(', ')}.`);
    }
    READERS[kind](rest || '', page, lastBar);
  }

  /* Without a part at bar 1, the music before the first part could not be reached. */
  function checkFirstPart(page, partLines, errors) {
    page.parts.sort((a, b) => a[0] - b[0]);
    const first = page.parts[0];
    if (!first || first[0] === 1) return;
    errors.push({line: partLines.get(first), message: `The first part must start at bar 1, not at bar ${first[0]}. Write: part 1 ${first[1]}`});
    first[0] = 1;
  }

  /* Gives {page, errors}. Lines without an error are always in the page. */
  function fromText(text, lastBar = Infinity) {
    const page = emptyPage();
    const errors = [];
    const partLines = new Map(); // on which line every part stands
    String(text ?? '').split(/\r\n|\r|\n/).forEach((raw, i) => {
      const line = withoutMarkup(raw);
      if (!line || line.startsWith('#') || line.startsWith('```')) return;
      const partCount = page.parts.length;
      try {
        readLine(line, page, lastBar);
      } catch (error) {
        if (!(error instanceof LineError)) throw error;
        errors.push({line: i + 1, message: error.message});
      }
      if (page.parts.length > partCount) partLines.set(page.parts.at(-1), i + 1);
    });
    checkFirstPart(page, partLines, errors);
    errors.sort((a, b) => a.line - b.line);
    return {page, errors};
  }

  /* ---- note names, spelled for the key ---- */

  const TONICS = {F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5};
  const FIFTHS = 'FCGDAEB';

  /* The 12 names used in a key, by the number of the key on the piano: {0: 'C', 1: 'C#', ...}.
     Names stand in a row of fifths: ... Bb F C G D A E B F# ... Neighbours in a key are neighbours in this row,
     so a key uses 12 names in a row. A minor key needs its raised 7th, which stands further to the right. */
  function namesInKey(key) {
    const [, letter, sign, mode] = /^\s*([A-G])(?:[ -]?(sharp|flat|#|b|♯|♭))?\s*(minor)?/i.exec(key) || [null, 'C'];
    const isMinor = !!mode;
    const shift = /^(sharp|#|♯)$/i.test(sign) ? 7 : sign ? -7 : 0;
    const tonic = TONICS[letter.toUpperCase()] + shift;
    const signature = isMinor ? tonic - 3 : tonic;
    // not further out than G flat or A sharp, unless the key itself goes there
    const lowest = Math.min(-6, signature - 1);
    const highest = Math.max(10, signature + (isMinor ? 8 : 5));
    const wanted = signature - (isMinor ? 2 : 3);
    const first = Math.min(highest - 11, Math.max(lowest, wanted));
    const names = {};
    for (let place = first; place < first + 12; place++) {
      const accidental = Math.floor((place + 1) / 7);
      const name = FIFTHS[(place + 1) - accidental * 7];
      names[(place * 7 % 12 + 12) % 12] = {name: name + (accidental < 0 ? 'b' : '#').repeat(Math.abs(accidental)), accidental};
    }
    return names;
  }

  function noteName(midi, names) {
    const {name, accidental} = names[midi % 12];
    // C flat belongs to the octave of the C above it, B sharp to that of the B below it
    return name + (Math.floor((midi - accidental) / 12) - 1);
  }

  /* ---- the notes in compact form ---- */

  const middleOf = numbers => [...numbers].sort((a, b) => a - b)[numbers.length >> 1];

  /* What one beat is, for the reader of the notes: how many in a bar, and how long in seconds. */
  function beatOf(song, beatText) {
    const lengths = song.geo.slice(1).map((bar, i) => bar[1] - song.geo[i][1]);
    const barLength = lengths.length ? middleOf(lengths) : song.end - song.geo[0][1];
    const unitLength = song.bpm ? 60 / song.bpm : barLength / 4;
    // the first number of "3 beats" or "6/8"; a few pieces have only words there
    const said = parseInt((/\d+/.exec(beatText) || [])[0], 10);
    const count = said || Math.max(1, Math.round(barLength / unitLength));
    return {count, length: barLength / count, unitLength};
  }

  /* The length of a beat in one bar. A bar with more or fewer beats keeps the usual length;
     any other difference means that the tempo changed. The last bar has some silence after it, so it cannot tell. */
  function beatLengthIn(song, index, beat) {
    const next = song.geo[index + 1];
    if (!next) return index ? beatLengthIn(song, index - 1, beat) : beat.length;
    const length = next[1] - song.geo[index][1];
    const quarters = length / beat.length * 4;
    const isWhole = quarters > .9 && Math.abs(quarters - Math.round(quarters)) < .05;
    return isWhole ? beat.length : length / beat.count;
  }

  /* Times are rounded in the scores, so move a place to the nearest part of a beat, then write two decimals. */
  function placeText(beats) {
    const parts = [1, 2, 3, 4, 5, 6, 8];
    const near = parts.map(part => Math.round(beats * part) / part).find(place => Math.abs(place - beats) < .012);
    return String(Math.round((near ?? beats) * 100 + 1e-6) / 100);
  }

  /* The notes of one hand in one bar: "1:A4 2:C5+E5". moments = [[time, [midi, ...], length], ...] */
  function handText(moments, toPlace, names, beatLength) {
    return moments.map(([time, midis, length], i) => {
      const next = moments[i + 1];
      const gap = Math.min(length, next ? next[0] - time : length);
      const isShort = length < .25 && gap < .1 && gap < beatLength * .2;
      const chord = [...new Set(midis)].sort((a, b) => a - b).map(midi => noteName(midi, names));
      return `${toPlace(time)}:${isShort ? '~' : ''}${chord.join('+')}`;
    }).join(' ');
  }

  /* Notes that start together. A few milliseconds between them are only rounding. */
  function momentsOf(notes) {
    const moments = [];
    notes.forEach(([time, length, midi]) => {
      const last = moments.at(-1);
      if (last && time - last[0] < .01) {
        last[1].push(midi);
        last[2] = Math.max(last[2], length);
      } else {
        moments.push([time, [midi], length]);
      }
    });
    return moments;
  }

  /* {R: '1:A4 ...', L: '...'} for some notes. toPlace turns a time into a place in the bar. */
  function handsOf(notes, toPlace, names, beatLength) {
    const ofHand = hand => handText(momentsOf(notes.filter(note => note[3] === hand)), toPlace, names, beatLength);
    return {R: ofHand(0), L: ofHand(1)};
  }

  /* Sorts the notes into their bars. Notes before bar 1 come first, on their own. */
  function notesByBar(song) {
    const bars = song.geo.map(() => []);
    const pickup = [];
    let bar = -1;
    song.notes.filter(note => note[4] !== 0).sort((a, b) => a[0] - b[0]).forEach(note => {
      while (bar + 1 < song.geo.length && song.geo[bar + 1][1] <= note[0] + .02) bar++;
      (bar < 0 ? pickup : bars[bar]).push(note);
    });
    return {bars, pickup};
  }

  /* One hand. A longer text that stood in an earlier bar is not written again: "L=1". */
  function handOrEarlier(hand, text, number, seen) {
    if (!text) return '';
    const key = hand + text;
    if (text.length > 6 && seen.has(key)) return `${hand}=${seen.get(key)}`;
    if (!seen.has(key)) seen.set(key, number);
    return `${hand} ${text}`;
  }

  /* Joins "25 =1", "26 =2", "27 =3" to "25-27 =1-3". rows = [[bar, earlier bar or 0, text], ...] */
  function joinRepeats(rows) {
    const lines = [];
    let i = 0;
    while (i < rows.length) {
      const [bar, earlier, text] = rows[i];
      let more = 0;
      const goesOn = next => next && next[0] === bar + more + 1 && next[1] === earlier + more + 1;
      while (earlier && goesOn(rows[i + more + 1])) more++;
      if (!earlier) lines.push(`${bar} ${text}`);
      else if (!more) lines.push(`${bar} =${earlier}`);
      else lines.push(`${bar}-${bar + more} =${earlier}-${earlier + more}`);
      i += more + 1;
    }
    return lines;
  }

  function notesText(song, key, beat) {
    const names = namesInKey(key);
    const {bars, pickup} = notesByBar(song);
    const seenBars = new Map();
    const seenHands = new Map();
    const rows = bars.map((notes, i) => {
      const number = song.geo[i][0];
      const beatLength = beatLengthIn(song, i, beat);
      const toPlace = time => placeText((time - song.geo[i][1]) / beatLength + 1);
      const {R, L} = handsOf(notes, toPlace, names, beatLength);
      const whole = `R ${R} L ${L}`;
      if (!R && !L) return [number, 0, 'no new notes'];
      if (seenBars.has(whole)) return [number, seenBars.get(whole), ''];
      seenBars.set(whole, number);
      const hands = [handOrEarlier('R', R, number, seenHands), handOrEarlier('L', L, number, seenHands)];
      return [number, 0, hands.filter(Boolean).join(' ')];
    });
    const lines = joinRepeats(rows);
    if (pickup.length) {
      // counted as the end of a full bar
      const toPlace = time => placeText((time - song.geo[0][1]) / beat.length + beat.count + 1);
      const {R, L} = handsOf(pickup, toPlace, names, beat.length);
      lines.unshift('pickup ' + [R && 'R ' + R, L && 'L ' + L].filter(Boolean).join(' '));
    }
    return lines.join('\n');
  }

  /* ---- everything an AI needs ---- */

  /* The key and beat words of the page, or of the file, and the music itself. */
  function songForAI(id) {
    const entry = Core.all().find(song => song.id === id);
    const own = entry && entry.user ? Core.userSong(id).data : null;
    const isOpen = !!Core.song && Core.song.id === id;
    const drawn = !own && !isOpen && (window.SCORES || {})[id];
    let music = null;
    if (own) music = {notes: own.notes, geo: own.geo, all: [0, own.len]};
    else if (isOpen) music = Core.piece;
    else if (drawn) music = {notes: drawn.notes, geo: drawn.bars, all: [0, drawn.len]};
    if (!entry || !music) throw Error('Open this piece first.');
    if (!music.geo || !music.geo.length) throw Error('This song has no bars, so a learning page cannot be made for it.');
    const [start, end] = music.all;
    // one part of a longer score holds the notes of all parts
    const notes = music.notes.filter(note => note[0] >= start - .05 && note[0] < end);
    const page = own ? window.Pages.get(id) : (window.NOTES[id] || {});
    return {title: entry.t, composer: entry.by, bpm: entry.bpm, unit: entry.unit, key: page.key || '', beat: page.beat || '', notes, geo: music.geo, end};
  }

  const clamp = (number, least, most) => Math.min(most, Math.max(least, Math.round(number)));

  /* How much a good page says about a piece of this length. The pages in the app were counted for this. */
  function amounts(bars) {
    const spots = clamp(bars / 6 + 2, 2, 12);
    const parts = clamp(bars / 14, 1, 8);
    const sing = clamp(bars / 12 + 1, 2, 8);
    const drills = clamp(bars / 14 + 2, 2, 6);
    return `about this many lines: part ${parts}, before 4, spot ${spots}, sing ${sing}, drill ${drills}, ready 4`;
  }

  const SKILL_HINTS = {
    bass: 'low note, then chord',
    voicing: 'top note sings',
    twovoices: 'two lines in one hand',
    octaves: 'loose octaves',
    rotation: 'turning forearm',
    scales: 'even runs',
    arpeggio: 'wide broken chords',
    rolled: 'rolled chords',
    repeated: 'repeated notes',
    ornaments: 'small quick notes',
    chords: 'full chords',
    independence: 'two different hands',
    polyrhythm: '2 against 3',
    jumps: 'arm moves first',
    steady: 'beat and off-beat',
    handover: 'one line, two hands',
    quiet: 'soft control',
    pedal: 'foot',
  };

  const listed = (keys, hints) => keys.map(key => hints[key] ? `${key} (${hints[key]})` : key).join(', ');

  function instructions(lastBar) {
    return `You are a piano teacher. Write a learning page for the piece below, for a student who practices alone.

RULES
- Short, concrete, plain English: one or two sentences in each text. Say which notes and what the hand does.
- Use only facts you can see in the notes below. Fingerings, note lengths, rests, pedal and loudness are not listed: do not say they are printed. Never invent fingerings, history or sources.
- Name bars exactly, and look at each bar again before you name it. The last bar is ${lastBar}.
- In texts write "F sharp", not "F#".
- Write ${amounts(lastBar)}. Choose the bars that are really hard, from the whole piece. Write about music that returns only once.
- Answer with only the page, in one code block.

FORMAT
One thing on each line. The first word says what it is. | stands between texts, never inside one. Examples from another piece:
part 1 Main tune
part 17 Second tune
before Reach | The left-hand chords stay within a seventh.
spot 3-4 R | Small notes before E | They push the E off the beat. | Play bar 4 without them first.
sing 1-4 | Grow toward the high A in bar 3.
drill 1-2 L bass ladder | Drop and float | Let the arm carry the hand to the chord. | The chord is an echo.
ready Bar 21 arrives in time, three times in a row.

part: first bar and name; part 1 must be there. before: title | what to know first. spot: bars, hand | title | what goes wrong | what to do. sing: bars | how to shape the music. drill: bars, hand, skill, mode | title | movement | how it feels when right. ready: a test the student can pass.
Bars: 7 or 3-4. Hands: R, L or B (both).
Skills: ${listed(Object.keys(window.SKILLS), SKILL_HINTS)}.
Modes: ${listed(Object.keys(MODES), MODES)}.`;
  }

  const NOTE_VALUES = {0.25: 'sixteenth', 0.5: 'eighth', 0.75: 'dotted eighth', 1: 'quarter', 1.5: 'dotted quarter', 2: 'half', 3: 'dotted half', 4: 'whole'};

  /* ", each one half note", or nothing when it cannot be known */
  function beatValue(song, beat) {
    if (!song.bpm) return '';
    const quarters = beat.length / beat.unitLength * (song.unit === 'eighth' ? .5 : 1);
    const value = Object.keys(NOTE_VALUES).find(other => Math.abs(other - quarters) < .04 * other);
    return value ? `, each one ${NOTE_VALUES[value]} note` : '';
  }

  /* Not the number of bars: a built-in piece may leave a number out, where the printed score does. */
  const lastBarOf = song => song.geo.at(-1)[0];

  function aboutPiece(song, beat) {
    const facts = [`Title: ${tidy(song.title)}`];
    if (song.composer) facts.push(`Composer: ${tidy(song.composer)}`);
    if (song.bpm) facts.push(`Tempo: ${song.bpm} ${song.unit || 'quarter'} notes a minute`);
    facts.push(`Bars: 1 to ${lastBarOf(song)}`);
    facts.push(`Beats in a bar: ${beat.count}${beatValue(song, beat)}`);
    const first = ['ai yes', 'key ' + (tidy(song.key) || '(work it out)'), 'beat ' + (tidy(song.beat) || beat.count + ' beats')];
    return `${facts.join('\n')}\nBegin the page with these lines:\n${first.join('\n')}`;
  }

  const LEGEND = 'One line for each bar: its number, then R (right hand) and L (left hand). '
    + '"2.5:C4+E4" means C4 and E4 start together, halfway between beats 2 and 3; beat 1 starts the bar, .25 .5 .75 are quarters of a beat, .33 .67 thirds. '
    + 'C4 is middle C. ~ is a very short note, often an ornament. "9 =1" means bar 9 is the same as bar 1, "L=1" that the left hand is. '
    + 'A hand that is not there starts no new note.';

  /* The text for any AI chat. Throws an Error with a sentence for the person when the piece has no bars. */
  function forAI(id) {
    const song = songForAI(id);
    const beat = beatOf(song, song.beat);
    return `${instructions(lastBarOf(song))}\n\nTHE PIECE\n${aboutPiece(song, beat)}\n\nNOTES\n${LEGEND}\n${notesText(song, song.key, beat)}\n`;
  }

  window.Pages = {empty: emptyPage, toText, fromText, forAI};
})();
