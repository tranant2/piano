/* EDITOR, dialogs: one dialog at a time, and the fields of its forms.
   The browser's own <dialog> keeps the keyboard inside and gives it back to the button that opened it. */
(() => {
  const { $, esc } = Core;

  let current = null;
  let isTyped = false; // true when the open dialog holds words that are not saved

  /* Asks before typed words are lost. */
  function mayClose() {
    return !current || !isTyped || confirm('Close this and lose what you typed?');
  }

  /* Shows a dialog and gives its body. */
  function openDialog(title, html) {
    closeDialog();
    const dialog = document.createElement('dialog');
    dialog.className = 'ed-dialog';
    dialog.setAttribute('aria-labelledby', 'ed-title');
    dialog.innerHTML = `<div class="ed-head"><h2 id="ed-title">${esc(title)}</h2>`
      + '<button type="button" data-close aria-label="Close">×</button></div>'
      + `<div class="ed-body">${html}</div>`;
    dialog.addEventListener('click', event => {
      if (event.target.closest('[data-close]') && mayClose()) dialog.close();
    });
    dialog.addEventListener('input', event => {
      if (event.target.type !== 'file') isTyped = true;
    });
    // the Escape key. Closing the file chooser sends the same event, from its own field
    dialog.addEventListener('cancel', event => {
      if (event.target === dialog && !mayClose()) event.preventDefault();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (current === dialog) current = null;
    });
    document.body.append(dialog);
    current = dialog;
    isTyped = false;
    dialog.showModal();
    const body = $('.ed-body', dialog);
    const first = $('input:not([type=file]), textarea, select', body);
    if (first) first.focus();
    return body;
  }

  function closeDialog() {
    if (current) current.close();
  }

  /* ---- fields ---- */

  const attribute = (name, value) => value === undefined ? '' : ` ${name}="${esc(value)}"`;

  /* One labelled field. rows makes it a larger box; options = [[value, text], ...] makes it a menu. */
  function field({ name, label, help, value = '', rows, options, type = 'text', max }) {
    const id = `ed-${name}`;
    const described = `${help ? `${id}-help ` : ''}${id}-error`;
    const shared = `id="${id}" name="${name}" aria-describedby="${described}"`;
    let control;
    if (options) {
      const choices = options.map(([key, text]) =>
        `<option value="${esc(key)}" ${key === value ? 'selected' : ''}>${esc(text)}</option>`);
      control = `<select ${shared}>${choices.join('')}</select>`;
    } else if (rows) {
      control = `<textarea ${shared} rows="${rows}">${esc(value)}</textarea>`;
    } else {
      const numbers = type === 'number' ? ` min="1" step="1" inputmode="numeric"${attribute('max', max)}` : '';
      control = `<input type="${type}" ${shared}${numbers} value="${esc(value)}">`;
    }
    return `<div class="ed-field"><label for="${id}">${esc(label)}</label>${control}`
      + (help ? `<small id="${id}-help">${esc(help)}</small>` : '')
      + `<p class="ed-error" id="${id}-error" hidden></p></div>`;
  }

  function clearErrors(form) {
    form.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
    form.querySelectorAll('.ed-error').forEach(error => {
      error.hidden = true;
    });
  }

  /* errors = {name of the field: sentence}. The keyboard goes to the first wrong field. */
  function showErrors(form, errors) {
    clearErrors(form);
    for (const [name, sentence] of Object.entries(errors)) {
      const error = $(`#ed-${name}-error`, form);
      error.textContent = sentence;
      error.hidden = false;
      form.elements[name].setAttribute('aria-invalid', 'true');
    }
    $('[aria-invalid]', form).focus();
  }

  /* A form in a dialog. send(values, form) gives errors as {name: sentence}, or nothing when all is well.
     An empty {} also keeps the dialog open: then send has said itself what is wrong. */
  function openForm({ title, html, button, send }) {
    const body = openDialog(title, `<form novalidate>${html}`
      + `<div class="ed-row"><button class="main">${esc(button)}</button>`
      + '<button type="button" data-close>Cancel</button></div></form>');
    const form = $('form', body);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      const errors = send(values, form);
      if (!errors) closeDialog();
      else if (Object.keys(errors).length) showErrors(form, errors);
    });
    return form;
  }

  Object.assign(Editor, { openDialog, closeDialog, mayClose, openForm, field });
})();
