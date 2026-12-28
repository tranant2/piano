"""Records how the app behaves, so a rewrite can be compared with it.

   uv run --with playwright python tests/baseline.py save  FOLDER   record
   uv run --with playwright python tests/baseline.py check FOLDER   compare with an earlier record

   --public   only the classical pieces (a copy without music/ and scores/)
   --shots    also save light screenshots"""
import glob, json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# A fake sound system with its own clock: playing is instant, and every note is written down.
FAKE_AUDIO = """
window.__hits = [];
let now = 0;
const param = () => ({value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}});
const node = () => ({connect: n => n, gain: param()});
window.AudioContext = class {
  state = 'running'; destination = {};
  get currentTime() { return now; }
  resume() { return Promise.resolve(); }
  createGain() { return node(); }
  createDynamicsCompressor() { return node(); }
  decodeAudioData(b) { return Promise.resolve({bytes: b.byteLength}); }
  createBufferSource() {
    const s = {connect: n => n, playbackRate: {value: 1}, stop() {},
      start(w) { window.__hits.push([+w.toFixed(3), s.buffer.bytes, +s.playbackRate.value.toFixed(4)]); }};
    return s;
  }
};
// The player's 20 ms loop runs through a message channel, because browsers slow down repeated timers.
const realTimeout = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window);
const channel = new MessageChannel(), waiting = new Map();
let next = 1e9;
channel.port1.onmessage = e => { const f = waiting.get(e.data); waiting.delete(e.data); if (f) f(); };
window.setTimeout = (f, ms, ...a) => {
  if (ms !== 20) return realTimeout(f, ms, ...a);
  now += .02; waiting.set(++next, f); channel.port2.postMessage(next); return next;
};
window.clearTimeout = id => { waiting.delete(id); realClear(id); };
window.__resetClock = () => { now = 0; window.__hits.length = 0; };
"""

# Somebody who has used the app before, in the mode that shows everything. Otherwise the home page opens.
RETURNING_VISITOR = """
if (!localStorage.getItem('howl')) localStorage.setItem('howl', JSON.stringify(
  {last: 'waltzam', song: {}, test: {}, pref: {theme: 'light', view: {mode: 'advanced'}}}));
"""

RECORD = """
async id => {
  const opened = new Promise(r => { const off = Core.on('song', () => { off(); r(); }); });
  Core.open(id); await opened;
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h; };
  const p = Core.piece, paper = document.querySelector('.paper'), out = {id};
  const count = s => paper.querySelectorAll(s).length;
  out.piece = {kind: p.kind, all: p.all, notes: p.notes.length, geo: hash(JSON.stringify(p.geo || null))};
  out.text = hash(paper.textContent);
  out.html = hash(paper.innerHTML);
  out.counts = Object.fromEntries(['*', '.line', '.sheet', '.n', '.mn', '.ring', '.chord', '.word', '.same', '.glow', '.under'].map(s => [s, count(s)]));
  out.effort = hash(JSON.stringify(Core.effort()));
  out.repeats = Core.repeats();
  out.bends = Core.bends();
  const play = async (rounds) => {
    window.__resetClock();
    await new Promise(done => {
      let n = 0;
      const offs = [Core.on('drill', d => { if (d && ++n >= rounds) end(); }), Core.on('play', s => { if (s === 'off' && started && !Core.opt.drill) end(); })];
      let started = false;
      const wait = Core.on('play', s => { if (s === 'on') started = true; });
      const end = () => { offs.forEach(f => f()); wait(); done(); };
      if (!Core.playing) Core.start(Core.piece.a);
    });
    const h = window.__hits.slice(); return [h.length, hash(JSON.stringify(h))];
  };
  if (p.geo) {
    out.where = hash(JSON.stringify(p.geo.map(g => Core.where(g[1] + .1))));
    out.boxes = hash(JSON.stringify(Core.boxes(1, 9999)));
    const last = p.geo[p.geo.length - 1][0];
    Core.bars(1, Math.min(8, last), false); out.play = await play(0);
    const marks = Core.bends();
    if (marks.length) { Core.bars(1, Math.min(60, last), false); Core.set('rub', true); out.rubato = await play(0); Core.set('rub', false); }
    out.drills = [];
    for (const d of (window.TECH || {})[id] || []) {
      window.__resetClock();
      const rounds = 3, seen = await new Promise(done => {
        const off = Core.on('drill', s => { if (s && s.round >= rounds) { off(); const h = window.__hits.slice(); Core.stop(); Core.endDrill(); done(h); } });
        Core.drill(d, 0);
      });
      out.drills.push([d.mode, seen.length, hash(JSON.stringify(seen))]);
    }
  }
  Core.stop();
  return out;
}
"""

def run(shots=None):
    exe = sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=exe[-1] if exe else None)
        page = browser.new_page(viewport={'width': 1280, 'height': 900})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script(FAKE_AUDIO)
        page.add_init_script(RETURNING_VISITOR)
        page.goto('file://' + ROOT + '/index.html')
        page.wait_for_function('window.Core && Core.song')
        ids = page.evaluate("Core.all().filter(x => !x.user && (!%s || x.tab == 'c')).map(x => x.id)" % ('true' if '--public' in sys.argv else 'false'))
        out = {}
        for i in ids:
            out[i] = page.evaluate(RECORD, i)
            if shots:
                page.evaluate("async i => { const o = new Promise(r => { const f = Core.on('song', () => { f(); r(); }); }); Core.open(i); await o; scrollTo(0, 0); await document.fonts.ready; }", i)
                page.wait_for_timeout(150)
                page.screenshot(path=os.path.join(shots, i + '.png'), animations='disabled')
                if page.locator('.map [data-go="0"]').count():
                    page.locator('.map [data-go="0"]').click(); page.wait_for_timeout(150)
                    page.screenshot(path=os.path.join(shots, i + '-music.png'), animations='disabled')
            print(i, 'recorded', flush=True)
        browser.close()
        return out, errors

def main():
    if len(sys.argv) < 3 or sys.argv[1] not in ('save', 'check'): sys.exit(__doc__)
    folder = sys.argv[2]; os.makedirs(folder, exist_ok=True); path = os.path.join(folder, 'baseline.json')
    out, errors = run(folder if '--shots' in sys.argv else None)
    for e in errors: print('PAGE ERROR', e)
    if sys.argv[1] == 'save':
        json.dump(out, open(path, 'w'), indent=1); print(len(out), 'pieces saved to', path); sys.exit(bool(errors))
    old, bad = json.load(open(path)), len(errors)
    for i, now in out.items():
        for k, v in now.items():
            if old.get(i, {}).get(k) != v: bad += 1; print('DIFFERENT', i, k, '\n  was', str(old.get(i, {}).get(k))[:300], '\n  now', str(v)[:300])
    print('SAME' if not bad else f'{bad} differences', '-', len(out), 'pieces checked'); sys.exit(bool(bad))

if __name__ == '__main__': main()
