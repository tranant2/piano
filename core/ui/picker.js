/* TOP ROW: the menu with every piece, and the buttons that say what you are learning. */
(() => {
  const { $, esc, on } = Core;

  const option = song => `<option value="${esc(song.id)}">${esc(song.t)}, ${esc(song.by)}</option>`;

  const optionGroup = (label, songs) =>
    songs.length ? `<optgroup label="${label}">${songs.map(option).join('')}</optgroup>` : '';

  // Classical first, then fun, each from easy to hard.
  function stageGroups(songs) {
    const level = song => song.lv || song.st;
    const groups = [];
    for (const [tab, name] of [['c', 'Classical'], ['f', 'Fun']]) {
      for (let stage = 1; stage <= 6; stage++) {
        const label = `${name}, stage ${stage}${stage == 6 ? ': your goal' : ''}`;
        const ofStage = songs.filter(song => song.tab == tab && !song.user && song.st == stage);
        groups.push(optionGroup(label, ofStage.sort((a, b) => level(a) - level(b))));
      }
    }
    return groups.join('');
  }

  function menuOptions() {
    const songs = Core.all();
    const withStatus = status => songs.filter(song => Core.status(song.id) == status);
    const others = withStatus('');
    return optionGroup('My songs: learning', withStatus('learn'))
      + optionGroup('My songs: learned', withStatus('done'))
      + stageGroups(others)
      + optionGroup('Added by you', others.filter(song => song.user));
  }

  function showOpening(song) {
    let message = $('#opening');
    if (!message) {
      message = document.createElement('p');
      message.id = 'opening';
      message.setAttribute('role', 'status');
      $('#app').append(message);
    }
    message.textContent = `Opening ${song.t}`;
    document.body.classList.add('busy');
  }

  function hideOpening() {
    document.body.classList.remove('busy');
    const message = $('#opening');
    if (message) message.remove();
  }

  /* the top row: a plain menu with every piece, and the learn buttons */
  function top(el) {
    el.classList.add('topbar');
    el.innerHTML = '<select aria-label="Choose a piece"></select><div class="lrn"></div>';
    const select = $('select', el);
    const draw = () => {
      select.innerHTML = menuOptions();
      if (Core.song) select.value = Core.song.id;
    };
    select.onchange = () => Core.open(select.value);
    on('opening', showOpening);
    // Wait for the new score to be painted before the message goes away.
    on('song', () => requestAnimationFrame(hideOpening));
    on('list', draw);
    on('song', draw);
    draw();
    UI.learn($('.lrn', el));
  }

  function learnButtons(song, notes) {
    const status = Core.status(song.id);
    let html = '';
    if (status != 'done') {
      let text = 'Learn this';
      if (status == 'learn') {
        text = 'Learning';
        if (notes) {
          const ticked = notes.ready.filter((_, i) => Core.checked(song.id, `r${i}`)).length;
          text += `, ${ticked} of ${notes.ready.length} ready`;
        }
      }
      html += `<button data-k="want" aria-pressed="${status == 'learn'}">${text}</button>`;
    }
    if (status) {
      const text = status == 'done' ? 'Learned' : 'Mark as learned';
      html += `<button data-k="done" aria-pressed="${status == 'done'}">${text}</button>`;
    }
    if (song.user) html += '<button data-k="del">Remove song</button>';
    return html;
  }

  /* the learn buttons */
  function learn(el) {
    const draw = () => {
      if (Core.song) el.innerHTML = learnButtons(Core.song, Core.notes());
    };
    el.classList.add('learn');
    el.onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.k == 'del') Core.removeFile(Core.song.id);
      else Core.mark(Core.song.id, button.dataset.k);
    };
    on('list', draw);
    on('song', draw);
    on('check', draw);
    draw();
  }

  Object.assign(UI, { top, learn });
})();
