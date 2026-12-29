# The road to Howl's

A piano practice app that shows a score marked by a teacher and plays any bars you choose, slowly if you like.

<img src="docs/screenshot.png" alt="The app in a browser: a piano score with a teacher's notes beside it, and a play bar with speed, hands and bar numbers.">

**[Open the app](https://tranant2.github.io/piano/)** in your browser. It needs no account and no download.
To use it without the internet, [download it](#start-it).
The name comes from its goal: to play Merry-Go-Round of Life from Howl's Moving Castle one day.

## What it does

- **Plays the score with you.** Choose the bars, the speed and the hand. The notes light up as they sound.
- **Shows what to watch for.** Hard spots, singing tips, technique drills, chords and the meaning of foreign words stand next to the music.
- **Includes 13 classical pieces with teacher's notes**, by Bach, Beethoven, Burgmüller, Chopin, Debussy and Satie.
- **Shows the way.** The home page has the road to Merry-Go-Round of Life, ten practice habits and common techniques.
- **Takes your own music.** Import a MusicXML file and make your own learning page for it.
- **Shows as much as you want.** Choose Sheet, Simple or Advanced, or switch off single features in the settings. The play bar can be at the bottom, at the side or hidden. There is a light and a dark look.

## Start it

The easiest way, also on a tablet or phone, is the website: **https://tranant2.github.io/piano/**. It needs the internet to load.

Download the app instead if you want to use it without the internet, or with private scores in the folders `music/` and `scores/`.

### On your own computer

First download the app: on its GitHub page choose **Code**, then **Download ZIP**, and unpack the file. On Windows, right-click it and choose **Extract All**.

The start files need Python 3.7 or newer, which is free: [download Python](https://www.python.org/downloads/). Many Linux systems already have it.

| Where | How |
|---|---|
| macOS | Double-click `Open Piano Road Map.command`. If macOS blocks it, open the Terminal app, type `sh` and a space, drag `start.sh` into the window and press Return |
| Windows | Double-click `start.bat`. Windows may warn you about a downloaded file. You can read the file in Notepad before you allow it |
| Linux | Open a terminal in the folder and run `./start.sh` |
| iPad or iPhone | Open the website. Or start the app on a computer with Wi-Fi sharing, see below. Then type the address it prints into Safari |
| Android | The same, in Chrome or another browser |
| Any computer, without Python | Open `index.html` in a browser |

Keep the window that opens with the app open while you play. Without the start files, the app is at http://localhost:8765.

### On a tablet or phone, without the website

The tablet or phone then uses the app from your computer, so the computer must stay on.

1. Connect both to the same Wi-Fi.
2. Start the app with Wi-Fi sharing:
   - macOS: double-click `Share with iPad.command`. It works for other tablets and phones too.
   - Windows: open the folder, click the address bar, type `cmd` and press Enter. Then type `start.bat --wifi`. If the Windows firewall asks, allow private networks.
   - Linux: run `./start.sh --wifi`.
3. Type the address from the window into the browser of the tablet or phone.

Use this at home, not on public Wi-Fi. Anyone on the same network could open the app, and also the music in the folders `music/` and `scores/` if you have them.

## Make your own learning page

You need the piece as a MusicXML file (`.musicxml`, `.xml` or `.mxl`). MuseScore, Sibelius, Finale, Dorico and other notation programs can export one.
Import it, and the app draws the score and places every note, hand and bar itself. This needs no AI.

You can also add a MIDI file to listen and practise. MIDI files have no bar positions, so they do not get a learning page.

### By hand

Open your song in the page editor.

1. Mark the parts of the piece.
2. Tap the first and the last bar of a passage, then add a hard spot, a singing tip or a drill.
3. If a note is in the wrong hand, change its hand.
4. Fill in the checklist: what should work before the piece is finished?

The editor saves by itself.

### With an AI

1. Choose **Copy for AI**. This copies instructions and the notes of your piece as short text.
2. Paste the text into any AI chat.
3. Copy the answer, go back to the app and choose **Paste a page**. The app checks the answer line by line and shows a preview.
4. Compare the page with the score before you trust it. An AI can name wrong bars or give poor advice.

The app itself never contacts an AI and needs no key. The guide is in [docs/MAKE-A-PAGE.md](docs/MAKE-A-PAGE.md).

## I only have a PDF or a photo

The app cannot read a picture of a score. The free program [Audiveris](https://github.com/Audiveris/audiveris) can turn one into MusicXML.

1. [Install Audiveris](https://audiveris.github.io/audiveris/_pages/tutorials/install/binaries/). There are versions for Windows, macOS and Linux.
2. Open your PDF or picture in it, let it read the score, and [export it as MusicXML](https://audiveris.github.io/audiveris/_pages/tutorials/quick/export/).
3. Open the result in a notation program such as [MuseScore Studio](https://musescore.org/), which is free too. Compare it with the original, bar by bar, and correct the notes.
4. [Export it as MusicXML](https://handbook.musescore.org/file-management/working-with-musicxml-files) and import that file into the app.

Recognition makes mistakes, and the makers of Audiveris say so themselves: a perfect result is often out of reach. It reads printed music only, not handwriting. A sharp, straight scan works better than a photo. For a short piece, typing the notes into a notation program may be quicker.

## Where your work is saved

Your songs, pages and ticks are saved **in this browser on this device only**. Nothing is sent anywhere, and there is no backup.

- **Use "Save a copy".** It downloads one `.pianopage.json` file for a song and its page. Import that file to get the page back, to move it to another device or to share it. Share only music that you may share.
- Clearing the browser's data deletes your work. A private window forgets it when you close it.
- Safari can delete the data of a website after [seven days of use without a visit to it](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/).
- If the same song is open in two tabs, only the tab that saves first can change it. The other says so and asks you to reload.
- Each address is a separate place. Work you did in `index.html` opened directly does not appear at http://localhost:8765, and the other way round. The website is another place, and so is the Wi-Fi address, which can change. To move a song and its page, use "Save a copy" at the old address and import the file at the new one. If your work seems to be gone, try the address you used before.

## What is where

| Folder or file | What it holds |
|---|---|
| `index.html` | The page that loads everything |
| `core/notes.js`, `story.js`, `theory.js`, `technique.js`, `words.js` | The teacher's words. Safe to edit |
| `core/scores/` | The 13 classical scores |
| `core/start.js` | Starts the app: shows the design, then Home or the last song |
| `core/app/` | Songs, saving, import, score and sound |
| `core/ui/` | The pieces of the page |
| `designs/` | Layout and looks |
| `vendor/` | Other people's code, unchanged |
| `docs/` | The guide to making a page, and how the code fits together |
| `tests/` | The tests |
| `tools/` | Old scripts that made the included scores. The app does not need them |
| `serve.py`, `start.sh`, `start.bat`, `*.command` | The small web server and the files that start it |

## Change it or contribute

To change the words, see [HOW TO CHANGE IT.txt](HOW%20TO%20CHANGE%20IT.txt). You need only a text editor.

To change the code, read [docs/CONTRACT.md](docs/CONTRACT.md) first. It is plain JavaScript with no build step: edit a file and reload the page. The app must also keep working when `index.html` is opened from disk, without the internet.

Run the tests before you send a change. They need [uv](https://docs.astral.sh/uv/):

```
uv run --with playwright python tests/run.py
```

If the browser for the tests is missing, install it once with `uv run --with playwright playwright install chromium`.

Corrections to the teacher's notes are welcome too. Please name the bar and say what the score shows. Do not add music that is under copyright.

## What is not in this repository

Songs that are under copyright are not included, because they may not be published here. That includes Merry-Go-Round of Life, which appears only as the goal.
If you own such a score, import it yourself. It then stays in your browser.

The folders `music/` and `scores/` are for private files. Git ignores them, and the app works without them.

## Licences

- The app: [Apache License 2.0](LICENSE).
- [Verovio](https://www.verovio.org/), which draws imported scores: LGPL-3.0. It is unchanged in `vendor/verovio`, with its licence texts and a link to its source code.
- The fonts in `core/fonts.css`: [SIL Open Font License](core/fonts-license.txt). They are Libre Baskerville and Patrick Hand, by their own authors.
- The piano sounds in `core/sounds.js`: [MIT License](core/sounds-license.txt). They come from the FluidR3 SoundFont by Frank Wen.
- The 13 scores in `core/scores`: nine are free for any use, and four are under CC BY-SA 4.0, which asks for credit and the same licence. [Who made each score](docs/CREDITS.md) lists them all.
