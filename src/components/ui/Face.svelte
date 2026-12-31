<script lang="ts">
  /** Круглый портрет. img — папка картинок части. */
  let { img, id, size = 64 }: { img: string; id: string; size?: number } = $props();
  const set = $derived((ext: string) => `${img}face-s/${id}.${ext} 120w, ${img}face/${id}.${ext} 240w`);
</script>

<picture><source type="image/avif" srcset={set('avif')} sizes="{size}px" /><img class="face" srcset={set('webp')} sizes="{size}px" src="{img}face-s/{id}.webp" alt="" width={size} height={size} loading="lazy" decoding="async" /></picture>
