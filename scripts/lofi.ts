/**
 * Музыка сайта: сочинена и сыграна этим файлом, записей из игр здесь нет.
 * node scripts/lofi.ts            — все песни в public/music (нужен ffmpeg)
 * node scripts/lofi.ts p5-attic   — только одна
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const SR = 44100;
const TAU = Math.PI * 2;

/* ---------- ноты ---------- */
const ROOT: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
/** Ступени аккорда без баса: их играет клавишник. */
const KIND: Record<string, number[]> = {
  maj9: [4, 7, 11, 14], m9: [3, 7, 10, 14], '9': [4, 10, 14, 19], '13': [4, 10, 14, 21], m11: [3, 10, 14, 17],
  '6/9': [4, 9, 14, 19], '7b9': [4, 10, 13, 19], m7b5: [3, 6, 10, 15], sus: [5, 10, 14, 19], m6: [3, 7, 9, 14], dim: [3, 6, 9, 12], add9: [4, 7, 12, 14], m: [3, 7, 12, 15],
};
interface Chord { root: number; notes: number[] }
function chord(name: string): Chord {
  const [, r, k] = /^([A-G]b?)(.*)$/.exec(name)!;
  const root = ROOT[r!]!, kind = KIND[k!];
  if (!kind) throw new Error(`Нет такого аккорда: ${name}`);
  return { root, notes: kind.map((x) => root + x) };
}
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

type Keys = 'rhodes' | 'felt' | 'guitar' | 'organ';
type Lead = 'vibes' | 'flute' | 'guitar' | 'felt' | 'glass';
interface Song {
  id: string;
  seed: number;
  bpm: number;
  /** Долей в такте. */
  beats?: 3 | 4;
  /** Лад мелодии: тоника и ступени. */
  key: string;
  minor: boolean;
  a: string[];
  b: string[];
  keys: Keys;
  lead: Lead;
  pad?: number;
  choir?: number;
  drums?: 'boom' | 'brush' | 'half' | 'none';
  bass?: 'long' | 'walk' | 'pulse';
  swing?: number;
  /** Порог высоких частот: чем ниже, тем глуше плёнка. */
  tone?: number;
}

