# The road to Howl's

A piano practice app that runs in a browser, with no internet and nothing to install except Python 3 for the small server.
It shows a score marked by a teacher: hard spots, how to make it sing, technique drills, chords, and the meaning of the foreign words.

## Run it

| Where | How |
|---|---|
| This computer | `python3 serve.py`, then open http://localhost:8765 |
| An iPad on the same Wi-Fi | `python3 serve.py --wifi`, then open the address it prints in Safari |
| No server | Open `index.html` in a browser |

On a Mac you can double-click `Open Piano Road Map.command` or `Share with iPad.command` instead.

## What is not in this repository

`music/` and `scores/` hold songs that were bought or downloaded. `.gitignore` keeps them out, because they may not be published.
The app works without them and then shows only the classical pieces. To use them on another computer, copy the two folders there by hand.

What you tick in the app is saved in the browser of each device, not here.

## Change it

See `HOW TO CHANGE IT.txt`.
