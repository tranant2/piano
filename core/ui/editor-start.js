/* EDITOR, start: make a page from a file. */
(() => {
  const { $, esc } = Core;

  const CHOOSE = '<p>Choose a MusicXML file. Music programs such as MuseScore can export one, '
    + 'and some websites with free sheet music offer it as a download. A page that was saved with this app works too.</p>'
    + '<div class="ed-drop"><label class="ed-file">Choose a file'
    + '<input type="file" accept=".musicxml,.xml,.mxl,.json"></label>'
    + '<p>or drop it here</p><small>.musicxml, .xml, .mxl or .pianopage.json</small></div>'
    + '<p class="ed-result" role="status"></p><p class="ed-error" role="alert" hidden></p>'
    + '<details><summary>I have a PDF or a MIDI file</summary>'
    + '<p><b>PDF:</b> convert it first with Audiveris, a free program. Check the result against the PDF, '
    + 'correct it, then export it as MusicXML.</p>'
    + '<p><b>MIDI:</b> these files can only be played, because they hold no page of music. '
    + 'Use “Add your own song” at the end of any song.</p></details>';

  const isFileDrag = event => [...event.dataTransfer.types].includes('Files');

  function start() {
    Editor.stop();
    Core.stop();
    const body = Editor.openDialog('Make your own page', CHOOSE);
    const input = $('input[type=file]', body);
    const drop = $('.ed-drop', body);
    input.focus();
    input.onchange = () => {
      const file = input.files[0];
      input.value = ''; // so the same file can be chosen again after it was corrected
      if (file) read(body, file);
    };

    // the whole dialog takes the file: a drop beside the box would make the browser leave the app
    const dialog = body.closest('dialog');
    dialog.addEventListener('dragover', event => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      drop.classList.add('over');
    });
    dialog.addEventListener('dragleave', () => drop.classList.remove('over'));
    dialog.addEventListener('drop', event => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      drop.classList.remove('over');
      if (event.dataTransfer.files[0] && body.contains(drop)) read(body, event.dataTransfer.files[0]);
    });
  }

  async function read(body, file) {
    const status = $('.ed-result', body);
    const error = $('.ed-error', body);
    if (body.dataset.reading) return;
    body.dataset.reading = 'yes';
    error.hidden = true;
    status.textContent = `Reading “${file.name}”. A long piece takes a few seconds.`;
    $('.ed-drop', body).classList.add('busy');

    // the app says it with an event when the song works but could not be stored. That message would be behind the dialog
    const problems = [];
    const stopListening = Core.on('error', message => problems.push(message));
    try {
      // the browser needs a moment to show the words above
      await new Promise(resolve => setTimeout(resolve, 50));
      const { id, warnings } = await Pages.create(file);
      if (body.isConnected) describe(id, [...problems, ...(warnings || [])]);
    } catch (reason) {
      status.textContent = '';
      error.textContent = reason.message || 'This file could not be read.';
      error.hidden = false;
      $('details', body).open = true; // what to do with a PDF or a MIDI file
      $('.ed-drop', body).classList.remove('busy');
      $('input[type=file]', body).focus();
    } finally {
      stopListening();
      delete body.dataset.reading;
    }
  }

  /* The second step: check title and composer, then open the page. */
  function describe(id, warnings) {
    const record = Core.userSong(id);
    const notice = warnings.length
      ? `<div class="ed-warnings"><b>Good to know</b><ul>${warnings.map(text => `<li>${esc(text)}</li>`).join('')}</ul></div>`
      : '';
    Editor.openForm({
      title: 'Your song is ready',
      html: `<p role="status">It is in your list of songs. Check its title and composer.</p>${notice}`
        + Editor.field({ name: 'title', label: 'Title', value: record.t })
        + Editor.field({ name: 'composer', label: 'Composer', value: record.by }),
      button: 'Open and write the page',
      send(values) {
        const title = values.title.trim();
        if (!title) return { title: 'A song needs a title.' };
        openPage(id, title, values.composer.trim());
        return null;
      },
    });
  }

  async function openPage(id, t, by) {
    Editor.closeDialog(); // so the keyboard is back on the page, and returns there after editing
    const record = Core.userSong(id);
    if (t !== record.t || by !== record.by) {
      try {
        await Core.updateSong(id, { ...record, t, by });
      } catch (error) {
        Core.emit('error', 'The new title is not saved. It will be gone after a reload.');
      }
    }
    await Editor.edit(id);
  }

  Object.assign(Editor, { start });
})();
