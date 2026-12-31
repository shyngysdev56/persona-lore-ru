<script module lang="ts">
  export interface Task { id: number; text: string; done: boolean }
</script>
<script lang="ts">
  /** Список дел. Хранится в браузере посетителя. */
  let { tasks = $bindable() }: { tasks: Task[] } = $props();
  let text = $state('');
  function add(e: SubmitEvent) {
    e.preventDefault();
    const t = text.trim();
    if (t) tasks = [...tasks, { id: Date.now(), text: t, done: false }];
    text = '';
  }
</script>

<div class="tasks">
  <form onsubmit={add}><input type="text" bind:value={text} maxlength="120" placeholder="Что сделать?" aria-label="Новое дело" /><button type="submit" class="lofi-btn main">Добавить</button></form>
  <ul>
    {#each tasks as t (t.id)}
      <li><label><input type="checkbox" bind:checked={t.done} /><span>{t.text}</span></label><button type="button" aria-label={`Убрать: ${t.text}`} onclick={() => { tasks = tasks.filter((x) => x.id !== t.id); }}>✕</button></li>
    {:else}<li class="none">Пока пусто. Список останется в вашем браузере.</li>{/each}
  </ul>
</div>
