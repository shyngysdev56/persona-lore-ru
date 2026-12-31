<script lang="ts">
  /** Портрет героя и смена облика: старый облик срезается, под ним уже новый. */
  import { play } from '~/client/motion';
  import type { Part } from '~/lib/parts';
  import Pic from '../ui/Pic.svelte';

  let { part, id, name, looks }: { part: Part; id: string; name: string; looks: [string, string] | false } = $props();
  let look = $state('');
  let old = $state<string | null>(null);
  const src = (tail: string) => `${part.img}hero/${id}${tail}`;
  const CUT: Record<string, string[]> = {
    p5x: ['polygon(-30% 0,130% 0,130% 100%,-30% 100%)', 'polygon(170% 0,130% 0,130% 100%,120% 100%)'],
    p3: ['inset(0 -40% 0 -40%)', 'inset(0 -40% 100% -40%)'],
    p4: ['inset(0 -40% 0 -40%)', 'inset(50% -40% 50% -40%)'],
    p5: ['polygon(-40% 0,140% 0,140% 100%,-40% 100%)', 'polygon(-40% 120%,140% 100%,140% 100%,-40% 100%)'],
  };

  async function wear(next: string) {
    if (next === look) return;
    old = look;
    look = next;
  }
  async function strip(node: HTMLElement) {
    await play(node.querySelector('img'), { clipPath: CUT[part.id] }, { duration: 0.42, ease: [0.7, 0, 0.2, 1] });
    old = null;
  }
</script>

<div class="art">
  <Pic src={src(look)} alt={name} eager fetchpriority="high" data-art data-depth="26" />
  {#if old !== null}{#key old}<span class="ghosted" {@attach (n) => void strip(n)}><Pic src={src(old)} alt="" eager class="old" /></span>{/key}{/if}
  {#if looks}
    <div class="swap" role="group" aria-label="Облик">
      <button type="button" class="chip" aria-pressed={look === ''} onclick={() => wear('')}>{looks[0]}</button>
      <button type="button" class="chip" aria-pressed={look !== ''} onclick={() => wear(part.alt)}>{looks[1]}</button>
    </div>
  {/if}
</div>
