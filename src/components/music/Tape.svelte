<script lang="ts">
  /** Что играет: название, полоса времени, кнопки, громкость. Один и тот же блок в углу и в LOFI. */
  import { find, isMine, music, partOf, PARTS, seek, skip, toggle, volume } from '~/client/music.svelte';
  import { length } from '~/lib/text';

  const now = $derived(find(music.id));
  const shelf = $derived(isMine(music.id) ? 'Мои песни' : PARTS.find((p) => p.id === partOf(music.id))!.name);
  const PROBLEM = {
    blocked: 'Браузер не дал включить звук сам. Нажмите ▶.',
    broken: 'Песня не открылась. Проверьте связь или включите другую.',
  } as const;
</script>

<div class="tape">
  <p class="tape-what"><b>{now?.title ?? 'Музыка'}</b><span>{now?.scene ?? shelf}</span></p>
  {#if music.problem}<p class="mus-bad" role="alert">{PROBLEM[music.problem]}</p>{/if}
  <div class="tape-time">
    <span>{length(Math.floor(music.at))}</span>
    <input type="range" min="0" max={Math.max(1, Math.floor(music.sec))} value={Math.floor(music.at)} aria-label="Место в песне" aria-valuetext={length(Math.floor(music.at))} style:--p={`${music.sec ? (music.at / music.sec) * 100 : 0}%`} oninput={(e) => seek(Number(e.currentTarget.value))} />
    <span>{length(Math.floor(music.sec))}</span>
  </div>
  <div class="mus-bar">
    <button type="button" onclick={() => skip(-1)} aria-label="Предыдущая"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 4h3v16H5zM20 4v16L9 12Z" /></svg></button>
    <button type="button" class="big" onclick={toggle} aria-label={music.playing ? 'Пауза' : 'Играть'}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={music.playing ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M5 2v20l16-10Z'} /></svg></button>
    <button type="button" onclick={() => skip(1)} aria-label="Следующая"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M16 4h3v16h-3zM4 4v16l11-8Z" /></svg></button>
    <label><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3Z" /></svg><span class="vh">Громкость</span><input type="range" min="0" max="100" value={music.volume} style:--p={`${music.volume}%`} oninput={(e) => volume(Number(e.currentTarget.value))} /></label>
  </div>
</div>
