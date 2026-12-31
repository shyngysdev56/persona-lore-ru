<script lang="ts">
  /** Фотоальбом с фильтром и просмотром на весь экран. */
  import { onMount } from 'svelte';
  import { motion, play } from '~/client/motion';
  import { prefs } from '~/client/prefs.svelte';
  import type { Hero } from '~/lib/schema';
  import Pic from '../ui/Pic.svelte';

  let { img, album }: { img: string; album: Hero['album'] } = $props();
  let live = $state(false);
  let category = $state('');
  let at = $state(0);
  let opened = $state(false);
  /** Спойлер, который посетитель сам попросил показать. */
  let seen = $state(false);
  let box: HTMLDialogElement;
  let big: HTMLImageElement | undefined = $state();
  let list: HTMLUListElement;

  const spoilers = $derived(live && prefs.spoilers);
  const cats = $derived([...new Set(album.map((a) => a.category))]);
  const now = $derived(album[at]!);
  const EASE = [0.16, 1, 0.3, 1] as const;
  onMount(() => { live = true; });

  function open(i: number) {
    at = i;
    seen = true;
    opened = true;
    box.showModal();
  }
  function step(d: number) {
    seen = false;
    at = (at + d + album.length) % album.length;
    void play(big, { x: [d < 0 ? -70 : 70, 0], rotate: [d < 0 ? -2 : 2, 0], opacity: [0, 1] }, { duration: 0.28, ease: [...EASE] });
  }
  async function filter(c: string) {
    category = c;
    await Promise.resolve();
    const { stagger } = prefs.motion ? await motion() : { stagger: null };
    if (stagger) void play([...list.children].slice(0, 12), { opacity: [0, 1], rotate: [-7, 0], scale: [1.12, 1] }, { duration: 0.4, ease: [...EASE], delay: stagger(0.035) });
  }
</script>

<div class="filters">
  <button type="button" class="chip" aria-pressed={!category} onclick={() => filter('')}>Все</button>
  {#each cats as c (c)}<button type="button" class="chip" aria-pressed={category === c} onclick={() => filter(c)}>{c}</button>{/each}
</div>
<ul class="album" bind:this={list}>
  {#each album as a, i (i)}
    {#if !category || a.category === category}
      {const hid = $derived(!!a.spoiler && !spoilers)}
      <li><button type="button" class={['pic', { hid }]} data-nosnippet={a.spoiler ? '' : undefined} aria-label={hid ? 'Спойлер, нажмите, чтобы показать' : a.caption} onclick={() => open(i)}><Pic src="{img}thumb/{a.file}" alt={hid ? '' : a.caption} /><span>{hid ? 'Спойлер. Показать?' : a.caption}</span></button></li>
    {/if}
  {/each}
</ul>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={box} aria-label="Просмотр картинки" onclose={() => { opened = false; }}
  onclick={(e) => { if (e.target === box) box.close(); }}
  onkeydown={(e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }}>
  <button class="bx-close" type="button" aria-label="Закрыть" onclick={() => box.close()}>✕</button>
  <button class="bx-prev" type="button" aria-label="Предыдущая" onclick={() => step(-1)}>‹</button>
  <figure>
    {#if opened}
      <Pic src="{img}album/{now.file}" alt={now.caption} eager class={now.spoiler && !spoilers && !seen ? 'blur' : ''} onclick={() => { seen = true; }} bind:el={big} />
      <figcaption>{now.caption}{now.spoiler ? ' (спойлер)' : ''}. {at + 1} из {album.length}</figcaption>
    {/if}
  </figure>
  <button class="bx-next" type="button" aria-label="Следующая" onclick={() => step(1)}>›</button>
</dialog>
