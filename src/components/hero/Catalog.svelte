<script lang="ts">
  /** Каталог героев с поиском и фильтрами. В P5X справа стоит тот, на ком курсор. */
  import { EN } from '~/lib/lang';
  import { onMount, untrack } from 'svelte';
  import { play } from '~/client/motion';
  import type { Part } from '~/lib/parts';
  import type { Cast, Person } from '~/lib/schema';
  import { fold } from '~/lib/text';
  import Cut from '../ui/Cut.svelte';
  import Face from '../ui/Face.svelte';
  import Pic from '../ui/Pic.svelte';

  type Card = Person & { ready: boolean; portrait: string; low: boolean };
  let { part, lead, cards, groups, love }: { part: Part; lead: string; cards: Card[]; groups: Cast['groups']; love: string[] } = $props();

  let group = $state('');
  let query = $state('');
  let romance = $state(false);
  let hot = $state<Card | null>(null);
  let shown = $state<Card | null>(null);
  let figure: HTMLImageElement | undefined = $state();
  let wide = false;

  /** Герои по группам, внутри группы сначала готовые страницы. */
  const shelves = $derived(
    Object.entries(groups)
      .map(([id, g]) => ({
        id,
        name: g.name,
        cards: cards
          .filter((p) => p.group === id && (!group || group === id) && (!romance || love.includes(p.id)) && fold(`${p.name} ${p.en} ${p.code}`).includes(fold(query)))
          .sort((a, b) => Number(b.ready) - Number(a.ready)),
      }))
      .filter((s) => s.cards.length),
  );

  function aim(c: Card | undefined) {
    if (!c || !wide || part.bust) return;
    hot = c;
    if (c === shown) return;
    const next = new Image();
    next.onload = () => {
      if (hot !== c) return;
      shown = c;
      void play(figure, { x: [90, 0], rotate: [3, 0], opacity: [0, 1] }, { duration: 0.32, ease: [0.16, 1, 0.3, 1] });
    };
    next.src = `${c.portrait}.avif`;
    next.onerror = () => { next.onerror = null; next.src = `${c.portrait}.webp`; };
  }
  $effect(() => {
    const first = shelves[0]?.cards[0];
    untrack(() => aim(first));
  });
  onMount(() => {
    const m = matchMedia('(min-width: 1000px)');
    const fit = () => { wide = m.matches; aim(shelves[0]?.cards[0]); };
    fit();
    m.addEventListener('change', fit);
    return () => m.removeEventListener('change', fit);
  });
</script>

<div class="page">
  <Cut text="Персонажи" />
  <p class="lead">{lead}</p>
  <div class="filters">
    <label class="sr" for="hq">Поиск</label><input id="hq" type="search" placeholder={part.find} bind:value={query} />
    <button type="button" class="chip" aria-pressed={!group} onclick={() => { group = ''; }}>Все</button>
    {#each Object.entries(groups) as [id, g] (id)}<button type="button" class="chip" aria-pressed={group === id} onclick={() => { group = id; }}>{g.name}</button>{/each}
    <button type="button" class="chip" aria-pressed={romance} onclick={() => { romance = !romance; }}>Возможен роман</button>
  </div>
  <ul id="cards" class="cards">
    {#each shelves as s (s.id)}
      <li class="grp"><h2>{s.name}</h2></li>
      {#each s.cards as p, k (p.id)}
        <li style:--k={k % 6}>
          <a class={['card', { ready: p.ready, hot: hot?.id === p.id }]} href={p.ready ? `${part.base}hero/${p.id}/` : `${part.base}#${p.id}`} onpointerenter={() => aim(p)} onfocus={() => aim(p)}>
            {#if part.bust}<span class="bust"><Pic src="{part.img}bust/{p.id}" alt="" /></span>{:else}<Face img={part.img} id={p.id} size={128} />{/if}
            <span class="t"><b>{p.name}</b><em>{EN ? p.code : [p.en, p.code].filter(Boolean).join(', ')}</em></span><span class="d">{p.about}</span>
            <span class="go">{p.ready ? 'Открыть страницу' : 'Показать на карте'}</span>
          </a>
        </li>
      {/each}
    {:else}
      <li class="none">Никого не нашли. Попробуйте другое имя или снимите фильтр.</li>
    {/each}
  </ul>
</div>
{#if !part.bust}
  <aside class={['preview', { low: shown?.low }]} aria-hidden="true">
    {#if shown}
      {const name = $derived(shown.code || shown.short)}
      <div class="codename" style:--n={Math.max(5, name.length)}>{name}</div>
      <Pic src={shown.portrait} alt="" eager bind:el={figure} />
      <p>{shown.about}</p>
    {/if}
  </aside>
{/if}
