<script lang="ts">
  /** Таймер «поработать и отдохнуть». Считает по часам, поэтому не отстаёт в свёрнутой вкладке. */
  import { onMount } from 'svelte';
  import { bell, wake } from '~/client/ambience';
  import { read, write } from '~/client/prefs.svelte';

  const KEY = 'persona-timer';
  const PLANS = [[25, 5], [50, 10], [15, 3]] as const;
  let plan = $state(0);
  let rest = $state(false);
  let going = $state(false);
  let left = $state(25 * 60);
  let done = $state(0);
  let end = 0;
  let title = '';

  const full = $derived(PLANS[plan]![rest ? 1 : 0] * 60);
  const text = $derived(`${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`);

  onMount(() => {
    title = document.title;
    const p = Number(read(KEY));
    if (PLANS[p]) use(p);
    const t = setInterval(() => {
      if (!going) return;
      left = Math.max(0, Math.round((end - Date.now()) / 1000));
      if (!left) turn(true);
      document.title = `${text} · ${rest ? 'Отдых' : 'За делом'}`;
    }, 250);
    return () => clearInterval(t);
  });
  function use(p: number) {
    plan = p;
    write(KEY, String(p));
    rest = false;
    stop();
  }
  function stop() {
    going = false;
    left = full;
    if (title) document.title = title;
  }
  function start() {
    wake();
    going = !going;
    if (going) end = Date.now() + left * 1000;
    else document.title = title;
  }
  /** Следующий отрезок: после работы отдых, после отдыха работа. */
  function turn(ring: boolean) {
    if (ring) { bell(); if (!rest) done++; }
    rest = !rest;
    left = full;
    end = Date.now() + left * 1000;
  }
</script>

<div class="timer">
  <p class="what">{rest ? 'Отдых' : 'За делом'}</p>
  <p class="big" role="timer">{text}</p>
  <progress max={full} value={full - left} aria-label="Сколько прошло"></progress>
  <div class="row"><button type="button" class="lofi-btn main" onclick={start}>{going ? 'Пауза' : 'Начать'}</button><button type="button" class="lofi-btn" onclick={() => turn(false)}>{rest ? 'К работе' : 'К отдыху'}</button><button type="button" class="lofi-btn" onclick={stop}>Сброс</button></div>
  <div class="row" role="group" aria-label="Сколько работать и отдыхать, минуты">{#each PLANS as [a, b], i (a)}<button type="button" class="lofi-btn" aria-pressed={i === plan} onclick={() => use(i)}>{a} / {b}</button>{/each}</div>
  {#if done}<p>Закончено подходов: {done}</p>{/if}
</div>
