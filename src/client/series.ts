/** Вход в серию: дверь открывается, экран заливает цвет выбранной части, и только потом переход. */
import { dock } from './music';
import { duck } from './music.svelte';
import { keepLang, load, prefs, set, setVoice, type Voice } from './prefs.svelte';
import './welcome';

const root = document.documentElement;
load();
void dock();
root.classList.toggle('move', prefs.motion);
document.querySelectorAll<HTMLElement>('.door').forEach((d, i) => d.style.setProperty('--i', String(i)));

const row = document.querySelector<HTMLElement>('.doors')!;
const all = [...row.querySelectorAll<HTMLElement>('.door')];
const ratio = (d: HTMLElement) => parseFloat(d.querySelector<HTMLElement>('.frame')!.style.getPropertyValue('--r'));
let on: HTMLElement | null = null;
/** Последняя раскрытая дверь: её фразой отвечаем на смену голоса. */
let last = all.find((d) => d.dataset.door === 'p5')!;

/** Ширины столбцов: раскрытой двери ровно под картинку с небольшими полями, остальным поровну. */
function lay(pointer?: number): void {
  const css = getComputedStyle(row), n = Number(css.getPropertyValue('--n')), gap = parseFloat(css.columnGap);
  const room = row.clientWidth - gap * (n - 1), h = all[0]!.querySelector('.frame')!.clientHeight || 1, even = room / n;
  const w = Array<number>(n).fill(even), rim = 12;
  if (on) {
    const i = all.indexOf(on) % n, full = h * ratio(on);
    /* Высокой картинке добавляем поля по бокам, широкой нужен только её размер. Соседи не сжимаются в щепки. */
    const open = Math.min(Math.max(ratio(on) > 1 ? full + rim : full * 1.1 + h * 0.05 + rim, even * 1.25), room * (n > 3 ? 0.74 : 0.8));
    const rest = room - open;
    let left = (rest / (n - 1)) * i;
    /* Дверь обязана остаться под курсором, иначе он проскочит на следующую: сдвигаем её за счёт соседей. */
    if (pointer !== undefined && i > 0 && i < n - 1) {
      const x = pointer - row.getBoundingClientRect().left - gap * i, thin = (rest / (n - 1)) * 0.5;
      left = Math.min(Math.max(left, x - open + 24), Math.max(left, rest - thin * (n - 1 - i)));
      left = Math.max(Math.min(left, x - 24), Math.min(left, thin * i));
    }
    for (let c = 0; c < n; c++) w[c] = c < i ? left / i : c > i ? (rest - left) / (n - 1 - i) : open;
  }
  row.style.gridTemplateColumns = w.map((x) => `${x.toFixed(2)}px`).join(' ');
  all.forEach((d, c) => {
    const full = h * ratio(d), box = w[c % n]! - rim;
    /* Раскрытая картинка целиком в раме; закрытая заполняет дверь до краёв. */
    d.querySelector<HTMLElement>('.frame')!.style.setProperty('--k', (d === on ? Math.min(1, box / full) : Math.max(1, even / full, box / full)).toFixed(4));
  });
}
new ResizeObserver(() => lay()).observe(row);

function open(d: HTMLElement | null, pointer?: number): void {
  if (d === on || root.dataset.go) return;
  on?.classList.remove('on');
  on = d;
  d?.classList.add('on');
  if (d) last = d;
  lay(pointer);
  speak(d);
}
row.addEventListener('pointerover', (e) => {
  const d = (e.target as Element).closest<HTMLElement>('.door');
  if (e.pointerType !== 'touch' && d) open(d, e.clientX);
});
row.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') open(null); });
row.addEventListener('focusin', (e) => { if ((e.target as Element).matches(':focus-visible')) open((e.target as Element).closest<HTMLElement>('.door')); });
row.addEventListener('focusout', (e) => { if (!row.contains(e.relatedTarget as Node | null) && !row.matches(':hover')) open(null); });

/* ---------- голоса ---------- */
const tapes = new Map<string, HTMLAudioElement>();
let talking: HTMLAudioElement | undefined, soon = 0;
const hushed = () => { talking?.pause(); duck(false); };
/** Фраза звучит, когда на двери задержались: пробежал мышью мимо — тишина. */
function speak(d: HTMLElement | null): void {
  clearTimeout(soon);
  hushed();
  if (!d || !prefs.sound) return;
  const id = `${prefs.voice}/${d.dataset.door!}`;
  const tape = tapes.get(id) ?? new Audio(`/voice/${id}.mp3`);
  tapes.set(id, tape);
  tape.onended = () => duck(false);
  soon = window.setTimeout(() => {
    talking = tape;
    tape.currentTime = 0;
    /* До первого нажатия на страницу браузер звук не даёт: молчим. */
    tape.play().then(() => duck(true), () => {});
  }, 160);
}
const picks = [...document.querySelectorAll<HTMLButtonElement>('[data-voice]')];
const mark = () => picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.voice === (prefs.sound ? prefs.voice : 'off'))));
mark();
picks.forEach((b) => b.addEventListener('click', () => {
  const v = b.dataset.voice!;
  set('sound', v !== 'off');
  if (v !== 'off') setVoice(v as Voice);
  mark();
  /* Сразу даём послушать, что выбрали. */
  speak(last);
}));
document.querySelectorAll<HTMLAnchorElement>('[data-lang]').forEach((a) => a.addEventListener('click', () => keepLang(a)));
/* Ключ во входе тоже включает звук. */
new MutationObserver(mark).observe(root, { attributeFilter: ['class'] });

/* Пальцем: первое касание раскрывает дверь и включает голос, второе или «Войти» впускает. */
let finger = false;
row.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; });
row.addEventListener('click', (e) => {
  const d = (e.target as Element).closest<HTMLElement>('.door');
  if (!finger || !d || d === on) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  open(d);
});

row.addEventListener('click', (event) => {
  const e = event as MouseEvent;
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-part]');
  if (!a || !prefs.motion || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || root.dataset.go) return;
  e.preventDefault();
  const part = a.dataset.part!;
  root.dataset.go = part;
  talking?.pause();
  a.classList.add('going');
  root.classList.add(`to-${part}`);
  try { sessionStorage.setItem('door', part); } catch { /* переход будет без волны */ }
  setTimeout(() => { location.href = a.href; }, part === 'p3' ? 950 : 700);
});
/* Кнопка «Назад» может вернуть страницу с залитым экраном: убираем. */
addEventListener('pageshow', () => {
  delete root.dataset.go;
  open(null);
  root.classList.remove('to-p3', 'to-p4', 'to-p5', 'to-p5x');
  document.querySelectorAll('.going').forEach((x) => x.classList.remove('going'));
});
