const q = new URLSearchParams(location.search), $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const id = GUIDES[q.get('g')] ? q.get('g') : 'canvas', G = GUIDES[id], stage = $('#stage'), RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const P = {
  left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', out: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  drag: '<path d="m18 8 4 4-4 4"/><path d="M2 12h20"/><path d="m6 8-4 4 4 4"/>', redo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`, src = n => `img/${n}.webp`, esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let at = 0, sub = 0, clean = null;

['--bg', '--deep', '--hi', '--ink'].forEach((v, i) => document.documentElement.style.setProperty(v, G.color[i]));
$('meta[name=theme-color]').content = G.color[0];
document.title = G.title + ' | קורס הבינה';
if (q.get('embed')) document.body.classList.add('embed');
$('#fb').href = 'mailto:chepti@gmail.com?subject=' + encodeURIComponent('משוב על מדריך: ' + G.title);

const nav = (label = 'הלאה') => `<div class="nav">${at || sub ? `<button class="back" data-go="-1" aria-label="אחורה">${ic('right')}</button>` : ''}<button class="go" data-go="1">${label}${ic('left')}</button></div>`;
function rail() {
  return '<div class="rail" aria-hidden="true">' + G.scenes.map((s, i) => { const n = (s.steps || [1]).length; return `<i style="--f:${i < at ? 100 : i > at ? 0 : (sub + 1) / n * 100}%"></i>`; }).join('') + '</div>';
}
function show(back) {
  if (clean) { clean(); clean = null; }
  const s = G.scenes[at];
  sub = back && s.steps ? s.steps.length - 1 : 0;
  stage.innerHTML = `<div class="scene s-${s.k}"></div>${rail()}`;
  SC[s.k]($('.scene', stage), s);
  tell();
}
function tell() {
  const s = G.scenes[at]; history.replaceState(null, '', '#' + (at + 1) + (s.steps ? '/' + (sub + 1) : ''));
  $$('.rail i').forEach((e, i) => e.style.setProperty('--f', (i < at ? 100 : i > at ? 0 : (sub + 1) / (s.steps || [1]).length * 100) + '%'));
  if (parent !== window) parent.postMessage({ cptGuide: id, height: stage.offsetHeight, step: at + 1, of: G.scenes.length }, '*');
}
function go(d) {
  const s = G.scenes[at];
  if (s.steps && s.steps[sub + d]) { sub += d; $('.scene', stage).step(); tell(); return; }
  if (!G.scenes[at + d]) return;
  at += d; show(d < 0); stage.focus({ preventScroll: true });
}

const SC = {
  cover(el, s) {
    el.style.setProperty('--img', `url(${src(s.img)})`);
    el.innerHTML = `<div class="txt"><h1>${s.t}</h1><p>${s.p}</p>${nav('מתחילים')}</div>`;
  },

  walk(el, s) {
    el.innerHTML = `<div class="shot"></div><div class="cap" aria-live="polite"></div>`;
    const box = $('.shot', el), cap = $('.cap', el); let cur = '';
    const place = () => {
      const st = s.steps[sub], W = box.clientWidth, H = box.clientHeight, k = Math.max(W / 1512, H / 755), f = st.focus || st.hot || [756, 378];
      const x = Math.min(0, Math.max(W - 1512 * k, W / 2 - f[0] * k)), y = Math.min(0, Math.max(H - 755 * k, H / 2 - f[1] * k));
      $$('.lay', box).forEach(l => { if (l.dataset.i === st.img) l.style.cssText = `width:${1512 * k}px;left:${x}px;top:${y}px`; });
      const r = $('.ring', box);
      if (r && st.hot) { const [hx, hy, w, h] = st.hot, l = Math.max(6, x + (hx - w / 2) * k), rt = Math.min(W - 6, x + (hx + w / 2) * k); r.style.cssText = `left:${l}px;top:${y + (hy - h / 2) * k}px;width:${rt - l}px;height:${h * k}px;border-radius:${Math.min(h * k / 2, 26)}px`; }
    };
    el.step = () => {
      const st = s.steps[sub];
      if (cur !== st.img) {
        const old = $$('.lay', box), im = new Image(); im.className = 'lay'; im.dataset.i = st.img; im.alt = 'צילום מסך: ' + st.t; im.src = src(st.img); box.prepend(im); cur = st.img;
        const drop = () => { old.forEach(o => o.style.opacity = 0); setTimeout(() => old.forEach(o => o.remove()), 380); }; im.complete ? drop() : im.onload = drop;
      }
      $('.say', box)?.remove();
      let r = $('.ring', box); const want = !st.hot ? '' : st.look ? 'DIV' : 'BUTTON';
      if (r && r.tagName !== want) { r.remove(); r = null; }
      if (!r && want) { r = document.createElement(want); r.className = 'ring' + (st.look ? ' look' : ''); if (!st.look) { r.dataset.go = 1; } box.append(r); }
      if (r && !st.look) r.setAttribute('aria-label', st.t);
      if (st.say) box.insertAdjacentHTML('beforeend', `<div class="say">${esc(st.say)}<div><button data-go="1" aria-label="שליחה">${ic('up')}</button></div></div>`);
      cap.innerHTML = `<span class="num">${sub + 1}</span><div class="w"><h2>${st.t}</h2><p>${st.p}</p></div>${nav()}`;
      place();
      const nx = s.steps[sub + 1]; if (nx) new Image().src = src(nx.img);
    };
    el.step(); addEventListener('resize', place); clean = () => removeEventListener('resize', place);
  },

  // הבקשה מתארכת והתמונה משתנה
  reveal(el) {
    const parts = [['שועל.', '', '#6b7280'], ['שועל חולות קטן עם אוזניים גדולות, יושב על דיונה במדבר בלילה מלא כוכבים.', 'מה רואים', '#b5521b'], ['סגנון גזרי נייר בשכבות, בכחול עמוק וכתום.', 'סגנון', '#2456a6'], ['השועל בצד שמאל, והחצי הימני שמיים ריקים.', 'מקום לכותרת', '#0f766e']];
    let n = 0;
    el.classList.add('dark');
    el.innerHTML = parts.map((p, i) => `<div class="pic ${i ? 'off' : ''}" style="background-image:url(${src('fox-' + (i + 1))});--pos:${innerWidth < 641 ? [70, 60, 66, 6][i] : [66, 58, 62, 30][i]}% 30%"></div>`).join('') +
      `<h2 class="lesson off">חיות המדבר</h2><div class="ask"><div class="q" aria-live="polite"></div><div class="row">${parts.slice(1).map((p, i) => `<button class="chip" style="--c:${p[2]}" data-n="${i + 1}" aria-pressed="false">${ic('plus')}${p[1]}</button>`).join('')}${nav()}</div></div>`;
    const draw = add => {
      $$('.pic', el).forEach((p, i) => p.classList.toggle('off', i > n));
      $('.lesson', el).classList.toggle('off', n < 3);
      $$('.chip', el).forEach(c => c.setAttribute('aria-pressed', c.dataset.n <= n));
      $('.q', el).innerHTML = parts.slice(n ? 1 : 0, n + 1).map((p, i, a) => `<b style="--c:${p[2]}" class="${add && i === a.length - 1 ? 'new' : ''}">${p[0]}</b>`).join(' ');
    };
    el.onclick = e => { const c = e.target.closest('.chip'); if (!c) return; const v = +c.dataset.n, add = v > n; n = add ? v : v - 1; draw(add); };
    draw();
  },

  compare(el, s) {
    const s0 = innerWidth < 641 ? 62 : 78;
    el.classList.add('dark');
    el.innerHTML = `<div class="cmp" style="--x:${s0}%"><div class="pic" style="background-image:url(${src(s.a)})"></div><div class="pic top" style="background-image:url(${src(s.b)})"></div><input type="range" min="4" max="96" value="${s0}" aria-label="לפני ואחרי"><div class="bar"><b>${ic('drag')}</b></div></div>
      <div class="ask"><div class="q" style="min-height:0">${s.say}</div><div class="row"><span>רק הירח נוסף. כל השאר נשאר במקום.</span>${nav()}</div></div>`;
    const c = $('.cmp', el), r = $('input', el), fit = () => { const w = innerWidth < 641; $$('.pic', c).forEach(p => p.style.setProperty('--pos', w ? '97% 0' : '50% 30%')); };
    let hand = false; r.oninput = () => { hand = true; c.style.setProperty('--x', r.value + '%'); }; fit();
    if (!RM) { const t0 = performance.now(), run = t => { if (hand || !c.isConnected) return; const p = Math.min(1, (t - t0) / 2200), v = s0 - 26 * Math.sin(p * Math.PI) ** 2; r.value = v; c.style.setProperty('--x', v + '%'); if (p < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }
  },

  // משחק זיכרון שמשתנה לפי חלקי הבקשה
  game(el) {
    const parts = { topic: 'לכיתה ד, על בעלי חיים ובתי הגידול שלהם', pairs: '6 זוגות', he: 'בעברית, מימין לשמאל', color: 'בעיצוב צבעוני', why: 'ואחרי כל זוג, משפט הסבר' };
    const data = [['אריה', 'סוואנה', 'Lion', 'Savanna', 'צבע הפרווה מסתיר את האריה בין העשבים היבשים.'], ['גמל', 'מדבר', 'Camel', 'Desert', 'כפות רגליים רחבות לא שוקעות בחול.'], ['דולפין', 'ים', 'Dolphin', 'Ocean', 'גוף חלק וסנפירים מאפשרים שחייה מהירה.'], ['דוב קוטב', 'קרח', 'Polar bear', 'Ice', 'פרווה עבה ושכבת שומן שומרות על החום.'], ['קוף', 'ג\'ונגל', 'Monkey', 'Jungle', 'ידיים ארוכות עוזרות לעבור מענף לענף.'], ['צפרדע', 'ביצה', 'Frog', 'Pond', 'העור שלה צריך להישאר לח.']];
    const on = {}; let open = [], done = 0, timer;
    el.innerHTML = `<div class="lab"><div class="side"><h2>כל מילה משנה את המשחק</h2><div class="parts"><div class="part fix">צרו משחק זיכרון</div>${Object.entries(parts).map(([k, v]) => `<button class="part" data-k="${k}" aria-pressed="false">${ic('plus')}<span>${v}</span></button>`).join('')}</div>${nav()}</div><div class="game"></div></div>`;
    const box = $('.game', el);
    const deal = () => {
      clearTimeout(timer); open = []; done = 0;
      const n = on.pairs ? 6 : 2, cards = [];
      for (let i = 0; i < n; i++) for (const s of [0, 1]) cards.push([i, s]);
      const order = n === 6 ? [0, 5, 8, 3, 6, 9, 1, 10, 4, 7, 2, 11] : [0, 3, 1, 2], L = on.he ? 0 : 2;
      box.className = 'game' + (on.color ? ' color' : ''); box.dir = on.he ? 'rtl' : 'ltr';
      box.innerHTML = `<div class="gh"><span>${on.topic ? (on.he ? 'מי גר איפה?' : 'Who lives where?') : (on.he ? 'משחק זיכרון' : 'Memory game')}</span><span class="sc"></span></div><div class="grid ${n === 2 ? 'two' : ''}">` + order.map(o => cards[o]).map(([i, s]) =>
        `<button class="card up" data-i="${i}" aria-label="${on.he ? 'קלף' : 'Card'}"><span><em class="b"></em>${on.topic ? `<em class="f art" style="background-image:url(${src((s ? 'home-' : 'animal-') + (i + 1))})"><u>${data[i][L + s]}</u></em>` : `<em class="f">${on.he ? 'קלף' : 'Card'} ${i + 1}</em>`}</span></button>`).join('') + `</div><div class="tip" aria-live="polite"></div>`;
      score(); $('.tip', box).textContent = on.he ? 'מציצים, ואז משחקים.' : 'Take a look, then play.';
      timer = setTimeout(() => $$('.card', box).forEach(c => c.classList.remove('up')), 2600);
    };
    const score = () => $('.sc', box).textContent = `${done} / ${on.pairs ? 6 : 2}`;
    el.onclick = e => {
      const p = e.target.closest('button.part'), c = e.target.closest('.card');
      if (p) { const k = p.dataset.k; on[k] = !on[k]; p.setAttribute('aria-pressed', on[k]); deal(); }
      if (c && !c.classList.contains('up') && open.length < 2) {
        clearTimeout(timer); c.classList.add('up'); open.push(c); if (open.length < 2) return;
        const [a, b] = open;
        if (a.dataset.i === b.dataset.i) { [a, b].forEach(x => x.classList.add('ok')); open = []; done++; score(); $('.tip', box).textContent = on.why && on.topic ? data[a.dataset.i][4] : on.he ? 'זוג!' : 'Match!'; }
        else setTimeout(() => { [a, b].forEach(x => x.classList.remove('up')); open = []; }, 950);
      }
    };
    clean = () => clearTimeout(timer); deal();
  },

  studio(el) {
    const T = { slides: ['מצגת', 'שישה שקפים, ובכל אחד רעיון אחד מתוך הקטע.', 212, 159], info: ['אינפוגרפיקה', 'הנתונים הפכו לתרשים, והניסוי לשלושה שלבים.', 212, 547], mind: ['מפת חשיבה', 'שלושה ענפים. לחיצה על חץ פותחת את הפירוט.', 212, 288], quiz: ['בוחן', 'עשר שאלות עם הסברים. כדאי לעבור עליהן לפני הכיתה.', 558, 547] };
    el.innerHTML = `<div class="studio"><div class="out"><div class="hold">לוחצים על אחד הכפתורים המסומנים</div></div><div class="panel"><div class="in"><img src="${src('n-studio')}" alt="צילום מסך של הסטודיו במחברת">${Object.entries(T).map(([k, v]) => `<button data-t="${k}" aria-label="${v[0]}" aria-pressed="false" style="left:${(v[2] - 168) / 7.44}%;top:${(v[3] - 58) / 7.56}%;width:${336 / 7.44}%;height:${116 / 7.56}%"></button>`).join('')}</div></div><div class="cap" aria-live="polite"><div class="w"><h2>הסטודיו</h2><p>זה המסך האמיתי. מה שייפתח הוא מה שהמחברת יצרה.</p></div>${nav()}</div></div>`;
    ['slide-1', 'slide-2', 'slide-3', 'infographic', 'mindmap', 'quiz'].forEach(n => new Image().src = src(n));
    el.onclick = e => {
      const b = e.target.closest('[data-t]'); if (!b) return; const k = b.dataset.t;
      $$('[data-t]', el).forEach(x => x.setAttribute('aria-pressed', x === b));
      $('.out', el).innerHTML = k === 'slides' ? `<div class="fan">${[1, 2, 3].map(i => `<img src="${src('slide-' + i)}" alt="שקף מתוך המצגת">`).join('')}</div>` : `<img src="${src({ info: 'infographic', mind: 'mindmap', quiz: 'quiz' }[k])}" alt="${T[k][0]}">`;
      $('.cap .w', el).innerHTML = `<h2>${T[k][0]}</h2><p>${T[k][1]}</p>`;
    };
  },

  spot(el) {
    el.innerHTML = `<div class="zoom"><img src="${src('slide-4')}" alt="שקף שבו המילה דרוש מופיעה פעמיים ברצף"><svg viewBox="0 0 1019 573" preserveAspectRatio="xMaxYMid slice" fill="none" stroke="#ff5a1f" stroke-width="5" stroke-linecap="round"><ellipse cx="727" cy="389" rx="32" ry="19" transform="rotate(-4 727 389)"/><ellipse cx="914" cy="420" rx="33" ry="19" transform="rotate(-4 914 420)"/></svg></div><div class="cap"><div class="w"><h2>קוראים לפני שמקרינים</h2><p>המצגת מוכנה, ובשקף הזה "דרוש" מופיעה פעמיים. מתקנים בעיפרון שמעל המצגת, או מעלים לקנבה ומוחקים במחק הקסם.</p></div>${nav()}</div>`;
    const im = $('img', el); im.style.objectPosition = '100% 50%';
  },

  // שתי תוצאות אמיתיות, ומחליפים ביניהן
  versus(el, s) {
    el.innerHTML = `<h2>${s.t}</h2><div class="tabs">${s.tabs.map((t, i) => `<button data-t="${i}">${esc(t.l)}</button>`).join('')}</div><div class="frame"><img alt=""></div><div class="foot"><p aria-live="polite"></p>${nav()}</div>`;
    const pick = i => { const t = s.tabs[i], im = $('img', el); im.src = src(t.img); im.alt = 'צילום מסך: ' + t.l; $('p', el).textContent = t.p; $('.frame', el).scrollLeft = 0; $$('[data-t]', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === i)); };
    s.tabs.forEach(t => new Image().src = src(t.img));
    el.onclick = e => { const b = e.target.closest('[data-t]'); if (b) pick(+b.dataset.t); };
    pick(0);
  },

  take(el, s) {
    el.style.setProperty('--img', `url(${src(G.scenes[0].img)})`);
    const seg = s.text.split(/(\{[^}]+\})/);
    el.innerHTML = `<h2>${s.t}</h2><div class="sheet">${seg.map(x => { const m = x.match(/^\{(.+)\}$/); return m ? `<input placeholder="${esc(m[1])}" aria-label="במקום: ${esc(m[1])}">` : esc(x); }).join('')}</div>
      <div class="row"><button class="go" data-copy>${ic('copy')}<span>העתקה</span></button><a class="ghost" href="${s.link[1]}" target="_blank" rel="noopener">${s.link[0]}${ic('out')}</a><div class="nav"><button class="back" data-go="-1" aria-label="אחורה">${ic('right')}</button></div></div>`;
    const pen = document.createElement('canvas').getContext('2d'), fit = i => { const c = getComputedStyle(i); pen.font = `700 ${c.fontSize} Assistant`; i.style.width = Math.ceil(pen.measureText(i.value || i.placeholder).width) + 22 + 'px'; };
    $$('input', el).forEach(i => { fit(i); i.oninput = () => fit(i); }); document.fonts.ready.then(() => $$('input', el).forEach(fit));
    $('[data-copy]', el).onclick = async e => {
      const b = e.currentTarget; let i = 0; const ins = $$('input', el), text = seg.map(x => /^\{/.test(x) ? (ins[i].value.trim() || ins[i].placeholder) + (i++, '') : x).join('');
      try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
      b.innerHTML = ic('check') + '<span>הועתק</span>'; setTimeout(() => b.isConnected && (b.innerHTML = ic('copy') + '<span>העתקה</span>'), 1800);
    };
  }
};
stage.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowLeft') go(1); if (e.key === 'ArrowRight') go(-1); });
addEventListener('resize', tell);
const h = location.hash.match(/^#(\d+)/); if (h && G.scenes[h[1] - 1]) at = h[1] - 1;
show();
