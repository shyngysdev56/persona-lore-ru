/* Движение: переход между страницами, осколок-курсор в меню, параллакс, появление блоков.
   Всё необязательное: без Motion или с выключенной анимацией сайт показывает готовый вид.
   Сначала слушаем систему, но выбор кнопкой в шапке важнее. */
App.fx = (function () {
  var root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), M = window.Motion, stops = [], btn = document.getElementById('anim'), own = null;
  try { own = localStorage.getItem('p5x-motion'); } catch (e) {}
  function moving() { return own === null ? !calm.matches : own === '1'; }
  function mark() { root.classList.toggle('move', moving()); btn.setAttribute('aria-pressed', moving()); btn.title = moving() ? 'Анимация включена' : 'Анимация выключена'; }
  calm.addEventListener('change', mark); mark();
  var OUT = [.16, 1, .3, 1];
  function on() { return !!M && moving(); }

  /* Старая страница разрезается красным лезвием, под ним уже новая. */
  function swap(render, from, to) {
    var cut = from && moving() && document.startViewTransition && !document.hidden;
    root.dataset.from = from || '';
    if (!cut) { render(); return; }
    root.classList.add('cutting');
    var t = document.startViewTransition(render), end = function () { root.classList.remove('cutting'); };
    t.ready.catch(function () {});
    t.finished.then(end, end);
  }

  /* Белый осколок пружиной переезжает на пункт, где курсор или фокус. */
  function shard(box, items, rest) {
    var el = document.createElement('i'); el.className = 'shard'; el.setAttribute('aria-hidden', 'true'); box.prepend(el);
    var now = null;
    function to(it, jump) {
      if (!it || (it === now && !jump)) return;
      if (now) now.classList.remove('hot');
      now = it; it.classList.add('hot');
      var v = { x: it.offsetLeft, y: it.offsetTop, width: it.offsetWidth, height: it.offsetHeight };
      if (on() && !jump) M.animate(el, v, { type: 'spring', stiffness: 700, damping: 38 });
      else { el.style.width = v.width + 'px'; el.style.height = v.height + 'px'; if (M) M.animate(el, { x: v.x, y: v.y }, { duration: 0 }); else el.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px)'; }
    }
    function pick(e) { var it = e.target.closest(items); if (it && box.contains(it)) to(it); }
    box.addEventListener('pointerover', pick); box.addEventListener('focusin', pick);
    if (rest) { box.addEventListener('pointerleave', function () { to(rest()); }); box.addEventListener('focusout', function () { to(rest()); }); }
    return { to: to, now: function () { return now; } };
  }

  /* Герой, лента со взглядом и кодовое имя сдвигаются за курсором на разную глубину. */
  function depth(slab) {
    if (!on() || !matchMedia('(hover: hover) and (min-width: 901px)').matches) return;
    var x = M.motionValue(0), y = M.motionValue(0), sx = M.springValue(x, { stiffness: 90, damping: 20 }), sy = M.springValue(y, { stiffness: 90, damping: 20 });
    slab.querySelectorAll('[data-depth]').forEach(function (el) {
      var k = +el.dataset.depth;
      var draw = function () { el.style.translate = (sx.get() * k).toFixed(1) + 'px ' + (sy.get() * k * .5).toFixed(1) + 'px'; };
      stops.push(sx.on('change', draw), sy.on('change', draw));
    });
    slab.addEventListener('pointermove', function (e) { x.set(e.clientX / innerWidth - .5); y.set(e.clientY / innerHeight - .5); });
    slab.addEventListener('pointerleave', function () { x.set(0); y.set(0); });
  }

  /* Лента подползает под кнопки, но никогда не закрывает текст. */
  function tuck() {
    var im = App.main.querySelector('.eyes img'); if (!im) return;
    if (!im.naturalWidth) { im.onload = tuck; return; }
    var acts = App.main.querySelector('.slab .acts').getBoundingClientRect(), slab = App.main.querySelector('.slab').getBoundingClientRect(), tall = im.naturalHeight / im.naturalWidth;
    im.parentNode.classList.toggle('tall', tall > .45);
    var free = slab.bottom - acts.bottom - 14 + im.offsetHeight * .06;
    im.parentNode.style.setProperty('--up', Math.round(Math.max(0, Math.min(free, innerWidth * .16))) + 'px');
  }
  addEventListener('resize', tuck);

  /* Заголовки штампуются, снимки падают на стол. Один раз, без скрытия текста заранее. */
  function reveal(box) {
    if (!on()) return;
    stops.push(M.inView(box.querySelectorAll('.page h2'), function (el) {
      M.animate(el, { clipPath: ['polygon(0 12%,0 0,0 86%,0 100%)', 'polygon(0 12%,100% 0,98% 86%,2% 100%)'] }, { duration: .45, ease: OUT });
    }, { margin: '0px 0px -8% 0px' }));
    stops.push(M.inView(box.querySelectorAll('.num'), function (el) {
      M.animate(el, { scale: [1.9, 1], rotate: [-28, el.parentNode.matches(':nth-child(even)') ? 5 : -6] }, { type: 'spring', stiffness: 520, damping: 24 });
    }, { margin: '0px 0px -12% 0px' }));
  }

  function album(box) {
    if (!on() || !box) return;
    var pics = [].slice.call(box.children, 0, 12);
    if (pics.length) M.animate(pics, { opacity: [0, 1], rotate: [-7, 0], scale: [1.12, 1] }, { duration: .4, ease: OUT, delay: M.stagger(.035) });
  }

  function clear() { stops.forEach(function (s) { if (typeof s === 'function') s(); }); stops = []; }

  function enter(page) {
    clear();
    var slab = App.main.querySelector('.slab');
    if (slab) depth(slab);
    tuck();
    if (page !== 'map') reveal(App.main);
  }

  function set(v) { own = v ? '1' : '0'; try { localStorage.setItem('p5x-motion', own); } catch (e) {} mark(); if (v) App.replay(); }
  btn.onclick = function () { set(!moving()); };

  return { on: on, set: set, moving: moving, swap: swap, enter: enter, shard: shard, album: album };
})();
