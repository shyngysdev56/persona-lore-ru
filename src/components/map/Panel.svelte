<script lang="ts">
  import { EN } from '~/lib/lang';
  import type { Graph, Tie } from '~/lib/graph';
  import { pairSlug } from '~/lib/graph';
  import type { Part } from '~/lib/parts';
  import { plural } from '~/lib/text';
  import Face from '../ui/Face.svelte';

  let { graph, part, sel, cmp, spoilers, picking, ready, choose, compare, pick }: {
    graph: Graph; part: Part; sel: string | null; cmp: string | null; spoilers: boolean; picking: boolean; ready: boolean;
    choose: (id: string | null) => void; compare: (a: string, b: string) => void; pick: () => void;
  } = $props();

  const types = $derived(Object.entries(graph.cast.linkTypes));
  const ties = $derived(sel ? graph.ties(sel, spoilers) : []);
  const hidden = $derived(sel && !spoilers ? graph.hidden(sel) : 0);
  const both = $derived(sel && cmp ? graph.between(sel, cmp, spoilers) : []);
  const way = $derived(sel && cmp && !both.length ? graph.path(sel, cmp, spoilers) : null);
</script>

{#snippet bond(l: Tie, a: string, b: string)}
  <div class="pair" style:--t={graph.cast.linkTypes[l.type]!.color}>
    <strong>{graph.cast.linkTypes[l.type]!.name}{l.spoiler ? ' · спойлер' : ''}</strong>
    {#if l.role === l.back}
      <p class="who">Друг для друга: {l.role}</p>
    {:else}
      <p class="who">{b} — {l.role}{#if l.back !== '—'}<br />{a} — {l.back}{/if}</p>
    {/if}
    <p>{l.text}</p>
  </div>
{/snippet}

{#if !sel}
  <h2>Кто здесь кто</h2>
  <p>В кругу {plural(graph.ids.length, 'персонаж', 'персонажа', 'персонажей')} игры, линии — их отношения. Нажмите на героя, чтобы увидеть, с кем он связан и почему.</p>
  <ul class="legend">{#each types as [k, t] (k)}<li><i style:background={t.color}></i>{t.name}</li>{/each}</ul>
  {#if part.pairs}<p><a href="{part.base}pair/">Все пары списком</a></p>{/if}
  <p>С чего начать:</p>
  <div class="starts">
    {#each graph.cast.people.filter((p) => p.group === part.core) as p (p.id)}
      <button type="button" class="chip" onclick={() => choose(p.id)}><Face img={part.img} id={p.id} size={36} />{p.short}</button>
    {/each}
  </div>
{:else if cmp}
  {const p = $derived(graph.person(sel))}
  {const q = $derived(graph.person(cmp))}
  <button type="button" class="back" onclick={() => choose(sel)}>← Все связи: {p.short}</button>
  <div class="duo"><Face img={part.img} id={sel} size={96} /><Face img={part.img} id={cmp} size={96} /></div>
  <h2>{p.short} и {q.short}</h2>
  {#if both.length}
    {#each both as l}{@render bond(l, p.short, q.short)}{/each}
    {#if part.pairs}<div class="acts"><a class="btn" href="{part.base}pair/{pairSlug(sel, cmp)}/">Страница пары</a></div>{/if}
  {:else if way}
    <p>Напрямую не связаны. Кратчайшая цепочка знакомств:</p>
    <ol class="chain">
      {#each way as id, i (id)}
        <li><button type="button" class="rel" onclick={() => choose(id)}><Face img={part.img} {id} size={44} /><span><b>{graph.person(id).short}</b>{#if i}<em>{graph.person(way[i - 1]!).short} → {graph.between(way[i - 1]!, id, spoilers)[0]?.role}</em>{/if}</span></button></li>
      {/each}
    </ol>
  {:else}
    <p>Связи между ними мы пока не нашли. Возможно, она скрыта как спойлер.</p>
  {/if}
{:else}
  {const p = $derived(graph.person(sel))}
  <button type="button" class="back" onclick={() => choose(null)}>← Вся карта</button>
  <div class="who-card">
    <Face img={part.img} id={sel} size={104} />
    <div><h2>{p.name}</h2>{#if !EN || p.code}<p class="en">{EN ? p.code : [p.en, p.code].filter(Boolean).join(', ')}</p>{/if}{#if p.age}<p class="en">Возраст: {p.age}</p>{/if}</div>
  </div>
  <p>{p.about}</p>
  <div class="acts">
    {#if ready}<a class="btn" href="{part.base}hero/{sel}/">Открыть страницу</a>{/if}
    <button type="button" class="btn ghost" aria-pressed={picking} onclick={pick}>{picking ? 'Выберите второго героя' : 'Сравнить с другим'}</button>
  </div>
  {#each types as [k, t] (k)}
    {const list = $derived(ties.filter((l) => l.type === k))}
    {#if list.length}
      <h3 style:--t={t.color}>{t.name} <small>{list.length}</small></h3>
      <ul class="rels">
        {#each list as l}
          <li><button type="button" class="rel" onclick={() => compare(sel, l.id)}><Face img={part.img} id={l.id} size={48} /><span><b>{graph.person(l.id).name}</b><em>{l.role}{l.spoiler ? ' · спойлер' : ''}</em></span></button></li>
        {/each}
      </ul>
    {/if}
  {/each}
  {#if hidden}<p class="note">Скрыто как спойлер: {hidden}. Показать можно кнопкой вверху страницы.</p>{/if}
{/if}
