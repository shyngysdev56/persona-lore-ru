<script lang="ts">
  /** Ближайший день рождения. Считается в браузере: сайт собран заранее и сегодняшнего числа не знает. */
  import { onMount } from 'svelte';
  import { daysLeft, MONTHS, plural, type Birthday } from '~/lib/text';
  import Face from '../ui/Face.svelte';
  export type Born = Birthday & { id: string; short: string };
  let { born }: { born: Born[] } = $props();
  let today = $state<Date | null>(null);
  onMount(() => {
    today = new Date();
    document.querySelector(`.year>li[data-month="${today.getMonth()}"]`)?.classList.add('now');
  });
  const left = $derived(today ? Math.min(...born.map((b) => daysLeft(b, today!))) : 0);
  const who = $derived(today ? born.filter((b) => daysLeft(b, today!) === left) : []);
</script>

{#if who.length}
  <div class="next">
    {#each who as w (w.id)}<Face img="/img/" id={w.id} size={96} />{/each}
    <p><b>{left === 0 ? 'Сегодня день рождения' : left === 1 ? 'Завтра' : `Через ${plural(left, 'день', 'дня', 'дней')}`}</b>{#each who as w, i (w.id)}{i ? ' и ' : ''}<a href="/p5x/hero/{w.id}/">{w.short}</a>{/each}, {who[0]!.day} {MONTHS[who[0]!.month]}</p>
  </div>
{/if}
