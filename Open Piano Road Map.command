#!/bin/bash
# Opens the piano app on this Mac only. Keep this window open while you use it.
cd "$(dirname "$0")" || exit 1
if curl -s -o /dev/null "http://127.0.0.1:8765/index.html"; then open "http://localhost:8765/"; exit 0; fi
(sleep 1; open "http://localhost:8765/") &
exec python3 serve.py
