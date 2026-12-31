/** Оболочка страниц: кнопки в шапке, спойлеры, переход между страницами, движение. Работает один раз на вкладку. */
import { dock } from './music';
import type { TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { keepLang, load, prefs, read, set } from './prefs.svelte';
import { motion, OUT } from './motion';

const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
let stops: (() => void)[] = [];
let from = '';
let samePage = false;

/* ---------- настройки ---------- */
function mark() {
  root.classList.toggle('move', prefs.motion);
  root.classList.toggle('spoiled', prefs.spoilers);
  const [snd, anim, spoil] = [$('#snd'), $('#anim'), $('#spoil')];
  snd?.setAttribute('aria-pressed', String(prefs.sound));
  anim?.setAttribute('aria-pressed', String(prefs.motion));
  spoil?.setAttribute('aria-pressed', String(prefs.spoilers));
  if (snd) snd.title = prefs.sound ? 'Звук включён' : 'Звук выключен';
  if (anim) anim.title = prefs.motion ? 'Анимация включена' : 'Анимация выключена';
  if (spoil) spoil.textContent = prefs.spoilers ? 'Спойлеры видны' : 'Спойлеры скрыты';
}
/** Открытые спойлеры показываем сразу, без кнопок. */
const secrets = () => document.querySelectorAll<HTMLDetailsElement>('details.secret').forEach((d) => { d.open = prefs.spoilers; });

const sound = () => import('./sound');
async function noise(name: 'hit' | 'slash' | 'rip' | 'enter') {
  if (prefs.sound) (await sound()).play(name);
}

document.addEventListener('click', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('a[href^="/"],button,summary,.node');
  if (!t) return;
  if (t.matches('a.lang')) keepLang(t as HTMLAnchorElement);
  if (t.id === 'spoil') { set('spoilers', !prefs.spoilers); mark(); secrets(); }
  if (t.id === 'anim') { set('motion', !prefs.motion); mark(); enter(); }
  if (t.id === 'snd') { set('sound', !prefs.sound); mark(); }
  if (t.dataset.intro !== undefined) void intro(true);
  if (!t.closest('#intro')) void noise(t.matches('a') ? 'slash' : t.matches('summary') ? 'rip' : 'hit');
});

/* ---------- меню: белый осколок пружиной переезжает на пункт под курсором ---------- */
function shard(bar: HTMLElement) {
  const el = document.createElement('i');
  el.className = 'shard';
  el.setAttribute('aria-hidden', 'true');
  bar.prepend(el);
  let now: HTMLElement | null = null;
  const current = () => bar.querySelector<HTMLElement>('[aria-current]') ?? bar.querySelector<HTMLElement>('a')!;
  async function to(it: HTMLElement, jump = false) {
    if (it === now && !jump) return;
    now?.classList.remove('hot');
    now = it;
    it.classList.add('hot');
    const place = { x: it.offsetLeft, y: it.offsetTop, width: it.offsetWidth, height: it.offsetHeight };
    if (prefs.motion && !jump) {
      const { animate } = await motion();
      if (now === it) animate(el, place, { type: 'spring', stiffness: 700, damping: 38 });
      return;
    }
    el.getAnimations().forEach((a) => a.cancel());
    Object.assign(el.style, { width: `${place.width}px`, height: `${place.height}px`, transform: `translate(${place.x}px,${place.y}px)` });
  }
  const pick = (e: Event) => { const it = (e.target as Element).closest<HTMLElement>('nav.main a'); if (it) void to(it); };
  const rest = () => void to(current());
  bar.addEventListener('pointerover', pick);
  bar.addEventListener('focusin', pick);
  bar.addEventListener('pointerleave', rest);
  bar.addEventListener('focusout', rest);
  const again = () => void to(current(), true);
  addEventListener('resize', again);
  stops.push(() => removeEventListener('resize', again));
  again();
  void document.fonts.ready.then(again);
  /* На телефоне меню прокручивается вбок: подвозим к текущему разделу. */
  const c = current();
  bar.scrollLeft = c.offsetLeft - (bar.clientWidth - c.offsetWidth) / 2;
}

/* ---------- глубина: герой, лента и кодовое имя сдвигаются за курсором ---------- */
async function depth(slab: HTMLElement) {
  if (!matchMedia('(hover: hover) and (min-width: 901px)').matches) return;
  const { motionValue, springValue } = await motion();
  if (!slab.isConnected) return;
  const x = motionValue(0), y = motionValue(0), spring = { stiffness: 90, damping: 20 };
  const sx = springValue(x, spring), sy = springValue(y, spring);
  slab.parentElement!.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
    const k = Number(el.dataset.depth);
    const draw = () => { el.style.translate = `${(sx.get() * k).toFixed(1)}px ${(sy.get() * k * 0.5).toFixed(1)}px`; };
    stops.push(sx.on('change', draw), sy.on('change', draw));
  });
  slab.addEventListener('pointermove', (e) => { x.set(e.clientX / innerWidth - 0.5); y.set(e.clientY / innerHeight - 0.5); });
  slab.addEventListener('pointerleave', () => { x.set(0); y.set(0); });
}

