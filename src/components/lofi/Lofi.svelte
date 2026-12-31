<script lang="ts">
  /** Полный экран LOFI: сцена с героем, подпись, музыка, звуки комнаты, таймер, дела. */
  import { onMount } from 'svelte';
  import { mix, SOUNDS, type Levels, type Sound } from '~/client/ambience';
  import { choose, find, mine, music, partOf, play, restore, toggle, wanted } from '~/client/music.svelte';
  import { load, prefs, read, set, write } from '~/client/prefs.svelte';
  import { weather } from '~/client/weather';
  import Shelves from '~/components/music/Shelves.svelte';
  import Tape from '~/components/music/Tape.svelte';
  import { HOME, LOCALE } from '~/lib/lang';
  import type { Scene } from '~/lib/schema';
  import Tasks, { type Task } from './Tasks.svelte';
  import Timer from './Timer.svelte';

  let { scenes }: { scenes: Scene[] } = $props();
  const KEY = 'persona-lofi';
  const PARTS = [['p3', 'P3'], ['p4', 'P4'], ['p5', 'P5'], ['p5x', 'P5X']] as const;
  const NAMES: Record<Sound, string> = { rain: 'Дождь', wind: 'Ветер', fire: 'Огонь', waves: 'Волны', train: 'Поезд', crickets: 'Сверчки' };
  const TOOLS = { songs: 'Песни', sounds: 'Звуки', timer: 'Таймер', tasks: 'Дела' } as const;
  type Tool = keyof typeof TOOLS;

  let scene = $state<Scene>();
  /** Сцены на экране: новая проявляется поверх старой, когда картинка загрузилась. */
  let layers = $state<{ scene: Scene; ready: boolean }[]>([]);
  let tool = $state<Tool | null>(null);
  let shelf = $state('velvet');
  let bare = $state(false);
  let full = $state(false);
  let canFull = $state(false);
  let exit = $state(HOME);
  let clock = $state('');
  let day = $state('');
  let tasks = $state<Task[]>([]);
  /** Своя смесь звуков. Пока её нет, звук подбирает сцена и он идёт вместе с музыкой. */
  let own = $state<Levels | null>(null);
  let look = $state({ x: 0, y: 0 });
  let canvas = $state<HTMLCanvasElement>();
  let strip = $state<HTMLElement>();

  const levels = $derived<Levels>(own ?? (scene && music.playing ? { [scene.sound]: 40 } : {}));
  const left = $derived(tasks.filter((t) => !t.done).length);

  function go(s: Scene, quiet = false) {
    if (s.id === scene?.id) return;
    const follow = !scene || music.id === scene.song;
    scene = s;
    layers = [...layers.slice(-1), { scene: s, ready: false }];
    /* Песня идёт за сценой, пока посетитель не выбрал свою. */
    if (follow && !quiet) {
      if (music.playing) void play(s.song);
      else choose(s.song);
    }
    history.replaceState(null, '', `#${s.id}`);
    requestAnimationFrame(() => {
      const b = strip?.querySelector<HTMLElement>('[aria-pressed=true]');
      if (b) strip!.scrollTo({ left: b.offsetLeft - (strip!.clientWidth - b.offsetWidth) / 2, behavior: prefs.motion ? 'smooth' : 'instant' });
    });
  }
  function shown(l: { scene: Scene; ready: boolean }) {
    l.ready = true;
    setTimeout(() => { if (layers.at(-1)?.scene.id === l.scene.id) layers = layers.slice(-1); }, prefs.motion ? 1300 : 0);
  }
  const step = (by: number) => go(scenes[(scenes.findIndex((s) => s.id === scene?.id) + by + scenes.length) % scenes.length]!);
  function pick(t: Tool) {
    tool = tool === t ? null : t;
    if (t === 'songs') { shelf = partOf(music.id); void mine(); }
  }
  function screen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  }

  onMount(() => {
    load();
    document.documentElement.classList.toggle('move', prefs.motion);
    canFull = document.fullscreenEnabled;
    let old: { scene?: string; own?: Levels | null; tasks?: Task[] } = {};
    try { old = JSON.parse(read(KEY) ?? '{}') as typeof old; } catch { /* запись испорчена, начинаем заново */ }
    own = old.own ?? null;
    tasks = Array.isArray(old.tasks) ? old.tasks : [];
    /* Адрес /lofi/#p4-naoto открывает сцену, /lofi/#p4 — часть. */
    const ask = location.hash.slice(1), by = (id?: string) => scenes.find((s) => s.id === id);
    const last = by(old.scene);
    go(by(ask) ?? (last?.part === ask ? last : scenes.find((s) => s.part === ask)) ?? last ?? scenes.find((s) => s.id === 'p5-joker')!, true);
    const from = document.referrer && new URL(document.referrer);
    if (from && from.origin === location.origin && !from.pathname.endsWith('/lofi/')) exit = from.pathname;
    const start = wanted();
    void restore().then(() => {
      if (!find(music.id)) choose(scene!.song);
      if (start) void play(music.id!, music.at);
    });
    const tell = () => {
      const now = new Date();
      clock = now.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      day = now.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
    };
    tell();
    const t = setInterval(tell, 1000);
    return () => clearInterval(t);
  });
  $effect(() => { if (scene) write(KEY, JSON.stringify({ scene: scene.id, own, tasks })); });
  $effect(() => mix(levels));
  $effect(() => { if (canvas && scene && prefs.motion) return weather(canvas, scene); });

  function keys(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { tool = null; bare = false; return; }
    if ((e.target as Element).closest('input,button,a')) return;
    const k = e.code;
    if (k === 'Space') { e.preventDefault(); toggle(); }
    else if (k === 'ArrowRight') step(1);
    else if (k === 'ArrowLeft') step(-1);
    else if (k === 'KeyF' && canFull) screen();
    else if (k === 'KeyH') bare = !bare;
  }
