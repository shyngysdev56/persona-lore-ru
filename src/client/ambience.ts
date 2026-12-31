/** Звуки комнаты для LOFI: дождь, ветер, огонь, волны, поезд, сверчки. Всё считается на месте, файлов нет. */
export const SOUNDS = ['rain', 'wind', 'fire', 'waves', 'train', 'crickets'] as const;
export type Sound = (typeof SOUNDS)[number];
export type Levels = Partial<Record<Sound, number>>;

const TOUCH = ['pointerdown', 'pointerup', 'keydown'] as const;
/** До первого нажатия на странице браузер не даёт даже создать звук. */
const early = () => navigator.userActivation?.hasBeenActive === false;
let ctx: AudioContext | undefined;
let later: Levels | null = null;
const on = new Map<Sound, GainNode>();

function ready(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    /* Без нажатия браузер звук не даёт: просыпаемся с первым касанием. */
    const wake = () => { if (ctx!.state === 'suspended') void ctx!.resume(); };
    TOUCH.forEach((t) => addEventListener(t, wake));
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Готовит кусок длиной sec, который повторяется без щелчка: хвост перетекает в начало. */
function loop(c: AudioContext, sec: number, fill: (d: Float32Array, rate: number) => void): AudioBufferSourceNode {
  const n = Math.floor(sec * c.sampleRate), over = Math.floor(0.25 * c.sampleRate), long = new Float32Array(n + over);
  fill(long, c.sampleRate);
  const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  d.set(long.subarray(0, n));
  for (let i = 0; i < over; i++) { const k = i / over; d[i] = long[i]! * Math.sqrt(k) + long[n + i]! * Math.sqrt(1 - k); }
  const s = c.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  s.start();
  return s;
}
const white = () => Math.random() * 2 - 1;
/** Глухой шум: каждый отсчёт тянется за предыдущим. */
const brown = (d: Float32Array, vol = 1) => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + 0.02 * white()) / 1.02; d[i]! += v * 3.5 * vol; } };
/** Короткие щелчки в случайных местах: капли, треск. */
const clicks = (d: Float32Array, rate: number, perSec: number, len: number, vol: number) => {
  for (let k = 0; k < (d.length / rate) * perSec; k++) {
    const at = Math.floor(Math.random() * d.length), v = vol * Math.random() ** 3, n = len * rate * (0.4 + Math.random());
    for (let i = 0; i < n * 4 && at + i < d.length; i++) d[at + i]! += white() * v * Math.exp(-i / n);
  }
};
const filter = (c: AudioContext, type: BiquadFilterType, hz: number, q = 0.7) => { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; return f; };

const MAKE: Record<Sound, (c: AudioContext, out: AudioNode) => void> = {
  rain: (c, out) => loop(c, 9, (d, r) => { for (let i = 0; i < d.length; i++) d[i] = white() * 0.16; clicks(d, r, 90, 0.004, 0.9); }).connect(filter(c, 'highpass', 500)).connect(filter(c, 'lowpass', 6500)).connect(out),
  wind: (c, out) => {
    const f = filter(c, 'bandpass', 420, 0.8), sway = c.createOscillator(), depth = c.createGain();
    sway.frequency.value = 0.09;
    depth.gain.value = 230;
    sway.connect(depth).connect(f.frequency);
    sway.start();
    loop(c, 11, (d) => brown(d, 2.4)).connect(f).connect(out);
  },
  fire: (c, out) => loop(c, 10, (d, r) => { brown(d, 0.5); clicks(d, r, 9, 0.003, 1.6); }).connect(filter(c, 'lowpass', 5200)).connect(out),
  waves: (c, out) => loop(c, 18, (d, r) => { for (let i = 0; i < d.length; i++) d[i] = white() * 0.5 * (0.12 + 0.88 * Math.sin((Math.PI * i) / r / 9) ** 4); }).connect(filter(c, 'lowpass', 900, 0.4)).connect(out),
  train: (c, out) => loop(c, 4.8, (d, r) => {
    brown(d, 0.9);
    /* Два удара на стыке рельсов, потом пауза. */
    for (let t = 0; t < d.length / r; t += 1.2) for (const k of [0, 0.17]) {
      const at = Math.floor((t + k) * r), n = 0.035 * r;
      for (let i = 0; i < n * 5 && at + i < d.length; i++) d[at + i]! += (Math.sin((i / r) * 2 * Math.PI * 88) * 0.5 + white() * 0.35) * Math.exp(-i / n);
    }
  }).connect(filter(c, 'lowpass', 1100)).connect(out),
  crickets: (c, out) => loop(c, 5.6, (d, r) => {
    for (const [hz, from, vol] of [[4300, 0, 0.14], [4750, 0.31, 0.08]] as const) for (let t = from; t < d.length / r; t += 0.7) for (let p = 0; p < 3; p++) {
      const at = Math.floor((t + p * 0.055) * r), n = 0.04 * r;
      for (let i = 0; i < n && at + i < d.length; i++) d[at + i]! += Math.sin((i / r) * 2 * Math.PI * hz) * Math.sin((Math.PI * i) / n) * vol;
    }
  }).connect(out),
};

/** Ставит громкость каждого звука, 0–100. Чего нет в списке, то стихает. */
export function mix(want: Levels): void {
  const levels = { ...want };
  if (early()) {
    if (!later) TOUCH.forEach((t) => addEventListener(t, begin));
    later = levels;
    return;
  }
  for (const s of SOUNDS) {
    const v = (levels[s] ?? 0) / 100;
    let g = on.get(s);
    if (!g) {
      if (!v) continue;
      const c = ready();
      g = c.createGain();
      g.gain.value = 0;
      g.connect(c.destination);
      MAKE[s](c, g);
      on.set(s, g);
    }
    const c = ready();
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setTargetAtTime(v ** 1.6 * 0.7, c.currentTime, 0.35);
  }
}

/** Первое нажатие: включаем то, что было выбрано в прошлый раз. */
function begin(): void {
  if (early() || !later) return;
  TOUCH.forEach((t) => removeEventListener(t, begin));
  const levels = later;
  later = null;
  mix(levels);
}

/** Колокольчик таймера: звенит, даже если звук меню выключен. */
export function bell(): void {
  const c = ready();
  [659, 988, 1319].forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.24;
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 1.9);
  });
}
/** Готовит звук во время нажатия, чтобы колокольчик сработал и через полчаса. */
export const wake = (): void => { ready(); };
