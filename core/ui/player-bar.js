/* PLAY BAR: Play, speed, hands, bars, repeat, rubato, whole piece, and how much to show.
   It stands at the bottom or at the side, or it is hidden and leaves two round buttons in a corner.
   "More" holds the place of the bar, and on small screens also what has no room in the bar. */
(() => {
  const { $, esc, on } = Core;

  const pressButtons = (key, list) =>
    list.map(({ name, title }) => `<button data-${key}="${name}">${title}</button>`).join('');

  const modeSwitch = () =>
    `<div class="modes" role="group" aria-label="How much to show">${pressButtons('mode', View.modes)}</div>`;

  /* Rubato, Whole piece and the modes are also in the bar itself. The style sheet shows them in one place. */
  const moreMenu = () => '<div class="more-menu" id="more-menu" role="group" aria-label="More" hidden>'
    + '<div class="extra"><button class="rub" data-a="rub">Rubato</button>'
    + '<button class="all" data-a="whole">Whole piece</button></div>'
    + `<p class="menu-title modes-title">Show</p>${modeSwitch()}`
    + '<p class="menu-title">Play bar</p>'
    + `<div class="places" role="group" aria-label="Place of the play bar">${pressButtons('place', View.places)}</div>`
    + '<button class="all-settings" data-a="settings" aria-haspopup="dialog">All settings</button></div>';

  const playerHtml = () => [
    '<button class="go" data-a="go">Play</button>',
    '<label class="spd"><span>Speed</span>',
    '<input type="range" min="30" max="110" step="5" aria-label="Speed"><output></output></label>',
    '<div class="hands" role="group" aria-label="Hands">',
    '<button data-h="1">Left</button><button data-h="b">Both</button><button data-h="0">Right</button></div>',
    '<div class="from"><span>Bars</span><input type="number" inputmode="numeric" min="1" aria-label="From bar">',
    '<span>to</span><input type="number" inputmode="numeric" min="1" aria-label="To bar"></div>',
    '<button class="rep" data-a="loop">Repeat</button>',
    '<b class="at" aria-live="off"></b>',
    '<button class="rub" data-a="rub">Rubato</button>',
    '<button class="all" data-a="whole">Whole<span> piece</span></button>',
    modeSwitch(),
    '<button class="more-button" data-a="more" aria-expanded="false" aria-controls="more-menu">More</button>',
    moreMenu(),
  ].join('');

  const PLAY_ICON = '<svg class="play-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4L20 12L7 20Z"/></svg>';
  const PAUSE_ICON = '<svg class="pause-icon" viewBox="0 0 24 24" aria-hidden="true">'
    + '<path d="M6 4H10V20H6ZM14 4H18V20H14Z"/></svg>';
  const BAR_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16H21V21H3ZM12 3L17 9H7ZM11 8H13V13H11Z"/></svg>';

  /* what is left when the bar is hidden */
  const MINI_HTML = `<button class="mini-show" aria-label="Show the play bar" title="Show the play bar">${BAR_ICON}</button>`
    + `<button class="mini-play" aria-label="Play">${PLAY_ICON}${PAUSE_ICON}</button>`;

  const ACTIONS = {
    go: () => Core.toggle(),
    whole: () => Core.whole(),
    loop: () => Core.set('loop', !Core.opt.loop),
    rub: () => Core.set('rub', !Core.opt.rub),
    settings: () => Settings.open(),
  };

  function speedText(speed, song) {
    const beats = Math.round(song.bpm * speed / 100);
    return `${speed}%` + (song.bpm ? `<span> (${esc(song.unit)} = ${beats})</span>` : '');
  }

  // Plays the bars typed into the two boxes. A wrong order is repaired by moving the other box.
  function chooseBars(fromInput, toInput, changed) {
    const lastBar = +changed.max;
    const fit = value => Math.min(lastBar, Math.max(1, Math.round(+value) || 1));
    let from = fit(fromInput.value);
    let to = fit(toInput.value);
    if (from > to) {
      if (changed === fromInput) to = from;
      else from = to;
    }
    // Some scores skip bar numbers. Without any bar in the range, play to the end.
    if (!Core.piece.geo.some(bar => bar[0] >= from && bar[0] <= to)) to = lastBar;
    const isWholePiece = from <= 1 && to == lastBar;
    Core.set('hand', 'b');
    Core.bars(from, to, !isWholePiece);
  }

  function player(el, root) {
    el.classList.add('player');
    el.innerHTML = playerHtml();
    const playButton = $('.go', el);
    const speedInput = $('.spd input', el);
    const speedOutput = $('output', el);
    const barsBox = $('.from', el);
    const [fromInput, toInput] = barsBox.querySelectorAll('input');
    const repeatButton = $('.rep', el);
    const barNow = $('.at', el);
    const rubatoButtons = el.querySelectorAll('.rub');
    const wholeButtons = el.querySelectorAll('.all');
    const menu = $('.more-menu', el);
    const moreButton = $('.more-button', el);

    /* At the side there is room for everything, so there the menu is a normal part of the bar. */
    const showMenu = open => {
      menu.hidden = !open && barPlace() != 'side';
      moreButton.setAttribute('aria-expanded', !menu.hidden);
    };

    const press = (key, value) => el.querySelectorAll(`[data-${key}]`).forEach(button => {
      button.setAttribute('aria-pressed', button.dataset[key] == value);
    });

    const drawView = () => {
      press('mode', View.mode());
      press('place', barPlace());
      showMenu(!menu.hidden);
    };

    const draw = () => {
      const { opt, song, piece } = Core;
      if (!piece) return;
      speedInput.value = opt.speed;
      speedOutput.innerHTML = speedText(opt.speed, song);
      press('h', opt.hand);
      repeatButton.setAttribute('aria-pressed', opt.loop);
      // Rubato belongs to "Make it sing". When that is off it cannot be heard either, see designs/layers.js.
      const hasRubato = View.on('sing') && Core.bends().length > 0;
      rubatoButtons.forEach(button => {
        button.hidden = !hasRubato;
        button.setAttribute('aria-pressed', !!opt.rub);
      });

      // Pieces without known bars have no range to choose.
      const range = Core.range();
      barsBox.hidden = !range;
      barNow.hidden = !range;
      if (range) {
        const lastBar = piece.geo[piece.geo.length - 1][0];
        [fromInput, toInput].forEach((input, i) => {
          input.value = range[i];
          input.max = lastBar;
        });
      }
      const isWhole = piece.a == piece.all[0] && piece.b == piece.all[1];
      wholeButtons.forEach(button => {
        button.hidden = isWhole;
      });
    };

    el.onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      const { h: hand, mode, place, a: action } = button.dataset;
      if (action == 'more') {
        // Safari does not give the keyboard to a button that is clicked
        moreButton.focus();
        showMenu(menu.hidden);
        return;
      }
      if (hand) Core.set('hand', hand);
      else if (mode) View.setMode(mode);
      else if (place) {
        button.focus(); // Safari does not, and then the keyboard would be lost when the bar moves
        View.setBar(place);
      }
      else {
        // the button in the menu goes away, and the dialog gives the keyboard back to the one that stays
        if (action == 'settings' && barPlace() != 'side') moreButton.focus();
        ACTIONS[action]();
      }
      if (menu.contains(button)) showMenu(false);
    };
    el.addEventListener('keydown', event => {
      if (event.key != 'Escape' || menu.hidden || barPlace() == 'side') return;
      showMenu(false);
      moreButton.focus();
    });
    // The menu closes when the person goes on somewhere else, by a tap or with the keyboard.
    ['pointerdown', 'focusin'].forEach(type => root.addEventListener(type, event => {
      if (!menu.contains(event.target) && event.target != moreButton) showMenu(false);
    }));
    speedInput.oninput = () => Core.set('speed', +speedInput.value);
    [fromInput, toInput].forEach(input => {
      input.onchange = () => chooseBars(fromInput, toInput, input);
    });

    on('tick', time => {
      const bar = Core.playing && Core.barAt(time);
      barNow.textContent = bar ? `Bar ${bar[0]}` : '';
    });
    on('play', state => {
      if (state == 'off') barNow.textContent = '';
      playButton.textContent = { on: 'Pause', loading: 'Loading' }[state] || 'Play';
      playButton.classList.toggle('on', state == 'on');
    });
    on('options', draw);
    on('region', draw);
    on('song', draw);
    on('view', draw);
    on('view', drawView);
    draw();
    drawView();
  }

  /* ---- the place of the bar ---- */

  const narrowScreen = matchMedia('(max-width: 899px)');

  /* Where the bar really stands: a narrow screen has no room beside the score. */
  function barPlace() {
    const place = View.bar();
    return place == 'side' && narrowScreen.matches ? 'bottom' : place;
  }

  function miniButtons(el) {
    el.classList.add('mini');
    el.innerHTML = MINI_HTML;
    const play = $('.mini-play', el);
    play.onclick = () => Core.toggle();
    const show = $('.mini-show', el);
    show.onclick = () => {
      show.focus();
      View.setBar('bottom');
    };
    on('play', state => {
      play.classList.toggle('on', state != 'off');
      play.setAttribute('aria-label', state == 'off' ? 'Play' : 'Pause');
    });
  }

  /* When the button that was used goes away, the keyboard goes to the bar or the round buttons. */
  function focusAfterMove(dock, hadFocus) {
    if (!hadFocus || dock.contains(document.activeElement) && document.activeElement.offsetParent) return;
    const next = barPlace() == 'hide' ? $('.mini-play', dock) : $('.more-button', dock);
    if (next.offsetParent) next.focus({ preventScroll: true });
    else $('.go', dock).focus({ preventScroll: true });
  }

  /* How many pixels at the bottom of the window are hidden from this score, by the bar or by the editor's toolbar.
     It is measured, because both grow on small screens, and the round buttons often stand beside the score. */
  function covered(score) {
    const scoreBox = score.getBoundingClientRect();
    const boxes = [...document.querySelectorAll('.dock .player,.dock .player .at,.dock .mini,#ed-bar')]
      .map(el => el.getBoundingClientRect())
      .filter(box => box.width && box.height && box.right > scoreBox.left && box.left < scoreBox.right);
    return boxes.length ? innerHeight - Math.min(...boxes.map(box => box.top)) : 0;
  }

  /* The editor's toolbar stands at the bottom by itself when the bar is not there.
     Its height goes to the style sheet, so that the round buttons and the side bar end above it. */
  function makeRoomForToolbar(root) {
    const observer = new ResizeObserver(() => {
      const toolbar = $('#ed-bar.alone');
      root.style.setProperty('--toolbar', `${toolbar ? toolbar.offsetHeight : 0}px`);
    });
    const watch = () => {
      observer.disconnect();
      observer.observe($('#ed-bar') || root);
    };
    // The editor opens and moves its toolbar right after the event.
    on('view', () => requestAnimationFrame(watch));
  }

  /* The play bar in every place. Returns
     layout() puts the bar where View wants it; covered(score) says how much of a score is hidden below. */
  function dock(el, root) {
    el.innerHTML = '<div class="pl"></div><div class="mini-box"></div>';
    miniButtons($('.mini-box', el));
    const layout = () => {
      const place = barPlace();
      if (root.dataset.bar == place) return;
      const hadFocus = el.contains(document.activeElement);
      root.dataset.bar = place;
      focusAfterMove(el, hadFocus);
    };
    layout();
    player($('.pl', el), root);
    makeRoomForToolbar(root);
    // an assignment, so that only the page shown now listens
    narrowScreen.onchange = () => Core.emit('view');
    return { layout, covered };
  }

  Object.assign(UI, { dock });
})();
