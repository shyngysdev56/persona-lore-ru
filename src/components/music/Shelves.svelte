<script lang="ts">
  /** Полки с песнями: по одной на часть и своя, куда посетитель кладёт файлы с компьютера. */
  import { add, music, PARTS, play, remove } from '~/client/music.svelte';
  import { length } from '~/lib/text';

  let { part = $bindable() }: { part: string } = $props();
  let bad = $state(0);
  const own = $derived(part === 'mine');
  const shelf = $derived(PARTS.find((p) => p.id === part));
  const tracks = $derived(own ? music.mine : (shelf?.tracks ?? []));
  async function pick(input: HTMLInputElement) {
    if (input.files?.length) bad = await add([...input.files]);
    input.value = '';
  }
</script>

<div class="mus-list">
  <div class="mus-parts" role="group" aria-label="Полка">
    {#each PARTS as p (p.id)}<button type="button" aria-pressed={p.id === part} aria-label={p.name} title={p.name} onclick={() => { part = p.id; }}>{p.id === 'velvet' ? '♪' : p.id.toUpperCase()}</button>{/each}
    <button type="button" aria-pressed={own} onclick={() => { part = 'mine'; }}>Мои</button>
  </div>
  <p class="mus-name">{own ? 'Мои песни' : shelf?.name}</p>
  {#if own}
    <label class="mus-add"><input class="vh" type="file" accept="audio/*" multiple onchange={(e) => pick(e.currentTarget)} />Добавить с компьютера</label>
    <p class="mus-note">Файлы остаются в вашем браузере: сайт их никуда не отправляет.</p>
    {#if bad}<p class="mus-bad" role="alert">Не добавлено файлов: {bad}. Нужны аудиофайлы, и в браузере должно хватать места.</p>{/if}
  {/if}
  <ol>
    {#each tracks as t (t.id)}
      <li>
        <button type="button" class={['mus-song', t.id === music.id && 'on']} aria-current={t.id === music.id ? 'true' : undefined} onclick={() => play(t.id)}><b>{t.title}</b>{#if t.scene}<span>{t.scene}</span>{/if}{#if t.sec}<small>{length(t.sec)}</small>{/if}</button>
        {#if own}<button type="button" class="mus-del" aria-label={`Убрать: ${t.title}`} onclick={() => remove(t.id)}>✕</button>{/if}
      </li>
    {/each}
  </ol>
</div>
