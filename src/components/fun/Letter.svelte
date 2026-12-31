<script lang="ts">
  /** Письмо-вызов: поля слева, рисунок справа, сохранение картинкой. */
  import { onMount } from 'svelte';
  import { paint, type Note } from '~/client/letter';

  const IDEAS = [
    ['Понедельнику', 'Вы приходите каждую неделю, хотя вас никто не звал. Сегодня мы украдём ваше утро и вернём людям сон.'],
    ['Коту, который съел ужин', 'Вы смотрите невинно, но пустая тарелка всё помнит. Мы похитим ваше сердце, а заодно и сосиску.'],
    ['Тому, кто пишет по работе в полночь', 'Вы воруете чужие вечера и называете это общим делом. Скоро мы заберём ваше искажённое желание.'],
    ['Будильнику', 'Ваша жестокость известна всей округе. Готовьтесь: сегодня ночью мы лишим вас голоса.'],
  ] as const;
  const card = $state<Note>({ to: IDEAS[0][0], text: IDEAS[0][1], from: 'Фантомные воры', seed: 7 });
  let sheet: HTMLCanvasElement;
  let saved = $state('');
  let fonts = $state(false);

  onMount(() => { void Promise.all([document.fonts.load('40px Dela', 'Жa'), document.fonts.load('40px Sofia', 'Жa')]).finally(() => { fonts = true; }); });
  $effect(() => { void fonts; paint(sheet, { ...card }); });

  function idea() {
    const n = IDEAS[(IDEAS.findIndex((x) => x[0] === card.to) + 1) % IDEAS.length]!;
    [card.to, card.text] = n;
  }
  function save() {
    sheet.toBlob((b) => {
      if (!b) { saved = 'Не получилось сохранить. Попробуйте другой браузер.'; return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'письмо-вызов.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      saved = 'Готово: файл «письмо-вызов.png» в папке загрузок.';
    }, 'image/png');
  }
</script>

<div class="desk">
  <form class="fields" onsubmit={(e) => e.preventDefault()} oninput={() => { saved = ''; }}>
    <label for="lt">Кому</label><input id="lt" type="text" maxlength="40" autocomplete="off" bind:value={card.to} />
    <label for="lx">Что вы ему скажете</label><textarea id="lx" rows="4" maxlength="180" bind:value={card.text}></textarea>
    <label for="lf">Подпись</label><input id="lf" type="text" maxlength="30" autocomplete="off" bind:value={card.from} />
    <div class="acts"><button type="button" class="chip" onclick={idea}>Подсказать идею</button><button type="button" class="chip" onclick={() => { card.seed = Math.floor(Math.random() * 900) + 1; }}>Перемешать буквы</button></div>
    <button type="button" class="btn" onclick={save}>Сохранить картинкой</button>
    <p class="note" role="status">{saved}</p>
  </form>
  <!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role -->
  <canvas id="sheet" width="1200" height="800" role="img" aria-label="Письмо-вызов. {card.to}. {card.text} {card.from}" bind:this={sheet}></canvas>
</div>