const SONGS: Song[] = [
  { id: 'velvet-curtain', seed: 11, bpm: 62, key: 'C', minor: true, a: ['Cm9', 'Abmaj9', 'Fm9', 'G7b9'], b: ['Ebmaj9', 'Dm7b5', 'Abmaj9', 'G7b9'], keys: 'felt', lead: 'glass', choir: 0.9, drums: 'none', bass: 'long' },
  { id: 'velvet-key', seed: 12, bpm: 84, beats: 3, key: 'A', minor: true, a: ['Am9', 'Fmaj9', 'Dm9', 'E7b9'], b: ['Cmaj9', 'Bm7b5', 'Fmaj9', 'E7b9'], keys: 'felt', lead: 'vibes', choir: 0.7, drums: 'none', bass: 'long' },
  { id: 'velvet-lantern', seed: 13, bpm: 68, key: 'F', minor: true, a: ['Fm9', 'Dbmaj9', 'Bbm9', 'C7b9'], b: ['Abmaj9', 'Gm7b5', 'Dbmaj9', 'Csus'], keys: 'rhodes', lead: 'flute', choir: 0.6, drums: 'brush', bass: 'long' },

  { id: 'p3-moon', seed: 31, bpm: 78, key: 'E', minor: true, a: ['Em9', 'Cmaj9', 'Am9', 'Bm9'], b: ['Gmaj9', 'Gbm7b5', 'Cmaj9', 'Bsus'], keys: 'rhodes', lead: 'glass', pad: 0.6, drums: 'half', bass: 'pulse', swing: 0.54 },
  { id: 'p3-train', seed: 32, bpm: 86, key: 'D', minor: false, a: ['Gmaj9', 'Gbm9', 'Bm9', 'A13'], b: ['Em9', 'A13', 'Dmaj9', 'B7b9'], keys: 'rhodes', lead: 'vibes', pad: 0.35, drums: 'boom', bass: 'pulse', swing: 0.58 },
  { id: 'p3-roof', seed: 33, bpm: 74, key: 'A', minor: false, a: ['Dmaj9', 'Dbm9', 'Bm9', 'E13'], b: ['Gbm9', 'Bm9', 'Dmaj9', 'Esus'], keys: 'felt', lead: 'flute', pad: 0.45, drums: 'boom', bass: 'long', swing: 0.6 },

  { id: 'p4-rain', seed: 41, bpm: 72, key: 'G', minor: false, a: ['Cmaj9', 'Bm9', 'Am9', 'D13'], b: ['Em9', 'Am9', 'Cmaj9', 'Dsus'], keys: 'guitar', lead: 'felt', pad: 0.3, drums: 'brush', bass: 'long', swing: 0.6 },
  { id: 'p4-street', seed: 42, bpm: 88, key: 'C', minor: false, a: ['Fmaj9', 'Em9', 'Dm9', 'G13'], b: ['Am9', 'Dm9', 'G13', 'C6/9'], keys: 'rhodes', lead: 'guitar', drums: 'boom', bass: 'walk', swing: 0.62 },
  { id: 'p4-river', seed: 43, bpm: 80, key: 'Bb', minor: false, a: ['Ebmaj9', 'Dm9', 'Cm9', 'Bbmaj9'], b: ['Gm9', 'Cm9', 'Ebmaj9', 'F13'], keys: 'guitar', lead: 'vibes', pad: 0.3, drums: 'boom', bass: 'long', swing: 0.58 },

  { id: 'p5-attic', seed: 51, bpm: 76, key: 'D', minor: true, a: ['Dm9', 'G13', 'Bbmaj9', 'A7b9'], b: ['Gm9', 'C13', 'Fmaj9', 'A7b9'], keys: 'rhodes', lead: 'vibes', drums: 'boom', bass: 'walk', swing: 0.64 },
  { id: 'p5-shibuya', seed: 52, bpm: 90, key: 'G', minor: true, a: ['Gm9', 'Cm9', 'Ebmaj9', 'D7b9'], b: ['Bbmaj9', 'Am7b5', 'Gm9', 'D7b9'], keys: 'organ', lead: 'guitar', drums: 'boom', bass: 'walk', swing: 0.6 },
  { id: 'p5-coffee', seed: 53, bpm: 70, key: 'F', minor: false, a: ['Bbmaj9', 'Am9', 'Gm9', 'C13'], b: ['Dm9', 'Gm9', 'Bbmaj9', 'C7b9'], keys: 'felt', lead: 'flute', drums: 'brush', bass: 'walk', swing: 0.64 },

  { id: 'p5x-screen', seed: 61, bpm: 82, key: 'Gb', minor: true, a: ['Gbm9', 'Dmaj9', 'Bm9', 'Db7b9'], b: ['Amaj9', 'Dbm9', 'Dmaj9', 'Dbsus'], keys: 'rhodes', lead: 'glass', pad: 0.5, drums: 'boom', bass: 'pulse', swing: 0.56 },
  { id: 'p5x-kiosk', seed: 62, bpm: 74, key: 'B', minor: true, a: ['Bm9', 'E13', 'Gmaj9', 'Gb7b9'], b: ['Em9', 'A13', 'Dmaj9', 'Gb7b9'], keys: 'guitar', lead: 'vibes', pad: 0.25, drums: 'half', bass: 'walk', swing: 0.62 },
  { id: 'p5x-owl', seed: 63, bpm: 84, key: 'E', minor: false, a: ['Amaj9', 'Abm9', 'Gbm9', 'B13'], b: ['Dbm9', 'Gbm9', 'Amaj9', 'Bsus'], keys: 'felt', lead: 'guitar', pad: 0.3, drums: 'boom', bass: 'long', swing: 0.6 },
];

