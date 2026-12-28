/* START. Loads last: shows the design, then opens Home or the last song. */
(() => {
  const app = document.getElementById('app');
  const designSwitch = document.getElementById('switch');

  function showError(message) {
    const old = document.getElementById('err');
    if (old) old.remove();
    const box = document.createElement('div');
    box.id = 'err';
    box.setAttribute('role', 'alert');
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close this message');
    close.onclick = () => box.remove();
    box.append(message, close);
    app.append(box);
  }

  function drawSwitch(current) {
    designSwitch.hidden = DESIGNS.length < 2;
    designSwitch.innerHTML = '<span>Design</span>' + DESIGNS.map(design =>
      `<button data-d="${design.id}" aria-pressed="${design === current}">${design.name}</button>`).join('');
  }

  function showDesign(id) {
    const design = DESIGNS.find(each => each.id === id) || DESIGNS[0];
    Core.stop();
    Core.off();
    app.innerHTML = '';
    document.querySelectorAll('link[data-d]').forEach(link => {
      link.disabled = !link.dataset.d.split(' ').includes(design.id);
    });
    document.body.dataset.design = design.id;
    Core.pref('design', design.id);
    drawSwitch(design);
    scrollTo(0, 0);
    Core.on('error', showError);
    // a fresh box each time, so buttons of the last design stop listening
    const box = document.createElement('div');
    app.append(box);
    design.mount(box);
  }

  designSwitch.onclick = event => {
    const button = event.target.closest('button');
    if (button) showDesign(button.dataset.d);
  };

  async function start() {
    showDesign(Core.pref('design'));
    // own songs and their pages first, so the last song can be one of them
    await Core.loadUser();
    Pages.registerAll();
    if (!Core.last) {
      Home.open();
      return;
    }
    const isThere = Core.all().some(song => song.id === Core.last);
    Core.open(isThere ? Core.last : 'waltzam');
  }

  start();
})();
