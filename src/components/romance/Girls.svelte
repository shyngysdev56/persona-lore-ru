<script lang="ts">
  /** Список героинь с избранным. */
  import { love } from '~/client/love.svelte';
  import Pic from '../ui/Pic.svelte';
  import Heart from './Heart.svelte';
  export interface Girl { id: string; name: string; age: string; when: string; ranks: number }
  let { girls, base = '/p5x/', img = '/img/' }: { girls: Girl[]; base?: string; img?: string } = $props();
  let only = $state(false);
  const some = $derived(girls.some((g) => love.fav.includes(g.id)));
  const list = $derived(only && some ? girls.filter((g) => love.fav.includes(g.id)) : girls);
</script>

{#if some}
  <div class="filters">
    <button type="button" class="chip" aria-pressed={!only} onclick={() => { only = false; }}>Все</button>
    <button type="button" class="chip" aria-pressed={only} onclick={() => { only = true; }}>Избранные</button>
  </div>
{/if}
<ul class="girls">
  {#each list as g (g.id)}
    {const done = $derived(love.done[g.id]?.length ?? 0)}
    <li>
      <Heart id={g.id} name={g.name} />
      <a class="girl ready" href="{base}romance/{g.id}/"><span class="shot"><Pic src="{img}hero/{g.id}" alt="" /></span><b>{g.name}</b><em>{g.age ? `${g.age} лет` : ''}</em><span>{g.when}</span><i>{done && g.ranks ? `Пройдено ${done} из ${g.ranks}` : 'Читать историю'}</i></a>
    </li>
  {/each}
</ul>
