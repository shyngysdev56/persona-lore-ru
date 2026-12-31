<script lang="ts">
  /** Роман с героиней: гайд по рангам с отметками и режим «Пройти историю». */
  import { EN } from '~/lib/lang';
  import { onMount, tick } from 'svelte';
  import { love, load, reset, toggleRank } from '~/client/love.svelte';
  import { play } from '~/client/motion';
  import type { Offer } from '~/lib/gifts';
  import { best, ending, line, maxPoints, trait, verdict, type Route } from '~/lib/romance';
  import type { Rank, Synergy } from '~/lib/schema';

  let { id, name, s, offers }: { id: string; name: string; s: Omit<Synergy, 'gifts'>; offers: Offer[] } = $props();

  let tab = $state<'guide' | 'story'>('guide');
  let at = $state(0);
  let points = $state(0);
  let picked = $state<number | null>(null);
  let route = $state<Route | null>(null);
  let body: HTMLDivElement;

  const done = $derived(love.done[id] ?? []);
  const max = $derived(maxPoints(s.ranks));
  const r = $derived(s.ranks[at]);
  const answered = $derived(!r?.opts || picked !== null);
  const canGo = $derived(answered && (!r?.route || route !== null));
  const EASE = [0.16, 1, 0.3, 1] as const;
  onMount(load);

  /** После ответа ведём фокус к следующей кнопке, чтобы можно было играть с клавиатуры. */
  async function refocus() {
    await tick();
    body.querySelector<HTMLElement>('[data-next],[data-route]:not([disabled]),[data-ans]:not([disabled])')?.focus({ preventScroll: true });
  }
  async function bump() {
    await refocus();
    void play([...body.querySelectorAll('.mine, .react')], { scale: [1.12, 1] }, { type: 'spring', stiffness: 600, damping: 18 });
  }
  async function scene() {
    await refocus();
    body.scrollIntoView({ block: 'start' });
    void play(body.querySelector('.scene'), { x: [160, 0], rotate: [3, 0], opacity: [0, 1] }, { duration: 0.38, ease: [...EASE] });
  }
  function answer(k: number) { picked = k; points += r!.opts![k]!.points; void bump(); }
  function choose(k: Route) { route = k; void bump(); }
  function next() { at++; picked = null; void scene(); }
  function again() { at = 0; points = 0; picked = null; route = null; void scene(); }
</script>

