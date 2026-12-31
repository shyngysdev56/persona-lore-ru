/**
 * Музыка сайта: обычный звуковой плеер, без видео и чужих сервисов.
 * Песни сочинены для сайта (scripts/lofi.ts). Свои файлы посетителя лежат только в его браузере.
 */
import list from '~/content/music.json';
import * as shelf from './mine';
import { read, write } from './prefs.svelte';

export interface Track { id: string; title: string; scene?: string; sec?: number }

const KEY = 'persona-music';
const LIVE = 'persona-music-on';
export const PARTS: { id: string; name: string; tracks: Track[] }[] = list.parts;
const OWN: Track[] = PARTS.flatMap((p) => p.tracks);

export const music = $state({
  /** Панель открыта. Музыка играет и с закрытой. */
  open: false,
  id: null as string | null,
  playing: false,
  volume: 60,
  /** Где сейчас песня и сколько она длится, в секундах. */
  at: 0,
  sec: 0,
  problem: '' as '' | 'blocked' | 'broken',
  mine: [] as Track[],
});

export const isMine = (id: string | null): boolean => !!id?.startsWith('my-');
export const find = (id: string | null): Track | undefined => OWN.find((t) => t.id === id) ?? music.mine.find((t) => t.id === id);
export const partOf = (id: string | null): string => (isMine(id) ? 'mine' : (PARTS.find((p) => p.tracks.some((t) => t.id === id))?.id ?? 'velvet'));

let tape: HTMLAudioElement | undefined;
let quiet = false;
let saved = 0;
/** Адрес файла посетителя: живёт, пока играет. */
let link = '';
let order = 0;
let loaded: Promise<void> | undefined;

const live = (on: boolean) => {
  try {
    if (on) sessionStorage.setItem(LIVE, '1');
    else sessionStorage.removeItem(LIVE);
  } catch {
    /* Хранилище закрыто: после перехода музыку придётся включить снова. */
  }
};
const save = () => write(KEY, JSON.stringify({ id: music.id, t: Math.floor(music.at), v: music.volume }));
const loud = () => { if (tape) tape.volume = (music.volume / 100) ** 1.6 * (quiet ? 0.3 : 1); };

/** Песни посетителя подгружаем один раз. */
export const mine = (): Promise<void> => (loaded ??= shelf.all().then((l) => { music.mine = l; }));

function player(): HTMLAudioElement {
  if (tape) return tape;
  const a = tape = new Audio();
  a.preload = 'auto';
  a.onplaying = () => { music.playing = true; music.problem = ''; live(true); };
  a.onpause = () => { music.playing = false; if (!a.ended) save(); };
  a.onended = () => skip(1);
  a.ondurationchange = () => { if (Number.isFinite(a.duration)) music.sec = a.duration; };
  a.ontimeupdate = () => {
    music.at = a.currentTime;
    if (Math.abs(a.currentTime - saved) > 4) { saved = a.currentTime; save(); }
  };
  a.onerror = () => { if (a.getAttribute('src')) { music.playing = false; music.problem = 'broken'; } };
  loud();
  addEventListener('pagehide', save);
  if ('mediaSession' in navigator) {
    const on = (k: MediaSessionAction, f: () => void) => navigator.mediaSession.setActionHandler(k, f);
    on('play', toggle); on('pause', pause); on('nexttrack', () => skip(1)); on('previoustrack', () => skip(-1));
  }
  return a;
}

/** Восстанавливает последнюю песню. Возвращает true, если музыка играла и надо продолжить. */
export async function restore(): Promise<boolean> {
  const go = wanted();
  try {
    const m = JSON.parse(read(KEY) ?? '{}') as { id?: unknown; t?: unknown; v?: unknown };
    if (typeof m.v === 'number' && m.v >= 0 && m.v <= 100) music.volume = m.v;
    if (typeof m.id === 'string' && isMine(m.id)) await mine();
    if (music.id || typeof m.id !== 'string' || !find(m.id)) return false;
    music.id = m.id;
    music.sec = find(m.id)?.sec ?? 0;
    if (typeof m.t === 'number' && m.t > 0) music.at = m.t;
  } catch {
    /* Запись испорчена: начинаем с чистой. */
  }
  return go && music.id !== null;
}

