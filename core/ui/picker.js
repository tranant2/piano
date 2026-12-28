/* TOP ROW: Home, the menu with every piece, what you are learning, your own pages, and settings. */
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

  /* The editor is its own file. This is the only place that asks for it. */
  const editor = () => window.Editor || null;

  /* Notes can only stand beside a score whose bars are known. */
  function canEdit(id) {
    const record = Core.userSong(id);
    return !!(editor() && record && record.data && record.data.geo);
  }

  const makePage = () => editor().start();

  const stopEditing = () => {
    if (editor()) editor().stop();
  };

  async function editPage(id) {
    await Home.openSong(id);
    editor().edit(id);
  }

  const TOP_ACTIONS = {
    home: () => Home.open(),
    make: makePage,
    edit: () => editPage(Core.song.id),
    settings: () => Settings.open(),
  };

  /* the top row: Home, a plain menu with every piece, the learn buttons, own pages, and settings */
  function top(el) {
    el.classList.add('topbar');
    el.innerHTML = '<button data-top="home">Home</button>'
      + '<select aria-label="Choose a piece"></select><div class="lrn"></div>'
      + (editor() ? '<button data-top="make">Make your own page</button>' : '')
      + '<button data-top="edit" hidden>Edit page</button>'
      + '<button data-top="settings" aria-haspopup="dialog">Settings</button>';
    const select = $('select', el);
    const learnBox = $('.lrn', el);
    const editButton = $('[data-top=edit]', el);
    const homeButton = $('[data-top=home]', el);

    const draw = () => {
      const song = Home.isOpen() ? null : Core.song;
      // On Home no piece is chosen, so that every piece in the menu can be opened, also the last one.
      select.innerHTML = (song ? '' : '<option value="">Choose a piece</option>') + menuOptions();
      select.value = song ? song.id : '';
      learnBox.hidden = !song;
      editButton.hidden = !song || !canEdit(song.id);
      if (song) homeButton.removeAttribute('aria-current');
      else homeButton.setAttribute('aria-current', 'page');
    };

    select.onchange = () => {
      if (select.value) Core.open(select.value);
    };
    el.addEventListener('click', event => {
      const button = event.target.closest('[data-top]');
      if (!button) return;
      // Safari does not do this by itself, and a dialog gives the keyboard back to this button
      button.focus();
      TOP_ACTIONS[button.dataset.top]();
    });
    on('opening', showOpening);
    on('error', hideOpening);
    // Wait for the new score to be painted before the message goes away.
    on('song', () => requestAnimationFrame(hideOpening));
    on('list', draw);
    on('song', draw);
    on('home', draw);
    draw();
    UI.learn(learnBox);
  }

  /* "Learning", with the ticks of the checklist when there is one to see. */
  function learningText(song, notes) {
    const items = notes && View.on('ready') ? notes.ready : [];
    if (!items.length) return 'Learning';
    const ticked = items.filter((_, i) => Core.checked(song.id, `r${i}`)).length;
    return `Learning, ${ticked} of ${items.length} ready`;
  }

  function learnButtons(song, notes) {
    const status = Core.status(song.id);
    let html = '';
    if (status != 'done') {
      const text = status == 'learn' ? learningText(song, notes) : 'Learn this';
      html += `<button data-k="want" aria-pressed="${status == 'learn'}">${text}</button>`;
    }
    if (status) {
      const text = status == 'done' ? 'Learned' : 'Mark as learned';
      html += `<button data-k="done" aria-pressed="${status == 'done'}">${text}</button>`;
    }
    if (song.user) html += '<button data-k="del">Remove song</button>';
    return html;
  }

  /* A song can hold somebody's own learning page, and removing it cannot be undone. */
  function removeSong() {
    const {id, t} = Core.song;
    if (confirm(`Remove “${t}” and its learning page from this browser? This cannot be undone.`)) Core.removeFile(id);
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
      if (button.dataset.k == 'del') removeSong();
      else Core.mark(Core.song.id, button.dataset.k);
    };
    on('list', draw);
    on('song', draw);
    on('check', draw);
    on('view', draw);
    draw();
  }

  Object.assign(UI, { top, learn, canEdit, makePage, editPage, stopEditing, hasEditor: () => !!editor() });
})();