/** Лента со взглядом подползает под кнопки, но никогда не закрывает текст. */
function tuck() {
  const im = $<HTMLImageElement>('.eyes img'), acts = $('.slab .acts'), slab = $('.slab');
  if (!im || !acts || !slab) return;
  const free = slab.getBoundingClientRect().bottom - acts.getBoundingClientRect().bottom - 14 + im.offsetHeight * 0.06;
  im.closest<HTMLElement>('.eyes')!.style.setProperty('--up', `${Math.round(Math.max(0, Math.min(free, innerWidth * 0.16)))}px`);
}
addEventListener('resize', tuck);

/** Заголовки штампуются по мере прокрутки. Текст заранее не прячем. */
async function reveal(main: HTMLElement) {
  const { animate, inView } = await motion();
  if (!main.isConnected) return;
  const stamp = root.dataset.part === 'p3'
    ? { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 -20% 0)'], y: [26, 0] }
    : root.dataset.part === 'p4'
    ? { clipPath: ['inset(50% 0 50% 0)', 'inset(-10% 0 -20% 0)'] }
    : root.dataset.part === 'p5'
    ? { scale: [1.3, 1], rotate: [5, 0], opacity: [0, 1] }
    : { clipPath: ['polygon(0 12%,0 0,0 86%,0 100%)', 'polygon(0 12%,100% 0,98% 86%,2% 100%)'] };
  const heads = main.querySelectorAll('.page h2'), nums = main.querySelectorAll('.num');
  if (heads.length) stops.push(inView(heads, (el) => { animate(el, stamp, { duration: 0.45, ease: OUT }); }, { margin: '0px 0px -8% 0px' }));
  if (nums.length) stops.push(inView(nums, (el) => { animate(el, { scale: [1.9, 1], rotate: [-28, el.parentElement!.matches(':nth-child(even)') ? 5 : -6] }, { type: 'spring', stiffness: 520, damping: 24 }); }, { margin: '0px 0px -12% 0px' }));
}

function leave() {
  stops.forEach((s) => s());
  stops = [];
  document.querySelectorAll('.shard').forEach((x) => x.remove());
}

function enter() {
  leave();
  const bar = $('nav.main'), slab = $('.hero .slab'), main = $('#main');
  if (bar) shard(bar);
  tuck();
  if (!prefs.motion || !main) return;
  if (slab) void depth(slab);
  if (root.dataset.page !== 'map') void reveal(main);
}

/* ---------- переход между страницами ---------- */
document.addEventListener('astro:before-preparation', (e) => {
  from = root.dataset.page ?? '';
  samePage = e.from.pathname === e.to.pathname;
});
/* Лезвие (или волну) показываем только в миг перехода, а не пока страница скачивается. */
document.addEventListener('astro:after-preparation', () => {
  if (prefs.motion && !samePage && !document.hidden && 'startViewTransition' in document) root.classList.add('cutting');
});
document.addEventListener('astro:before-swap', (e) => {
  leave();
  const t = (e as TransitionBeforeSwapEvent).viewTransition;
  if (!root.classList.contains('cutting')) { t.ready.catch(() => {}); t.skipTransition(); return; }
  const done = () => root.classList.remove('cutting');
  t.ready.catch(() => {});
  t.finished.then(done, done);
  document.addEventListener('astro:after-swap', () => root.classList.add('cutting'), { once: true });
});
document.addEventListener('astro:after-swap', () => {
  root.dataset.from = from;
  mark();
  secrets();
});

/* ---------- заставка P5X ---------- */
async function intro(ask: boolean) {
  const { open } = await import('./intro');
  open(ask, async (loud) => {
    root.classList.remove('await-intro');
    if (loud === null) return;
    set('sound', loud);
    set('motion', loud);
    mark();
    enter();
    await noise('enter');
  });
}

load();
mark();
secrets();
void dock();
if (root.classList.contains('arrive')) setTimeout(() => root.classList.remove('arrive'), 1000);
if (root.classList.contains('await-intro')) void intro(!read('p5x-intro'));
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { load(); mark(); enter(); });
document.addEventListener('astro:page-load', () => {
  enter();
  /* Пока посетитель осматривается, спокойно подгружаем то, что скоро понадобится. */
  const later = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
  later(() => { if (prefs.motion) void motion(); if (prefs.sound) void sound(); });
});
