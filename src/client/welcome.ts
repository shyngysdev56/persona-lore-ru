/**
 * Вход в серию, который проходят сами: ключ в замок, коридор с шестью занавесами, встреча с Ключником.
 * Всё нарисовано и озвучено здесь: звуки собирает sound.ts, реплики Ключника лежат в /voice и звучат на языке сайта. Музыка включается в конце.
 */
import { music, pause, play as song } from './music.svelte';
import { LANG } from '~/lib/lang';
import { load, prefs, set } from './prefs.svelte';
import { hum, play as sound } from './sound';

const SONG = 'velvet-curtain';
/** Длина пути, шаг между арками и расстояние, на котором занавес открывается. */
const WAY = 5450;
const GAP = 900;
const OPEN = 1050;
const LINES = [
  'А, вот и вы. Я Ключник, присматриваю за дверями.',
  'Их шесть. За каждой свой город, своя тайна и те, кто не побоялся посмотреть ей в лицо.',
  'Я только открываю. Куда войти, решаете вы.',
];

const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const box = $('#welcome'), key = $('#key'), world = $('.world'), eyes = $<SVGGElement>('.eyes'), talk = $('.talk'), next = $('.talk button');
const others = () => document.querySelectorAll<HTMLElement>('body>main,body>footer');
const step = (name?: 'opening' | 'meet' | 'parting') => {
  root.classList.remove('opening', 'meet', 'parting', 'talking', 'near');
  if (name) root.classList.add(name);
};
const is = (name: string) => root.classList.contains(name);

let frame = 0, hush = () => {}, onward: (() => void) | null = null, tape: HTMLAudioElement | undefined;

function show(): void {
  pause();
  music.open = false;
  root.classList.add('welcome');
  root.classList.toggle('move', prefs.motion);
  step();
  key.style.translate = '';
  $('.walk').hidden = true;
  talk.hidden = true;
  others().forEach((x) => { x.inert = true; });
  key.focus({ preventScroll: true });
}

/** Занавес расходится, за ним двери. */
async function reveal(withSong: boolean): Promise<void> {
  if (is('parting') || !is('welcome')) return;
  cancelAnimationFrame(frame);
  hush();
  onward = null;
  tape?.pause();
  step('parting');
  sound('drape');
  try { sessionStorage.setItem('velvet-in', '1'); } catch { /* спросим ещё раз */ }
  if (withSong) void song(SONG);
  await wait(prefs.motion ? 1250 : 0);
  root.classList.remove('welcome');
  step();
  others().forEach((x) => { x.inert = false; });
  $('#again').focus({ preventScroll: true });
}

/* ---------- ключ: перетащить или нажать ---------- */
const middle = (r: DOMRect) => [r.x + r.width / 2, r.y + r.height / 2] as const;
let grab: { x: number; y: number; moved: boolean } | null = null;
/** Сдвиг, при котором кончик ключа попадает в скважину. */
function toLock(): readonly [number, number] {
  key.style.translate = '';
  const [kx, ky] = middle(key.getBoundingClientRect()), [lx, ly] = middle($('.lock').getBoundingClientRect());
  return [lx - kx, ly - ky];
}
key.addEventListener('pointerdown', (e) => { grab = { x: e.clientX, y: e.clientY, moved: false }; key.setPointerCapture(e.pointerId); });
key.addEventListener('pointermove', (e) => {
  if (!grab || is('opening')) return;
  const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
  if (Math.hypot(dx, dy) > 6) grab.moved = true;
  const [lx, ly] = toLock();
  root.classList.toggle('near', Math.hypot(dx - lx, dy - ly) < 110);
  key.style.translate = `${dx}px ${dy}px`;
});
let dropped = false;
key.addEventListener('pointerup', () => {
  if (!grab) return;
  dropped = grab.moved;
  grab = null;
  if (!dropped) return;
  if (is('near')) void unlock();
  else key.style.translate = '';
});
key.addEventListener('pointercancel', () => { grab = null; key.style.translate = ''; });
key.addEventListener('click', () => { if (!dropped) void unlock(); dropped = false; });

async function unlock(): Promise<void> {
  if (is('opening') || is('meet')) return;
  /* Под ключом прямо написано про звук и движение: повернуть его и есть согласие. */
  set('motion', true);
  set('sound', true);
  root.classList.add('move');
  const [x, y] = toLock();
  key.style.translate = `${x}px ${y}px`;
  step('opening');
  sound('lock');
  await wait(2350);
  if (is('opening')) void walk();
}

