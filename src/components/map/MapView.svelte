<script lang="ts">
  /**
   * Карта связей. На широком экране все герои сразу, на телефоне выбранный герой и его связи.
   * Выбор живёт в адресе: /p5x/#motoha или /p5x/#motoha/riko.
   */
  import { onMount } from 'svelte';
  import { prefs } from '~/client/prefs.svelte';
  import { Graph } from '~/lib/graph';
  import { burst, chord, circle, few, orbits, star, tornDisc } from '~/lib/layout';
  import { fold } from '~/lib/text';
  import type { Part } from '~/lib/parts';
  import type { Cast } from '~/lib/schema';
  import Face from '../ui/Face.svelte';
  import Node from './Node.svelte';
  import Panel from './Panel.svelte';

  let { cast, part, ready }: { cast: Cast; part: Part; ready: string[] } = $props();
  // svelte-ignore state_referenced_locally
  const graph = new Graph(cast);

  let live = $state(false);
  let narrow = $state(false);
  let picked = $state<string | null>(null);
  let cmp = $state<string | null>(null);
  let picking = $state(false);
  let fresh = $state(true);
  let hover = $state<string | null>(null);
  let query = $state('');
  let strip: HTMLDivElement | undefined = $state();

  const spoilers = $derived(live && prefs.spoilers);
  const sel = $derived(picked ?? (narrow ? part.first : null));
  const ties = $derived(sel ? graph.ties(sel, spoilers) : []);
  /** Для каждого связанного героя — одна линия, последняя по списку. */
  const rel = $derived(new Map(ties.map((t) => [t.id, t])));
  const chain = $derived(sel && cmp ? (graph.path(sel, cmp, spoilers) ?? [sel, cmp]) : null);
  const ring = $derived(narrow ? few(chain ?? [...rel.keys()]) : part.orbits ? orbits(part.orbits) : circle(graph, part.core));
  const color = (type: string) => cast.linkTypes[type]!.color;
  const hits = $derived(query.trim() ? cast.people.filter((p) => fold([p.short, p.name, p.en, p.code].join(' ')).includes(fold(query))).slice(0, 6) : null);
  const isOn = (id: string) => (chain ? chain.includes(id) : !sel || rel.has(id) || id === sel);

  function sync() {
    const [a, b] = location.hash.slice(1).split('/');
    picked = graph.has(a) ? a : null;
    cmp = picked && graph.has(b) && b !== a ? b : null;
  }

  function choose(id: string | null) {
    if (picking && sel && id && id !== sel) { picked = sel; cmp = id; }
    else { picked = id; cmp = null; }
    picking = false;
    fresh = false;
    query = '';
    hover = null;
    const hash = picked ? `#${picked}${cmp ? `/${cmp}` : ''}` : '';
    // Состояние истории сохраняем: по нему роутер Astro узнаёт свои страницы.
    if (location.hash !== hash) history.pushState({ ...history.state }, '', location.pathname + hash);
  }
  function compare(a: string, b: string) {
    picked = a;
    picking = true;
    choose(b);
  }

  onMount(() => {
    const m = matchMedia('(max-width: 760px)');
    const fit = () => { narrow = m.matches; };
    const here = location.pathname;
    // «Назад» внутри карты меняет только выбор, страницу перезагружать не нужно.
    const back = (e: PopStateEvent) => {
      if (location.pathname !== here) return;
      e.stopImmediatePropagation();
      fresh = false;
      picking = false;
      sync();
    };
    fit();
    sync();
    live = true;
    m.addEventListener('change', fit);
    addEventListener('popstate', back, true);
    addEventListener('hashchange', sync);
    return () => {
      m.removeEventListener('change', fit);
      removeEventListener('popstate', back, true);
      removeEventListener('hashchange', sync);
    };
  });

  $effect(() => {
    if (!sel || !narrow) return;
    const on = strip?.querySelector<HTMLElement>('.on');
    if (strip && on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + 30;
  });
</script>

<div class={['mapview', { picking, fresh, live }]}>
  <section class="stage">
    <div class="find">
      <label for="q">Найти героя</label>
      <input id="q" type="search" autocomplete="off" placeholder={part.find} bind:value={query} />
      <ul id="hits">
        {#if hits}
          {#each hits as p (p.id)}
            <li><button type="button" onclick={() => choose(p.id)}><Face img={part.img} id={p.id} size={32} />{p.name}</button></li>
          {:else}
            <li class="none">Никого не нашли</li>
          {/each}
        {/if}
      </ul>
    </div>
    <div class="strip" role="group" aria-label="Выбор героя" bind:this={strip}>
      {#each cast.people as p (p.id)}
        <button class={{ on: p.id === sel }} type="button" aria-pressed={p.id === sel} onclick={() => choose(p.id)}><Face img={part.img} id={p.id} size={52} /><span>{p.short}</span></button>
      {/each}
    </div>

    <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_mouse_events_have_key_events -->
    <svg
      class={['web', { small: narrow, hover: !sel && hover }]}
      viewBox="0 0 {ring.size} {ring.size}" role="group" aria-label="Карта связей персонажей"
      onmouseover={(e) => { hover = (e.target as Element).closest<SVGGElement>('.node')?.dataset.id ?? null; }}
      onmouseleave={() => { hover = null; }}
    >
      {#if part.id === 'p4'}
        <rect class="tv" x="6" y="6" width={ring.size - 12} height={ring.size - 12} rx={narrow ? 34 : 84} />
      {/if}
      {#if part.id === 'p5' && !narrow}
        <polygon class="burst under" points={burst(500, 690, 21, 500, 6)} /><polygon class="burst" points={burst(484, 640, 21, 500)} />
      {/if}
      {#if part.orbits}
        <defs><radialGradient id="moon" cx=".38" cy=".34" r=".75"><stop offset="0" class="m1" /><stop offset="1" class="m2" /></radialGradient></defs>
        {#if narrow}
          <circle class="orbit" cx="200" cy="200" r="152" />
        {:else}
          {#each part.orbits as o}<circle class="orbit" cx="500" cy="500" r={o.r} />{/each}
        {/if}
        <circle class="glow" cx={ring.c} cy={ring.c} r={narrow ? 78 : 176} />
      {:else}
        <polygon class="disc" points={tornDisc(narrow ? 194 : 350, ring.c)} />
      {/if}

      {#key `${sel}/${cmp}/${narrow}/${spoilers}`}
        {#if chain}
          {#each chain.slice(1) as id, i}
            {const t = $derived(graph.between(chain[i]!, id, spoilers)[0])}
            {#if t}<path pathLength="1" class="ln on" stroke={color(t.type)} d={chord(ring.spots[chain[i]!]!, ring.spots[id]!, ring.c)} />{/if}
          {/each}
        {:else if sel}
          {#each [...rel] as [id, t], i (id)}
            {const n = $derived(ring.spots[id]!)}
            <line pathLength="1" style:--i={i} class="ln on" stroke={color(t.type)} x1={ring.c} y1={ring.c} x2={n.x} y2={n.y} />
          {/each}
          {#if rel.size <= 12 && !ring.flat}
            {#each [...rel] as [id, t] (id)}
              {const d = $derived(ring.spots[id]!.deg)}
              {const x = $derived(ring.c + 222 * Math.cos((d * Math.PI) / 180))}
              {const y = $derived(ring.c + 222 * Math.sin((d * Math.PI) / 180))}
              <text class="lb" {x} {y} dy="-6" transform="rotate({Math.cos((d * Math.PI) / 180) < 0 ? d + 180 : d} {x} {y})">{t.role}</text>
            {/each}
          {/if}
        {:else}
          {#each cast.links as l}
            {#if !l.spoiler || spoilers}
              <path pathLength="1" class={['ln', { on: hover === l.a || hover === l.b }]} stroke={color(l.type)} d={chord(ring.spots[l.a]!, ring.spots[l.b]!, ring.c)} />
            {/if}
          {/each}
        {/if}
      {/key}
      {#if !sel && part.id === 'p4'}
        <g class="mid telly" aria-hidden="true">
          <path class="horns" d="M432 352 500 420 568 352" />
          <rect class="case" x="358" y="414" width="284" height="196" rx="34" /><rect class="glass" x="378" y="434" width="196" height="156" rx="24" />
          <circle class="dial" cx="608" cy="462" r="15" /><circle class="dial" cx="608" cy="506" r="15" /><path class="slots" d="M594 546h28M594 562h28M594 578h28" />
          <text x="476" y="506">Нажмите</text><text x="476" y="534">на любого героя</text>
        </g>
      {:else if !sel && part.id === 'p5'}
        <g class="mid sign" aria-hidden="true">
          <polygon class="s1" points={star(208, 500)} /><polygon class="s2" points={star(180, 500)} /><polygon class="s3" points={star(146, 500)} />
          <path class="tape" d="M376 470 628 458 622 548 384 556Z" /><text x="502" y="499">Нажмите</text><text x="502" y="532">на любого героя</text>
        </g>
      {:else if !sel && part.orbits}
        <g class="mid moon" aria-hidden="true">
          <circle class="ball" cx="500" cy="500" r="150" />
          <g class="sea"><circle cx="440" cy="436" r="34" /><circle cx="560" cy="590" r="38" /><circle cx="590" cy="430" r="17" /><circle cx="426" cy="574" r="20" /></g>
          <text x="500" y="494">Нажмите</text><text x="500" y="526">на любого героя</text>
        </g>
      {:else if !sel}
        <g class="mid" aria-hidden="true"><path d="M368 446 640 430 626 556 380 570Z" /><text x="502" y="492">Нажмите</text><text x="502" y="528">на любого героя</text></g>
      {/if}

      {#each Object.entries(ring.spots) as [id, n] (id)}
        {const p = $derived(graph.person(id))}
        <Node {part} person={p} x={n.x} y={n.y} r={n.r} i={graph.ids.indexOf(id)} dim={!isOn(id)} me={id === sel || id === cmp} role={rel.get(id)?.role} choose={() => choose(id)} />
        {#if ring.names}
          {#if ring.flat}
            <text class={['nm mid-a', { dim: !isOn(id) }]} x={n.x} y={n.y + n.r + (narrow ? 15 : 24)}>{p.short}</text>
          {:else}
            {const x = $derived(ring.c + 408 * Math.cos((n.deg * Math.PI) / 180))}
            {const y = $derived(ring.c + 408 * Math.sin((n.deg * Math.PI) / 180))}
            {const flip = $derived(Math.cos((n.deg * Math.PI) / 180) < -0.001)}
            <text class={['nm', { end: flip, dim: !isOn(id) }]} {x} {y} dy="5" transform="rotate({flip ? n.deg + 180 : n.deg} {x} {y})">{p.short}</text>
          {/if}
        {/if}
      {/each}

      <!-- Выбранный герой перелетает в центр со своего места на круге. -->
      {#if sel && !chain}
        {#key sel}
          {const o = $derived(ring.spots[sel])}
          <g class="fly" style:--fx="{((o?.x ?? ring.c) - ring.c).toFixed(0)}px" style:--fy="{((o?.y ?? ring.c) - ring.c).toFixed(0)}px" style:transform-origin="{ring.c}px {ring.c}px">
            <Node {part} person={graph.person(sel)} x={ring.c} y={ring.c} r={ring.big} i={0} center role="в центре карты" choose={() => choose(sel)} />
          </g>
        {/key}
      {/if}
    </svg>
  </section>
  <aside class="panel" aria-live="polite">
    {#key `${sel}/${cmp}`}
      <Panel {graph} {part} {sel} {cmp} {spoilers} {picking} ready={!!sel && ready.includes(sel)} {choose} {compare} pick={() => { picking = !picking; }} />
    {/key}
  </aside>
</div>
