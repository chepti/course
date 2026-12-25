// בונה את guides.js ואת map.json מתוך content/*.js, ואת shots.js מתוך img/*.webp. הרצה: node build.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)), rd = f => fs.readFileSync(path.join(D, f), 'utf8');
const files = fs.readdirSync(D + '/content').filter(f => /^u\d+\.js$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
const src = ['shared.js', ...files].map(f => rd('content/' + f)).join('\n');
const G = new Function(src + '\nreturn GUIDES;')();

const shots = {};
for (const f of fs.readdirSync(D + '/img').filter(f => f.endsWith('.webp')).sort()) {
  const b = fs.readFileSync(D + '/img/' + f), t = b.toString('latin1', 12, 16);
  shots[f.slice(0, -5)] = t === 'VP8X' ? { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) } : { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}

const bad = [], map = {}, kinds = ['shot', 'pick', 'build', 'sort', 'order', 'flip', 'ab', 'end'];
for (const [id, g] of Object.entries(G)) {
  if (!/^[a-z0-9-]+$/.test(id) || !g.title || !g.unit) bad.push(id + ': מזהה, כותרת או יחידה');
  for (const k of g.on || []) { if (map[k]) bad.push(`${id}: ${k} כבר שייך ל-${map[k].id}`); map[k] = { id, title: g.title, steps: g.steps.length }; }
  if (g.steps.at(-1).k !== 'end') bad.push(id + ': הצעד האחרון צריך להיות end');
  g.steps.forEach((s, i) => {
    const at = `${id} ${i + 1}`;
    if (!kinds.includes(s.k)) bad.push(at + ': סוג לא מוכר ' + s.k);
    if (!s.t) bad.push(at + ': אין כותרת');
    if (s.k === 'shot') {
      const m = shots[s.img]; if (!m) { bad.push(at + ': אין צילום ' + s.img); return; }
      const v = s.view || [0, 0, m.w, m.h];
      if (v[2] > m.w || v[3] > m.h) bad.push(at + ': view חורג');
      if (s.hot && (s.hot[0] - s.hot[2] / 2 < v[0] || s.hot[0] + s.hot[2] / 2 > v[2] || s.hot[1] - s.hot[3] / 2 < v[1] || s.hot[1] + s.hot[3] / 2 > v[3])) bad.push(at + ': סימון מחוץ ל-view');
    }
    if (s.k === 'pick' && s.opts.filter(o => o[1]).length !== 1) bad.push(at + ': צריך תשובה נכונה אחת');
  });
}
if (/\p{Extended_Pictographic}/u.test(src)) bad.push('יש אימוג\'י');
if (/[\u2013\u2014]/.test(src)) bad.push('יש קו מפריד ארוך');
// מדריכים בעיצוב החדש (deck/) מחליפים את הישנים באותם פריטים
const D2 = new Function(rd('deck/content.js') + '\nreturn GUIDES;')();
for (const [id, g] of Object.entries(D2)) for (const k of g.on) map[k] = { id, title: g.title, steps: g.scenes.length, dir: 'deck/' };
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
fs.writeFileSync(D + '/guides.js', '/* נבנה אוטומטית. עורכים ב-content/ ומריצים node build.mjs */\n' + src);
fs.writeFileSync(D + '/shots.js', 'const SHOTS = ' + JSON.stringify(shots) + ';\n');
fs.writeFileSync(D + '/map.json', JSON.stringify(map));
// גרסה אוטומטית לקבצים, כדי שהדפדפן לא יציג תוכן ישן
const v = crypto.createHash('md5').update(rd('guides.js') + rd('shots.js') + rd('engine.js') + rd('style.css')).digest('hex').slice(0, 8);
fs.writeFileSync(D + '/index.html', rd('index.html').replace(/\?v=\w+/g, '?v=' + v));
const v2 = crypto.createHash('md5').update(rd('deck/content.js') + rd('deck/app.js') + rd('deck/style.css')).digest('hex').slice(0, 8);
fs.writeFileSync(D + '/deck/index.html', rd('deck/index.html').replace(/\?v=\w+/g, '?v=' + v2));
console.log(`${Object.keys(G).length} מדריכים, ${Object.values(G).reduce((n, g) => n + g.steps.length, 0)} צעדים, ${Object.keys(map).length} שיוכים`);
