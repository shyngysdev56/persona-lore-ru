/* Раздел «Романы»: общий обзор, гайд по рангам и режим «Пройти историю». */
App.romance = (function () {
  var esc = App.esc, play = null, tab = 'guide', only = false;

  /* Пройденные ранги и избранные героини живут в этом браузере. */
  var KEY = 'p5x-romance', mem = load();
  function load() { var m; try { m = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} m = m && typeof m === 'object' ? m : {}; return { fav: Array.isArray(m.fav) ? m.fav : [], done: m.done && typeof m.done === 'object' ? m.done : {} }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  function done(id) { return Array.isArray(mem.done[id]) ? mem.done[id] : []; }
  function loved(id) { return mem.fav.indexOf(id) >= 0; }
  function heart(id) { var on = loved(id), n = App.person(id).name; return '<button type="button" class="heart" data-fav="' + id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Убрать из избранного: ' : 'В избранное: ') + esc(n) + '"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 21 3 12.4C.6 10 1 5.6 4.2 4.2 7 3 10 4 12 7c2-3 5-4 7.8-2.8C23 5.6 23.4 10 21 12.4Z"/></svg></button>'; }
  function meter(id, s) { var n = s.ranks.length, d = done(id).length; return n ? '<div class="meter"><span>Пройдено ' + d + ' из ' + n + '</span><i><b style="width:' + d / n * 100 + '%"></b></i>' + (d ? '<button type="button" class="chip" data-reset>Сбросить отметки</button>' : '') + '</div>' : ''; }

  /* Где купить подарок и сколько он стоит. */
  function good(en) { var k = en.toLowerCase(); k = DB.alias[k] || k; return { buy: DB.goods[k], craft: DB.craft[k] }; }
  function price(g) { var x = good(g[1]); return x.buy ? yen(x.buy[0]) + (x.buy[3] ? '<small>в игровом зале ' + yen(x.buy[3]).replace('\u00a0¥', '') + ' очков</small>' : '') : x.craft ? '≈ ' + yen(x.craft[0]) + '<small>за материалы</small>' : g[3] ? yen(g[3]) : 'не указана'; }
  function place(g) { var x = good(g[1]); return x.buy ? x.buy[1].map(function (k) { var s = DB.shops[k]; return (s[0] ? s[0] + ', ' : '') + s[1]; }).join('<br>') + '<small>' + (x.buy[2] === 1 ? 'одна штука' : 'до ' + x.buy[2] + ' штук') + ' в неделю</small>' : x.craft ? 'Сделать самому<small>' + x.craft[1] + '</small>' : 'нет данных'; }

  App.gift = function (g) { var x = good(g[1]); return x.buy || x.craft ? '<span>' + price(g).replace('<small>', x.craft ? ' <i>' : ', <i>').replace('</small>', '</i>') + '</span><span>' + place(g).replace('<small>', x.craft ? ': <i>' : ', <i>').replace('</small>', '</i>') + '</span>' : ''; };

  function index() {
    if (!mem.fav.length) only = false;
    App.main.innerHTML = '<div class="page">' + App.cut('Романы') + '<p class="lead">В игре отношения называются синергией. У каждой героини 20 рангов, и на 15-м вы решаете, кем станете друг другу: близкими друзьями или «родственными душами».</p>' +
      '<ol class="steps"><li><b>Познакомьтесь</b><span>Пройдите побочное задание героини. После него она появляется в городе.</span></li>' +
      '<li><b>Подтяните характер</b><span>Чтобы история шла дальше, нужен уровень одной из черт Вандера: знаний, доброты, мастерства и так далее.</span></li>' +
      '<li><b>Проводите время вместе</b><span>Очки дают ответы, прогулки и подарки. Любимый подарок в первый раз ценится вдвое.</span></li>' +
      '<li><b>Признайтесь на <span class="nb">15-м</span> ранге</b><span>Один ответ ведёт к дружбе, другой — к роману. От него зависят дальнейшие сцены и награды.</span></li>' +
      '<li><b>Передумали?</b><span>Предмет Turnaround Ticket позволяет вернуться к выбору.</span></li></ol>' +
      '<h2>С кем возможен роман</h2><p>Нажмите на сердечко, чтобы добавить героиню в избранное. Пройденные ранги отмечайте в гайде: сайт их запомнит.</p>' + (mem.fav.length ? '<div class="filters"><button type="button" class="chip" data-only="" aria-pressed="' + !only + '">Все</button><button type="button" class="chip" data-only="1" aria-pressed="' + only + '">Избранные</button></div>' : '') + '<ul class="girls">' + DB.romance.filter(function (r) { return !only || loved(r[0]); }).map(function (r) {
        var p = App.person(r[0]), s = DB.heroes[r[0]];
        return '<li>' + heart(r[0]) + '<a class="girl' + (s ? ' ready' : '') + '" href="#/' + (s ? 'romance/' : 'map/') + p.id + '"><span class="shot"><img src="img/hero/' + p.id + '.webp" alt="" loading="lazy"></span><b>' + esc(p.name) + '</b><em>' + (p.age ? p.age + ' лет' : '') + '</em><span>' + (s ? s.synergy.when + ', ' + s.synergy.stat.split(' (')[0].toLowerCase() : r[1] ? 'Задание «' + esc(r[1]) + '»' : 'Условия уточняются') + '</span><i>' + (s ? done(p.id).length ? 'Пройдено ' + done(p.id).length + ' из ' + s.synergy.ranks.length : 'Читать историю' : 'Скоро') + '</i></a></li>';
      }).join('') + '</ul><p class="note">Список собран по вики. «Родственных душ» может быть несколько, но на День святого Валентина за это придётся отвечать перед всеми сразу.</p></div>';
  }

  function max(s) { return s.ranks.reduce(function (n, r) { return n + (r.opts ? Math.max.apply(null, r.opts.map(function (o) { return o[2]; })) : 0); }, 0); }
  function yen(n) { return n ? n.toLocaleString('ru-RU') + '\u00a0¥' : n === 0 ? 'создаётся на верстаке' : 'нет данных'; }
  /* Реплика выбора на 15-м ранге. Если точной фразы нет в источниках, честно говорим об этом. */
  function line(r, k) { return r.route[k] || [k === 'soul' ? 'Выбрать роман' : 'Остаться друзьями', '']; }
  function said(r, k) { var l = line(r, k); return l[1] ? '«' + esc(l[0]) + '»<small lang="en">' + esc(l[1]) + '</small>' : esc(l[0]) + '<small>точной фразы нет в источниках</small>'; }
  var ends = { friend: 'Вы остаётесь близкими друзьями.', soul: 'Вы становитесь «родственными душами».' };
  function endText(r, k) { return r.route[k + 'Text'] || ends[k]; }
  var THIN = 'Вопросы, ответы и очки взяты из гайдов. Самих сцен целиком в источниках нет, поэтому их описания восстановлены по репликам и вики и в деталях могут отличаться от игры.';
  var ANY = 'Любой героине подойдут диффузор для ароматов (+56, 12 000 ¥), снежный шар (+48, 10 000 ¥), эфирные масла (+38, 7 700 ¥), «Монблан» (+30, 6 000 ¥), набор конфет и лимитированный брелок (по +16, 3 000 ¥). Очки указаны за первый такой подарок. Цены и магазины взяты из гайда Lufelnet, в вашей версии игры они могут отличаться.';

  function guide(s, id) {
    var got = done(id);
    return meter(id, s) + (s.note || s.thin ? '<p class="note">' + esc(s.note || THIN) + '</p>' : '') + (s.ranks.length ? '<ol class="ranks">' : '') + s.ranks.map(function (r) {
      var best = r.opts && Math.max.apply(null, r.opts.map(function (o) { return o[2]; }));
      return '<li class="' + (got.indexOf(r.r) >= 0 ? 'got' : '') + '"><div class="num" aria-label="Ранг ' + r.r + '">' + r.r + '</div><div><h3>' + esc(r.title) + '</h3>' + (r.need ? '<p class="need">Нужно: ' + s.stat.split(' (')[0].toLowerCase() + ', уровень ' + r.need + '</p>' : '') +
        '<p>' + esc(r.text) + '</p>' + (r.gap ? '<p class="note">' + esc(r.gap) + '</p>' : '') +
        (r.opts ? '<p class="q">' + esc(r.q) + '</p><ul class="opts">' + r.opts.map(function (o) { return '<li class="' + (o[2] === best ? 'best' : '') + '"><span>' + esc(o[0]) + '<small lang="en">' + esc(o[1]) + '</small></span><b>+' + o[2] + '</b></li>'; }).join('') + '</ul>' : '') +
        (r.route ? '<div class="fork"><p class="q">' + esc(r.route.q) + '</p><div><section><h4>Дружба</h4><p>' + said(r, 'friend') + '</p><p>' + esc(endText(r, 'friend')) + '</p></section><section class="soul"><h4>Роман</h4><p>' + said(r, 'soul') + '</p><p>' + esc(endText(r, 'soul')) + '</p></section></div></div>' : '') + '<label class="tick"><input type="checkbox" data-rank="' + r.r + '"' + (got.indexOf(r.r) >= 0 ? ' checked' : '') + '><span>Ранг пройден</span></label></div></li>';
    }).join('') + (s.ranks.length ? '</ol>' : '') +
      (s.bonus ? '<h2>Что даёт синергия</h2><p>' + esc(s.bonus) + '</p>' : '') +
      (s.dates.length ? '<h2>Куда сходить вместе</h2><ul class="dates">' + s.dates.map(function (d) { return '<li class="' + (d.soul ? 'soul' : '') + '"><h3>' + esc(d.place) + (d.soul ? ' <small>только роман</small>' : '') + '</h3><p>' + esc(d.text) + '</p><p class="ans"><b>' + esc(d.best) + '</b> ' + (d.bestPts || '+60') + '</p><p class="alt">' + esc(d.other) + '</p></li>'; }).join('') + '</ul>' : '') +
      '<h2>Что подарить</h2>' + (s.gifts.length ? '<div class="scroll"><table><thead><tr><th>Подарок</th><th>В игре</th><th>Очки в первый раз</th><th>Цена</th><th>Где взять</th></tr></thead><tbody>' + s.gifts.map(function (g) { return '<tr><td>' + esc(g[0]) + '<small class="en" lang="en">' + esc(g[1]) + '</small></td><td lang="en">' + esc(g[1]) + '</td><td>' + (g[2] ? '+' + g[2] : 'нет данных') + '</td><td>' + price(g) + '</td><td>' + place(g) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p>Любимые подарки этой героини источники пока не называют.</p>') + '<p class="note">' + ANY + '</p>' +
      '<h2>Чем отличаются пути</h2><div class="fork"><div><section><h4>Близкие друзья</h4><p>' + esc(s.perks.friend) + '</p></section><section class="soul"><h4>Родственные души</h4><p>' + esc(s.perks.soul) + '</p></section></div></div>';
  }

  function story(s, id) {
    var p = App.person(id), r = s.ranks[play.i];
    if (!r) {
      var part = play.pts / max(s);
      return '<div class="scene end"><p class="step">Финал</p><h2>' + (play.route === 'soul' ? 'Родственные души' : 'Близкие друзья') + '</h2><p>' + (part === 1 ? 'Все ответы лучшие. ' + p.short + ' точно знает, что вы её понимаете.' : part >= .85 ? 'Вы почти всегда находили нужные слова.' : 'Иногда вы говорили невпопад, но до конца дошли вместе.') + '</p><p class="score">' + play.pts + ' из ' + max(s) + ' очков за ответы</p><div class="acts"><button type="button" class="btn" data-replay>Пройти заново</button><button type="button" class="btn ghost" data-tab="guide">Открыть гайд</button></div></div>';
    }
    var picked = play.pick, best = r.opts ? Math.max.apply(null, r.opts.map(function (o) { return o[2]; })) : 0, needRoute = r.route && (!r.opts || picked !== null) && !play.route, done = (!r.opts || picked !== null) && (!r.route || play.route);
    return '<div class="scene"><div class="bar" aria-hidden="true"><i style="width:' + play.i / s.ranks.length * 100 + '%"></i></div><p class="step">Ранг ' + r.r + ' из 20 · очки: ' + play.pts + '</p><h2>' + esc(r.title) + '</h2><p>' + esc(r.text) + '</p>' +
      (r.opts ? '<p class="q">' + esc(r.q) + '</p><div class="answers">' + r.opts.map(function (o, k) {
        return '<button type="button" data-ans="' + k + '"' + (picked !== null ? ' disabled' : '') + ' class="' + (picked !== null ? (k === picked ? 'mine ' : '') + (o[2] === best ? 'best' : '') : '') + '"><span>' + esc(o[0]) + '</span>' + (picked !== null ? '<b>+' + o[2] + '</b>' : '') + '</button>';
      }).join('') + '</div>' + (picked !== null ? '<p class="react" role="status">' + (r.opts[picked][2] === best ? 'Лучший ответ.' : 'Можно было точнее: «' + esc(r.opts.filter(function (o) { return o[2] === best; })[0][0]) + '».') + '</p>' : '') : '') +
      (needRoute || (r.route && play.route) ? '<p class="q big">' + esc(r.route.q) + '</p><div class="answers two"><button type="button" data-route="friend"' + (play.route ? ' disabled' : '') + ' class="' + (play.route === 'friend' ? 'mine' : '') + '"><span>' + esc(line(r, 'friend')[0]) + '</span></button><button type="button" data-route="soul"' + (play.route ? ' disabled' : '') + ' class="' + (play.route === 'soul' ? 'mine' : '') + '"><span>' + esc(line(r, 'soul')[0]) + '</span></button></div>' + (play.route ? '<p class="react" role="status">' + esc(endText(r, play.route)) + '</p>' : '') : '') +
      (done ? '<button type="button" class="btn" data-next>' + (play.i === s.ranks.length - 1 ? 'К финалу' : 'Дальше') + '</button>' : '') + '</div>';
  }

  function one(id, keep) {
    var h = DB.heroes[id], s = h.synergy, p = App.person(id);
    if (!keep) { tab = 'guide'; play = { i: 0, pts: 0, pick: null, route: null }; }
    App.main.innerHTML = '<div class="page love" data-love="' + id + '"><a class="back" href="#/romance">← Все романы</a><div class="lovehead slab">' + '<img src="img/hero/' + id + '.webp" alt="">' + '<div>' + App.cut(p.short + ' и вы') + heart(id) + '<p class="lead">' + esc(s.arc) + '</p><dl class="facts"><div><dt>Когда</dt><dd>' + s.when + '</dd></div><div><dt>Нужная черта</dt><dd>' + s.stat + '</dd></div><div class="wide"><dt>Как начать</dt><dd>' + esc(s.unlock) + '</dd></div></dl></div></div>' +
      '<p class="note">Здесь пересказана вся линия героини, включая финал.</p>' +
      (s.ranks.length ? '<div class="tabs" role="group" aria-label="Режим"><button type="button" data-tab="guide" aria-pressed="' + (tab === 'guide') + '">Гайд по рангам</button><button type="button" data-tab="story" aria-pressed="' + (tab === 'story') + '">Пройти историю</button></div>' : '') +
      '<div id="lovebody">' + (tab === 'guide' ? guide(s, id) : story(s, id)) + '</div><h2>Источники</h2>' + App.sources(h) + '</div>';
  }

  App.main.addEventListener('click', function (e) {
    var f = e.target.closest('[data-fav]'), o = e.target.closest('[data-only]'), x = e.target.closest('[data-reset]'), page = App.main.querySelector('[data-love]');
    if (f) {
      var k = f.dataset.fav, at = mem.fav.indexOf(k); if (at < 0) mem.fav.push(k); else mem.fav.splice(at, 1); save();
      if (page) f.outerHTML = heart(k); else { var y = scrollY; index(); scrollTo(0, y); }
      var again = App.main.querySelector('[data-fav="' + k + '"]'); if (again) { again.focus({ preventScroll: true }); if (at < 0 && App.fx.on()) Motion.animate(again, { scale: [1.7, 1] }, { type: 'spring', stiffness: 500, damping: 14 }); }
    } else if (o) { only = !!o.dataset.only; var yy = scrollY; index(); scrollTo(0, yy); App.main.querySelector('[data-only][aria-pressed=true]').focus({ preventScroll: true }); }
    else if (x && page) { delete mem.done[page.dataset.love]; save(); one(page.dataset.love, true); }
  });
  App.main.addEventListener('change', function (e) {
    var w = App.main.querySelector('[data-love]'); if (!w || e.target.dataset.rank === undefined) return;
    var id = w.dataset.love, n = +e.target.dataset.rank, d = done(id).filter(function (r) { return r !== n; });
    if (e.target.checked) d.push(n);
    mem.done[id] = d.sort(function (a, b) { return a - b; }); if (!d.length) delete mem.done[id]; save();
    e.target.closest('li').classList.toggle('got', e.target.checked);
    w.querySelector('.meter').outerHTML = meter(id, DB.heroes[id].synergy);
  });

  App.main.addEventListener('click', function (e) {
    var w = App.main.querySelector('[data-love]'), b = e.target.closest('[data-tab],[data-ans],[data-route],[data-next],[data-replay]'); if (!w || !b) return;
    var id = w.dataset.love, s = DB.heroes[id].synergy, d = b.dataset;
    if (d.tab) { tab = d.tab; return one(id, true); }
    if (d.ans !== undefined) { play.pick = +d.ans; play.pts += s.ranks[play.i].opts[play.pick][2]; }
    else if (d.route) play.route = d.route;
    else if (d.next !== undefined) { play.i++; play.pick = null; }
    else play = { i: 0, pts: 0, pick: null, route: null };
    var body = document.getElementById('lovebody'); body.innerHTML = story(s, id);
    var sc = body.querySelector('.scene');
    if (App.fx.on() && (d.next !== undefined || d.replay !== undefined)) Motion.animate(sc, { x: [160, 0], rotate: [3, 0], opacity: [0, 1] }, { duration: .38, ease: [.16, 1, .3, 1] });
    else if (App.fx.on()) { var mine = sc.querySelectorAll('.mine, .react'); if (mine.length) Motion.animate(mine, { scale: [1.12, 1] }, { type: 'spring', stiffness: 600, damping: 18 }); }
    var f = body.querySelector('[data-next],[data-replay],[data-route]:not([disabled]),[data-ans]:not([disabled])'); if (f) f.focus({ preventScroll: true });
    if (d.next !== undefined || d.replay !== undefined) body.scrollIntoView({ block: 'start' });
  });

  return function (id) { DB.heroes[id] && DB.heroes[id].synergy ? one(id) : index(); };
})();
