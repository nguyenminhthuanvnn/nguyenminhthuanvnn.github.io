/* A sample lecture on the app's recording screen: words appear as they are said, a star marks
   the line, and stopping shows the summary, whose times lead back to the line.
   Everything here is written on the page. No microphone, no recording, no requests. */
(function () {
  var rec = document.querySelector('.rec');
  if (!rec) return;
  var q = function (s) { return rec.querySelector(s); };
  var lines = [].slice.call(rec.querySelectorAll('.lines li')), body = q('.body'), clock = q('.dot'), level = q('.level i');
  var mark = q('.mark'), main = q('.main'), hold = q('.hold'), tabs = [].slice.call(rec.querySelectorAll('[role=tab]'));
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var ICON = {
    stop: '<rect x="6" y="6" width="12" height="12" rx="2.500"/>',
    mic: '<path d="M12 15a3.500 3.500 0 0 0 3.500-3.500v-5a3.500 3.500 0 0 0-7 0v5A3.500 3.500 0 0 0 12 15zm6-3.500a6 6 0 0 1-5 5.900V20h-2v-2.600a6 6 0 0 1-5-5.900h2a4 4 0 0 0 8 0z"/>',
    pause: '<path d="M7 5h3.400v14H7zM13.600 5H17v14h-3.400z"/>', play: '<path d="M8 5.200v13.600L19 12z"/>'
  };
  function face(b, icon, label) { b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[icon] + '</svg>'; b.setAttribute('aria-label', label); }

  // every word with the time it is said, from the times written on the lines
  var script = [];
  lines.forEach(function (li, i) {
    var span = li.querySelector('span'), words = span.textContent.split(' ');
    var from = Number(li.dataset.at), to = Number(li.dataset.end);
    words.forEach(function (w, k) { script.push({ i: i, t: from + (to - from) * (k + 1) / words.length, text: words.slice(0, k + 1).join(' '), last: k === words.length - 1 }); });
    li.full = span.textContent;
    li.said = span;
  });
  var END = script[script.length - 1].t, at = 0, next = 0, now = 0, running = false, seen = false, last = 0;

  function show(t) { clock.textContent = 'REC 0:' + ('0' + Math.floor(t)).slice(-2); }
  function put(word) {
    var li = lines[word.i];
    li.className = li.className.replace('wait', '').trim();
    li.classList.toggle('soon', !word.last);
    li.said.textContent = word.text;
    now = word.i;
    body.scrollTop = body.scrollHeight;
  }
  function frame(ts) {
    if (!running) return;
    if (last) at += Math.min(0.1, (ts - last) / 1000) * 1.25;
    last = ts;
    while (next < script.length && script[next].t <= at) put(script[next++]);
    show(at);
    level.style.transform = 'scaleX(' + (0.34 + 0.3 * Math.abs(Math.sin(at * 5.3)) * Math.abs(Math.sin(at * 1.7)) + 0.12 * Math.sin(at * 11)).toFixed(3) + ')';
    if (at > END + 0.8) return finish();
    requestAnimationFrame(frame);
  }
  function go() {
    if (running) return;
    running = true;
    last = 0;
    face(hold, 'pause', 'Pause');
    requestAnimationFrame(frame);
  }
  function rest() {
    running = false;
    level.style.transform = 'scaleX(0)';
    face(hold, 'play', 'Go on');
  }
  function tab(name) {
    rec.dataset.tab = name;
    tabs.forEach(function (t) { var on = t.dataset.tab === name; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    body.scrollTop = 0;
  }
  function start() {
    rec.classList.remove('done');
    lines.forEach(function (li) { li.className = 'wait'; });
    mark.classList.remove('lit');
    at = next = now = 0;
    show(0);
    face(main, 'stop', 'Stop and see the summary');
    if (!still) go(); else { at = END + 1; while (next < script.length) put(script[next++]); rest(); }
  }
  function finish() {
    running = false;
    while (next < script.length) put(script[next++]);
    lines.forEach(function (li) { li.classList.remove('soon', 'here'); li.said.textContent = li.full; });
    clock.textContent = 'How stars form';
    face(main, 'mic', 'Play the sample recording again');
    rec.classList.add('done');
    tab('summary');
  }
  main.addEventListener('click', function () { seen = true; if (rec.classList.contains('done')) start(); else finish(); });
  hold.addEventListener('click', function () { if (running) rest(); else go(); });
  mark.addEventListener('click', function () {
    var on = lines[now].classList.toggle('star');
    mark.classList.toggle('lit', on || !!q('.star'));
  });
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { tab(t.dataset.tab); });
    t.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); var o = tabs[1 - i]; tab(o.dataset.tab); o.focus(); } });
  });
  [].forEach.call(rec.querySelectorAll('.chip'), function (c) {
    c.addEventListener('click', function () {
      tab('transcript');
      lines.forEach(function (li, i) { li.classList.toggle('here', i === Number(c.dataset.line)); });
      var li = lines[c.dataset.line];
      body.scrollTop = Math.max(0, li.offsetTop - body.offsetTop - 60);
      tabs[1].focus({ preventScroll: true });
    });
  });

  rec.classList.add('live');
  if (still) { finish(); return; }
  lines.forEach(function (li) { li.className = 'wait'; });
  show(0);
  face(main, 'stop', 'Stop and see the summary');
  face(hold, 'pause', 'Pause');
  var parked = false;
  new IntersectionObserver(function (e) {
    var on = e[e.length - 1].isIntersecting;
    if (on && !seen) { seen = true; go(); } else if (!on && running) { parked = true; rest(); } else if (on && parked) { parked = false; if (!rec.classList.contains('done')) go(); }
  }, { threshold: 0.2 }).observe(rec);
})();
