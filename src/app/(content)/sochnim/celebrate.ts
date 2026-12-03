"use client";
/**
 * Quick (~2.2s) celebration when a package is built: balloons float up and pop into confetti, plus a short
 * self-synthesized "woo-hoo" (WebAudio, no audio files). Overlay is pointer-events:none and removes itself.
 * prefers-reduced-motion: no animation (the sound still plays, it is triggered by the agent's own click).
 */

export function woohoo() {
  try {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const ctx: AudioContext = new AC();
    const out = ctx.createGain();
    out.gain.value = 0.18;
    out.connect(ctx.destination);
    const t0 = ctx.currentTime + 0.02;
    // a voice-like "woo" (rising) then "hoo!" (higher, rising then falling), with a little vibrato
    const voice = (start: number, dur: number, f: [number, number, number]) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      const g = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 7;
      lfoG.gain.value = 12;
      lfo.connect(lfoG).connect(o.frequency);
      o.frequency.setValueAtTime(f[0], start);
      o.frequency.exponentialRampToValueAtTime(f[1], start + dur * 0.6);
      o.frequency.exponentialRampToValueAtTime(f[2], start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(1, start + 0.04);
      g.gain.setValueAtTime(1, start + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(out);
      o.start(start);
      lfo.start(start);
      o.stop(start + dur + 0.05);
      lfo.stop(start + dur + 0.05);
    };
    voice(t0, 0.32, [330, 520, 560]);
    voice(t0 + 0.36, 0.45, [480, 880, 700]);
    // balloon pops: short filtered noise bursts
    const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
    const ch = noise.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 3);
    [0.9, 1.1, 1.28, 1.5, 1.7].forEach(at => {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1400 + Math.random() * 1600;
      const g = ctx.createGain();
      g.gain.value = 1.6;
      s.connect(bp).connect(g).connect(out);
      s.start(t0 + at);
    });
    window.setTimeout(() => ctx.close().catch(() => undefined), 2600);
  } catch {
    /* sound is optional */
  }
}

const COLORS = ["#FF4D00", "#FF2D55", "#FFB800", "#00C2FF", "#7C4DFF", "#00D68F", "#FF8A00"];

export function celebrate(opts: { sound?: boolean } = {}) {
  if (typeof window === "undefined") return;
  if (opts.sound !== false) woohoo();
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  const c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  c.dataset.testid = "celebration";
  c.width = W * dpr;
  c.height = H * dpr;
  Object.assign(c.style, { position: "fixed", inset: "0", width: W + "px", height: H + "px", pointerEvents: "none", zIndex: "9999" });
  document.body.appendChild(c);
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);

  type Balloon = { x: number; y: number; r: number; vy: number; sway: number; ph: number; color: string; pop: number; popped: boolean };
  type Bit = { x: number; y: number; vx: number; vy: number; s: number; rot: number; vr: number; color: string; life: number };
  const n = W < 500 ? 9 : 13;
  const balloons: Balloon[] = Array.from({ length: n }, (_, i) => ({
    x: (W / n) * (i + 0.5) + (Math.random() - 0.5) * 20,
    y: H + 40 + Math.random() * 120,
    r: 20 + Math.random() * 10,
    vy: H / (1.1 + Math.random() * 0.5), // px per second
    sway: 10 + Math.random() * 14,
    ph: Math.random() * 6,
    color: COLORS[i % COLORS.length],
    pop: 0.75 + Math.random() * 1.0,
    popped: false,
  }));
  const bits: Bit[] = [];
  const burst = (x: number, y: number, color: string, k = 16) => {
    for (let i = 0; i < k; i++) {
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, s: 4 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, color: Math.random() < 0.5 ? color : COLORS[(Math.random() * COLORS.length) | 0], life: 1 });
    }
  };
  // a light shower from the top
  for (let i = 0; i < 40; i++) bits.push({ x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 160, s: 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, color: COLORS[i % COLORS.length], life: 1 });

  const T = 2.2;
  let start = 0, last = 0;
  const frame = (ts: number) => {
    if (!start) start = last = ts;
    const t = (ts - start) / 1000, dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    g.clearRect(0, 0, W, H);
    const fade = t > T - 0.4 ? Math.max(0, (T - t) / 0.4) : 1;
    g.globalAlpha = fade;
    for (const b of balloons) {
      if (b.popped) continue;
      b.y -= b.vy * dt;
      const x = b.x + Math.sin(t * 3 + b.ph) * b.sway;
      if (t >= b.pop || b.y < -b.r * 2) {
        b.popped = true;
        if (b.y > -b.r) {
          burst(x, b.y, b.color);
          g.beginPath();
          g.arc(x, b.y, b.r * 1.4, 0, Math.PI * 2);
          g.strokeStyle = b.color;
          g.lineWidth = 3;
          g.stroke();
        }
        continue;
      }
      // string
      g.beginPath();
      g.moveTo(x, b.y + b.r * 1.2);
      g.quadraticCurveTo(x + Math.sin(t * 5 + b.ph) * 8, b.y + b.r * 2.2, x, b.y + b.r * 3.2);
      g.strokeStyle = "rgba(15,23,42,0.35)";
      g.lineWidth = 1.2;
      g.stroke();
      // body + knot + shine
      g.beginPath();
      g.ellipse(x, b.y, b.r, b.r * 1.2, 0, 0, Math.PI * 2);
      g.fillStyle = b.color;
      g.fill();
      g.beginPath();
      g.moveTo(x - 4, b.y + b.r * 1.25);
      g.lineTo(x + 4, b.y + b.r * 1.25);
      g.lineTo(x, b.y + b.r * 1.1);
      g.fill();
      g.beginPath();
      g.ellipse(x - b.r * 0.35, b.y - b.r * 0.45, b.r * 0.18, b.r * 0.32, -0.5, 0, Math.PI * 2);
      g.fillStyle = "rgba(255,255,255,0.55)";
      g.fill();
    }
    for (const p of bits) {
      p.vy += 420 * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      g.restore();
    }
    g.globalAlpha = 1;
    if (t < T) requestAnimationFrame(frame);
    else c.remove();
  };
  requestAnimationFrame(frame);
}
