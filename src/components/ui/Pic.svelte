<script lang="ts">
  /** Картинка в двух форматах: AVIF, а где его нет — WebP. src без расширения. */
  import type { HTMLImgAttributes } from 'svelte/elements';
  let { src, alt, eager = false, el = $bindable(), ...rest }: { src: string; alt: string; eager?: boolean; el?: HTMLImageElement } & HTMLImgAttributes = $props();
</script>

<picture><source type="image/avif" srcset="{src}.avif" /><img bind:this={el} loading={eager ? undefined : 'lazy'} decoding="async" {...rest} src="{src}.webp" {alt} /></picture>
