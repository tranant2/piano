/* EDITOR, toolbar: what to do next, what can be added, and whether everything is saved. */
(() => {
  const { $ } = Core;

  const ACTIONS = {
    spots: () => Editor.openNote('spots'),
    sing: () => Editor.openNote('sing'),
    drills: () => Editor.openNote('drills'),
    part: () => Editor.openPart(),
    hands: () => Editor.toggleHands(),
    details: () => Editor.openDetails(),
    copy: () => Editor.openCopy(),
    paste: () => Editor.openPaste(),
    export: () => Editor.openExport(),
    more: () => setMore(!bar.classList.contains('open')),
    undo: () => undoAndStay(),
    retry: () => Editor.retry(),
    done: () => Editor.stop(),
  };

  const button = (action, text, className = '') =>
    `<button type="button" data-ed="${action}" class="${className}">${text}</button>`;

  const HTML = '<div class="ed-top">'
    + '<p class="ed-hint" role="status"></p>'
    + `<div class="ed-last"><p role="status"></p>${button('undo', 'Undo')}</div>`
    + `<div class="ed-state"><p role="status"></p>${button('retry', 'Try again')}</div>`
    + button('done', 'Done', 'main')
    + '</div><div class="ed-tools">'
    + button('spots', 'Add hard spot', 'spot')
    + button('sing', 'Make it sing', 'sing')
    + button('drills', 'Drill', 'tech')
    + button('part', 'New part starts here')
    + button('more', 'More', 'ed-more')
    + '<div class="ed-page">'
    + button('hands', 'Fix hands')
    + '<p class="ed-legend"><b class="ed-right">Right hand</b> <b class="ed-left">Left hand</b></p>'
    + button('details', 'Page details')
    + button('copy', 'Copy for AI')
    + button('paste', 'Paste a page')
    + button('export', 'Save a copy')
    + '</div></div>';

  let bar = null;

  function openToolbar() {
    bar = document.createElement('section');
    bar.id = 'ed-bar';
    bar.tabIndex = -1;
    bar.setAttribute('aria-label', 'Edit page');
    bar.innerHTML = HTML;
    bar.addEventListener('click', event => {
      const pressed = event.target.closest('[data-ed]');
      if (!pressed) return;
      const action = pressed.dataset.ed;
      if (action !== 'more') setMore(false);
      ACTIONS[action]();
    });
    setMore(false);
    placeToolbar();
    drawToolbar();
    bar.focus({ preventScroll: true });
  }

  function closeToolbar() {
    if (bar) bar.remove();
    bar = null;
  }

  /* Inside the play bar at the bottom, the score knows how much is covered and scrolls clear of it.
     When the play bar is hidden or at the side, the toolbar stands at the bottom by itself. */
  function placeToolbar() {
    if (!bar) return;
    const dock = $('.dock');
    const box = dock && dock.getBoundingClientRect();
    const isAtBottom = !!box && box.height > 0 && box.width > innerWidth * .9;
    const home = isAtBottom ? dock : document.body;
    bar.classList.toggle('alone', !isAtBottom);
    if (bar.parentNode !== home) home.prepend(bar);
  }

  /* On a phone the buttons for the whole page stay closed until they are needed. */
  function setMore(isOpen) {
    bar.classList.toggle('open', isOpen);
    $('[data-ed=more]', bar).setAttribute('aria-expanded', isOpen);
  }

  /* The Undo button goes away after use, so the keyboard moves to the toolbar. */
  function undoAndStay() {
    bar.focus({ preventScroll: true });
    return Editor.undo();
  }

  function hintText({ hands, chosen, waiting }) {
    if (hands) return 'Tap a note to move it to the other hand.';
    if (!chosen) return 'Tap the first bar, then the last bar.';
    const bars = UI.barsText(chosen);
    if (waiting) return `${bars} chosen. Tap the last bar, or use only this one.`;
    return `${bars} chosen. Tap a bar to choose again.`;
  }

  function stateText({ saving, problem }) {
    if (saving) return 'Saving';
    return problem || 'Saved';
  }

  /* A screen reader reads these again with every change, so leave them alone when nothing changed. */
  function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }

  function drawToolbar() {
    const { session } = Editor;
    if (!bar || !session) return;
    setText($('.ed-hint', bar), hintText(session));
    setText($('.ed-last p', bar), session.message);
    setText($('.ed-state p', bar), stateText(session));
    $('.ed-state', bar).classList.toggle('failed', !!session.problem && !session.saving);
    $('[data-ed=undo]', bar).hidden = !session.undo;
    $('[data-ed=retry]', bar).hidden = !session.problem || !!session.saving;
    const hands = $('[data-ed=hands]', bar);
    hands.setAttribute('aria-pressed', session.hands);
    setText(hands, session.hands ? 'Stop fixing hands' : 'Fix hands');
    bar.classList.toggle('hands', session.hands);
  }

  const focusUndo = () => bar && $('[data-ed=undo]', bar).focus({ preventScroll: true });

  addEventListener('resize', placeToolbar);

  Object.assign(Editor, { openToolbar, closeToolbar, placeToolbar, drawToolbar, focusUndo });
})();
