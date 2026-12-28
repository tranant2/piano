"""Makes core/scores/waltzam.js, Chopin's Waltz in A minor, B. 150, and its words in core/where.js.

   uv run --with playwright python tools/waltz.py

The music is typed here from the edition by Rain Zhang (2025), released under CC0 1.0: https://imslp.org/wiki/Special:ImagefromIndex/968535
The app's own importer draws it. The numbers 3 and 5 in bar 21 were added."""
import glob, json, os, re, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUARTER = 60   # length of a quarter note in the MusicXML file
BPM = 126

# Right hand, bar by bar. Bar 0 is the note before the first bar line.
# note/length: 8 = eighth, 8t = in a group of three, 16q = in a group of five, 4. = with a dot. r = rest.
# ( and ) = slur, ~ = mordent, * = trill, {e5 f5} = small notes, 8< and 8> = an octave higher
RIGHT = """
0: (e4/4
1: a4/8 b4/8 c5/4) c5/4
2: (d5/8 e5/8 f5/2)
3: (b4/8 c5/8 d5/8 a5/8 g5/8 f5/8)
4: {e5 f5} (e5/8 d#5/8 e5/2)
5: (a4/8 b4/8 c5/4) c5/4
6: (d5/8 e5/8 f5/2)
7: (b4/8 c5/8 d5/8 a5/8 g5/8 b4/8
8: c5/4) r/4 (e4/4
9: a4/8 b4/8 c5/4) c5/4
10: (d5/8 e5/8 f5/2)
11: (b4/8 c5/8 d5/8 a5/8 g5/8 f5/8)
12: {e5 f5} (e5/8 d#5/8 e5/2)
13: (c5/8 d5/8 e5/4) e5/4
14: (f5/8 g5/8 a5/2)
15: (g5/4 f#5/8 g5/8 d6/8 f5/8
16: e5/2.)
17: (e5/8 f#5/8 g#5/8 a5/8 b5/8 c6/8
18: {b5 c6} b5/8 a5/8 e5/8 b5/8 a5/4)
19: {a5 b5} (a5/8 g#5/8 e5/8 f5/8 e5/4)
20: {e5 f5} (e5/8 c5/8 a4/8 b4/8 a4/4)
21: (e4/8t g#4/8t b4/8t e5/16q g#5/16q b5/16q 8< e6/16q g#6/16q b6/8.) c7/16
22: {b6 c7} (b6/8 a6/8 e6/8 b6/8 a6/4)
23: {a6 b6} (a6/8 g#6/8 e6/8 e7/8 e7/4
24: a6/2) 8> r/4
25: (a4/8 b4/8 c5/4) c5/4
26: (d5/8 e5/8 f5/2)
27: (b4/8 c5/8 d5/8 a5/8 g5/8 f5/8)
28: {e5 f5} (e5/8 d#5/8 e5/2)
29: (c5/8 d5/8 e5/4) e5/4
30: (f5/8 g5/8 a5/2)
31: (d#5/8 e5/8 f#5/4 f#5/4)
32: (g#5/8 a5/8 b5/2)
33: (b5/8 c#6/8 d6/8 f#6/8 e6/8 d6/8
34: ~c#6/8 b5/8 c#6/8 g#5/8 a5/8 f#5/8)
35: {e5 f#5} (e5/8 d5/8 g#4/8 f#5/8 e5/4)
36: {e5 f#5} (e5/8 c#5/8 a4/8 f#5/8 e5/4)
37: (b5/8 c#6/8 d6/8 f#6/8 e6/8 d6/8
38: ~c#6/8 b5/8 c#6/8 g#5/8 a5/8 f#5/8)
39: {e5 f#5} (e5/8 d5/8 g#4/8 f#5/8 e5/8 g#4/8
40: a4/4) r/4 e4/4
41: (a4/8 b4/8 c5/4) c5/4
42: (d5/8 e5/8 f5/2)
43: (b4/8 c5/8 d5/8 a5/8 g5/8 f5/8)
44: {e5 f5} (e5/8 d#5/8 e5/2)
45: (a4/8 b4/8 c5/4) c5/4
46: (d5/8 e5/8 f5/2)
47: (b4/8 c5/8 d5/8 a5/8 g5/8 b4/8
48: c5/4) r/4 (e4/4
49: a4/8 b4/8 c5/4) c5/4
50: (d5/8 e5/8 f5/2)
51: r/8 (~e5/8 d#5/8 e5/8 b5/8 d5/8
52: c5/2) r/4
53: r/8 (c6/8 b5/8 a5/8 g5/8 f5/8
54: e5/8 d5/8 c#5/8 d5/8 e5/8 f5/8)
55: (*e5/4 d#5/8 e5/8 f5/8 g#4/8
56: a4/2) r/4
"""

