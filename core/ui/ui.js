/* PIECES OF THE PAGE. The same buttons and lists in every design; each design gives them its own look in CSS.
   This file loads first. The other files in core/ui add their pieces to window.UI. */
(() => {
  const { esc } = Core;

  // Each design file adds itself to this list.
  window.DESIGNS = [];

  window.UI = {
    HAND: { R: 'Right hand', L: 'Left hand', B: 'Both hands' },

    // [3, 3] is "Bar 3", [3, 5] is "Bars 3 to 5". The result goes into HTML, and the numbers can come from a file.
    barsText([first, last]) {
      return first == last ? `Bar ${esc(first)}` : `Bars ${esc(first)} to ${esc(last)}`;
    },

    // A link to a source, opened in a new tab.
    sourceLink(url, text) {
      return `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
    },

    // Height of the design switch at the top, which covers part of the page.
    bar() {
      const designSwitch = document.getElementById('switch');
      return designSwitch ? designSwitch.offsetHeight : 0;
    },
  };
})();
