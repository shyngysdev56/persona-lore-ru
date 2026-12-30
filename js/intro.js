/* Заставка. Первый раз спрашивает про звук и анимацию, потом мелькает раз за вход и только при включённой анимации. */
(function () {
  var box = document.getElementById('intro'), rest = ['header', 'main', 'footer'].map(function (s) { return document.querySelector(s); }), back = null;
  function get(store, k) { try { return store.getItem(k); } catch (e) { return '1'; } }
  function put(store, k) { try { store.setItem(k, '1'); } catch (e) {} }
  function eyes(ids) { return '<div class="gaze" aria-hidden="true">' + ids.map(function (id, i) { return '<span style="--i:' + i + '"><img src="img/cut/' + id + '.webp" alt=""></span>'; }).join('') + '</div>'; }
  function lock(v) { rest.forEach(function (x) { x.inert = v; }); document.documentElement.classList.toggle('held', v); }

  function open() {
    back = document.activeElement;
    box.className = 'ask'; box.hidden = false; lock(true);
    box.innerHTML = eyes(['shun', 'motoha', 'riko']) + '<div class="say">' + App.cut('Верни свои желания').replace('<h1 class="cut"', '<p id="intro-t" class="cut" role="heading" aria-level="1"').replace('</h1>', '</p>') + '<p>Фан-сайт о героях Persona 5: The Phantom X. Как войдём?</p><div class="acts"><button type="button" class="btn" data-go="1">Со звуком и анимацией</button><button type="button" class="btn ghost" data-go="0">Тихо</button></div><p class="small">Звук и анимацию можно переключить вверху страницы.</p></div>';
    box.querySelector('button').focus();
  }
  function close(loud, choice) {
    put(localStorage, 'p5x-intro'); put(sessionStorage, 'p5x-in'); lock(false);
    if (choice) { App.sound.set(loud); App.sound.play('enter'); App.fx.set(loud); }
    if (loud && window.Motion) Motion.animate(box, { clipPath: ['polygon(0 0,140% 0,120% 100%,0 100%)', 'polygon(0 0,0 0,-20% 100%,0 100%)'] }, { duration: .5, ease: [.7, 0, .2, 1] }).then(gone); else gone();
    if (back && back.isConnected && back !== document.body) back.focus({ preventScroll: true }); else document.getElementById('main').focus({ preventScroll: true });
  }
  function gone() { box.hidden = true; box.innerHTML = ''; box.style.clipPath = ''; box.className = ''; }
  function flash() { put(sessionStorage, 'p5x-in'); box.className = 'flash'; box.setAttribute('aria-hidden', 'true'); box.hidden = false; box.innerHTML = eyes(['shun', 'motoha', 'riko']); setTimeout(function () { gone(); box.removeAttribute('aria-hidden'); }, 950); }

  box.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) close(b.dataset.go === '1', true); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(false, false); return; }
    if (e.key !== 'Tab') return;
    var l = box.querySelectorAll('button'), i = [].indexOf.call(l, document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus();
  });
  App.main.addEventListener('click', function (e) { if (e.target.closest('[data-intro]')) open(); });
  if (!get(localStorage, 'p5x-intro')) open();
  else if (App.fx.moving() && !get(sessionStorage, 'p5x-in')) flash();
})();
