#!/bin/sh
# Starts the piano app on macOS or Linux and opens it in the browser.
#   ./start.sh          on this computer
#   ./start.sh --wifi   also for a tablet or phone on the same Wi-Fi
cd "$(dirname "$0")" || exit 1

works() {
  # On a Mac without the developer tools, /usr/bin/python3 only offers to install them.
  if [ "$(command -v "$1")" = /usr/bin/python3 ] && [ "$(uname)" = Darwin ]; then
    xcode-select -p >/dev/null 2>&1 || return 1
  fi
  "$1" -c 'import sys; sys.exit(sys.version_info < (3, 7))' >/dev/null 2>&1
}

for python in python3 python; do
  if works "$python"; then exec "$python" serve.py --open "$@"; fi
done

echo "The piano app needs Python 3.7 or newer, and it was not found."
if [ "$(uname)" = Darwin ]; then
  echo "Get it from https://www.python.org/downloads/ and then start this again."
else
  echo "Install python3 with your system's package manager, or see https://www.python.org/downloads/"
  echo "Then start this again."
fi
echo "You can also open index.html in a browser without Python."
exit 1
