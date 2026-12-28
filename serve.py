#!/usr/bin/env python3
"""A tiny web server for the piano app. No internet needed. Run: python3 serve.py
   Add  --wifi  to let an iPad on the same Wi-Fi open it."""
import sys, os, socket, subprocess
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import unquote

PORT = 8765
WIFI = '--wifi' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__))
OPEN = ('/index.html', '/core/', '/designs/', '/music/', '/scores/', '/icon.png')  # nothing else is shown

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=HERE, **k)
    def send_head(self):
        path = os.path.normpath(unquote(self.path.split('?')[0].split('#')[0]))
        if path in ('/', '.'): self.path = path = '/index.html'
        if not any(path == o or o.endswith('/') and path.startswith(o) for o in OPEN) or '/.' in path or os.path.isdir(HERE + path):
            self.send_error(404); return None
        return super().send_head()
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')   # a change shows after a normal reload
        super().end_headers()
    def log_message(self, *a): pass

def address():
    """names and numbers under which this computer can be found on the Wi-Fi"""
    out = []
    try: out.append(subprocess.run(['scutil', '--get', 'LocalHostName'], capture_output=True, text=True, check=True).stdout.strip() + '.local')
    except Exception: pass
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('192.0.2.1', 9)); out.append(s.getsockname()[0]); s.close()
    except OSError: pass
    return out

if __name__ == '__main__':
    try: server = ThreadingHTTPServer(('0.0.0.0' if WIFI else '127.0.0.1', PORT), Handler)
    except OSError: sys.exit('The piano app is already running in another window. Close that window first, then try again.')
    print(f'\n  On this computer:  http://localhost:{PORT}')
    if WIFI:
        a = address()
        if a: print(f'  On your iPad:      http://{a[0]}:{PORT}' + (f'\n  If that fails:     http://{a[1]}:{PORT}' if len(a) > 1 else ''))
        print('\n  The iPad must be on the same Wi-Fi. Keep this window open while you play.\n  Use this at home, not on public Wi-Fi: anyone on the network could open the app.')
    print('\n  Press Control and C to stop.\n', flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: print('Stopped.')
