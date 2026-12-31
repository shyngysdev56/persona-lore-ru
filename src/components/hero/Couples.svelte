<script lang="ts">
  /** Все пары списком с фильтром по отношениям. */
  import { onMount } from 'svelte';
  import { prefs } from '~/client/prefs.svelte';
  import type { Cast } from '~/lib/schema';
  import Face from '../ui/Face.svelte';
  export interface Couple { a: string; b: string; name: string; type: string; spoiler: boolean; href: string }
  let { img, types, couples }: { img: string; types: Cast['linkTypes']; couples: Couple[] } = $props();
  let type = $state('');
  let live = $state(false);
  onMount(() => { live = true; });
  const list = $derived(couples.filter((c) => (!c.spoiler || (live && prefs.spoilers)) && (!type || c.type === type)));
</script>

<div class="filters">
  <button type="button" class="chip" aria-pressed={!type} onclick={() => { type = ''; }}>Все</button>
  {#each Object.entries(types) as [k, t] (k)}<button type="button" class="chip" aria-pressed={type === k} onclick={() => { type = k; }}>{t.name}</button>{/each}
</div>
<ul class="couples">
  {#each list as c (c.href + c.type)}
    <li style:--t={types[c.type]!.color}><a href={c.href}><span class="duo"><Face {img} id={c.a} size={72} /><Face {img} id={c.b} size={72} /></span><b>{c.name}</b><em>{types[c.type]!.name}</em></a></li>
  {/each}
</ul>
