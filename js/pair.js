/* Страница пары: что каждый думает о другом и где они встречались. */
App.pair = (function () {
  var esc = App.esc, type = '';
  function data(a, b) {
    var p = DB.pairs[a + '|' + b], q = !p && DB.pairs[b + '|' + a];
    return p ? { a: p.a, b: p.b, when: p.when } : q ? { a: q.b, b: q.a, when: q.when } : null;
  }
  function sp(t, label) { var on = t.charAt(0) === '!', s = '<p>' + esc(on ? t.slice(1) : t) + '</p>'; return App.secret(s, on, label || 'Спойлер. Показать'); }
  function pic(id) { return 'img/hero/' + id + '.webp'; }
  function hiddenLink(a, b) { return !App.spoilers && DB.links.some(function (l) { return l[6] && ((l[0] === a && l[1] === b) || (l[0] === b && l[1] === a)); }); }
  function when(k) { return typeof k === 'number' ? '<a href="#/story/' + k + '">' + DB.story[k].n + '</a>' : '<span>' + esc(k) + '</span>'; }

  function side(x, y, text) {
    var none = x.id === 'wonder' ? 'Нагиса почти всё время молчит. Что он чувствует, решает игрок.' : 'Прямо об этом в источниках не сказано.';
    return '<section><h2>' + esc(x.short) + ' о&nbsp;' + esc(about(y)) + '</h2>' + (text ? sp(text) : '<p class="none">' + none + '</p>') + '</section>';
  }
  /* Предложный падеж имён: «Мотоха о Рико», «Нагиса о Луфеле». */
  var CASE = { wonder: 'Нагисе', lufel: 'Луфеле', motoha: 'Мотохе', shun: 'Сюне', yukimi: 'Юкими', kira: 'Кире', katayama: 'Катаяме', merope: 'Меропе', shimotsuna: 'Симоцуне', miyazawa: 'Миядзаве', manaka: 'Манаке', ayaka: 'Аяке', haruna: 'Харуне', runa: 'Руне', sumi: 'Тосии' };
  function about(p) { return CASE[p.id] || p.short; }

  function two(a, b) {
    var p = App.person(a), q = App.person(b), ls = App.between(a, b), d = data(a, b), way;
    var head = '<a class="back" href="#/pair">← Все пары</a><div class="versus"><a href="#/hero/' + a + '"><img src="' + pic(a) + '" alt=""><b>' + esc(p.short) + '</b></a><i aria-hidden="true">×</i><a href="#/hero/' + b + '"><img src="' + pic(b) + '" alt=""><b>' + esc(q.short) + '</b></a></div><h1 class="sr">' + esc(p.short) + ' и ' + esc(q.short) + '</h1>';
    var html;
    if (!ls.length) {
      way = App.path(a, b);
      html = (hiddenLink(a, b) ? '<p class="lead">Их связь — спойлер. Чтобы её увидеть, нажмите «Спойлеры скрыты» вверху страницы.</p>' : '<p class="lead">Напрямую они не связаны.' + (way ? ' Но знакомства ведут друг к другу так:' : '') + '</p>' + (way ? '<p class="route">' + way.map(function (id) { return '<a href="#/hero/' + id + '">' + App.face(id, 72) + '<b>' + esc(App.person(id).short) + '</b></a>'; }).join('<i aria-hidden="true">→</i>') + '</p>' : ''));
    } else {
      html = ls.map(function (l) {
        return '<div class="pair" style="--t:' + DB.linkTypes[l.type].color + '"><strong>' + DB.linkTypes[l.type].name + (l.spoiler ? ' · спойлер' : '') + '</strong><p class="who">' + (l.role === l.back ? 'Друг для друга: ' + esc(l.role) : esc(q.short) + ' — ' + esc(l.role) + (l.back !== '—' ? '<br>' + esc(p.short) + ' — ' + esc(l.back) : '')) + '</p><p>' + esc(l.text) + '</p></div>';
      }).join('');
      if (d) html += '<div class="views">' + side(p, q, d.a) + side(q, p, d.b) + '</div>' + (d.when.length ? '<h2>Где это было</h2><ol class="meet">' + d.when.map(function (w) { return '<li><div class="at">' + when(w[0]) + '</div><div>' + sp(w[1]) + '</div></li>'; }).join('') + '</ol>' : '') + '<p class="note">Мысли героев — наш пересказ их поступков и сцен, а не цитаты из игры.</p>';
      else if (ls[0].type === 'what') html += '<p class="note">Ролики «Что, если?» показывают только состав команды. Что герои там думают друг о друге, не говорится, и мы не стали придумывать.</p>';
      else html += '<p class="note">Отдельных сцен на двоих в источниках пока не нашлось.</p>';
    }
    var love = DB.heroes[b].synergy && a === 'wonder' ? b : DB.heroes[a].synergy && b === 'wonder' ? a : '';
    App.main.innerHTML = '<div class="page duet">' + head + html + '<div class="acts">' + (love ? '<a class="btn" href="#/romance/' + love + '">Роман: как это происходит</a>' : '') + '<a class="btn ghost" href="#/map/' + a + '/' + b + '">Показать на карте</a></div></div>';
  }

  function cards() {
    var seen = {};
    return DB.links.filter(function (l) {
      var k = l[0] + l[1]; if ((l[6] && !App.spoilers) || (type && l[2] !== type) || seen[k] || l[5] === 'Вместе входят в состав Фантомных воров.') return false;
      return seen[k] = true;
    }).map(function (l) {
      return '<li style="--t:' + DB.linkTypes[l[2]].color + '"><a href="#/pair/' + l[0] + '/' + l[1] + '"><span class="duo">' + App.face(l[0], 72) + App.face(l[1], 72) + '</span><b>' + esc(DB.people[l[0]][0]) + ' и ' + esc(DB.people[l[1]][0]) + '</b><em>' + DB.linkTypes[l[2]].name + '</em></a></li>';
    }).join('');
  }
  function index() {
    type = '';
    App.main.innerHTML = '<div class="page duets">' + App.cut('Пары') + '<p class="lead">Двое на одной странице: что каждый думает о другом и в какой главе это случилось.</p><div class="filters"><button type="button" class="chip" data-pt="" aria-pressed="true">Все</button>' + Object.keys(DB.linkTypes).map(function (k) { return '<button type="button" class="chip" data-pt="' + k + '" aria-pressed="false">' + DB.linkTypes[k].name + '</button>'; }).join('') + '</div><ul class="couples">' + cards() + '</ul></div>';
  }
  App.main.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pt]'); if (!b) return;
    type = b.dataset.pt; b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    App.main.querySelector('.couples').innerHTML = cards();
  });
  return function (a, b) { if (DB.people[a] && DB.people[b] && a !== b) two(a, b); else index(); };
})();
