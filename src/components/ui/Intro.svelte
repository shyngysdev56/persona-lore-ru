<script lang="ts">
  /** Заставка: первый раз спрашивает про звук и анимацию, потом мелькает раз за вход. */
  import { onMount } from 'svelte';
  import { play } from '~/client/motion';
  import { write } from '~/client/prefs.svelte';
  import Cut from './Cut.svelte';
  import Pic from './Pic.svelte';

  let { ask, choose, gone }: { ask: boolean; choose: (loud: boolean | null) => void; gone: () => void } = $props();
  let box: HTMLDivElement;
  const rest = () => document.querySelectorAll<HTMLElement>('body>header,body>main,body>footer');

  onMount(() => {
    try { sessionStorage.setItem('p5x-in', '1'); } catch { /* не страшно */ }
    if (!ask) {
      choose(null);
      const t = setTimeout(gone, 950);
      return () => clearTimeout(t);
    }
    const back = document.activeElement as HTMLElement | null;
    rest().forEach((x) => { x.inert = true; });
    document.documentElement.classList.add('held');
    box.querySelector('button')?.focus();
    return () => (back?.isConnected && back !== document.body ? back : document.getElementById('main'))?.focus({ preventScroll: true });
  });

  async function close(loud: boolean, chosen: boolean) {
    write('p5x-intro', '1');
    rest().forEach((x) => { x.inert = false; });
    document.documentElement.classList.remove('held');
    choose(chosen ? loud : null);
    if (loud) await play(box, { clipPath: ['polygon(0 0,140% 0,120% 100%,0 100%)', 'polygon(0 0,0 0,-20% 100%,0 100%)'] }, { duration: 0.5, ease: [0.7, 0, 0.2, 1] });
    gone();
  }

  function keys(e: KeyboardEvent) {
    if (!ask) return;
    if (e.key === 'Escape') return void close(false, false);
    if (e.key !== 'Tab') return;
    const l = [...box.querySelectorAll('button')], i = l.indexOf(document.activeElement as HTMLButtonElement);
    e.preventDefault();
    l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length]?.focus();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div id="intro" bind:this={box} class={ask ? 'ask' : 'flash'} role={ask ? 'dialog' : undefined} aria-modal={ask || undefined} aria-label={ask ? 'Как войдём?' : undefined} aria-hidden={!ask || undefined} onkeydown={keys}>
  <div class="gaze" aria-hidden="true">
    {#each ['shun', 'motoha', 'riko'] as id, i}<span style:--i={i}><Pic src="/img/cut/{id}" alt="" eager /></span>{/each}
  </div>
  {#if ask}
    <div class="say">
      <Cut text="Верни свои желания" tag="p" />
      <p>Фан-сайт о героях Persona 5: The Phantom X. Как войдём?</p>
      <div class="acts">
        <button type="button" class="btn" onclick={() => close(true, true)}>Со звуком и анимацией</button>
        <button type="button" class="btn ghost" onclick={() => close(false, true)}>Тихо</button>
      </div>
      <p class="small">Звук и анимацию можно переключить вверху страницы.</p>
    </div>
  {/if}
</div>
