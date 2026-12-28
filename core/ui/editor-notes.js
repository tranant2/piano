/* EDITOR, forms: hard spots, tips and drills on the score, parts, and the details of the page. */
(() => {
  const { $, esc } = Core;

  /* ---- hard spots, tips and drills ---- */

  const HAND_OPTIONS = [['R', 'Right hand'], ['L', 'Left hand'], ['B', 'Both hands']];
  const skillOptions = () => Object.entries(window.SKILLS).map(([key, [name]]) => [key, name]);
  const modeOptions = () => Object.entries(UI.MODE).map(([key, [name, how]]) => [key, `${name}: ${how}`]);

  /* For each list of the page: how one is called, its sheet on the score, the letter in front of its number there,
     its fields besides the bars, and how a note becomes the values of the form and back. */
  const KINDS = {
    spots: {
      name: 'hard spot',
      layer: 'spot',
      letter: '',
      fields: note => [
        { name: 'hand', label: 'Hand', options: HAND_OPTIONS, value: note.hand },
        { name: 'title', label: 'Title', help: 'For example: Small notes before E', value: note.title },
        { name: 'wrong', label: 'What goes wrong', help: 'For example: They push the E off the beat.', rows: 2, value: note.wrong },
        { name: 'todo', label: 'What to do', help: 'For example: Play bar 4 without them first.', rows: 2, value: note.todo },
      ],
      toValues: spot => ({ hand: spot.h, title: spot.t, wrong: spot.w, todo: spot.d }),
      toNote: (bars, { hand, title, wrong, todo }) => ({ b: bars, h: hand, t: title, w: wrong, d: todo }),
    },
    sing: {
      name: 'tip to make it sing',
      layer: 'sing',
      letter: 'm',
      fields: note => [
        { name: 'text', label: 'How should it sound?', help: 'For example: Grow toward the high A in bar 3.', rows: 3, value: note.text },
      ],
      toValues: ([, , text]) => ({ text }),
      toNote: (bars, { text }) => [...bars, text],
    },
    drills: {
      name: 'drill',
      layer: 'tech',
      letter: 'd',
      fields: note => [
        { name: 'hand', label: 'Hand', options: HAND_OPTIONS, value: note.hand },
        { name: 'skill', label: 'What it trains', options: skillOptions(), value: note.skill },
        { name: 'mode', label: 'How to practice', options: modeOptions(), value: note.mode },
        { name: 'title', label: 'Title', help: 'For example: Drop and float', value: note.title },
        { name: 'move', label: 'The movement', help: 'For example: Let the arm carry the hand.', rows: 2, value: note.move },
        { name: 'feel', label: 'It is right when', help: 'For example: The chord is an echo.', rows: 2, value: note.feel },
      ],
      toValues: drill => ({
        hand: drill.h, skill: drill.skill, mode: drill.mode, title: drill.t, move: drill.do, feel: drill.feel,
      }),
      toNote: (bars, { hand, skill, mode, title, move, feel }) =>
        ({ b: bars, h: hand, skill, mode, t: title, do: move, feel }),
    },
  };

  const capital = text => text[0].toUpperCase() + text.slice(1);

  function barFields([first, last], lastBar) {
    const from = Editor.field({ name: 'from', label: 'From bar', type: 'number', max: lastBar, value: first });
    const to = Editor.field({
      name: 'to', label: 'To bar', type: 'number', max: lastBar, value: last, help: 'Leave empty for one bar',
    });
    return `<div class="ed-pair">${from}${to}</div>`;
  }

  const trimmed = values => Object.fromEntries(Object.entries(values).map(([name, text]) => [name, text.trim()]));

  function missing(values, names) {
    const errors = {};
    names.filter(name => !values[name]).forEach(name => {
      errors[name] = 'Write a few words here.';
    });
    return errors;
  }

  /* Opens the form for a new note, or for the one at this place in its list. */
  function openNote(kind, index) {
    const { session } = Editor;
    const { name, fields, toValues, toNote } = KINDS[kind];
    const old = index === undefined ? null : session.page[kind][index];
    const bars = old ? Editor.rules.barsOf(kind, old) : session.chosen || ['', ''];
    const formFields = fields(old ? toValues(old) : { hand: 'R' });

    Editor.openForm({
      title: old ? `Edit ${name}` : `Add ${name}`,
      html: barFields(bars, session.lastBar) + formFields.map(Editor.field).join(''),
      button: old ? 'Save' : 'Add',
      send(typed) {
        const values = trimmed(typed);
        const { bars: chosen, error, field } = Editor.rules.readBars(values.from, values.to, session.lastBar);
        const errors = missing(values, formFields.map(each => each.name));
        if (error) errors[field] = error;
        if (Object.keys(errors).length) return errors;
        const note = toNote(chosen, values);
        const page = old
          ? Editor.rules.changeNote(session.page, kind, index, note)
          : Editor.rules.addNote(session.page, kind, note);
        saveNote(page, kind, note, `${capital(name)} ${old ? 'changed' : 'added'}.`, !!old);
        return null;
      },
    });
  }

  /* moveFocus: the Edit button that was pressed is drawn again, so the keyboard goes to the new one. */
  async function saveNote(page, kind, note, message, moveFocus) {
    const { session } = Editor;
    const isChanged = await Editor.commit({ page }, message);
    if (!isChanged || Editor.session !== session) return;
    session.waiting = false;
    const { layer, letter } = KINDS[kind];
    Editor.chooseBars(...Editor.rules.barsOf(kind, note));
    // a sheet that is switched off would hide the new note
    const sheet = $(`[data-layer="${layer}"][aria-pressed="false"]`);
    if (sheet) sheet.click();
    const written = $(`.mn[data-i="${letter}${session.page[kind].indexOf(note)}"]`);
    if (!written) return;
    if (moveFocus) $('.ed-note button', written).focus({ preventScroll: true });
    written.scrollIntoView({ block: 'nearest' });
  }

  async function deleteNote(kind, index) {
    const page = Editor.rules.removeNote(Editor.session.page, kind, index);
    await Editor.commit({ page }, `${capital(KINDS[kind].name)} deleted.`);
    Editor.focusUndo();
  }

  const titleOf = (kind, note) => kind === 'sing' ? note[2] : note.t;

  /* Edit and Delete under every note of the page that belongs to the editor. */
  function addNoteButtons() {
    document.querySelectorAll('.ed-note').forEach(buttons => buttons.remove());
    for (const [kind, { name, letter }] of Object.entries(KINDS)) {
      Editor.session.page[kind].forEach((note, i) => {
        const written = $(`.mn[data-i="${letter}${i}"]`);
        if (!written) return;
        // a drill has its picture beside the words, and the buttons belong under the words
        const row = $('.row2', written);
        const words = row ? row.parentNode : written;
        const about = esc(`${name}: ${titleOf(kind, note)}`);
        words.insertAdjacentHTML('beforeend', '<div class="ed-note">'
          + `<button type="button" data-ed-edit="${kind},${i}" aria-label="Edit ${about}">Edit</button>`
          + `<button type="button" data-ed-delete="${kind},${i}" aria-label="Delete ${about}">Delete</button></div>`);
      });
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-ed-edit], [data-ed-delete]');
    if (!button || !Editor.session) return;
    const { edEdit, edDelete } = button.dataset;
    const [kind, index] = (edEdit || edDelete).split(',');
    if (edEdit) openNote(kind, +index);
    else deleteNote(kind, +index);
  });

  /* ---- parts ---- */

  function openPart() {
    const { session } = Editor;
    Editor.openForm({
      title: 'New part starts here',
      html: '<p>The part goes on until the next one starts. To rename or remove a part, use Page details.</p>'
        + Editor.field({
          name: 'bar', label: 'First bar', type: 'number', max: session.lastBar, value: session.chosen ? session.chosen[0] : '',
        })
        + Editor.field({ name: 'title', label: 'Name of the part', help: 'For example: Second tune' }),
      button: 'Start part',
      send(typed) {
        const values = trimmed(typed);
        const { bars, error } = Editor.rules.readBars(values.bar, '', session.lastBar);
        const errors = missing(values, ['title']);
        if (error) errors.bar = error;
        if (Object.keys(errors).length) return errors;
        startPart(bars[0], values.title);
        return null;
      },
    });
  }

  async function startPart(bar, name) {
    const { session } = Editor;
    const page = Editor.rules.addPart(session.page, bar, name);
    const isChanged = await Editor.commit({ page }, `Part “${name}” starts at bar ${bar}.`);
    if (!isChanged || Editor.session !== session) return;
    session.waiting = false;
    Editor.chooseBars(bar, bar);
  }

  /* ---- page details: title, key, parts, tips and checklist in one form ---- */

  const rowButton = (action, sign, label) =>
    `<button type="button" data-row="${action}" aria-label="${label}">${sign}</button>`;

  const orderButtons = what => rowButton('up', '↑', `Move ${what} up`) + rowButton('down', '↓', `Move ${what} down`);

  const rowInput = (part, label, value) =>
    `<label><span>${label}</span><input data-part-of="${part}" value="${esc(value)}"></label>`;

  const ROWS = {
    parts: ([bar, name]) => `<li data-bar="${esc(bar)}">${rowInput('name', `From bar ${esc(bar)}`, name)}`
      + `<div class="ed-row">${bar > 1 ? rowButton('remove', 'Remove', 'Remove this part') : ''}</div></li>`,
    before: ([title, text]) => `<li>${rowInput('title', 'Heading', title)}${rowInput('text', 'Tip', text)}`
      + `<div class="ed-row">${orderButtons('tip')}${rowButton('remove', 'Remove', 'Remove this tip')}</div></li>`,
    ready: text => `<li>${rowInput('text', 'Ready when', text)}`
      + `<div class="ed-row">${orderButtons('line')}${rowButton('remove', 'Remove', 'Remove this line')}</div></li>`,
  };

  const NEW_ROW = { before: ['', ''], ready: '' };

  function rowList(kind, title, help, items) {
    const add = { before: 'Add a tip', ready: 'Add a line' }[kind];
    return `<fieldset data-list="${kind}"><legend>${title}</legend><small>${help}</small>`
      + `<ul>${items.map(ROWS[kind]).join('')}</ul>`
      + (add ? `<button type="button" data-row="add">${add}</button>` : '')
      + '</fieldset>';
  }

  /* Up, down, remove and add change only the form. Nothing is saved before Save. */
  function changeRows(event) {
    const button = event.target.closest('[data-row]');
    if (!button) return;
    const list = button.closest('fieldset');
    const row = button.closest('li');
    const action = button.dataset.row;
    if (action === 'add') {
      const { list: kind } = list.dataset;
      $('ul', list).insertAdjacentHTML('beforeend', ROWS[kind](NEW_ROW[kind]));
      $('li:last-child input', list).focus();
      return;
    }
    if (action === 'remove') {
      const near = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      const next = near ? $('input', near) : $('[data-row=add]', list);
      if (next) next.focus();
      return;
    }
    const other = action === 'up' ? row.previousElementSibling : row.nextElementSibling;
    if (!other) return;
    if (action === 'up') other.before(row);
    else other.after(row);
    button.focus(); // moving the row took the keyboard away
  }

  /* The rows of a list as they are typed: [{name, title, text, bar}, ...]. Rows without any words are left out. */
  function readRows(form, kind) {
    return [...form.querySelectorAll(`[data-list="${kind}"] li`)].map(row => {
      const values = { bar: +row.dataset.bar, row };
      row.querySelectorAll('input').forEach(input => {
        values[input.dataset.partOf] = input.value.trim();
      });
      return values;
    }).filter(({ name, title, text }) => name || title || text || kind === 'parts');
  }

  /* The first row with an empty box, or nothing. A half-written row must not get lost without a word. */
  function findEmptyInput(rows) {
    const inputs = rows.flatMap(({ row }) => [...row.querySelectorAll('input')]);
    return inputs.find(input => !input.value.trim());
  }

  function openDetails() {
    const { session } = Editor;
    const { page } = session;
    const form = Editor.openForm({
      title: 'Page details',
      html: Editor.field({ name: 'title', label: 'Title', value: session.t })
        + Editor.field({ name: 'composer', label: 'Composer', value: session.by })
        + '<div class="ed-pair">'
        + Editor.field({ name: 'key', label: 'Key', help: 'For example: A minor', value: page.key })
        + Editor.field({ name: 'beat', label: 'Beat', help: 'For example: 3 beats', value: page.beat })
        + '</div>'
        + rowList('parts', 'Parts', page.parts.length
          ? 'The bars of a removed part go to the part before it.'
          : 'No parts yet. To add one, choose a bar and press “New part starts here”.', page.parts)
        + rowList('before', 'Before you play', 'What to know first. For example: Reach. The chords stay within a seventh.', page.before)
        + rowList('ready', 'You are ready when', 'A checklist. For example: Bar 21 arrives in time, three times in a row.', page.ready)
        + '<p class="ed-error" id="ed-rows-error" role="alert" hidden></p>',
      button: 'Save',
      send: (values, sent) => saveDetails(trimmed(values), sent),
    });
    form.addEventListener('click', changeRows);
  }

  function saveDetails(values, form) {
    if (!values.title) return { title: 'A song needs a title.' };
    const parts = readRows(form, 'parts');
    const before = readRows(form, 'before');
    const ready = readRows(form, 'ready');
    const empty = findEmptyInput([...parts, ...before]);
    if (empty) {
      const error = $('#ed-rows-error', form);
      error.textContent = 'One box is still empty. Fill it in, or remove its row.';
      error.hidden = false;
      empty.focus();
      return {};
    }
    const page = {
      ...Editor.session.page,
      key: values.key,
      beat: values.beat,
      parts: Editor.rules.coverAll(parts.map(({ bar, name }) => [bar, name])),
      before: before.map(({ title, text }) => [title, text]),
      ready: ready.map(({ text }) => text),
    };
    Editor.commit({ page, t: values.title, by: values.composer }, 'Page details changed.');
    return null;
  }

  Object.assign(Editor, { openNote, deleteNote, addNoteButtons, openPart, openDetails });
})();
