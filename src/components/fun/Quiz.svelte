<script lang="ts">
  /** Тест «Кто ты из воров»: восемь вопросов, семь масок. */
  import { tick } from 'svelte';
  import { play } from '~/client/motion';
  import { rank, type Points } from '~/lib/quiz';
  import Pic from '../ui/Pic.svelte';

  interface Thief { id: string; short: string; code: string; portrait: string; fit: string; text: string }
  let { questions, thieves }: { questions: { text: string; answers: { text: string; points: Points }[] }[]; thieves: Thief[] } = $props();

  let log = $state<Points[]>([]);
  let box: HTMLDivElement;
  const q = $derived(questions[log.length]);
  const top = $derived(rank(log, thieves.map((t) => t.id)).map((id) => thieves.find((t) => t.id === id)!));

  async function turn(d: number, next: Points[]) {
    log = next;
    await tick();
    const first = box.firstElementChild;
    void play(first, { x: [d * 160, 0], rotate: [d * 3, 0], opacity: [0, 1] }, { duration: 0.38, ease: [0.16, 1, 0.3, 1] });
    box.querySelector<HTMLElement>('.answers button,.btn')?.focus({ preventScroll: true });
    const y = box.getBoundingClientRect().top;
    if (y < 70 || y > innerHeight * 0.6) box.scrollIntoView({ block: 'start' });
  }
</script>

<div id="quiz" bind:this={box}>
  {#if q}
    <div class="scene">
      <div class="bar" aria-hidden="true"><i style:width="{(log.length / questions.length) * 100}%"></i></div>
      <p class="step">Вопрос {log.length + 1} из {questions.length}</p>
      <h2>{q.text}</h2>
      <div class="answers">{#each q.answers as a}<button type="button" onclick={() => turn(1, [...log, a.points])}><span>{a.text}</span></button>{/each}</div>
      {#if log.length}<button type="button" class="back" onclick={() => turn(-1, log.slice(0, -1))}>← Предыдущий вопрос</button>{/if}
    </div>
  {:else}
    {const p = $derived(top[0]!)}
    {const n = $derived(top[1]!)}
    <div class="verdict">
      <div class="still" aria-hidden="true"><Pic src={p.portrait} alt="" class={p.fit} eager /></div>
      <div role="status">
        <p class="step">Ваш вор</p>
        <h2>{p.short}{p.code ? `, ${p.code}` : ''}</h2>
        <p class="lead">{p.text}</p>
        <p>Совсем рядом: <a href="/p5x/hero/{n.id}/">{n.short}</a>.</p>
        <div class="acts"><a class="btn" href="/p5x/hero/{p.id}/">Страница героя</a><a class="btn ghost" href="/p5x/fun/letter/">Написать письмо-вызов</a><button type="button" class="btn ghost" onclick={() => turn(-1, [])}>Пройти ещё раз</button></div>
      </div>
    </div>
  {/if}
</div>
