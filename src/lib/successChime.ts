/** A short, pleasant "saved" chime (three rising notes), synthesized with WebAudio. No audio files. */
export function successChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    void ctx.resume?.();
    const t0 = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    // C5, E5, G5 then a soft high C6 sparkle
    [[523.25, 0], [659.25, 0.11], [783.99, 0.22], [1046.5, 0.36]].forEach(([f, d], i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 3 ? "triangle" : "sine";
      osc.frequency.value = f;
      const t = t0 + d;
      const len = i === 3 ? 0.55 : 0.32;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(i === 3 ? 0.5 : 0.9, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + len + 0.05);
    });
    setTimeout(() => void ctx.close?.(), 1500);
  } catch {
    /* sound is a bonus */
  }
}
