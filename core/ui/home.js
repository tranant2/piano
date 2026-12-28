/* HOME: what the app is for, the road to Howl's, the ten habits, common techniques, and the person's own music.
   Home is a page of its own beside the song page. Only one of the two is shown. */
(() => {
  const { $, esc, on } = Core;

  const GOAL = 'Merry-Go-Round of Life';
  const GOAL_FILM = 'Howl\'s Moving Castle';
  const STAGES = [1, 2, 3, 4, 5];

  let root = null; // holds Home and the song page
  let home = null;
  let onClose = null;
  let isShown = false;
  let songScroll = 0; // where the song page stood when Home was opened
  let wanted = ''; // 'home', or the id of the last song that someone asked for
  const unfolded = { habits: false, skills: false };

  const level = song => song.lv || song.st || 9;
  const easyFirst = (a, b) => level(a) - level(b);
  const isKnown = id => Core.all().some(song => song.id == id);
  const shortTitle = song => song.t.split(',')[0];

  /* ---- the top: what this is, and one button to go on ---- */

  /* The road without own songs and without the goal */
  const roadSongs = () => Core.all().filter(song => !song.user && STAGES.includes(song.st)).sort(easyFirst);

  function mainButton() {
    const last = Core.all().find(song => song.id == Core.last);
    const song = last || roadSongs()[0];
    return `<button class="main" data-open="${esc(song.id)}">`
      + `<b>${last ? 'Continue' : 'Start with the first piece'}</b><span>${esc(song.t)}, ${esc(song.by)}</span></button>`;
  }

  const intro = () => '<header class="intro"><h1 tabindex="-1">The road to Howl\'s</h1>'
    + '<p>This app shows piano scores with a teacher\'s notes beside the music, and plays any bars you choose, '
    + `as slowly as you like. The goal is to play ${GOAL} from ${GOAL_FILM} one day.</p>`
    + `<div class="start">${mainButton()}</div></header>`;

  /* ---- the road ---- */

  function statusText(id) {
    const status = Core.status(id);
    if (status == 'done') return '<em class="done">✓ Learned</em>';
    return status == 'learn' ? '<em>Learning</em>' : '';
  }

  function roadSong(song) {
    const story = window.STORY[song.id];
    const help = story && story.howl ? `<p>${esc(story.howl)}</p>` : '';
    return `<li><button data-open="${esc(song.id)}"><b>${esc(song.t)}</b><small>${esc(song.by)}</small></button>`
      + `${statusText(song.id)}${help}</li>`;
  }

  function roadStage(stage) {
    const songs = roadSongs().filter(song => song.st == stage);
    if (!songs.length) return '';
    return `<li class="stage"><h3><span>Stage </span><i>${stage}</i></h3><ul>${songs.map(roadSong).join('')}</ul></li>`;
  }

  /* The score of the goal is bought music, so the public copy can only name it. */
  function roadGoal() {
    const goal = Core.HAS && Core.all().find(song => song.goal);
    const name = goal
      ? `<button data-open="${esc(goal.id)}"><b>${esc(goal.t)}</b><small>${esc(goal.by)}</small></button>${statusText(goal.id)}`
      : `<div class="name"><b>${GOAL}</b><small>${GOAL_FILM}, arr. Animenz</small></div>`
        + '<p>The score is not part of this copy of the app.</p>';
    return `<li class="stage goal"><h3><i aria-hidden="true">★</i><span>The goal</span></h3><ul><li>${name}</li></ul></li>`;
  }

  const road = () => '<section class="road"><h2>The road</h2>'
    + '<p class="lead">From easy to hard. Under each piece you see what it gives you for the goal. '
    + `The sections, such as C or F, are parts of ${GOAL}.</p>`
    + `<ol>${STAGES.map(roadStage).join('')}${roadGoal()}</ol></section>`;

  /* ---- the ten habits ---- */

  const KIND = { r: 'Study', t: 'Teaching tradition', o: 'Opinion' };

  function habit([title, text, kind, source, url]) {
    const from = url ? `${KIND[kind]}: ${UI.sourceLink(url, source)}` : KIND[kind];
    return `<li><b>${esc(title)}</b><p>${esc(text)}</p><small>${from}</small></li>`;
  }

  const fold = (name, title, lead, body) =>
    `<details class="fold" data-fold="${name}" ${unfolded[name] ? 'open' : ''}>`
    + `<summary><h2>${title}</h2><span>${lead}</span></summary>${body}</details>`;

  function habits() {
    const general = window.GENERAL;
    const group = ({ t: title, items }) =>
      `<section><h3>${esc(title)}</h3><ul>${items.map(habit).join('')}</ul></section>`;
    return fold('habits', 'Ten habits for every piece', esc(general.lead),
      `<div class="habit-groups">${general.groups.map(group).join('')}</div><p class="small">${esc(general.about)}</p>`);
  }

  /* ---- common techniques ---- */

  const drillsOf = song => (window.TECH || {})[song.id] || [];

  function skillCard(skill) {
    const [name, explanation] = window.SKILLS[skill];
    const songs = Core.all()
      .filter(song => drillsOf(song).some(drill => drill.skill == skill))
      .sort(easyFirst);
    const links = songs.map(song =>
      `<li><button data-open="${esc(song.id)}" data-skill="${esc(skill)}">${esc(shortTitle(song))}</button></li>`);
    const pieces = links.length
      ? `<ul aria-label="Pieces that train this">${links.join('')}</ul>`
      : '<small>No drill for this yet.</small>';
    return `<li class="skill">${UI.motion(skill)}<div><h3>${esc(name)}</h3><p>${esc(explanation)}</p></div>${pieces}</li>`;
  }

  function skills() {
    const switchesOn = View.on('tech') ? '' : ' This also switches Technique on in the settings.';
    return fold('skills', 'Common techniques', 'What the hand does, and the pieces that train it.',
      `<p class="lead">Tap a piece to open it at that drill.${switchesOn}</p>`
      + `<ul class="skill-list">${Object.keys(window.SKILLS).map(skillCard).join('')}</ul>`);
  }

  /* ---- own music ---- */

  function ownSong(song) {
    const edit = UI.canEdit(song.id)
      ? `<button class="edit" data-edit="${esc(song.id)}" aria-label="Edit the page of ${esc(song.t)}">Edit page</button>`
      : '';
    return `<li><button data-open="${esc(song.id)}"><b>${esc(song.t)}</b><small>${esc(song.by)}</small></button>`
      + `${statusText(song.id)}${edit}</li>`;
  }

  function ownMusic() {
    const songs = Core.all().filter(song => song.user);
    const maker = UI.hasEditor()
      ? '<p class="lead">Import a MusicXML file from MuseScore or another notation program. '
        + 'The app draws the score, and you write the notes beside it.</p>'
        + '<button class="make" data-make>Make your own page</button>'
      : '';
    return '<section class="own-music"><h2>Your own music</h2>'
      + maker
      + UI.midiBox()
      + '<p class="small">A MIDI file can be played and slowed down, but it gets no notes, because it does not say where the bars are.</p>'
      + (songs.length ? `<ul class="own-songs">${songs.map(ownSong).join('')}</ul>` : '')
      + '</section>';
  }

  /* ---- showing it ---- */

  function draw() {
    home.innerHTML = intro() + road() + habits() + skills() + ownMusic();
    home.querySelectorAll('[data-fold]').forEach(details => {
      details.ontoggle = () => {
        unfolded[details.dataset.fold] = details.open;
      };
    });
  }

  function show(value) {
    isShown = value;
    root.classList.toggle('at-home', value);
    home.hidden = !value;
    Core.emit('home', value);
  }

  /* section: 'habits' or 'skills' unfolds that part and goes there */
  function open(section) {
    UI.stopEditing();
    if (!isShown) songScroll = scrollY;
    wanted = 'home';
    Core.stop();
    UI.unexplain();
    if (section in unfolded) unfolded[section] = true;
    draw();
    show(true);
    remember({ home: true });
    const part = $(`[data-fold="${section}"]`, home);
    if (part) {
      part.scrollIntoView();
      $('summary', part).focus({ preventScroll: true });
    } else {
      scrollTo(0, 0);
      $('h1', home).focus({ preventScroll: true });
    }
  }

  /* Back to the song that is already open, at the same place */
  function close() {
    if (!isShown) return;
    wanted = Core.song.id;
    show(false);
    onClose();
    scrollTo(0, songScroll);
    remember({ song: Core.song.id });
  }

  /* Shows the page of a song, also when it is already open behind Home */
  const openSong = id => {
    if (Core.song && Core.song.id == id) {
      close();
      return Promise.resolve();
    }
    return Core.open(id);
  };

  /* The page changed completely, so the keyboard and the screen reader go to its title. */
  function focusTitle() {
    const title = $('.paper h1', root);
    if (!title || isShown) return;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }

  async function handleClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const { open: id, skill, edit } = button.dataset;
    if ('make' in button.dataset) UI.makePage();
    else if (edit) UI.editPage(edit);
    else if (id) {
      await openSong(id);
      if (skill && Core.song.id == id) UI.openDrill(skill);
      else focusTitle();
    }
  }

  /* ---- the back button of the browser ---- */

  let isFirst = true;

  /* Writes the page that is shown now into the history. The address stays the same, so this also works from disk.
     After a step back or forward it is already there. */
  function remember(place) {
    const now = history.state || {};
    const isThere = place.home ? now.home : now.song === place.song;
    try {
      if (isFirst) history.replaceState(place, '');
      else if (!isThere) history.pushState(place, '');
      history.scrollRestoration = 'manual';
    } catch (e) {
      // some browsers refuse this for files on disk: then the Home button is the way back
    }
    isFirst = false;
  }

  addEventListener('popstate', event => {
    const place = event.state;
    if (!place || !root) return;
    if (!Editor.mayClose()) {
      // the browser has already gone back, so come here again
      history.pushState(isShown ? { home: true } : { song: Core.song.id }, '');
      return;
    }
    if (place.song && isKnown(place.song)) {
      openSong(place.song);
      return;
    }
    // a song that was removed: its place in the history becomes Home, or Back would stop here
    if (place.song) history.replaceState({ home: true }, '');
    if (place.home || place.song) open();
  });

  /* ---- the frame ---- */

  /* el = the empty element for Home; frame gets the class "at-home"; closed() runs when the song page is back */
  function mount(el, frame, closed) {
    home = el;
    root = frame;
    onClose = closed;
    isShown = false;
    home.hidden = true;
    home.onclick = handleClick;
    on('opening', song => {
      wanted = song.id;
    });
    // This runs before the song page is drawn, because Home is mounted first: hidden pages cannot be measured.
    on('song', song => {
      // the person went Home while the song was still loading
      if (wanted == 'home') {
        if (isShown) draw();
        return;
      }
      if (isShown) show(false);
      remember({ song: song.id });
    });
    ['list', 'check', 'view'].forEach(event => on(event, () => {
      if (isShown) draw();
    }));
  }

  // While Home is open the space bar scrolls, and does not play the song behind it.
  addEventListener('keydown', event => {
    if (isShown && event.code == 'Space') event.stopPropagation();
  }, true);

  window.Home = { open, openSong, mount, isOpen: () => isShown };
})();
