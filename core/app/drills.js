/* Technique drills: the song's own bars, played in a practice mode.
   ladder = loops, 5% faster each round
   rhythm = fast notes long-short, then short-long
   block  = the notes of each beat together
   back   = last bar, last two bars, ...
   slow   = half speed */
(() => {
  const {emit, state} = Core;

  const START_SPEED = {ladder: 50, rhythm: 60, block: 60, back: 65, slow: 50};

  /* index = its place in the list of drills, so a page can show which one runs. */
  function drill(chosen, index) {
    endDrill();
    Core.stop();
    const {opt} = state;
    state.spotIx = -1;
    const was = {speed: opt.speed, hand: opt.hand, loop: opt.loop, rub: opt.rub};
    Object.assign(opt, {
      drill: {...chosen, ix: index, round: 1, was},
      rub: false,
      loop: true,
      hand: Core.handOption(chosen.h),
      speed: START_SPEED[chosen.mode] || 50,
    });
    chooseBars();
    emit('options');
    Core.showStart();
    emit('drill', opt.drill);
    Core.start(state.piece.a);
  }

  /* Ends the drill and brings back the speed, hand, loop and rubato from before. */
  function endDrill() {
    const {opt} = state;
    if (!opt.drill) return;
    Object.assign(opt, opt.drill.was, {drill: null});
    emit('options');
    emit('drill', null);
  }

  /* "back" plays each step twice before one more bar is added at the front. */
  const barsInRound = round => Math.ceil(round / 2);

  function chooseBars() {
    const {b: [first, last], mode, round} = state.opt.drill;
    const barCount = last - first + 1;
    const count = mode === 'back' ? Math.min(barCount, barsInRound(round)) : barCount;
    Core.barRegion(last - count + 1, last, true);
  }

  function nextRound() {
    const {opt} = state;
    const current = opt.drill;
    current.round++;
    if (current.mode === 'ladder') opt.speed = Math.min(100, 45 + current.round * 5);
    if (current.mode === 'back') {
      const [first, last] = current.b;
      // all bars are in: keep repeating the last step
      if (barsInRound(current.round) > last - first + 1) current.round -= 2;
      chooseBars();
    }
    emit('options');
    emit('drill', current);
    Core.start(state.piece.a);
  }

  /* ---- the changed times of the notes in a drill. events = [{time, note, index}, ...] ---- */

  function drillTimes(events) {
    const {mode, round} = state.opt.drill;
    if (mode === 'block') return blockTimes(events);
    if (mode === 'rhythm') return rhythmTimes(events, round % 2 === 1);
    return events;
  }

  /* From the words of the teacher's notes: "3 beats", or "6/8" with 2 beats of three. */
  function beatsPerBar() {
    const text = String((Core.notes() || {}).beat || '');
    const eighths = text.match(/(\d+)\/8/);
    if (eighths) return eighths[1] % 3 ? +eighths[1] : eighths[1] / 3;
    const number = text.match(/\d+/);
    return number ? +number[0] : 4;
  }

  function blockTimes(events) {
    const beats = beatsPerBar();
    return events.map(event => {
      const start = event.note[0];
      const bar = Core.barAt(start);
      const beatLength = (Core.barEnd(state.piece.geo.indexOf(bar)) - bar[1]) / beats;
      // .04 of a beat of room, for a note that is written a hair early
      const beat = Math.floor((start - bar[1]) / beatLength + .04);
      return {...event, time: bar[1] + beat * beatLength};
    });
  }

  /* Moves the second of every two fast, even notes: later for long-short, earlier for short-long. */
  function rhythmTimes(events, longFirst) {
    const rounded = time => +time.toFixed(3);
    const changed = events.map(event => ({...event}));
    for (const hand of [0, 1]) {
      const played = events.filter(({note}) => note[3] === hand && note[1] > .01);
      const times = [...new Set(played.map(event => rounded(event.time)))].sort((a, b) => a - b);
      const moved = new Map();
      let i = 0;
      while (i < times.length - 1) {
        const gap = times[i + 1] - times[i];
        const isFast = gap > .03 && gap < .42;
        const isEven = i + 2 >= times.length || Math.abs((times[i + 2] - times[i + 1]) / gap - 1) < .35;
        if (isFast && isEven) {
          moved.set(times[i + 1], times[i] + gap * (longFirst ? 1.55 : .45));
          i += 2;
        } else {
          i++;
        }
      }
      changed.forEach(event => {
        const time = rounded(event.time);
        if (event.note[3] === hand && moved.has(time)) event.time = moved.get(time);
      });
    }
    return changed;
  }

  Object.assign(Core, {drill, endDrill, nextRound, drillTimes});
})();
