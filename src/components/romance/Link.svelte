<script lang="ts">
  /** Роман по связи арканы (Persona 3, 4 и 5): гайд по рангам и режим «Пройти историю». */
  import { EN } from '~/lib/lang';
  import { onMount, tick } from 'svelte';
  import { love, load, reset, toggleRank } from '~/client/love.svelte';
  import { play } from '~/client/motion';
  import { best, next, start, step, steps, type Place } from '~/lib/link';
  import { verdict } from '~/lib/romance';
  import type { LinkTalk, SocialLink } from '~/lib/schema';

  let { id, name, s, game }: { id: string; name: string; s: SocialLink; game: string } = $props();

  let tab = $state<'guide' | 'story'>('guide');
  let path = $state(start());
  // svelte-ignore state_referenced_locally
  let at = $state<Place | null>(next(s, start()));
  let picked = $state<number | null>(null);
  let points = $state(0);
  let could = $state(0);
  let broke = $state(false);
  let body: HTMLDivElement;

  const total = $derived(steps(s));
  const done = $derived(love.done[id] ?? []);
  const r = $derived(at && s.ranks[at.rank]);
  const t = $derived(at && at.talk >= 0 ? r?.talks?.[at.talk] : undefined);
  const WHEN = { flag: 'После романтического ответа', noflag: 'Если романтического ответа не было', soul: 'Роман', friend: 'Дружба' } as const;
  const MARK = { flag: 'открывает роман', soul: 'роман', friend: 'дружба', break: 'связь перевернётся' } as const;
  const EASE = [0.16, 1, 0.3, 1] as const;
  onMount(load);

  async function refocus() {
    await tick();
    body.querySelector<HTMLElement>('[data-next],[data-ans]:not([disabled])')?.focus({ preventScroll: true });
  }
  async function scene() {
    await refocus();
    body.scrollIntoView({ block: 'start' });
    void play(body.querySelector('.scene'), { y: [70, 0], opacity: [0, 1] }, { duration: 0.42, ease: [...EASE] });
  }
  async function answer(k: number) {
    const o = t!.opts[k]!;
    picked = k;
    points += o.points[0];
    could += best(t!);
    path = step(path, o.mark);
    broke = o.mark === 'break';
    await refocus();
    void play([...body.querySelectorAll('.mine, .react')], { scale: [1.08, 1] }, { type: 'spring', stiffness: 500, damping: 20 });
  }
  function go() {
    at = broke ? null : next(s, path, at!);
    picked = null;
    void scene();
  }
  function again() {
    path = start();
    at = next(s, path);
    points = could = 0;
    picked = null;
    broke = false;
    void scene();
  }
  function react(x: LinkTalk, k: number): string {
    const o = x.opts[k]!, top = best(x);
    if (o.mark === 'break') return `${name} обижена. Связь переворачивается, и дальше истории не будет, пока вы не помиритесь.`;
    if (o.mark === 'flag') return 'Романтический ответ. Теперь история может закончиться признанием.';
    if (o.mark === 'soul') return 'Вы вместе.';
    if (o.mark === 'friend') return 'Вы остаётесь друзьями.';
    if (!top) return 'Этот ответ ни на что не влияет.';
    return o.points[0] === top ? 'Лучший ответ.' : `Можно было точнее: «${x.opts.find((v) => v.points[0] === top)!.text}».`;
  }
</script>

