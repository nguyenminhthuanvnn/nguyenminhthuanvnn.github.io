/* The sample clip can be trimmed as in the Cut tool of the app: drag an end,
   use the arrow keys, or step by 0.1 second. Nothing is uploaded or saved. */
(function () {
  var stage = document.querySelector('.trim');
  if (!stage) return;
  var q = function (s) { return stage.querySelector(s); };
  var video = q('video'), strip = q('.strip'), key = q('.screen button');
  var ends = { a: q('.grip.a'), b: q('.grip.b') }, outs = { a: q('.out-a'), b: q('.out-b') };
  var D = 20, GAP = 0.5, a = 0, b = D, wanted = false, held = false, target = null;
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches;

  function clock(s) { return '00:' + (s < 10 ? '0' : '') + s.toFixed(1); }
  function round(s) { return Math.round(s * 10) / 10; }
  function draw() {
    strip.style.setProperty('--a', a / D);
    strip.style.setProperty('--b', b / D);
    outs.a.textContent = clock(a);
    outs.b.textContent = clock(b);
    q('.sel').textContent = clock(b - a);
    ends.a.setAttribute('aria-valuenow', a);
    ends.a.setAttribute('aria-valuemax', round(b - GAP));
    ends.a.setAttribute('aria-valuetext', a.toFixed(1) + ' seconds');
    ends.b.setAttribute('aria-valuenow', b);
    ends.b.setAttribute('aria-valuemin', round(a + GAP));
    ends.b.setAttribute('aria-valuetext', b.toFixed(1) + ' seconds');
  }
  function head(t) { strip.style.setProperty('--t', Math.min(1, t / D)); }
  // one seek at a time, always to the newest place
  function seek(t) {
    head(t);
    if (video.seeking || !video.readyState) { target = t; return; }
    target = null;
    video.currentTime = t;
  }
  function flush() { if (target !== null) { var t = target; target = null; video.currentTime = t; } }
  video.addEventListener('seeked', flush);
  video.addEventListener('loadeddata', flush);
  function set(end, s) {
    if (end === 'a') a = round(Math.min(Math.max(0, s), b - GAP)); else b = round(Math.max(Math.min(D, s), a + GAP));
    draw();
    seek(end === 'a' ? a : Math.max(a, b - 0.05));
  }

  function icon() {
    key.setAttribute('aria-label', wanted ? 'Pause' : 'Play the part you keep');
    key.innerHTML = wanted
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
  }
  function run() {
    var p = video.play();
    if (p && p.catch) p.catch(function (e) { if (e.name === 'NotAllowedError') { wanted = false; icon(); } });
  }
  function play() {
    wanted = true;
    icon();
    if (video.currentTime < a || video.currentTime >= b - 0.06) seek(a);
    run();
  }
  function pause() { wanted = false; icon(); video.pause(); }
  key.addEventListener('click', function () { sliding = false; if (wanted) pause(); else play(); });
  function tick() {
    if (!video.paused && !held && !video.seeking) {
      if (video.currentTime >= b - 0.03 || video.currentTime < a - 0.3) seek(a); else head(video.currentTime);
    }
    requestAnimationFrame(tick);
  }
  video.addEventListener('ended', function () { if (wanted) { video.currentTime = a; run(); } });

  Object.keys(ends).forEach(function (end) {
    var grip = ends[end], shift = 0;
    function at(e) { var r = strip.getBoundingClientRect(); return (e.clientX - r.left) / r.width * D; }
    grip.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      sliding = false;
      e.preventDefault();
      grip.focus({ preventScroll: true });
      grip.setPointerCapture(e.pointerId);
      shift = (end === 'a' ? a : b) - at(e);
      held = true;
      video.pause();
      seek(end === 'a' ? a : Math.max(a, b - 0.05));
    });
    grip.addEventListener('pointermove', function (e) { if (grip.hasPointerCapture(e.pointerId)) set(end, at(e) + shift); });
    function drop() { if (!held) return; held = false; if (wanted) { seek(a); run(); } }
    grip.addEventListener('pointerup', drop);
    grip.addEventListener('pointercancel', drop);
    grip.addEventListener('keydown', function (e) {
      var now = end === 'a' ? a : b, big = e.shiftKey ? 1 : 0.1;
      var to = { ArrowLeft: now - big, ArrowDown: now - big, ArrowRight: now + big, ArrowUp: now + big, PageDown: now - 1, PageUp: now + 1, Home: end === 'a' ? 0 : a + GAP, End: end === 'a' ? b - GAP : D }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      sliding = false;
      set(end, to);
    });
  });
  [].forEach.call(stage.querySelectorAll('.step button'), function (k) {
    k.addEventListener('click', function () {
      var end = k.dataset.end;
      sliding = false;
      set(end, (end === 'a' ? a : b) + Number(k.dataset.by));
    });
  });
  strip.addEventListener('click', function (e) {
    if (e.target.closest('.grip')) return;
    var r = strip.getBoundingClientRect(), s = (e.clientX - r.left) / r.width * D;
    if (s > a && s < b) seek(s);
  });

  video.removeAttribute('controls');
  stage.classList.add('live');
  icon();
  draw();
  head(0);
  requestAnimationFrame(tick);

  // once: the two ends slide in and the kept part plays, without sound
  var sliding = !still, FROM = 5.6, TO = 15.2;
  function slide(t0) {
    requestAnimationFrame(function step(now) {
      if (!sliding) return;
      var k = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
      a = round(FROM * e);
      b = round(D - (D - TO) * e);
      draw();
      if (k < 1) requestAnimationFrame(step); else { sliding = false; play(); }
    });
  }
  if (still) { a = FROM; b = TO; draw(); seek(a); return; }
  var started = false;
  new IntersectionObserver(function (e) {
    var on = e[e.length - 1].isIntersecting;
    if (on && !started) { started = true; setTimeout(function () { if (sliding) slide(performance.now()); }, 500); } else if (started && wanted) { if (on) run(); else video.pause(); }
  }, { threshold: 0.25 }).observe(video);
})();
