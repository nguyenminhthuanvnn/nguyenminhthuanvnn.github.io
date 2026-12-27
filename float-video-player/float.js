// The demo window on the landing page: drag it, resize it, and it stays on screen while you read.
(function () {
  var win = document.getElementById('fw');
  if (!win) return;
  var stage = win.parentElement, hero = stage.closest('.hero');
  var video = win.querySelector('video'), bar = win.querySelector('.fw-bar'), pic = win.querySelector('.fw-pic');
  var grip = win.querySelector('.fw-size'), seek = win.querySelector('.fw-seek i');
  var title = win.querySelector('.fw-title'), playBtn = win.querySelector('.play'), again = document.getElementById('fw-again');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var x = 0, y = 0, held = calm; // held: paused by the visitor, or never started because they prefer less motion

  function place() { win.style.setProperty('--x', x + 'px'); win.style.setProperty('--y', y + 'px'); }
  function reset() { x = y = 0; win.style.width = ''; place(); }

  // Keep the window inside the hero, or inside the screen once it follows the reader.
  function keepIn() {
    var r = win.getBoundingClientRect(), b;
    if (win.classList.contains('docked')) b = { left: 8, top: 8, right: document.documentElement.clientWidth - 8, bottom: innerHeight - 8 };
    else { var h = hero.getBoundingClientRect(); b = { left: h.left + 8, top: h.top + 8, right: h.right - 8, bottom: h.bottom - 8 }; }
    if (r.right > b.right) x -= r.right - b.right;
    if (r.bottom > b.bottom) y -= r.bottom - b.bottom;
    if (r.left < b.left) x += b.left - r.left;
    if (r.top < b.top) y += b.top - r.top;
    place();
  }

  function track(target, start, move) {
    target.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('button')) return;
      var from = start(e), px = e.clientX, py = e.clientY;
      target.setPointerCapture(e.pointerId);
      function go(ev) { move(ev.clientX - px, ev.clientY - py, from); }
      function stop() {
        target.removeEventListener('pointermove', go);
        target.removeEventListener('pointerup', stop);
        target.removeEventListener('pointercancel', stop);
        keepIn();
      }
      target.addEventListener('pointermove', go);
      target.addEventListener('pointerup', stop);
      target.addEventListener('pointercancel', stop);
      e.stopPropagation();
    });
  }
  function at() { return { x: x, y: y, w: win.offsetWidth }; }
  function drag(dx, dy, f) { x = f.x + dx; y = f.y + dy; place(); }
  function size(dx, dy, f) {
    var max = Math.min(680, document.documentElement.clientWidth - 24);
    var w = Math.max(160, Math.min(max, f.w + Math.max(dx, dy * 16 / 9)));
    var before = win.getBoundingClientRect();
    win.style.width = w + 'px';
    var after = win.getBoundingClientRect(); // docked, the window hangs from its bottom right corner
    x += before.left - after.left; y += before.top - after.top; place();
  }
  track(bar, at, drag); track(pic, at, drag); track(grip, at, size);

  title.addEventListener('keydown', function (e) {
    var step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (!step) return;
    e.preventDefault(); x += step[0]; y += step[1]; place(); keepIn();
  });

  function play() { var p = video.play(); if (p) p.catch(function () {}); }
  function showState() {
    win.classList.toggle('paused', video.paused);
    playBtn.setAttribute('aria-label', video.paused ? 'Play' : 'Pause');
  }
  video.addEventListener('play', showState); video.addEventListener('pause', showState);
  playBtn.addEventListener('click', function () { held = !video.paused; if (held) video.pause(); else play(); });
  win.querySelector('.cc').addEventListener('click', function () {
    this.setAttribute('aria-pressed', String(!win.classList.toggle('nosub')));
  });
  win.querySelector('.close').addEventListener('click', function () {
    video.pause(); win.hidden = true; again.hidden = false;
  });
  again.addEventListener('click', function () {
    again.hidden = true; win.hidden = false; win.classList.remove('docked'); reset(); held = false; play(); title.focus({ preventScroll: true });
  });

  video.addEventListener('timeupdate', function () {
    if (video.duration) seek.style.transform = 'scaleX(' + video.currentTime / video.duration + ')';
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) video.pause(); else if (!held && !win.hidden && !away) play();
  });

  // Leaving the hero, the window comes along; back at the top, it returns to its place.
  function move(docked) {
    if (win.hidden || win.classList.contains('docked') === docked) return;
    var a = win.getBoundingClientRect();
    win.classList.toggle('docked', docked); reset();
    if (calm || !win.animate) return;
    var b = win.getBoundingClientRect();
    win.animate([
      { transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ')' },
      { transform: 'none' }
    ], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  new IntersectionObserver(function (es) {
    var e = es[es.length - 1];
    if (e.intersectionRatio < 0.2 && e.boundingClientRect.top < 0) move(true);
    else if (e.intersectionRatio > 0.45) move(false);
  }, { threshold: [0, 0.2, 0.45, 0.6] }).observe(stage);

  // It steps aside for the plain reading at the end of the page: permissions, questions and licences.
  var plain = document.getElementById('privacy'), away = false;
  function stepAside() {
    var now = plain.getBoundingClientRect().top < innerHeight * 0.75;
    if (now === away) return;
    away = now;
    win.classList.toggle('away', away);
    if (away) video.pause(); else if (!held && !win.hidden) play();
  }
  addEventListener('scroll', stepAside, { passive: true });

  addEventListener('resize', keepIn);
  showState();
  if (!held) play();
  stepAside();
})();
