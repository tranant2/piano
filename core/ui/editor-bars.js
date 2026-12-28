/* EDITOR, the score: taps choose bars, or move notes to the other hand. */
(() => {
  const { $ } = Core;

  /* ---- choosing bars ---- */

  /* The bar at this place on a line of music. Beside the bars it is the nearest one. */
  function barUnder(line, clientX) {
    const svg = $('svg', line);
    const rect = svg.getBoundingClientRect();
    const box = svg.viewBox.baseVal;
    const x = box.x + (clientX - rect.left) / rect.width * box.width;
    const distance = ([, , , left, right]) => Math.max(left - x, x - right, 0);
    const bars = Core.piece.geo.filter(bar => Core.lineKey(bar) === line.dataset.l);
    return bars.reduce((nearest, bar) => distance(bar) < distance(nearest) ? bar : nearest)[0];
  }

  /* Chooses bars, so that Play plays them. Core.bars would also scroll, and the score would jump under the finger. */
  function chooseBars(first, last) {
    const { session } = Editor;
    session.chosen = [first, last];
    session.quiet = true;
    Core.stop();
    Core.endDrill();
    Core.barRegion(first, last, true);
    session.quiet = false;
    showBars();
    Editor.drawToolbar();
  }

  function tapBar(bar) {
    const { session } = Editor;
    if (session.waiting) {
      const [first] = session.chosen;
      session.waiting = false;
      chooseBars(Math.min(first, bar), Math.max(first, bar));
    } else {
      session.waiting = true;
      chooseBars(bar, bar);
    }
  }

  /* Bars can also be chosen elsewhere: typed into the play bar, or with a tap on a note.
     A tap on the map chooses a whole part, only to look at it, so nothing is chosen for a note. */
  function followRegion() {
    const { session } = Editor;
    if (!session || session.quiet || session.hands || Core.opt.drill) return;
    const range = Core.range();
    if (!range) return;
    const isTyped = !!document.activeElement.closest('.player .from');
    const isSame = ([first, last]) => first === range[0] && last === range[1];
    const isPart = isSame([1, session.lastBar]) || Core.notes().form.some(isSame);
    if (isPart && !isTyped) {
      // the last bar may stand in another part, so the first one is kept while the person looks for it
      if (session.waiting) return;
      session.chosen = null;
    } else {
      session.chosen = range;
      session.waiting = false;
    }
    showBars();
    Editor.drawToolbar();
  }

  function showBars() {
    document.querySelectorAll('.ed-chosen').forEach(mark => mark.remove());
    const { chosen, hands } = Editor.session;
    if (!chosen || hands) return;
    Core.boxes(...chosen).forEach(box => {
      const line = $(`.score .line[data-l="${box.page}-${box.sys}"]`);
      if (!line) return;
      line.insertAdjacentHTML('beforeend', `<div class="ed-chosen" style="left:${box.x}%;width:${box.w}%"></div>`);
    });
  }

  /* ---- fix hands ---- */

  const PITCHES = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'];
  const HANDS = ['right hand', 'left hand'];
  const REACH = 22; // pixels. A finger is wider than a note

  const pitchName = midi => PITCHES[midi % 12] + (Math.floor(midi / 12) - 1);

  const describe = note => `${pitchName(note[2])} in bar ${Core.barAt(note[0])[0]}, ${HANDS[note[3]]}`;

  function toggleHands() {
    const { session } = Editor;
    Core.stop();
    session.hands = !session.hands;
    session.waiting = false;
    showBars();
    showHands();
    Editor.drawToolbar();
  }

  /* While hands are fixed every drawn note has a colour, a name, and works like a button. */
  function showHands() {
    if (!Editor.session.hands) {
      clearHands();
      return;
    }
    document.querySelectorAll('.score .n').forEach(element => {
      const note = Core.piece.notes[element.dataset.i];
      element.classList.toggle('ed-right', note[3] === 0);
      element.classList.toggle('ed-left', note[3] === 1);
      element.setAttribute('role', 'button');
      element.setAttribute('tabindex', '0');
      element.setAttribute('aria-label', describe(note));
    });
  }

  function clearHands() {
    document.querySelectorAll('.score .n.ed-right, .score .n.ed-left').forEach(element => {
      element.classList.remove('ed-right', 'ed-left');
      ['role', 'tabindex', 'aria-label'].forEach(name => element.removeAttribute(name));
    });
  }

  /* The note under the finger, or the nearest one that it can reach. */
  function noteUnder(event, line) {
    const direct = event.target.closest('.n');
    if (direct) return direct;
    let nearest = null;
    let smallest = REACH;
    line.querySelectorAll('.n').forEach(element => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const x = Math.max(left - event.clientX, event.clientX - right, 0);
      const y = Math.max(top - event.clientY, event.clientY - bottom, 0);
      const distance = Math.hypot(x, y);
      if (distance < smallest) {
        smallest = distance;
        nearest = element;
      }
    });
    return nearest;
  }

  function moveNote(index) {
    const { session } = Editor;
    const record = Core.userSong(session.id);
    const { notes } = record.data;
    const hand = notes[index][3] ? 0 : 1;
    // the open piece plays from these same notes, so the change is heard at once
    Editor.rules.tiedNotes(notes, index).forEach(place => {
      notes[place][3] = hand;
    });
    session.message = `${describe(notes[index])} now.`;
    session.undo = null; // a second tap moves the note back
    showHands();
    return Editor.save(session, () => Core.updateSong(session.id, record));
  }

  /* ---- taps and keys ---- */

  // Runs before the score hears the tap (true at the end), so nothing starts to play.
  document.addEventListener('click', event => {
    if (!Editor.session) return;
    const line = event.target.closest('.score .line');
    if (!line || event.target.closest('button, a, [data-word]')) return;
    event.stopPropagation();
    if (!Editor.session.hands) {
      tapBar(barUnder(line, event.clientX));
      return;
    }
    const element = noteUnder(event, line);
    if (element) moveNote(+element.dataset.i);
  }, true);

  document.addEventListener('keydown', event => {
    const isPress = event.key === 'Enter' || event.key === ' ';
    if (!isPress || !Editor.session || !Editor.session.hands) return;
    const element = event.target.closest('.score .n');
    if (!element) return;
    event.preventDefault();
    event.stopPropagation(); // the space bar would start the music
    moveNote(+element.dataset.i);
  }, true);

  function clearScore() {
    document.querySelectorAll('.ed-chosen').forEach(mark => mark.remove());
    clearHands();
  }

  Object.assign(Editor, { chooseBars, tapBar, followRegion, showBars, toggleHands, showHands, moveNote, clearScore });
})();
