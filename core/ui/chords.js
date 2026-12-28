/* CHORDS: names over the music, and a small keyboard for the chord you tap. */
(() => {
  const { $, esc } = Core;

  const LETTERS = 'CDEFGAB';
  const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11]; // semitones above C
  const BLACK_KEYS = [1, 3, 6, 8, 10];

  // What follows the root in a chord name: its keys in semitones above the root, and how to say it.
  const QUALITIES = {
    '': { steps: [0, 4, 7], name: 'major' },
    m: { steps: [0, 3, 7], name: 'minor' },
    7: { steps: [0, 4, 7, 10], name: 'seventh' },
    m7: { steps: [0, 3, 7, 10], name: 'minor seventh' },
    maj7: { steps: [0, 4, 7, 11], name: 'major seventh' },
    dim: { steps: [0, 3, 6], name: 'diminished' },
  };

  /* ---- names over the lines ---- */

  // home = the chord of the key, pull = wants to move on, away = everything else
  function chordKind(chord, key) {
    if (chord.replace('maj7', '') == key) return 'home';
    const pulls = /7$|dim$/.test(chord) && !/maj7/.test(chord);
    return pulls ? 'pull' : 'away';
  }

  // Where a chord stands on the page. The bar number has a fraction: 3.5 is halfway through bar 3.
  function chordPlace(position) {
    const { geo, all } = Core.piece;
    const bar = Math.floor(position + .001);
    const index = geo.findIndex(g => g[0] == bar);
    if (index < 0) return null;
    const barStart = geo[index][1];
    const barEnd = geo[index + 1] ? geo[index + 1][1] : all[1];
    return Core.where(barStart + (barEnd - barStart) * (position - bar) + .03);
  }

  /* chord names over the lines: home, pull or away */
  function chords(score) {
    const harmony = window.THEORY[Core.song.id];
    if (!harmony) return;
    const keysFromLast = [...harmony.key].reverse();
    let lastChord = '';
    let lastLine = '';
    harmony.ch.forEach(([position, chord]) => {
      const place = chordPlace(position);
      if (!place) return;
      const line = $(`.line[data-l="${place.line}"]`, score);
      if (!line) return;
      // The same chord again is only written at the start of a new line.
      if (chord == lastChord && place.line == lastLine) return;
      lastChord = chord;
      lastLine = place.line;
      const key = keysFromLast.find(([from]) => from <= position)[1];
      const name = esc(chord);
      line.insertAdjacentHTML('beforeend',
        `<button class="chord ${chordKind(chord, key)}" data-c="${name}" style="left:${place.x}%">${name}</button>`);
    });
  }

  /* ---- the keyboard ---- */

  // "B♭" to 10: semitones above C
  function pitchOf(note) {
    const accidental = { '♯': 1, '♭': 11 }[note[1]] || 0;
    return (LETTER_PITCH[LETTERS.indexOf(note[0])] + accidental) % 12;
  }

  // Chords are spelled on every second letter: C, E, G. The sign makes up the difference to the real key.
  function spellChord(root, steps) {
    return steps.map((step, i) => {
      const letterIndex = (LETTERS.indexOf(root[0]) + i * 2) % 7;
      const difference = ((pitchOf(root) + step - LETTER_PITCH[letterIndex]) % 12 + 18) % 12 - 6;
      const sign = difference > 0 ? '♯'.repeat(difference) : '♭'.repeat(-difference);
      return LETTERS[letterIndex] + sign;
    });
  }

  // Two octaves from the C below middle C. Black keys come last, so they lie on top.
  function keyboard(pitches, names) {
    let white = '';
    let black = '';
    let x = 0;
    for (let pitch = 48; pitch < 72; pitch++) {
      const inChord = pitches.indexOf(pitch);
      const on = inChord >= 0 ? 'on' : '';
      if (BLACK_KEYS.includes(pitch % 12)) {
        black += `<rect x="${x - 6.5}" y="0" width="13" height="52" class="b ${on}"/>`;
        if (on) black += `<text x="${x}" y="46" class="s">${names[inChord]}</text>`;
      } else {
        white += `<rect x="${x}" y="0" width="20" height="84" class="${on}"/>`;
        if (on) white += `<text x="${x + 10}" y="76">${names[inChord]}</text>`;
        x += 20;
      }
    }
    return `<svg viewBox="0 0 280 84" role="img" aria-label="Piano keys ${names.join(', ')}">${white}${black}</svg>`;
  }

  // What the chord does in the music
  function chordJob(button, line) {
    if (button.classList.contains('home')) return 'This is home.';
    if (!button.classList.contains('pull')) return 'It moves away from home.';
    const left = chord => parseFloat(chord.style.left);
    const next = [...line.querySelectorAll('.chord')]
      .filter(chord => left(chord) > left(button))
      .sort((a, b) => left(a) - left(b))[0];
    return `It pulls to ${next ? esc(next.dataset.c) : 'the next chord'}.`;
  }

  // Under the chord name, but inside both the line of music and the window
  function placeKeys(panel, button, line) {
    const lineBox = line.getBoundingClientRect();
    const lowest = Math.max(lineBox.left, 8);
    const highest = Math.min(lineBox.right, innerWidth - 8) - panel.offsetWidth;
    const left = Math.max(lowest, Math.min(button.getBoundingClientRect().left, highest));
    panel.style.left = `${left - lineBox.left}px`;
  }

  /* tap a chord: hear it and see its keys. A second tap closes it */
  function keys(button) {
    const chord = button.dataset.c;
    const id = button.style.left + chord;
    const old = $('.keys');
    if (old) {
      old.remove();
      if (old.dataset.for == id) return;
    }
    const [, root, qualityName] = chord.match(/^([A-G][♯♭]?)(.*)$/);
    const quality = QUALITIES[qualityName];
    if (!quality) return;

    const names = spellChord(root, quality.steps);
    const pitches = quality.steps.map(step => 48 + pitchOf(root) + step);
    const rootName = root.replace('♯', ' sharp').replace('♭', ' flat');
    const line = button.closest('.line');
    const panel = document.createElement('div');
    panel.className = 'keys';
    panel.dataset.for = id;
    panel.setAttribute('role', 'status');
    panel.innerHTML = `<p><b>${rootName} ${quality.name}</b>: ${names.join(', ')}. ${chordJob(button, line)}</p>`
      + keyboard(pitches, names)
      + '<small>Middle C is the first white key of the right half. '
      + 'The printed chord may use the same notes in another order.</small>';
    line.append(panel);
    placeKeys(panel, button, line);
    pitches.forEach(pitch => Core.tone(pitch));
  }

  Object.assign(UI, { chords, keys });
})();
