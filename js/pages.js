/* Каталог, страница героя с альбомом, страница «О сайте». */
App.heroes = (function () {
  var esc = App.esc, f = { g: '', q: '', love: false };
  var pre = null, wide = matchMedia('(min-width: 1000px)'), shown = null;
  function pic(id) { var h = DB.heroes[id], p = App.person(id), alt = h && (h.alt === undefined ? p.code : h.alt); return 'img/hero/' + id + (alt ? '-thief' : '') + '.webp'; }
  /* Справа — тот, на ком сейчас курсор или фокус. */
  function preview(id) {
    var box = App.main.querySelector('.preview'); if (!box || id === shown) return;
    shown = id; var p = App.person(id), im = box.querySelector('img');
    box.querySelector('.codename').textContent = p.code || p.short; box.querySelector('.codename').style.setProperty('--n', Math.max(5, (p.code || p.short).length));
    box.querySelector('p').textContent = p.about;
    var next = new Image(); next.onload = function () {
      if (shown !== id) return;
      im.src = next.src; box.classList.toggle('low', next.naturalWidth > next.naturalHeight * .95);
      if (App.fx.on()) Motion.animate(im, { x: [90, 0], rotate: [3, 0], opacity: [0, 1] }, { duration: .32, ease: [.16, 1, .3, 1] });
    }; next.src = pic(id);
  }
  App.main.addEventListener('pointerover', hot); App.main.addEventListener('focusin', hot);
  function hot(e) { var c = e.target.closest && e.target.closest('.card[data-who]'); if (c && wide.matches) { aim(c); preview(c.dataset.who); } }
  function aim(c) { App.main.querySelectorAll('.card.hot').forEach(function (x) { x.classList.remove('hot'); }); c.classList.add('hot'); }
  function fill() { document.getElementById('cards').innerHTML = list(); var c = App.main.querySelector('.card[data-who]'); if (c && wide.matches) { aim(c); preview(c.dataset.who); } }
  function list() {
    var love = DB.romance.map(function (r) { return r[0]; });
    var out = Object.keys(DB.people).map(App.person).filter(function (p) {
      return (!f.g || p.group === f.g) && (!f.love || love.indexOf(p.id) >= 0) &&
        (!f.q || (p.name + ' ' + p.en + ' ' + p.code).toLowerCase().replace(/ё/g, 'е').indexOf(f.q) >= 0);
    }).sort(function (a, b) { return b.ready - a.ready; });
    var grp = null, k = 0;
    return out.length ? out.map(function (p) {
      var top = p.group === grp ? '' : '<li class="grp"><h2>' + DB.groups[p.group].name + '</h2></li>'; if (top) { grp = p.group; k = 0; }
      return top + '<li style="--k:' + (k++ % 6) + '"><a data-who="' + p.id + '" class="card' + (p.ready ? ' ready' : '') + '" href="#/' + (p.ready ? 'hero/' : 'map/') + p.id + '">' + App.face(p.id, 128) +
        '<span class="t"><b>' + esc(p.name) + '</b><em>' + esc(p.en) + (p.code ? ', ' + esc(p.code) : '') + '</em></span><span class="d">' + esc(p.about) + '</span>' +
        '<span class="go">' + (p.ready ? 'Открыть страницу' : 'Показать на карте') + '</span></a></li>';
    }).join('') : '<li class="none">Никого не нашли. Попробуйте другое имя или снимите фильтр.</li>';
  }
  App.main.addEventListener('click', function (e) {
    var b = e.target.closest('[data-f]'); if (!b) return;
    if (b.dataset.f === 'love') f.love = !f.love; else f.g = b.dataset.f;
    marks(); fill();
  });
  App.main.addEventListener('input', function (e) {
    if (e.target.id !== 'hq') return;
    f.q = e.target.value.trim().toLowerCase().replace(/ё/g, 'е'); fill();
  });
  function marks() { App.main.querySelectorAll('[data-f]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.f === 'love' ? f.love : b.dataset.f === f.g); }); }
  return function () {
    f = { g: '', q: '', love: false };
    shown = null;
    App.main.innerHTML = '<div class="roster"><div class="page">' + App.cut('Персонажи') + '<p class="lead">' + App.plural(Object.keys(DB.heroes).length, 'герой', 'героя', 'героев') + ': биографии, связи и альбомы. Сюжетные повороты скрыты, пока вы сами их не откроете.</p>' +
      '<div class="filters"><label class="sr" for="hq">Поиск</label><input id="hq" type="search" placeholder="Имя или кодовое имя">' +
      '<button type="button" class="chip" data-f="">Все</button>' + Object.keys(DB.groups).map(function (g) { return '<button type="button" class="chip" data-f="' + g + '">' + DB.groups[g].name + '</button>'; }).join('') +
      '<button type="button" class="chip" data-f="love">Возможен роман</button></div><ul id="cards" class="cards"></ul></div><aside class="preview" aria-hidden="true"><div class="codename"></div><img alt=""><p></p></aside></div>';
    marks(); fill();
  };
})();

App.hero = (function () {
  var esc = App.esc, album = [], at = 0, box = document.getElementById('box');

  var secret = App.secret;
  function pics(h, cat) {
    return h.album.map(function (a, i) {
      if (cat && a[2] !== cat) return '';
      var hid = a[3] && !App.spoilers;
      return '<li><button type="button" class="pic' + (hid ? ' hid' : '') + '" data-pic="' + i + '" aria-label="' + (hid ? 'Спойлер, нажмите, чтобы показать' : esc(a[1])) + '"><img src="img/thumb/' + a[0] + '.webp" alt="" loading="lazy"><span>' + (hid ? 'Спойлер. Показать?' : esc(a[1])) + '</span></button></li>';
    }).join('');
  }

  /* Дружба с героем, у которого нет романа. */
  function bond(b) {
    return '<section class="bond"><h2>Дружба с Нагисой</h2>' + b.text.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') +
      (b.spoiler ? secret(b.spoiler.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join(''), true, b.spoilerLabel || 'Чем заканчивается история. Показать') : '') +
      '<dl class="facts"><div><dt>Как начать</dt><dd>' + esc(b.how) + '</dd></div>' + (b.when ? '<div><dt>Когда и где</dt><dd>' + esc(b.when) + '</dd></div>' : '') + (b.stat ? '<div><dt>Нужная черта</dt><dd>' + esc(b.stat) + '</dd></div>' : '') + '</dl>' +
      (b.gifts && b.gifts.length ? '<h3>Что подарить</h3><ul class="gifts">' + b.gifts.map(function (g) { return '<li>' + esc(g[0]) + '<small lang="en">' + esc(g[1]) + '</small>' + App.gift(g) + '</li>'; }).join('') + '</ul>' : '') + '</section>';
  }

  /* Лента со взглядом: только у тех, у кого такой кадр есть. */
  function eyes(h, id) { return h.album.some(function (a) { return a[1].indexOf('Взгляд перед') === 0; }) ? '<div class="eyes" aria-hidden="true"><img src="img/cut/' + id + '.webp" alt="" data-depth="-46"></div>' : ''; }

  /* «Глава 3: …» ведёт в раздел «Сюжет». */
  function chapter(t) { var m = /^(?:Глава (\d)|(Пролог))/.exec(t); return m ? '<a class="ch" href="#/story/' + (m[1] || 0) + '">Вся глава</a>' : ''; }

  function page(id) {
    var p = App.person(id), h = DB.heroes[id], rel = App.linksOf(id), cats = [], hid = App.hidden(id), alt = h.alt === undefined ? p.code && ['В жизни', p.code] : h.alt;
    h.album.forEach(function (a) { if (cats.indexOf(a[2]) < 0) cats.push(a[2]); });
    album = h.album;
    App.main.innerHTML = '<article class="hero" data-hero="' + id + '"><div class="slab"><div class="codename" aria-hidden="true" data-depth="-20" style="--n:' + Math.max(5, (p.code || p.short).length) + '">' + esc(p.code || p.short) + '</div><div class="art"><img src="img/hero/' + id + '.webp" alt="' + esc(p.name) + '" data-art data-depth="26">' +
      (alt ? '<div class="swap" role="group" aria-label="Облик"><button type="button" class="chip" data-swap="" aria-pressed="true">' + esc(alt[0]) + '</button><button type="button" class="chip" data-swap="-thief" aria-pressed="false">' + esc(alt[1]) + '</button></div>' : '') + '</div>' +
      '<div class="intro"><p class="native" lang="' + (id === 'yaoling' ? 'zh' : 'ja') + '">' + h.native + '</p>' + App.cut(p.name) + '<p class="en">' + esc(p.en) + (p.code ? ', ' + esc(p.code) : '') + '</p><p class="lead">' + esc(h.tagline) + '</p>' +
      '<dl class="facts">' + h.facts.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]).replace(/(\d)-([A-ZА-Я])/g, '<span class="nb">$1-$2</span>') + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="acts">' + (h.synergy ? '<a class="btn" href="#/romance/' + id + '">Роман: как это происходит</a>' : '') + '<a class="btn' + (h.synergy ? ' ghost' : '') + '" href="#/map/' + id + '">На карте связей</a></div></div></div>' + eyes(h, id) +

      '<div class="page"><div class="cols"><section><h2>Характер</h2>' + h.character.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</section>' +
      '<section>' + (h.likes.length ? '<h2>Любит</h2><ul class="tags">' + h.likes.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') + '<h2>Внешность</h2><p>' + esc(h.look) + '</p></section></div>' +

      '<section><h2>Биография</h2><div class="bio">' + h.bio.map(function (b) {
        return '<div class="bit"><h3>' + esc(b.title) + chapter(b.title) + '</h3>' + secret(b.text.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join(''), b.spoiler, 'Спойлер сюжета. Показать') + '</div>';
      }).join('') + '</div></section>' +

      (h.bond ? bond(h.bond) : '') +

      '<section><h2>Отношения</h2><ul class="ties">' + rel.map(function (l) {
        return '<li style="--t:' + DB.linkTypes[l.type].color + '"><a href="#/pair/' + id + '/' + l.id + '">' + App.face(l.id, 72) + '<span><b>' + esc(App.person(l.id).name) + '</b><em>' + esc(l.role) + '</em></span></a><p>' + esc(l.text) + '</p></li>';
      }).join('') + '</ul>' + (hid ? '<p class="note">Ещё ' + App.plural(hid, 'связь скрыта', 'связи скрыты', 'связей скрыто') + ' как спойлер. Показать можно кнопкой вверху страницы.</p>' : '') + '</section>' +

      '<section><h2>Фотоальбом</h2><div class="filters"><button type="button" class="chip" data-cat="" aria-pressed="true">Все</button>' + cats.map(function (c) { return '<button type="button" class="chip" data-cat="' + c + '" aria-pressed="false">' + c + '</button>'; }).join('') + '</div><ul class="album">' + pics(h) + '</ul></section>' +

      '<div class="cols"><section><h2>А вы знали?</h2><ul class="dots">' + h.trivia.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></section>' +
      '<section><h2>Источники</h2>' + App.sources(h) + '</section></div></div></article>';
  }

  function show(i, d) {
    at = (i + album.length) % album.length;
    var a = album[at], im = box.querySelector('img');
    im.src = 'img/album/' + a[0] + '.webp'; im.alt = a[1];
    if (App.fx.on()) Motion.animate(im, { x: [d < 0 ? -70 : 70, 0], rotate: [d < 0 ? -2 : 2, 0], opacity: [0, 1] }, { duration: .28, ease: [.16, 1, .3, 1] });
    im.classList.toggle('blur', !!a[3] && !App.spoilers && !box.dataset.ok);
    box.querySelector('figcaption').textContent = a[1] + (a[3] ? ' (спойлер)' : '') + '. ' + (at + 1) + ' из ' + album.length;
  }
  App.main.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pic],[data-cat],[data-swap]'), art = App.main.querySelector('[data-hero]'); if (!b || !art) return;
    var h = DB.heroes[art.dataset.hero];
    if (b.dataset.pic !== undefined) { box.dataset.ok = b.classList.contains('hid') ? '1' : ''; show(+b.dataset.pic); box.showModal(); return; }
    b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    if (b.dataset.cat !== undefined) { var al = App.main.querySelector('.album'); al.innerHTML = pics(h, b.dataset.cat); App.fx.album(al); }
    else dress(App.main.querySelector('[data-art]'), 'img/hero/' + art.dataset.hero + b.dataset.swap + '.webp');
  });
  /* Смена облика: фигуру разрезает наискось, и за разрезом она уже в другом костюме. */
  function dress(im, src) {
    if (!App.fx.on()) { im.src = src; return; }
    var old = im.cloneNode(); old.removeAttribute('data-art'); old.className = 'old'; old.alt = ''; im.after(old); im.src = src;
    Motion.animate(old, { clipPath: ['polygon(-30% 0,130% 0,130% 100%,-30% 100%)', 'polygon(170% 0,130% 0,130% 100%,120% 100%)'] }, { duration: .42, ease: [.7, 0, .2, 1] }).then(function () { old.remove(); });
  }
  function step(d) { box.dataset.ok = ''; show(at + d, d); }
  box.querySelector('.bx-prev').onclick = function () { step(-1); };
  box.querySelector('.bx-next').onclick = function () { step(1); };
  box.querySelector('.bx-close').onclick = function () { box.close(); };
  box.querySelector('img').onclick = function () { box.dataset.ok = '1'; show(at); };
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  return page;
})();

