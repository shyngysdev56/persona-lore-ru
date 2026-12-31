<script lang="ts">
  /** Кнопки «Музыка» и LOFI, а под ними плеер. Музыка играет и с закрытой панелью. */
  import { onMount, tick } from 'svelte';
  import { find, mine, music, partOf, play, restore } from '~/client/music.svelte';
  import { HOME } from '~/lib/lang';
  import Shelves from './Shelves.svelte';
  import Tape from './Tape.svelte';

  let opener = $state<HTMLButtonElement>();
  let panel = $state<HTMLElement>();
  let part = $state('velvet');
  /** Из какой части пришли: LOFI откроется её сценой. */
  let from = $state('');
  const now = $derived(find(music.id));

  const here = () => (['p3', 'p4', 'p5', 'p5x'].find((p) => p === document.documentElement.dataset.part) ?? 'velvet');
  onMount(async () => {
    if (here() !== 'velvet') from = `#${here()}`;
    if (await restore()) void play(music.id!, music.at);
  });
  async function open() {
    part = music.id ? partOf(music.id) : here();
    void mine();
    music.open = true;
    await tick();
    panel?.focus({ preventScroll: true });
  }
  async function shut() {
    music.open = false;
    await tick();
    opener?.focus({ preventScroll: true });
  }
  /** В LOFI музыка нужна сразу: просим страницу начать с песни. */
  function lofi() {
    try { sessionStorage.setItem('persona-music-on', '1'); } catch { /* включат кнопкой */ }
  }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && music.open && panel?.contains(document.activeElement)) void shut(); }} />
<div class="mus-pair">
  <button class="mus-open" type="button" bind:this={opener} aria-expanded={music.open} onclick={() => (music.open ? shut() : open())}>
    {#if music.playing}<i class="mus-eq" aria-hidden="true"><b></b><b></b><b></b></i>{:else}<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 3 21 1v15.5a3.5 3.5 0 1 1-2-3.2V6.4L11 7.8v11.7a3.5 3.5 0 1 1-2-3.2Z" /></svg>{/if}<span>Музыка</span>
  </button>
  <a class="mus-lofi" href={`${HOME}lofi/${from}`} data-astro-reload onclick={lofi} title="Герои, музыка и тишина на весь экран">LOFI</a>
</div>
<section class="mus" aria-label="Плеер" tabindex="-1" hidden={!music.open} bind:this={panel}>
  <header>
    <h2>Музыка</h2>
    <button type="button" onclick={shut} aria-label="Закрыть плеер">✕</button>
  </header>
  {#if now}<Tape />{/if}
  <Shelves bind:part />
</section>
