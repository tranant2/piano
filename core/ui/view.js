/* WHAT IS SHOWN: the modes, single features, and where the play bar stands.
   The list below is the only place that names the features. Modes, settings and the page all read it.
   Home, Settings and the play bar draw the buttons; the page asks View.on(name). */
(() => {
  /* simple: also shown in the simple mode. editing: always shown while a page is being edited. */
  const FEATURES = [
    {name: 'parts', title: 'Parts of the piece', simple: true, editing: true,
      text: 'A map at the top shows one part at a time. Off: the whole score on one page.'},
    {name: 'spots', title: 'Hard spots', simple: true, editing: true,
      text: 'Rings around the difficult bars, with what goes wrong and what to do.'},
    {name: 'before', title: 'Before you play', simple: true, editing: true,
      text: 'What to look for in the score first.'},
    {name: 'ready', title: 'Learning order and checklist', simple: true, editing: true,
      text: 'The order to learn it in, and how you know that you are ready.'},
    {name: 'sing', title: 'Make it sing', editing: true,
      text: 'Tips on tone, mood, sound and pedal, and the rubato button.'},
    {name: 'tech', title: 'Technique', editing: true,
      text: 'Drills made from the bars of the piece.'},
    {name: 'chords', title: 'Chords', text: 'Chord names over the music, and tips on harmony.'},
    {name: 'words', title: 'Words and signs', text: 'Tap a foreign word in the score to see what it means.'},
    {name: 'history', title: 'History and style', text: 'Where the piece comes from and what the composer wanted.'},
    {name: 'same', title: 'Repeated music', text: 'Says where the same bars come again.'},
  ];

  const MODES = [
    {name: 'sheet', title: 'Sheet', text: 'Only the score and the play bar.', shows: () => false},
    {name: 'simple', title: 'Simple', text: 'The parts, the hard spots and the checklist.', shows: feature => !!feature.simple},
    {name: 'advanced', title: 'Advanced', text: 'Everything the app knows about the piece.', shows: () => true},
  ];

  const PLACES = [
    {name: 'bottom', title: 'Bottom'},
    {name: 'side', title: 'Side'},
    {name: 'hide', title: 'Hide'},
  ];

  const byName = (list, name) => list.find(item => item.name == name);
  const namesIn = mode => FEATURES.filter(mode.shows).map(feature => feature.name);
  const sameNames = (a, b) => a.length == b.length && a.every(name => b.includes(name));

  let isEditing = false;

  /* People who used the app before there were modes keep everything they know. */
  function firstMode() {
    const marks = Object.keys(Core.state.saved.song);
    return Core.last || marks.length ? 'advanced' : 'simple';
  }

  /* The saved choice: {mode}, or {mode: 'custom', on: [names]}. The first choice is saved at once,
     because opening a song would make a new visitor look like someone who was here before. */
  function saved() {
    const view = Core.pref('view');
    const isKnown = view && (byName(MODES, view.mode) || view.mode == 'custom' && Array.isArray(view.on));
    if (!isKnown) Core.pref('view', {mode: firstMode()});
    return Core.pref('view');
  }

  function shownNames() {
    const view = saved();
    return view.mode == 'custom' ? view.on : namesIn(byName(MODES, view.mode));
  }

  function on(name) {
    if (isEditing && byName(FEATURES, name)?.editing) return true;
    return shownNames().includes(name);
  }

  function save(view) {
    Core.pref('view', view);
    Core.emit('view');
  }

  function setMode(name) {
    if (!byName(MODES, name) || name == saved().mode) return;
    save({mode: name});
  }

  /* One switch. When the result is exactly one of the modes, it gets that name again. */
  function set(name, value) {
    if (!byName(FEATURES, name)) return;
    const names = shownNames().filter(other => other != name);
    if (value) names.push(name);
    const mode = MODES.find(each => sameNames(namesIn(each), names));
    save(mode ? {mode: mode.name} : {mode: 'custom', on: names});
  }

  function editing(value) {
    if (isEditing == !!value) return;
    isEditing = !!value;
    Core.emit('view');
  }

  function bar() {
    const place = Core.pref('bar');
    return byName(PLACES, place) ? place : 'bottom';
  }

  /* Emits its own event, because the page does not need to be drawn again. */
  function setBar(place) {
    if (!byName(PLACES, place) || place == bar()) return;
    Core.pref('bar', place);
    Core.emit('bar');
  }

  window.View = {
    features: FEATURES,
    modes: MODES,
    places: PLACES,
    on,
    set,
    mode: () => saved().mode,
    setMode,
    editing,
    bar,
    setBar,
  };
})();
