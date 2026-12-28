/* Rubato: how late (+) or early (-) each hand is at a moment of the score, in seconds.
   The marks come from core/story.js: [from bar, to bar, peak bar, kind, seconds, ...].
   Kinds: r = slow down, p = press forward, h = only the right hand lingers, b = both hands bend. */
(() => {
  const {state} = Core;

  /* A smooth curve from 0 to 1. */
  function ease(x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return (1 - Math.cos(Math.PI * x)) / 2;
  }

  /* When a place in a bar comes: 4.5 is the middle of bar 4. */
  function timeOfPlace(place) {
    const {geo, all} = state.piece;
    const number = Math.floor(place);
    const index = geo.findIndex(bar => bar[0] === number);
    if (index < 0) return all[1];
    const start = geo[index][1];
    return start + (place - number) * (Core.barEnd(index) - start);
  }

  /* The marks of the open song with times: A start, K peak, B end. */
  function bends() {
    const piece = state.piece;
    if (!piece || !piece.geo) return [];
    if (piece.bends) return piece.bends;
    const story = window.STORY[state.song.id] || {};
    const marks = story.rub ? story.rub.marks : [];
    piece.bends = marks.map(([from, to, peak, kind, amt]) => {
      const A = timeOfPlace(from);
      const B = Core.barTime(to + 1);
      const K = Math.min(B, Math.max(A, kind === 'r' ? B : timeOfPlace(peak)));
      return {A, B, K, kind, amt};
    });
    return piece.bends;
  }

  /* hand: 0 = right, 1 = left */
  function late(time, hand) {
    let sum = 0;
    for (const {A, B, K, kind, amt} of bends()) {
      if (time <= A || (kind === 'h' && hand)) continue;
      if (kind === 'r') {
        // slowing down is not given back: everything after it is later
        sum += amt * (time >= B ? 1 : ((time - A) / (B - A)) ** 2);
      } else if (time < B) {
        const direction = kind === 'p' ? -1 : 1;
        sum += direction * amt * (time < K ? ease((time - A) / (K - A)) : 1 - ease((time - K) / (B - K)));
      }
    }
    return sum;
  }

  /* Above 0 = taking time, below 0 = giving it back. */
  const stretch = time => (late(time + .06, 0) - late(time - .06, 0)) / .12;

  Object.assign(Core, {bends, late, stretch});
})();
