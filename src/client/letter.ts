/** Рисует письмо-вызов: каждая буква на отдельном клочке бумаги со своим наклоном. */
export interface Note { to: string; text: string; from: string; seed: number }
type Scrap = [paper: string, ink: string, font: string];
interface Tile { ch: string; c: Scrap; w: number; n: number; x: number }
type G = CanvasRenderingContext2D;

const CUTS: Scrap[] = [['#f4f0e6', '#000', 'Dela'], ['#000', '#fff', 'Dela'], ['#f4f0e6', '#000', 'Sofia'], ['#fff', '#d9000d', 'Dela'], ['#000', '#ffd23f', 'Sofia'], ['#f4f0e6', '#000', 'Dela']];
const font = (c: Scrap, size: number) => `${c[2] === 'Sofia' ? Math.round(size * 1.22) : size}px ${c[2]}, sans-serif`;

export function paint(cv: HTMLCanvasElement, note: Note): void {
  const g = cv.getContext('2d');
  if (!g) return;
  const W = cv.width, H = cv.height;
  /** Случайность с зерном: одно и то же письмо всегда выглядит одинаково. */
  const rnd = (n: number) => { const x = Math.sin(n * 127.1 + note.seed * 311.7) * 43758.5453; return x - Math.floor(x); };

  function lay(text: string, size: number, max: number, from: number): Tile[][] {
    const lines: Tile[][] = [[]], space = size * 0.42;
    let x = 0, n = from;
    for (const w of text.trim().split(/\s+/)) {
      const tiles = [...w].map((ch): Tile => { const c = CUTS[Math.floor(rnd(n++) * CUTS.length)]!; g!.font = font(c, size); return { ch, c, w: g!.measureText(ch).width + size * 0.2, n, x: 0 }; });
      const full = tiles.reduce((s, t) => s + t.w, 0);
      if (x && x + space + full > max) { lines.push([]); x = 0; }
      if (x) x += space;
      for (const t of tiles) { if (x + t.w > max) { lines.push([]); x = 0; } t.x = x; x += t.w; lines.at(-1)!.push(t); }
    }
    return lines;
  }
  function stamp(g: G, lines: Tile[][], x: number, y: number, size: number) {
    lines.forEach((line, i) => line.forEach((t) => {
      g.save(); g.translate(x + t.x + t.w / 2, y + i * size * 1.42 + (rnd(t.n + 9) - 0.5) * size * 0.14); g.rotate((rnd(t.n) - 0.5) * 0.17);
      const w = t.w * 0.98, h = size * (1.16 + rnd(t.n + 3) * 0.14);
      poly(g, t.c[0], [[-w / 2, -h / 2 + rnd(t.n + 1) * 5], [w / 2, -h / 2 - rnd(t.n + 2) * 4], [w / 2 - rnd(t.n + 4) * 4, h / 2], [-w / 2 + rnd(t.n + 5) * 4, h / 2 - rnd(t.n + 6) * 4]]);
      g.fillStyle = t.c[1]; g.font = font(t.c, size); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t.ch, 0, size * 0.34); g.restore();
    }));
  }
  function poly(g: G, color: string, pts: [number, number][]) { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }
  function fit(text: string, big: number, small: number, max: number, high: number, from: number) {
    for (let s = big; ; s -= 2) { const l = lay(text, s, max, from); if (s <= small || l.length * s * 1.42 <= high) return { s, l }; }
  }

  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d9000d'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#a8000a';
  for (let y = 0; y < H; y += 20) for (let x = 0; x < W; x += 20) { const r = 7.5 * Math.max(0, x / W + y / H - 0.55); if (r > 0.6) { g.beginPath(); g.arc(x + ((y / 20) % 2) * 10, y, r, 0, 7); g.fill(); } }
  poly(g, '#0a0a0a', [[0, 0], [W, 0], [W, 118], [W * 0.74, 176], [W * 0.7, 146], [W * 0.36, 214], [W * 0.33, 186], [0, 236]]);
  poly(g, '#0a0a0a', [[0, H], [0, H - 60], [W * 0.3, H - 96], [W * 0.33, H - 74], [W * 0.62, H - 128], [W * 0.65, H - 104], [W, H - 172], [W, H]]);
  /* Полумаска: своя, а не логотип из игры. */
  g.save(); g.translate(W - 190, 338); g.rotate(-0.12); g.globalAlpha = 0.2; g.fillStyle = '#000';
  g.fill(new Path2D('M-150-50Q0-96 150-50Q178 30 96 66Q40 70 0 22Q-40 70-96 66Q-178 30-150-50M-112-8Q-70 34-30 4Q-70-34-112-8M112-8Q70-34 30 4Q70 34 112-8'), 'evenodd'); g.restore();

  const a = fit(note.to || 'Кому?', 74, 26, W - 130, 118, 1); stamp(g, a.l, 64, 84, a.s);
  const b = fit(note.text || '…', 60, 20, W - 150, H - 440, 200); stamp(g, b.l, 74, 268 + Math.max(0, (H - 440 - b.l.length * b.s * 1.42) / 2), b.s);
  const c = fit(note.from || 'Фантомные воры', 46, 18, W * 0.56, 66, 700);
  const wide = Math.max(...c.l.map((l) => { const t = l.at(-1); return t ? t.x + t.w : 0; }));
  stamp(g, c.l, W - 60 - wide, H - 58 - (c.l.length - 1) * c.s * 1.42, c.s);
}
