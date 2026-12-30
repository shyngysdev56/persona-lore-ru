/* Развлечения: тест «Кто ты из воров», письмо-вызов, дни рождения. */
App.fun = (function () {
  var esc = App.esc, quiz = null, card = null;
  var titles = { test: 'Кто ты из воров', letter: 'Письмо-вызов', days: 'Дни рождения' };

  /* ---------- тест ---------- */
  var Q = [
    ['Друга обидели при всех. Что вы сделаете?', [['Встану между ними раньше, чем успею подумать', 'shun2 motoha1'], ['Подойду к другу и уведу его оттуда', 'shoki2 wonder1'], ['Соберу доказательства, и обидчику станет неуютно', 'riko2 lufel1'], ['Запомню лицо. Однажды он станет злодеем в моей истории', 'aran3']]],
    ['Неожиданно свободный вечер. Чем займётесь?', [['Позову всех гулять, а там придумаем', 'motoha3'], ['Попробую новый рецепт', 'shun3'], ['Книга, чай и чтобы никто не трогал', 'lufel2 riko1'], ['Поеду куда глаза глядят и буду смотреть на людей', 'aran2 wonder2']]],
    ['Кто вы в компании?', [['Тот, кто не даёт раскиснуть', 'motoha3 shoki1'], ['Тот, у кого есть план', 'riko3'], ['Тот, кто задаёт скучный, но важный вопрос', 'shun2 lufel2'], ['Тот, кто молчит, а потом берёт и делает', 'wonder3 aran1']]],
    ['Вас хвалят. Ваши действия?', [['Краснею и перевожу разговор', 'shun1 aran2'], ['Улыбаюсь и благодарю, даже если хочется поспорить', 'shoki3'], ['Радуюсь вслух, чего стесняться', 'motoha3'], ['Уточняю, что именно понравилось', 'lufel2 riko2']]],
    ['Что даётся труднее всего?', [['Сказать «нет»', 'shoki3'], ['Попросить о помощи', 'riko3'], ['Вовремя промолчать', 'shun2 motoha1'], ['Заговорить первым', 'aran2 wonder2']]],
    ['Впереди опасное дело. С чего начнёте?', [['Проверю путь и повторю правила', 'lufel3 riko1'], ['Поем. На голодный желудок никого не спасают', 'shun2 lufel1'], ['Проиграю всю сцену в голове', 'shoki3'], ['Просто войду', 'wonder3 motoha1']]],
    ['О чём мечтаете?', [['Вернуться к тому, что когда-то пришлось бросить', 'motoha3'], ['Делать своё дело так, чтобы учитель гордился', 'shun2 aran1'], ['Жить своим умом, а не чужими ожиданиями', 'riko2 shoki2'], ['Чтобы людям снова было чего хотеть', 'wonder3 lufel1']]],
    ['Последнее: какую маску выберете?', [['С клювом и характером', 'lufel3'], ['Простую, лишь бы не мешала', 'wonder2 shun1'], ['Красивую, как для премьеры', 'shoki2 riko1'], ['Незаметную: из-под неё видно всех', 'aran3']]],
  ];
  var WHO = {
    wonder: 'Говорите мало, зато в нужную минуту оказываетесь рядом. Люди тянутся к вам, потому что вы слушаете и не судите. Осталось не забывать о собственных желаниях.',
    lufel: 'Вы мудры, точны и немного старомодны. Знаете ответ, но дадите другим дойти до него самим. И да, обращаться с вами как с птицей не стоит.',
    motoha: 'Рядом с вами трудно грустить. Вы прямой человек, быстро прощаете других и долго не прощаете себя. Попробуйте наоборот.',
    shun: 'Снаружи колючки, внутри горячий бульон. Вы преданы тем, кто был к вам добр, и бросаетесь их защищать, не считая противников.',
    riko: 'На вас всё держится: планы, сроки, чужие обеды. Вы привыкли быть полезным человеком. Но любят вас не за это, честное слово.',
    shoki: 'Вы умеете нравиться и бережёте чужое настроение лучше своего. Близкие давно заметили, где улыбка, а где роль. Им можно не играть.',
    aran: 'Вы видите то, мимо чего все проходят, и превращаете это в истории. Сидеть в углу с блокнотом вам уютно. Но место в самой истории для вас тоже есть.',
  };
  function start() { quiz = { i: 0, pts: {}, log: [] }; }
  function rank() { var ids = Object.keys(WHO); return ids.sort(function (a, b) { return (quiz.pts[b] || 0) - (quiz.pts[a] || 0); }); }
  function img(id) { var h = DB.heroes[id], p = App.person(id), alt = h.alt === undefined ? p.code : h.alt; return 'img/hero/' + id + (alt ? '-thief' : '') + '.webp'; }
  function test() {
    if (quiz.i < Q.length) {
      var q = Q[quiz.i];
      return '<div class="scene"><div class="bar" aria-hidden="true"><i style="width:' + quiz.i / Q.length * 100 + '%"></i></div><p class="step">Вопрос ' + (quiz.i + 1) + ' из ' + Q.length + '</p><h2>' + esc(q[0]) + '</h2><div class="answers">' + q[1].map(function (o, k) { return '<button type="button" data-q="' + k + '"><span>' + esc(o[0]) + '</span></button>'; }).join('') + '</div>' + (quiz.i ? '<button type="button" class="back" data-qback>← Предыдущий вопрос</button>' : '') + '</div>';
    }
    var r = rank(), p = App.person(r[0]), n = App.person(r[1]);
    return '<div class="verdict"><div class="still" aria-hidden="true"><img src="' + img(p.id) + '" alt=""></div><div role="status"><p class="step">Ваш вор</p><h2>' + esc(p.short) + (p.code ? ', ' + esc(p.code) : '') + '</h2><p class="lead">' + WHO[p.id] + '</p><p>Совсем рядом: <a href="#/hero/' + n.id + '">' + esc(n.short) + '</a>.</p><div class="acts"><a class="btn" href="#/hero/' + p.id + '">Страница героя</a><a class="btn ghost" href="#/fun/letter">Написать письмо-вызов</a><button type="button" class="btn ghost" data-qagain>Пройти ещё раз</button></div></div></div>';
  }
  function drawTest(d) {
    var b = document.getElementById('quiz'); b.innerHTML = test(); App.low(b);
    if (App.fx.on() && d) Motion.animate(b.firstChild, { x: [d * 160, 0], rotate: [d * 3, 0], opacity: [0, 1] }, { duration: .38, ease: [.16, 1, .3, 1] });
    var f = b.querySelector('[data-q],.btn'); if (f && d) f.focus({ preventScroll: true });
    if (d) { var t = b.getBoundingClientRect().top; if (t < 70 || t > innerHeight * .6) b.scrollIntoView({ block: 'start' }); }
  }

  /* ---------- письмо-вызов ---------- */
  var IDEAS = [
    ['Понедельнику', 'Вы приходите каждую неделю, хотя вас никто не звал. Сегодня мы украдём ваше утро и вернём людям сон.'],
    ['Коту, который съел ужин', 'Вы смотрите невинно, но пустая тарелка всё помнит. Мы похитим ваше сердце, а заодно и сосиску.'],
    ['Тому, кто пишет по работе в полночь', 'Вы воруете чужие вечера и называете это общим делом. Скоро мы заберём ваше искажённое желание.'],
    ['Будильнику', 'Ваша жестокость известна всей округе. Готовьтесь: сегодня ночью мы лишим вас голоса.'],
  ];
  function rnd(n) { var x = Math.sin(n * 127.1 + card.seed * 311.7) * 43758.5453; return x - Math.floor(x); }
  /* Каждая буква — отдельный клочок бумаги со своим наклоном. */
  var CUTS = [['#f4f0e6', '#000', 'Dela'], ['#000', '#fff', 'Dela'], ['#f4f0e6', '#000', 'Sofia'], ['#fff', '#d9000d', 'Dela'], ['#000', '#ffd23f', 'Sofia'], ['#f4f0e6', '#000', 'Dela']];
  function font(c, size) { return (c[2] === 'Sofia' ? Math.round(size * 1.22) : size) + 'px ' + c[2] + ', sans-serif'; }
  function lay(g, text, size, max, from) {
    var lines = [[]], x = 0, n = from, space = size * .42;
    text.trim().split(/\s+/).forEach(function (w) {
      var tiles = w.split('').map(function (ch) { var c = CUTS[Math.floor(rnd(n++) * CUTS.length)]; g.font = font(c, size); return { ch: ch, c: c, w: g.measureText(ch).width + size * .2, n: n }; });
      var full = tiles.reduce(function (s, t) { return s + t.w; }, 0);
      if (x && x + space + full > max) { lines.push([]); x = 0; }
      if (x) x += space;
      tiles.forEach(function (t) { if (x + t.w > max) { lines.push([]); x = 0; } t.x = x; x += t.w; lines[lines.length - 1].push(t); });
    });
    return lines;
  }
  function stamp(g, lines, x, y, size) {
    lines.forEach(function (line, i) {
      line.forEach(function (t) {
        g.save(); g.translate(x + t.x + t.w / 2, y + i * size * 1.42 + (rnd(t.n + 9) - .5) * size * .14); g.rotate((rnd(t.n) - .5) * .17);
        var w = t.w * .98, h = size * (1.16 + rnd(t.n + 3) * .14);
        g.fillStyle = t.c[0]; g.beginPath(); g.moveTo(-w / 2, -h / 2 + rnd(t.n + 1) * 5); g.lineTo(w / 2, -h / 2 - rnd(t.n + 2) * 4); g.lineTo(w / 2 - rnd(t.n + 4) * 4, h / 2); g.lineTo(-w / 2 + rnd(t.n + 5) * 4, h / 2 - rnd(t.n + 6) * 4); g.fill();
        g.fillStyle = t.c[1]; g.font = font(t.c, size); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t.ch, 0, size * .34); g.restore();
      });
    });
  }
  function poly(g, color, pts) { g.fillStyle = color; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.fill(); }
  function fit(g, text, big, small, max, high, from) { for (var s = big; ; s -= 2) { var l = lay(g, text, s, max, from); if (s <= small || l.length * s * 1.42 <= high) return { s: s, l: l }; } }
  function paint() {
    var cv = document.getElementById('sheet'); if (!cv) return;
    var g = cv.getContext('2d'), W = cv.width, H = cv.height, x, y;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d9000d'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#a8000a'; for (y = 0; y < H; y += 20) for (x = 0; x < W; x += 20) { var r = 7.5 * Math.max(0, (x / W + y / H) - .55); if (r > .6) { g.beginPath(); g.arc(x + (y / 20 % 2) * 10, y, r, 0, 7); g.fill(); } }
    poly(g, '#0a0a0a', [[0, 0], [W, 0], [W, 118], [W * .74, 176], [W * .7, 146], [W * .36, 214], [W * .33, 186], [0, 236]]);
    poly(g, '#0a0a0a', [[0, H], [0, H - 60], [W * .3, H - 96], [W * .33, H - 74], [W * .62, H - 128], [W * .65, H - 104], [W, H - 172], [W, H]]);
    /* Полумаска: своя, а не логотип из игры. */
    g.save(); g.translate(W - 190, 338); g.rotate(-.12); g.globalAlpha = .2; g.fillStyle = '#000'; g.beginPath(); g.moveTo(-150, -50); g.quadraticCurveTo(0, -96, 150, -50); g.quadraticCurveTo(178, 30, 96, 66); g.quadraticCurveTo(40, 70, 0, 22); g.quadraticCurveTo(-40, 70, -96, 66); g.quadraticCurveTo(-178, 30, -150, -50); g.moveTo(-112, -8); g.quadraticCurveTo(-70, 34, -30, 4); g.quadraticCurveTo(-70, -34, -112, -8); g.moveTo(112, -8); g.quadraticCurveTo(70, -34, 30, 4); g.quadraticCurveTo(70, 34, 112, -8); g.fill('evenodd'); g.restore();
    var a = fit(g, card.to || 'Кому?', 74, 26, W - 130, 118, 1); stamp(g, a.l, 64, 84, a.s);
    var b = fit(g, card.text || '…', 60, 20, W - 150, H - 440, 200), high = b.l.length * b.s * 1.42; stamp(g, b.l, 74, 268 + Math.max(0, (H - 440 - high) / 2), b.s);
    var c = fit(g, card.from || 'Фантомные воры', 46, 18, W * .56, 66, 700), wide = Math.max.apply(null, c.l.map(function (l) { var t = l[l.length - 1]; return t ? t.x + t.w : 0; })); stamp(g, c.l, W - 60 - wide, H - 58 - (c.l.length - 1) * c.s * 1.42, c.s);
    cv.setAttribute('aria-label', 'Письмо-вызов. ' + card.to + '. ' + card.text + ' ' + card.from);
  }
  function letter() {
    card = card || { to: IDEAS[0][0], text: IDEAS[0][1], from: 'Фантомные воры', seed: 7 };
    return '<div class="desk"><form class="fields" onsubmit="return false"><label for="lt">Кому</label><input id="lt" type="text" maxlength="40" value="' + esc(card.to) + '" autocomplete="off"><label for="lx">Что вы ему скажете</label><textarea id="lx" rows="4" maxlength="180">' + esc(card.text) + '</textarea><label for="lf">Подпись</label><input id="lf" type="text" maxlength="30" value="' + esc(card.from) + '" autocomplete="off"><div class="acts"><button type="button" class="chip" data-idea>Подсказать идею</button><button type="button" class="chip" data-mix>Перемешать буквы</button></div><button type="button" class="btn" data-save>Сохранить картинкой</button><p class="note" role="status" id="saved"></p></form><canvas id="sheet" width="1200" height="800" role="img"></canvas></div>';
  }

  /* ---------- дни рождения ---------- */
  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'], NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  function born() {
    return Object.keys(DB.people).map(function (id) {
      var f = DB.heroes[id].facts.filter(function (x) { return x[0] === 'День рождения'; })[0], m = f && /^(\d+) ([а-я]+)(?:, (.+))?/.exec(f[1]);
      return m && { id: id, d: +m[1], m: MONTHS.indexOf(m[2]), z: m[3] || '' };
    }).filter(Boolean).sort(function (a, b) { return a.m - b.m || a.d - b.d; });
  }
  function left(x) { var n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate()), b = new Date(t.getFullYear(), x.m, x.d); if (b < t) b.setFullYear(b.getFullYear() + 1); return Math.round((b - t) / 864e5); }
  function soon() { var all = born(), best = Math.min.apply(null, all.map(left)); return { n: best, who: all.filter(function (x) { return left(x) === best; }) }; }
  function near() {
    var s = soon(), x = s.who[0], names = s.who.map(function (w) { return '<a href="#/hero/' + w.id + '">' + esc(App.person(w.id).short) + '</a>'; }).join(' и ');
    return '<div class="next">' + s.who.map(function (w) { return App.face(w.id, 96); }).join('') + '<p><b>' + (s.n === 0 ? 'Сегодня день рождения' : s.n === 1 ? 'Завтра' : 'Через ' + App.plural(s.n, 'день', 'дня', 'дней')) + '</b>' + names + ', ' + x.d + ' ' + MONTHS[x.m] + '</p></div>';
  }
  function days() {
    var all = born(), now = new Date().getMonth(), none = Object.keys(DB.people).filter(function (id) { return !all.some(function (x) { return x.id === id; }); });
    return near() + '<ol class="year">' + NAMES.map(function (m, i) {
      var l = all.filter(function (x) { return x.m === i; });
      return '<li' + (i === now ? ' class="now"' : '') + '><h2>' + m + '</h2>' + (l.length ? '<ul>' + l.map(function (x) { return '<li><a href="#/hero/' + x.id + '"><b>' + x.d + '</b>' + App.face(x.id, 48) + '<span>' + esc(App.person(x.id).short) + '<small>' + esc(x.z) + '</small></span></a></li>'; }).join('') + '</ul>' : '<p class="none">Никого</p>') + '</li>';
    }).join('') + '</ol><p class="note">Дата неизвестна: ' + none.map(function (id) { return esc(App.person(id).short); }).join(', ') + '.</p>';
  }

  function index() {
    App.main.innerHTML = '<div class="page">' + App.cut('Развлечения') + '<p class="lead">Передышка между дворцами.</p><ul class="games">' +
      '<li><a href="#/fun/test"><span class="still"><img src="img/hero/motoha-thief.webp" alt=""></span><b>Кто ты из воров</b><em>Восемь вопросов и семь масок</em></a></li>' +
      '<li><a href="#/fun/letter"><span class="still"><img src="img/hero/wonder-thief.webp" alt=""></span><b>Письмо-вызов</b><em>Составьте своё и сохраните картинкой</em></a></li>' +
      '<li><a href="#/fun/days"><span class="still"><img src="img/hero/ichigo.webp" alt=""></span><b>Дни рождения</b><em>Весь год по месяцам</em></a></li></ul>' + near() + '</div>';
  }

  App.main.addEventListener('click', function (e) {
    var t = e.target.closest('[data-q],[data-qback],[data-qagain],[data-idea],[data-mix],[data-save]'); if (!t) return;
    var d = t.dataset;
    if (d.q !== undefined) { var add = Q[quiz.i][1][+d.q][1]; score(add, 1); quiz.log.push(add); quiz.i++; drawTest(1); }
    else if (d.qback !== undefined) { score(quiz.log.pop(), -1); quiz.i--; drawTest(-1); }
    else if (d.qagain !== undefined) { start(); drawTest(-1); }
    else if (d.mix !== undefined) { card.seed = Math.floor(Math.random() * 900) + 1; paint(); }
    else if (d.idea !== undefined) { var i = IDEAS.map(function (x) { return x[0]; }).indexOf(card.to), n = IDEAS[(i + 1) % IDEAS.length]; card.to = n[0]; card.text = n[1]; document.getElementById('lt').value = n[0]; document.getElementById('lx').value = n[1]; paint(); }
    else save();
  });
  function score(s, k) { s.split(' ').forEach(function (x) { var id = x.slice(0, -1); quiz.pts[id] = (quiz.pts[id] || 0) + k * +x.slice(-1); }); }
  function save() {
    var note = document.getElementById('saved');
    document.getElementById('sheet').toBlob(function (b) {
      if (!b) { note.textContent = 'Не получилось сохранить. Попробуйте другой браузер.'; return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'письмо-вызов.png'; document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      note.textContent = 'Готово: файл «письмо-вызов.png» в папке загрузок.';
    }, 'image/png');
  }
  App.main.addEventListener('input', function (e) {
    var k = { lt: 'to', lx: 'text', lf: 'from' }[e.target.id]; if (!k) return;
    card[k] = e.target.value; document.getElementById('saved').textContent = ''; paint();
  });

  function fun(what) {
    if (!titles[what]) return index();
    var lead = { test: 'Отвечайте не думая: первая мысль обычно самая честная.', letter: 'Предупреждать цель о краже — дело чести. Напишите, кого вы разоблачаете и за что.', days: 'Кого и когда поздравлять.' }[what];
    if (what === 'test') start();
    App.main.innerHTML = '<div class="page play"><a class="back" href="#/fun">← Все развлечения</a>' + App.cut(titles[what]) + '<p class="lead">' + lead + '</p>' + (what === 'test' ? '<div id="quiz"></div>' : what === 'letter' ? letter() : days()) + '</div>';
    if (what === 'test') drawTest(0);
    if (what === 'letter') { paint(); if (document.fonts) Promise.all([document.fonts.load('40px Dela', 'Жa'), document.fonts.load('40px Sofia', 'Жa')]).then(paint, paint); }
  }
  fun.titles = titles; fun.q = Q; fun.who = WHO;
  return fun;
})();