# Left hand: what is played on beats 1, 2 and 3. - = rest
AM1, AM, DM, G7, C, E7, A = 'a1 a3+c4+e4 a3+c4+e4', 'a2 a3+c4+e4 a3+c4+e4', 'd2 a3+d4+f4 a3+d4+f4', 'g2 g3+b3+f4 g3+b3+f4', 'c3 g3+c4+e4 g3+c4+e4', 'e2 e3+b3+d4 e3+b3+d4', 'a2 e3+a3+c4 e3+a3+c4'
CLOSE, CLIMB, E7M, AM_MAJOR = 'c3 g3+e4 -', 'e2 e3+b3+d4 e3+g#3+d4', 'e2 e3+g#3+d4 e3+g#3+d4', 'a2 e3+a3+c#4 e3+a3+c#4'
LEFT = [
    '-', AM1, DM, G7, C, AM, DM, G7, CLOSE, AM1, DM, G7, C, AM, DM, G7, C,
    CLIMB, A, E7, A, CLIMB, A, E7, A,
    AM1, DM, G7, C, AM, DM, 'b1 a3+b3+d#4 a3+b3+d#4', 'e2 e3+b3+d4 -',
    E7M, AM_MAJOR, E7, AM_MAJOR, E7M, AM_MAJOR, 'e2 e3+b3+d4 e3+d4', 'a2 e3+c#4 -',
    AM1, DM, G7, C, AM, DM, 'g2 g3+d4+f4 g3+d4+f4', CLOSE, AM1, DM,
    E7M, A, 'c3 e3+a3+e4 -', 'd3 a3+b3+f4 -', 'e2 e3+c4 e3+b3+d4', 'a2 e3+c4 -',
]

# Signs between the staves: bar: [(beat, sign)]. < and > open a hairpin, ! closes it at the end of that beat
SIGNS = {
    0: [(1, 'p')], 8: [(3, 'p')], 17: [(1, 'f')], 25: [(1, 'p')], 29: [(1, 'cresc.')], 33: [(1, 'brillante')], 48: [(3, 'p')], 53: [(1, 'mf')],
    3: [(2, '<'), (3, '!')], 7: [(2, '<'), (3, '!')], 11: [(2, '<'), (3, '!')], 15: [(1, '<'), (3, '!')], 27: [(2, '<'), (3, '!')], 43: [(2, '<'), (3, '!')], 47: [(2, '<'), (3, '!')],
    4: [(2, '>'), (3, '!')], 12: [(2, '>'), (3, '!')], 23: [(2, '>'), (3, '!')], 28: [(1, '>'), (1, '!')], 44: [(2, '>'), (3, '!')], 55: [(1, '>'), (3, '!')], 56: [(1, 'p')],
}
LINES = (6, 11, 17, 21, 25, 29, 33, 37, 41, 46, 51)   # bars that begin a new line, so every part of the piece does
REPEATS = {17: 'forward', 24: 'backward', 25: 'forward', 40: 'backward'}

LENGTHS = {'2.': 180, '2': 120, '4': 60, '8.': 45, '8': 30, '8t': 20, '16': 15, '16q': 12}
TYPES = {'2': 'half', '4': 'quarter', '8': 'eighth', '16': '16th'}


# ---- MusicXML ----

def pitch_xml(name, printed):
    """The pitch, and its sharp or natural when it is not already valid in this bar."""
    step, sharp, octave = re.fullmatch(r'([a-g])(#?)(\d)', name).groups()
    place = step + octave
    sign = ''
    if printed.get(place, '') != sharp:
        sign = f'<accidental>{"sharp" if sharp else "natural"}</accidental>'
        printed[place] = sharp
    alter = '<alter>1</alter>' if sharp else ''
    return f'<pitch><step>{step.upper()}</step>{alter}<octave>{octave}</octave></pitch>', sign


