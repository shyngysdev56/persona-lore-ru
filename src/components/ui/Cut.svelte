<script lang="ts">
  /** Заголовок «из вырезанных букв»; в P3 те же буквы всплывают из воды. */
  let { text, tag = 'h1' }: { text: string; tag?: 'h1' | 'p' } = $props();
  const words = $derived.by(() => {
    let n = 0;
    return text.split(' ').map((w) => [...w].map((c) => ({ c, k: (++n * 7) % 5, i: Math.min(n, 16) })));
  });
</script>

<svelte:element this={tag} class="cut" style:--len={Math.max(...words.map((w) => w.length))} aria-label={text} role={tag === 'p' ? 'heading' : undefined} aria-level={tag === 'p' ? 1 : undefined}>
  {#each words as w, n}{#if n}{' '}{/if}<span class="w" aria-hidden="true">{#each w as l}<i class="c{l.k}" style:--i={l.i}>{l.c}</i>{/each}</span>{/each}
</svelte:element>
