# How to make a learning page

A learning page is what a good teacher would write around the score: the parts of the piece, the hard spots, tips for the music, small drills, and a checklist. You can add one to every song that has bars.

This guide is for people and for coding assistants.

## In the app

1. Get the piece as MusicXML (`.musicxml`, `.xml` or `.mxl`). Most music programs can export it. A PDF or a picture does not work.
2. Choose "Make your own page" and open the file. The app shows the score, with one part called "Whole piece".
3. Write the page yourself, or let an AI write a first version:
   - Copy the text that the app makes for an AI. It holds the instructions and all notes.
   - Paste it into any AI chat.
   - Copy the answer back into the app.
4. If a line has a mistake, the app names the line and says how to repair it. The good lines are kept.
5. Read the page next to the score. An AI can name a wrong bar or note. Correct what is not true.
6. Save the page as a file to keep it or to give it to someone. The file ends in `.pianopage.json` and holds the music too. Only share music that you may share.

Your songs are kept in this browser only. A saved file is your backup.

## The format

One thing on each line. The first word says what it is. `|` stands between texts.

| Line | What it says |
|---|---|
| `key A minor` | The key. Once |
| `beat 3 beats` | The beats in a bar. Once. Start with the number, or write `6/8`: some drills use it |
| `ai yes` | An AI helped to write this page. Once |
| `part 17 Second tune` | A part of the piece: its first bar and its name |
| `before Title \| Text` | What to know before playing |
| `spot 3-4 R \| Title \| What goes wrong \| What to do` | A hard spot |
| `sing 1-4 \| Text` | How to make these bars musical |
| `drill 1-2 L bass ladder \| Title \| Movement \| Right when` | A drill: bars, hand, skill, mode, and three texts |
| `ready Text` | One line of the checklist |

- **Bars** are `7` or `3-4`. Bars are counted from 1 in the order they stand on the page. A pickup bar is bar 1, so the numbers can differ from a printed book. Use the numbers in the app.
- **Hands** are `R` (right), `L` (left) or `B` (both).
- **Parts**: the first part starts at bar 1. You do not write where a part ends. Without any part, the whole piece is one part.
- Empty lines and lines that start with `#` are skipped.
- Do not use `|` inside a text.

### Skills

| Key | For |
|---|---|
| `bass` | A low note, then a chord |
| `voicing` | The top note of a chord sings |
| `twovoices` | Two lines in one hand |
| `octaves` | Loose octaves |
| `rotation` | Turning the forearm |
| `scales` | Even runs |
| `arpeggio` | Wide broken chords |
| `rolled` | Rolled chords |
| `repeated` | Repeated notes |
| `ornaments` | Small quick notes |
| `chords` | Full chords |
| `independence` | Two different hands |
| `polyrhythm` | Different counts together, such as 2 against 3 |
| `jumps` | Jumps |
| `steady` | Beat and off-beat |
| `handover` | One line, shared by two hands |
| `quiet` | Soft control |
| `pedal` | Pedal |

### Modes

| Mode | How the app plays the drill |
|---|---|
| `ladder` | Half speed, then 5% faster each round |
| `rhythm` | Long-short, then short-long. For fast, even notes |
| `block` | The notes of each beat together. For broken chords |
| `back` | The last bar first, then one more bar in front |
| `slow` | Half speed, again and again |

## What makes a good note

A hard spot says two things:

1. **What goes wrong.** What you would hear or feel: "The left hand waits for the small notes."
2. **What to do.** One thing to try now: "Play the plain tune first. Then add the small notes."

A drill adds a third: **how it feels when it is right.** "The arm is quiet and the small notes fall into the main note."

- Name the notes. "Jump from low A to the chord" helps more than "Watch the left hand".
- One or two short sentences. The note stands beside the music, and nobody reads long texts at the piano.
- Say only what is in the score. Do not make up fingerings, history or sources.
- Choose the really hard bars. For 40 bars, about 3 parts, 8 spots, 4 or 5 tips for the music, 5 drills and 4 checks are enough.
- When music comes back, write about it once and say where it comes back.
- A check must be something the student can test: "Bars 1 to 4 are steady, three times in a row."

## A complete example

For the first movement of Clementi's Sonatina op. 36 no. 1, which has 38 bars.

```
key C major
beat 4 beats
part 1 Main tune
part 16 Middle part in minor
part 24 The tune comes back
before Same music | Bar 5 is the same as bar 1. Bars 24 to 27 are the opening tune in the right hand, one octave lower.
before E flat | Bars 17, 18, 21 and 22 have E flat. Mark each one before you play the middle part.
spot 3-4 R | The run after the tune | The turn between B and C gets uneven, and the fall to G rushes. | Play beats 3 and 4 of bar 3 alone: B, C, B, C. Then add D, C, B, A and stop on G.
spot 8 R | Up to the high G | F becomes natural by habit. | Say "F sharp" on beat 4. Play G to D, stop, then E to G, and join the two halves.
spot 20-21 B | Jumping between two G's | The low G is too loud, and the left-hand tune is lost. | Play only the high G's with the left hand. Then add the low G's very softly.
sing 1-4 | Let the tune lead to the high G at the end of bar 2. Then relax through the falling notes.
sing 31-36 | Bars 31 and 33 climb, and bars 32 and 34 answer. Save your strongest sound for the high A in bar 36.
drill 8 R scales rhythm | One line up to G | Let the arm move to the right with the notes. | All eight notes are equally loud.
drill 9 L rotation slow | Rock on the D | Turn the forearm lightly from the lower notes to D and back. | The arm rocks and the fingers have little to do.
ready Bars 1 to 4 are steady with both hands, three times in a row.
ready Every E flat in the middle part is right the first time.
```

## Common mistakes

| Mistake | Better |
|---|---|
| `part 1-16 Main tune` | `part 1 Main tune`. The end is worked out |
| The first part starts at bar 2, after the pickup | The pickup is bar 1, so the first part starts there |
| `spot 8-4 R` | `spot 4-8 R` |
| `spot 5 right` | `spot 5 R` |
| `sing 1-4 Grow` | `sing 1-4 \| Grow`. There is a `\|` before every text |
| Only two texts for a spot | A title, what goes wrong, and what to do |
| `drill 3 R trills slow` | `drill 3 R ornaments slow`. Only the skills above work |
| Bar numbers from a printed book | The numbers in the app |
| "Practice slowly and carefully" | Which notes, which hand, and what to do with them |

## For coding assistants

- `Pages.forAI(id)` gives the instructions and the notes of a piece. A built-in piece must have been opened first.
- `Pages.fromText(text, lastBar)` gives `{page, errors}`. Go on until `errors` is empty.
- `Pages.save(id, page)` stores the page of an own song.
- Check every bar and note you name against the notes. The text of a page is `song.page` in a `.pianopage.json` file; when you change it by hand, keep the rest of the file as it is.
- The code is in `core/app/page-text.js` and `core/app/pages.js`. The shapes are in `docs/CONTRACT.md`.
