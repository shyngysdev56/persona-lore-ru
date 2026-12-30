/* Адреса вида #/hero/motoha: работают и с диска, и на хостинге. */
(function () {
  var btn = document.getElementById('spoil'), last = null, bar = document.querySelector('nav'), hot;
  function go(still) {
    var a = location.hash.replace(/^#\/?/, '').split('/'), page = a[0] || 'map', title = { map: 'Карта связей', heroes: 'Персонажи', story: 'Сюжет', pair: 'Пары', romance: 'Романы', fun: 'Развлечения', about: 'О сайте' };
    var p = a[1] && App.person(a[1]), two = page === 'pair' && p && a[2] && a[1] !== a[2] && App.person(a[2]), nav = page === 'hero' ? 'heroes' : page === 'pair' ? 'map' : page;
    if (page === 'hero' && !(p && p.ready)) { location.replace('#/heroes'); return; }
    if (page === 'romance' && a[1] && !(p && p.ready && DB.heroes[a[1]].synergy)) { location.replace('#/romance'); return; }
    if (['hero', 'heroes', 'story', 'pair', 'romance', 'fun', 'about'].indexOf(page) < 0) page = nav = 'map';
    /* Выбор героя на карте — не новая страница: карта сама оживляет связи. */
    /* Внутри ленты сюжета ссылки на главы только прокручивают страницу. */
    if (!still && page === 'story' && last === 'story') { var ch = document.getElementById('ch' + a[1]); if (ch) ch.scrollIntoView(); else scrollTo(0, 0); return; }
    if (still || (page === 'map' && last === 'map')) put(); else App.fx.swap(put, last, page);
  function put() {
    var at = null;
    if (page === 'hero') App.hero(a[1]);
    else if (page === 'heroes') App.heroes();
    else if (page === 'romance') App.romance(a[1]);
    else if (page === 'story') at = App.story(a[1]);
    else if (page === 'pair') App.pair(a[1], a[2]);
    else if (page === 'fun') App.fun(a[1]);
    else if (page === 'about') App.about();
    else App.map(a[1], a[2]);
    App.low(App.main);
    document.title = (two ? p.short + ' и ' + two.short : page === 'fun' && App.fun.titles[a[1]] ? App.fun.titles[a[1]] : p ? p.name + (page === 'romance' ? ': роман' : '') : title[page] || title.map) + ' | P5X на русском';
    document.querySelectorAll('[data-nav]').forEach(function (n) { if (n.dataset.nav === nav) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current'); });
    if (!(page === 'map' && last === 'map')) scrollTo(0, 0);
    if (at) at.scrollIntoView();
    last = page;
    hot.to(current()); App.fx.enter(page);
    /* На телефоне меню прокручивается вбок: подвозим к текущему разделу. */
    var c = current(); bar.scrollLeft = c.offsetLeft - (bar.clientWidth - c.offsetWidth) / 2;
  }
  }
  /* После включения анимации страница сразу показывает её, а не ждёт следующего перехода. */
  App.replay = function () { var y = scrollY; go(true); scrollTo(0, y); };
  function current() { return bar.querySelector('[aria-current]') || bar.querySelector('a'); }
  function mark() { btn.setAttribute('aria-pressed', App.spoilers); btn.textContent = App.spoilers ? 'Спойлеры видны' : 'Спойлеры скрыты'; }
  btn.onclick = function () { App.spoilers = !App.spoilers; try { localStorage.setItem('p5x-spoilers', App.spoilers ? '1' : '0'); } catch (e) {} mark(); var y = scrollY; go(true); scrollTo(0, y); };
  hot = App.fx.shard(bar, 'a', current); addEventListener('resize', function () { hot.to(current(), true); });
  if (document.fonts) document.fonts.ready.then(function () { hot.to(current(), true); });
  addEventListener('hashchange', function () { go(); }); mark(); go();
})();