def note_xml(name, length, staff, printed, chord=False, beams='', marks='', small=False):
    kind = re.match(r'\d+', length)[0]
    pitch, sign = ('<rest/>', '') if name == 'r' else pitch_xml(name, printed)
    group = {'t': (3, 2), 'q': (5, 4)}.get(length[-1])
    ratio = f'<time-modification><actual-notes>{group[0]}</actual-notes><normal-notes>{group[1]}</normal-notes></time-modification>' if group else ''
    duration = '' if small else f'<duration>{LENGTHS[length]}</duration>'
    return (f'<note>{"<grace/>" if small else ""}{"<chord/>" if chord else ""}{pitch}{duration}<voice>{staff}</voice><type>{TYPES[kind]}</type>'
            f'{"<dot/>" if "." in length else ""}{sign}{ratio}<staff>{staff}</staff>{beams}{f"<notations>{marks}</notations>" if marks else ""}</note>')


def direction(content, staff=1, placement='below'):
    return f'<direction placement="{placement}"><direction-type>{content}</direction-type><staff>{staff}</staff></direction>'


def sign_xml(sign):
    if sign in '<>': return direction(f'<wedge type="{"crescendo" if sign == "<" else "diminuendo"}"/>')
    if sign == '!': return direction('<wedge type="stop"/>')
    if sign in ('p', 'f', 'mf'): return direction(f'<dynamics><{sign}/></dynamics>')
    return direction(f'<words font-style="italic">{sign}</words>')


def beams_of(tokens):
    """Joins all short notes that follow each other. In bar 21 the groups stay apart."""
    keys = [(None if t['name'] == 'r' or LENGTHS[t['length']] >= 60 else t['length'][-1] if t['length'][-1] in 'tq' else 'x') for t in tokens]
    result = []
    for i, key in enumerate(keys):
        before, after = i > 0 and keys[i - 1] == key, i + 1 < len(keys) and keys[i + 1] == key
        if key is None or not (before or after): result.append(''); continue
        where = 'continue' if before and after else 'begin' if after else 'end'
        xml = f'<beam number="1">{where}</beam>'
        if tokens[i]['length'].startswith('16'): xml += f'<beam number="2">{"backward hook" if key == "x" else where}</beam>'
        result.append(xml)
    return result


def right_hand(bar, text):
    tokens, small, shifts = [], [], []
    for word in re.findall(r'\{[^}]*\}|\S+', text):
        if word.startswith('{'): small = word[1:-1].split()
        elif word in ('8<', '8>'): shifts.append(word)
        else:
            start, sign, name, length, end = re.fullmatch(r'(\(?)([~*]?)([a-g]#?\d|r)/([\d.tq]+)(\)?)', word).groups()
            tokens.append(dict(name=name, length=length, start=start, end=end, sign=sign, small=small, shifts=shifts))
            small, shifts = [], []
    printed, xml, at = {}, '', 0
    signs = SIGNS.get(bar, [])
    beams = beams_of(tokens)
    for i, token in enumerate(tokens):
        xml += ''.join(sign_xml(s) for beat, s in signs if s != '!' and (beat - 1) * QUARTER == at)
        for shift in token['shifts']: xml += direction(f'<octave-shift type="{"down" if shift == "8<" else "stop"}" size="8"/>', placement='above')
        for n, name in enumerate(token['small']):
            state = 'begin' if n == 0 else 'end'
            xml += note_xml(name, '16', 1, {}, small=True, beams=f'<beam number="1">{state}</beam><beam number="2">{state}</beam>')
        marks = '<slur type="stop" number="1"/>' if token['end'] else ''
        if token['start']: marks += '<slur type="start" number="1" placement="above"/>'
        key = token['length'][-1]
        if key in 'tq':
            if i == 0 or tokens[i - 1]['length'][-1] != key: marks += '<tuplet type="start" bracket="no" placement="below"/>'
            if tokens[i + 1]['length'][-1] != key: marks += '<tuplet type="stop"/>'
        if token['sign']: marks += f'<ornaments><{"inverted-mordent" if token["sign"] == "~" else "trill-mark"} placement="above"/></ornaments>'
        xml += note_xml(token['name'], token['length'], 1, printed, beams=beams[i], marks=marks)
        at += LENGTHS[token['length']]
        xml += ''.join(sign_xml(s) for beat, s in signs if s == '!' and beat * QUARTER == at)
    assert at == (60 if bar == 0 else 180), f'bar {bar} has the wrong length'
    return xml


