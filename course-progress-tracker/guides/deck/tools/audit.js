// להריץ בקונסולה של כל מדריך: await audit([690,350]). עובר על כל המסכים, לוחץ על הכול, ומחזיר ליקויים
window.audit = async (widths = [690, 350], guides = ['canvas', 'image', 'notebook']) => {
  const bad = [], wait = ms => new Promise(r => setTimeout(r, ms));
  await Promise.all(guides.flatMap(g => widths.map(async w => {
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:700px;opacity:0;pointer-events:none`; f.src = `index.html?embed=1&g=${g}&a=${Math.random()}`; document.body.append(f);
    await new Promise(r => f.onload = r); await f.contentDocument.fonts.ready; const W = f.contentWindow, D = f.contentDocument, st = D.getElementById('stage');
    D.head.insertAdjacentHTML('beforeend', '<style>*{animation:none!important;transition:none!important}</style>'); W.onerror = m => bad.push([g, w, 'JS', m]);
    const look = n => {
      const S = st.getBoundingClientRect(), at = W.location.hash;
      D.querySelectorAll('.go,.back,.chip,.part,h1,h2,p,.q,.sheet,.panel,.game,.card,.ghost,.say').forEach(e => {
        const r = e.getBoundingClientRect(); if (!r.width || e.closest('.off')) return;
        if (r.left < S.left - 1 || r.right > S.right + 1 || r.top < S.top - 1 || r.bottom > S.bottom + 1) bad.push([g, w, at, n, 'חורג', e.className || e.tagName, Math.round(r.bottom - S.bottom)]);
        if (e.scrollWidth > e.clientWidth + 2 && !e.matches('.card,.game,.panel')) bad.push([g, w, at, n, 'גלישה', e.className || e.tagName]);
      });
      const nx = D.querySelector('.go'), hit = nx && (r => D.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))(nx.getBoundingClientRect());
      if (!hit || !nx.contains(hit)) bad.push([g, w, at, n, 'כפתור מוסתר']);
      D.querySelectorAll('img').forEach(i => i.complete && !i.naturalWidth && bad.push([g, w, at, 'תמונה חסרה', i.src]));
      const grid = D.querySelector('.grid'); if (grid && grid.scrollHeight > grid.clientHeight + 2) bad.push([g, w, at, n, 'רשת גולשת', grid.scrollHeight - grid.clientHeight]);
      const ring = D.querySelector('.ring'); if (ring) { const r = ring.getBoundingClientRect(), b = D.querySelector('.shot').getBoundingClientRect(); if (r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > b.bottom) bad.push([g, w, at, 'סימון חורג']); }
    };
    let last = '';
    for (let i = 0; i < 30; i++) {
      await wait(420); look('');
      for (const c of [...D.querySelectorAll('.chip,button.part,[data-t]')]) { c.click(); await wait(120); look(c.textContent.trim() || c.dataset.t); }
      if (W.location.hash === last) break; last = W.location.hash; W.go(1);
    }
    f.remove();
  })));
  return bad;
};
