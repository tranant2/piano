/* LAYERS: one score with see-through sheets: Hard spots, Make it sing (with rubato), Technique, and Chords.
   View (core/ui/view.js) says which of them exist at all. The buttons over the score only lift one for a moment. */
(() => {
  const { $, on } = Core;

  /* key = class and saved name, feature = its name in View, notes = the elements that belong to it */
  const LAYERS = [
    { key: 'spot', feature: 'spots', title: 'Hard spots', text: 'What goes wrong, what to do',
      notes: '.mn:not(.mu,.ru,.th,.te)' },
    { key: 'sing', feature: 'sing', title: 'Make it sing', text: 'Tone, mood and rubato', notes: '.mu,.ru' },
    { key: 'tech', feature: 'tech', title: 'Technique', text: 'Drills made from these bars', notes: '.te' },
    { key: 'chord', feature: 'chords', title: 'Chords', text: 'Tap one to see its keys', notes: '.th' },
  ];
  const layersOn = () => LAYERS.filter(layer => View.on(layer.feature));
  const layerOf = note => LAYERS.find(layer => note.matches(layer.notes));

  const LEGEND = '<p class="legend"><span class="chord home">Am</span> home <span class="chord pull">E7</span>'
    + ' pulls to the next chord <span class="chord away">Dm</span> away from home.'
    + ' An empty bar has no single clear chord.</p>';

  /* ---- drawing on the score ---- */

  /* The buttons over the score */
  function layerButtons() {
    const buttons = layersOn().map(({ key, title, text }) =>
      `<button data-layer="${key}" class="${key}"><b>${title}</b><small>${text}</small></button>`);
    if (!buttons.length) return '';
    return `<div class="sheets" role="group" aria-label="Choose what to see on the score">${buttons.join('')}</div>`;
  }

  /* Says under a line that its music came before, so the student knows what is already learned */
  function addRepeats(score) {
    const { geo } = Core.piece;
    const text = UI.barsText;
    const indexOf = bar => geo.findIndex(g => g[0] == bar);
    Core.repeats().forEach(repeat => {
      const distance = indexOf(repeat.of) - indexOf(repeat.a);
      score.querySelectorAll('.line').forEach(line => {
        const bars = geo
          .filter(g => `${g[2]}-${g[7]}` == line.dataset.l && g[0] >= repeat.a && g[0] <= repeat.b)
          .map(g => g[0]);
        if (!bars.length) return;
        const first = bars[0];
        const last = bars[bars.length - 1];
        const isStart = first == repeat.a;
        if (!isStart && bars.length < 3) return;
        const changed = repeat.diff.filter(bar => bar >= first && bar <= last);
        const original = [geo[indexOf(first) + distance][0], geo[indexOf(last) + distance][0]];
        let advice = isStart ? 'You know this already.' : '';
        if (changed.length) {
          const changedBars = text([changed[0], changed[changed.length - 1]]).toLowerCase();
          advice = `Only ${changedBars} ${changed.length > 1 ? 'change' : 'changes'}: look there.`;
        }
        line.insertAdjacentHTML('afterend', `<p class="same" data-a="${first}"><b>${text([first, last])}:</b>`
          + ` the same as ${text(original).toLowerCase()}. ${advice}</p>`);
      });
    });
  }

  /* Colour behind the bars that a tip or a drill is about */
  function addGlow(score) {
    const tips = View.on('sing') ? UI.songs().map(tip => [tip[0], tip[1], 'glow']) : [];
    const rubato = View.on('sing') ? UI.rubs().map(mark => [mark[0], mark[1], 'glow r']) : [];
    const drills = View.on('tech') ? UI.tech().map(drill => [...drill.b, 'glow t']) : [];
    [...tips, ...rubato, ...drills].forEach(([first, last, className]) => {
      Core.boxes(first, last).forEach(box => {
        const line = $(`.line[data-l="${box.page}-${box.sys}"]`, score);
        if (!line) return;
        line.insertAdjacentHTML('beforeend',
          `<div class="${className}" style="left:${box.x}%;width:${box.w}%"></div>`);
      });
    });
  }

  /* UI.written writes every kind of note. What is switched off is taken away again. */
  function removeSwitchedOff(score) {
    LAYERS.filter(layer => !View.on(layer.feature)).forEach(layer => {
      score.querySelectorAll(layer.notes).forEach(note => note.remove());
    });
    score.querySelectorAll('.under').forEach(under => {
      if (!under.firstElementChild) under.remove();
    });
  }

  function fill(score, notes) {
    const shown = View.on('spots') ? notes : { ...notes, spots: [] };
    if (View.on('words')) UI.taps(score);
    UI.marks(score, shown);
    if (View.on('chords')) UI.chords(score);
    UI.written(score, shown, true, true);
    removeSwitchedOff(score);
    if (View.on('same')) addRepeats(score);
    addGlow(score);
    if (View.on('chords')) score.insertAdjacentHTML('beforebegin', LEGEND);
  }

  /* ---- the page ---- */

  function mount(root) {
    root.innerHTML = '<div class="desk"><div class="bar"></div><section class="home" aria-label="Home" hidden></section>'
      + '<article class="paper"></article></div><div class="dock" hidden></div>';
    const paper = $('.paper', root);
    const dock = $('.dock', root);
    // the person's quick choice for each layer
    let lifted = { tech: 1, ...(Core.pref('layers2') || { spot: 1, sing: 1, chord: 0 }) };
    let isOld = false; // true when the page must be drawn again before it is shown

    const isVisible = layer => View.on(layer.feature) && !!lifted[layer.key];

    const closeKeys = () => {
      const keys = $('.keys', paper);
      if (keys) keys.remove();
    };

    /* Nothing to read under this line, but a layer that is off has something: say so */
    const offerHidden = (under, hidden) => {
      const line = under.previousElementSibling && under.previousElementSibling.closest('.line,.same');
      if (!line || line.hidden) return;
      const buttons = LAYERS.map(({ key, title }) => {
        const count = hidden.filter(note => layerOf(note).key == key).length;
        return count ? `<button data-on="${key}" class="${key}">${title}: ${count} note${count > 1 ? 's' : ''} here</button>` : '';
      });
      under.insertAdjacentHTML('beforebegin', `<div class="more">${buttons.join('')}</div>`);
    };

    const drawLayers = () => {
      LAYERS.forEach(layer => paper.classList.toggle(`no-${layer.key}`, !isVisible(layer)));
      paper.querySelectorAll('[data-layer]').forEach(button => {
        button.setAttribute('aria-pressed', !!lifted[button.dataset.layer]);
      });
      paper.querySelectorAll('.more').forEach(more => more.remove());
      paper.querySelectorAll('.under').forEach(under => {
        const here = [...under.querySelectorAll('.mn')].filter(note => !note.hidden);
        const hidden = here.filter(note => !isVisible(layerOf(note)));
        under.hidden = here.length == hidden.length;
        if (under.hidden && hidden.length) offerHidden(under, hidden);
      });
    };

    /* another part is shown: bars = [first, last], or null on the Start and Finish pages */
    const showBars = bars => {
      const buttons = $('.sheets', paper);
      if (buttons) buttons.hidden = !bars;
      closeKeys();
      paper.querySelectorAll('.same').forEach(remark => {
        remark.hidden = !!bars && (+remark.dataset.a < bars[0] || +remark.dataset.a > bars[1]);
      });
      drawLayers();
    };

    /* ---- drawing, and keeping the place ---- */

    /* Runs a change of the page. The music the person looks at stays where it is. */
    const hold = change => {
      if (!Core.song || Home.isOpen()) {
        change();
        return;
      }
      const place = pages.place();
      change();
      pages.restore(place);
    };

    const covered = UI.dock(dock, root, hold);
    const pages = UI.parted(root, paper, { fill, after: showBars, covered, extra: layerButtons });
    const markChosen = UI.wire(root);

    const drawPage = place => {
      isOld = false;
      UI.unexplain();
      pages.draw(place);
      if (View.on('words')) UI.link(paper);
      if (Core.notes()) drawLayers();
      markChosen();
    };

    UI.refresh = () => {
      if (!Core.song) return;
      // a hidden page cannot be measured: draw it when Home closes
      if (Home.isOpen()) {
        isOld = true;
        return;
      }
      const place = pages.place();
      drawPage(place);
      pages.restore(place);
    };

    const showSong = () => {
      dock.hidden = false;
      if (Home.isOpen()) {
        isOld = true;
        return;
      }
      drawPage();
      scrollTo(0, 0);
    };

    /* Rubato cannot be heard while its button is hidden. */
    const stopHiddenRubato = () => {
      if (Core.opt.rub && !View.on('sing')) Core.set('rub', false);
    };

    /* ---- taps ---- */

    const toggleLayer = button => {
      const { layer, on: wanted } = button.dataset;
      const key = layer || wanted;
      lifted = { ...lifted, [key]: wanted || !lifted[key] ? 1 : 0 };
      Core.pref('layers2', lifted);
      hold(drawLayers);
    };

    /* go to a drill of the open song */
    const showDrill = index => {
      const drill = UI.tech()[index];
      if (!drill) return;
      if (!View.on('tech')) View.set('tech', true);
      lifted = { ...lifted, tech: 1 };
      Core.pref('layers2', lifted);
      drawLayers();
      pages.goTo(drill.b[0]);
      const note = $(`.te[data-i="d${index}"]`, paper);
      if (!note) return;
      scrollTo(0, Math.max(0, scrollY + note.getBoundingClientRect().top - 260));
      $('[data-drill]', note).focus({ preventScroll: true });
    };

    UI.openDrill = skill => showDrill(UI.tech().findIndex(drill => drill.skill == skill));

    const openEasierSong = async ({ song, skill }) => {
      await Core.open(song);
      UI.openDrill(skill);
    };

    paper.addEventListener('click', event => {
      const layerButton = event.target.closest('[data-layer],[data-on]');
      if (layerButton) {
        toggleLayer(layerButton);
        return;
      }
      const drillButton = event.target.closest('[data-tech],[data-song]');
      if (drillButton) {
        event.stopPropagation();
        if (drillButton.dataset.tech) showDrill(+drillButton.dataset.tech);
        else openEasierSong(drillButton.dataset);
        return;
      }
      const chord = event.target.closest('.line .chord');
      if (chord) {
        event.stopPropagation();
        UI.keys(chord);
      } else if (!event.target.closest('.keys')) {
        closeKeys();
      }
    }, true);

    // Home comes first, because it must be out of the way before a song is drawn.
    Home.mount($('.home', root), root, () => {
      if (isOld) drawPage();
    });
    UI.top($('.bar', root));
    on('song', showSong);
    on('view', () => {
      stopHiddenRubato();
      UI.refresh();
    });
    on('options', stopHiddenRubato);
    if (Core.song) showSong();
  }

  DESIGNS.push({ id: 'layers', name: 'Layers', mount });
})();
