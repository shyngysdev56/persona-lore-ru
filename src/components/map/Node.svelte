<script lang="ts">
  import type { Part } from '~/lib/parts';
  import type { Person } from '~/lib/schema';
  let { part, person, x, y, r, i, dim = false, me = false, center = false, role, choose }: {
    part: Part; person: Person; x: number; y: number; r: number; i: number; dim?: boolean; me?: boolean; center?: boolean; role?: string; choose: () => void;
  } = $props();
</script>

<g
  class={[`node g-${person.group}`, { dim, me, center }]} data-id={person.id}
  style:--i={i} style:transform-origin="{x}px {y}px" tabindex="0" role="button" aria-label="{person.name}{role ? `: ${role}` : ''}"
  onclick={choose}
  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } }}
>
  <circle class="rim" cx={x} cy={y} r={r + 3} />
  <image href="{part.img}{center ? 'face' : 'face-s'}/{person.id}.webp" x={x - r} y={y - r} width={2 * r} height={2 * r} clip-path="circle(50%)" />
  <title>{person.name}</title>
</g>