/* ---------- коридор ---------- */
async function walk(): Promise<void> {
  step('meet');
  $('.walk').hidden = false;
  $('.skip').focus({ preventScroll: true });
  hush = hum();
  const arches = [...document.querySelectorAll<HTMLElement>('.arch')];
  arches.forEach((a) => a.classList.remove('open'));
  let at = 0, push = 0, last = performance.now(), foot = 0, x = 0, y = 0;
  await new Promise<void>((ok) => {
    const tick = (now: number) => {
      /* Редкие кадры не замедляют шаг: длинный промежуток проходим короткими отрезками. */
      const dt = Math.min((now - last) / 1000, 0.5), parts = Math.ceil(dt / 0.05), d = dt / parts;
      last = now;
      if (held) push = 1;
      /* Сам по себе идёт не спеша, с колесом, пальцем или стрелкой быстрее. */
      for (let i = 0; i < parts && at < WAY; i++) {
        const slow = Math.min(1, (WAY - at) / 500 + 0.08);
        at = Math.min(WAY, at + (430 + push * 1900) * slow * d);
        push = held ? 1 : push * 0.06 ** d;
        if (at - foot > 330) { foot = at; sound('step'); }
      }
      x += (look.x - x) * Math.min(1, dt * 5);
      y += (look.y - y) * Math.min(1, dt * 5);
      const bob = at < WAY ? Math.sin(at / 105) * 7 : 0;
      world.style.transform = `rotateX(${y * -4}deg) rotateY(${x * 9}deg) translate3d(${x * -70}px,${y * -30 + bob}px,${at}px)`;
      eyes.style.transform = `translate(${x * 11}px,${y * 9}px)`;
      arches.forEach((a, i) => {
        const far = (i + 1) * GAP - at;
        if (far < OPEN && !a.classList.contains('open')) { a.classList.add('open'); sound('drape'); }
        a.style.visibility = far < -700 ? 'hidden' : '';
      });
      if (at >= WAY) ok();
      frame = requestAnimationFrame(tick);
    };
    nudge = (n) => { push = Math.min(1, push + n); };
    frame = requestAnimationFrame(tick);
  });
  if (is('meet')) await chat();
}
const look = { x: 0, y: 0 };
let nudge: (n: number) => void = () => {};
let held = false, finger = 0;
box.addEventListener('pointermove', (e) => {
  look.x = (e.clientX / innerWidth) * 2 - 1;
  look.y = (e.clientY / innerHeight) * 2 - 1;
  if (e.pointerType === 'touch' && e.buttons) { nudge(Math.abs(e.clientY - finger) / 160); finger = e.clientY; }
});
box.addEventListener('pointerdown', (e) => { finger = e.clientY; });
box.addEventListener('wheel', (e) => { e.preventDefault(); nudge(Math.abs(e.deltaY) / 320); }, { passive: false });

/* ---------- разговор ---------- */
function voice(n: number): Promise<void> {
  if (!prefs.sound) return Promise.resolve();
  const a = tape = new Audio(`/voice/${LANG}/keeper-${n}.mp3`);
  return new Promise((ok) => {
    a.onended = a.onerror = () => ok();
    a.play().catch(() => ok());
  });
}
async function chat(): Promise<void> {
  root.classList.add('talking');
  talk.hidden = false;
  next.focus({ preventScroll: true });
  sound('keys');
  const say = $('#w-say');
  for (const [i, line] of LINES.entries()) {
    next.textContent = i === LINES.length - 1 ? 'К дверям' : 'Дальше';
    let skipped = false;
    const click = new Promise<void>((ok) => { onward = () => { skipped = true; ok(); }; });
    say.setAttribute('aria-label', line);
    const typed = (async () => {
      for (let n = 1; n <= line.length && !skipped; n++) { say.textContent = line.slice(0, n); await wait(26); }
    })();
    /* Дальше сам, когда договорил; кнопка не заставляет ждать. */
    await Promise.race([click, Promise.all([typed, Promise.race([voice(i + 1), wait(12000)])]).then(() => wait(1100))]);
    tape?.pause();
    if (!is('talking')) return;
  }
  void reveal(true);
}
$('.keeper').addEventListener('click', () => sound('keys'));

box.addEventListener('click', (e) => {
  const how = (e.target as Element).closest<HTMLElement>('[data-enter]')?.dataset.enter;
  if (how === 'on') onward?.();
  if (how === 'skip') void reveal(true);
  if (how === 'quiet' && !is('opening')) void reveal(false);
});
addEventListener('keydown', (e) => {
  if (!is('welcome')) return;
  if (e.key === 'Escape') return void reveal(false);
  if (e.key === 'ArrowUp') { e.preventDefault(); held = true; }
  if (e.key !== 'Tab') return;
  const l = [...box.querySelectorAll<HTMLElement>('button')].filter((x) => x.offsetParent);
  const at = l.indexOf(document.activeElement as HTMLElement);
  if (e.shiftKey ? at <= 0 : at === l.length - 1) { e.preventDefault(); l.at(e.shiftKey ? -1 : 0)?.focus(); }
});
addEventListener('keyup', (e) => { if (e.key === 'ArrowUp') held = false; });
$('#again').addEventListener('click', show);
load();
if (is('welcome')) show();
