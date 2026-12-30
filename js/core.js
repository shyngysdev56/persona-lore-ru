/* Общие помощники: доступ к данным, спойлеры, экранирование. */
var App = {
  main: document.getElementById('main'),
  spoilers: (function () { try { return localStorage.getItem('p5x-spoilers') === '1'; } catch (e) { return false; } })(),
  esc: function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  },
  person: function (id) {
    var p = DB.people[id];
    return p && { id: id, short: p[0], name: p[1], en: p[2], code: p[3], group: p[4], age: p[5], about: p[6], ready: !!DB.heroes[id] };
  },
  face: function (id, size) {
    return '<img class="face" src="img/face/' + id + '.webp" alt="" width="' + (size || 64) + '" height="' + (size || 64) + '" loading="lazy">';
  },
  /* Все видимые связи героя, развёрнутые от его лица. */
  linksOf: function (id) {
    return DB.links.filter(function (l) { return (l[0] === id || l[1] === id) && (!l[6] || App.spoilers); }).map(function (l) {
      var mine = l[0] === id;
      return { id: mine ? l[1] : l[0], type: l[2], role: mine ? l[3] : l[4], back: mine ? l[4] : l[3], text: l[5], spoiler: !!l[6] };
    });
  },
  between: function (a, b) { return App.linksOf(a).filter(function (l) { return l.id === b; }); },
  /* Кратчайшая цепочка знакомств. */
  path: function (a, b) {
    var from = {}, q = [a]; from[a] = null;
    while (q.length) {
      var x = q.shift();
      if (x === b) { var r = []; for (; x; x = from[x]) r.unshift(x); return r; }
      App.linksOf(x).forEach(function (l) { if (l.type !== 'what' && !(l.id in from)) { from[l.id] = x; q.push(l.id); } });
    }
    return null;
  },
  hidden: function (id) { return App.spoilers ? 0 : DB.links.filter(function (l) { return l[6] && (l[0] === id || l[1] === id); }).length; },
  plural: function (n, a, b, c) { var d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); },
  /* Спойлер: пока показ выключен, текст лежит под кнопкой. */
  secret: function (html, on, label) {
    return on && !App.spoilers ? '<details class="secret"><summary>' + label + '</summary>' + html + '</details>' : html;
  },
  /* Широкие портреты (по грудь) прижимаем к низу рамки, а не подвешиваем сверху. */
  low: function (box) {
    box.querySelectorAll('.still img,.versus img').forEach(function (im) {
      function f() { im.classList.toggle('low', im.naturalWidth > im.naturalHeight * .9); im.classList.toggle('wide', im.naturalWidth > im.naturalHeight * 2); }
      if (im.naturalWidth) f(); else im.addEventListener('load', f);
    });
  },
  /* Заголовок «из вырезанных букв». */
  cut: function (t) {
    var n = 0;
    return '<h1 class="cut" style="--len:' + Math.max.apply(null, t.split(' ').map(function (w) { return w.length; })) + '" aria-label="' + App.esc(t) + '">' + t.split(' ').map(function (w) {
      return '<span class="w" aria-hidden="true">' + w.split('').map(function (c) { n++; return '<i class="c' + (n * 7 % 5) + '" style="--i:' + Math.min(n, 16) + '">' + App.esc(c) + '</i>'; }).join('') + '</span>';
    }).join(' ') + '</h1>';
  },
};
