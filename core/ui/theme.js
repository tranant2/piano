/* LIGHT OR DARK. The colours themselves are in core/theme.css.
   index.html already sets the look before anything is drawn; this file changes it later. */
(() => {
  const page = document.documentElement;
  const deviceIsDark = matchMedia('(prefers-color-scheme: dark)');
  const THEMES = ['light', 'dark'];

  /* what the person chose, or undefined */
  function chosen() {
    const theme = Core.pref('theme');
    return THEMES.includes(theme) ? theme : undefined;
  }

  const fromDevice = () => deviceIsDark.matches ? 'dark' : 'light';

  function show(theme) {
    if (page.dataset.theme == theme) return;
    page.dataset.theme = theme;
    Core.emit('theme', theme);
  }

  window.Theme = {
    /* the look that is on now */
    get: () => page.dataset.theme,

    /* a choice stays, also when the device changes */
    set(theme) {
      if (!THEMES.includes(theme)) return;
      Core.pref('theme', theme);
      show(theme);
    },
  };

  // Follow the device, for example at sunset, until the person chooses.
  deviceIsDark.addEventListener('change', () => {
    if (!chosen()) show(fromDevice());
  });

  // A saved value that is not a theme would leave the page without one.
  show(chosen() || fromDevice());
})();
