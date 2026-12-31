<script lang="ts">
  /** Карта этой части: её связи попадают в отдельный файл и другим страницам не грузятся. */
  import cast from '~/content/p5x/cast.json';
  import { PARTS } from '~/lib/parts';
  import type { Cast } from '~/lib/schema';
  import MapView from './MapView.svelte';
  let { ready }: { ready: string[] } = $props();
</script>

<MapView cast={cast as Cast} part={PARTS.p5x} {ready} />
