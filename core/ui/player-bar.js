/* PLAY BAR: Play, speed, hands, bars, repeat, rubato, whole piece. */
(() => {
  const { $, esc, on } = Core;

  const PLAYER_HTML = [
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
  ].join('');

  const ACTIONS = {
    go: () => Core.toggle(),
    whole: () => Core.whole(),
    loop: () => Core.set('loop', !Core.opt.loop),
    rub: () => Core.set('rub', !Core.opt.rub),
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

  function player(el) {
    el.classList.add('player');
    el.innerHTML = PLAYER_HTML;
    const playButton = $('.go', el);
    const speedInput = $('.spd input', el);
    const speedOutput = $('output', el);
    const barsBox = $('.from', el);
    const [fromInput, toInput] = barsBox.querySelectorAll('input');
    const repeatButton = $('.rep', el);
    const barNow = $('.at', el);
    const rubatoButton = $('.rub', el);
    const wholeButton = $('.all', el);

    const draw = () => {
      const { opt, song, piece } = Core;
      if (!piece) return;
      speedInput.value = opt.speed;
      speedOutput.innerHTML = speedText(opt.speed, song);
      el.querySelectorAll('[data-h]').forEach(button => {
        button.setAttribute('aria-pressed', button.dataset.h == opt.hand);
      });
      repeatButton.setAttribute('aria-pressed', opt.loop);
      rubatoButton.hidden = !Core.bends().length;
      rubatoButton.setAttribute('aria-pressed', !!opt.rub);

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
      wholeButton.hidden = piece.a == piece.all[0] && piece.b == piece.all[1];
    };

    el.onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.h) Core.set('hand', button.dataset.h);
      else ACTIONS[button.dataset.a]();
    };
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
    draw();
  }

  Object.assign(UI, { player });
})();
