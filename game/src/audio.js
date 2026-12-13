// Tiny WebAudio kitchen sounds, synthesized — no audio files, no network.
let ctx = null;
export function blip(kind) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { play: [523, 784], ripe: [659, 880, 1175], hurt: [196, 147], gold: [988, 1319], end: [392] };
    (notes[kind] || notes.play).forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.07 + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.07); o.stop(ctx.currentTime + i * 0.07 + 0.2);
    });
  } catch { /* sound is optional */ }
}
