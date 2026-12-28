/* FOREIGN WORDS: tap one to read what it means and what to do. The words themselves are in core/words.js:
   [names with "|" between them, language, how to say it, meaning, what to do] */
(() => {
  const { $, esc } = Core;

  const namesOf = word => word[0].split('|');

  /* ---- finding words in a text ---- */

  // Every name in small letters, with its place in WORDS. Made when it is first needed.
  let dictionary = null;

  function lookUp(name) {
    if (!dictionary) {
      dictionary = new Map();
      window.WORDS.forEach((word, i) => {
        namesOf(word).forEach(each => dictionary.set(each.toLowerCase(), i));
      });
    }
    return dictionary.get(name) ?? dictionary.get(name.replace(/\.$/, ''));
  }

  /* the entries for a piece of text such as "dim. e poco rall." */
  function terms(text) {
    const parts = text.toLowerCase().replace(/[,…]|\.\s*\.\s*\.?/g, ' ').trim().split(/\s+/);
    const found = [];
    let start = 0;
    while (start < parts.length) {
      // The longest name wins: "poco a poco" before "poco".
      let length = Math.min(5, parts.length - start);
      while (length > 0) {
        const entryIndex = lookUp(parts.slice(start, start + length).join(' '));
        if (entryIndex != null) {
          if (!found.includes(entryIndex)) found.push(entryIndex);
          break;
        }
        length--;
      }
      start += length || 1;
    }
    return found;
  }

  /* ---- words in the score ---- */

  /* every word printed in this score: its line, text, box, bar and entries */
  function where() {
    const { song, piece } = Core;
    if (!piece || !piece.geo) return [];
    const printed = (window.WHERE || {})[song.m || song.id] || [];
    // On scanned pages the heights are in % of the page, which is taller than wide.
    const stretch = piece.src ? piece.tall : 1;
    return printed.map(([line, text, x, y, w, h]) => {
      const bars = piece.geo.filter(g => `${g[2]}-${g[7]}` == line);
      if (!bars.length) return null;
      const bar = bars.find(g => x < g[4] - .5) || bars[bars.length - 1];
      return { l: line, t: text, x, y: y * stretch, w, h: h * stretch, bar: bar[0], k: terms(text) };
    }).filter(word => word && word.k.length);
  }

  /* a tap area over every word in the score */
  function taps(score) {
    const margin = Core.piece.src ? .5 : .9;
    where().forEach(word => {
      const svg = $(`.line[data-l="${word.l}"]>svg`, score);
      if (!svg) return;
      // Pedal signs are everywhere, so the Tab key skips them.
      const isPedal = word.t == 'Ped.';
      const area = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      area.setAttribute('class', isPedal ? 'word ped' : 'word');
      area.dataset.word = word.t;
      area.dataset.bar = word.bar;
      area.setAttribute('role', 'button');
      if (!isPedal) area.setAttribute('tabindex', '0');
      area.setAttribute('aria-label', `What does ${word.t} mean?`);
      area.innerHTML = `<rect x="${word.x - margin}" y="${word.y - margin}"`
        + ` width="${word.w + 2 * margin}" height="${word.h + 2 * margin}" rx=".5"/>`
        + `<path d="M${word.x} ${word.y + word.h + margin * .55}h${word.w}"/>`;
      svg.append(area);
    });
  }

  /* ---- words inside the notes ---- */

  // Names that are also plain English, or too common to underline every time
  const NOT_LINKED = new RegExp('^(turn|fine|tempo|sempre|quasi|alla|senza|animer|left hand|right hand|pedal|piano'
    + '|forte|ped\\. \\*|lent|trills?|grace notes?|largo|moved|rubato|anima)$', 'i');

  let linkPattern = null;

  // Finds any name as a whole word. Longer names come first, so they win.
  function makeLinkPattern() {
    const names = [...new Set(window.WORDS.flatMap(namesOf))]
      .filter(name => name.length > 3 && !NOT_LINKED.test(name))
      .sort((a, b) => b.length - a.length)
      .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`(^|[^\\p{L}])(${names.join('|')})(?![\\p{L}])`, 'giu');
  }

  /* underline the foreign words inside the notes */
  function link(root) {
    linkPattern ??= makeLinkPattern();
    const skip = 'button,a,svg,.w,h1,h2,.line,.sheets';
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: node => node.parentNode.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    // Collect first: changing the page while walking through it would lose the place.
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach(node => {
      const html = esc(node.data);
      const linked = html.replace(linkPattern, (match, before, name) =>
        `${before}<button class="w" data-word="${name}">${name}</button>`);
      if (linked == html) return;
      const holder = document.createElement('span');
      holder.innerHTML = linked;
      node.replaceWith(...holder.childNodes);
    });
  }

  /* ---- glossary on the Start page ---- */

  // Little words such as "poco" say nothing alone. They are left out when they stand in a longer sign.
  function isSmallWord(entryIndex) {
    const word = window.WORDS[entryIndex];
    const name = namesOf(word)[0];
    return /^(e|con|più|meno|molto|poco|sempre)\|?/i.test(word[0]) && name.length < 7 && !name.includes(' ');
  }

  // [[entry, [bars]], ...] in the order of the score
  function wordsWithBars() {
    const barsOf = new Map();
    where().forEach(word => {
      word.k.forEach(entryIndex => {
        if (word.k.length > 1 && isSmallWord(entryIndex)) return;
        if (!barsOf.has(entryIndex)) barsOf.set(entryIndex, []);
        barsOf.get(entryIndex).push(word.bar);
      });
    });
    return [...barsOf].sort((a, b) => Math.min(...a[1]) - Math.min(...b[1]));
  }

  function glossaryButton([entryIndex, allBars]) {
    const word = window.WORDS[entryIndex];
    const name = esc(namesOf(word)[0]);
    const bars = [...new Set(allBars)].sort((a, b) => a - b);
    let place = 'throughout';
    if (!word[0].startsWith('Pedal')) {
      const more = bars.length > 4 ? ' and more' : '';
      place = `${bars.length > 1 ? 'bars' : 'bar'} ${esc(bars.slice(0, 4).join(', '))}${more}`;
    }
    return `<button data-word="${name}" data-k="${entryIndex}"><b>${name}</b><small>${place}</small></button>`;
  }

  /* the words of this score, on the Start page, and a search for any word */
  function words2() {
    const found = wordsWithBars();
    const list = found.length
      ? '<p>Tap one to see what it means and what to do. You can also tap it in the music.</p>'
        + `<div>${found.map(glossaryButton).join('')}</div>`
      : '';
    return '<section class="glossary">'
      + `<h2>${found.length ? 'Words and signs in this score' : 'Words and signs'}</h2>${list}`
      + '<details><summary>Look up any word</summary>'
      + '<input type="search" placeholder="Type a word, for example rit." aria-label="Look up a word">'
      + '<div class="found"></div></details></section>';
  }

  // Up to six words. The search looks in the names, and from four letters on also in the meanings.
  function searchWords(query) {
    const startsWithQuery = ({ word }) => word[0].toLowerCase().startsWith(query);
    return window.WORDS.map((word, entryIndex) => ({ word, entryIndex }))
      .filter(({ word }) => word[0].toLowerCase().includes(query)
        || query.length > 3 && word[3].toLowerCase().includes(query))
      .sort((a, b) => startsWithQuery(b) - startsWithQuery(a))
      .slice(0, 6);
  }

  function showSearch(glossary, query) {
    let html = '';
    if (query) {
      html = searchWords(query).map(({ entryIndex }) => entry(entryIndex)).join('')
        || '<p>No such word here. Check the spelling, or try its first letters.</p>';
    }
    $('.found', glossary).innerHTML = html;
  }

  /* ---- the card that explains a word ---- */

  /* one word with its meaning */
  function entry(entryIndex) {
    const word = window.WORDS[entryIndex];
    const [, language, say, meaning, action] = word;
    let sound = '';
    if (say) sound = /^(from|also)/.test(say) ? `, ${esc(say)}` : `, say “${esc(say)}”`;
    return `<section><h3>${esc(namesOf(word)[0])}</h3><p class="lang">${esc(language)}${sound}</p>`
      + `<dl><dt>Means</dt><dd>${esc(meaning)}</dd><dt>Do</dt><dd>${esc(action)}</dd></dl></section>`;
  }

  // Below the word, or above it when there is no room. On a phone the style sheet places the card.
  function placeCard(card, opener) {
    if (innerWidth <= 640) return;
    const word = opener.getBoundingClientRect();
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const centred = word.left + word.width / 2 - width / 2;
    const fitsBelow = word.bottom + height + 14 < innerHeight - 70;
    card.style.left = `${Math.max(12, Math.min(centred, innerWidth - width - 12))}px`;
    card.style.top = `${fitsBelow ? word.bottom + 8 : Math.max(70, word.top - height - 8)}px`;
  }

  // The word that opened the card. The keyboard goes back to it afterwards.
  let cardOpener = null;

  /* open the card for a word. entryIndex is given when the entry is already known */
  function explain(opener, text, entryIndex) {
    unexplain();
    const found = entryIndex != null ? [+entryIndex] : terms(text);
    if (!found.length) return;
    const bar = opener.dataset.bar;
    const phrase = found.length > 1 ? `<p class="phrase">${esc(text)}</p>` : '';
    const hear = bar
      ? `<button class="hear" data-hear="${esc(bar)}">Hear it, from bar ${Math.max(1, bar - 1)}</button>`
      : '';
    const card = document.createElement('div');
    card.className = 'explain';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', text);
    card.innerHTML = `<button class="x" aria-label="Close">×</button>${phrase}${found.map(entry).join('')}${hear}`;
    document.body.append(card);
    opener.classList.add('open');
    placeCard(card, opener);
    cardOpener = opener;
    $('.x', card).focus({ preventScroll: true });
  }

  /* close the card. goBack: put the keyboard back on the word */
  function unexplain(goBack) {
    const card = $('.explain');
    if (!card) return;
    card.remove();
    document.querySelectorAll('.open').forEach(el => el.classList.remove('open'));
    if (goBack && cardOpener && cardOpener.isConnected) cardOpener.focus({ preventScroll: true });
  }

  /* ---- one place that listens for taps, everywhere in the app ---- */

  function hearFromBar(bar) {
    unexplain();
    Core.seek(Core.barTime(Math.max(1, bar - 1)));
    if (!Core.playing) Core.toggle();
  }

  // Runs before all other listeners (true at the end), so a word in the score does not also start the music.
  document.addEventListener('click', event => {
    const word = event.target.closest('[data-word]');
    if (word && !word.closest('.explain')) {
      event.stopPropagation();
      event.preventDefault();
      const wasOpen = word.classList.contains('open');
      unexplain();
      if (!wasOpen) explain(word, word.dataset.word, word.dataset.k);
      return;
    }
    const hearButton = event.target.closest('[data-hear]');
    if (hearButton) hearFromBar(+hearButton.dataset.hear);
    else if (event.target.closest('.explain .x')) unexplain(true);
    else if (!event.target.closest('.explain')) unexplain();
  }, true);

  document.addEventListener('keydown', event => {
    const { key, target } = event;
    if (key == 'Escape') {
      unexplain(true);
      return;
    }
    // Words in the score are drawings, not buttons, so they need their own keys.
    if ((key == 'Enter' || key == ' ') && target.matches && target.matches('g.word')) {
      event.preventDefault();
      event.stopPropagation();
      explain(target, target.dataset.word);
    }
  }, true);

  document.addEventListener('scroll', () => {
    if (innerWidth > 640) unexplain();
  }, { passive: true });

  document.addEventListener('input', event => {
    const glossary = event.target.closest('.glossary');
    if (glossary) showSearch(glossary, event.target.value.trim().toLowerCase());
  });

  Object.assign(UI, { terms, where, taps, link, words2, entry, explain, unexplain });
})();
