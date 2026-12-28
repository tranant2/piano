#!/usr/bin/env python3
"""A tiny web server for the piano app. No internet needed. Run: python3 serve.py
   Add  --wifi  to let a tablet or phone on the same Wi-Fi open it.
   Add  --open  to open the browser too; start.sh and start.bat do this."""
import sys, os, posixpath, socket, subprocess, threading, webbrowser
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import unquote

PORT = 8765
WIFI = '--wifi' in sys.argv
BROWSER = '--open' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__))
OPEN = ('/index.html', '/core/', '/designs/', '/music/', '/scores/', '/vendor/', '/icon.png')  # nothing else is shown

class Server(ThreadingHTTPServer):
    allow_reuse_address = os.name != 'nt'   # on Windows this would let two servers share the port

class Handler(SimpleHTTPRequestHandler):
    # Fixed types: on Windows the registry can call .js plain text, and then the browser refuses it.
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.html': 'text/html', '.js': 'text/javascript',
                      '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json'}
    def __init__(self, *a, **k): super().__init__(*a, directory=HERE, **k)
    def send_head(self):
        asked = unquote(self.path.split('?')[0].split('#')[0]); path = posixpath.normpath(asked)
        if path in ('/', '.'): self.path = path = '/index.html'
        if '\\' in asked or '/.' in asked or not any(path == o or o.endswith('/') and path.startswith(o) for o in OPEN) or os.path.isdir(HERE + path):
            self.send_error(404); return None
        return super().send_head()
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')   # a change shows after a normal reload
        super().end_headers()
    def log_message(self, *a): pass

def address():
    """names and numbers under which this computer can be found on the Wi-Fi"""
    out = []
    if sys.platform == 'darwin':   # a Mac has a name that stays the same
        try: out.append(subprocess.run(['scutil', '--get', 'LocalHostName'], capture_output=True, text=True, check=True).stdout.strip() + '.local')
        except Exception: pass
    try:   # nothing is sent: this only asks which address the computer would use
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('192.0.2.1', 9)); out.append(s.getsockname()[0])
    except OSError: pass
    return out

def already_running():
    """whether the piano app answers on this port"""
    try:
        c = HTTPConnection('127.0.0.1', PORT, timeout=3); c.request('HEAD', '/core/notes.js')
        return c.getresponse().status == 200
    except Exception: return False

if __name__ == '__main__':
    try: server = Server(('0.0.0.0' if WIFI else '127.0.0.1', PORT), Handler)
    except OSError as e:
        if not already_running(): sys.exit(f'The piano app could not start on port {PORT}: {e.strerror}. Another program may be using it.')
        if BROWSER and not WIFI: webbrowser.open(f'http://localhost:{PORT}/'); sys.exit(0)
        sys.exit('The piano app is already running in another window. Close that window first, then try again.')
    print(f'\n  On this computer:         http://localhost:{PORT}')
    if WIFI:
        a = address()
        if a: print(f'  On your tablet or phone:  http://{a[0]}:{PORT}' + (f'\n  If that fails:            http://{a[1]}:{PORT}' if len(a) > 1 else ''))
        else: print('  No Wi-Fi address found. Connect this computer to the Wi-Fi, then start again.')
        print('\n  The tablet or phone must be on the same Wi-Fi. Keep this window open while you play.\n  Use this at home, not on public Wi-Fi: anyone on the network could open the app and\n  the music in the folders music and scores.')
    print('\n  Press Control and C to stop.\n', flush=True)
    if BROWSER: threading.Thread(target=webbrowser.open, args=(f'http://localhost:{PORT}/',), daemon=True).start()   # visitors can already connect
    try: server.serve_forever()
    except KeyboardInterrupt: print('Stopped.')