App.sources = function (h) {
  return '<ul class="dots">' + h.sources.map(function (s) { return '<li><a href="' + s[1] + '" target="_blank" rel="noopener">' + App.esc(s[0]) + '</a></li>'; }).join('') + '</ul>';
};

App.about = function () {
  App.main.innerHTML = '<div class="page text">' + App.cut('О сайте') +
    '<p class="lead">Фанатский проект о персонажах Persona 5: The Phantom X. Только лор: без боевых характеристик и сборок.</p>' +
    '<h2>Что уже есть</h2><p>Карта связей, а на ней ' + App.plural(Object.keys(DB.people).length, 'персонаж', 'персонажа', 'персонажей') + ', и у каждого своя страница. У семнадцати героинь есть ещё и роман с пересказом по рангам.</p><p>В <a href="#/story">«Сюжете»</a> лента от пролога до шестой главы. На <a href="#/pair">страницах пар</a> видно, что двое думают друг о друге. А в <a href="#/fun">«Развлечениях»</a> тест, письмо-вызов и календарь дней рождения.</p><p>Об одних героях известно много, о других почти ничего. Меньше всего игра пока рассказала о Тамаё, Юкими и Сэйдзи.</p><p>У Наруми и Аран диалоги по рангам пока нигде открыто не описаны, поэтому их романы заполнены частично. Мы ничего не додумывали: где данных нет, так и написано.</p>' +
    '<h2>Откуда сведения</h2><p>Факты сверены по английским вики и гайдам, у каждого героя список свой. Тексты — собственный пересказ, а не перевод диалогов игры. Варианты ответов переведены коротко, рядом указан английский оригинал, чтобы его можно было узнать в игре.</p>' +
    '<ul class="dots"><li><a href="https://megamitensei.fandom.com/wiki/Persona_5:_The_Phantom_X" target="_blank" rel="noopener">Megami Tensei Wiki на Fandom</a>, тексты под лицензией CC BY-SA</li><li><a href="https://megatenwiki.com/" target="_blank" rel="noopener">Megami Tensei Wiki (megatenwiki.com)</a></li><li><a href="https://lufel.net/en/synergy/" target="_blank" rel="noopener">Гайд по подаркам Lufelnet</a>: цены и магазины</li><li><a href="https://hardcoregamer.com/tag/persona5-the-phantom-x/" target="_blank" rel="noopener">Гайды Hardcore Gamer</a></li></ul>' +
    '<h2>Другая история</h2><p>Фиолетовые линии на карте взяты из официальных роликов «Что, если?». В них Нагиса собирает совсем других Фантомных воров. С основным сюжетом эти команды не связаны, поэтому они отмечены отдельно.</p><h2>Что хранится у вас</h2><p>Отметки рангов, избранные героини и настройки остаются в вашем браузере. Никуда они не отправляются, и на другом устройстве их не будет.</p><p><button type="button" class="btn ghost" data-intro>Показать заставку</button></p><h2>Как пишем имена</h2><p>Русская запись, затем английская и кодовое имя: Мотоха Араи (Motoha Arai), Closer. Японские имена записаны по системе Поливанова: Сибуя, а не Шибуя.</p>' +
    '<h2>Права</h2><p>Изображения взяты из вики и принадлежат Atlus, Sega и Perfect World. Звуки меню сделаны для этого сайта, из игры ничего не взято. Сайт не связан с правообладателями и ничего не продаёт.</p></div>';
};
