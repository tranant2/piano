# How the parts of the app fit together

Read this before you change code. It names what each file may rely on.

## Ground rules

- Plain `<script>` files that also work when `index.html` is opened from disk (`file://`). No modules, no `fetch` of local files, no build step, no internet.
- One statement per line, 2 spaces, single quotes, descriptive names, short comments that say why. No clever one-liners.
- Words on the page are plain, short English in sentence case. Every control works by keyboard and is at least 44 px high.
- Text from users or files goes through `Core.esc` or `textContent`.

## Files

| Files | Job |
|---|---|
| `core/notes.js story.js theory.js technique.js words.js where.js` | Content. Not code. Do not reformat |
| `core/start.js` | Loads last: shows the design and error messages, then opens Home or the last song |
| `core/app/*` | Songs, storage, score, sound. No looks |
| `core/ui/*` | Pieces of the page |
| `designs/*` | Layout and looks |
| `vendor/*` | Other people's code, unchanged |
| `tests/*` | `run.py` runs the tests, `baseline.py` compares behaviour with an earlier record |

`core/app/core.js` loads first and creates `window.Core`. The other app files add to it with `Object.assign(Core, {...})`. `core/ui/ui.js` does the same with `window.UI`.
Files may call each other's `Core.*` functions when they run, never while they load, except for `Core.$`, `Core.esc`, `Core.on`, `Core.emit` and `Core.state`.

## Core

`Core.state` holds everything that changes: `piece`, `song`, `opt`, `pos`, `playing`, `spotIx`, `saved` (what is in `localStorage` under `howl`), `user` (own songs by id) and what the score needs. Only `core/app/*` writes to it.

These public names stay as they are:
`$ esc on emit off all status HAS mark checked check pref open mount tone repeats drill endDrill snips range bends stretch where excerpt boxes barAt bars spot whole part set toggle start stop seek effort barTime addFile removeFile loadUser notes`, and the read-only `song piece opt playing pos spotIx last`.

Events: `opening song score options region play tick note drill list check error`.

Own songs:
- `Core.store.all()`, `Core.store.put(id, record)`, `Core.store.remove(id)` return promises and reject when saving fails. Database `piano`, store `pdf`, keys `song:` + id. These names must not change, or people lose their songs. Writes run in the order they were asked for. Each stored record has a `rev` that only `storage.js` uses: when another tab changed or removed the record, `put` rejects with the error name `ChangedElsewhere` and writes nothing.
- `Core.newId()` gives a new id: `own_` + letters and digits. Old ids are `own_` + a file name with any characters, and still work.
- `Core.addSong(record)` stores, adds to the list, emits `list`, and resolves with the id. When saving fails it does not reject: it emits `error` with a sentence for the person, and the song works until a reload.
- `Core.updateSong(id, record)` stores a changed record, emits `list`, and **rejects** when saving fails. The caller must tell the person.
- `Core.userSong(id)` gives the record.
- A song gets bars and notes only when `NOTES[id]` exists before `Core.open(id)`. So every own song with `geo` is registered first, with an empty page if need be.

## Song record

```js
{t: 'Title', by: 'Composer', data: {...}, page: 'text, see below'}
```

`data` from MIDI: `{notes, len, beats, barlen, flats}`. It has no `geo`.
`data` from MusicXML:

```js
{
  notes: [[start, length, midi, hand, heard], ...], // seconds; hand 0 = right, 1 = left; heard = seconds of sound, 0 for the second note of a tie; sorted by start, then pitch
  len: 12.5,                                        // seconds
  geo: [[bar, start, page, x0, x1, top, bottom, line], ...], // one per bar; page is 0; x and y in the units of the view box; line counts from 0
  pagesvg: ['<svg viewBox="0 0 W H" fill="currentColor">...</svg>'], // one tall page. Its top-level children are one <g> per line of music
  own: [[0, 1, 2]],                                 // for each page: which line every top-level child belongs to
  defs: '<path id="..." .../>',                     // the symbols, shared by the page
  meta: {title, composer, key, beat, bpm, unit}     // '' or 0 when unknown; key like 'A minor', beat like '3 beats', unit 'quarter' or 'eighth'
}
```

Each sounding note is drawn as `<g class="n" data-i="7">`, where 7 is its place in `notes`. Bars are numbered 1, 2, 3 in the order they stand on the page; a pickup bar is bar 1.
Make the view box about 100 units wide, like the built-in scores, because ring and word sizes are in those units.

`Core` puts `defs` of any song into the document, the way it does for classical pieces.
`importMusicXML(file)` resolves with `data`, or rejects with an `Error` whose message can be shown to the person. `data.warnings` is a list of sentences to show, or empty.

## Learning page

As an object:

