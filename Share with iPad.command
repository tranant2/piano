#!/bin/bash
# Lets an iPad on the same Wi-Fi open the piano app, and keeps this Mac awake while it runs.
cd "$(dirname "$0")" || exit 1
exec caffeinate -is python3 serve.py --wifi