{#snippet said(x: Rank, k: Route)}
  {const l = $derived(line(x, k))}
  <p>{#if l.en}«{l.text}»{#if !EN}<small lang="en">{l.en}</small>{/if}{:else}{l.text}<small>точной фразы нет в источниках</small>{/if}</p>
  <p>{ending(x, k)}</p>
{/snippet}

{#if s.ranks.length}
  <div class="tabs" role="group" aria-label="Режим">
    <button type="button" aria-pressed={tab === 'guide'} onclick={() => { tab = 'guide'; }}>Гайд по рангам</button>
    <button type="button" aria-pressed={tab === 'story'} onclick={() => { tab = 'story'; }}>Пройти историю</button>
  </div>
{/if}
<div id="lovebody" bind:this={body}>
  {#if tab === 'guide'}
    {#if s.ranks.length}
      <div class="meter"><span>Пройдено {done.length} из {s.ranks.length}</span><i><b style:width="{(done.length / s.ranks.length) * 100}%"></b></i>{#if done.length}<button type="button" class="chip" onclick={() => reset(id)}>Сбросить отметки</button>{/if}</div>
    {/if}
    {#if s.note || s.thin}<p class="note">{s.note ?? 'Вопросы, ответы и очки взяты из гайдов. Самих сцен целиком в источниках нет, поэтому их описания восстановлены по репликам и вики и в деталях могут отличаться от игры.'}</p>{/if}
    {#if s.ranks.length}
      <ol class="ranks">
        {#each s.ranks as x (x.rank)}
          {const top = $derived(best(x))}
          <li class={{ got: done.includes(x.rank) }}>
            <div class="num" aria-label="Ранг {x.rank}">{x.rank}</div>
            <div>
              <h3>{x.title}</h3>
              {#if x.need}<p class="need">Нужно: {trait(s.stat)}, уровень {x.need}</p>{/if}
              <p>{x.text}</p>
              {#if x.gap}<p class="note">{x.gap}</p>{/if}
              {#if x.opts}
                <p class="q">{x.q}</p>
                <ul class="opts">{#each x.opts as o}<li class={{ best: o.points === top }}><span>{o.text}{#if !EN}<small lang="en">{o.en}</small>{/if}</span><b>+{o.points}</b></li>{/each}</ul>
              {/if}
              {#if x.route}
                <div class="fork"><p class="q">{x.route.q}</p><div><section><h4>Дружба</h4>{@render said(x, 'friend')}</section><section class="soul"><h4>Роман</h4>{@render said(x, 'soul')}</section></div></div>
              {/if}
              <label class="tick"><input type="checkbox" checked={done.includes(x.rank)} onchange={() => toggleRank(id, x.rank)} /><span>Ранг пройден</span></label>
            </div>
          </li>
        {/each}
      </ol>
    {/if}
    {#if s.bonus}<h2>Что даёт синергия</h2><p>{s.bonus}</p>{/if}
    {#if s.dates.length}
      <h2>Куда сходить вместе</h2>
      <ul class="dates">
        {#each s.dates as d}
          <li class={{ soul: d.soul }}><h3>{d.place}{#if d.soul}{' '}<small>только роман</small>{/if}</h3><p>{d.text}</p><p class="ans"><b>{d.best}</b> {d.bestPts ?? '+60'}</p><p class="alt">{d.other}</p></li>
        {/each}
      </ul>
    {/if}
    <h2>Что подарить</h2>
    {#if offers.length}
      <div class="scroll">
        <table>
          <thead><tr><th>Подарок</th><th>В игре</th><th>Очки в первый раз</th><th>Цена</th><th>Где взять</th></tr></thead>
          <tbody>
            {#each offers as g}
              <tr>
                <td>{g.name}{#if !EN}<small class="en" lang="en">{g.en}</small>{/if}</td><td lang="en">{g.en}</td><td>{g.points ? `+${g.points}` : 'нет данных'}</td>
                <td>{g.cost}{#if g.costNote}<small>{g.costNote}</small>{/if}</td>
                <td>{#each g.places as p, i}{#if i}<br />{/if}{p}{/each}{#if g.placeNote}<small>{g.placeNote}</small>{/if}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <p>Любимые подарки этой героини источники пока не называют.</p>
    {/if}
    <p class="note">Любой героине подойдут диффузор для ароматов (+56, 12 000 ¥), снежный шар (+48, 10 000 ¥), эфирные масла (+38, 7 700 ¥), «Монблан» (+30, 6 000 ¥), набор конфет и лимитированный брелок (по +16, 3 000 ¥). Очки указаны за первый такой подарок. Цены и магазины взяты из гайда Lufelnet, в вашей версии игры они могут отличаться.</p>
    <h2>Чем отличаются пути</h2>
    <div class="fork"><div><section><h4>Близкие друзья</h4><p>{s.perks.friend}</p></section><section class="soul"><h4>Родственные души</h4><p>{s.perks.soul}</p></section></div></div>
  {:else if r}
    {const top = $derived(best(r))}
    <div class="scene">
      <div class="bar" aria-hidden="true"><i style:width="{(at / s.ranks.length) * 100}%"></i></div>
      <p class="step">Ранг {r.rank} из 20 · очки: {points}</p>
      <h2>{r.title}</h2>
      <p>{r.text}</p>
      {#if r.opts}
        <p class="q">{r.q}</p>
        <div class="answers">
          {#each r.opts as o, k}
            <button class={{ mine: k === picked, best: picked !== null && o.points === top }} type="button" data-ans={k} disabled={picked !== null} onclick={() => answer(k)}><span>{o.text}</span>{#if picked !== null}<b>+{o.points}</b>{/if}</button>
          {/each}
        </div>
        {#if picked !== null}<p class="react" role="status">{r.opts[picked]!.points === top ? 'Лучший ответ.' : `Можно было точнее: «${r.opts.find((o) => o.points === top)!.text}».`}</p>{/if}
      {/if}
      {#if r.route && answered}
        <p class="q big">{r.route.q}</p>
        <div class="answers two">
          {#each ['friend', 'soul'] as const as k}<button class={{ mine: route === k }} type="button" data-route={k} disabled={route !== null} onclick={() => choose(k)}><span>{line(r, k).text}</span></button>{/each}
        </div>
        {#if route}<p class="react" role="status">{ending(r, route)}</p>{/if}
      {/if}
      {#if canGo}<button type="button" class="btn" data-next onclick={next}>{at === s.ranks.length - 1 ? 'К финалу' : 'Дальше'}</button>{/if}
    </div>
  {:else}
    <div class="scene end">
      <p class="step">Финал</p>
      <h2>{route === 'soul' ? 'Родственные души' : 'Близкие друзья'}</h2>
      <p>{verdict(points, max, name)}</p>
      <p class="score">{points} из {max} очков за ответы</p>
      <div class="acts"><button type="button" class="btn" data-next onclick={again}>Пройти заново</button><button type="button" class="btn ghost" onclick={() => { tab = 'guide'; }}>Открыть гайд</button></div>
    </div>
  {/if}
</div>