/** Музыка была включена до перехода на эту страницу. */
export function wanted(): boolean {
  try { return sessionStorage.getItem(LIVE) === '1'; } catch { return false; }
}
/** Ставит песню, но не включает. */
export function choose(id: string): void {
  music.id = id;
  music.at = 0;
  music.sec = find(id)?.sec ?? 0;
  tape?.removeAttribute('src');
}

/** Включает песню. from — с какой секунды. */
export async function play(id: string, from = 0): Promise<void> {
  const turn = ++order, a = player();
  music.id = id;
  music.at = saved = from;
  music.sec = find(id)?.sec ?? 0;
  music.problem = '';
  save();
  let src = `/music/${id}.mp3`;
  if (isMine(id)) {
    const file = await shelf.one(id);
    if (turn !== order) return;
    if (!file) { music.playing = false; music.problem = 'broken'; return; }
    src = URL.createObjectURL(file);
  }
  if (link) URL.revokeObjectURL(link);
  link = src.startsWith('blob:') ? src : '';
  a.src = src;
  if (from) a.currentTime = from;
  await start(a);
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: find(id)?.title ?? '', artist: isMine(id) ? '' : 'Persona' });
}
async function start(a: HTMLAudioElement): Promise<void> {
  try {
    await a.play();
  } catch (e) {
    /* Новая песня прервала старую — не ошибка. Без нажатия браузер звук не даёт: просим нажать. */
    const why = (e as DOMException).name;
    if (why === 'NotAllowedError') { music.playing = false; music.problem = 'blocked'; AGAIN.forEach((t) => addEventListener(t, again, true)); }
    else if (why !== 'AbortError') { music.playing = false; music.problem = 'broken'; }
  }
}
/** Музыка играла до перехода, а браузер промолчал: продолжаем с первого нажатия где угодно. Кнопки плеера после этого работают как обычно. */
const AGAIN = ['click', 'keydown'] as const;
function again(): void {
  const need = music.problem === 'blocked' && wanted() && !!tape?.getAttribute('src');
  if (need && navigator.userActivation?.hasBeenActive === false) return;
  AGAIN.forEach((t) => removeEventListener(t, again, true));
  if (need) void start(tape!);
}

export function pause(): void {
  live(false);
  tape?.pause();
}
export function toggle(): void {
  if (music.playing) return pause();
  if (tape?.getAttribute('src') && !tape.error) return void start(tape);
  void play(music.id ?? OWN[0]!.id, music.id ? music.at : 0);
}
/** Соседняя песня с той же полки, по кругу. */
export function skip(by: 1 | -1): void {
  const part = partOf(music.id);
  const tracks = part === 'mine' ? music.mine : PARTS.find((p) => p.id === part)!.tracks;
  const i = tracks.findIndex((t) => t.id === music.id);
  void play(tracks[(i + by + tracks.length) % tracks.length]!.id);
}
export function seek(sec: number): void {
  music.at = sec;
  if (tape?.getAttribute('src')) tape.currentTime = sec;
  save();
}
/** Пока говорит герой, песня звучит тише. */
export function duck(on: boolean): void {
  quiet = on;
  loud();
}
export function volume(v: number): void {
  music.volume = v;
  loud();
  save();
}

/** Добавляет файлы посетителя. Возвращает, сколько не подошло. */
export async function add(files: Iterable<File>): Promise<number> {
  await mine();
  let bad = 0, first = '';
  for (const f of files) {
    const t = await shelf.put(f);
    if (!t) { bad++; continue; }
    music.mine.push(t);
    first ||= t.id;
  }
  if (first) void play(first);
  return bad;
}
export async function remove(id: string): Promise<void> {
  if (music.id === id) {
    pause();
    tape?.removeAttribute('src');
    music.id = null;
    music.at = music.sec = 0;
    save();
  }
  music.mine = music.mine.filter((t) => t.id !== id);
  await shelf.drop(id);
}
