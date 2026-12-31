/** Живые мелочи поверх сцены LOFI: дождь, листья, пар, огоньки. Сам арт не меняем. */
import type { Scene } from '~/lib/schema';

interface Bit { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number; hue: string }
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const COUNT: Record<Scene['fx'], number> = { rain: 170, leaves: 16, dust: 46, steam: 18, glow: 0, lights: 26, sparks: 0 };

/** Рисует, пока не вызовут то, что вернулось. */
export function weather(canvas: HTMLCanvasElement, scene: Scene): () => void {
  const g = canvas.getContext('2d')!, fx = scene.fx, [ax, ay] = scene.at.split(' ').map((v) => parseFloat(v) / 100) as [number, number];
  let w = 0, h = 0, frame = 0, last = performance.now(), next = 0;
  /* Точка картинки на экране: картинка закрывает экран целиком, часть её за краем. */
  let spot = { x: 0, y: 0, r: 0 };
  const size = () => {
    const k = Math.min(devicePixelRatio, 1.5);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * k;
    canvas.height = h * k;
    g.setTransform(k, 0, 0, k, 0, 0);
    const iw = Math.max(w, (h * 16) / 9), ih = (iw * 9) / 16, [x, y, r] = scene.from ?? [0.5, 0.5, 0.2];
    spot = { x: (w - iw) * ax + iw * x, y: (h - ih) * ay + ih * y, r: iw * r };
  };
  size();
  const watch = new ResizeObserver(size);
  watch.observe(canvas);

  const born = (b: Partial<Bit>, first: boolean): Bit => {
    const at = { x: rnd(0, w), y: rnd(0, h), vx: 0, vy: 0, r: 1, t: 0, life: 1e9, hue: '#fff' };
    if (fx === 'rain') Object.assign(at, { y: first ? at.y : -40, x: rnd(-0.1 * w, w * 1.1), vy: rnd(900, 1500), r: rnd(0.6, 1.4) });
    if (fx === 'leaves') Object.assign(at, { y: first ? at.y : -20, x: rnd(-0.2 * w, w), vx: rnd(24, 70), vy: rnd(26, 60), r: rnd(5, 10), t: rnd(0, 9), hue: scene.part === 'p3' && scene.hero === 'fuuka' ? '#f0a6dc' : '#9ccf6b' });
    if (fx === 'dust') Object.assign(at, { y: first ? at.y : h + 10, vx: rnd(-6, 10), vy: rnd(-16, -5), r: rnd(0.8, 2.6), t: rnd(0, 9), hue: '#fff1cf' });
    if (fx === 'lights') Object.assign(at, { y: rnd(0, h * 0.75), r: rnd(6, 24), t: rnd(0, 9), hue: ['#ffd27a', '#ff9a8a', '#fff0c9', '#9fd8ff'][Math.floor(rnd(0, 4))] });
    if (fx === 'steam') Object.assign(at, { x: spot.x + rnd(-1, 1) * spot.r, y: spot.y, vx: rnd(-8, 8), vy: rnd(-62, -34), r: rnd(24, 60), life: rnd(3, 5.5), t: first ? rnd(0, 5) : 0 });
    return Object.assign(at, b);
  };
  let bits: Bit[] = Array.from({ length: COUNT[fx] }, () => born({}, true));

  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05), s = now / 1000;
    last = now;
    g.clearRect(0, 0, w, h);
    if (fx === 'glow') {
      const flick = 0.2 + 0.05 * Math.sin(s * 2.1) + 0.03 * Math.sin(s * 13) * Math.sin(s * 3.7);
      const l = g.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r * 2.6);
      l.addColorStop(0, `rgba(120,200,255,${flick})`);
      l.addColorStop(1, 'rgba(60,140,255,0)');
      g.fillStyle = l;
      g.fillRect(0, 0, w, h);
    }
    if (fx === 'sparks' && now > next) {
      next = now + rnd(900, 2400);
      const x = rnd(0.06, 0.62) * w, y = rnd(0.08, 0.42) * h, hue = ['#ff8fc0', '#fff', '#ffc2dd', '#ffd9a0'][Math.floor(rnd(0, 4))]!, v = rnd(90, 210);
      for (let i = 0; i < 46; i++) { const a = rnd(0, 6.283), k = v * Math.sqrt(Math.random()); bits.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, r: rnd(1, 2.2), t: 0, life: rnd(1.1, 1.9), hue }); }
    }
    for (const b of bits) {
      b.t += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (fx === 'rain') {
        g.strokeStyle = `rgba(200,222,255,${0.16 * b.r + 0.08})`;
        g.lineWidth = b.r;
        g.beginPath();
        g.moveTo(b.x, b.y);
        g.lineTo(b.x - 3, b.y - b.vy * 0.022);
        g.stroke();
        if (b.y > h + 40) Object.assign(b, born({}, false));
      } else if (fx === 'leaves') {
        g.save();
        g.translate(b.x + Math.sin(b.t * 1.4) * 22, b.y);
        g.rotate(b.t * 0.9);
        g.scale(1, 0.35 + 0.35 * Math.abs(Math.sin(b.t * 1.8)));
        g.globalAlpha = 0.85;
        g.fillStyle = b.hue;
        g.beginPath();
        g.moveTo(-b.r, 0);
        g.quadraticCurveTo(0, -b.r, b.r, 0);
        g.quadraticCurveTo(0, b.r, -b.r, 0);
        g.fill();
        g.restore();
        if (b.y > h + 20 || b.x > w + 40) Object.assign(b, born({}, false));
      } else if (fx === 'steam') {
        const k = b.t / b.life, r = b.r * (1 + k * 1.8), a = 0.13 * Math.sin(Math.PI * Math.min(1, k));
        const l = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
        l.addColorStop(0, `rgba(255,250,240,${a})`);
        l.addColorStop(1, 'rgba(255,250,240,0)');
        g.fillStyle = l;
        g.fillRect(b.x - r, b.y - r, r * 2, r * 2);
        if (k >= 1) Object.assign(b, born({}, false));
      } else {
        if (fx === 'sparks') { b.vx *= 0.3 ** dt; b.vy = b.vy * 0.3 ** dt + 46 * dt; }
        g.globalAlpha = fx === 'sparks' ? Math.max(0, 1 - b.t / b.life) : (fx === 'lights' ? 0.17 : 0.55) * (0.5 + 0.5 * Math.sin(b.t * (fx === 'lights' ? 1.1 : 0.8)));
        g.fillStyle = b.hue;
        g.beginPath();
        g.arc(b.x, b.y, b.r, 0, 6.283);
        g.fill();
        g.globalAlpha = 1;
        if (fx === 'dust' && b.y < -10) Object.assign(b, born({}, false));
      }
    }
    if (fx === 'sparks') bits = bits.filter((b) => b.t < b.life);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(frame); watch.disconnect(); };
}