def left_hand(text):
    printed, xml = {}, ''
    for chord in text.split():
        names = ['r'] if chord == '-' else chord.split('+')
        xml += ''.join(note_xml(name, '4', 2, printed, chord=i > 0) for i, name in enumerate(names))
    return xml


def musicxml():
    rows = dict(line.split(': ', 1) for line in RIGHT.strip().splitlines())
    assert len(rows) == len(LEFT) == 57
    bars = ''
    for bar in range(57):
        length = 60 if bar == 0 else 180
        repeat = REPEATS.get(bar)
        start = '<print new-system="yes"/>' if bar in LINES else ''
        if bar == 0:
            start = ('<attributes><divisions>60</divisions><key><fifths>0</fifths><mode>minor</mode></key><time><beats>3</beats><beat-type>4</beat-type></time><staves>2</staves>'
                     '<clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>'
                     f'<direction placement="above"><direction-type><words font-weight="bold">Allegretto</words></direction-type><staff>1</staff><sound tempo="{BPM}"/></direction>')
        if repeat == 'forward': start += '<barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward"/></barline>'
        end = '<barline location="right"><bar-style>light-heavy</bar-style>' + ('<repeat direction="backward"/>' if repeat else '') + '</barline>' if repeat == 'backward' or bar == 56 else ''
        bars += (f'<measure number="{bar}"{" implicit=" + chr(34) + "yes" + chr(34) if bar == 0 else ""}>{start}{right_hand(bar, rows[str(bar)])}'
                 f'<backup><duration>{length}</duration></backup>{left_hand(LEFT[bar])}{end}</measure>')
    return ('<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>'
            f'<part id="P1">{bars}</part></score-partwise>')


# ---- the app's importer, with a few changes for this score ----

def importer():
    code = open(ROOT + '/core/app/musicxml.js', encoding='utf-8').read()
    changes = [
        # the note before the first bar line is not a bar of its own here
        ("measure.setAttribute('number', i + 1);", "measure.setAttribute('number', i);"),
        # the lines end where LINES says
        ("'credit', 'print',", "'credit',"),
        ("breaks: 'auto'", "breaks: 'encoded'"),
        # remember where words and signs stand
        ("    const isHeader = from.matches(HEADER)", "    const sign = ['tempo', 'dir', 'dynam', 'mordent', 'trill'].find(name => from.matches('.' + name));\n"
         "    if (sign) group.setAttribute('data-sign', sign);\n    const isHeader = from.matches(HEADER)"),
    ]
    for old, new in changes:
        assert code.count(old) == 1, 'core/app/musicxml.js has changed: ' + old
        code = code.replace(old, new)
    return code


READ = """async xml => {
  const data = await importMusicXML(new File([xml], 'waltzam.musicxml'));
  document.body.innerHTML = `<svg width="0" height="0"><defs>${data.defs}</defs></svg><div style="width:1000px">${data.pagesvg[0]}</div>`;
  const svg = document.querySelector('div>svg'), frame = svg.getBoundingClientRect(), unit = svg.viewBox.baseVal.width / frame.width;
  const signs = [...svg.querySelectorAll('[data-sign]')].map(sign => {
    const box = sign.getBoundingClientRect(), line = [...svg.children].findIndex(each => each.contains(sign)), kind = sign.dataset.sign;
    return {kind, line, x: (box.left - frame.left) * unit, y: (box.top - frame.top) * unit, w: box.width * unit, h: box.height * unit};
  });
  data.pagesvg[0] = data.pagesvg[0].replace(/ data-sign="[a-z]+"/g, '');
  return {data, signs};
}"""


def draw(xml):
    shells = sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')))
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shells[-1] if shells else None)
        page = browser.new_page()
        # the importer finds the drawing library next to its own address
        page.route('**/core/app/musicxml.js', lambda route: route.fulfill(content_type='text/javascript', body=importer()))
        page.route('**/tools/empty.html', lambda route: route.fulfill(content_type='text/html',
            body='<body><script src="../core/app/core.js"></script><script src="../core/app/musicxml.js"></script>'))
        page.goto('file://' + ROOT + '/tools/empty.html')
        result = page.evaluate(READ, xml)
        browser.close()
    return result


