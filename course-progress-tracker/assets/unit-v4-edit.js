/**
 * Front-end editing for the v4 item structure (admins only).
 *
 * "מצב עריכה" (in the admin strip) shows an edit bar on every page:
 *   item    - edit (title + rich content), new item, move, delete
 *   group   - edit (title, completion rule, preface), new item, move, delete
 *   chapter - edit (title, preface), new sub-chapter, move, delete, new chapter
 * Every action saves over AJAX (cpt_v4_edit) and the page re-renders from the
 * server's answer, so what you see is what was saved.
 */
(function () {
    'use strict';
    var App = window.cptV4App;
    if (!App || !App.config.isAdmin) { return; }
    var C = App.config, icon = App.icon, esc = App.esc;
    var EDITOR_ID = 'cu4-editor';

    var EXTRA = {
        pencil: '<path d="M12 20h9"/><path d="M16.4 3.6a2 2 0 0 1 2.8 2.8L7.5 18.2 4 19l.8-3.5Z"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        up: '<path d="m18 15-6-6-6 6"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
        settings: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h10M18 18h2"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>'
    };
    function ic(name) {
        return '<svg class="cu4-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + EXTRA[name] + '</svg>';
    }
    function btn(op, id, label, icn, cls, tip) {
        return '<button type="button" class="cu4-pill ' + (cls || 'cu4-pill-ghost') + '" data-edit="' + op + '" data-id="' + esc(id) + '"' +
               (tip ? ' data-tip="' + esc(tip) + '"' : '') + '>' + ic(icn) + (label ? '<span>' + label + '</span>' : '') + '</button>';
    }

    function toolbar(route) {
        if (!route || route.type === 'notes') { return ''; }
        var X = App.lookup(), h = '<div class="cu4-editbar">';
        if (route.type === 'i') {
            var it = X.items[route.id];
            h += '<span class="cu4-editbar-label">פריט</span>' +
                 btn('item_edit', it.id, 'עריכת הפריט', 'pencil', 'cu4-pill-solid') +
                 btn('group_additem', it.group.id, 'פריט חדש', 'plus') +
                 btn('item_up', it.id, '', 'up', '', 'הזזה למעלה ברשימה') +
                 btn('item_down', it.id, '', 'down', '', 'הזזה למטה ברשימה') +
                 btn('item_delete', it.id, 'מחיקה', 'trash', 'cu4-pill-danger') +
                 btn('group_edit', it.group.id, 'הגדרות תת-הפרק', 'settings', '', 'שם תת-הפרק, כלל ההשלמה והפתיח') +
                 btn('chapter_addgroup', it.group.chapter.id, 'תת-פרק חדש', 'plus', '', 'תת-פרק חדש בפרק "' + it.group.chapter.title + '"') +
                 btn('chapter_edit', it.group.chapter.id, 'הגדרות הפרק', 'settings', '', 'שם הפרק והפתיח שלו') +
                 btn('chapter_add', '', 'פרק חדש', 'plus');
        } else if (route.type === 'g') {
            var g = X.groups[route.id];
            h += '<span class="cu4-editbar-label">תת-פרק</span>' +
                 btn('group_edit', g.id, 'עריכת תת-הפרק', 'pencil', 'cu4-pill-solid', 'שם, כלל ההשלמה ופתיח') +
                 btn('group_additem', g.id, 'פריט חדש', 'plus') +
                 btn('group_up', g.id, '', 'up', '', 'הזזה למעלה') +
                 btn('group_down', g.id, '', 'down', '', 'הזזה למטה') +
                 btn('group_delete', g.id, 'מחיקה', 'trash', 'cu4-pill-danger', 'אפשר למחוק רק תת-פרק ריק');
        } else {
            var ch = X.chapters[route.id];
            h += '<span class="cu4-editbar-label">פרק</span>' +
                 btn('chapter_edit', ch.id, 'עריכת הפרק', 'pencil', 'cu4-pill-solid', 'שם הפרק והפתיח') +
                 btn('chapter_addgroup', ch.id, 'תת-פרק חדש', 'plus') +
                 btn('chapter_up', ch.id, '', 'up', '', 'הזזה למעלה') +
                 btn('chapter_down', ch.id, '', 'down', '', 'הזזה למטה') +
                 btn('chapter_delete', ch.id, 'מחיקה', 'trash', 'cu4-pill-danger', 'אפשר למחוק רק פרק ריק') +
                 btn('chapter_add', '', 'פרק חדש', 'plus') +
                 btn('unit_edit', '', 'הגדרות היחידה', 'settings', '', 'כותרת התפריט וקישור לסרטונים לחסומים');
        }
        return h + '</div>';
    }

    function send(fields) {
        fields.nonce = C.nonce;
        fields.slug = C.slug;
        return App.ajax('cpt_v4_edit', fields).then(function (res) {
            if (res && res.success) {
                App.replaceUnit(res.data.unit, res.data.focus);
                return true;
            }
            return App.dialog({ title: 'הפעולה נכשלה', text: res && res.data && res.data.message ? res.data.message : 'שגיאה', ok: 'הבנתי', noCancel: true }).then(function () { return false; });
        }).catch(function () {
            return App.dialog({ title: 'שגיאת רשת', text: 'השינוי לא נשמר. אפשר לנסות שוב.', ok: 'הבנתי', noCancel: true }).then(function () { return false; });
        });
    }

    // ---------------------------------------------------------------- rich editor: components instead of [tokens]
    //
    // Stored content keeps the existing tokens ([video: ..], [prompt]..[/prompt],
    // [canva: ..], [done-button: ..]) so nothing else changes - but the author
    // never types them: in the editor they are shown as blocks, added with the
    // toolbar buttons and changed with a double click.

    var RX = {
        video: /(?:<p>\s*)?\[video:\s*([^\]\|]+?)\s*(?:\|\s*([^\]]*?))?\s*\](?:\s*<\/p>)?/g,
        canva: /(?:<p>\s*)?\[canva:\s*([^\]\s]+)\s*\](?:\s*<\/p>)?/g,
        done: /(?:<p>\s*)?\[done-button:\s*([^\]]+?)\s*\](?:\s*<\/p>)?/g,
        prompt: /(?:<p>\s*)?\[prompt\]([\s\S]*?)\[\/prompt\](?:\s*<\/p>)?/g
    };
    var PH_ICON = {
        video: '<polygon points="6 3 20 12 6 21 6 3"/>',
        prompt: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
        canva: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
        done: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
        button: '<rect x="2" y="8" width="20" height="8" rx="4"/><path d="M8 12h8"/>'
    };
    var CONTENT_CSS =
        'body{direction:rtl;font-family:Rubik,Arial,sans-serif;font-size:16px;line-height:1.6}' +
        '.cu4-ph{display:flex;align-items:center;gap:12px;margin:14px 0;padding:12px 16px;border-radius:14px;background:#eef7f7;border:1.5px dashed #2a8c8c;cursor:pointer;user-select:none}' +
        '.cu4-ph img{width:96px;height:54px;object-fit:cover;border-radius:8px;flex:none}' +
        '.cu4-ph-ic{width:36px;height:36px;border-radius:50%;background:#2a8c8c;color:#fff;display:inline-flex;align-items:center;justify-content:center;flex:none}' +
        '.cu4-ph-ic svg{width:18px;height:18px}' +
        '.cu4-ph-tx{display:flex;flex-direction:column;min-width:0}.cu4-ph-tx b{font-size:15px}' +
        '.cu4-ph-tx small{color:#5d6b78;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:420px}' +
        '.button-wrapper{margin:14px 0}' +
        'a.styled-button{display:inline-block;padding:10px 22px;border-radius:999px;background:linear-gradient(45deg,#2a8c8c,#27ae60);color:#fff!important;font-weight:700;text-decoration:none}';

    function svg(name, color) {
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="' + (color || 'currentColor') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + PH_ICON[name] + '</svg>';
    }
    function svgUri(name) { return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg(name, '#2a8c8c')); }
    function escH(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function ytId(url) { var m = String(url).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|live\/|shorts\/))([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; }
    function plain(html) {
        var d = document.createElement('div');
        d.innerHTML = String(html).replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p[^>]*>/gi, '\n\n');
        return (d.textContent || '').trim();
    }

    function tokenOf(type, d) {
        if (type === 'video') { return '[video: ' + d.url + (d.title ? ' | ' + d.title.replace(/[\]|]/g, ' ') : '') + ']'; }
        if (type === 'canva') { return '[canva: ' + d.url + ']'; }
        if (type === 'done') { return '[done-button: ' + d.label.replace(/\]/g, ' ') + ']'; }
        return '[prompt]' + escH(d.text).replace(/\n/g, '<br>') + '[/prompt]';
    }
    function placeholder(type, d) {
        var label = { video: 'סרטון', canva: 'מצגת קנבה', done: 'תיבת סיום למשימה', prompt: 'פרומפט להעתקה' }[type];
        var detail = type === 'video' ? (d.title || d.url) : type === 'canva' ? d.url : type === 'done' ? d.label : d.text.replace(/\s+/g, ' ').slice(0, 90);
        var thumb = type === 'video' && ytId(d.url) ? '<img src="https://i.ytimg.com/vi/' + ytId(d.url) + '/default.jpg" alt="">' : '';
        return '<div class="cu4-ph cu4-ph-' + type + '" contenteditable="false" data-type="' + type + '" data-tok="' + encodeURIComponent(tokenOf(type, d)) + '">' +
            thumb + '<span class="cu4-ph-ic">' + svg(type, '#fff') + '</span><span class="cu4-ph-tx"><b>' + label + '</b><small>' + escH(detail) + '</small></span></div>';
    }
    function toPlaceholders(html) {
        return String(html)
            .replace(RX.video, function (m, url, title) { return placeholder('video', { url: url, title: title || '' }); })
            .replace(RX.canva, function (m, url) { return placeholder('canva', { url: url }); })
            .replace(RX.done, function (m, label) { return placeholder('done', { label: label }); })
            .replace(RX.prompt, function (m, text) { return placeholder('prompt', { text: plain(text) }); });
    }
    function toTokens(html) {
        return String(html).replace(/<div[^>]*\bcu4-ph\b[^>]*>[\s\S]*?<\/div>/g, function (m) {
            var t = m.match(/data-tok="([^"]*)"/);
            return t ? decodeURIComponent(t[1]) : '';
        });
    }
    function dataOf(node) {
        var type = node.getAttribute('data-type'), tok = decodeURIComponent(node.getAttribute('data-tok') || '');
        var m;
        if (type === 'video' && (m = /\[video:\s*([^\]\|]+?)\s*(?:\|\s*([^\]]*?))?\s*\]/.exec(tok))) { return { type: type, url: m[1], title: m[2] || '' }; }
        if (type === 'canva' && (m = /\[canva:\s*([^\]\s]+)/.exec(tok))) { return { type: type, url: m[1] }; }
        if (type === 'done' && (m = /\[done-button:\s*([^\]]+?)\s*\]/.exec(tok))) { return { type: type, label: m[1] }; }
        if (type === 'prompt' && (m = /\[prompt\]([\s\S]*?)\[\/prompt\]/.exec(tok))) { return { type: type, text: plain(m[1]) }; }
        return { type: type };
    }

    var FORMS = {
        video: { title: 'סרטון', fields: [
            { key: 'url', label: 'קישור לסרטון ביוטיוב', type: 'url', required: true, placeholder: 'https://www.youtube.com/watch?v=...' },
            { key: 'title', label: 'כותרת מעל הסרטון (לא חובה)' }] },
        canva: { title: 'מצגת קנבה', fields: [
            { key: 'url', label: 'קישור לשיתוף (תצוגה) של המצגת בקנבה', type: 'url', required: true }] },
        done: { title: 'תיבת סיום למשימה', fields: [
            { key: 'label', label: 'הטקסט שליד התיבה', required: true, placeholder: 'העליתי את היצירה שלי לחומר פתוח' }],
            help: 'כשהמשתלמת מסמנת את התיבה, הפריט מקבל וי.' },
        prompt: { title: 'פרומפט להעתקה', fields: [
            { key: 'text', label: 'הטקסט שיועתק בלחיצה', type: 'textarea', rows: 8, required: true }] }
    };

    function setupEditor(ed) {
        ed.on('BeforeSetContent', function (e) { if (typeof e.content === 'string') { e.content = toPlaceholders(e.content); } });
        ed.on('GetContent', function (e) { if (typeof e.content === 'string') { e.content = toTokens(e.content); } });

        function addComponent(type, existing) {
            var f = FORMS[type], vals = existing || {};
            App.dialog({
                title: (existing ? 'עריכת ' : 'הוספת ') + f.title, text: f.help || '', ok: existing ? 'עדכון' : 'הוספה',
                fields: f.fields.map(function (x) { return Object.assign({}, x, { value: vals[x.key] || '' }); })
            }).then(function (v) {
                if (!v) { return; }
                var html = placeholder(type, v);
                ed.undoManager.transact(function () {
                    if (existing && existing.node) { ed.dom.setOuterHTML(existing.node, html); }
                    else { ed.insertContent(html); }
                });
            });
        }
        function buttonDialog(link) {
            App.dialog({
                title: link ? 'עריכת כפתור' : 'הוספת כפתור מעוצב', ok: link ? 'עדכון' : 'הוספה',
                fields: [
                    { key: 'text', label: 'הטקסט על הכפתור', required: true, value: link ? link.textContent : '', placeholder: 'לפתיחת הכלי' },
                    { key: 'url', label: 'לאן הכפתור מוביל (קישור)', type: 'url', required: true, value: link ? link.getAttribute('href') : '', placeholder: 'https://' }]
            }).then(function (v) {
                if (!v) { return; }
                ed.undoManager.transact(function () {
                    if (link) { link.setAttribute('href', v.url); link.setAttribute('data-mce-href', v.url); link.textContent = v.text; }
                    else { ed.insertContent('<div class="button-wrapper"><a class="styled-button" href="' + escH(v.url) + '" target="_blank" rel="noopener">' + escH(v.text) + '</a></div>'); }
                });
            });
        }
        function btnDef(type, text, tip) {
            ed.addButton('cu4' + type, { text: text, tooltip: tip, image: svgUri(type), onclick: function () { addComponent(type); } });
        }
        btnDef('video', 'סרטון', 'הוספת סרטון מיוטיוב');
        btnDef('prompt', 'פרומפט', 'הוספת פרומפט להעתקה');
        btnDef('canva', 'מצגת', 'הוספת מצגת קנבה');
        btnDef('done', 'תיבת סיום', 'תיבת סיום למשימה');
        ed.addButton('cu4button', { text: 'כפתור', tooltip: 'הוספת כפתור מעוצב עם קישור', image: svgUri('button'), onclick: function () { buttonDialog(null); } });

        ed.on('dblclick', function (e) {
            var ph = e.target.closest && e.target.closest('.cu4-ph');
            if (ph) { var d = dataOf(ph); d.node = ph; addComponent(d.type, d); return; }
            var a = e.target.closest && e.target.closest('a.styled-button');
            if (a) { e.preventDefault(); buttonDialog(a); }
        });
    }

    // ---------------------------------------------------------------- panel

    function closePanel() {
        if (window.tinymce) { try { var ed = window.tinymce.get(EDITOR_ID); if (ed) { ed.remove(); } } catch (e) {} }
        if (window.wp && window.wp.editor && window.wp.editor.remove) { try { window.wp.editor.remove(EDITOR_ID); } catch (e) {} }
        ['cu4-panel', 'cu4-panel-scrim'].forEach(function (id) { var el = document.getElementById(id); if (el) { el.remove(); } });
    }

    function editorContent() {
        if (window.tinymce) { var ed = window.tinymce.get(EDITOR_ID); if (ed && !ed.isHidden()) { return ed.getContent(); } }
        var ta = document.getElementById(EDITOR_ID);
        return ta ? ta.value : '';
    }

    /** opts: {heading, title, html (null = no editor), htmlLabel, extra (html), onSave(values, panel)} */
    function openPanel(opts) {
        closePanel();
        var scrim = document.createElement('div');
        scrim.id = 'cu4-panel-scrim';
        scrim.className = 'cu4-panel-scrim';
        var panel = document.createElement('div');
        panel.id = 'cu4-panel';
        panel.className = 'cu4-panel';
        panel.innerHTML =
            '<div class="cu4-panel-head"><span>' + esc(opts.heading) + '</span><button type="button" class="cu4-px" data-p="close" aria-label="סגירה">' + icon('close') + '</button></div>' +
            '<div class="cu4-panel-body">' +
              '<label class="cu4-f"><span>כותרת</span><input type="text" id="cu4-f-title" value="' + esc(opts.title || '') + '"></label>' +
              (opts.extra || '') +
              (opts.html !== null ?
                '<label class="cu4-f"><span>' + esc(opts.htmlLabel || 'תוכן') + '</span></label>' +
                '<p class="cu4-f-help">להוספת סרטון, כפתור מעוצב, פרומפט להעתקה, מצגת קנבה או תיבת סיום: הכפתורים הצבעוניים בסרגל שבראש העורך. לשינוי של רכיב קיים: לחיצה כפולה עליו.</p>' +
                '<textarea id="' + EDITOR_ID + '" style="width:100%;min-height:300px"></textarea>' : '') +
            '</div>' +
            '<div class="cu4-panel-foot">' +
              '<button type="button" class="cu4-pbtn cu4-pbtn-primary" data-p="save">שמירה</button>' +
              '<button type="button" class="cu4-pbtn" data-p="close">ביטול</button>' +
            '</div>';
        document.body.appendChild(scrim);
        document.body.appendChild(panel);

        if (opts.html !== null) {
            var raw = opts.html || '';
            document.getElementById(EDITOR_ID).value = raw;
            if (window.wp && window.wp.editor && window.wp.editor.initialize) {
                window.wp.editor.initialize(EDITOR_ID, {
                    tinymce: {
                        wpautop: false,
                        height: Math.max(300, window.innerHeight - 430),
                        toolbar1: 'formatselect bold italic underline bullist numlist link hr removeformat undo redo | cu4button cu4video cu4prompt cu4canva cu4done',
                        toolbar2: '',
                        directionality: 'rtl',
                        content_style: CONTENT_CSS,
                        setup: function (ed) { setupEditor(ed); ed.on('init', function () { ed.setContent(raw); }); }
                    },
                    quicktags: true,
                    mediaButtons: true
                });
            }
        }
        panel.addEventListener('click', function (e) {
            var b = e.target.closest('[data-p]');
            if (!b) { return; }
            if (b.getAttribute('data-p') === 'close') { closePanel(); return; }
            var values = { title: document.getElementById('cu4-f-title').value.trim() };
            if (opts.html !== null) { values.html = editorContent(); }
            b.disabled = true;
            b.textContent = 'שומר…';
            opts.onSave(values, panel).then(function (ok) {
                if (ok) { closePanel(); } else { b.disabled = false; b.textContent = 'שמירה'; }
            });
        });
        scrim.addEventListener('click', function () {
            App.dialog({ title: 'לסגור בלי לשמור?', text: 'שינויים שלא נשמרו יאבדו.', ok: 'לסגור בלי לשמור', cancel: 'להמשיך לערוך', danger: true }).then(function (v) { if (v) { closePanel(); } });
        });
        var t = document.getElementById('cu4-f-title');
        if (t) { t.focus(); }
    }

    function editItem(it) {
        var kind = it.kind === 'discussion' || it.kind === 'task' ? it.kind : 'auto';
        openPanel({
            heading: 'עריכת פריט',
            title: it.title,
            html: it.raw || '',
            extra:
                '<label class="cu4-f"><span>איך הפריט מקבל וי?</span><select id="cu4-f-kind">' +
                  '<option value="auto"' + (kind === 'auto' ? ' selected' : '') + '>רגיל: צפייה בסרטון, או שהייה בעמוד אם אין סרטון</option>' +
                  '<option value="discussion"' + (kind === 'discussion' ? ' selected' : '') + '>דיון: אחרי פרסום תגובה</option>' +
                  '<option value="task"' + (kind === 'task' ? ' selected' : '') + '>משימה: בסימון תיבת הסיום (אם יש), אחרת שהייה בעמוד</option>' +
                '</select></label>' +
                '<label class="cu4-f-check"><input type="checkbox" id="cu4-f-comments"' + (it.comments ? ' checked' : '') + '> להציג בפריט הזה את אזור התגובות של היחידה</label>',
            onSave: function (v) {
                return send({ op: 'item_save', id: it.id, title: v.title, html: v.html,
                    kind: document.getElementById('cu4-f-kind').value,
                    comments: document.getElementById('cu4-f-comments').checked ? '1' : '0' });
            }
        });
    }

    function editGroup(g) {
        var n = g.items.length;
        var isNum = typeof g.rule === 'number' || /^\d+$/.test(String(g.rule));
        openPanel({
            heading: 'הגדרות תת-פרק',
            title: g.title,
            html: g.rawIntro || '',
            htmlLabel: 'פתיח (מוצג בעמוד תת-הפרק, לפני רשימת הפריטים)',
            extra:
                '<div class="cu4-f-row">' +
                '<label class="cu4-f"><span>מה נדרש כדי להשלים את תת-הפרק?</span><select id="cu4-f-rule">' +
                  '<option value="one"' + (g.rule === 'one' ? ' selected' : '') + '>מספיק פריט אחד</option>' +
                  '<option value="num"' + (isNum ? ' selected' : '') + '>מספר פריטים שאקבע</option>' +
                  '<option value="all"' + (g.rule === 'all' ? ' selected' : '') + '>כל הפריטים</option>' +
                  '<option value="optional"' + (g.rule === 'optional' ? ' selected' : '') + '>רשות (העשרה, לא נספר)</option>' +
                '</select></label>' +
                '<label class="cu4-f"><span>כמה פריטים? (מתוך ' + n + ')</span><input type="number" id="cu4-f-num" min="1" max="' + Math.max(1, n) + '" value="' + (isNum ? g.rule : 2) + '"></label>' +
                '</div>' +
                '<p class="cu4-f-help">המשתלמות רואות את הכלל הזה בעמוד תת-הפרק, וסרגל ההתקדמות מתמלא לפיו.</p>',
            onSave: function (v) {
                var rule = document.getElementById('cu4-f-rule').value;
                if (rule === 'num') { rule = String(Math.max(1, parseInt(document.getElementById('cu4-f-num').value, 10) || 1)); }
                return send({ op: 'group_save', id: g.id, title: v.title, html: v.html, rule: rule });
            }
        });
    }

    function editChapter(ch) {
        openPanel({
            heading: 'עריכת פרק',
            title: ch.title,
            html: ch.rawIntro || '',
            htmlLabel: 'פתיח (מוצג בעמוד הפרק, לפני רשימת תתי-הפרקים)',
            onSave: function (v) { return send({ op: 'chapter_save', id: ch.id, title: v.title, html: v.html }); }
        });
    }

    function editUnit() {
        openPanel({
            heading: 'הגדרות היחידה',
            title: C.unit.sidebarTitle || '',
            html: null,
            extra: '<label class="cu4-f"><span>קישור לתיקיית "סרטונים לחסומים" (ריק = בלי כפתור)</span><input type="url" id="cu4-f-blocked" dir="ltr" value="' + esc(C.unit.blockedUrl || '') + '"></label>',
            onSave: function (v) {
                return send({ op: 'unit_save', title: v.title, blocked_url: document.getElementById('cu4-f-blocked').value.trim() });
            }
        });
    }

    function askNew(label, op, id) {
        App.dialog({ title: label, fields: [{ key: 'name', label: 'שם', required: true }], ok: 'יצירה' }).then(function (v) {
            if (v) { send({ op: op, id: id, title: v.name }); }
        });
    }

    document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-edit]');
        if (!b) { return; }
        e.preventDefault();
        var op = b.getAttribute('data-edit'), id = b.getAttribute('data-id'), X = App.lookup();
        if (op === 'item_edit') { editItem(X.items[id]); }
        else if (op === 'group_edit') { editGroup(X.groups[id]); }
        else if (op === 'chapter_edit') { editChapter(X.chapters[id]); }
        else if (op === 'unit_edit') { editUnit(); }
        else if (op === 'group_additem') { askNew('פריט חדש', 'group_additem', id); }
        else if (op === 'chapter_addgroup') { askNew('תת-פרק חדש', 'chapter_addgroup', id); }
        else if (op === 'chapter_add') { askNew('פרק חדש', 'chapter_add', ''); }
        else if (/_(up|down)$/.test(op)) {
            var parts = op.split('_');
            send({ op: parts[0] + '_move', id: id, dir: parts[1] });
        }
        else if (/_delete$/.test(op)) {
            var what = op === 'item_delete' ? 'הפריט "' + X.items[id].title + '"' : (op === 'group_delete' ? 'תת-הפרק "' + X.groups[id].title + '"' : 'הפרק "' + X.chapters[id].title + '"');
            App.dialog({ title: 'מחיקה', text: 'למחוק את ' + what + '? אי אפשר לבטל את המחיקה.', ok: 'מחיקה', danger: true }).then(function (v) {
                if (v) { send({ op: op, id: id }); }
            });
        }
    });

    window.cptV4Edit = { toolbar: toolbar };
})();
