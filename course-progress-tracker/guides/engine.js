/* מנוע המדריכים. תוכן: guides.js, צילומים: shots.js (נוצר ב-tools/build_guides.py).
   index.html?g=<מזהה> מדריך אחד, index.html ספרייה, &embed=1 בתוך עמוד הקורס. */
(function () {
  var Q = new URLSearchParams(location.search), id = Q.get('g'), G = GUIDES[id], app = document.getElementById('app');
  var EMBED = Q.get('embed') === '1', k = 0, seen = {};
  if (EMBED) document.documentElement.classList.add('embed');

  var P = {
    copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
    next: '<path d="M19 12H5M12 19l-7-7 7-7"/>', prev: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    plus: '<path d="M5 12h14M12 5v14"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.500 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    out: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    again: '<path d="M3 12a9 9 0 1 0 9-9 9.700 9.700 0 0 0-6.700 2.700L3 8"/><path d="M3 3v5h5"/>'
  };
  function ico(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>'; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function copyBtn(label, get) {
    var b = el('button', 'pill', ico('copy') + esc(label));
    b.onclick = function () {
      var t = get();
      function done(ok) { b.innerHTML = ico(ok ? 'check' : 'x') + (ok ? 'הועתק' : 'ההעתקה נכשלה'); setTimeout(function () { b.innerHTML = ico('copy') + esc(label); }, 1800); }
      function old() {
        var a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); done(ok);
      }
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { done(true); }, old); else old();
    };
    return b;
  }

  var T = {
    // צילום מסך עם מקום אחד ללחוץ עליו. view = [x0,y0,x1,y1], החלק שרואים מהצילום
    shot: function (s, box) {
      var m = SHOTS[s.img], f = el('div', 'shot'), im = el('img'), h = s.hot && el('button', 'hot');
      im.src = 'img/' + s.img + '.webp'; im.alt = 'צילום מסך: ' + s.t; im.draggable = false; f.append(im);
      if (h) { h.setAttribute('aria-label', s.t); h.onclick = function (e) { e.stopPropagation(); go(k + 1); }; f.append(h); }
      f.onclick = function () { if (!h) return; f.classList.remove('miss'); void f.offsetWidth; f.classList.add('miss'); };
      s._fit = function () {
        var v = (s.view || m.view || [0, 0, m.w, m.h]).slice(), w = v[2] - v[0], W = f.clientWidth || 340;
        // במסך צר מתקרבים אל הסימון, כדי שאפשר יהיה לקרוא
        var want = Math.max(380, W * 1.25);
        if (W < 640 && w > want) {
          var c = h ? s.hot[0] : (s.focus || (v[0] + v[2]) / 2), a = Math.min(Math.max(c - want / 2, v[0]), v[2] - want);
          v[0] = a; v[2] = a + want; w = want;
          var hh = v[3] - v[1], mh = want * 1.05;
          if (hh > mh) { var cy = h ? s.hot[1] : v[1] + mh / 2, b = Math.min(Math.max(cy - mh / 2, v[1]), v[3] - mh); v[1] = b; v[3] = b + mh; }
        }
        var H = v[3] - v[1];
        f.style.aspectRatio = w + '/' + H;
        im.style.width = m.w / w * 100 + '%'; im.style.left = -v[0] / w * 100 + '%'; im.style.top = -v[1] / H * 100 + '%';
        if (h) {
          var x = s.hot, st = h.style;
          st.left = (x[0] - x[2] / 2 - v[0]) / w * 100 + '%'; st.top = (x[1] - x[3] / 2 - v[1]) / H * 100 + '%';
          st.width = x[2] / w * 100 + '%'; st.height = x[3] / H * 100 + '%';
        }
      };
      box.append(f);
      if (s.copy) { var u = el('div', 'under'); u.append(copyBtn('העתקת הפרומפט', function () { return s.copy; })); box.append(u); }
    },

    // שאלה: קודם מנחשים, ואז מגלים. opts: [טקסט, נכון?, הסבר]
    pick: function (s, box) {
      var w = el('div', 'opts');
      // סדר התשובות קבוע לכל שאלה, אבל לא תלוי בסדר שבו נכתבו
      var h = 0; s.t.split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 9973; });
      var o0 = h % s.opts.length, list = s.opts.slice(o0).concat(s.opts.slice(0, o0));
      if (h % 2) list.reverse();
      list.forEach(function (o) {
        var b = el('button', 'opt', '<span>' + esc(o[0]) + '</span>');
        b.onclick = function () {
          if (b.disabled) return;
          b.disabled = true; b.classList.add(o[1] ? 'ok' : 'no');
          b.innerHTML = ico(o[1] ? 'check' : 'x') + '<span>' + esc(o[0]) + '<small>' + esc(o[2]) + '</small></span>';
          if (o[1]) { [].forEach.call(w.children, function (c) { if (c !== b && !c.disabled) { c.disabled = true; c.classList.add('dim'); } }); ready(); }
          size();
        };
        w.append(b);
      });
      box.append(w);
    },

    // הרכבת פרומפט: parts: [שם החלק, הטקסט]
    build: function (s, box) {
      var w = el('div', 'build'), l = el('div', 'parts'), p = el('div', 'paper'), txt = el('p'), m = el('div', 'meter'), on = {}, last = -1;
      on[0] = true;
      function text() { return s.parts.filter(function (_, i) { return on[i]; }).map(function (x) { return x[1]; }).join(' '); }
      function draw() {
        txt.innerHTML = s.parts.map(function (x, i) { return on[i] ? (i === last ? '<mark>' + esc(x[1]) + '</mark>' : esc(x[1])) : ''; }).filter(Boolean).join(' ');
        [].forEach.call(l.children, function (b, i) { b.setAttribute('aria-pressed', String(!!on[i])); b.querySelector('.i').outerHTML = ico(on[i] ? 'check' : 'plus'); });
        var n = Object.keys(on).filter(function (i) { return on[i]; }).length;
        m.innerHTML = '<span>' + (n === s.parts.length ? (s.full || 'פרומפט מלא') : 'דיוק') + '</span>' + s.parts.map(function (_, i) { return '<i class="' + (i < n ? 'on' : '') + '"></i>'; }).join('');
        if (n === s.parts.length) ready();
        size();
      }
      s.parts.forEach(function (x, i) {
        var b = el('button', 'part', ico('plus') + '<span>' + esc(x[0]) + '</span>');
        b.onclick = function () { if (i === 0) return; on[i] = !on[i]; last = on[i] ? i : -1; draw(); };
        l.append(b);
      });
      p.append(txt, m, copyBtn('העתקת הפרומפט', text)); w.append(l, p); box.append(w); draw();
    },

    // מיון לשתי קבוצות. bins: [א, ב], cards: [טקסט, 0/1, הסבר]
    sort: function (s, box) {
      var w = el('div', 'sort'), c = el('div', 'card'), b = el('div', 'bins'), i = 0, wait = false;
      function draw() {
        wait = false; c.className = 'card'; b.innerHTML = '';
        c.innerHTML = '<span>' + esc(s.cards[i][0]) + '</span>';
        s.bins.forEach(function (n, x) {
          var t = el('button', 'pill', esc(n));
          t.onclick = function () {
            if (wait) return; wait = true;
            var ok = s.cards[i][1] === x, end = i === s.cards.length - 1;
            c.classList.add(ok ? 'ok' : 'no');
            c.innerHTML = '<span>' + esc(s.cards[i][0]) + '</span><small>' + (ok ? '' : esc('דווקא "' + s.bins[s.cards[i][1]] + '". ')) + esc(s.cards[i][2]) + '</small>';
            b.innerHTML = '';
            if (end) { ready(); b.style.display = 'none'; } else { var n2 = el('button', 'pill fill', 'הכרטיס הבא'); n2.style.gridColumn = '1/-1'; n2.onclick = function () { i++; draw(); }; b.append(n2); }
            size();
          };
          b.append(t);
        });
        size();
      }
      w.append(c, b); box.append(w); draw();
    },

    // מסדרים לפי הסדר. items כתובים בסדר הנכון
    order: function (s, box) {
      var ul = el('div', 'slots'), n = 0, mix = s.items.map(function (x, i) { return [x, i]; });
      // סדר מעורבב קבוע לכל אורך, כך שהוא לא ישר ולא הפוך
      var perm = { 3: [1, 2, 0], 4: [2, 0, 3, 1], 5: [2, 4, 1, 0, 3], 6: [3, 1, 5, 0, 4, 2] }[mix.length];
      if (perm) mix = perm.map(function (i) { return mix[i]; }); else mix.push(mix.shift());
      mix.forEach(function (x) {
        var b = el('button', 'opt', '<b>?</b><span>' + esc(x[0]) + '</span>');
        b.onclick = function () {
          if (b.classList.contains('ok')) return;
          if (x[1] === n) {
            n++; b.classList.add('ok'); b.querySelector('b').textContent = n; b.style.order = n - 100;
            if (n === s.items.length) { if (s.end) { var e = el('p', '', esc(s.end)); e.style.order = 200; e.style.margin = '6px 0 0'; ul.append(e); } ready(); size(); }
          } else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
        };
        ul.append(b);
      });
      box.append(ul);
    },

    // כרטיסים שנפתחים. cards: [חזית, גב]
    flip: function (s, box) {
      var w = el('div', 'flips'), n = 0;
      s.cards.forEach(function (x) {
        var b = el('button', 'flip', '<span>' + esc(x[0]) + '</span><span class="more">' + ico('eye') + 'לגלות</span>');
        b.setAttribute('aria-expanded', 'false');
        b.onclick = function () {
          if (b.getAttribute('aria-expanded') === 'true') return;
          b.setAttribute('aria-expanded', 'true'); b.innerHTML = '<span>' + esc(x[0]) + '</span><span class="back">' + esc(x[1]) + '</span>';
          if (++n === s.cards.length) ready(); size();
        };
        w.append(b);
      });
      box.append(w);
    },

    // לפני ואחרי. a,b: [שם, טקסט]
    ab: function (s, box) {
      var bar = el('div', 'ab'), p = el('div', 'paper'), t = el('p'); p.style.minHeight = '150px';
      [s.a, s.b].forEach(function (x, i) {
        var b = el('button', '', esc(x[0]));
        b.onclick = function () { [].forEach.call(bar.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); }); t.innerHTML = esc(x[1]).replace(/\n/g, '<br>'); if (i) ready(); size(); };
        bar.append(b);
      });
      p.append(t); box.append(bar, p); bar.children[0].click();
    },

    // סיום: עושים את זה באמת. list, copy, link: [שם, כתובת]
    end: function (s, box) {
      var ul = el('ul', 'todo');
      s.list.forEach(function (x) {
        var li = el('li'), b = el('button', 'opt', '<span class="box">' + ico('check') + '</span><span>' + esc(x) + '</span>');
        b.setAttribute('aria-pressed', 'false');
        b.onclick = function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); };
        li.append(b); ul.append(li);
      });
      box.append(ul);
      if (s.copy) box.append(el('pre', '', esc(s.copy)));
      var r = el('div', 'row');
      if (s.link) { var a = el('a', 'pill fill', ico('out') + esc(s.link[0])); a.href = s.link[1]; a.target = '_blank'; a.rel = 'noopener'; r.append(a); }
      if (s.copy) r.append(copyBtn('העתקת הפרומפט', function () { return s.copy; }));
      var again = el('button', 'pill', ico('again') + 'מההתחלה'); again.onclick = function () { go(0); }; r.append(again);
      box.append(r);
    }
  };

  function ready() { var n = document.getElementById('next'); if (n) n.classList.add('fill'); }
  function size() { if (EMBED && window.parent !== window) window.parent.postMessage({ cptGuide: id, height: Math.ceil(app.getBoundingClientRect().height) + 2, step: k + 1, of: G ? G.steps.length : 0 }, '*'); }

  function go(n) {
    k = Math.max(0, Math.min(G.steps.length - 1, n)); seen[k] = 1;
    var s = G.steps[k], box = el('section'), bar = el('div', 'bar', '<span class="name">' + esc(G.title) + '</span>'), dots = el('div', 'dots');
    G.steps.forEach(function (x, i) {
      var d = el('button', seen[i] ? 'was' : ''); d.setAttribute('aria-label', 'צעד ' + (i + 1) + ': ' + x.t); d.title = x.t;
      d.setAttribute('aria-current', String(i === k)); d.onclick = function () { go(i); }; dots.append(d);
    });
    bar.append(dots);
    var head = el('div', 'head', '<h1>' + esc(s.t) + '</h1>' + (s.p ? '<p>' + esc(s.p) + '</p>' : '')); head.setAttribute('aria-live', 'polite');
    var ctl = el('div', 'ctl'), a = el('button', 'pill', ico('prev') + 'הקודם'), b = el('button', 'pill' + (s.k === 'shot' ? ' fill' : ''), 'הבא' + ico('next'));
    b.id = 'next'; a.disabled = !k; a.onclick = function () { go(k - 1); }; b.onclick = function () { go(k + 1); }; b.hidden = k === G.steps.length - 1;
    ctl.append(a, b);
    app.replaceChildren(bar, head, box, ctl);
    T[s.k](s, box); if (s._fit) s._fit();
    if (!EMBED) history.replaceState(null, '', '#' + (k + 1));
    var nx = G.steps[k + 1]; if (nx && nx.img) new Image().src = 'img/' + nx.img + '.webp';
    size();
  }

  function library() {
    document.title = 'מדריכים אינטראקטיביים | קורס הבינה';
    app.append(el('div', 'head', '<h1>מדריכים אינטראקטיביים</h1><p>קצרים ולחיצים, אחד לכל כלי. בסוף כל מדריך עושים את זה באמת.</p>'));
    var by = {}; Object.keys(GUIDES).forEach(function (g) { (by[GUIDES[g].unit] = by[GUIDES[g].unit] || []).push(g); });
    Object.keys(by).forEach(function (u) {
      app.append(el('h2', '', 'יחידה ' + u)); var l = el('div', 'lib');
      by[u].forEach(function (g) { var a = el('a', '', esc(GUIDES[g].title) + '<small>' + GUIDES[g].steps.length + ' צעדים</small>'); a.href = '?g=' + g; l.append(a); });
      app.append(l);
    });
  }

  document.getElementById('fb').href = 'mailto:chepti@gmail.com?subject=' + encodeURIComponent('משוב: מדריך אינטראקטיבי' + (G ? ', ' + G.title : ''));
  if (!G) { library(); return; }
  document.title = G.title + ' | מדריך אינטראקטיבי';
  addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(k + 1); if (e.key === 'ArrowRight') go(k - 1); });
  var fit = function () { var s = G.steps[k]; if (s._fit) s._fit(); size(); };
  addEventListener('resize', fit); addEventListener('load', fit); if (document.fonts) document.fonts.ready.then(size);
  if (window.ResizeObserver) new ResizeObserver(size).observe(app);
  go((parseInt(location.hash.slice(1), 10) || 1) - 1);

  // בדיקה בקונסול: await audit(). לוחץ על הכול ומחזיר תקלות (ריק = תקין)
  window.audit = async function () {
    var bad = [], nap = function (t) { return new Promise(function (r) { setTimeout(r, t || 15); }); };
    for (var n = 0; n < G.steps.length; n++) {
      go(n); await nap(); var s = G.steps[n];
      if (s.img) {
        if (!SHOTS[s.img]) { bad.push([id, n + 1, 'אין צילום ' + s.img]); continue; }
        try { await app.querySelector('.shot img').decode(); } catch (e) { bad.push([id, n + 1, 'תמונה לא נטענה']); }
        var h = app.querySelector('.hot');
        if (h) { var a = h.getBoundingClientRect(), f = app.querySelector('.shot').getBoundingClientRect(); if (a.left < f.left - 2 || a.right > f.right + 2 || a.top < f.top - 2 || a.bottom > f.bottom + 2) bad.push([id, n + 1, 'סימון מחוץ למסך']); h.click(); if (n < G.steps.length - 1 && k !== n + 1) bad.push([id, n + 1, 'לחיצה לא מקדמת']); go(n); }
      }
      for (var r = 0; r < 14; r++) { var b = app.querySelector('section button:not([disabled]):not(.hot):not(.ok):not([aria-expanded=true])'); if (!b || /^(shot|end|build|ab)$/.test(s.k)) break; [].slice.call(app.querySelectorAll('section button:not([disabled])')).forEach(function (x) { if (x.isConnected) x.click(); }); await nap(4); }
      if (s.k === 'build') { [].slice.call(app.querySelectorAll('.part[aria-pressed=false]')).forEach(function (x) { x.click(); }); }
      if (s.k === 'ab') app.querySelectorAll('.ab button')[1].click();
      if (!/^(shot|end)$/.test(s.k) && !document.getElementById('next').classList.contains('fill') && n < G.steps.length - 1) bad.push([id, n + 1, s.k + ' לא נפתר']);
      if (document.documentElement.scrollWidth > innerWidth + 1) bad.push([id, n + 1, 'גלישה לרוחב']);
    }
    go(0); return bad;
  };
})();