/* ---------- дорожка ---------- */
class Bus {
  l: Float32Array;
  r: Float32Array;
  n: number;
  constructor(n: number) { this.n = n; this.l = new Float32Array(n); this.r = new Float32Array(n); }
  /** Кладёт готовый звук с секунды t; pan от -1 до 1. */
  add(s: Float32Array, t: number, gain: number, pan = 0): void {
    const at = Math.round(t * SR), a = gain * Math.cos(((pan + 1) * Math.PI) / 4), b = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = Math.max(0, -at), e = Math.min(s.length, this.n - at); i < e; i++) { this.l[at + i]! += s[i]! * a; this.r[at + i]! += s[i]! * b; }
  }
}
function low(x: Float32Array, f: number): void {
  const k = 1 - Math.exp((-TAU * f) / SR);
  for (let i = 0, y = 0; i < x.length; i++) x[i] = y += (x[i]! - y) * k;
}
function high(x: Float32Array, f: number): void {
  const k = 1 - Math.exp((-TAU * f) / SR);
  for (let i = 0, y = 0; i < x.length; i++) { y += (x[i]! - y) * k; x[i]! -= y; }
}

function play(s: Song): Bus {
  let state = s.seed * 7919;
  const rnd = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
  const near = (x: number, d: number) => x + (rnd() * 2 - 1) * d;
  const make = (sec: number) => new Float32Array(Math.ceil(sec * SR));
  /** Мягкое начало и конец ноты: без щелчков. */
  const edge = (i: number, n: number, up: number, down: number) => Math.min(1, i / (up * SR), (n - i) / (down * SR));

  /* ---------- инструменты ---------- */
  const rhodes = (m: number, dur: number, v: number) => {
    const o = make(dur + 0.25), f = hz(m), d = 1.5 + (72 - m) * 0.03;
    for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      const body = Math.sin(TAU * f * t + (0.35 + v * 1.1) * Math.exp(-t * 3.2) * Math.sin(TAU * f * t));
      const tine = Math.sin(TAU * f * 7.02 * t) * Math.exp(-t * 26) * 0.12 * v;
      o[i] = (body * Math.exp(-t / d) + tine) * edge(i, o.length, 0.004, 0.22) * v * (1 + 0.1 * Math.sin(TAU * 4.6 * t));
    }
    return o;
  };
  const felt = (m: number, dur: number, v: number) => {
    const o = make(dur + 0.4), f = hz(m);
    for (let p = 1; p <= 7; p++) {
      const fp = f * p * Math.sqrt(1 + 0.0004 * p * p);
      if (fp > 9000) break;
      const a = (v ** (0.7 + p * 0.18) / p ** 1.55) * 0.9, d = 2.3 / (0.6 + p * 0.45) * (60 / m), ph = rnd() * 0.4;
      for (let i = 0; i < o.length; i++) o[i]! += a * Math.sin(TAU * fp * (i / SR) + ph) * Math.exp(-i / SR / d);
    }
    let y = 0;
    for (let i = 0; i < o.length; i++) {
      y += ((rnd() * 2 - 1) - y) * 0.06;
      o[i] = (o[i]! + y * Math.exp(-i / SR / 0.03) * 0.5 * v) * edge(i, o.length, 0.006, 0.35);
    }
    return o;
  };
  /** Струна: шум бежит по кольцу и затухает. */
  const guitar = (m: number, dur: number, v: number) => {
    const o = make(dur + 0.3), f = hz(m), n = SR / f - 0.5, size = Math.floor(n), frac = n - size, ring = new Float32Array(size + 2);
    for (let i = 0, y = 0; i < ring.length; i++) { y += ((rnd() * 2 - 1) - y) * (0.22 + 0.3 * v); ring[i] = y; }
    let mean = 0;
    for (const x of ring) mean += x / ring.length;
    for (let i = 0; i < ring.length; i++) ring[i]! -= mean;
    let last = 0;
    for (let i = 0, p = 0; i < o.length; i++) {
      const q = (p + 1) % ring.length, x = ring[p]! * (1 - frac) + ring[q]! * frac;
      o[i] = x * edge(i, o.length, 0.002, 0.25) * v * 2.4;
      ring[p] = (x + last) * 0.4985;
      last = x;
      p = q;
    }
    return o;
  };
  const organ = (m: number, dur: number, v: number) => {
    const o = make(dur + 0.08), f = hz(m), bars = [[0.5, 0.5], [1, 1], [1.5, 0.35], [2, 0.5], [3, 0.16], [4, 0.1]] as const;
    for (const [k, a] of bars) for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      o[i]! += a * Math.sin(TAU * f * k * t + 0.35 * Math.sin(TAU * 5.6 * t)) * 0.42;
    }
    for (let i = 0; i < o.length; i++) o[i]! *= edge(i, o.length, 0.008, 0.07) * v * (1 + 0.16 * Math.sin(TAU * 5.6 * (i / SR)));
    return o;
  };
  const vibes = (m: number, dur: number, v: number) => {
    const o = make(dur + 0.9), f = hz(m);
    for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      o[i] = (Math.sin(TAU * f * t) * Math.exp(-t / 1.1) + 0.22 * Math.sin(TAU * f * 4 * t) * Math.exp(-t / 0.22)) * edge(i, o.length, 0.003, 0.6) * v * (1 + 0.22 * Math.sin(TAU * 5 * t));
    }
    return o;
  };
  const glass = (m: number, dur: number, v: number) => {
    const o = make(dur + 1.1), f = hz(m);
    for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      o[i] = (Math.sin(TAU * f * t + 0.8 * Math.exp(-t * 4) * Math.sin(TAU * f * 3 * t)) + 0.3 * Math.sin(TAU * f * 1.004 * t)) * Math.exp(-t / 0.9) * edge(i, o.length, 0.008, 0.8) * v * 0.8;
    }
    return o;
  };
  const flute = (m: number, dur: number, v: number) => {
    const o = make(dur + 0.15), f = hz(m);
    let y = 0, ph = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / SR, vib = Math.min(1, t / 0.5) * 0.006 * Math.sin(TAU * 5.1 * t);
      ph += (TAU * f * (1 + vib - 0.012 * Math.exp(-t * 30))) / SR;
      y += ((rnd() * 2 - 1) - y) * 0.18;
      o[i] = (Math.sin(ph) + 0.24 * Math.sin(2 * ph) + 0.07 * Math.sin(3 * ph) + y * 0.12) * edge(i, o.length, 0.06, 0.13) * v * 0.75;
    }
    return o;
  };
  const LEADS = { vibes, flute, guitar, felt, glass };
  const KEYS = { rhodes, felt, guitar, organ };

  const pad = (m: number, dur: number) => {
    const o = make(dur + 1.2), f = hz(m);
    for (const det of [0.994, 1, 1.007]) {
      let ph = rnd();
      for (let i = 0; i < o.length; i++) { ph += (f * det) / SR; if (ph > 1) ph--; o[i]! += (ph * 2 - 1) / 3; }
    }
    low(o, 700); low(o, 1100);
    for (let i = 0; i < o.length; i++) o[i]! *= edge(i, o.length, 0.9, 1.1);
    return o;
  };
  /** Хор: гармоники голоса, громче у двух формант гласной «а». */
  const choir = (m: number, dur: number) => {
    const o = make(dur + 1.6);
    for (const det of [0.996, 1.005]) {
      const f = hz(m) * det, vib = near(5, 0.5), start = rnd() * TAU;
      for (let p = 1; p * f < 3600; p++) {
        const a = (Math.exp(-(((p * f - 620) / 260) ** 2)) + 0.6 * Math.exp(-(((p * f - 1080) / 240) ** 2)) + 0.12 * Math.exp(-(((p * f - 2600) / 400) ** 2)) + 0.1) / p ** 0.4, ph = rnd() * TAU;
        for (let i = 0; i < o.length; i++) { const t = i / SR; o[i]! += a * 0.3 * Math.sin(TAU * p * f * t + ph + p * 0.045 * f / 60 * Math.sin(TAU * vib * t + start)); }
      }
    }
    for (let i = 0; i < o.length; i++) o[i]! *= edge(i, o.length, 1, 1.5);
    return o;
  };
  const bass = (m: number, dur: number, v: number) => {
    const o = make(dur + 0.08), f = hz(m);
    for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      o[i] = Math.tanh((Math.sin(TAU * f * t) + 0.32 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 3) + 0.1 * Math.sin(TAU * f * 3 * t) * Math.exp(-t * 6)) * 1.3) * Math.exp(-t / 1.6) * edge(i, o.length, 0.008, 0.07) * v;
    }
    return o;
  };
  const kick = (() => { const o = make(0.34); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += (TAU * (47 + 95 * Math.exp(-t * 34))) / SR; o[i] = Math.tanh(Math.sin(ph) * 1.6) * Math.exp(-t * 10.5) * edge(i, o.length, 0.001, 0.05); } return o; })();
  const burst = (sec: number, decay: number, lo: number, hi: number) => { const o = make(sec); for (let i = 0; i < o.length; i++) o[i] = (rnd() * 2 - 1) * Math.exp(-i / SR * decay); high(o, lo); high(o, lo); low(o, hi); low(o, hi); return o; };
  const snare = (() => { const o = burst(0.28, 19, 700, 6500); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = o[i]! * 1.5 + Math.sin(TAU * (178 + 60 * Math.exp(-t * 50)) * t) * Math.exp(-t * 24) * 0.55; } return o; })();
  const rim = (() => { const o = burst(0.06, 90, 900, 5200); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = o[i]! * 0.8 + Math.sin(TAU * 830 * t) * Math.exp(-t * 95) * 0.6; } return o; })();
  const hats = Array.from({ length: 4 }, () => burst(0.07, near(70, 14), 5200, 12000));
  const open = burst(0.3, 15, 5000, 11000);
  const brush = (() => { const o = burst(0.34, 9, 1500, 5200); for (let i = 0; i < o.length; i++) o[i]! *= Math.min(1, i / (0.05 * SR)); return o; })();

  /* ---------- форма ---------- */
  const beats = s.beats ?? 4, beat = 60 / s.bpm, bar = beats * beat, steps = beats * 4, swing = s.swing ?? 0.5;
  /** Секунда шестнадцатой доли: чётные прямо, нечётные чуть позже. */
  const at = (b: number, step: number) => b * bar + (Math.floor(step / 2) * 2 + (step % 2) * 2 * swing + (step % 1)) * (beat / 4);
  const parts: { from: 'a' | 'b'; bars: number; drums?: boolean; bass?: boolean; lead?: 0 | 1 | 2; thin?: boolean }[] = [
    { from: 'a', bars: 4, thin: true },
    { from: 'a', bars: 8, drums: true, bass: true },
    { from: 'a', bars: 8, drums: true, bass: true, lead: 1 },
    { from: 'b', bars: 8, drums: true, bass: true, lead: 2 },
    { from: 'a', bars: 4, bass: true, thin: true },
    { from: 'a', bars: 8, drums: true, bass: true, lead: 1 },
    { from: 'b', bars: 8, drums: true, bass: true, lead: 2 },
    { from: 'a', bars: 4, thin: true, lead: 1 },
  ];
  const total = parts.reduce((n, p) => n + p.bars, 0), len = total * bar + 4, N = Math.ceil(len * SR);
  const music = new Bus(N), wet = new Bus(N), drums = new Bus(N), deep = new Bus(N);
  const thumps: number[] = [];

  /** Ближайшее к предыдущему расположение аккорда: руки не прыгают. */
  let hand = [57, 60, 64, 67];
  const voiced = new Map<string, number[]>();
  function voice(name: string): number[] {
    const old = voiced.get(name);
    if (old) return old;
    const c = chord(name), all = c.notes.map((n) => ((n % 12) + 12) % 12);
    const best = hand.map((h, i) => { const pc = all[i]!; let m = pc + 48; while (m < h - 6) m += 12; while (m > 74) m -= 12; return m; }).sort((x, y) => x - y);
    for (let i = 1; i < best.length; i++) if (best[i]! - best[i - 1]! < 2) best[i]! += 12;
    hand = best.sort((x, y) => x - y);
    voiced.set(name, hand);
    return hand;
  }
  const compings = beats === 3 ? [[0, 5, 8], [0, 4, 8], [0, 6]] : s.keys === 'organ' ? [[0, 3, 6, 11], [2, 6, 10, 13]] : s.keys === 'guitar' ? [[0, 6, 10], [0, 3, 8, 11], [0, 7, 10, 14]] : [[0, 7], [0, 6, 11], [0, 3, 10], [0, 10]];
  const comp = [pick(compings), pick(compings)];

  /* Мелодия: два мотива на два такта, дальше повторы с маленькими переменами. */
  const tonic = ROOT[s.key]!, scale = (s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]).map((x) => x + tonic);
  const ladder = Array.from({ length: 5 }, (_, o) => scale.map((x) => x + 48 + o * 12)).flat().filter((m) => m >= 67 && m <= 86);
  const rhythms = beats === 3 ? [[0, 4, 8, 12, 20], [0, 6, 8, 12, 16], [4, 8, 12, 18]] : [[0, 3, 6, 10, 16, 22], [2, 4, 6, 12, 18, 20], [0, 6, 8, 14, 16, 24], [4, 7, 10, 16, 19, 22], [0, 2, 6, 12, 16, 26]];
  const motif = () => { let i = Math.floor(ladder.length * near(0.5, 0.2)); return pick(rhythms).map((step) => { i += pick([-2, -1, -1, 0, 1, 1, 2]); i = Math.max(0, Math.min(ladder.length - 1, i)); return { step, i }; }); };
  const motifs = [motif(), motif(), motif()];
  const lead = LEADS[s.lead];
  function sing(b: number, name: string, next: string, m: { step: number; i: number }[], turn: number): void {
    const pcs = [chord(name), chord(next)].map((c) => c.notes.concat(c.root).map((n) => n % 12));
    m.forEach((n, k) => {
      if (turn && rnd() < 0.18) return;
      const second = n.step >= steps, pc = pcs[second ? 1 : 0]!;
      let i = Math.max(0, Math.min(ladder.length - 1, n.i + (turn && k >= m.length - 2 ? pick([-1, 1]) : 0)));
      /* Сильная доля и последняя нота попадают в аккорд. */
      if (n.step % 8 === 0 || k === m.length - 1) for (let d = 0; d < 4; d++) { const x = [i + d, i - d].find((j) => ladder[j] !== undefined && pc.includes(ladder[j]! % 12)); if (x !== undefined) { i = x; break; } }
      const step = n.step % steps, t = at(b + (second ? 1 : 0), step) + near(0.012, 0.01);
      const until = m[k + 1]?.step ?? n.step + 6, dur = Math.min(1.7, (until - n.step) * (beat / 4) * 0.95), v = near(step % 4 ? 0.52 : 0.64, 0.07);
      const note = lead(ladder[i]!, dur, v);
      music.add(note, t, s.lead === 'guitar' ? 0.62 : 0.3, 0.18); wet.add(note, t, 0.22, 0.3);
    });
  }

  let b = 0;
  for (const p of parts) {
    const seq = p.from === 'a' ? s.a : s.b;
    for (let k = 0; k < p.bars; k++, b++) {
      const name = seq[k % seq.length]!, next = seq[(k + 1) % seq.length]!, c = chord(name), v = voice(name), last = b === total - 1;
      /* клавиши */
      const hits = last || (p.thin && s.keys !== 'organ' && k % 2 === 0) ? [0] : comp[k % 2]!;
      hits.forEach((h, j) => {
        const till = last ? 3.4 : ((hits[j + 1] ?? steps) - h) * (beat / 4), short = s.keys === 'organ' ? Math.min(till, beat * 0.5) : till;
        v.forEach((m, q) => {
          const t = at(b, h) + q * (s.keys === 'guitar' ? 0.018 : 0.007) + near(0.008, 0.007), note = KEYS[s.keys](m, short, near(j ? 0.42 : 0.56, 0.06));
          music.add(note, t, 0.17, -0.35 + q * 0.2); wet.add(note, t, 0.06, 0.3 - q * 0.2);
        });
      });
      /* подклад */
      if (s.pad && (!p.thin || k > 1)) v.slice(0, 3).forEach((m, q) => { const x = pad(m, bar); music.add(x, b * bar, 0.075 * s.pad!, q - 1); wet.add(x, b * bar, 0.05 * s.pad!, 1 - q); });
      if (s.choir) v.forEach((m, q) => { const x = choir(m, bar); music.add(x, b * bar - 0.3, 0.032 * s.choir!, (q - 1.5) * 0.5); wet.add(x, b * bar - 0.3, 0.05 * s.choir!, (1.5 - q) * 0.5); });
      /* бас */
      if (p.bass || last) {
        /* От ми контроктавы до ми-бемоль большой. */
        const root = 28 + ((c.root + 8) % 12), to = 28 + ((chord(next).root + 8) % 12);
        const line: [number, number, number][] = last || s.bass === 'long' || !s.bass ? [[0, root, steps * 0.62], [steps * 0.625, root + 7, steps * 0.3]]
          : s.bass === 'walk' ? [[0, root, 5], [6, root + pick([7, 12]), 2], [8, root + pick([7, 10]), 3.5], [12, to + pick([-1, 1, 2]), 3]]
          : [[0, root, 2.6], [3, root, 2], [6, root + 12, 1.6], [8, root, 2.6], [11, root + 7, 2], [14, to + pick([-2, 1]), 1.6]];
        for (const [h, m, d] of last ? line.slice(0, 1) : line) if (h < steps) deep.add(bass(m, d * (beat / 4), near(0.62, 0.05)), at(b, Math.floor(h)) + near(0.006, 0.005), 0.5);
      }
      /* ударные */
      if (p.drums && s.drums !== 'none') {
        const fill = k === p.bars - 1;
        const kicks = s.drums === 'half' ? [0, 7, 10] : s.drums === 'brush' ? [0, 10] : k % 2 ? [0, 7, 10] : [0, 10];
        const claps = s.drums === 'half' ? [8] : [4, 12];
        for (const h of fill ? kicks.slice(0, 2) : kicks) { const t = at(b, h); thumps.push(t); drums.add(kick, t, near(h ? 0.36 : 0.44, 0.03)); }
        for (const h of claps) { const t = at(b, h) + 0.012; if (s.drums === 'brush') { drums.add(brush, t - 0.04, 0.24, 0.1); drums.add(rim, t, 0.1, 0.1); } else { drums.add(snare, t, near(0.25, 0.02), 0.05); wet.add(snare, t, 0.05, -0.1); } }
        if (fill && s.drums === 'boom') for (const h of [14, 15]) drums.add(snare, at(b, h), near(0.1, 0.02), 0.05);
        for (let h = 0; h < 16; h += s.drums === 'brush' ? 4 : 2) if (rnd() > 0.06) drums.add(pick(hats), at(b, h) + near(0.004, 0.005), near(h % 4 ? 0.2 : 0.13, 0.03), 0.3);
        if (rnd() < 0.4) drums.add(pick(hats), at(b, pick([3, 7, 11, 15])), 0.06, 0.3);
        if (k % 4 === 3) drums.add(open, at(b, 14), 0.07, 0.3);
      }
      if (p.lead && k % 2 === 0) sing(b, name, next, p.lead === 1 ? motifs[k % 8 === 4 ? 1 : 0]! : motifs[k % 4 ? 0 : 2]!, k % 4 === 2 ? 1 : 0);
    }
  }

  /* ---------- комната: четыре гребёнки и два рассеивателя на сторону ---------- */
  const room = (x: Float32Array, spread: number) => {
    const out = new Float32Array(N);
    for (const d of [1557, 1617, 1491, 1422, 1277]) {
      const line = new Float32Array(d + spread);
      let y = 0;
      for (let i = 0, p = 0; i < N; i++) { const z = line[p]!; y += (z - y) * 0.45; line[p] = x[i]! + y * 0.86; out[i]! += z * 0.2; p = (p + 1) % line.length; }
    }
    for (const d of [556, 341]) {
      const line = new Float32Array(d + spread);
      for (let i = 0, p = 0; i < N; i++) { const z = line[p]!, v = out[i]! + z * 0.5; line[p] = v; out[i] = z - v * 0.5; p = (p + 1) % line.length; }
    }
    high(out, 220);
    return out;
  };
  const rl = room(wet.l, 0), rr = room(wet.r, 23);

  /* ---------- сведение: плёнка плывёт, бочка чуть приглушает всё остальное, игла потрескивает ---------- */
  const duck = new Float32Array(N).fill(1);
  for (const t of thumps) for (let i = 0, a = Math.round(t * SR); i < 0.3 * SR && a + i < N; i++) duck[a + i] = Math.min(duck[a + i]!, 1 - 0.28 * Math.exp(-i / SR / 0.09));
  const out = new Bus(N), crack = new Bus(N);
  for (let i = 0; i < N; i++) if (rnd() < 9 / SR) { const v = rnd() ** 3 * 0.05, q = rnd() * 2 - 1; for (let j = 0; j < 40 && i + j < N; j++) { const z = v * Math.exp(-j / 6) * (j % 2 ? -1 : 1); crack.l[i + j]! += z * (1 - q); crack.r[i + j]! += z * (1 + q); } }
  let hiss = 0;
  const end = total * bar, tone = s.tone ?? 7200;
  for (const [side, src, rev, dr] of [['l', music.l, rl, drums.l], ['r', music.r, rr, drums.r]] as const) {
    const o = out[side];
    for (let i = 0; i < N; i++) {
      const t = i / SR, p = i - (0.004 + 0.0011 * Math.sin(TAU * 0.43 * t) + 0.00012 * Math.sin(TAU * 6.3 * t)) * SR, k = Math.floor(p), f = p - k;
      const tape = k > 0 ? src[k]! * (1 - f) + src[k + 1]! * f : 0;
      o[i] = (tape + rev[i]!) * duck[i]!;
    }
    low(o, tone); low(o, tone * 1.6); high(o, 70);
    const d = dr.slice();
    low(d, 10500);
    for (let i = 0; i < N; i++) {
      hiss += ((rnd() * 2 - 1) - hiss) * 0.3;
      const fade = Math.min(1, i / (0.05 * SR), Math.max(0, (end + 3.6 - i / SR) / 3.2));
      o[i] = Math.tanh((o[i]! + d[i]! + deep[side][i]! * (0.6 + 0.4 * duck[i]!) * 0.7 + crack[side][i]! + hiss * 0.0035) * 1.25) * fade;
    }
  }
  return out;
}

/* ---------- запись ---------- */
async function save(s: Song): Promise<void> {
  const b = play(s), pcm = new Float32Array(b.n * 2);
  let bad = 0;
  for (let i = 0; i < b.n; i++) { pcm[i * 2] = b.l[i]!; pcm[i * 2 + 1] = b.r[i]!; if (!Number.isFinite(b.l[i]! + b.r[i]!)) bad++; }
  if (bad) throw new Error(`${s.id}: испорченных отсчётов ${bad}`);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-17:TP=-1.5:LRA=9', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', `public/music/${s.id}.mp3`], { stdio: ['pipe', 'inherit', 'inherit'] });
  ff.stdin.end(Buffer.from(pcm.buffer));
  await new Promise<void>((ok, no) => ff.on('close', (c) => (c ? no(new Error(`ffmpeg: ${c}`)) : ok())));
  console.log(s.id, Math.round(b.n / SR), 'с');
}

mkdirSync('public/music', { recursive: true });
const only = process.argv.slice(2);
for (const s of SONGS) if (!only.length || only.includes(s.id)) await save(s);
