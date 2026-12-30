/* Звуки меню. Всё собирается на лету из шума и простых волн, файлов из игры здесь нет.
   По умолчанию тихо: звук включает кнопка в шапке или заставка. */
App.sound = (function () {
  var btn = document.getElementById('snd'), on = false, ctx = null, noise = null, last = 0;
  try { on = localStorage.getItem('p5x-sound') === '1'; } catch (e) {}
  function mark() { btn.setAttribute('aria-pressed', on); btn.title = on ? 'Звук включён' : 'Звук выключен'; }
  function ready() {
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    if (!ctx) {
      ctx = new C(); noise = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate);
      var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  /* Шорох бумаги: полоса шума, которая скользит от частоты a к частоте b. */
  function hiss(a, b, len, vol, at) {
    var t = ctx.currentTime + (at || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t, Math.random() * .2, len);
  }
  function tone(type, a, b, len, vol, at) {
    var t = ctx.currentTime + (at || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len);
  }
  var S = {
    tick: function () { hiss(3800, 2600, .035, .1); },
    hit: function () { hiss(2200, 500, .08, .22); tone('triangle', 190, 70, .11, .22); },
    slash: function () { hiss(900, 6500, .2, .2); tone('sawtooth', 120, 55, .16, .06, .05); },
    rip: function () { hiss(1500, 4200, .1, .2); hiss(2600, 900, .12, .16, .07); },
    enter: function () { hiss(500, 7000, .32, .24); [196, 233, 294].forEach(function (f, i) { tone('triangle', f, f, .34, .12, .1 + i * .07); }); },
  };
  function play(name) { if (on && ready()) S[name](); }
  function set(v) { on = !!v; try { localStorage.setItem('p5x-sound', on ? '1' : '0'); } catch (e) {} mark(); }
  btn.onclick = function () { set(!on); play('hit'); };
  /* До первого нажатия браузер звук не разрешает, поэтому наведение ждёт готового контекста. */
  document.addEventListener('pointerover', function (e) {
    if (!on || !ctx || e.pointerType === 'touch') return;
    var t = e.target.closest('a,button,summary,.node'); if (!t || t.contains(e.relatedTarget)) return;
    var now = performance.now(); if (now - last < 45) return; last = now; play('tick');
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('a[href^="#/"],button,summary,.node'); if (!t || t === btn || t.closest('#intro')) return;
    play(t.tagName === 'A' ? 'slash' : t.tagName === 'SUMMARY' ? 'rip' : 'hit');
  });
  mark();
  return { play: play, set: set };
})();
