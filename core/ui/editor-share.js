/* EDITOR, sharing: copy the notes for an AI, paste a written page, save a copy. */
(() => {
  const { $, esc } = Core;

  /* ---- copy for AI ---- */

  /* The clipboard needs a safe address (https). Over plain http, as on a tablet, the older way often still works. */
  async function copyText(textarea) {
    try {
      await navigator.clipboard.writeText(textarea.value);
      return true;
    } catch (error) {
      textarea.hidden = false;
      textarea.focus();
      textarea.select();
      return document.execCommand('copy');
    }
  }

  async function openCopy() {
    const { session } = Editor;
    let text;
    try {
      text = await Pages.forAI(session.id);
    } catch (error) {
      Core.emit('error', 'The text for the AI could not be made. Try again.');
      return;
    }
    if (Editor.session !== session) return;
    const body = Editor.openDialog('Copy for AI', '<p>An AI can write a first page for you. This copies the notes of the piece, '
      + 'with instructions. When you paste it, the notes of the piece are sent to that AI service.</p>'
      + '<ol><li>Copy the text.</li><li>Paste it into any AI and send it.</li>'
      + '<li>Copy the whole answer, come back here, and choose “Paste a page”.</li></ol>'
      + '<textarea readonly rows="7" aria-label="Text for the AI" hidden></textarea>'
      + '<p class="ed-result" role="status"></p>'
      + '<div class="ed-row"><button type="button" class="main" data-copy>Copy the text</button>'
      + '<button type="button" data-paste>Paste a page</button></div>');
    const textarea = $('textarea', body);
    textarea.value = text;
    $('[data-copy]', body).focus();
    $('[data-copy]', body).onclick = async () => {
      const isCopied = await copyText(textarea);
      textarea.hidden = isCopied;
      if (isCopied) $('[data-copy]', body).focus();
      $('.ed-result', body).textContent = isCopied
        ? 'Copied. Now paste it into any AI, then come back with the answer.'
        : 'This browser does not let the app copy. The text is selected: copy it yourself, then paste it into any AI.';
    };
    $('[data-paste]', body).onclick = openPaste;
  }

  /* ---- paste a page ---- */

  const isFence = line => /^\s*(```|~~~)/.test(line);

  /* AI answers often stand between ``` lines. When the page reader calls those wrong, they are emptied.
     The lines stay in place, so the numbers of other wrong lines are still right. */
  function readPage(text, lastBar) {
    const lines = text.split(/\r\n|\r|\n/);
    const result = Pages.fromText(text, lastBar);
    if (!result.errors.some(({ line }) => isFence(lines[line - 1] || ''))) return result;
    return Pages.fromText(lines.map(line => isFence(line) ? '' : line).join('\n'), lastBar);
  }

  const LISTS = [
    ['parts', 'Parts', ([bar, name]) => `From bar ${bar}: ${name}`],
    ['before', 'Before you play', ([title, text]) => `${title}: ${text}`],
    ['spots', 'Hard spots', ({ b, t }) => `${barsInText(b)}: ${t}`],
    ['sing', 'Make it sing', ([first, last, text]) => `${barsInText([first, last])}: ${text}`],
    ['drills', 'Drills', ({ b, t }) => `${barsInText(b)}: ${t}`],
    ['ready', 'You are ready when', text => text],
  ];

  const barsInText = ([first, last]) => first === last ? `Bar ${first}` : `Bars ${first} to ${last}`;

  const isEmpty = page => LISTS.every(([list]) => !page[list].length);

  function previewHtml(page) {
    return LISTS.filter(([list]) => page[list].length).map(([list, title, toText]) =>
      `<h4>${title}: ${page[list].length}</h4><ul>${page[list].map(item => `<li>${esc(toText(item))}</li>`).join('')}</ul>`)
      .join('');
  }

  function errorsHtml(errors, text) {
    if (!errors.length) return '';
    const lines = text.split(/\r\n|\r|\n/);
    const rows = errors.map(({ line, message }) =>
      `<li><b>Line ${esc(line)}:</b> ${esc(message)}<q>${esc((lines[line - 1] || '').trim().slice(0, 120))}</q></li>`);
    const count = errors.length === 1 ? '1 line cannot be read' : `${errors.length} lines cannot be read`;
    return `<h3>${count}</h3><p>Correct them above and check again, or go on without them.</p>`
      + `<ul class="ed-wrong">${rows.join('')}</ul>`;
  }

  function resultHtml(page, errors, text) {
    if (isEmpty(page)) {
      return `${errorsHtml(errors, text)}<h3>Nothing to add</h3>`
        + '<p>There is no page in this text. Paste the whole answer of the AI.</p>';
    }
    const isReplacing = !isEmpty(Editor.session.page);
    return `${errorsHtml(errors, text)}<h3>This will be on the page</h3><div class="ed-preview">${previewHtml(page)}</div>`
      + (isReplacing ? '<p>It takes the place of everything that is on the page now. You can undo this.</p>' : '')
      + `<div class="ed-row"><button type="button" class="main" data-use>${isReplacing ? 'Replace the page' : 'Use this page'}</button></div>`;
  }

  function openPaste() {
    const { session } = Editor;
    const body = Editor.openDialog('Paste a page', Editor.field({
      name: 'pasted', label: 'The answer of the AI, or a page from someone else', rows: 8,
      help: 'Nothing changes before you have seen what is in it.',
    }) + '<div class="ed-row"><button type="button" class="main" data-check>Check</button></div>'
      + '<div class="ed-result" tabindex="-1" role="group" aria-label="What is in the text"></div>');
    const textarea = $('textarea', body);
    const result = $('.ed-result', body);

    // a preview of an older text would be wrong
    textarea.oninput = () => {
      result.innerHTML = '';
    };
    $('[data-check]', body).onclick = () => {
      const { page, errors } = readPage(textarea.value, session.lastBar);
      const complete = Editor.rules.complete(page);
      result.innerHTML = resultHtml(complete, errors, textarea.value);
      result.focus();
      const use = $('[data-use]', result);
      if (use) use.onclick = () => usePage(complete);
    };
  }

  /* The key and beat come from the music file, so they stay when the text does not name them. */
  async function usePage(pasted) {
    const { key, beat } = Editor.session.page;
    const page = {
      ...pasted,
      key: pasted.key || key,
      beat: pasted.beat || beat,
      parts: Editor.rules.coverAll(pasted.parts),
      ai: true,
    };
    Editor.closeDialog();
    await Editor.commit({ page }, 'New page in place.');
    Editor.focusUndo();
  }

  /* ---- save a copy ---- */

  function openExport() {
    const { id } = Editor.session;
    const body = Editor.openDialog('Save a copy', '<p>This saves the music and your page in one file. '
      + 'Anyone with this app can open it with “Make your own page”.</p>'
      + '<p><b>Share only music that you may share.</b></p>'
      + '<p class="ed-result" role="status"></p>'
      + '<div class="ed-row"><button type="button" class="main" data-save>Save the file</button>'
      + '<button type="button" data-close>Close</button></div>');
    const button = $('[data-save]', body);
    button.focus();
    button.onclick = async () => {
      const result = $('.ed-result', body);
      try {
        await Pages.export(id);
        result.textContent = 'Saved. Look in your downloads.';
      } catch (error) {
        result.textContent = 'The file could not be saved. Try again.';
      }
    };
  }

  Object.assign(Editor, { openCopy, openPaste, openExport, readPage, usePage });
})();