</script>

<svelte:window onkeydown={keys} onpointermove={(e) => { if (prefs.motion && e.pointerType === 'mouse') look = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; }} />
<svelte:document onfullscreenchange={() => { full = !!document.fullscreenElement; }} />

<div class={['lofi', { bare }]} data-look={scene?.part ?? 'p5'}>
  <div class="lofi-stage" style:background-image={scene && `url(/img/lofi/${scene.id}-t.webp)`} style:background-position={scene?.at} style:transform={`translate(${look.x * -14}px,${look.y * -10}px)`}>
    {#each layers as l (l.scene.id)}
      <picture class={{ in: l.ready }}><source type="image/avif" srcset={`/img/lofi/${l.scene.id}.avif`} /><img src={`/img/lofi/${l.scene.id}.webp`} alt="" style:object-position={l.scene.at} onload={() => shown(l)} /></picture>
    {/each}
    {#if scene && prefs.motion}<canvas bind:this={canvas} aria-hidden="true"></canvas>{/if}
  </div>

  {#if scene}
    <div class="lofi-top">
      <p class="lofi-clock"><time>{clock}</time><span>{day}</span></p>
      <div class="lofi-acts">
        <button type="button" aria-pressed={bare} title={bare ? 'Показать кнопки' : 'Спрятать кнопки'} aria-label={bare ? 'Показать кнопки' : 'Спрятать кнопки'} onclick={() => { bare = !bare; tool = null; }}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 5C6.5 5 2.6 9.3 1 12c1.6 2.7 5.5 7 11 7s9.4-4.3 11-7c-1.6-2.7-5.5-7-11-7Zm0 11.500a4.500 4.500 0 1 1 0-9 4.500 4.500 0 0 1 0 9Z" />{#if bare}<path d="m3 1 20 20-2 2L1 3Z" />{/if}</svg></button>
        <button type="button" aria-pressed={prefs.motion} title={prefs.motion ? 'Анимация включена' : 'Анимация выключена'} aria-label="Анимация" onclick={() => { set('motion', !prefs.motion); document.documentElement.classList.toggle('move', prefs.motion); look = { x: 0, y: 0 }; }}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M14 2 22 12l-8 10 2-7H9V9h7Z" />{#if prefs.motion}<path d="M1 6h6v2H1zM0 11h6v2H0zM1 16h6v2H1z" />{/if}</svg></button>
        {#if canFull}<button type="button" aria-pressed={full} title="На весь экран" aria-label="На весь экран" onclick={screen}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={full ? 'M9 2v7H2V6h4V2zM15 2h3v4h4v3h-7zM2 15h7v7H6v-4H2zM15 15h7v3h-4v4h-3z' : 'M2 2h7v3H5v4H2zM15 2h7v7h-3V5h-4zM2 15h3v4h4v3H2zM19 15h3v7h-7v-3h4z'} /></svg></button>{/if}
        <a class="lofi-out" href={exit}>Выйти</a>
      </div>
    </div>

    <div class="lofi-who" aria-live="polite">
      {#key scene.id}
        <h2>{scene.name}</h2>
        <p class="act">{scene.act}</p>
        <p class="life">{scene.life} <a href={`${HOME}${scene.part}/hero/${scene.hero}/`}>Страница персонажа</a></p>
      {/key}
    </div>

    <div class="lofi-desk">
      <Tape />
      <div class="lofi-strip" role="group" aria-label="Сцены" bind:this={strip}>
        {#each PARTS as [id, label] (id)}
          <div class="shelf"><b aria-hidden="true">{label}</b>
            {#each scenes.filter((s) => s.part === id) as s (s.id)}<button type="button" aria-pressed={s.id === scene.id} aria-label={`${s.name}, ${label}`} title={s.name} onclick={() => go(s)}><img src={`/img/lofi/${s.id}-t.webp`} alt="" width="128" height="72" /></button>{/each}
          </div>
        {/each}
      </div>
      <div class="lofi-tools" role="group" aria-label="Инструменты">
        {#each Object.entries(TOOLS) as [id, label] (id)}<button type="button" aria-expanded={tool === id} onclick={() => pick(id as Tool)}>{label}{#if id === 'tasks' && left}<i>{left}</i>{/if}</button>{/each}
      </div>
    </div>

    <section class="lofi-panel" aria-label={tool ? TOOLS[tool] : 'Инструменты'} hidden={!tool || bare}>
      <header><h2>{tool ? TOOLS[tool] : ''}</h2><button type="button" aria-label="Закрыть" onclick={() => { tool = null; }}>✕</button></header>
      {#if tool === 'songs'}<Shelves bind:part={shelf} />{/if}
      {#if tool === 'sounds'}
        <div class="sounds">
          {#each SOUNDS as s (s)}<label><span>{NAMES[s]}</span><input type="range" min="0" max="100" value={levels[s] ?? 0} style:--p={`${levels[s] ?? 0}%`} oninput={(e) => { own = { ...levels, [s]: Number(e.currentTarget.value) }; }} /></label>{/each}
          {#if own}<button type="button" class="lofi-btn" onclick={() => { own = null; }}>Как задумано в сцене</button>{:else}<p>Пока вы ничего не меняли, звук подбирает сцена. Он идёт вместе с музыкой.</p>{/if}
        </div>
      {/if}
      {#if tool === 'tasks'}<Tasks bind:tasks />{/if}
      <div hidden={tool !== 'timer'}><Timer /></div>
    </section>
  {/if}
</div>
