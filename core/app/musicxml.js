/* Turns a MusicXML file into song data: importMusicXML(file). See "Song record" in docs/CONTRACT.md.
   Also Core.cleanSvg(markup), which makes drawings from other files safe.
   The times come from the file itself. Verovio (in vendor/) only draws. Both meet in the note ids that prepareForDrawing sets.
   Files may come from strangers, so the drawing is built again from a short list of allowed elements and attributes. */
(() => {
  const HERE = document.currentScript.src;
  const VEROVIO = new URL('../../vendor/verovio/verovio-toolkit-wasm.js', HERE).href;
  const SVG = 'http://www.w3.org/2000/svg';
  const MEGABYTE = 1024 * 1024;
  const LARGEST_FILE = 20 * MEGABYTE;

  /* An error whose message can be shown to the person. */
  class ImportError extends Error {}

  const SAY = {
    empty: 'This file is empty.',
    large: 'This file is too large. The app takes files up to 20 MB.',
    picture: 'This is a PDF or a picture. It must be converted to MusicXML first, with a program that reads sheet music.',
    midi: 'This is a MIDI file, not MusicXML. MIDI files have no page of music to show.',
    musescore: 'This is a MuseScore file. Open it in MuseScore, export it as MusicXML, and import that file.',
    other: 'This is not a MusicXML file. Export your score as MusicXML (.musicxml, .xml or .mxl) and try again.',
    broken: 'This file is broken or incomplete. Export it again from your music program.',
    noUnpacking: 'This browser is too old to open .mxl files. Export your score as .musicxml instead.',
    entities: 'This file has hidden definitions that the app does not accept. Export it again from your music program.',
    timewise: 'This is an old kind of MusicXML. Open it in a music program, export it again, and import the new file.',
    instruments: 'This file has more than one instrument. Export the piano part alone from your music program, and import that file.',
    staves: 'This file has more than two staves. Export the piano part alone, with two staves, and import that file.',
    noNotes: 'There are no notes in this file.',
    library: 'The part of the app that draws music did not load. Check that the “vendor” folder is still next to the app.',
    drawing: 'The app could not draw this score. Export it again from your music program, or try another version of the piece.'
  };

  const WARN = {
    repeats: 'This score has repeat signs or endings. The app plays every bar once, from first to last.',
    oneStaff: 'This score has only one staff. Notes from middle C up are given to the right hand, lower notes to the left hand.',
    noTempo: 'This file does not say how fast to start. The app uses 100 quarter notes a minute.'
  };

  const refuse = reason => {
    throw new ImportError(SAY[reason]);
  };
  const round = number => Math.round(number * 1000) / 1000;

  /* ---- from the file to text ---- */

  const startsWith = (bytes, text, at = 0) => [...text].every((letter, i) => bytes[at + i] === letter.charCodeAt(0));

  function isPicture(bytes) {
    const starts = ['%PDF', '\x89PNG', '\xff\xd8\xff', 'GIF8', 'BM', 'II*\0', 'MM\0*'];
    const isHeic = startsWith(bytes, 'ftyp', 4);
    const isWebp = startsWith(bytes, 'RIFF') && startsWith(bytes, 'WEBP', 8);
    return isHeic || isWebp || starts.some(start => startsWith(bytes, start));
  }

  function encodingOf(bytes) {
    const [a, b] = bytes;
    if (a === 0xff && b === 0xfe) return 'utf-16le';
    if (a === 0xfe && b === 0xff) return 'utf-16be';
    /* without a byte order mark, the first "<" still shows which byte comes first */
    if (a === 0x3c && b === 0) return 'utf-16le';
    if (a === 0 && b === 0x3c) return 'utf-16be';
    const start = String.fromCharCode(...bytes.subarray(0, 200));
    const declared = start.match(/^[^<]*<\?xml[^>]*encoding=["']([\w.-]+)["']/);
    /* a file that can be read byte by byte like this is not UTF-16, whatever it says */
    return declared && !/^utf-?16/i.test(declared[1]) ? declared[1] : 'utf-8';
  }

  function decode(bytes) {
    let decoder;
    try {
      decoder = new TextDecoder(encodingOf(bytes));
    } catch (error) {
      decoder = new TextDecoder();
    }
    return decoder.decode(bytes);
  }

  async function textOf(file) {
    if (file.size > LARGEST_FILE) refuse('large');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!bytes.length) refuse('empty');
    if (isPicture(bytes)) refuse('picture');
    if (startsWith(bytes, 'MThd')) refuse('midi');
    if (startsWith(bytes, 'PK')) return decode(await unpack(bytes));
    return decode(bytes);
  }

  /* ---- .mxl is a zip file ---- */

  /* The list of files stands at the end of a zip. Gives {name: {method, start, size}}. */
  function zipEntries(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = bytes.length - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) refuse('broken');
    const count = view.getUint16(end + 10, true);
    let at = view.getUint32(end + 16, true);
    const entries = new Map();
    for (let i = 0; i < count; i++) {
      if (view.getUint32(at, true) !== 0x02014b50) refuse('broken');
      const nameLength = view.getUint16(at + 28, true);
      const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
      const local = view.getUint32(at + 42, true);
      /* the name and extra field can have other lengths here than in the list */
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      entries.set(name, {method: view.getUint16(at + 10, true), start, size: view.getUint32(at + 20, true)});
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
    return entries;
  }

  /* Stops while unpacking, because a tiny zip can hold a huge file. */
  async function inflate(packed) {
    if (!window.DecompressionStream) refuse('noUnpacking');
    const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > LARGEST_FILE) {
        await reader.cancel();
        refuse('large');
      }
      chunks.push(value);
    }
    return new Uint8Array(await new Blob(chunks).arrayBuffer());
  }

  async function unzip(bytes, entry) {
    const packed = bytes.subarray(entry.start, entry.start + entry.size);
    if (entry.method === 0) return packed;
    if (entry.method === 8) return inflate(packed);
    return refuse('broken');
  }

  async function unpack(bytes) {
    try {
      const entries = zipEntries(bytes);
      const names = [...entries.keys()];
      if (names.some(name => name.endsWith('.mscx'))) refuse('musescore');
      const container = entries.get('META-INF/container.xml');
      const listed = container && decode(await unzip(bytes, container)).match(/full-path\s*=\s*["']([^"']+)["']/);
      const isScore = name => /\.(musicxml|xml)$/i.test(name) && !/^(META-INF|__MACOSX)\//.test(name);
      const score = listed && entries.get(listed[1]) || entries.get(names.find(isScore));
      if (!score) refuse('other');
      return await unzip(bytes, score);
    } catch (error) {
      if (error instanceof ImportError) throw error;
      return refuse('broken');
    }
  }

  /* ---- from text to a checked document ---- */

  function parse(text) {
    /* entities can make a small file explode in memory, and no music program writes them */
    if (/<!ENTITY/i.test(text)) refuse('entities');
    if (!/<(\w+:)?score-(part|time)wise/.test(text)) refuse('other');
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    if (xml.getElementsByTagName('parsererror').length) refuse('broken');
    if (xml.documentElement.localName === 'score-timewise') refuse('timewise');
    if (xml.documentElement.localName !== 'score-partwise') refuse('other');
    return xml;
  }

  const childrenOf = (element, name) => [...element.children].filter(child => child.localName === name);
  const childOf = (element, name) => [...element.children].find(child => child.localName === name);
  const textIn = (element, name) => {
    const child = element && childOf(element, name);
    return child ? child.textContent.trim() : '';
  };
  const numberIn = (element, name, otherwise = 0) => {
    const text = textIn(element, name);
    const number = parseFloat(text);
    return Number.isFinite(number) ? number : otherwise;
  };

  /* ---- which hand plays ---- */

  const RIGHT = /\b(right|rh|r\.\s?h|droite|rechte|destra|derecha)\b/i;
  const LEFT = /\b(left|lh|l\.\s?h|gauche|linke|sinistra|izquierda)\b/i;
  const PIANO = /piano|klavier|clavier|keyboard|pno/i;

  /* Gives handOf(part number, staff, midi) or refuses the file. */
  function handRule(xml, parts, staffCounts, warnings) {
    if (parts.length > 2) refuse('instruments');
    if (parts.length === 2) {
      const names = parts.map(part => partName(xml, part));
      const leftFirst = LEFT.test(names[0]) && RIGHT.test(names[1]);
      const rightFirst = RIGHT.test(names[0]) && LEFT.test(names[1]);
      const bothPiano = names.every(name => PIANO.test(name));
      if (!leftFirst && !rightFirst && !bothPiano) refuse('instruments');
      if (staffCounts.some(count => count > 1)) refuse('staves');
      return part => leftFirst ? 1 - part : part;
    }
    if (staffCounts[0] > 2) refuse('staves');
    if (staffCounts[0] === 2) return (part, staff) => staff - 1;
    warnings.push(WARN.oneStaff);
    return (part, staff, midi) => midi >= 60 ? 0 : 1;
  }

  function partName(xml, part) {
    const list = [...xml.getElementsByTagName('score-part')];
    return textIn(list.find(item => item.getAttribute('id') === part.getAttribute('id')), 'part-name');
  }

  function staffCount(part) {
    const said = [...part.getElementsByTagName('staves')].map(element => parseInt(element.textContent, 10) || 1);
    const used = [...part.getElementsByTagName('staff')].map(element => parseInt(element.textContent, 10) || 1);
    return [...said, ...used].reduce((most, count) => Math.max(most, count), 1);
  }

  /* ---- reading the notes. All places are counted in quarter notes from the start of a bar ---- */

  const STEPS = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
  const UNITS = {breve: 8, whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25, '32nd': 0.125};

  function midiOf(pitch) {
    const step = STEPS[textIn(pitch, 'step')];
    if (step === undefined) refuse('broken');
    return Math.round(12 * (numberIn(pitch, 'octave', 4) + 1) + step + numberIn(pitch, 'alter'));
  }

  /* Quarter notes a minute, and whether the printed mark counts eighth notes. */
  function tempoOf(element) {
    const sound = element.localName === 'sound' ? element : childOf(element, 'sound');
    const metronome = element.getElementsByTagName('metronome')[0];
    const unit = textIn(metronome, 'beat-unit');
    const dots = metronome ? childrenOf(metronome, 'beat-unit-dot').length : 0;
    const printed = parseFloat((textIn(metronome, 'per-minute').match(/\d+(\.\d+)?/) || [])[0]);
    const spoken = parseFloat(sound && sound.getAttribute('tempo'));
    const bpm = spoken > 0 ? spoken : printed * (UNITS[unit] || 1) * (2 - 0.5 ** dots);
    if (!(bpm > 0)) return null;
    return {bpm: Math.min(600, Math.max(10, bpm)), inEighths: unit === 'eighth' && !dots};
  }

  /* Reads one part and adds to score: notes, graces, tempos, pedals, and the length of every bar. */
  function readPart(part, partNumber, score) {
    let divisions = 1;
    let barLength = 4;
    childrenOf(part, 'measure').forEach((measure, bar) => {
      let at = 0;
      let furthest = 0;
      let chord = null;
      let graces = [];

      const quarters = element => numberIn(element, 'duration') / divisions;
      const move = distance => {
        at = Math.max(0, at + distance);
        furthest = Math.max(furthest, at);
      };
      /* main is the note that the waiting small notes lead to, or null when the voice stops after them */
      const endGraces = main => {
        if (graces.length) score.graces.push({notes: graces, bar, at, main});
        graces = [];
      };

      const readAttributes = element => {
        divisions = numberIn(element, 'divisions', divisions) || 1;
        const time = childOf(element, 'time');
        const beats = textIn(time, 'beats').split('+').reduce((sum, count) => sum + (parseInt(count, 10) || 0), 0);
        const beatType = numberIn(time, 'beat-type', 4);
        if (beats && beatType) barLength = beats * 4 / beatType;
      };

      const readNote = element => {
        const pitch = childOf(element, 'pitch');
        const isGrace = !!childOf(element, 'grace');
        const isChord = !!childOf(element, 'chord') && !!chord;
        const length = isGrace ? 0 : quarters(element);
        const voice = textIn(element, 'voice') || '1';
        if (!isChord) {
          chord = {at, voice, notes: []};
          if (isGrace) graces.push(chord);
          else endGraces(graces.length && graces[0].voice === voice ? chord : null);
        }
        const ties = childrenOf(element, 'tie').map(tie => tie.getAttribute('type'));
        /* cue notes are there to read, not to play */
        if (pitch && !childOf(element, 'cue')) {
          const note = {
            element, bar, voice, length,
            at: chord.at,
            part: partNumber,
            staff: numberIn(element, 'staff', 1),
            midi: midiOf(pitch),
            isGrace,
            tieStart: ties.includes('start'),
            tieStop: ties.includes('stop')
          };
          chord.notes.push(note);
          score.notes.push(note);
        }
        if (!isGrace && !isChord) move(length);
      };

      const readDirection = element => {
        const place = Math.max(0, at + numberIn(element, 'offset') / divisions);
        const tempo = tempoOf(element);
        if (tempo) score.tempos.push({...tempo, bar, at: place});
        for (const pedal of element.getElementsByTagName('pedal')) {
          score.pedals.push({type: pedal.getAttribute('type'), bar, at: place});
        }
      };

      const readers = {
        attributes: readAttributes,
        note: readNote,
        backup: element => {
          endGraces(null);
          move(-quarters(element));
        },
        forward: element => {
          endGraces(null);
          move(quarters(element));
        },
        direction: readDirection,
        sound: readDirection
      };
      for (const element of measure.children) {
        const read = readers[element.localName];
        if (read) read(element);
      }
      endGraces(null);
      score.barLengths[bar] = Math.max(score.barLengths[bar] || 0, furthest || barLength);
    });
  }

  function hasRepeats(xml) {
    const signs = ['repeat', 'ending', 'segno', 'coda'];
    const jumps = ['dacapo', 'dalsegno', 'tocoda', 'segno', 'coda'];
    const sounds = [...xml.getElementsByTagName('sound')];
    return signs.some(name => xml.getElementsByTagName(name).length) || sounds.some(sound => jumps.some(name => sound.hasAttribute(name)));
  }

  function readScore(xml) {
    const parts = childrenOf(xml.documentElement, 'part');
    if (!parts.length) refuse('broken');
    const warnings = [];
    const handOf = handRule(xml, parts, parts.map(staffCount), warnings);
    const score = {notes: [], graces: [], tempos: [], pedals: [], barLengths: [], warnings};
    parts.forEach((part, number) => readPart(part, number, score));
    if (!score.notes.length) refuse('noNotes');
    score.notes.forEach(note => {
      note.hand = handOf(note.part, note.staff, note.midi);
    });
    if (hasRepeats(xml)) warnings.push(WARN.repeats);
    return score;
  }

  /* ---- from quarter notes to seconds ---- */

  /* Gives seconds(bar, at), and the first tempo for the page. */
  function makeClock(score) {
    const barStarts = [];
    let total = 0;
    score.barLengths.forEach(length => {
      barStarts.push(total);
      total += length;
    });
    const tempos = score.tempos.map(tempo => ({...tempo, quarter: barStarts[tempo.bar] + tempo.at}));
    tempos.sort((a, b) => a.quarter - b.quarter);
    if (!tempos.length || tempos[0].quarter > 0.001) {
      tempos.unshift({bpm: 100, quarter: 0, inEighths: false});
      score.warnings.push(WARN.noTempo);
    }
    let last = {quarter: 0, second: 0, bpm: tempos[0].bpm};
    const pieces = tempos.map(({quarter, bpm}) => {
      last = {quarter, bpm, second: last.second + (quarter - last.quarter) * 60 / last.bpm};
      return last;
    });
    const secondsAt = quarter => {
      let piece = pieces[0];
      for (const next of pieces) {
        if (next.quarter > quarter) break;
        piece = next;
      }
      return piece.second + (quarter - piece.quarter) * 60 / piece.bpm;
    };
    return {
      first: tempos[0],
      seconds: (bar, at) => secondsAt(barStarts[bar] + at),
      barStarts: barStarts.map(secondsAt),
      end: secondsAt(total)
    };
  }

  /* A tied-on note is drawn, but the first note sounds for all of them. */
  function joinTies(notes) {
    const open = new Map();
    const inOrder = [...notes].sort((a, b) => a.start - b.start || a.end - b.end);
    inOrder.forEach(note => {
      const waiting = open.get(note.midi) || [];
      const fits = waiting.filter(other => Math.abs(other.end - note.start) < 0.01);
      const first = note.tieStop && (fits.find(other => other.voice === note.voice) || fits[0]);
      if (first) {
        first.end = Math.max(first.end, note.end);
        note.tiedTo = first;
      }
      const rest = waiting.filter(other => other !== first);
      if (note.tieStart) rest.push(first || note);
      open.set(note.midi, rest);
    });
    notes.forEach(note => {
      if (note.tiedTo) note.end = note.tiedTo.end;
    });
  }

  const GRACE = 0.07;

  /* Small notes sound just before their note. At the start of a bar they take the place of the note, which then comes
     a moment later: before the bar line they would belong to the bar, and often the line of music, before. */
  function placeGraces(score, clock) {
    score.graces.forEach(({notes: groups, bar, at, main}) => {
      const place = clock.seconds(bar, at);
      const isOnBeat = at < 0.001;
      const mainEnd = main && main.notes.length ? main.notes[0].writtenEnd : clock.seconds(bar, score.barLengths[bar]);
      const room = isOnBeat ? mainEnd - place : place - clock.barStarts[bar];
      const step = Math.min(GRACE, room / 2 / groups.length);
      const first = isOnBeat ? place : place - step * groups.length;
      groups.forEach((group, i) => group.notes.forEach(note => {
        note.start = first + i * step;
        note.end = Math.max(note.end, note.start + step);
      }));
      if (isOnBeat && main) {
        main.notes.forEach(note => {
          note.start = place + step * groups.length;
        });
      }
    });
  }

  /* [[down, up], ...] in seconds. A pedal mark without an end lasts for its bar at most. */
  function pedalTimes(score, clock) {
    const marks = score.pedals.map(pedal => ({...pedal, time: clock.seconds(pedal.bar, pedal.at)}));
    const isUp = mark => mark.type === 'stop' || mark.type === 'change';
    marks.sort((a, b) => a.time - b.time || isUp(b) - isUp(a));
    return marks.filter(mark => mark.type === 'start' || mark.type === 'change').map(mark => {
      const next = marks.slice(marks.indexOf(mark) + 1).find(other => isUp(other) || other.type === 'start');
      const barEnd = clock.seconds(mark.bar, score.barLengths[mark.bar]);
      if (next && isUp(next)) return [mark.time, next.time];
      return [mark.time, next ? Math.min(next.time, barEnd) : barEnd];
    });
  }

  /* Sets start, end and heard of every note, in seconds. */
  function timeNotes(score, clock) {
    score.notes.forEach(note => {
      note.start = clock.seconds(note.bar, note.at);
      note.end = clock.seconds(note.bar, note.at + note.length);
      note.writtenEnd = note.end;
    });
    joinTies(score.notes);
    placeGraces(score, clock);
    const pedals = pedalTimes(score, clock);
    score.notes.forEach(note => {
      const held = pedals.find(([down, up]) => down + 0.01 < note.end && note.end < up - 0.01);
      const silent = held ? held[1] : note.end;
      note.heard = note.tiedTo ? 0 : Math.max(0.08, silent - note.start);
    });
  }

  /* ---- about the piece ---- */

  const TONICS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
  /* how far the first note of the mode lies from the major key with the same signs, counted in fifths */
  const MODES = {major: 0, ionian: 0, mixolydian: 1, dorian: 2, minor: 3, aeolian: 3, phrygian: 4, locrian: 5, lydian: -1};

  function keyName(xml) {
    const key = xml.getElementsByTagName('key')[0];
    if (!key || !childOf(key, 'fifths')) return '';
    const said = textIn(key, 'mode').toLowerCase();
    const mode = said in MODES ? said : 'major';
    const place = numberIn(key, 'fifths') + MODES[mode] + 1;
    const sign = Math.floor(place / 7);
    const letter = TONICS[place - sign * 7];
    if (!letter || Math.abs(sign) > 1) return '';
    return letter + (sign > 0 ? ' sharp' : sign < 0 ? ' flat' : '') + ' ' + mode;
  }

  /* '3 beats', or '6/8' because the app turns that into two swings of three */
  function beatName(xml) {
    const time = xml.getElementsByTagName('time')[0];
    const beats = textIn(time, 'beats').split('+').reduce((sum, count) => sum + (parseInt(count, 10) || 0), 0);
    if (!beats) return '';
    if (textIn(time, 'beat-type') === '8' && beats > 3 && beats % 3 === 0) return `${beats}/8`;
    return beats === 1 ? '1 beat' : `${beats} beats`;
  }

  function readMeta(xml, clock) {
    const root = xml.documentElement;
    const tidy = text => (text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    /* some programs only print the title on the page and leave the real field empty */
    const printed = type => {
      const credit = childrenOf(root, 'credit').find(item => textIn(item, 'credit-type') === type);
      return textIn(credit, 'credit-words');
    };
    const creators = [...root.getElementsByTagName('creator')];
    const composer = creators.find(creator => creator.getAttribute('type') === 'composer');
    const {bpm, inEighths} = clock.first;
    return {
      title: tidy(textIn(childOf(root, 'work'), 'work-title') || textIn(root, 'movement-title') || printed('title')),
      composer: tidy(composer && composer.textContent.trim() || printed('composer')),
      key: keyName(xml),
      beat: beatName(xml),
      bpm: Math.round(inEighths ? bpm * 2 : bpm),
      unit: inEighths ? 'eighth' : 'quarter'
    };
  }

  /* ---- drawing ---- */

  const removeAll = (root, names) => names.forEach(name => {
    [...root.getElementsByTagName(name)].forEach(element => element.remove());
  });

  /* Some programs write the same tempo mark several times in one place. One is enough on the page. */
  function removeRepeatedTempos(measure) {
    let seen = new Set();
    [...measure.children].forEach(element => {
      if (element.localName === 'note') seen = new Set();
      if (element.localName !== 'direction' || !element.getElementsByTagName('metronome').length) return;
      const mark = element.textContent.replace(/\s+/g, ' ');
      if (seen.has(mark)) element.remove();
      seen.add(mark);
    });
  }

  /* Changes the document so that Verovio draws what the app needs. */
  function prepareForDrawing(xml, sorted) {
    const root = xml.documentElement;
    /* page settings and titles are not used. A measure-style can roll many bars of rest into one, or hide notes behind a sign */
    removeAll(root, ['defaults', 'credit', 'print', 'measure-style', 'part-group', 'part-name-display', 'part-abbreviation', 'part-abbreviation-display']);
    /* the name of the instrument would push the first line to the right */
    [...root.getElementsByTagName('part-name')].forEach(name => {
      name.textContent = '';
    });
    const parts = childrenOf(root, 'part');
    if (parts.length === 2) addBrace(xml);
    parts.forEach(part => {
      part.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
      childrenOf(part, 'measure').forEach((measure, i) => {
        /* the app counts a pickup bar as bar 1, so the printed numbers must do so too */
        measure.setAttribute('number', i + 1);
        measure.removeAttribute('implicit');
        removeRepeatedTempos(measure);
      });
    });
    sorted.forEach((note, i) => note.element.setAttribute('id', 'note-' + i));
    /* without the doctype, which the library does not need */
    return new XMLSerializer().serializeToString(root);
  }

  function addBrace(xml) {
    const list = xml.getElementsByTagName('part-list')[0];
    const group = type => {
      const element = xml.createElementNS(list.namespaceURI, 'part-group');
      element.setAttribute('number', '1');
      element.setAttribute('type', type);
      return element;
    };
    const start = group('start');
    for (const [name, value] of [['group-symbol', 'brace'], ['group-barline', 'yes']]) {
      const child = xml.createElementNS(list.namespaceURI, name);
      child.textContent = value;
      start.append(child);
    }
    list.prepend(start);
    list.append(group('stop'));
  }

  let library = null;

  function loadVerovio() {
    library ??= new Promise((resolve, reject) => {
      const fail = () => reject(new ImportError(SAY.library));
      const script = document.createElement('script');
      /* the program is stored as text inside the file, and breaks when it is read in another encoding */
      script.charset = 'utf-8';
      script.src = VEROVIO;
      script.onerror = fail;
      script.onload = () => {
        const {module} = window.verovio;
        /* it can be ready before this line runs, and then never calls back */
        if (module._malloc) resolve(window.verovio);
        else module.onRuntimeInitialized = () => resolve(window.verovio);
        setTimeout(fail, 30000);
      };
      document.head.append(script);
    });
    /* after a failure the next import tries again */
    library.catch(() => {
      library = null;
    });
    return library;
  }

  /* The app draws in units of 1/100 of the page width, with 1 unit between two staff lines, like the built-in scores.
     Verovio has 180 of its own units between two staff lines. */
  const PAGE = 100;
  const SCALE = 1 / 180;
  const INDENT = 3.6;
  const RIGHT_EDGE = 1;
  const AIR = 1.2;

  /* Gives the pages Verovio draws, as documents that are not on the page. */
  async function engrave(musicxml) {
    const verovio = await loadVerovio();
    try {
      verovio.enableLog(verovio.LOG_OFF);
      const toolkit = new verovio.toolkit();
      toolkit.setOptions({
        pageWidth: Math.round((PAGE - INDENT - RIGHT_EDGE) / SCALE / 10),
        pageHeight: 60000,
        pageMarginLeft: 0,
        pageMarginRight: 0,
        adjustPageHeight: true,
        breaks: 'auto',
        header: 'none',
        footer: 'none',
        svgViewBox: true,
        scale: 100,
        /* words as shapes: they look the same everywhere, need no font, and no text of the file gets into the page */
        svgTextAsPaths: true,
        /* by itself Verovio plays repeats out, and the app counts every bar once */
        expandNever: true,
        /* a little stronger than usual, as in the built-in scores: this has to be clear on a phone */
        staffLineWidth: 0.22,
        stemWidth: 0.26
      });
      const isLoaded = toolkit.loadData(musicxml);
      const pages = [];
      for (let page = 1; isLoaded && page <= toolkit.getPageCount(); page++) {
        pages.push(new DOMParser().parseFromString(toolkit.renderToSVG(page), 'image/svg+xml'));
      }
      toolkit.destroy();
      if (!pages.length || pages.some(page => page.getElementsByTagName('parsererror').length)) refuse('drawing');
      return pages;
    } catch (error) {
      /* a crash leaves the library unusable, so load it again next time */
      library = null;
      throw error instanceof ImportError ? error : new ImportError(SAY.drawing);
    }
  }

  /* ---- safe drawings ---- */

  const NUMBER = /^-?[\d.]+(e-?\d+)?(px)?$/;
  const SHAPES = ['path', 'use', 'polyline', 'polygon', 'line', 'rect', 'ellipse', 'circle'];
  const ATTRIBUTES = {
    d: /^[MLHVCSQTAZ\d\s.,e+-]+$/i,
    points: /^[\d\s.,e+-]+$/,
    transform: /^((translate|scale|rotate|matrix)\([\d\s.,e+-]+\)\s*)+$/,
    fill: /^(none|transparent|currentColor)$/,
    stroke: /^(none|currentColor)$/,
    visibility: /^hidden$/,
    'stroke-linecap': /^(butt|round|square)$/,
    'stroke-linejoin': /^(miter|round|bevel)$/,
    'stroke-dasharray': /^[\d\s.,]+$/
  };
  for (const name of ['x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'stroke-width', 'opacity', 'fill-opacity']) ATTRIBUTES[name] = NUMBER;

  /* Attributes that only one kind of element may have. Only a path can have an id, and only an id of the form this file
     makes: so a drawing cannot take the name of a part of the app, or let symbols use each other without end. */
  const OWN_ATTRIBUTES = {
    svg: {viewBox: /^-?[\d.]+( -?[\d.]+){3}$/},
    g: {class: /^n$/, 'data-i': /^\d+$/},
    path: {id: /^mx[a-z\d]+-\d+$/},
    use: {href: /^#mx[a-z\d]+-\d+$/}
  };

  function copySafely(from, name) {
    const copy = document.createElementNS(SVG, name);
    const allowed = {...ATTRIBUTES, ...OWN_ATTRIBUTES[name]};
    for (const {name: attribute, value} of from.attributes) {
      if (Object.hasOwn(allowed, attribute) && allowed[attribute].test(value)) copy.setAttribute(attribute, value);
    }
    /* Verovio does this in a style sheet, which would also reach the rest of the page */
    if (copy.hasAttribute('stroke-width') && !copy.hasAttribute('stroke')) copy.setAttribute('stroke', 'currentColor');
    return copy;
  }

  /* As text. Only a whole <svg> needs to name its kind. */
  function write(element) {
    const text = new XMLSerializer().serializeToString(element);
    return element.localName === 'svg' ? text : text.replaceAll(` xmlns="${SVG}"`, '');
  }

  /* Children that are not allowed are left out with everything inside them. */
  function copyClean(from, name) {
    const copy = copySafely(from, name);
    for (const child of from.children) {
      if (child.localName === 'g' || SHAPES.includes(child.localName)) copy.append(copyClean(child, child.localName));
    }
    return copy;
  }

  /* Takes a whole <svg>, or the inside of <defs>, and gives back only what is known to be safe.
     Drawings made by this file come back unchanged. Markup that cannot be read gives ''. */
  function cleanSvg(markup) {
    const text = String(markup ?? '').trim();
    /* a doctype can define entities, and no drawing of this app has one */
    if (text.includes('<!')) return '';
    const isWhole = /^(<\?xml[^>]*>\s*)?<svg[\s>]/.test(text);
    try {
      const page = new DOMParser().parseFromString(isWhole ? text : `<svg xmlns="${SVG}">${text}</svg>`, 'image/svg+xml');
      if (page.getElementsByTagName('parsererror').length) return '';
      const copy = copyClean(page.documentElement, 'svg');
      return isWhole ? write(copy) : [...copy.children].map(write).join('');
    } catch (error) {
      /* groups inside groups inside groups, thousands deep */
      return '';
    }
  }

  /* ---- from the drawing of Verovio to the drawing of the app ---- */

  /* Symbols get new names, because two songs can be on the page at the same time. The same file always gives the same names. */
  function readSymbols(pages, prefix) {
    const names = new Map();
    const symbols = [];
    pages.forEach((page, number) => {
      page.querySelectorAll('defs > path[id]').forEach(path => {
        const copy = copySafely(path, 'path');
        copy.id = prefix + symbols.length;
        names.set(number + '#' + path.id, copy.id);
        symbols.push(copy);
      });
    });
    return {names, symbols};
  }

  const HEADER = '.clef, .keySig, .meterSig';

  /* Copies a drawing. Groups that say nothing are left out, to keep songs small.
     found collects the copies of the signs at the start of a staff. */
  function copyDrawing(from, nameOf, found) {
    const tag = from.localName;
    if (from.matches('.placeholder')) return [];
    if (tag === 'use') {
      const name = nameOf(from.getAttribute('href') || from.getAttribute('xlink:href') || '');
      if (!name) return [];
      const copy = copySafely(from, 'use');
      copy.setAttribute('href', '#' + name);
      return [copy];
    }
    if (SHAPES.includes(tag)) return [copySafely(from, tag)];
    if (tag !== 'g') return [];
    const inside = [...from.children].flatMap(child => copyDrawing(child, nameOf, found));
    if (!inside.length) return [];
    const group = copySafely(from, 'g');
    const note = from.matches('.note') && from.id.match(/^note-(\d+)$/);
    if (note) {
      group.setAttribute('class', 'n');
      group.setAttribute('data-i', note[1]);
    }
    const isHeader = from.matches(HEADER) && from.parentNode.matches('.staff');
    if (isHeader) found.set(from, group);
    if (!group.attributes.length && !isHeader) return inside;
    group.append(...inside);
    return [group];
  }

  /* Left and right end of a bar, from its first staff line. */
  function barEdges(measure) {
    const staffLine = measure.querySelector('.staff > path');
    const numbers = staffLine && staffLine.getAttribute('d').match(/-?[\d.]+/g).map(Number);
    if (!numbers || numbers.length < 4) refuse('drawing');
    return [numbers[0], numbers[2]];
  }

  /* Where the notes of a bar can start: after the clef, key and time that stand before them. */
  function headerEnd(measure, copies, left) {
    const isBeforeNotes = sign => {
      const layer = sign.parentNode.querySelector('.layer');
      return !layer || sign.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING;
    };
    const signs = [...measure.querySelectorAll(HEADER)].filter(sign => copies.has(sign) && isBeforeNotes(sign));
    const ends = signs.map(sign => {
      const box = copies.get(sign).getBBox();
      return box.x + box.width;
    });
    return Math.max(left, ...ends);
  }

  /* Puts all lines of music under each other on one page, and finds out where every bar stands. */
  function layOut(pages, clock, prefix) {
    const {names, symbols} = readSymbols(pages, prefix);
    const sheet = document.createElementNS(SVG, 'svg');
    const symbolBox = document.createElementNS(SVG, 'defs');
    symbolBox.append(...symbols);
    sheet.append(symbolBox);
    /* sizes can only be measured on the page */
    sheet.style.cssText = 'position:absolute;left:-9999px;width:100px;height:100px;visibility:hidden';
    document.body.append(sheet);
    const geo = [];
    let y = 0;
    let lineNumber = 0;
    let width = PAGE;
    try {
      pages.forEach((page, number) => page.querySelectorAll('.system').forEach(system => {
        const copies = new Map();
        const nameOf = link => names.get(number + link);
        const line = document.createElementNS(SVG, 'g');
        line.append(...[...system.children].flatMap(child => copyDrawing(child, nameOf, copies)));
        sheet.append(line);
        const box = line.getBBox();
        const height = box.height * SCALE + 2 * AIR;
        /* a pedal sign after the last note can stand outside the staff */
        width = Math.max(width, INDENT + (box.x + box.width) * SCALE + RIGHT_EDGE / 2);
        line.setAttribute('transform', `translate(${INDENT} ${round(y + AIR - box.y * SCALE)}) scale(${SCALE.toFixed(7)})`);
        system.querySelectorAll('.measure').forEach((measure, i) => {
          const [left, right] = barEdges(measure);
          const start = i ? left : headerEnd(measure, copies, left);
          geo.push([geo.length + 1, round(clock.barStarts[geo.length]), 0, round(INDENT + start * SCALE), round(INDENT + right * SCALE), round(y), round(y + height), lineNumber]);
        });
        y += height;
        lineNumber++;
      }));
    } finally {
      sheet.remove();
    }
    if (geo.length !== clock.barStarts.length) refuse('drawing');
    const lines = [...sheet.children].slice(1);
    const page = document.createElementNS(SVG, 'svg');
    page.setAttribute('viewBox', `0 0 ${round(width)} ${round(y)}`);
    page.setAttribute('fill', 'currentColor');
    page.append(...lines);
    return {
      geo,
      pagesvg: [write(page)],
      own: [lines.map((line, i) => i)],
      defs: symbols.map(write).join('')
    };
  }

  function shortHash(text) {
    let hash = 5381;
    for (let i = 0; i < text.length; i++) hash = (hash * 33 ^ text.charCodeAt(i)) >>> 0;
    return hash.toString(36);
  }

  /* ---- all together ---- */

  async function importMusicXML(file) {
    const xml = parse(await textOf(file));
    const score = readScore(xml);
    const clock = makeClock(score);
    timeNotes(score, clock);
    const sorted = score.notes.sort((a, b) => round(a.start) - round(b.start) || a.midi - b.midi);
    const meta = readMeta(xml, clock);
    const musicxml = prepareForDrawing(xml, sorted);
    const drawing = layOut(await engrave(musicxml), clock, `mx${shortHash(musicxml)}-`);
    const notes = sorted.map(note => [round(note.start), round(note.end - note.start), note.midi, note.hand, round(note.heard)]);
    /* a little time after the last note, so it does not break off */
    const len = round(sorted.reduce((last, note) => Math.max(last, note.end), clock.end) + 0.3);
    return {notes, len, ...drawing, meta, warnings: score.warnings};
  }

  Object.assign(Core, {cleanSvg});

  window.importMusicXML = async file => {
    try {
      return await importMusicXML(file);
    } catch (error) {
      if (error instanceof ImportError) throw error;
      console.error(error);
      throw new ImportError(SAY.broken);
    }
  };
})();