{#snippet talkview(x: LinkTalk)}
  {const top = $derived(best(x))}
  <p class="q">{x.q}{#if x.when}{' '}<small class="cond">{WHEN[x.when].toLowerCase()}</small>{/if}</p>
  <ul class="opts">
    {#each x.opts as o}
      <li class={{ best: top > 0 && o.points[0] === top, soulish: o.mark === 'flag' || o.mark === 'soul', bad: o.mark === 'break' }}>
        <span>{o.text}{#if !EN}<small lang="en">{o.en}</small>{/if}</span>
        <b>{#if o.mark}<em>{MARK[o.mark]}</em>{/if}{#if o.mark !== 'soul' && o.mark !== 'friend' && o.mark !== 'break'}{o.points[0] ? `+${o.points[0]}` : 0}{/if}{#if o.points[1] !== o.points[0]}<small>без Персоны +{o.points[1]}</small>{/if}</b>
      </li>
    {/each}
  </ul>
{/snippet}

{#if s.ranks.length}
  <div class="tabs" role="group" aria-label="Режим">
    <button type="button" aria-pressed={tab === 'guide'} onclick={() => { tab = 'guide'; }}>Гайд по рангам</button>
    <button type="button" aria-pressed={tab === 'story'} onclick={() => { tab = 'story'; }}>Пройти историю</button>
  </div>
{/if}
<div id="lovebody" bind:this={body}>
  {#if tab === 'guide'}
    {#if s.note}<p class="note">{s.note}</p>{/if}
    {#if s.ranks.length}
      <div class="meter"><span>Пройдено {done.length} из {total}</span><i><b style:width="{(done.length / total) * 100}%"></b></i>{#if done.length}<button type="button" class="chip" onclick={() => reset(id)}>Сбросить отметки</button>{/if}</div>
      <p class="note">Ответы и очки взяты из {game}. Полное число дают, если с собой есть Персона той же арканы. Вопросы, где ответ ничего не меняет, пропущены. Самих сцен целиком в источниках нет: описания восстановлены по репликам и вики.</p>
      <ol class="ranks">
        {#each s.ranks as x}
          <li class={{ got: done.includes(x.rank), soulish: x.when === 'soul' || x.when === 'flag' }}>
            <div class="num" aria-label="Ранг {x.rank}">{x.rank}</div>
            <div>
              {#if x.when}<p class="cond">{WHEN[x.when]}</p>{/if}
              <h3>{x.title}</h3>
              <p>{x.text}</p>
              {#each x.talks ?? [] as y}{@render talkview(y)}{/each}
              <label class="tick"><input type="checkbox" checked={done.includes(x.rank)} onchange={() => toggleRank(id, x.rank)} /><span>Ранг пройден</span></label>
            </div>
          </li>
        {/each}
      </ol>
    {/if}
    {#if s.outings}
      <h2>Пять прогулок</h2>
      <ol class="ranks">
        {#each s.outings as x, i}
          <li><div class="num" aria-hidden="true">{i + 1}</div><div><h3>{x.place}</h3><p class="need">{#if !EN}<span lang="en">{x.en}</span>, {/if}поручение № {x.request}. Нужно: {x.need}</p><p>{x.text}</p><p class="ans">Награда: <b>{x.reward}</b></p></div></li>
        {/each}
      </ol>
    {/if}
    {#if s.dates.length}
      <h2>{game === 'Persona 5 Royal' ? 'Прогулки' : 'Звонки и фестиваль'}</h2>
      <div class="calls">{#each s.dates as d}<section><h3>{d.title}</h3>{@render talkview(d.talk)}</section>{/each}</div>
    {/if}
    <h2>Чем заканчивается</h2>
    {#if s.ranks.length}
      <div class="fork"><div><section><h4>Дружба</h4><p>{s.endings.friend}</p></section><section class="soul"><h4>Роман</h4><p>{s.endings.soul}</p></section></div></div>
    {:else}<p>{s.endings.soul}</p>{/if}
    <h2>На память</h2>
    <p><b>{s.keepsake.name}.</b> {s.keepsake.text}</p>
  {:else if r}
    {const top = $derived(t ? best(t) : 0)}
    <div class="scene">
      <div class="bar" aria-hidden="true"><i style:width="{((r.rank - 1) / total) * 100}%"></i></div>
      <p class="step">Ранг {r.rank} из {total} · очки: {points}</p>
      <h2>{r.title}</h2>
      <p>{r.text}</p>
      {#if t}
        <p class="q">{t.q}</p>
        <div class="answers">
          {#each t.opts as o, k}
            <button class={{ mine: k === picked, best: picked !== null && top > 0 && o.points[0] === top }} type="button" data-ans={k} disabled={picked !== null} onclick={() => answer(k)}><span>{o.text}</span>{#if picked !== null}<b>{o.points[0] ? `+${o.points[0]}` : 0}</b>{/if}</button>
          {/each}
        </div>
        {#if picked !== null}<p class="react" role="status">{react(t, picked)}</p>{/if}
      {/if}
      {#if !t || picked !== null}<button type="button" class="btn" data-next onclick={go}>{!broke && next(s, path, at!) ? 'Дальше' : 'К финалу'}</button>{/if}
    </div>
  {:else}
    <div class="scene end">
      <p class="step">Финал</p>
      <h2>{broke ? 'Связь перевернулась' : path.route === 'soul' ? 'Роман' : 'Дружба'}</h2>
      <p>{broke ? 'Одно неосторожное слово, и доверие потеряно. В игре придётся просить прощения и начинать этот ранг снова.' : path.route === 'soul' ? s.endings.soul : s.endings.friend}</p>
      {#if !broke}
        <p>{verdict(points, could, name)}</p>
        <p class="score">{points} из {could} очков за ответы</p>
        {#if path.route !== 'soul'}<p>Хотите признания? {s.opens}</p>{/if}
      {/if}
      <div class="acts"><button type="button" class="btn" data-next onclick={again}>Пройти заново</button><button type="button" class="btn ghost" onclick={() => { tab = 'guide'; }}>Открыть гайд</button></div>
    </div>
  {/if}
</div>
