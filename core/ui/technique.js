/* TECHNIQUE: drills made from the bars of the song, small moving pictures, and the skills of a song. */
(() => {
  const { esc } = Core;

  /* how each way of practising is called */
  const MODE = {
    ladder: ['Speed ladder', 'half speed, then 5% faster each round'],
    rhythm: ['Rhythm drill', 'long-short, then short-long'],
    block: ['Blocked', 'the notes of each beat together'],
    back: ['Back to front', 'last bar first, then one more'],
    slow: ['Slow loop', 'half speed, again and again'],
  };

  /* the drills of this song */
  const tech = () => (window.TECH || {})[Core.song.id] || [];

  /* ---- moving pictures ---- */

  // The path of the hand over the keys, seen from the front. A dot moves along it.
  const HAND_PATHS = {
    bass: 'M8 44Q30 24 52 30T96 34',
    jumps: 'M10 44C24 2 78 2 94 44',
    rotation: 'M34 40Q52 20 70 40',
    scales: 'M8 38L96 26',
    arpeggio: 'M8 42C28 42 34 16 52 16S78 42 96 42',
    rolled: 'M12 46L92 12',
    octaves: 'M12 40Q26 14 38 40Q52 14 66 40Q80 14 92 40',
    repeated: 'M52 40V26',
    chords: 'M52 12V40',
    ornaments: 'M20 40Q30 24 40 40',
    independence: 'M8 42C40 42 60 14 96 14',
    handover: 'M8 44L96 14',
    quiet: 'M8 28C40 30 60 40 96 42',
    pedal: 'M8 16H30L36 40H68L74 16H96',
    twovoices: 'M8 18H96',
  };

  const dots = (xs, y, className = '') =>
    xs.map(x => `<circle cx="${x}" cy="${y}" r="3.4" class="${className}"/>`).join('');

  const finger = (x, number) => `<text x="${x}" y="20">${number}</text>`;

  // What stands still in the picture: other voices, beats, finger numbers.
  const STILL_PARTS = {
    voicing: '<path d="M14 46V34M32 46V32M50 46V30M68 46V26M86 46V10" class="w"/>',
    twovoices: '<path d="M8 34L24 30L40 38L56 32L72 40L96 34" class="b"/>',
    independence: '<path d="M8 16C40 16 60 44 96 44" class="b"/>',
    chords: '<path d="M30 12V40M74 12V40"/>',
    polyrhythm: dots([12, 40, 68], 16) + dots([12, 54], 40, 'l') + '<path d="M12 16V40" class="b"/>',
    steady: dots([12, 40, 68, 94], 40, 'l') + dots([26, 54, 82], 18),
    ornaments: '<circle cx="54" cy="38" r="7"/>',
    repeated: dots([24, 80], 42) + finger(24, 3) + finger(52, 2) + finger(80, 1),
  };

  const QUICK = ['octaves', 'rotation', 'repeated', 'chords'];
  const THERE_AND_BACK = ['rotation', 'repeated', 'chords'];

  function movingDot(skill, path) {
    const seconds = QUICK.includes(skill) ? 1.6 : 2.6;
    const back = THERE_AND_BACK.includes(skill) ? 'keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear"' : '';
    return `<path d="${path}"/><circle r="4.6" class="go-dot">`
      + `<animateMotion dur="${seconds}s" repeatCount="indefinite" ${back} path="${path}"/></circle>`;
  }

  /* the picture for one skill */
  function motion(skill) {
    const path = HAND_PATHS[skill];
    return '<svg class="motion" viewBox="0 0 104 52" aria-hidden="true"><path d="M4 49H100" class="keys-line"/>'
      + (STILL_PARTS[skill] || '')
      + (path ? movingDot(skill, path) : '')
      + '</svg>';
  }

  /* ---- drills ---- */

  /* the words on a drill button that is not running */
  function drillText(mode) {
    const [name, explanation] = MODE[mode];
    return `<b>${name}</b> <span>${explanation}</span>`;
  }

  // The hardest song that trains the same skill and is still clearly easier than this one
  function easierSong(skill) {
    const current = Core.song;
    const level = current.lv || current.st || 0;
    return Core.all()
      .filter(song => song.id != current.id && (song.lv || 9) < level - .2)
      .filter(song => (window.TECH[song.id] || []).some(drill => drill.skill == skill))
      .sort((a, b) => b.lv - a.lv)[0];
  }

  /* one drill, written under its bars */
  function drill(item, i, extra = '') {
    const easier = easierSong(item.skill);
    const easierButton = easier
      ? `<button class="link" data-song="${esc(easier.id)}" data-skill="${esc(item.skill)}">`
        + `Easier first: ${esc(easier.t)}</button>`
      : '';
    return `<section class="mn te" data-i="d${i}" ${extra}>${motion(item.skill)}<div>`
      + `<h4>${esc(item.t)} <small>${UI.barsText(item.b)}, ${UI.HAND[item.h].toLowerCase()}</small></h4>`
      + `<p>${esc(item.do)}</p><p class="feel"><b>Right when:</b> ${esc(item.feel)}</p>`
      + `<div class="row2"><button data-drill="${i}">${drillText(item.mode)}</button>${easierButton}</div>`
      + '</div></section>';
  }

  /* the skills of this song, on the Start page */
  function skills() {
    const drills = tech();
    if (!drills.length) return '';
    const card = skill => {
      const [name, explanation] = window.SKILLS[skill];
      const buttons = drills
        .map((item, i) => item.skill == skill ? `<button data-tech="${i}">${UI.barsText(item.b)}</button>` : '')
        .join('');
      return `<div>${motion(skill)}<p><b>${esc(name)}</b>${esc(explanation)}</p><span>${buttons}</span></div>`;
    };
    const names = [...new Set(drills.map(item => item.skill))];
    return '<section class="skills"><h2>Technique in this song</h2>'
      + `<div>${names.map(card).join('')}</div></section>`;
  }

  Object.assign(UI, { MODE, tech, motion, drillText, drill, skills });
})();
