/* The heart of the app: events, saved choices and shared state. No looks in here.
   This file loads first. The other files in core/app add their functions to window.Core.
   A design calls Core.open(id), Core.toggle() or Core.spot(i), and listens with Core.on(event, fn). */
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = text => String(text ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  /* ---- events ---- */

  const listeners = {};

  /* Returns a function that stops listening. */
  function on(event, listener) {
    (listeners[event] ??= []).push(listener);
    return () => {
      listeners[event] = (listeners[event] || []).filter(other => other !== listener);
    };
  }

  function emit(event, ...values) {
    // a copy, because a listener may stop listening while we go through the list
    (listeners[event] || []).slice().forEach(listener => listener(...values));
  }

  /* Clears every listener. This runs each time a design is mounted, so the files in core/app
     must call each other directly and never rely on Core.on. */
  function off() {
    for (const event in listeners) delete listeners[event];
  }

  /* ---- saved choices: same storage as before, so nothing is lost ---- */

  // songs that had another id in the first version of the app
  const OLD_SONG_IDS = [
    ['m1', 'med_arrietty'],
    ['m3', 'med_arrietty'],
    ['m2', 'med_summer'],
    ['m2b', 'med_laputa'],
    ['m4b', 'med_laputa'],
    ['m4', 'med_wind'],
    ['s6', 'howl'],
  ];

  function readSaved() {
    const saved = {song: {}, test: {}};
    try {
      Object.assign(saved, JSON.parse(localStorage.getItem('howl') || '{}'));
    } catch (e) {
      // no storage, or it cannot be read: start empty
    }
    saved.check ??= {};
    for (const [oldId, id] of OLD_SONG_IDS) {
      if (saved.song[oldId] && !saved.song[id]) saved.song[id] = saved.song[oldId];
    }
    return saved;
  }

  function save() {
    try {
      localStorage.setItem('howl', JSON.stringify(state.saved));
    } catch (e) {
      // storage is full or switched off: the choices last until the page closes
    }
  }

  /* ---- everything that changes. Only the files in core/app write to it ---- */

  const state = {
    piece: null, // the open score: notes, bars, pages. piece.a to piece.b is what will be played
    song: null, // its entry in the list of songs
    opt: {speed: 100, hand: 'b', loop: false, rub: false}, // hand: 'b' both, '0' right, '1' left
    pos: 0, // seconds from the start of the score
    playing: false,
    spotIx: -1, // the chosen hard spot
    saved: readSaved(),
    user: {}, // own songs by id
    score: null, // the element that shows the score
    scroller: null, // what moves when the music goes on
    covered: [0, 0], // how much of the scroller is hidden under bars, at the top and the bottom
  };

  /* Another tab saved a choice. Take it over, or the next save here would wipe it out. */
  addEventListener('storage', event => {
    if (event.key !== 'howl') return;
    state.saved = readSaved();
    emit('list');
  });

  /* ---- marks, ticks and preferences ---- */

  function status(id) {
    const mark = state.saved.song[id];
    if (mark === 'done') return 'done';
    return mark === 'want' || mark === 'now' ? 'learn' : '';
  }

  /* Marks a song as 'want' or 'done'. The same mark again takes it away. */
  function mark(id, kind) {
    const marks = state.saved.song;
    if (marks[id] === kind || (kind === 'want' && status(id) === 'learn')) delete marks[id];
    else marks[id] = kind;
    save();
    emit('list');
  }

  function checked(id, key) {
    return !!(state.saved.check[id] || {})[key];
  }

  function check(id, key, value) {
    (state.saved.check[id] ??= {})[key] = value ? 1 : 0;
    save();
    emit('check', id, key, value);
  }

  /* Reads a preference, or saves it when a value is given. */
  function pref(key, value) {
    if (value === undefined) return (state.saved.pref || {})[key];
    (state.saved.pref ??= {})[key] = value;
    save();
  }

  window.Core = {
    $,
    esc,
    on,
    emit,
    off,
    state,
    save,
    status,
    mark,
    checked,
    check,
    pref,

    // read-only views of the state
    get song() { return state.song; },
    get piece() { return state.piece; },
    get opt() { return state.opt; },
    get playing() { return state.playing; },
    get pos() { return state.pos; },
    get spotIx() { return state.spotIx; },
    get last() { return state.saved.last; },
  };
})();
