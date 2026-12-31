/** Звуки меню. Всё собирается на лету из шума и простых волн, файлов из игры здесь нет. */
import { prefs } from './prefs.svelte';

type Name = 'tick' | 'hit' | 'slash' | 'rip' | 'enter' | 'lock' | 'step' | 'drape' | 'keys';
let ctx: AudioContext | null = null;
let noise: AudioBuffer;
let last = 0;

function ready(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Шорох: полоса шума, которая скользит от частоты a к частоте b. */
function hiss(a: number, b: number, len: number, vol: number, at = 0) {
  const c = ready(), t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise;
  s.loop = len > 0.3;
  f.type = 'bandpass';
  f.Q.value = 1.1;
  f.frequency.setValueAtTime(a, t);
  f.frequency.exponentialRampToValueAtTime(b, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(c.destination);
  s.start(t, Math.random() * 0.2);
  s.stop(t + len);
}

function tone(type: OscillatorType, a: number, b: number, len: number, vol: number, at = 0) {
  const c = ready(), t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + len);
}

const knife: Record<Name, () => void> = {
  lock: () => { hiss(2600, 1200, 0.04, 0.3); tone('square', 210, 120, 0.05, 0.1, 0.02); hiss(1800, 500, 0.09, 0.34, 0.3); tone('triangle', 130, 60, 0.3, 0.3, 0.32); hiss(300, 160, 1.1, 0.2, 0.7); },
  step: () => { hiss(420, 160, 0.09, 0.16); tone('sine', 95, 50, 0.09, 0.16); },
  drape: () => hiss(700, 2400, 0.6, 0.1),
  keys: () => [2100, 2650, 1850, 3100].forEach((f, i) => tone('triangle', f, f * 0.98, 0.22, 0.05, i * 0.07)),
  tick: () => hiss(3800, 2600, 0.035, 0.1),
  hit: () => { hiss(2200, 500, 0.08, 0.22); tone('triangle', 190, 70, 0.11, 0.22); },
  slash: () => { hiss(900, 6500, 0.2, 0.2); tone('sawtooth', 120, 55, 0.16, 0.06, 0.05); },
  rip: () => { hiss(1500, 4200, 0.1, 0.2); hiss(2600, 900, 0.12, 0.16, 0.07); },
  enter: () => { hiss(500, 7000, 0.32, 0.24); [196, 233, 294].forEach((f, i) => tone('triangle', f, f, 0.34, 0.12, 0.1 + i * 0.07)); },
};
/** Persona 3: вместо взмаха ножа накат и откат волны. */
const water: Record<Name, () => void> = {
  ...knife,
  slash: () => { hiss(260, 1500, 0.5, 0.22); hiss(1500, 240, 0.5, 0.16, 0.26); },
  hit: () => tone('sine', 560, 840, 0.16, 0.16),
  rip: () => hiss(500, 1300, 0.3, 0.16),
};

/** Persona 4: щелчок кнопки телевизора и короткий шум пустого канала. */
const telly: Record<Name, () => void> = {
  ...knife,
  tick: () => tone('sine', 1250, 1100, 0.03, 0.07),
  hit: () => { hiss(3000, 1800, 0.03, 0.2); tone('square', 420, 630, 0.08, 0.05, 0.02); },
  slash: () => { tone('sine', 180, 2600, 0.12, 0.07); hiss(3200, 5200, 0.3, 0.14, 0.05); },
  rip: () => hiss(5200, 3000, 0.14, 0.14),
  enter: () => { hiss(4000, 6000, 0.25, 0.14); [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.2, 0.1, 0.08 + i * 0.08)); },
};
/** Persona 5: лист бумаги шлёпается на стол, ножницы режут газету. */
const paper: Record<Name, () => void> = {
  ...knife,
  tick: () => hiss(5200, 3600, 0.025, 0.09),
  hit: () => { hiss(1400, 300, 0.07, 0.3); tone('triangle', 150, 60, 0.09, 0.24); },
  slash: () => { hiss(6000, 2600, 0.07, 0.2); hiss(6800, 3000, 0.08, 0.2, 0.1); tone('triangle', 110, 50, 0.14, 0.2, 0.2); },
  enter: () => { hiss(6000, 1200, 0.16, 0.2); [147, 175, 220, 294].forEach((f, i) => tone('triangle', f, f, 0.16, 0.12, 0.1 + i * 0.09)); },
};
const SOUNDS: Record<string, Record<Name, () => void>> = { p3: water, p4: telly, p5: paper };

export function play(name: Name): void {
  if (!prefs.sound) return;
  (SOUNDS[document.documentElement.dataset.part ?? ''] ?? knife)[name]();
}

/** До первого нажатия браузер звук не разрешает, поэтому наведение ждёт готового звука. */
document.addEventListener('pointerover', (e) => {
  if (!ctx || e.pointerType === 'touch') return;
  const t = (e.target as Element).closest('a,button,summary,.node');
  if (!t || t.contains(e.relatedTarget as Node | null)) return;
  const now = performance.now();
  if (now - last < 45) return;
  last = now;
  play('tick');
});

/** Тихий фон коридора: медленные аккорды, сочинены здесь. Возвращает выключатель. */
export function hum(): () => void {
  if (!prefs.sound) return () => {};
  const c = ready(), out = c.createGain();
  out.gain.setValueAtTime(0.0001, c.currentTime);
  out.gain.exponentialRampToValueAtTime(0.5, c.currentTime + 2);
  out.connect(c.destination);
  const chords = [[110, 164.8, 196, 246.9], [98, 146.8, 185, 220], [123.5, 185, 220, 277.2], [82.4, 164.8, 207.7, 246.9]];
  const strike = (n: number) => chords[n % 4]!.forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.28;
    o.type = i ? 'sine' : 'triangle';
    o.frequency.value = f * (i === 3 ? 2 : 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 3.7);
  });
  let n = 0;
  strike(n++);
  const timer = setInterval(() => strike(n++), 3000);
  return () => {
    clearInterval(timer);
    out.gain.cancelScheduledValues(c.currentTime);
    out.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
    setTimeout(() => out.disconnect(), 2500);
  };
}
