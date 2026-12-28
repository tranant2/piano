/* What the notes themselves tell: which bars come back, and how busy each bar is. */
(() => {
  const {state} = Core;

  /* ---- which bars come back? ---- */

  /* What happens in each bar as text, so two bars can be compared. */
  function barTexts() {
    const {geo, notes} = state.piece;
    return geo.map((bar, index) => {
      const start = bar[1];
      const end = Core.barEnd(index);
      const hands = [[], []];
      notes.forEach(([time, , pitch, hand]) => {
        if (time < start - .03 || time >= end - .03) return;
        hands[hand ? 1 : 0].push(Math.round((time - start) * 12) + ':' + pitch);
      });
      return hands.map(hand => hand.sort().join()).join('|');
    });
  }

  /* How far the bars at index go on like the bars at earlier. A few changed bars may stand between them. */
  function followRepeat(texts, index, earlier) {
    let length = 0;
    let changed = [];
    for (let step = 0; index + step < texts.length && earlier + step < index; step++) {
      if (texts[index + step] === texts[earlier + step]) {
        length = step + 1;
      } else {
        changed.push(index + step);
        if (changed.length > Math.max(1, (step + 1) / 4)) break;
      }
    }
    changed = changed.filter(bar => bar < index + length);
    return {earlier, length, changed, same: length - changed.length};
  }

  /* [{a, b, of, to, diff}]: bars a to b repeat the bars from "of" to "to"; diff = bars that changed. */
  function repeats() {
    const piece = state.piece;
    if (!piece || !piece.geo) return [];
    if (piece.repeats) return piece.repeats;

    const numbers = piece.geo.map(bar => bar[0]);
    const texts = barTexts();
    const found = [];
    const isRepeat = new Set(); // these bars point to an earlier place already
    let index = 0;
    while (index < texts.length) {
      let best = null;
      for (let earlier = 0; earlier < index; earlier++) {
        if (isRepeat.has(earlier) || texts[index] !== texts[earlier]) continue;
        const repeat = followRepeat(texts, index, earlier);
        // fewer than four equal bars are not worth telling
        if (repeat.same >= 4 && (!best || repeat.same > best.same)) best = repeat;
      }
      if (!best) {
        index++;
        continue;
      }
      const end = index + best.length;
      for (let bar = index; bar < end; bar++) {
        if (!best.changed.includes(bar)) isRepeat.add(bar);
      }
      found.push({
        a: numbers[index],
        b: numbers[end - 1],
        of: numbers[best.earlier],
        to: numbers[best.earlier + best.length - 1],
        diff: best.changed.map(bar => numbers[bar]),
      });
      index = end;
    }
    piece.repeats = found;
    return found;
  }

  /* ---- how busy each bar is: notes per beat of time, plus big jumps in one hand ---- */

  /* Pieces of time as [start, end, bar]. A score without bars is cut every two seconds. */
  function timeSlices() {
    const {geo, all: [start, end]} = state.piece;
    if (geo) return geo.map((bar, index) => [bar[1], Core.barEnd(index), bar[0]]);
    return Array.from({length: Math.ceil((end - start) / 2)}, (_, i) => {
      const from = start + i * 2;
      return [from, Math.min(end, from + 2), 0];
    });
  }

  /* The size of the big, quick jumps inside each hand, in octaves. */
  function jumps(notes) {
    let sum = 0;
    for (const hand of [0, 1]) {
      const own = notes.filter(note => note[3] === hand);
      for (let i = 1; i < own.length; i++) {
        const distance = Math.abs(own[i][2] - own[i - 1][2]);
        const time = own[i][0] - own[i - 1][0];
        if (distance > 9 && time > .03 && time < .9) sum += distance / 12;
      }
    }
    return sum;
  }

  /* [{t, e, bar, v}]: start, end, bar number, and v from 0 (calm) to 1 (busiest). */
  function effort() {
    const piece = state.piece;
    if (!piece) return [];
    if (piece.effort) return piece.effort;

    const slices = timeSlices();
    const values = slices.map(([start, end]) => {
      const notes = piece.notes.filter(note => note[4] && note[0] >= start - .02 && note[0] < end - .02);
      return (notes.length + jumps(notes) * 2) / Math.max(.5, end - start);
    });
    // measured against a very busy bar, not the busiest, so one wild bar does not make the rest look calm
    const busy = [...values].sort((a, b) => a - b)[Math.floor(values.length * .97)] || 1;
    piece.effort = slices.map(([t, e, bar], i) => ({t, e, bar, v: Math.min(1, values[i] / busy)}));
    return piece.effort;
  }

  Object.assign(Core, {repeats, effort});
})();
