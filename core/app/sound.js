/* The piano sound. Every note is the nearest recorded note (core/sounds.js), played faster or slower. */
(() => {
  let context = null;
  let output = null;
  let ready = null;
  let sources = []; // what sounds now, or is about to
  const recordings = {}; // by midi number

  async function setup() {
    context = new (window.AudioContext || window.webkitAudioContext)();
    output = context.createGain();
    output.gain.value = 1.15;
    const compressor = context.createDynamicsCompressor();
    output.connect(compressor);
    compressor.connect(context.destination);
    await Promise.all(Object.entries(window.SAMPLES).map(async ([midi, base64]) => {
      const text = atob(base64);
      const bytes = new Uint8Array(text.length);
      for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
      recordings[midi] = await context.decodeAudioData(bytes.buffer);
    }));
  }

  const setupOnce = () => ready ??= setup();

  async function soundReady() {
    await setupOnce();
    await context.resume();
  }

  /* iPad and iPhone: sound must be switched on by a real touch, and should not be cut by the silent switch. */
  function wake() {
    if (!context) setupOnce();
    if (context && context.state !== 'running') context.resume().catch(() => {});
  }
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch (e) {
    // only a wish: sound works without it
  }
  for (const event of ['touchend', 'click', 'keydown']) {
    document.addEventListener(event, wake, {passive: true, capture: true});
  }

  /* The clock of the sound, in seconds. */
  const soundTime = () => context.currentTime;

  function playSound(midi, when, length, volume) {
    let nearest = 0;
    let smallest = 99;
    for (const key in recordings) {
      const distance = Math.abs(key - midi);
      if (distance < smallest) {
        smallest = distance;
        nearest = +key;
      }
    }
    const end = when + Math.max(.06, length);
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = recordings[nearest];
    source.playbackRate.value = 2 ** ((midi - nearest) / 12);
    gain.gain.setValueAtTime(volume, when);
    gain.gain.setValueAtTime(volume, end);
    gain.gain.exponentialRampToValueAtTime(.001, end + .25);
    source.connect(gain).connect(output);
    source.start(when);
    source.stop(end + .3);
    sources.push(source);
    source.onended = () => {
      sources = sources.filter(other => other !== source);
    };
  }

  function stopSounds() {
    sources.forEach(source => {
      try {
        source.stop();
      } catch (e) {
        // it had stopped by itself
      }
    });
    sources = [];
  }

  /* One key, at once. */
  async function tone(midi) {
    await soundReady();
    playSound(midi, soundTime() + .01, .9, .5);
  }

  Object.assign(Core, {soundReady, soundTime, playSound, stopSounds, tone});
})();
