/* Раздел «Сюжет»: лента от пролога до шестой главы. */
App.story = function (at) {
  var esc = App.esc;
  function link(id) { var p = App.person(id); return '<a class="mini" href="#/hero/' + id + '">' + App.face(id, 40) + '<b>' + esc(p.short) + '</b></a>'; }
  function val(v) { return Array.isArray(v) ? v.map(link).join('') : DB.people[v] ? link(v) : esc(v); }
  function pic(id) { var h = DB.heroes[id], p = App.person(id), alt = h.alt === undefined ? p.code : h.alt; return 'img/hero/' + id + (alt ? '-thief' : '') + '.webp'; }
  App.main.innerHTML = '<div class="page story">' + App.cut('Сюжет') + '<p class="lead">Семь сокровищ, семь дорог вглубь Мементоса и один человек, который портит чужие желания. Повороты спрятаны: открывайте их по одному.</p>' +
    '<nav class="jump" aria-label="Главы">' + DB.story.map(function (c, i) { return '<a class="chip" href="#/story/' + i + '">' + c.n + '</a>'; }).join('') + '</nav>' +
    '<ol class="tale">' + DB.story.map(function (c, i) {
      var open = c.steps.filter(function (s) { return !s[1]; }), hid = c.steps.filter(function (s) { return s[1]; }).length;
      return '<li id="ch' + i + '"><div class="still" aria-hidden="true"><img src="' + pic(c.pic) + '" alt="" loading="lazy"></div><div class="told"><p class="step">' + c.n + '</p><h2>' + esc(c.title) + '</h2><p class="en" lang="en">' + esc(c.en) + '</p><p class="lead">' + esc(c.hook) + '</p>' +
        '<dl class="facts"><div><dt>Место</dt><dd>' + esc(c.zone) + '</dd></div>' + c.facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + App.secret(val(f[1]), f[2], 'Показать') + '</dd></div>'; }).join('') + '</dl>' +
        '<ol class="beats">' + (App.spoilers ? c.steps : open).map(function (s) { return '<li>' + esc(s[0]) + '</li>'; }).join('') + '</ol>' +
        (hid && !App.spoilers ? App.secret('<ol class="beats">' + c.steps.map(function (s) { return '<li>' + esc(s[0]) + '</li>'; }).join('') + '</ol>', true, 'Вся глава со спойлерами') : '') +
        '<div class="who"><span>Кто появляется</span>' + c.who.map(function (id) { return '<a href="#/hero/' + id + '" title="' + esc(App.person(id).name) + '" aria-label="' + esc(App.person(id).name) + '">' + App.face(id, 48) + '</a>'; }).join('') + '</div></div></li>';
    }).join('') + '</ol><p class="note">Названия глав переведены нами. У шестой официального английского названия пока нет в открытых источниках, оно взято у переводчиков-любителей.</p><h2>Источники</h2>' + App.sources({ sources: DB.storySources }) + '</div>';
  var to = document.getElementById('ch' + at);
  return to || null;
};