# ---- the app's format ----

def with_pedal_and_graces(notes, bars, length):
    """One pedal for every bar, up on beat 3 where the left hand rests. Small notes come just before the beat."""
    beat = 60 / BPM
    step = beat / 8  # the importer lets each small note push its main note back by this much
    quiet = .03      # the pedal is up a moment before the next one
    ups = {}
    for bar, start, *_ in bars:
        beats = LEFT[bar].split()
        ups[bar] = [(start, start + 2 * beat if beats[2] == '-' or bar == 55 else start + 3 * beat)]
        if bar == 55: ups[bar].append((start + 2 * beat, start + 3 * beat))
    small, result = [], []
    for start, long, midi, hand, heard in notes:
        near = min(((abs(start - b[1] - i * step), b[1], i) for b in bars for i in (0, 1)), key=lambda t: t[0])
        if long < .1 and near[0] < .003:
            result.append([near[1] + (near[2] - 2) * step, .08, midi, hand, .08]); continue
        after = [b[1] for b in bars if abs(start - b[1] - 2 * step) < .003 and hand == 0]
        if after: long += start - after[0]; start = after[0]
        end = start + long
        for spans in ups.values():
            for down, up in spans:
                if down - .01 <= start < up - .01 and down + .01 < end < up: end = max(end, up - quiet)
        result.append([start, long, midi, hand, end - start])
    return result


def main():
    drawn = draw(musicxml())
    data, signs = drawn['data'], drawn['signs']
    bars = [[bar[0] - 1, *bar[1:]] for bar in data['geo'][1:]]
    # room above Allegretto for the circled numbers of the teacher's notes
    room, (_, _, width, height) = 3, map(float, re.search(r'viewBox="([^"]+)"', data['pagesvg'][0])[1].split())
    data['pagesvg'][0] = re.sub(r'viewBox="[^"]+"', f'viewBox="0 {-room} {width:g} {height + room:g}"', data['pagesvg'][0], count=1)
    for bar in bars:
        if bar[7] == 0: bar[5] -= room
    notes = [[round(v, 3) for v in note] for note in with_pedal_and_graces(data['notes'], bars, data['len'])]

    # what is printed, in reading order: the words, then the signs over the notes
    words = ['Allegretto'] + [sign for bar in sorted(SIGNS) for _, sign in SIGNS[bar] if sign not in '<>!']
    groups = [(('tempo', 'dir', 'dynam'), words), (('mordent',), ['Mordent'] * 3), (('trill',), ['tr'])]
    where = []
    for kinds, texts in groups:
        found = sorted((sign for sign in signs if sign['kind'] in kinds), key=lambda sign: (sign['line'], sign['x']))
        # Allegretto stands above the first p
        found.sort(key=lambda sign: sign['kind'] != 'tempo')
        assert len(found) == len(texts), (kinds, len(found), texts)
        for sign, text in zip(found, texts):
            where.append([f"0-{sign['line']}", text, *(round(sign[k], 2) for k in 'xywh')])

    compact = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    score = dict(notes=notes, len=data['len'], bars=bars, pages=data['pagesvg'], defs=data['defs'], own=data['own'])
    if '--dry' in sys.argv: return score, where
    with open(ROOT + '/core/scores/waltzam.js', 'w', encoding='utf-8') as file:
        file.write(f'/* Made by tools/waltz.py from the CC0 edition by Rain Zhang */\n(window.SCORES=window.SCORES||{{}}).waltzam={compact(score)};\n')
    path = ROOT + '/core/where.js'
    text = open(path, encoding='utf-8').read()
    start = text.index('"waltzam":') + len('"waltzam":')
    _, end = json.JSONDecoder().raw_decode(text[start:])
    with open(path, 'w', encoding='utf-8') as file: file.write(text[:start] + compact(where) + text[start + end:])
    print(len(notes), 'notes,', len(bars), 'bars,', len(where), 'words. Warnings:', data['warnings'])


if __name__ == '__main__': main()