```js
{
  key: 'A minor', beat: '3 beats', ai: false,
  parts: [[1, 'Main tune'], [17, 'Second tune']],       // first bar and name. The first part always starts at bar 1; ends are worked out. No parts: one part, 'Whole piece'
  before: [['Reach', 'Text']],
  spots: [{b: [3, 4], h: 'R', t: 'Title', w: 'What goes wrong', d: 'What to do'}],
  sing: [[1, 4, 'Text']],
  drills: [{b: [1, 2], h: 'L', skill: 'bass', mode: 'ladder', t: 'Title', do: 'Movement', feel: 'Right when'}],
  ready: ['Text']
}
```

As text, one thing per line. This is what is saved, what people can edit, and what an AI writes:

```
key A minor
beat 3 beats
part 1 Main tune
part 17 Second tune
before Reach | The left-hand chords stay within a seventh.
spot 3-4 R | Small notes before E | They push the E off the beat. | Play bar 4 without them first.
sing 1-4 | Grow toward the high A in bar 3.
drill 1-2 L bass ladder | Drop and float | Let the arm carry the hand. | The chord is an echo.
ready Bar 21 arrives in time, three times in a row.
```

A single bar is `spot 7 R`. Hands are `R`, `L` or `B`. Skills are the keys of `SKILLS`; modes are `ladder rhythm block back slow`. `ai yes` marks a page written with AI help. Empty lines and lines that start with `#` are skipped. `|` and line breaks inside a text become `/` and a space.

`window.Pages`:

| Call | Does |
|---|---|
| `create(file)` | `.musicxml .xml .mxl` or `.pianopage.json` to a stored song. Resolves with `{id, warnings}`. A title that is taken gets " (2)" |
| `get(id)` / `save(id, page)` | The page object of an own song / store and register it |
| `register(id)` / `registerAll()` | Put a stored page into `NOTES`, `STORY` and `TECH` in the shapes the app reads |
| `empty()` | A new page object without content |
| `toText(page)` | Page object to text |
| `fromText(text, lastBar)` | `{page, errors: [{line, message}]}`. Line counts from 1 |
| `forAI(id)` | The text to paste into an AI: instructions, format, skills, and the notes in compact form. Works for every piece with bars |
| `clean(data)` | A copy of song data from a file, checked field by field, with only safe SVG in `pagesvg` and `defs`. Rejects what is not song data |
| `export(id)` | Downloads `Title.pianopage.json`: `{pianopage: 1, song: record}` |

`register` fills what the app expects: `NOTES[id] = {key, beat, start: 60, heart: '', form, before, spots, sound: '', pedal: '', steps: [], ready}`, `STORY[id] = {sing, rub: {how: '', marks: [], start: 0}}` and `TECH[id] = drills`. `form` always has at least one part, or the music cannot be reached. Blocks without content are not drawn, and `UI.about` returns nothing when there is no `hist`.

Files from other people may hold scripts. The importer and `Pages.clean` share one safe list: `Core.cleanSvg(markup)` in `core/app/musicxml.js` takes SVG markup and returns it with only known-safe elements and attributes.

`Editor.start()` opens the screen to make a page. `Editor.edit(id)` turns on editing for an own song. `Editor.mayClose()` asks before typed words in an open dialog are lost, and is true when they may go. `Home.open()`, `Settings.open()`.

`UI.refresh()` draws the open song again after its page changed, and keeps the chosen part, the scroll position and the chosen bars.
The top bar has: Home, the song menu, the learn buttons, "Make your own page" (`Editor.start()`), "Edit page" for own songs with bars (`Editor.edit(id)`), and Settings.

## What is shown

`View.on(name)` says whether a feature is shown. Names: `parts spots before ready sing tech chords words history same`.
`View.set(name, value)`, `View.mode()` (`sheet simple advanced custom`), `View.setMode(mode)`. A change emits `view`. Saved with `Core.pref('view')`.
`sheet` shows none. `simple` shows `parts spots before ready`. `advanced` shows all.
`View.editing(true | false)` shows `parts spots before ready sing tech` while the editor is open, whatever the mode, and is not saved.
Play bar place: `View.bar()` and `View.setBar('bottom' | 'side' | 'hide')`, saved as `Core.pref('bar')`.

`Theme.get()` and `Theme.set('light' | 'dark')`, saved as `Core.pref('theme')`; the page shows it as `<html data-theme="dark">`. A change emits `theme`.

## Colours

Style files use these names, never fixed colours. Values live in `core/theme.css`.
`--paper` page, `--text`, `--muted` small print, `--line` thin borders, `--panel` quiet blocks, `--strong` / `--on-strong` dark buttons and their text, `--accent` / `--on-accent` yellow, `--red` hard spots and errors, `--sing`, `--rub`, `--tec`, `--word`, and the pale backgrounds `--tint-spot --tint-sing --tint-tech --tint-chord`. Also `--hot` playing notes, `--zone`, `--focus`.
