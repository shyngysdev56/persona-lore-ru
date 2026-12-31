<script lang="ts">
  import { onMount } from 'svelte';
  import { love, load, toggleFav } from '~/client/love.svelte';
  import { play } from '~/client/motion';
  let { id, name }: { id: string; name: string } = $props();
  let el: HTMLButtonElement;
  const on = $derived(love.fav.includes(id));
  onMount(load);
  function tap() {
    toggleFav(id);
    if (on) void play(el, { scale: [1.7, 1] }, { type: 'spring', stiffness: 500, damping: 14 });
  }
</script>

<button type="button" class="heart" bind:this={el} data-fav={id} aria-pressed={on} aria-label="{on ? 'Убрать из избранного: ' : 'В избранное: '}{name}" onclick={tap}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 21 3 12.4C.6 10 1 5.6 4.2 4.2 7 3 10 4 12 7c2-3 5-4 7.8-2.8C23 5.6 23.4 10 21 12.4Z" /></svg></button>
