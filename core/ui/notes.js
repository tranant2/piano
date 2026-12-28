/* THE TEACHER'S PAGE around the score: title, history, before you play, checklist, and the foot of the page.
   Blocks without content, and blocks that are switched off, draw nothing. */
(() => {
  const { $, esc } = Core;

  const NO_NOTES = 'Teacher\'s notes are written for the classical pieces only, so far. '
    + 'You can still play this one, slow it down and practice one hand.';

  const paragraph = (title, text) => `<p><b>${esc(title)}</b>${esc(text)}</p>`;

  /* title, key, beat, composer, stage */
  function head(song, notes) {
    const facts = notes ? [notes.key, notes.beat].filter(Boolean).map(esc) : [];
    const who = [esc(song.by)];
    if (song.st && notes) who.push(`Stage ${esc(song.st)} of 6`);
    if (notes && notes.level) who.push(esc(notes.level));
    return '<header>'
      // The first column of the header stays, also when it is empty, so the title does not move.
      + `<p class="facts">${facts.join('<br>')}</p>`
      + `<h1>${esc(song.t)}</h1>`
      + `<p class="who">${who.join('<br>')}</p>`
      + '</header>'
      + (notes ? '' : `<p class="nonotes">${esc(NO_NOTES)}</p>`);
  }

  /* history, the composer's wishes, style, and the way to Howl's */
  function about(song) {
    const story = window.STORY[song.id];
    if (!story || !story.hist || !View.on('history')) return '';
    let html = paragraph('A little history', story.hist);
    if (story.wish) html += paragraph(`What ${story.who || song.by} wanted`, story.wish);
    html += paragraph('Style you learn', story.style);
    if (story.rub.start && View.on('sing')) {
      html += `<p class="rubato"><b>Rubato: bending time</b>${esc(story.rub.how)}</p>`;
    }
    html += paragraph(story.howlT || 'On the road to Howl\'s', story.howl);
    if (story.src.length) {
      const links = story.src.map(([name, url]) => UI.sourceLink(url, name));
      html += `<small>History from: ${links.join(', ')}</small>`;
    }
    return `<section class="story" aria-label="About this piece">${html}</section>`;
  }

  function before(notes) {
    if (!notes || !notes.before.length || !View.on('before')) return '';
    const items = notes.before.map(([title, text]) => paragraph(title, text));
    return `<section class="before"><h2>Before you play</h2><div>${items.join('')}</div></section>`;
  }

  /* sound, pedal, the order to learn it in, and the checklist */
  function end(song, notes) {
    if (!notes) return '';
    const column = html => html ? `<section>${html}</section>` : '';
    const titled = (title, text) => text ? `<h2>${title}</h2><p>${esc(text)}</p>` : '';
    const sound = View.on('sing') ? titled('Sound', notes.sound) + titled('Pedal', notes.pedal) : '';
    const steps = View.on('ready') ? notes.steps.map(step => `<li>${esc(step)}</li>`).join('') : '';
    const checklist = View.on('ready') ? checks(song.id, 'r', notes.ready) : '';
    const html = column(sound)
      + column(steps && `<h2>Learn it in this order</h2><ol>${steps}</ol>`)
      + column(checklist && `<h2>You are ready when</h2>${checklist}`);
    return html ? `<div class="end">${html}</div>` : '';
  }

  /* ---- tick list that remembers ---- */

  function progText(ticked, total) {
    if (ticked == total) return 'All done. You are ready to call it learned.';
    if (ticked) return `${ticked} of ${total} done`;
    return `0 of ${total} done. Tick one when it is true today.`;
  }

  // Every tick is saved under the song id and a key: a letter for the list and the number of the item.
  function checks(id, listKey, items) {
    if (!items.length) return '';
    const safeId = esc(id);
    const total = items.length;
    const ticked = items.filter((_, i) => Core.checked(id, listKey + i)).length;
    const rows = items.map((text, i) => {
      const checked = Core.checked(id, listKey + i) ? 'checked' : '';
      const box = `<input type="checkbox" data-c="${safeId}|${listKey}${i}" ${checked}>`;
      return `<li><label>${box}<span>${esc(text)}</span></label></li>`;
    });
    return `<div class="prog" data-p="${safeId}|${listKey}|${total}">`
      + `<i style="width:${ticked / total * 100}%"></i><span>${progText(ticked, total)}</span></div>`
      + `<ul class="checks">${rows.join('')}</ul>`;
  }

  function saveTick(box) {
    // The id of an own song may contain "|" itself, so only the last one separates.
    const cut = box.dataset.c.lastIndexOf('|');
    Core.check(box.dataset.c.slice(0, cut), box.dataset.c.slice(cut + 1), box.checked);

    const list = box.closest('ul');
    const progress = list.previousElementSibling;
    const total = list.querySelectorAll('input').length;
    const ticked = list.querySelectorAll('input:checked').length;
    progress.firstElementChild.style.width = `${ticked / total * 100}%`;
    progress.lastElementChild.textContent = progText(ticked, total);
  }

  /* ---- foot of the page ---- */

  /* The ten habits are the same for every piece, so they live on Home. */
  const foot = () => '<p class="foot"><button data-habits>Ten habits that help with every piece</button></p>';

  /* the box to add a song from a MIDI file. It works wherever it is drawn */
  const midiBox = () => '<div class="own"><label class="add">Add a song from a MIDI file'
    + '<input type="file" data-midi accept=".mid,.midi,audio/midi"></label>'
    + '<p class="msg" role="alert"></p></div>';

  async function addMidi(input) {
    const file = input.files[0];
    const message = $('.msg', input.closest('.own'));
    if (!file) return;
    message.textContent = '';
    try {
      await Core.addFile(file);
    } catch (error) {
      message.textContent = `“${file.name}” is not a MIDI file I can read. Choose the file that ends in .mid.`;
    }
  }

  // One listener for the whole document, because these boxes are drawn again with every song.
  document.addEventListener('change', event => {
    const data = event.target.dataset;
    if (!data) return;
    if (data.midi !== undefined) addMidi(event.target);
    else if (data.c) saveTick(event.target);
  });

  document.addEventListener('click', event => {
    if (event.target.closest('[data-habits]')) Home.open('habits');
  });

  Object.assign(UI, { head, about, before, end, checks, progText, foot, midiBox, nonotes: NO_NOTES });
})();
