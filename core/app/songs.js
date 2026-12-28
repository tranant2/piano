/* The list of songs: classical, fun, and the ones people add themselves. */
(() => {
  const {emit, state} = Core;

  /* st = stage, t = title, by = composer, sk = what it teaches, unit = the note that bpm counts */
  const classical = (id, st, t, by, sk, bpm, unit) => ({id, tab: 'c', st, t, by, sk, bpm, unit});
  const CLASSICAL = [
    classical('waltzam', 1, 'Waltz in A minor, op. posth.', 'Chopin', 'The one you are learning now', 126, 'quarter'),
    classical('gymno1', 1, 'Gymnopédie No. 1', 'Satie', 'Waltz left hand, pedal', 74, 'quarter'),
    classical('arabesque', 1, 'Arabesque, op. 100 no. 2', 'Burgmüller', 'Light finger runs', 112, 'quarter'),
    classical('bwv934', 1, 'Little Prelude in C minor, BWV 934', 'Bach', 'Independent hands', 126, 'quarter'),
    classical('elise', 2, 'Für Elise', 'Beethoven', 'Broken chords', 136, 'eighth'),
    classical('prel4', 2, 'Prelude in E minor, op. 28 no. 4', 'Chopin', 'Hearing chords, soft left hand', 58, 'quarter'),
    classical('inv1', 2, 'Invention No. 1', 'Bach', 'Independent hands', 76, 'quarter'),
    classical('waltzb', 3, 'Waltz in B minor, op. 69 no. 2', 'Chopin', 'Waltz jumps, flexible timing', 138, 'quarter'),
    classical('gnoss1', 3, 'Gnossienne No. 1', 'Satie', 'Free timing', 76, 'quarter'),
    classical('noct', 4, 'Nocturne in E flat, op. 9 no. 2', 'Chopin', 'Left-hand reach, decorated melody', 124, 'eighth'),
    classical('minute', 4, 'Minute Waltz, op. 64 no. 1', 'Chopin', 'Fast runs in three', 230, 'quarter'),
    classical('clair', 5, 'Clair de lune', 'Debussy', 'Soft colour, pedal', 132, 'eighth'),
    classical('grande', 5, 'Grande valse brillante, op. 18', 'Chopin', 'Speed in three', 200, 'quarter'),
  ];

  /* The fun songs need the files in music/, which are only on the owner's computer. */
  const music = window.MUSIC || {};
  const HAS = !!music.howl;

  /* m = the score it is in, part = which part of that score, g = heading in the song list */
  const medley = (id, st, part, t, by) => ({id, tab: 'f', st, t, by, m: 'medley', part, g: 'Your Ghibli Medley'});
  const BOUGHT = [
    {
      id: 'howl',
      tab: 'f',
      goal: 1,
      st: 6,
      t: 'Merry-Go-Round of Life',
      by: "Howl's Moving Castle, arr. Animenz",
      m: 'howl',
      g: 'Your goal',
    },
    medley('med_arrietty', 3, 4, "Arrietty's Song", 'The Secret World of Arrietty, arr. Animenz'),
    medley('med_summer', 4, 3, "One Summer's Day", 'Spirited Away, arr. Animenz'),
    medley('med_laputa', 4, 0, 'The Girl Who Fell From the Sky', 'Castle in the Sky, arr. Animenz'),
    medley('med_wind', 4, 2, 'The Path of the Wind', 'My Neighbor Totoro, arr. Animenz'),
    medley('med_mononoke', 5, 1, 'Mononoke Hime', 'Princess Mononoke, arr. Animenz'),
    medley('med_journey', 5, 5, 'A Journey', 'The Wind Rises, arr. Animenz'),
  ];
  const ANIME = Object.entries(music.songs || {})
    .map(([id, data]) => ({id, tab: 'f', st: data.st, t: data.t, by: data.by, e: data, g: 'Anime songs'}));
  const FUN = [...(HAS ? BOUGHT : []), ...ANIME];

  /* An own song that is now part of music/ is shown once. */
  function isInMusic(id) {
    const songs = music.songs;
    return !!songs && !!(songs[id] || (id === 'again' && songs.kirameki));
  }

  function ownEntry(id, record) {
    const entry = {id, tab: 'f', t: record.t, by: record.by, user: 1, g: 'Added by you'};
    const meta = record.data && record.data.meta;
    if (meta && meta.bpm && meta.unit) {
      entry.bpm = meta.bpm;
      entry.unit = meta.unit;
    }
    return entry;
  }

  /* The stage and the finer level inside it come from core/technique.js. */
  function withStage(song) {
    const stage = (window.STAGE || {})[song.id];
    return stage ? {...song, st: stage[0], lv: stage[1]} : song;
  }

  function all() {
    const own = Object.entries(state.user)
      .filter(([id]) => !isInMusic(id))
      .map(([id, record]) => ownEntry(id, record));
    return [...CLASSICAL, ...FUN, ...own].map(withStage);
  }

  /* The teacher's notes for the open song, or null. */
  function notes() {
    return (state.song && window.NOTES[state.song.id]) || null;
  }

  /* ---- own songs ---- */

  function newId() {
    return 'own_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function userSong(id) {
    return state.user[id];
  }

  /* Adds a song and resolves with its id. When it cannot be saved the person is told,
     and the song still works until the page is loaded again. */
  async function addSong(record) {
    const id = newId();
    state.user[id] = record;
    let saved = true;
    try {
      await Core.store.put(id, record);
    } catch (e) {
      saved = false;
    }
    emit('list');
    if (!saved) {
      emit('error', 'This song is open, but it could not be saved in this browser. It will be gone after a reload.');
    }
    return id;
  }

  /* Rejects when saving fails. The change then lasts until the page is loaded again. */
  async function updateSong(id, record) {
    state.user[id] = record;
    emit('list');
    await Core.store.put(id, record);
  }

  /* Rejects when the file is not a MIDI file. */
  async function addFile(file) {
    const data = Core.readMidi(await file.arrayBuffer());
    const title = file.name.replace(/\.midi?$/i, '');
    const id = await addSong({t: title, by: 'Added by you', data});
    await Core.open(id);
  }

  async function removeFile(id) {
    try {
      await Core.store.remove(id);
    } catch (e) {
      emit('error', 'This song could not be removed. Reload the page and try again.');
      return;
    }
    delete state.user[id];
    delete state.saved.song[id];
    delete state.saved.check[id];
    if (state.saved.last === id) delete state.saved.last;
    Core.save();
    await Core.open('waltzam');
  }

  async function loadUser() {
    try {
      state.user = await Core.store.all();
    } catch (e) {
      emit('error', 'This browser does not show your own songs now. They may come back after you reload the page.');
      return;
    }
    if (Object.keys(state.user).length) emit('list');
  }

  Object.assign(Core, {HAS, all, notes, newId, userSong, addSong, updateSong, addFile, removeFile, loadUser});
})();
