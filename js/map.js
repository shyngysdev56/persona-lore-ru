/* Круговая карта связей. На широком экране — все герои по кругу,
   на телефоне — выбранный герой и только те, с кем он связан. */
App.map = (function () {
  var esc = App.esc, sel = null, cmp = null, picking = false, narrow = matchMedia('(max-width: 760px)');
  var ids = Object.keys(DB.people);

  function pos(r, deg, c) { var a = deg * Math.PI / 180; return [c + r * Math.cos(a), c + r * Math.sin(a)]; }

  /* Все герои по кругу, между группами — небольшой просвет. */
  function ringAll() {
    var gap = 1, slots = 0, at = {}, prev = null, C = 500;
    ids.forEach(function (id) { var g = DB.people[id][4]; if (prev && g !== prev) slots += gap; prev = g; at[id] = slots++; });
    slots += gap;
    var first = ids.filter(function (id) { return DB.people[id][4] === 'thieves'; }).length;
    var start = -90 - (first - 1) / 2 * 360 / slots, out = {};
    ids.forEach(function (id) { var d = start + at[id] * 360 / slots, p = pos(372, d, C); out[id] = { x: p[0], y: p[1], deg: d, r: 25 }; });
    return { size: 1000, c: C, nodes: out, big: 88, names: true };
  }

  function ringSome(list) {
    var C = 200, out = {}, one = list.length <= 14, outer = one ? list.length : Math.ceil(list.length * .62);
    list.forEach(function (id, i) {
      var inOuter = i < outer, n = inOuter ? outer : list.length - outer, k = inOuter ? i : i - outer;
      var d = -90 + (k + (inOuter ? 0 : .5)) * 360 / n, p = pos(one ? 152 : inOuter ? 174 : 116, d, C);
      out[id] = { x: p[0], y: p[1], deg: d, r: one ? 24 : 18 };
    });
    return { size: 400, c: C, nodes: out, big: one ? 52 : 46, names: one };
  }

  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  function faceSvg(id, x, y, r, cls, label) {
    var p = App.person(id);
    return '<g style="--i:' + Math.max(0, ids.indexOf(id)) + ';transform-origin:' + x + 'px ' + y + 'px" class="node ' + cls + ' g-' + p.group + '" data-id="' + id + '" tabindex="0" role="button" aria-label="' + esc(p.name + (label ? ': ' + label : '')) + '">' +
      '<circle class="rim" cx="' + x + '" cy="' + y + '" r="' + (r + 3) + '"/>' +
      '<image href="img/face/' + id + '.webp" x="' + (x - r) + '" y="' + (y - r) + '" width="' + 2 * r + '" height="' + 2 * r + '" clip-path="circle(50%)"/>' +
      '<title>' + esc(p.name) + '</title></g>';
  }

  function chord(a, b, c, type, cls) {
    var q = .28, mx = c + ((a.x + b.x) / 2 - c) * q, my = c + ((a.y + b.y) / 2 - c) * q;
    return '<path pathLength="1" class="ln ' + cls + '" stroke="' + DB.linkTypes[type].color + '" d="M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + '"';
  }

  function svg() {
    var small = narrow.matches, links = sel ? App.linksOf(sel) : [], L, s = '', chain = cmp ? App.path(sel, cmp) || [sel, cmp] : null;
    if (small) L = ringSome(chain || uniq(links.map(function (l) { return l.id; })));
    else L = ringAll();
    var N = L.nodes, c = L.c, rel = {}, edge = [];
    for (var j = 0; j < 40; j++) { var e = pos((small ? 194 : 350) * (1 - [0, .035, .01, .05, .02][j * 3 % 5]), j * 9, c); edge.push(e[0].toFixed(1) + ',' + e[1].toFixed(1)); }
    s += '<polygon class="disc" points="' + edge.join(' ') + '"/>';

    if (chain) {
      for (var i = 0; i < chain.length - 1; i++) {
        var t = App.between(chain[i], chain[i + 1])[0];
        if (t) s += chord(N[chain[i]], N[chain[i + 1]], c, t.type, 'on') + '/>';
      }
    } else if (sel) {
      links.forEach(function (l) { rel[l.id] = l; });
      Object.keys(rel).forEach(function (id, i) {
        var n = N[id]; s += '<line pathLength="1" style="--i:' + i + '" class="ln on" stroke="' + DB.linkTypes[rel[id].type].color + '" x1="' + c + '" y1="' + c + '" x2="' + n.x + '" y2="' + n.y + '"/>';
      });
      var few = Object.keys(rel).length <= 12;
      if (few && !small) Object.keys(rel).forEach(function (id) {
        var d = N[id].deg, p = pos(222, d, c), flip = Math.cos(d * Math.PI / 180) < 0;
        s += '<text class="lb" x="' + p[0] + '" y="' + p[1] + '" transform="rotate(' + (flip ? d + 180 : d) + ' ' + p[0] + ' ' + p[1] + ')" dy="-6">' + esc(rel[id].role) + '</text>';
      });
    } else {
      DB.links.forEach(function (l) {
        if (l[6] && !App.spoilers) return;
        s += chord(N[l[0]], N[l[1]], c, l[2], '') + ' data-a="' + l[0] + '" data-b="' + l[1] + '"/>';
      });
      s += '<g class="mid" aria-hidden="true"><path d="M368 446 640 430 626 556 380 570Z"/><text x="502" y="492">Нажмите</text><text x="502" y="528">на любого героя</text></g>';
    }

    Object.keys(N).forEach(function (id) {
      var n = N[id], on = chain ? chain.indexOf(id) >= 0 : !sel || rel[id] || id === sel;
      s += faceSvg(id, n.x, n.y, n.r, (on ? '' : 'dim') + (id === sel || id === cmp ? ' me' : ''), rel[id] && rel[id].role);
      if (L.names) {
        var nm = esc(DB.people[id][0]);
        if (small) s += '<text class="nm mid-a' + (on ? '' : ' dim') + '" x="' + n.x + '" y="' + (n.y + n.r + 15) + '">' + nm + '</text>';
        else {
          var p = pos(372 + 36, n.deg, c), f = Math.cos(n.deg * Math.PI / 180) < -.001;
          s += '<text class="nm' + (f ? ' end' : '') + (on ? '' : ' dim') + '" x="' + p[0] + '" y="' + p[1] + '" dy="5" transform="rotate(' + (f ? n.deg + 180 : n.deg) + ' ' + p[0] + ' ' + p[1] + ')">' + nm + '</text>';
        }
      }
    });
    /* Выбранный герой перелетает в центр со своего места на круге. */
    if (sel && !chain) { var o = N[sel]; s += '<g class="fly" style="--fx:' + (o ? o.x - c : 0).toFixed(0) + 'px;--fy:' + (o ? o.y - c : 0).toFixed(0) + 'px;transform-origin:' + c + 'px ' + c + 'px">' + faceSvg(sel, c, c, L.big, 'center', 'в центре карты') + '</g>'; }
    return '<svg class="web' + (small ? ' small' : '') + '" viewBox="0 0 ' + L.size + ' ' + L.size + '" role="group" aria-label="Карта связей персонажей">' + s + '</svg>';
  }

  function row(l, owner) {
    var p = App.person(l.id);
    return '<li><button type="button" class="rel" data-pair="' + owner + ',' + l.id + '">' + App.face(l.id, 48) +
      '<span><b>' + esc(p.name) + '</b><em>' + esc(l.role) + (l.spoiler ? ' · спойлер' : '') + '</em></span></button></li>';
  }

  function legend() {
    return '<ul class="legend">' + Object.keys(DB.linkTypes).map(function (k) { return '<li><i style="background:' + DB.linkTypes[k].color + '"></i>' + DB.linkTypes[k].name + '</li>'; }).join('') + '</ul>';
  }

  function panel() {
    if (!sel) return '<h2>Кто здесь кто</h2><p>В кругу ' + App.plural(ids.length, 'персонаж', 'персонажа', 'персонажей') + ' игры, линии — их отношения. Нажмите на героя, чтобы увидеть, с кем он связан и почему.</p>' + legend() + '<p><a href="#/pair">Все пары списком</a></p>' +
      '<p>С чего начать:</p><div class="starts">' + ids.filter(function (id) { return DB.people[id][4] === 'thieves'; }).map(function (id) { return '<button type="button" class="chip" data-go="' + id + '">' + App.face(id, 36) + DB.people[id][0] + '</button>'; }).join('') + '</div>';

    var p = App.person(sel);
    if (cmp) {
      var q = App.person(cmp), d = App.between(sel, cmp), h = '<button type="button" class="back" data-go="' + sel + '">← Все связи: ' + esc(p.short) + '</button>' +
        '<div class="duo">' + App.face(sel, 96) + App.face(cmp, 96) + '</div><h2>' + esc(p.short) + ' и ' + esc(q.short) + '</h2>';
      if (d.length) return h + d.map(function (l) {
        var same = l.role === l.back;
        return '<div class="pair" style="--t:' + DB.linkTypes[l.type].color + '"><strong>' + DB.linkTypes[l.type].name + (l.spoiler ? ' · спойлер' : '') + '</strong>' +
          (same ? '<p class="who">Друг для друга: ' + esc(l.role) + '</p>' : '<p class="who">' + esc(q.short) + ' — ' + esc(l.role) + (l.back !== '—' ? '<br>' + esc(p.short) + ' — ' + esc(l.back) : '') + '</p>') +
          '<p>' + esc(l.text) + '</p></div>';
      }).join('') + '<div class="acts"><a class="btn" href="#/pair/' + sel + '/' + cmp + '">Страница пары</a></div>';
      var w = App.path(sel, cmp);
      return h + (w ? '<p>Напрямую не связаны. Кратчайшая цепочка знакомств:</p><ol class="chain">' + w.map(function (id, i) {
        return '<li><button type="button" class="rel" data-go="' + id + '">' + App.face(id, 44) + '<span><b>' + DB.people[id][0] + '</b>' + (i ? '<em>' + DB.people[w[i - 1]][0] + ' → ' + esc(App.between(w[i - 1], id)[0].role) + '</em>' : '') + '</span></button></li>';
      }).join('') + '</ol>' : '<p>Связи между ними мы пока не нашли. Возможно, она скрыта как спойлер.</p>');
    }

    var by = {}, ls = App.linksOf(sel), hid = App.hidden(sel);
    ls.forEach(function (l) { (by[l.type] = by[l.type] || []).push(l); });
    return '<button type="button" class="back" data-go="">← Вся карта</button>' +
      '<div class="who-card">' + App.face(sel, 104) + '<div><h2>' + esc(p.name) + '</h2><p class="en">' + esc(p.en) + (p.code ? ', ' + esc(p.code) : '') + '</p>' + (p.age ? '<p class="en">Возраст: ' + esc(p.age) + '</p>' : '') + '</div></div>' +
      '<p>' + esc(p.about) + '</p><div class="acts">' + open(sel) +
      '<button type="button" class="btn ghost" data-pick aria-pressed="' + picking + '">' + (picking ? 'Выберите второго героя' : 'Сравнить с другим') + '</button></div>' +
      (ls.length ? Object.keys(DB.linkTypes).filter(function (k) { return by[k]; }).map(function (k) {
        return '<h3 style="--t:' + DB.linkTypes[k].color + '">' + DB.linkTypes[k].name + ' <small>' + by[k].length + '</small></h3><ul class="rels">' + by[k].map(function (l) { return row(l, sel); }).join('') + '</ul>';
      }).join('') : hid ? '' : '<p>Связи этого персонажа появятся в полной версии.</p>') +
      (hid ? '<p class="note">Скрыто как спойлер: ' + hid + '. Показать можно кнопкой вверху страницы.</p>' : '');
  }

  function open(id) { return App.person(id).ready ? '<a class="btn" href="#/hero/' + id + '">Открыть страницу</a>' : ''; }

  function draw() {
    var fresh = !App.main.querySelector('.mapview');
    if (narrow.matches && !sel) sel = 'motoha';
    var strip = '<div class="strip" aria-label="Выбор героя">' + ids.map(function (id) { return '<button type="button" data-node="' + id + '" class="' + (id === sel ? 'on' : '') + '">' + App.face(id, 52) + '<span>' + DB.people[id][0] + '</span></button>'; }).join('') + '</div>';
    App.main.innerHTML = '<div class="mapview' + (picking ? ' picking' : '') + (fresh ? ' fresh' : '') + '"><section class="stage"><div class="find"><label for="q">Найти героя</label><input id="q" type="search" autocomplete="off" placeholder="Имя или кодовое имя"><ul id="hits"></ul></div>' + strip + svg() + '</section><aside class="panel" aria-live="polite">' + panel() + '</aside></div>';
    var on = App.main.querySelector('.strip .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.clientWidth / 2 + 30;
  }

  function choose(id) {
    if (picking && sel && id !== sel) { cmp = id; picking = false; }
    else { sel = id || null; cmp = null; picking = false; }
    var h = '#/' + (sel ? 'map/' + sel + (cmp ? '/' + cmp : '') : '');
    if (location.hash === h) draw(); else location.hash = h;
  }

  App.main.addEventListener('click', function (e) {
    var t = e.target.closest('[data-id],[data-node],[data-go],[data-pair],[data-pick]');
    if (!t || !App.main.querySelector('.mapview')) return;
    if (t.dataset.pick !== undefined) { picking = !picking; draw(); return; }
    if (t.dataset.go !== undefined) { picking = false; choose(t.dataset.go); return; }
    if (t.dataset.pair) { var p = t.dataset.pair.split(','); sel = p[0]; picking = true; choose(p[1]); return; }
    choose(t.dataset.id || t.dataset.node);
  });
  App.main.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('node')) { e.preventDefault(); choose(e.target.dataset.id); }
  });
  App.main.addEventListener('input', function (e) {
    if (e.target.id !== 'q') return;
    var v = e.target.value.trim().toLowerCase().replace(/ё/g, 'е');
    document.getElementById('hits').innerHTML = v ? ids.filter(function (id) { return DB.people[id].slice(0, 4).join(' ').toLowerCase().replace(/ё/g, 'е').indexOf(v) >= 0; }).slice(0, 6).map(function (id) {
      return '<li><button type="button" data-node="' + id + '">' + App.face(id, 32) + esc(DB.people[id][1]) + '</button></li>';
    }).join('') || '<li class="none">Никого не нашли</li>' : '';
  });
  /* Наведение на общей карте подсвечивает линии героя. */
  App.main.addEventListener('mouseover', function (e) {
    var w = App.main.querySelector('.web'); if (!w || sel) return;
    var n = e.target.closest('.node'), id = n && n.dataset.id;
    w.classList.toggle('hover', !!id);
    w.querySelectorAll('.ln').forEach(function (l) { l.classList.toggle('on', !!id && (l.dataset.a === id || l.dataset.b === id)); });
  });
  narrow.addEventListener('change', function () { if (App.main.querySelector('.mapview')) draw(); });

  return function (a, b) { sel = DB.people[a] ? a : null; cmp = sel && DB.people[b] && b !== a ? b : null; draw(); };
})();
