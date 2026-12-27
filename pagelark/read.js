/* The first paragraph reads itself: sentence bar, word highlight, speed,
   dyslexia-friendly text and page color, as in the Reader of the app.
   The voice is the browser's own (Web Speech). Without one, the words still move. */
(function () {
  var stage = document.querySelector('.stage');
  if (!stage) return;
  var sheet = stage.querySelector('.sheet'), tag = sheet.querySelector('.tag');
  var synth = window.speechSynthesis, canSpeak = !!(synth && window.SpeechSynthesisUtterance);
  var $ = function (s) { return sheet.querySelector(s); };
  var playKey = $('.play'), speedKey = $('.speed'), easyKey = $('.easy-key'), track = $('.track i');
  var speeds = [0.75, 1, 1.25, 1.5], speed = 1;
  var words = [], sentences = [], at = 0, playing = false, run = 0, timers = [];

  // split the paragraph; the text itself does not change
  var text = tag.textContent;
  tag.textContent = '';
  (text.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || []).forEach(function (part) {
    var s = { el: document.createElement('span'), text: part, first: words.length };
    part.split(/(\s+)/).forEach(function (bit) {
      if (!bit) return;
      if (/^\s+$/.test(bit)) { s.el.appendChild(document.createTextNode(bit)); s.pos = (s.pos || 0) + bit.length; return; }
      var w = document.createElement('span');
      w.textContent = bit;
      w.dataset.i = words.length;
      words.push({ el: w, s: s, start: s.pos || 0, len: bit.length });
      s.pos = (s.pos || 0) + bit.length;
      s.el.appendChild(w);
    });
    s.last = words.length - 1;
    sentences.push(s);
    tag.appendChild(s.el);
  });
  var bar = document.createElement('i');
  bar.className = 'bar';
  bar.setAttribute('aria-hidden', 'true');
  tag.appendChild(bar);
  sheet.classList.add('live');

  function placeBar() {
    var box = tag.getBoundingClientRect(), r = words[at].s.el.getBoundingClientRect();
    bar.style.height = r.height + 'px';
    bar.style.transform = 'translateY(' + (r.top - box.top) + 'px)';
  }
  function show(i) {
    words[at].el.className = '';
    words[at].s.el.className = '';
    at = i;
    words[at].el.className = 'now';
    words[at].s.el.className = 'on';
    track.style.transform = 'scaleX(' + (words.length > 1 ? at / (words.length - 1) : 0) + ')';
    placeBar();
  }
  function later(f, ms) { timers.push(setTimeout(f, ms)); }
  function halt() {
    run++;
    timers.forEach(clearTimeout);
    timers = [];
    if (canSpeak) synth.cancel();
  }
  function setPlaying(on) {
    playing = on;
    stage.classList.toggle('speaking', on);
    playKey.setAttribute('aria-label', on ? 'Pause' : 'Play');
    playKey.innerHTML = on
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
  }
  function finish() { halt(); setPlaying(false); show(0); }

  // move word by word on a clock: when there is no voice, or it does not report its words
  function pace(me, last, done) {
    var w = words[at];
    var ms = (110 + w.len * 52 + (/[,;:]$/.test(w.el.textContent) ? 140 : 0)) / speed;
    later(function () {
      if (me !== run) return;
      if (at < last) { show(at + 1); pace(me, last, done); } else if (done) later(function () { if (me === run) done(); }, 260 / speed);
    }, ms);
  }
  function voice() {
    var all = synth.getVoices().filter(function (v) { return /^en/i.test(v.lang) && v.localService; });
    return all.filter(function (v) { return v.default; })[0]
      || all.filter(function (v) { return /Samantha|Ava|Allison|Daniel|Karen|Zira|David|English/i.test(v.name); })[0]
      || all[0] || null;
  }
  function next(me) {
    if (me !== run) return;
    var s = words[at].s, n = sentences[sentences.indexOf(s) + 1];
    if (!n) return finish();
    show(n.first);
    say();
  }
  function say() {
    halt();
    var me = run, s = words[at].s, base = words[at].start, heard = false, started = false;
    if (!canSpeak) return pace(me, s.last, function () { next(me); });
    var u = new SpeechSynthesisUtterance(s.text.slice(base)), v = voice();
    if (v) u.voice = v;
    u.lang = v ? v.lang : 'en-US';
    u.rate = speed;
    u.onstart = function () {
      if (me !== run) return;
      started = true;
      later(function () { if (me === run && !heard) pace(me, s.last); }, 500);
    };
    u.onboundary = function (e) {
      if (me !== run || (e.name && e.name !== 'word')) return;
      if (!heard) { heard = true; timers.forEach(clearTimeout); timers = []; }
      var c = base + e.charIndex, i = s.first;
      while (i < s.last && words[i + 1].start <= c) i++;
      if (i >= at) show(i);
    };
    u.onend = function () { next(me); };
    u.onerror = function () { if (me === run) { canSpeak = false; say(); } };
    say.keep = u; // some browsers drop an utterance that nothing points to
    synth.speak(u);
    later(function () { if (me === run && !started) { synth.cancel(); canSpeak = false; say(); } }, 3000);
  }
  function play() { setPlaying(true); say(); }
  function go(i) { show(i); if (playing) say(); else halt(); }

  playKey.addEventListener('click', function () {
    if (playing) { halt(); setPlaying(false); } else { halt(); if (sweeping) show(0); sweeping = false; play(); }
  });
  $('.prev').addEventListener('click', function () {
    var k = sentences.indexOf(words[at].s);
    go(at > sentences[k].first + 1 || !k ? sentences[k].first : sentences[k - 1].first);
  });
  $('.next').addEventListener('click', function () {
    var k = sentences.indexOf(words[at].s);
    if (k < sentences.length - 1) go(sentences[k + 1].first);
  });
  speedKey.addEventListener('click', function () {
    speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    speedKey.textContent = speed + '×';
    speedKey.setAttribute('aria-label', 'Speed ' + speed + '×');
    if (playing) say();
  });
  tag.addEventListener('click', function (e) {
    var i = e.target.dataset && e.target.dataset.i;
    if (i === undefined || String(window.getSelection())) return;
    sweeping = false;
    show(words[i].s.first);
    play();
  });
  var dots = [].slice.call(sheet.querySelectorAll('.looks [data-page]'));
  function paint(name) {
    sheet.dataset.page = name;
    dots.forEach(function (d) { d.setAttribute('aria-pressed', d.dataset.page === name); });
  }
  dots.forEach(function (d) { d.addEventListener('click', function () { paint(d.dataset.page); }); });
  var before = sheet.dataset.page;
  easyKey.addEventListener('click', function () {
    var on = sheet.classList.toggle('easy');
    easyKey.setAttribute('aria-pressed', on);
    if (on) { before = sheet.dataset.page; paint('cream'); } else paint(before);
    placeBar();
  });

  setPlaying(false);
  show(0);
  window.addEventListener('resize', placeBar);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', placeBar);
  window.addEventListener('pagehide', halt);
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) { halt(); setPlaying(false); } });

  // once, without sound: the highlight runs through the first sentence
  var sweeping = false;
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    var seen = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      seen.disconnect();
      if (playing || at) return;
      sweeping = true;
      halt();
      var me = run;
      pace(me, sentences[0].last, function () { sweeping = false; show(0); });
    }, { threshold: 0.3 });
    seen.observe(tag);
  }
})();
