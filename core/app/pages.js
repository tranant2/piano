/* Songs with a learning page: making them from files, storing, showing, and saving them as files.
   The text of a page is read and written in page-text.js. The shapes are in docs/CONTRACT.md. */
(() => {
  const MEGABYTE = 1024 * 1024;
  const FILE_END = '.pianopage.json';

  const LIMITS = {
    file: 20 * MEGABYTE,
    notes: 60000,
    bars: 5000,
    seconds: 4 * 60 * 60,
    title: 200,
    page: 200000, // letters in a learning page
  };

  const SAY = {
    large: 'This file is too large. The app takes files up to 20 MB.',
    other: 'This is not a page file from this app. Its name should end in .pianopage.json.',
    newer: 'This file was made with a newer version of the app. Update the app, then try again.',
    broken: 'This file is broken or was changed, so the app cannot open it.',
    noSong: 'This song is not in your list any more.',
    noBars: 'This song has no bars, so it cannot have a learning page.',
    noExport: 'This song cannot be saved as a page file.',
  };

  /* An error whose message can be shown to the person. */
  class PageError extends Error {}

  const refuse = reason => {
    throw new PageError(SAY[reason]);
  };

  const need = condition => {
    if (!condition) refuse('broken');
  };

  /* ---- checking song data from a file. Every value is looked at and copied; nothing else comes along ---- */

  /* Only what the object holds itself, so names like "constructor" give nothing. */
  function field(object, name) {
    need(object !== null && typeof object === 'object');
    return Object.hasOwn(object, name) ? object[name] : undefined;
  }

  function cleanNumber(value, least, most) {
    need(typeof value === 'number' && value >= least && value <= most); // also stops NaN
    return value;
  }

  function cleanInteger(value, least, most) {
    need(Number.isInteger(value));
    return cleanNumber(value, least, most);
  }

  function cleanList(value, least, most) {
    need(Array.isArray(value) && value.length >= least && value.length <= most);
    return value;
  }

  function cleanWords(value) {
    need(value === undefined || typeof value === 'string');
    return (value || '').replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, LIMITS.title);
  }

  /* size = how many numbers a note has: 5, or 7 in songs from MIDI files, with their place and length in beats */
  function cleanNotes(value, len, size, beats) {
    let before = 0;
    return cleanList(value, 1, LIMITS.notes).map(note => {
      const [start, length, midi, hand, heard, beat, beatLength] = cleanList(note, size, size);
      cleanNumber(start, before, len);
      before = start;
      cleanNumber(length, 0, len - start + .01);
      cleanInteger(midi, 0, 127);
      cleanInteger(hand, 0, 1);
      cleanNumber(heard, 0, len + 10); // a pedal can hold the last notes longer than the piece
      const copy = [start, length, midi, hand, heard];
      if (size === 5) return copy;
      cleanNumber(beat, 0, beats);
      cleanNumber(beatLength, 0, LIMITS.seconds);
      return [...copy, beat, beatLength];
    });
  }

  /* box = [x, y, width, height] of the page. A bar may stand a little over its edge. */
  function cleanBars(value, len, box) {
    const [left, top, width, height] = box;
    let before = -1;
    let line = 0;
    return cleanList(value, 1, LIMITS.bars).map((bar, i) => {
      const [number, start, page, x0, x1, y0, y1, onLine] = cleanList(bar, 8, 8);
      cleanInteger(number, i + 1, i + 1);
      cleanNumber(start, 0, len);
      need(start > before);
      before = start;
      cleanInteger(page, 0, 0);
      cleanNumber(x0, left - 5, left + width + 5);
      cleanNumber(x1, x0, left + width + 5);
      cleanNumber(y0, top - 5, top + height + 5);
      cleanNumber(y1, y0, top + height + 5);
      need(x1 > x0 && y1 > y0);
      // lines are counted from 0 without a gap, because the score is cut by them
      cleanInteger(onLine, i ? line : 0, i ? line + 1 : 0);
      line = onLine;
      return [number, start, page, x0, x1, y0, y1, onLine];
    });
  }

  /* Gives the safe drawing of a page, and its elements to look at. */
  function cleanPage(value, noteCount) {
    need(typeof value === 'string');
    const markup = Core.cleanSvg(value);
    need(markup.startsWith('<svg'));
    const svg = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
    const box = (svg.getAttribute('viewBox') || '').split(' ').map(Number);
    need(box.length === 4);
    box.forEach(number => cleanNumber(number, -1e6, 1e6));
    need(box[2] > 0 && box[3] > 0);
    svg.querySelectorAll('.n, [data-i]').forEach(note => {
      need(note.hasAttribute('data-i') && Number(note.getAttribute('data-i')) < noteCount);
    });
    return {markup, box, parts: svg.children.length};
  }

  function cleanSymbols(value) {
    if (value === undefined || value === '') return '';
    need(typeof value === 'string');
    const markup = Core.cleanSvg(value);
    need(markup && !markup.startsWith('<svg'));
    return markup;
  }

  function cleanMeta(value) {
    const unit = field(value, 'unit');
    const bpm = field(value, 'bpm');
    return {
      title: cleanWords(field(value, 'title')),
      composer: cleanWords(field(value, 'composer')),
      key: cleanWords(field(value, 'key')),
      beat: cleanWords(field(value, 'beat')),
      bpm: bpm ? cleanNumber(bpm, 5, 1000) : 0,
      unit: unit === 'eighth' ? 'eighth' : 'quarter',
    };
  }

  /* A song from MusicXML: music with a drawn page. */
  function cleanDrawnSong(data, len) {
    const notes = cleanNotes(field(data, 'notes'), len, 5);
    const [pageMarkup] = cleanList(field(data, 'pagesvg'), 1, 1);
    const page = cleanPage(pageMarkup, notes.length);
    const geo = cleanBars(field(data, 'geo'), len, page.box);
    const lastLine = geo.at(-1)[7];
    const [lines] = cleanList(field(data, 'own'), 1, 1);
    const own = cleanList(lines, page.parts, page.parts).map(line => cleanInteger(line, 0, lastLine));
    const clean = {notes, len, geo, pagesvg: [page.markup], own: [own], defs: cleanSymbols(field(data, 'defs'))};
    const meta = field(data, 'meta');
    if (meta !== undefined) clean.meta = cleanMeta(meta);
    return clean;
  }

  /* A song from a MIDI file. The app draws it by itself. */
  function cleanMidiSong(data, len) {
    const beats = cleanNumber(field(data, 'beats'), .01, LIMITS.notes);
    return {
      notes: cleanNotes(field(data, 'notes'), len, 7, beats),
      len,
      beats,
      barlen: cleanNumber(field(data, 'barlen'), .25, 64),
      flats: field(data, 'flats') === true,
    };
  }

  function cleanSongData(data) {
    const len = cleanNumber(field(data, 'len'), .01, LIMITS.seconds);
    return field(data, 'geo') === undefined ? cleanMidiSong(data, len) : cleanDrawnSong(data, len);
  }

  /* A whole song record. Gives {record, errors}, where errors are the lines of its page that were left out. */
  function cleanRecord(song) {
    const data = cleanSongData(field(song, 'data'));
    const record = {t: cleanWords(field(song, 't')) || 'Song', by: cleanWords(field(song, 'by')), data};
    const text = field(song, 'page');
    if (!data.geo || text === undefined) return {record, errors: []};
    need(typeof text === 'string' && text.length <= LIMITS.page);
    const {page, errors} = window.Pages.fromText(text, data.geo.length);
    record.page = window.Pages.toText(page);
    return {record, errors};
  }

  /* A safe copy of a song record, or an Error with a sentence for the person. */
  function clean(song) {
    return cleanRecord(song).record;
  }

  /* ---- pages in the app ---- */

  const registered = new Set();
  const barCount = record => record && record.data && Array.isArray(record.data.geo) ? record.data.geo.length : 0;

  /* The page of an own song, with the key and beat of the file where the page has none. */
  function get(id) {
    const record = Core.userSong(id);
    if (!record) return null;
    const {page} = window.Pages.fromText(record.page, barCount(record) || undefined);
    const meta = (record.data && record.data.meta) || {};
    page.key ||= meta.key || '';
    page.beat ||= meta.beat || '';
    return page;
  }

  /* [[17, 'Second tune'], ...] to [[17, 24, 'Second tune'], ...] */
  function formOf(parts, lastBar) {
    if (!parts.length) return [[1, lastBar, 'Whole piece']];
    return parts.map(([first, name], i) => {
      const next = parts[i + 1];
      return [first, next ? next[0] - 1 : lastBar, name];
    });
  }

  function show(id, page, lastBar) {
    registered.add(id);
    window.NOTES[id] = {
      key: page.key,
      beat: page.beat,
      start: 60,
      heart: '',
      form: formOf(page.parts, lastBar),
      before: page.before,
      spots: page.spots,
      sound: '',
      pedal: '',
      steps: [],
      ready: page.ready,
    };
    window.STORY[id] = {sing: page.sing, rub: {how: '', marks: [], start: 0}};
    window.TECH[id] = page.drills;
  }

  /* Songs without bars get no page: they are shown whole. */
  function register(id) {
    const lastBar = barCount(Core.userSong(id));
    // a page that came with the app is never written over
    if (!lastBar || (window.NOTES[id] && !registered.has(id))) return;
    show(id, get(id), lastBar);
  }

  function registerAll() {
    Object.keys(Core.state.user).forEach(id => {
      try {
        register(id);
      } catch (error) {
        // one damaged song must not stop the others
        console.error('This song has a damaged page:', id, error);
      }
    });
  }

  /* Rejects when the page has a mistake (then nothing changes) or when saving fails
     (then the change lasts until the page is loaded again). */
  async function save(id, page) {
    const record = Core.userSong(id);
    if (!record) refuse('noSong');
    if (!barCount(record)) refuse('noBars');
    const text = window.Pages.toText(page);
    const {errors} = window.Pages.fromText(text, barCount(record));
    if (errors.length) throw new PageError(`${errors[0].message} (${text.split('\n')[errors[0].line - 1]})`);
    const stored = Core.updateSong(id, {...record, page: text});
    register(id);
    await stored;
  }

  /* ---- files ---- */

  const withoutEnd = name => name.replace(/\.pianopage\.json$|\.[a-z\d]+$/i, '').trim();

  async function songFromMusic(file) {
    const {warnings, ...data} = await window.importMusicXML(file);
    const {title, composer, key, beat} = data.meta;
    const record = {t: title || withoutEnd(file.name) || 'Song', by: composer, data, page: window.Pages.toText({key, beat})};
    return {record, warnings};
  }

  function parsePageFile(text) {
    let content;
    try {
      content = JSON.parse(text);
    } catch (error) {
      return refuse('broken');
    }
    if (content === null || typeof content !== 'object') refuse('other');
    const version = field(content, 'pianopage');
    if (typeof version !== 'number') refuse('other');
    if (version > 1) refuse('newer');
    return field(content, 'song');
  }

  async function songFromPageFile(file) {
    const {record, errors} = cleanRecord(parsePageFile(await file.text()));
    const warnings = errors.slice(0, 5).map(({line, message}) => `Learning page, line ${line}: ${message}`);
    if (errors.length > 5) warnings.push(`The learning page has ${errors.length - 5} more lines with a mistake.`);
    return {record, warnings};
  }

  /* The same file can be imported twice. "Waltz (2)" tells the two songs apart. */
  function freeTitle(title) {
    const taken = Object.values(Core.state.user).map(record => record.t);
    let free = title;
    for (let number = 2; taken.includes(free); number++) free = `${title} (${number})`;
    return free;
  }

  /* Makes a song from .musicxml, .xml, .mxl or .pianopage.json. Resolves with {id, warnings}. */
  async function create(file) {
    if (file.size > LIMITS.file) refuse('large');
    const isPageFile = /\.json$/i.test(file.name) || await file.slice(0, 1).text() === '{';
    const {record, warnings} = await (isPageFile ? songFromPageFile(file) : songFromMusic(file));
    const id = await Core.addSong({...record, t: freeTitle(record.t)});
    register(id);
    return {id, warnings};
  }

  /* A name that every system accepts. */
  function fileName(title) {
    // cut by whole letters, so an emoji is not cut in two
    const safe = [...title].slice(0, 80).join('')
      .normalize('NFC')
      .replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[. ]+|[. ]+$/g, '');
    const isReserved = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(safe);
    return (isReserved ? 'Song ' + safe : safe || 'Song') + FILE_END;
  }

  function download(name, text) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], {type: 'application/json'}));
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    // some browsers read the file a moment later
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  /* Cleaned before saving too, so a file that is saved can always be opened again. */
  function exportSong(id) {
    const record = Core.userSong(id);
    if (!record) refuse('noSong');
    let song;
    try {
      song = clean(record);
    } catch (error) {
      refuse('noExport');
    }
    download(fileName(song.t), JSON.stringify({pianopage: 1, song}));
  }

  Object.assign(window.Pages, {create, get, save, register, registerAll, clean, export: exportSong});
})();
