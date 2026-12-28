/* SETTINGS: a dialog with the mode, light or dark, the place of the play bar, and a switch for every feature.
   Every change shows at once on the page behind it. */
(() => {
  const { $, esc } = Core;

  /* The colours are their own file. This is the only place that asks for it. */
  const theme = () => window.Theme || null;

  const choice = (key, { name, title, text }) =>
    `<button data-${key}="${name}"><b>${esc(title)}</b>${text ? `<small>${esc(text)}</small>` : ''}</button>`;

  const group = (title, body, className = '') =>
    `<section class="${className}"><h3>${title}</h3>${body}</section>`;

  const choices = (label, key, list) =>
    `<div class="choices" role="group" aria-label="${label}">${list.map(item => choice(key, item)).join('')}</div>`;

  const featureSwitch = ({ name, title, text }) =>
    `<li><label><input type="checkbox" role="switch" data-feature="${name}">`
    + `<span><b>${esc(title)}</b><small>${esc(text)}</small></span></label></li>`;

  const COLOURS = [{ name: 'light', title: 'Light' }, { name: 'dark', title: 'Dark' }];

  function content() {
    return '<div class="settings-head"><h2 id="settings-title">Settings</h2>'
      + '<button class="x" data-close aria-label="Close settings">×</button></div>'
      + '<div class="settings-body">'
      + group('How much to show', choices('How much to show', 'mode', View.modes)
        + '<p class="custom">You have your own mix now. Choose one of the three to go back.</p>')
      + group('Play bar', choices('Place of the play bar', 'place', View.places)
        + '<p class="small">On a narrow screen, Side becomes Bottom. '
        + 'When the bar is hidden, a round button plays and the space bar still works.</p>', 'half')
      + (theme() ? group('Light or dark', choices('Light or dark', 'theme', COLOURS), 'half') : '')
      + group('Show on the page', `<ul class="checks">${View.features.map(featureSwitch).join('')}</ul>`)
      + '</div>';
  }

  /* Only the state changes, so the keyboard stays where it is. */
  function draw(dialog) {
    const press = (key, value) => dialog.querySelectorAll(`[data-${key}]`).forEach(button => {
      button.setAttribute('aria-pressed', button.dataset[key] == value);
    });
    press('mode', View.mode());
    press('place', View.bar());
    if (theme()) press('theme', theme().get());
    $('.custom', dialog).hidden = View.mode() != 'custom';
    dialog.querySelectorAll('[data-feature]').forEach(box => {
      box.checked = View.on(box.dataset.feature);
    });
  }

  function handleClick(event, dialog) {
    const button = event.target.closest('button');
    // a click on the dialog itself, and not on something in it, is a click beside the page
    if (event.target == dialog || button && 'close' in button.dataset) {
      dialog.close();
      return;
    }
    if (!button) return;
    const { mode, place, theme: colours } = button.dataset;
    if (mode) View.setMode(mode);
    else if (place) View.setBar(place);
    else if (colours) theme().set(colours);
    draw(dialog);
  }

  function open() {
    if ($('dialog.settings')) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'settings';
    dialog.setAttribute('aria-labelledby', 'settings-title');
    dialog.innerHTML = content();
    dialog.onclick = event => handleClick(event, dialog);
    dialog.onchange = event => {
      View.set(event.target.dataset.feature, event.target.checked);
      draw(dialog);
    };
    // the browser itself puts the keyboard back on the button that opened the dialog
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    draw(dialog);
    dialog.showModal();
  }

  window.Settings = { open };
})();
