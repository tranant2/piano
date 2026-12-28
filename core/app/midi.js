/* MIDI files: reading the notes, and drawing them on two simple staffs. */
(() => {
  const TEMPO = 0x51;
  const TIME_SIGNATURE = 0x58;
  const KEY_SIGNATURE = 0x59;
  const DRUM_CHANNEL = 9;
  const PEDAL = 64;

  /* The raw events of a file. Times are in ticks. */
  function readEvents(buffer) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    let at = 0;

    const chunkName = () => String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);

    // a number written in groups of 7 bits
    const readNumber = () => {
      let number = 0;
      let byte;
      do {
        byte = bytes[at++];
        number = number * 128 + (byte & 127);
      } while (byte & 128);
      return number;
    };

    if (chunkName() !== 'MThd') throw Error('not midi');
    const trackCount = view.getUint16(10);
    const ticksPerBeat = view.getUint16(12);
    if (ticksPerBeat & 0x8000) throw Error('timing');
    at = 8 + view.getUint32(4);

    const notes = []; // {start, end, pitch, voice}
    const pedal = []; // {time, down}
    const tempos = [[0, 500000]]; // [time, microseconds per beat]
    let timeSignature = null; // the first one counts
    let sharps = null; // below 0 = flats

    let track = 0;
    while (track < trackCount && at < bytes.length - 8) {
      const name = chunkName();
      const end = at + 8 + view.getUint32(at + 4);
      at += 8;
      if (name !== 'MTrk') {
        at = end;
        continue;
      }
      let time = 0;
      let runningStatus = 0;
      const sounding = {}; // start times of the keys that are down

      while (at < end) {
        time += readNumber();
        let status = bytes[at];
        if (status & 128) {
          at++;
          if (status < 0xf0) runningStatus = status;
        } else {
          status = runningStatus;
        }

        if (status === 0xff) {
          const type = bytes[at++];
          const length = readNumber();
          if (type === TEMPO) tempos.push([time, bytes[at] * 65536 + bytes[at + 1] * 256 + bytes[at + 2]]);
          if (type === TIME_SIGNATURE) timeSignature ??= [bytes[at], 2 ** bytes[at + 1]];
          if (type === KEY_SIGNATURE) sharps ??= view.getInt8(at);
          at += length;
          continue;
        }
        if (status === 0xf0 || status === 0xf7) {
          const length = readNumber();
          at += length;
          continue;
        }

        const command = status >> 4;
        const channel = status & 15;
        const first = bytes[at++];
        const hasSecond = command !== 12 && command !== 13;
        const second = hasSecond ? bytes[at++] : 0;
        if (channel === DRUM_CHANNEL) continue;

        const key = first + channel * 200;
        if (command === 9 && second) {
          (sounding[key] ??= []).push(time);
        } else if (command === 8 || command === 9) {
          const starts = sounding[key];
          if (starts && starts.length) {
            notes.push({start: starts.shift(), end: time, pitch: first, voice: track * 16 + channel});
          }
        } else if (command === 11 && first === PEDAL) {
          pedal.push({time, down: second >= 64});
        }
      }
      at = end;
      track++;
    }

    tempos.sort((a, b) => a[0] - b[0]);
    pedal.sort((a, b) => a.time - b.time);
    return {ticksPerBeat, notes, pedal, tempos, timeSignature: timeSignature || [4, 4], sharps: sharps || 0};
  }

  /* Two voices are two hands, the higher one right. Otherwise middle C divides the hands. */
  function handFinder(notes) {
    const voices = [...new Set(notes.map(note => note.voice))];
    if (voices.length !== 2) return note => note.pitch >= 60 ? 0 : 1;

    const averagePitch = voice => {
      const own = notes.filter(note => note.voice === voice);
      return own.reduce((sum, note) => sum + note.pitch, 0) / own.length;
    };
    const [a, b] = voices;
    const right = averagePitch(a) >= averagePitch(b) ? a : b;
    return note => note.voice === right ? 0 : 1;
  }

  /* A MIDI file as a song: {notes, len, beats, barlen, flats}.
     Each note is [start, length, midi, hand, heard, beat, beats]. */
  function readMidi(buffer) {
    const {ticksPerBeat, notes: raw, pedal, tempos, timeSignature, sharps} = readEvents(buffer);
    if (!raw.length) throw Error('no notes');

    const toSeconds = ticks => {
      let seconds = 0;
      let since = 0;
      let tempo = 500000;
      for (const [time, next] of tempos) {
        if (time >= ticks) break;
        seconds += (time - since) / ticksPerBeat * tempo / 1e6;
        since = time;
        tempo = next;
      }
      return seconds + (ticks - since) / ticksPerBeat * tempo / 1e6;
    };

    // when the sound of a key let go at this time stops: at once, or when the pedal comes up
    const pedalUp = ticks => {
      let down = false;
      for (const change of pedal) {
        if (change.time <= ticks) down = change.down;
        else if (down && !change.down) return change.time;
        else if (change.down) down = true;
      }
      return ticks;
    };

    // leave out empty bars at the start
    const barLength = timeSignature[0] * 4 / timeSignature[1];
    const firstTick = Math.min(...raw.map(note => note.start));
    const firstBeat = Math.floor(firstTick / ticksPerBeat / barLength) * barLength;
    const startTime = toSeconds(firstBeat * ticksPerBeat);

    const handOf = handFinder(raw);
    const notes = raw.map(note => {
      const start = toSeconds(note.start);
      const length = Math.max(.06, toSeconds(note.end) - start);
      // without pedal marks, let notes ring a little so the music is not dry
      const ringing = pedal.length
        ? Math.min(toSeconds(pedalUp(note.end)) - start, 4)
        : Math.max(length, Math.min(1, length + .35));
      return [
        start - startTime,
        length,
        note.pitch,
        handOf(note),
        Math.max(length, ringing),
        note.start / ticksPerBeat - firstBeat,
        (note.end - note.start) / ticksPerBeat,
      ];
    });
    notes.sort((a, b) => a[0] - b[0] || a[2] - b[2]);

    return {
      notes,
      len: Math.max(...notes.map(note => note[0] + note[1])) + .5,
      beats: Math.max(...notes.map(note => note[5])) + .01,
      barlen: barLength,
      flats: sharps < 0,
    };
  }

  /* ---- the simple staff drawing ---- */

  const WIDTH = 1000;
  const LEFT = 34;
  const ROW_HEIGHT = 250;
  const BARS_PER_ROW = 4;
  const LINE_GAP = 9;

  // for the 12 keys of an octave: the place of the note name (C = 0), and its sharp (1) or flat (-1)
  const SHARP_STEPS = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const SHARP_SIGNS = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
  const FLAT_STEPS = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
  const FLAT_SIGNS = [0, -1, 0, -1, 0, 0, -1, 0, -1, 0, -1, 0];

  /* The height of the middle line of a staff. */
  const middleLine = (row, hand) => row * ROW_HEIGHT + (hand ? 170 : 80);

  function drawEmptyRow(row, hasBarLines) {
    let svg = '';
    for (const hand of [0, 1]) {
      for (let line = -2; line <= 2; line++) {
        const y = middleLine(row, hand) + line * LINE_GAP;
        svg += `<path d="M${LEFT} ${y}H${WIDTH - 6}" stroke="#777" stroke-width="1"/>`;
      }
    }
    svg += `<text x="4" y="${row * ROW_HEIGHT + 85}" font-size="13" fill="#555">RH</text>`;
    svg += `<text x="4" y="${row * ROW_HEIGHT + 175}" font-size="13" fill="#555">LH</text>`;
    for (let bar = 0; bar <= BARS_PER_ROW; bar++) {
      const isEdge = bar === 0 || bar === BARS_PER_ROW;
      if (!hasBarLines && !isEdge) continue;
      const x = LEFT + bar * (WIDTH - 40) / BARS_PER_ROW;
      const top = middleLine(row, 0) - 2 * LINE_GAP;
      const bottom = middleLine(row, 1) + 2 * LINE_GAP;
      svg += `<path d="M${x} ${top}V${bottom}" stroke="#777"/>`;
    }
    return svg;
  }

  function drawNote(note, index, row, barLength, flats) {
    const [, , pitch, hand, , beat, beats] = note;
    const middle = middleLine(row, hand);
    const x = LEFT + (beat / barLength - row * BARS_PER_ROW) * (WIDTH - 40) / BARS_PER_ROW + 16;

    // steps count note names up from the lowest C. The middle line is B4 (34) or D3 (22)
    const step = (Math.floor(pitch / 12) - 1) * 7 + (flats ? FLAT_STEPS : SHARP_STEPS)[pitch % 12];
    const y = middle + ((hand ? 22 : 34) - step) * LINE_GAP / 2;

    let ledgerLines = '';
    const addLedgerLine = lineY => {
      ledgerLines += `<path d="M${x - 8} ${lineY}H${x + 8}" stroke="#777"/>`;
    };
    for (let lineY = middle - 3 * LINE_GAP; lineY >= y - 1; lineY -= LINE_GAP) addLedgerLine(lineY);
    for (let lineY = middle + 3 * LINE_GAP; lineY <= y + 1; lineY += LINE_GAP) addLedgerLine(lineY);

    // half notes and longer are open
    const isOpen = beats >= 1.9;
    const fill = isOpen ? 'fill="#fff" stroke="currentColor" stroke-width="1.7"' : 'fill="currentColor"';
    const head = `<ellipse cx="${x}" cy="${y}" rx="5.6" ry="4.2" transform="rotate(-18 ${x} ${y})" ${fill}/>`;

    const sign = (flats ? FLAT_SIGNS : SHARP_SIGNS)[pitch % 12];
    const accidental = sign
      ? `<text x="${x - 15}" y="${y + 5}" font-size="14" fill="currentColor">${sign > 0 ? '♯' : '♭'}</text>`
      : '';
    return `<g class="n" data-i="${index}">${ledgerLines}${head}${accidental}</g>`;
  }

  /* A song without a printed score, as an svg. "free" songs have no bar lines. */
  function drawStaff(data) {
    const barLength = data.free ? 3 : data.barlen;
    const barCount = Math.ceil(data.beats / barLength);
    const rowCount = Math.ceil(barCount / BARS_PER_ROW);
    const height = rowCount * ROW_HEIGHT;

    let svg = `<svg viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" role="img" aria-label="Notes">`;
    for (let row = 0; row < rowCount; row++) svg += drawEmptyRow(row, !data.free);
    data.notes.forEach((note, index) => {
      const row = Math.min(rowCount - 1, Math.floor(note[5] / barLength / BARS_PER_ROW + 1e-6));
      svg += drawNote(note, index, row, barLength, data.flats);
    });
    return svg + '</svg>';
  }

  Object.assign(Core, {readMidi, drawStaff});
})();
