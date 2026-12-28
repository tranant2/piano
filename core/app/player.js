/* Playing: choosing the bars, and the loop that plays sounds, lights notes and moves the place in the score. */
(() => {
  const {emit, state} = Core;

  /* ---- choosing what to play ---- */

  /* Sets the seconds to play. Without times it is the whole piece. */
  function region(from, to, loop) {
    const piece = state.piece;
    if (from == null) {
      [piece.a, piece.b] = piece.all;
      state.spotIx = -1;
    } else {
      piece.a = Math.max(piece.all[0], from);
      piece.b = Math.min(piece.all[1], to);
    }
    if (loop != null) state.opt.loop = loop;
    state.pos = piece.a;
    emit('region');
  }

  /* The first bar starts a little early and the last one ends a little early,
     so a note exactly on the bar line belongs to the bar it starts. */
  function barRegion(from, to, loop) {
    region(Core.barTime(from) - .02, Core.barTime(to + 1) - .02, loop);
  }

  function showStart() {
    const piece = state.piece;
    Core.showNote(piece.notes.find(note => note[0] >= piece.a), true);
  }

  const handOption = hand => ({R: '0', L: '1'})[hand] || 'b';

  function bars(from, to, loop = true) {
    Core.endDrill();
    const wasPlaying = state.playing;
    stop();
    barRegion(from, to, loop);
    showStart();
    if (wasPlaying) start(state.piece.a);
  }

  /* Chooses a hard spot: its bars and hand, at a slow speed, again and again. */
  function spot(index, play) {
    const notes = Core.notes();
    const chosen = notes && notes.spots[index];
    if (!chosen) return;
    Core.endDrill();
    stop();
    state.spotIx = index;
    state.opt.speed = notes.start;
    state.opt.hand = handOption(chosen.h);
    barRegion(chosen.b[0], chosen.b[1], true);
    showStart();
    emit('options');
    emit('region');
    if (play) start(state.piece.a);
  }

  /* The bars now chosen to play, as [first, last]. */
  function range() {
    const piece = state.piece;
    if (!piece || !piece.geo) return null;
    return [Core.barAt(piece.a + .06)[0], Core.barAt(piece.b - .06)[0]];
  }

  /* Back to the whole piece, both hands, full speed. */
  function whole() {
    Core.endDrill();
    const wasPlaying = state.playing;
    stop();
    Object.assign(state.opt, {loop: false, hand: 'b', speed: 100});
    region();
    emit('options');
    if (wasPlaying) start(state.piece.a);
  }

  /* One of the named parts of a score without bars. -1 is all of it. */
  function part(index) {
    Core.endDrill();
    const wasPlaying = state.playing;
    const {parts, all} = state.piece;
    stop();
    if (index < 0) {
      region();
    } else {
      const next = parts[index + 1];
      region(parts[index][1] - .15, next ? next[1] - .02 : all[1]);
    }
    showStart();
    if (wasPlaying) start(state.piece.a);
  }

  /* Changes speed, hand, loop or rub. Music that plays goes on from the same place. */
  function set(key, value) {
    if (key !== 'rub' && state.opt.drill) Core.endDrill();
    state.opt[key] = value;
    emit('options');
    if (state.playing && key !== 'loop') start(state.pos);
  }

  /* ---- playing ---- */

  const LOOK_AHEAD = .22; // seconds of music that are handed to the sound system in advance

  let turn = 0; // goes up with every start and stop, so an older loop knows that it is over
  let timer = 0;
  let lit = []; // the notes that light up now: {end, elements, note}

  /* The top note of the right hand sings; the others stay in the background. */
  function volumeOf(note, index) {
    const [start, , pitch, hand] = note;
    if (hand) return .3;
    const near = state.piece.notes.slice(Math.max(0, index - 12), index + 12);
    const isTop = !near.some(other =>
      other !== note && other[3] === hand && Math.abs(other[0] - start) < .03 && other[2] > pitch);
    return isTop ? .62 : .36;
  }

  /* The notes to play as {time, note, index}, in order, with rubato and the changes of a drill. */
  function notesToPlay(from, lateness) {
    const {piece, opt} = state;
    let events = [];
    piece.notes.forEach((note, index) => {
      if (note[0] >= from - 1e-6 && note[0] < piece.b - .02) {
        events.push({time: note[0] + lateness(note[0], note[3]), note, index});
      }
    });
    if (opt.drill) events = Core.drillTimes(events);
    return events.sort((a, b) => a.time - b.time);
  }

  function unlight({elements, note}) {
    Core.unlightNote(elements);
    emit('note', note, false);
  }

  async function start(from) {
    stop();
    const mine = ++turn;
    emit('play', 'loading');
    await Core.soundReady();
    if (mine !== turn) return;
    state.playing = true;
    emit('play', 'on');

    const {piece, opt} = state;
    const speed = opt.speed / 100;
    const hand = opt.hand;
    const inHand = note => hand === 'b' || +hand === note[3];
    const lateness = opt.rub ? Core.late : () => 0;
    const events = notesToPlay(from, lateness);
    const end = piece.b + lateness(piece.b, 1);
    let nextSound = 0;
    let nextLight = 0;
    // two clocks: the time in the music, and the sound time when we last looked. It starts after a short breath
    let musicTime = from + lateness(from, 1);
    let lastLook = Core.soundTime() + .12;

    const step = () => {
      if (!state.playing || mine !== turn) return;
      const now = Core.soundTime();
      const passed = Math.max(0, now - lastLook);
      if (now > lastLook) lastLook = now;
      const wait = Math.max(0, lastLook - now);
      musicTime += passed * speed;

      // the place in the score is the music time without rubato; a few rounds find it closely enough
      let place = musicTime;
      for (let round = 0; round < 4; round++) place = musicTime - lateness(place, 1);
      state.pos = Math.max(from, place);

      while (nextSound < events.length && events[nextSound].time < musicTime + LOOK_AHEAD * speed + .02) {
        const {time, note, index} = events[nextSound];
        const heard = note[4]; // 0 for the second note of a tie
        if (heard && inHand(note)) {
          const when = Math.max(now, now + wait + (time - musicTime) / speed);
          Core.playSound(note[2], when, heard / speed, volumeOf(note, index));
        }
        nextSound++;
      }

      let newest = null;
      while (nextLight < events.length && events[nextLight].time <= musicTime && !wait) {
        const {time, note, index} = events[nextLight];
        if (inHand(note)) {
          lit.push({end: time + Math.max(note[1], .12), elements: Core.lightNote(index), note});
          emit('note', note, true);
          newest = note;
        }
        nextLight++;
      }
      if (newest) Core.showNote(newest);

      lit = lit.filter(light => {
        if (musicTime < light.end) return true;
        unlight(light);
        return false;
      });
      emit('tick', state.pos);

      if (musicTime < end) {
        timer = setTimeout(step, 20);
      } else if (opt.drill) {
        Core.nextRound();
      } else if (opt.loop) {
        start(piece.a);
      } else {
        stop();
        state.pos = piece.a;
        emit('tick', state.pos);
      }
    };
    step();
  }

  function stop() {
    turn++;
    state.playing = false;
    clearTimeout(timer);
    Core.stopSounds();
    lit.forEach(unlight);
    lit = [];
    emit('play', 'off');
  }

  function toggle() {
    if (state.playing) {
      stop();
      return;
    }
    const {piece, pos} = state;
    const isInside = pos >= piece.a && pos < piece.b - .1;
    start(isInside ? pos : piece.a);
  }

  /* Goes to a time inside the chosen bars. */
  function seek(time) {
    const {piece, playing} = state;
    stop();
    state.pos = Math.min(piece.b - .1, Math.max(piece.a, time));
    Core.showNote(piece.notes.find(note => note[0] >= state.pos), true);
    emit('tick', state.pos);
    if (playing) start(state.pos);
  }

  /* Plays from any note. A note outside the chosen bars brings back the whole piece. */
  function playFrom(time) {
    const {a, b} = state.piece;
    if (time < a || time >= b) region();
    start(time);
  }

  document.addEventListener('keydown', event => {
    if (event.code !== 'Space' || !state.piece) return;
    if (event.target.closest('button,select,input,textarea,a,label,summary')) return;
    if (document.querySelector('dialog[open]')) return; // the music is behind the dialog
    event.preventDefault();
    toggle();
  });

  Object.assign(Core, {
    barRegion, showStart, handOption, bars, spot, range, whole, part, set, start, stop, toggle, seek, playFrom,
  });
})();
