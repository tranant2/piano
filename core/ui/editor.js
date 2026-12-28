/* EDITOR: people make a learning page for their own sheet music, and change it.
   Editor.start() makes a page from a file, Editor.edit(id) turns on edit mode, Editor.stop() leaves it.
   This file holds what is being edited, saves it and draws it again. It loads first; the other files add to window.Editor:
   editor-rules.js    changes to a page object, without any looks
   editor-dialog.js   dialogs and form fields
   editor-toolbar.js  the toolbar
   editor-bars.js     choosing bars, and moving notes to the other hand
   editor-notes.js    the forms for hard spots, tips, drills, parts and page details
   editor-share.js    copy for AI, paste a page, save a copy
   editor-start.js    make a page from a file */
(() => {
  const { $ } = Core;
  const AI_LINE = 'Written with AI help. Check it against the score.';

  /* ---- what other files of the app do for the editor ---- */

  function refreshPage() {
    if (UI.refresh) return UI.refresh();
    return Core.emit('song', Core.song);
  }

  function setEditingView(isOn) {
    if (window.View) View.editing(isOn);
  }

  const canHavePage = id => {
    const record = Core.userSong(id);
    return !!(record && record.data && record.data.geo);
  };

  /* ---- edit mode on and off ---- */

  async function edit(id) {
    stop();
    if (!canHavePage(id)) {
      Core.emit('error', 'Only your own songs with bars can have a page. Import the song as MusicXML first.');
      return;
    }
    const opener = document.activeElement;
    if (!Core.song || Core.song.id !== id) await Core.open(id);
    // the score did not load, or another song was chosen in the meantime
    if (!Core.song || Core.song.id !== id || !Core.piece.geo) return;

    Core.stop();
    const { t, by } = Core.userSong(id);
    const { geo } = Core.piece;
    Editor.session = {
      id,
      t,
      by,
      page: Editor.rules.complete(Pages.get(id)),
      lastBar: geo[geo.length - 1][0],
      chosen: null, // [first bar, last bar]
      waiting: false, // the first bar is tapped, the last one not yet
      hands: false, // true while notes move to the other hand
      message: '', // what was done last
      undo: null, // how the page was before that
      saving: 0, // how many saves are on their way
      problem: '', // why the last save failed
      quiet: false, // true while the editor itself changes what will be played
      opener,
    };
    document.body.classList.add('editing');
    setEditingView(true);
    Editor.openToolbar();
    showMusic();
    decorate();
  }

  /* Bars can only be chosen where the music is, not on the Start page. */
  function showMusic() {
    const music = $('.pmusic');
    const firstPart = $('.map [data-go="0"]');
    if (music && music.hidden && firstPart) firstPart.click();
  }

  function stop() {
    const { session } = Editor;
    if (!session) return;
    Editor.session = null;
    document.body.classList.remove('editing');
    Editor.closeDialog();
    Editor.closeToolbar();
    Editor.clearScore();
    document.querySelectorAll('.ed-note').forEach(buttons => buttons.remove());
    if (session.problem) tellNotSaved(session);
    setEditingView(false);
    if (session.opener && session.opener.isConnected) session.opener.focus({ preventScroll: true });
  }

  /* ---- saving ---- */

  function reasonFor(error) {
    if (error && error.name === 'QuotaExceededError') return 'Not saved: this browser has no room left.';
    if (error && error.name === 'ChangedElsewhere') {
      return 'Not saved: this song was changed or removed in another tab. Reload this page to go on.';
    }
    return 'Not saved: this browser did not keep the change.';
  }

  function tellNotSaved(session) {
    Core.emit('error', `The last change to “${session.t}” is not saved. It will be gone after a reload.`);
  }

  /* Waits for one save. It never rejects: the toolbar says what went wrong, and Try again saves everything.
     Core.store keeps the saves in order. */
  async function save(session, saved) {
    session.saving++;
    Editor.drawToolbar();
    try {
      await saved;
      session.problem = '';
    } catch (error) {
      session.problem = reasonFor(error);
    }
    session.saving--;
    // the person has already left, so there is no toolbar to say it
    if (session.problem && Editor.session !== session) tellNotSaved(session);
    Editor.drawToolbar();
  }

  /* Pages.save stores the whole record, so this also saves a title or a hand that failed before. */
  const savePage = session => save(session, Pages.save(session.id, session.page));

  const retry = () => savePage(Editor.session);

  const snapshot = ({ page, t, by }) => ({ page, t, by });

  /* Shows and saves another state of the page: {page, t, by}. ticked = the lines of the checklist that are ticked */
  async function apply(session, next, ticked = tickedLines(session)) {
    const isNewTitle = next.t !== session.t || next.by !== session.by;
    setTicks(session, next.page.ready, ticked);
    Object.assign(session, next);
    if (isNewTitle) {
      // savePage stores the same record right after this, and reports it when saving fails
      Core.updateSong(session.id, { ...Core.userSong(session.id), t: next.t, by: next.by }).catch(() => {});
    }
    await savePage(session);
    if (Editor.session !== session) return;
    if (isNewTitle) {
      // the list of songs has a new entry, and only opening the song reads it
      await Core.open(session.id);
      showMusic();
    }
    await redraw();
  }

  /* The page is stored as text. A few words cannot be read back from it, such as a part called "-16 bars".
     Pages.save refuses them, and then nothing may change here either. Gives a sentence, or ''. */
  function mistakeIn(page, lastBar) {
    const { errors } = Pages.fromText(Pages.toText(page), lastBar);
    return errors.length ? errors[0].message : '';
  }

  /* Changes the page, saves it, and keeps the old one for Undo. change can hold page, t and by. */
  function commit(change, message) {
    const { session } = Editor;
    const mistake = change.page ? mistakeIn(change.page, session.lastBar) : '';
    if (mistake) {
      session.message = `Nothing changed. ${mistake}`;
      Editor.drawToolbar();
      return Promise.resolve(false);
    }
    session.undo = { ...snapshot(session), ticked: tickedLines(session) };
    session.message = message;
    return apply(session, { ...snapshot(session), ...change }).then(() => true);
  }

  function undo() {
    const { session } = Editor;
    if (!session.undo) return Promise.resolve();
    const { ticked, ...before } = session.undo;
    // lines that were gone get their old tick back; the others keep the tick they have now
    const returning = ticked.filter(text => !session.page.ready.includes(text));
    session.undo = null;
    session.message = 'Undone.';
    return apply(session, before, [...returning, ...tickedLines(session)]);
  }

  /* Ticks are saved by place in the list. When the list changes, they follow their text. */
  const tickedLines = ({ id, page }) => page.ready.filter((text, i) => Core.checked(id, `r${i}`));

  function setTicks({ id, page }, ready, ticked) {
    if (page.ready.join('\n') === ready.join('\n')) return;
    const length = Math.max(page.ready.length, ready.length);
    for (let i = 0; i < length; i++) {
      Core.check(id, `r${i}`, i < ready.length && ticked.includes(ready[i]));
    }
  }

  /* ---- drawing on the page ---- */

  async function redraw() {
    const { session } = Editor;
    session.quiet = true;
    try {
      await refreshPage();
    } finally {
      session.quiet = false;
    }
    decorate();
  }

  function drawAiLine() {
    document.querySelectorAll('.ai-line').forEach(line => line.remove());
    const header = $('#app header');
    const { song } = Core;
    if (!header || !song || !window.Pages || !canHavePage(song.id)) return;
    const page = Pages.get(song.id);
    if (!page || !page.ai) return;
    const line = document.createElement('p');
    line.className = 'ai-line';
    line.textContent = AI_LINE;
    header.after(line);
  }

  /* Adds everything of the editor to a page that was just drawn. Can run twice without harm. */
  function decorate() {
    drawAiLine();
    if (!Editor.session) return;
    Editor.addNoteButtons();
    Editor.showBars();
    Editor.showHands();
    Editor.drawToolbar();
  }

  /* ---- listening ---- */

  let stopListening = [];

  function listen() {
    stopListening.forEach(stopOne => stopOne());
    // the page is still being drawn when these events come, so wait until that is done
    const decorateSoon = () => queueMicrotask(decorate);
    stopListening = [
      Core.on('opening', song => {
        if (Editor.session && Editor.session.id !== song.id) stop();
      }),
      Core.on('song', decorateSoon),
      Core.on('score', decorateSoon),
      Core.on('region', () => Editor.followRegion()),
      Core.on('view', () => Editor.placeToolbar()),
    ];
  }

  /* Showing a design clears every listener of Core and puts a new box into #app. Then listen again. */
  const app = $('#app');
  let designBox = app.firstElementChild;
  new MutationObserver(() => {
    if (app.firstElementChild === designBox) return;
    designBox = app.firstElementChild;
    stop();
    listen();
    decorate();
  }).observe(app, { childList: true });

  window.Editor = { session: null, edit, stop, commit, undo, retry, save, canHavePage };
  listen();
})();
