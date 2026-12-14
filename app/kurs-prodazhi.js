/* Курс продаж Pllato — движок.
   Доступ: наставник — по паролю HR (как панель найма); стажёр — по личной ссылке ?t=<id>&a=<код>.
   Прогресс и правки хранятся на сервере. Доступ к ним проверяется для каждого запроса. */
(function () {
  'use strict';
  var K, editorName = '';
  var API = 'https://pllato-elc-worker.uurraa.workers.dev/api/sales-course';
  var LS = 'kurs_prodazhi';
  var root = document.getElementById('root');

  var MODE = null;          // 'mentor' | 'trainee'
  var ME = null;            // id стажёра (в режиме стажёра)
  var VIEW = null;          // id стажёра, которого смотрит наставник
  var P = {}, C = {};       // ответы: прогресс и правки контента
  var access = null, queueKey = null;
  var queue = {};           // неотправленные изменения прогресса
  var timer = null, srv = null, editing = false;
  var menuScrollTop = 0;

  /* ---------- утилиты ---------- */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]; }); };
  function lsGet(k, d) { try { var v = localStorage.getItem(LS + ':' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(LS + ':' + k, JSON.stringify(v)); } catch (e) {} }
  function rid(n) { var a = new Uint8Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function fmt(iso) { if (!iso) return '—'; var d = new Date(iso); return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function fmtD(s) { if (!s) return '—'; var d = new Date(s); return isNaN(d) ? esc(s) : d.toLocaleDateString('ru-RU'); }
  function inRole(item, role) { return Boolean(item) && (!item.role || !role || role === 'both' || item.role === role); }
  function reportRole(t) { return prof(t)?.role || 'both'; }
  function allLessons(role) {
    return K.days.flatMap(function (d) { return d.lessons.filter(function (l) { return inRole(l, role); }).map(function (l) { return {d: d, l: l}; }); });
  }
  function roleBadge(role) {
    var tag = role || 'both';
    var description = tag === 'both' ? 'Общее для обеих ролей' : K.roles[tag];
    return '<span class="rolebadge role-' + tag + '" title="' + esc(description) + '">' + esc(({both:'Общее', lead:'Лидоруб', host:'Клоузер'})[tag]) + '</span>';
  }
  function editable() { return MODE === 'mentor' || MODE === 'editor'; }
  function findLesson(id) { var r = null; allLessons().forEach(function (x) { if (x.l.id === id) r = x; }); return r; }
  function findDay(id) { var r = null; K.days.forEach(function (d) { if (d.id === id) r = d; }); return r; }
  function status(t, cls) { var s = document.getElementById('st'); if (s) { s.textContent = t; s.className = 'st ' + (cls || ''); } }

  /* ---------- сервер ---------- */
  async function courseRequest(auth, action, patch, name, cursor) {
    var response = await fetch(API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ action: action, patch: patch, name: name, cursor: cursor }, auth)),
    });
    var data = await response.json();
    if (!response.ok) throw Object.assign(new Error(data.error || 'Ошибка доступа к курсу'), { status: response.status });
    return data;
  }
  function openCourse(auth, role, data) {
    access = auth;
    K = data.course;
    role = data.mode || role;
    editorName = data.name || '';
    MODE = role;
    ME = role === 'trainee' ? auth.id : null;
    P = data.progress || {};
    C = data.content || {};
    srv = true;
    queueKey = 'queue:' + (ME || (role === 'editor' ? 'editor:' + auth.id : 'mentor'));
    queue = lsGet(queueKey, {});
    Object.keys(queue).forEach(function (key) { if (queue[key] === null) delete P[key]; else P[key] = queue[key]; });
    if (Object.keys(queue).length) void push();
    window.addEventListener('hashchange', render);
    render();
  }
  function setP(k, v) {
    if (MODE !== 'trainee' && k.indexOf('.p') !== k.length - 2) return; // наставник меняет только профили
    if (v === null) delete P[k]; else P[k] = v;
    queue[k] = v; lsSet(queueKey, queue);
    clearTimeout(timer); timer = setTimeout(push, 700); status('сохраняю…');
  }
  async function push() {
    var patch = queue, keys = Object.keys(patch);
    if (!keys.length) return true;
    queue = {}; lsSet(queueKey, queue);
    try {
      for (var i = 0; i < keys.length; i += 400) {
        var part = {}; keys.slice(i, i + 400).forEach(function (k) { part[k] = patch[k]; });
        await courseRequest(access, 'progress', part);
      }
      srv = true; status('сохранено', 'ok');
      return true;
    } catch (e) {
      Object.keys(patch).forEach(function (k) { if (!(k in queue)) queue[k] = patch[k]; });
      lsSet(queueKey, queue); srv = false;
      status('нет связи — сохранено на устройстве, отправлю позже', 'err');
      clearTimeout(timer);
      if (e.status !== 401 && e.status !== 403) timer = setTimeout(push, 8000);
      else status(e.message, 'err');
      return false;
    }
  }

  /* ---------- данные стажёра ---------- */
  function prof(t) { return P['t.' + t + '.p'] || null; }
  function profiles(editors) {
    return Object.keys(P).filter(function (k) { return /^t\.[a-z0-9]+\.p$/.test(k) && P[k] && !P[k].removed && (P[k].role === 'editor') === editors; })
      .map(function (k) { var t = k.split('.')[1]; return Object.assign({ tid: t }, P[k]); })
      .sort(function (a, b) { return String(b.created || '').localeCompare(String(a.created || '')); });
  }
  function done(t, lid) { return !!P['t.' + t + '.l.' + lid]; }
  function quiz(t, did) { return P['t.' + t + '.q.' + did] || null; }
  function tasks(t, did) { return P['t.' + t + '.k.' + did] || []; }
  function stats(t) {
    var role = reportRole(t), all = allLessons(role), n = all.filter(function (x) { return done(t, x.l.id); }).length;
    var qp = K.days.filter(function (d) { var q = quiz(t, d.id); return q && q.passed; }).length;
    var fin = quiz(t, 'final');
    var total = all.length + K.days.length + 1, got = n + qp + (fin && fin.passed ? 1 : 0);
    var last = null;
    Object.keys(P).forEach(function (k) {
      if (k.indexOf('t.' + t + '.') !== 0) return;
      var v = P[k], at = typeof v === 'string' ? v : (v && !Array.isArray(v) ? v.at || v.created : null);
      if (at && !isNaN(Date.parse(at)) && (!last || at > last)) last = at;
    });
    var stuck = '';
    for (var i = 0; i < K.days.length && !stuck; i++) {
      var d = K.days[i];
      var nl = d.lessons.filter(function (l) { return inRole(l, role) && !done(t, l.id); })[0];
      if (nl) { stuck = 'День ' + d.n + ': «' + LT(nl) + '»'; break; }
      var q = quiz(t, d.id);
      if (!q || !q.passed) stuck = 'День ' + d.n + ': тест' + (q ? ' (лучший ' + q.best + '%, попыток ' + q.attempts + ')' : '');
    }
    if (!stuck) stuck = fin && fin.passed ? 'Курс пройден' : 'Итоговая аттестация';
    return { lessons: n, lessonsTotal: all.length, pct: Math.round(got / total * 100), last: last, stuck: stuck, qp: qp, fin: fin };
  }

  /* ---------- контент ---------- */
  var OK = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, P: 1, UL: 1, OL: 1, LI: 1, H3: 1, H4: 1, BLOCKQUOTE: 1, TABLE: 1, TBODY: 1, THEAD: 1, TR: 1, TD: 1, TH: 1, DIV: 1, SPAN: 1, A: 1, DL: 1, DT: 1, DD: 1, IFRAME: 1 };
  function clean(html) {
    var doc = new DOMParser().parseFromString('<div>' + String(html || '') + '</div>', 'text/html');
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 1) {
          var tag = ch.tagName;
          var ytOk = tag === 'IFRAME' && /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//.test(ch.getAttribute('src') || '');
          if (!OK[tag] || (tag === 'IFRAME' && !ytOk)) { while (ch.firstChild) node.insertBefore(ch.firstChild, ch); node.removeChild(ch); return walk(node); }
          Array.prototype.slice.call(ch.attributes).forEach(function (a) {
            var keep = a.name === 'class' || (tag === 'A' && (a.name === 'href' && /^(https?:|\/|[a-z0-9-]+\.html)/i.test(a.value) || a.name === 'target' || a.name === 'rel')) || (tag === 'IFRAME' && /^(src|title|loading|allowfullscreen)$/.test(a.name));
            if (!keep) ch.removeAttribute(a.name);
          });
          walk(ch);
        } else if (ch.nodeType !== 3) node.removeChild(ch);
      });
    })(doc.body.firstChild);
    return doc.body.firstChild.innerHTML;
  }
  function txtVal(k, def) { var v = C[k]; return typeof v === 'string' && v.trim() ? v.trim() : def; }
  function LT(l) { return txtVal('ct.' + l.id, l.title); }
  function DT(d) { return txtVal('cd.' + d.id, d.title); }
  function lessonHtml(l) { var v = C['c.' + l.id]; return typeof v === 'string' && v.trim() ? clean(v) : l.html; }

  /* ---------- вход ---------- */
  function lockScreen(msg) {
    root.innerHTML = '<div class="lock"><div class="mark">P</div><h1>Курс продаж Pllato</h1>' +
      '<p class="muted">Стажёры и администраторы курса входят по личным ссылкам. Пароль HR предназначен для супер-администратора.</p>' +
      '<input type="password" id="pw" placeholder="пароль HR" autocomplete="current-password"><button class="btn" id="go">Войти как супер-администратор</button>' +
      '<div class="err" id="err">' + esc(msg || '') + '</div></div>';
    var go = function () { var pw = document.getElementById('pw').value; if (!pw) return; document.getElementById('err').textContent = 'Проверяю…'; checkHr(pw, false); };
    document.getElementById('go').onclick = go;
    document.getElementById('pw').onkeydown = function (e) { if (e.key === 'Enter') go(); };
  }
  async function checkHr(pw, silent) {
    try {
      var auth = { password: pw };
      var data = await courseRequest(auth, 'read');
      lsSet('me', null);
      sessionStorage.setItem('kurs_admin_pw', pw);
      openCourse(auth, 'mentor', data);
    } catch (e) {
      if (e.status === 401) sessionStorage.removeItem('kurs_admin_pw');
      lockScreen(silent && e.status === 401 ? '' : e.message);
    }
  }
  function registerTrainee(auth) {
    root.innerHTML = '<form class="lock" id="register"><div class="mark">P</div><h1>Курс продаж Pllato</h1>' +
      '<p>Укажите имя и фамилию. Наставник увидит их в отчёте об обучении.</p>' +
      '<label for="full-name">Имя и фамилия</label><input id="full-name" name="name" autocomplete="name" maxlength="80" required>' +
      '<button type="submit" class="btn">Начать обучение</button><p class="err" role="status"></p></form>';
    var form = document.getElementById('register');
    form.onsubmit = async function (event) {
      event.preventDefault();
      var button = form.querySelector('button'), error = form.querySelector('.err');
      button.disabled = true;
      error.textContent = '';
      try {
        await courseRequest(auth, 'register', undefined, form.elements.namedItem("name").value);
        openCourse(auth, 'trainee', await courseRequest(auth, 'read'));
      } catch (e) {
        error.textContent = e.message;
        button.disabled = false;
      }
    };
  }
  async function boot() {
    var qs = new URLSearchParams(location.search);
    var t = qs.get('t'), a = qs.get('a');
    var adminLogin = qs.get('mode') === 'admin';
    if (t && a) {
      lsSet('me', { t: t, a: a });
      sessionStorage.removeItem('kurs_admin_pw');
      history.replaceState(null, '', location.pathname + location.hash);
    }
    var me = adminLogin ? null : lsGet('me', null);
    if (me && me.t && me.a) {
      try {
        var auth = { id: me.t, token: me.a };
        var data = await courseRequest(auth, 'read');
        return data.registrationPending ? registerTrainee(auth) : openCourse(auth, 'trainee', data);
      } catch (e) {
        if (e.status === 401) lsSet('me', null);
        return lockScreen(e.message);
      }
    }
    var saved = sessionStorage.getItem('kurs_admin_pw');
    if (saved) checkHr(saved, true); else lockScreen('');
  }

  /* ---------- каркас ---------- */
  function frame(sideHtml, mainHtml) {
    var previousMenu = document.getElementById('side');
    if (previousMenu && previousMenu.clientHeight) menuScrollTop = previousMenu.scrollTop;
    var who = MODE === 'trainee' ? esc((prof(ME) || {}).name || 'Стажёр') + ' · ' + esc(K.roles[(prof(ME) || {}).role] || '') : (MODE === 'editor' ? esc(editorName) + ' · Администратор курса' : 'Супер-администратор') + (VIEW ? ' · смотрит: ' + esc((prof(VIEW) || {}).name || '') : '');
    root.innerHTML = '<div class="top"><div class="top-in">' +
      '<button class="btn ghost sm menu-btn" id="menu">Меню</button>' +
      '<div class="brand">' + esc(K.title) + '<small>' + who + '</small></div>' +
      '<span class="st" id="st">' + (srv === false ? 'нет связи с сервером — работаем на устройстве' : '') + '</span>' +
      (MODE === 'mentor' ? '<a class="btn ghost sm" href="#/mentor">Кабинет наставника</a>' : '') +
      (editable() ? '<button class="btn ghost sm" id="logout">Выйти</button>' : '') +
      '</div></div><div class="wrap"><nav class="side" id="side">' + sideHtml + '</nav><main id="main">' + mainHtml + '</main></div>';
    var menu = document.getElementById('side');
    var toggle = document.getElementById('menu');
    menu.scrollTop = menuScrollTop;
    toggle.onclick = function () {
      if (document.body.classList.contains('navopen')) menuScrollTop = menu.scrollTop;
      menu.style.top = Math.max(0, Math.round(document.querySelector('.top').getBoundingClientRect().bottom)) + 'px';
      var open = document.body.classList.toggle('navopen');
      toggle.textContent = open ? 'Закрыть' : 'Меню';
      if (open) menu.scrollTop = menuScrollTop;
    };
    var lo = document.getElementById('logout'); if (lo) lo.onclick = function () { try { sessionStorage.removeItem('kurs_admin_pw'); lsSet('me', null); } catch (e) {} location.href = location.pathname + '?mode=admin'; };
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        menuScrollTop = menu.scrollTop;
        if (document.body.classList.contains('navopen')) {
          document.body.classList.remove('navopen');
          toggle.textContent = 'Меню';
        }
      });
    });
    window.scrollTo(0, 0);
  }
  function side(t, cur) {
    var h = '';
    if (t) {
      var s = stats(t);
      h += '<div class="prog"><div class="lbl"><span>Прогресс</span><b>' + s.pct + '%</b></div><div class="bar"><i style="width:' + s.pct + '%"></i></div></div>';
    }
    h += '<div class="role-legend">' + (MODE === 'trainee' && reportRole(t) !== 'both'
      ? roleBadge(reportRole(t)) : roleBadge('lead') + roleBadge('host')) + roleBadge('both') + '</div>';
    h += '<a class="it' + (cur === 'home' ? ' cur' : '') + '" href="#/home"><span class="dot' + '"></span>Начало курса</a>';
    K.days.forEach(function (d) {
      h += '<div class="day"><span>День ' + d.n + ' · ' + esc(DT(d)) + '</span></div>';
      d.lessons.forEach(function (l) {
        h += '<a class="it' + (cur === l.id ? ' cur' : '') + '" href="#/l/' + l.id + '"><span class="dot' + (t && done(t, l.id) ? ' done' : '') + '"></span>' + '<span>' + esc(LT(l)) + roleBadge(l.role) + '</span></a>';
      });
      var q = t && quiz(t, d.id);
      h += '<a class="it' + (cur === 'd:' + d.id ? ' cur' : '') + '" href="#/d/' + d.id + '"><span class="dot q' + (q && q.passed ? ' done' : '') + '"></span>Задания и тест дня</a>';
    });
    var fin = t && quiz(t, 'final');
    h += '<div class="day"><span>Итог</span></div><a class="it' + (cur === 'final' ? ' cur' : '') + '" href="#/final"><span class="dot q' + (fin && fin.passed ? ' done' : (t && !allDaysPassed(t) ? ' locked' : '')) + '"></span>Итоговая аттестация</a>';
    return h;
  }
  function allDaysPassed(t) { return K.days.every(function (d) { var q = quiz(t, d.id); return q && q.passed; }); }
  function ctx() { return MODE === 'trainee' ? ME : VIEW; }

  /* ---------- маршрутизация ---------- */
  function render() {
    if (editing) void flushContent();
    editing = false; document.body.classList.remove('edit');
    var h = location.hash.replace(/^#\/?/, '').split('/');
    if (MODE === 'mentor' && (h[0] === '' || h[0] === 'mentor')) { VIEW = null; return mentorPage(); }
    if (MODE === 'mentor' && h[0] === 'audit') { VIEW = null; return auditPage(); }
    if (MODE === 'mentor' && h[0] === 't' && h[1]) { VIEW = h[1]; return traineePage(h[1]); }
    if (h[0] === 'l' && h[1]) return lessonPage(h[1]);
    if (h[0] === 'd' && h[1]) return dayPage(h[1]);
    if (h[0] === 'final') return finalPage();
    return homePage();
  }

  /* ---------- страницы курса ---------- */
  function homePage() {
    var t = ctx(), p = t && prof(t);
    var body = '<div class="crumbs">Курс</div><h1 class="t">' + esc(K.title) + '</h1><div class="content">';
    if (p) {
      var s = stats(t);
      body += '<div class="box"><h2>Карточка стажёра</h2><table class="tbl" style="margin:0"><tr><td>Стажёр</td><td><b>' + esc(p.name) + '</b></td></tr><tr><td>Роль</td><td>' + esc(K.roles[p.role] || p.role) + '</td></tr><tr><td>Наставник</td><td>' + esc(p.mentor || '—') + '</td></tr><tr><td>Старт стажировки</td><td>' + fmtD(p.start) + '</td></tr><tr><td>Где сейчас</td><td>' + esc(s.stuck) + '</td></tr></table></div>';
    } else if (editable()) {
      body += '<p class="edit-hint">Вам доступны материалы обеих ролей. Для изменений откройте урок и нажмите «Редактировать урок».</p>';
    }
    body += '<p class="lead">Пять дней стажировки по вашей роли. Каждый день: уроки → практические задания → тест (порог ' + K.passPct + '%). После пятого дня — итоговая аттестация.</p>';
    body += '<table class="tbl"><tr><th>День</th><th>Тема</th><th>Цель</th></tr>' + K.days.map(function (d) { return '<tr><td>' + d.n + '</td><td><a href="#/l/' + d.lessons[0].id + '">' + esc(DT(d)) + '</a></td><td>' + esc(d.goal) + '</td></tr>'; }).join('') + '</table>';
    body += '<div class="actions"><a class="btn acc" href="#/l/' + firstOpen(t) + '">' + (t && stats(t).lessons ? 'Продолжить' : 'Начать с первого урока') + '</a></div></div>';
    frame(side(t, 'home'), body);
  }
  function firstOpen(t) { var a = allLessons(); if (!t) return a[0].l.id; for (var i = 0; i < a.length; i++) if (!done(t, a[i].l.id)) return a[i].l.id; return a[a.length - 1].l.id; }

  function lessonPage(id) {
    var x = findLesson(id); if (!x) return homePage();
    var t = ctx(), all = allLessons(), idx = all.findIndex(function (y) { return y.l.id === id; });
    var next = all[idx + 1], nextHref = next && next.d.id === x.d.id ? '#/l/' + next.l.id : '#/d/' + x.d.id;
    var isDone = t && done(t, id);
    var role = roleBadge(x.l.role);
    var materials = C['cm.' + id];
    materials = typeof materials === 'string' ? clean(materials) : x.l.materialsHtml;
    var body = '<div class="crumbs">День ' + x.d.n + ' · <span id="dtitle">' + esc(DT(x.d)) + '</span></div><h1 class="t" id="ltitle">' + esc(LT(x.l)) + '</h1>' + role +
      (editable() ? '<div class="edit-hint" id="ehint" style="display:none">Пишите прямо в тексте. Изменения сохраняются автоматически и видны тем, кому назначен урок. Чтобы вернуть исходный текст, нажмите «Вернуть исходный».</div>' : '') +
      '<div class="content" id="lesson">' + lessonHtml(x.l) + '</div>' +
      (x.l.materialsHtml || materials ? '<section class="content box" id="materials" aria-label="Дополнительные материалы">' + (materials || '') + '</section>' : '') +
      '<div class="actions">';
    if (MODE === 'trainee') body += isDone ? '<span class="pill ok">Изучено ' + fmt(P['t.' + t + '.l.' + id]) + '</span>' : '<button class="btn acc" id="learned">Изучил(а)</button>';
    if (MODE === 'mentor' && VIEW) body += isDone ? '<span class="pill ok">Изучено ' + fmt(P['t.' + t + '.l.' + id]) + '</span>' : '<span class="pill">Ещё не изучено</span>';
    body += '<a class="btn ghost" href="' + nextHref + '">' + (next && next.d.id === x.d.id ? 'Следующий урок →' : 'К заданиям и тесту дня →') + '</a>';
    if (editable()) body += '<button class="btn ghost" id="edit">Редактировать урок</button>' + ((C['c.' + id] !== undefined || C['cm.' + id] !== undefined || C['ct.' + id] || C['cd.' + x.d.id]) ? '<button class="btn ghost" id="reset">Вернуть исходный</button><span class="muted" style="font-size:13px">урок отредактирован</span>' : '');
    body += '</div>';
    frame(side(t, id), body);
    var b = document.getElementById('learned');
    if (b) b.onclick = function () { setP('t.' + ME + '.l.' + id, new Date().toISOString()); location.hash = nextHref; };
    var e = document.getElementById('edit');
    if (e) e.onclick = function () { toggleEdit(id, e, x.d.id); };
    var r = document.getElementById('reset');
    if (r) r.onclick = async function () {
      if (!confirm('Вернуть исходный текст и заголовки?')) return;
      var patch = {};
      ['c.' + id, 'cm.' + id, 'ct.' + id, 'cd.' + x.d.id].forEach(function (key) { patch[key] = null; });
      if (await saveContent(patch)) render();
    };
  }

  var ctimer = null, editFields = [], contentQueue = Promise.resolve();
  async function toggleEdit(id, btn, did) {
    var hint = document.getElementById('ehint');
    if (!editing) {
      var fields = { lesson: 'c.' + id, materials: 'cm.' + id, ltitle: 'ct.' + id, dtitle: 'cd.' + did };
      editFields = Object.entries(fields).flatMap(function (pair) {
        var node = document.getElementById(pair[0]);
        if (!node) return [];
        var rich = pair[0] === 'lesson' || pair[0] === 'materials';
        var value = function () {
          return rich ? clean(node.innerHTML) : node.textContent.replace(/\s+/g, ' ').trim().slice(0, 160);
        };
        node.contentEditable = 'true';
        node.classList.add('editable');
        node.oninput = function () {
          status('есть изменения…');
          clearTimeout(ctimer);
          ctimer = setTimeout(flushContent, 1000);
        };
        node.onpaste = function (ev) {
          ev.preventDefault(); document.execCommand('insertText', false, ev.clipboardData.getData('text/plain'));
        };
        if (!rich) node.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); node.blur(); } };
        return [{key: pair[1], value: value, saved: value()}];
      });
      editing = true;
      document.body.classList.add('edit');
      hint.style.display = 'block';
      btn.textContent = 'Готово';
      document.getElementById('ltitle').focus();
    } else {
      btn.disabled = true;
      if (await flushContent()) render(); else btn.disabled = false;
    }
  }
  function flushContent() {
    clearTimeout(ctimer);
    var fields = editFields, snapshot = fields.map(function (field) { return field.value(); });
    contentQueue = contentQueue.then(async function () {
      var patch = {};
      fields.forEach(function (field, i) { if (snapshot[i] !== field.saved) patch[field.key] = snapshot[i]; });
      if (!await saveContent(patch)) return false;
      fields.forEach(function (field, i) { if (Object.hasOwn(patch, field.key)) field.saved = snapshot[i]; });
      return true;
    });
    return contentQueue;
  }
  async function saveContent(patch) {
    if (!Object.keys(patch).length) return true;
    try {
      await courseRequest(access, 'content', patch);
      Object.entries(patch).forEach(function (pair) {
        if (pair[1] === null) delete C[pair[0]]; else C[pair[0]] = pair[1];
      });
      status('урок сохранён', 'ok');
      return true;
    } catch (e) {
      status('Урок не сохранён. ' + e.message, 'err');
      return false;
    }
  }

  /* ---------- задания и тест дня ---------- */
  function taskText(item) { return typeof item === 'string' ? item : item.text; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function dayPage(did) {
    var d = findDay(did); if (!d) return homePage();
    var t = ctx(), q = t && quiz(t, did), tk = t ? tasks(t, did) : [];
    var undone = t ? d.lessons.filter(function (l) { return !done(t, l.id); }) : [];
    var body = '<div class="crumbs">День ' + d.n + ' · ' + esc(DT(d)) + '</div><h1 class="t">Задания и тест дня</h1><div class="content">';
    if (MODE === 'trainee' && undone.length) body += '<p class="draft">Не отмечены уроки: ' + undone.map(function (l) { return '<a href="#/l/' + l.id + '">' + esc(LT(l)) + '</a>'; }).join(', ') + '. Тест можно пройти, но сначала лучше дочитать.</p>';
    body += '<div class="box"><h2>Практические задания</h2>' + d.tasks.map(function (s, i) {
      if (!s) return '';
      return '<label class="task"><input type="checkbox" data-i="' + i + '"' + (tk[i] ? ' checked' : '') + (MODE !== 'trainee' ? ' disabled' : '') + '><span>' + esc(taskText(s)) + (s.role ? roleBadge(s.role) : '') + '</span></label>';
    }).join('') + '<p class="muted" style="font-size:13px;margin:8px 0 0">Отмечайте, когда выполнили. Записи и материалы отправляйте наставнику в WhatsApp.</p></div>';
    body += '<div class="box" id="qbox"><h2>Тест дня ' + d.n + '</h2>' + quizSummary(q) + '<div id="quiz"></div></div></div>';
    frame(side(t, 'd:' + did), body);
    document.querySelectorAll('.task input').forEach(function (cb) {
      cb.onchange = function () { var arr = tasks(ME, did).slice(); arr[+cb.dataset.i] = cb.checked; for (var i = 0; i < d.tasks.length; i++) arr[i] = !!arr[i]; setP('t.' + ME + '.k.' + did, arr); };
    });
    startQuiz(did, d.quiz, null);
  }
  function quizSummary(q) {
    if (!q) return '<p class="muted">Ещё не проходили. Порог — ' + K.passPct + '%.</p>';
    return '<p>' + (q.passed ? '<span class="pill ok">Сдан</span>' : '<span class="pill bad">Не сдан</span>') + ' &nbsp;Лучший результат: <b>' + q.best + '%</b> · попыток: ' + q.attempts + ' · ' + fmt(q.at) + '</p>';
  }
  function startQuiz(qid, questions, onlyIdx, force) {
    var box = document.getElementById('quiz'); if (!box) return;
    var t = ctx(), q = t && quiz(t, qid);
    if (MODE === 'mentor' && VIEW) { box.innerHTML = q && q.wrong && q.wrong.length ? '<p class="muted">Ошибки в последней попытке: ' + q.wrong.map(function (i) { return esc(questions[i] ? questions[i].q : ''); }).join(' · ') + '</p>' : ''; return; }
    if (MODE === 'trainee' && q && q.passed && !onlyIdx && !force) {
      box.innerHTML = '<button class="btn ghost" id="again">Пройти тест ещё раз</button>';
      document.getElementById('again').onclick = function () { run(); }; return;
    }
    run();
    function run() {
      var available = questions.flatMap(function (question, i) { return question ? [i] : []; });
      var idxs = onlyIdx ? onlyIdx.filter(function (i) { return questions[i]; }) : available;
      if (!idxs.length) return;
      var forms = idxs.map(function (i) { var o = shuffle(questions[i].o.map(function (text, j) { return { text: text, j: j }; })); return { i: i, o: o }; });
      box.innerHTML = (onlyIdx ? '<p class="draft">Повтор ошибок: ответьте верно на все — и тест будет засчитан.</p>' : '') +
        forms.map(function (f, n) {
          return '<div class="qq" data-n="' + n + '"><div class="qt">' + (n + 1) + '. ' + esc(questions[f.i].q) + (questions[f.i].role ? roleBadge(questions[f.i].role) : '') + '</div>' +
            f.o.map(function (o) { return '<label><input type="radio" name="q' + n + '" value="' + o.j + '"><span>' + esc(o.text) + '</span></label>'; }).join('') + '</div>';
        }).join('') + '<div class="actions" style="margin-top:12px"><button class="btn acc" id="check">Проверить</button>' + (editable() ? '<span class="muted" style="font-size:13px">Пробный тест, результат не сохраняется</span>' : '') + '</div><div id="res"></div>';
      document.getElementById('check').onclick = function () {
        var right = 0, wrong = [], miss = 0;
        forms.forEach(function (f, n) {
          var el = box.querySelector('.qq[data-n="' + n + '"]'), sel = box.querySelector('input[name="q' + n + '"]:checked');
          if (!sel) miss++;
          var ok = sel && +sel.value === questions[f.i].a;
          el.classList.remove('ok', 'bad'); el.classList.add(ok ? 'ok' : 'bad');
          el.querySelectorAll('label').forEach(function (lb) { if (+lb.querySelector('input').value === questions[f.i].a) lb.classList.add('right'); });
          if (ok) right++; else wrong.push(f.i);
        });
        if (miss && !confirm('Есть вопросы без ответа (' + miss + '). Проверить всё равно?')) { box.querySelectorAll('.qq').forEach(function (e) { e.classList.remove('ok', 'bad'); e.querySelectorAll('label').forEach(function (l) { l.classList.remove('right'); }); }); return; }
        var pct = Math.round(right / forms.length * 100);
        var passed = onlyIdx ? wrong.length === 0 : pct >= K.passPct;
        var prev = (t && quiz(t, qid)) || { best: 0, attempts: 0, passed: false };
        var full = onlyIdx ? prev.best : pct;
        var rec = { best: Math.max(prev.best || 0, full), attempts: (prev.attempts || 0) + 1, passed: prev.passed || passed, at: new Date().toISOString(), wrong: onlyIdx ? wrong : wrong, last: onlyIdx ? prev.last : pct };
        if (onlyIdx && passed) rec.viaRetry = true;
        if (MODE === 'trainee') setP('t.' + ME + '.q.' + qid, rec);
        var res = document.getElementById('res');
        res.innerHTML = '<div class="result">' + (onlyIdx ? 'Исправлено ' + right + ' из ' + forms.length : 'Результат: ' + pct + '%') + '</div>' +
          (passed ? '<p><span class="pill ok">Тест засчитан</span></p>' : '<p><span class="pill bad">Пока не засчитан</span> Порог — ' + K.passPct + '%.</p>') +
          '<div class="actions" style="margin-top:8px">' + (!passed && wrong.length ? '<button class="btn acc" id="retry">Перерешать ошибки</button>' : '') + '<button class="btn ghost" id="full">Пройти заново целиком</button>' + (passed ? '<a class="btn ghost" href="#/' + nextAfter(qid) + '">Дальше →</a>' : '') + '</div>';
        var rt = document.getElementById('retry'); if (rt) rt.onclick = function () { startQuiz(qid, questions, wrong); window.scrollTo(0, document.getElementById('qbox').offsetTop - 70); };
        document.getElementById('full').onclick = function () { startQuiz(qid, questions, null, true); window.scrollTo(0, document.getElementById('qbox').offsetTop - 70); };
        var sm = document.querySelector('#qbox > p'); if (sm && MODE === 'trainee') sm.outerHTML = quizSummary(quiz(ME, qid));
      };
    }
  }
  function nextAfter(qid) { var i = K.days.findIndex(function (d) { return d.id === qid; }); return i >= 0 && K.days[i + 1] ? 'l/' + K.days[i + 1].lessons[0].id : 'final'; }

  function finalQuestions() {
    var pool = []; K.days.forEach(function (d) { d.quiz.forEach(function (q) { pool.push(q); }); });
    var stored = MODE === 'trainee' && P['t.' + ME + '.fq'];
    var available = pool.flatMap(function (question, i) { return question ? [i] : []; });
    var valid = Array.isArray(stored) ? stored.filter(function (i) { return pool[i]; }) : [];
    var idx = valid.concat(shuffle(available.filter(function (i) { return valid.indexOf(i) === -1; }))).slice(0, K.finalCount);
    if (MODE === 'trainee' && JSON.stringify(stored) !== JSON.stringify(idx)) setP('t.' + ME + '.fq', idx);
    return idx.map(function (i) { return pool[i]; });
  }
  function finalPage() {
    var t = ctx(), q = t && quiz(t, 'final'), ok = !t || allDaysPassed(t) || MODE === 'mentor';
    var tk = t ? tasks(t, 'final') : [];
    var body = '<div class="crumbs">Итог</div><h1 class="t">Итоговая аттестация</h1><div class="content">';
    if (!ok) {
      body += '<p class="draft">Откроется, когда будут сданы тесты всех пяти дней.</p><table class="tbl"><tr><th>День</th><th>Тест</th></tr>' + K.days.map(function (d) { var qq = quiz(t, d.id); return '<tr><td><a href="#/d/' + d.id + '">День ' + d.n + '</a></td><td>' + (qq && qq.passed ? '<span class="pill ok">сдан</span>' : '<span class="pill bad">не сдан</span>') + '</td></tr>'; }).join('') + '</table></div>';
      return frame(side(t, 'final'), body);
    }
    body += '<p>' + K.finalCount + ' вопросов из всех дней курса. Порог — ' + K.passPct + '%. Потом — устная аттестация и ролевая игра с наставником.</p>';
    body += '<div class="box"><h2>С наставником</h2>' + K.finalTasks.map(function (s, i) { return '<label class="task"><input type="checkbox" data-i="' + i + '"' + (tk[i] ? ' checked' : '') + (MODE !== 'trainee' ? ' disabled' : '') + '><span>' + esc(s) + '</span></label>'; }).join('') + '</div>';
    body += '<div class="box" id="qbox"><h2>Тест</h2>' + quizSummary(q) + '<div id="quiz"></div></div></div>';
    frame(side(t, 'final'), body);
    document.querySelectorAll('.task input').forEach(function (cb) {
      cb.onchange = function () { var arr = tasks(ME, 'final').slice(); arr[+cb.dataset.i] = cb.checked; for (var i = 0; i < K.finalTasks.length; i++) arr[i] = !!arr[i]; setP('t.' + ME + '.k.final', arr); };
    });
    startQuiz('final', finalQuestions(), null);
  }

  /* ---------- кабинет наставника ---------- */
  function link(tid, token) { return location.origin + location.pathname + '?t=' + tid + '&a=' + token; }
  function mentorPage() {
    var list = profiles(false);
    var rows = list.map(function (p) {
      var s = stats(p.tid);
      var pills = K.days.map(function (d) { var q = quiz(p.tid, d.id); return '<span class="pill ' + (q && q.passed ? 'ok' : (q ? 'bad' : '')) + '" title="День ' + d.n + (q ? ': ' + q.best + '%' : '') + '">' + d.n + '</span>'; }).join(' ') +
        ' <span class="pill ' + (s.fin && s.fin.passed ? 'ok' : '') + '">Итог</span>';
      return '<tr><td><a href="#/t/' + p.tid + '"><b>' + esc(p.name || 'Приглашение без имени') + '</b></a><div class="muted" style="font-size:12px">' + esc(K.roles[p.role] || '') + '</div></td>' +
        '<td class="hide-m">' + esc(p.mentor || '—') + '<div class="muted" style="font-size:12px">старт ' + fmtD(p.start) + '</div></td>' +
        '<td><div class="bar" style="width:90px"><i style="width:' + s.pct + '%"></i></div><span style="font-size:12px">' + s.pct + '% · уроков ' + s.lessons + '/' + s.lessonsTotal + '</span></td>' +
        '<td class="hide-m">' + pills + '</td><td>' + (p.registrationPending ? 'Ожидает регистрации' : esc(s.stuck)) + '<div class="muted" style="font-size:12px">активность ' + fmt(s.last) + '</div></td>' +
        '<td><button class="btn ghost sm" data-copy="' + p.tid + '">Ссылка</button></td></tr>';
    }).join('');
    var body = '<div class="crumbs">Кабинет супер-администратора</div><h1 class="t">Стажёры</h1>' +
      '<div class="box"><h2>Пригласить стажёра</h2><p class="muted">Создайте отдельную ссылку для каждого стажёра. При первом входе он укажет имя и фамилию.</p><div class="form">' +
      '<select id="fRole"><option value="lead">Лидоруб · лид-менеджер</option><option value="host">Клоузер · Zoom и договоры</option><option value="both" selected>Обе роли</option></select>' +
      '<input id="fMentor" placeholder="Наставник">' +
      '<input id="fStart" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
      '<div class="actions" style="margin-top:12px;padding-top:0;border:0"><button class="btn acc" id="add">Создать личную ссылку</button><a class="btn ghost" href="#/home">Посмотреть курс глазами стажёра</a><button class="btn ghost" id="refresh-report">Обновить отчёт</button></div><div id="newlink"></div></div>' +
      (list.length ? '<table class="grid-t"><tr><th>Стажёр</th><th class="hide-m">Наставник</th><th>Прогресс</th><th class="hide-m">Тесты по дням</th><th>Где сейчас</th><th></th></tr>' + rows + '</table>' : '<p class="muted">Стажёров пока нет. Добавьте первого — он получит личную ссылку на курс.</p>') +
      '<p class="muted" style="font-size:13px;margin-top:14px">Стажёр по личной ссылке видит уроки, проходит тесты и сохраняет свой прогресс. Кнопка «Ссылка» копирует его приглашение.</p>' + editorPanel();
    frame(side(null, ''), body);
    bindEditors();
    var add = document.getElementById('add');
    add.onclick = async function () {
      add.disabled = true;
      var tid = rid(4), token = rid(16);
      var p = { name: '', registrationPending: true, role: document.getElementById('fRole').value, mentor: document.getElementById('fMentor').value.trim().slice(0, 80), start: document.getElementById('fStart').value, token: token, created: new Date().toISOString() };
      var key = 't.' + tid + '.p', patch = {};
      patch[key] = p;
      try {
        await courseRequest(access, 'progress', patch);
        P[key] = p;
        if (!add.isConnected) return;
        mentorPage();
        var invite = link(tid, token);
        document.getElementById('newlink').innerHTML = '<p style="margin:12px 0 0">Личная ссылка для стажёра</p><div class="linkbox">' + esc(invite) + '</div>';
        copy(invite);
      } catch (e) {
        if (!add.isConnected) return;
        document.getElementById('newlink').textContent = 'Ссылка не создана. ' + e.message;
        add.disabled = false;
      }
    };
    document.getElementById('refresh-report').onclick = async function (event) {
      var button = event.currentTarget;
      button.disabled = true;
      try {
        var data = await courseRequest(access, 'read');
        P = data.progress;
        C = data.content;
        if (button.isConnected) mentorPage();
      } catch (e) {
        if (button.isConnected) { status(e.message, 'err'); button.disabled = false; }
      }
    };
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      b.onclick = function () { var p = prof(b.dataset.copy); copy(link(b.dataset.copy, p.token)); b.textContent = 'Скопировано'; setTimeout(function () { b.textContent = 'Ссылка'; }, 1500); };
    });
  }
  function editorPanel() {
    var rows = profiles(true).map(function (p) {
      return '<li><b>' + esc(p.name) + '</b> <button class="btn ghost sm" data-copy="' + p.tid +
        '">Ссылка</button> <button class="btn ghost sm" data-revoke-editor="' + p.tid + '">Отозвать</button></li>';
    });
    return '<section class="box"><h2>Администраторы курса</h2><p>Именная ссылка открывает обе роли и позволяет редактировать уроки.</p>' +
      '<form id="editor-form" class="form"><input name="editorName" aria-label="Имя администратора" placeholder="Имя администратора" maxlength="80" required>' +
      '<button class="btn acc" type="submit">Создать ссылку администратора</button></form><div id="editor-result" role="status"></div>' +
      (rows.length ? '<ul class="editor-list">' + rows.join('') + '</ul>' : '') +
      '<p><a href="#/audit">Журнал правок →</a></p></section>';
  }
  function bindEditors() {
    var form = document.getElementById('editor-form');
    var result = document.getElementById('editor-result');
    form.onsubmit = async function (event) {
      event.preventDefault();
      var name = form.elements.namedItem('editorName').value.trim();
      if (!name) return;
      var button = form.querySelector('button'), tid = rid(4), token = rid(16);
      var key = 't.' + tid + '.p', patch = {};
      patch[key] = {name: name, role:'editor', token: token, created: new Date().toISOString()};
      button.disabled = true;
      try {
        await courseRequest(access, 'progress', patch);
        P[key] = patch[key];
        if (!form.isConnected) return;
        mentorPage();
        var invite = link(tid, token);
        var box = document.getElementById('editor-result');
        box.className = 'linkbox';
        box.textContent = invite;
        copy(invite);
      } catch (e) { result.textContent = e.message; button.disabled = false; }
    };
    document.querySelectorAll('[data-revoke-editor]').forEach(function (button) {
      button.onclick = async function () {
        var id = button.dataset.revokeEditor, p = prof(id), key = 't.' + id + '.p', patch = {};
        if (!confirm('Отозвать ссылку администратора «' + p.name + '»?')) return;
        patch[key] = Object.assign({}, p, {removed: new Date().toISOString()});
        button.disabled = true;
        try {
          await courseRequest(access, 'progress', patch);
          P[key] = patch[key];
          if (button.isConnected) mentorPage();
        } catch (e) { result.textContent = e.message; button.disabled = false; }
      };
    });
  }
  function changeLabel(key) {
    var parts = key.split('.'), id = parts[1], field = parts[0];
    var labels = {c:'Текст урока', cm:'Дополнительные материалы', ct:'Заголовок урока', cd:'Название дня'};
    var lesson = field === 'cd' ? null : findLesson(id), day = field === 'cd' ? findDay(id) : null;
    return (labels[field] || field) + ' · ' + (lesson ? LT(lesson.l) : day ? DT(day) : id);
  }
  function auditText(field, value) {
    if (value === null) return 'Исходная версия курса';
    if (!/^(?:c|cm)\./.test(field)) return value;
    var doc = new DOMParser().parseFromString(value, 'text/html');
    doc.body.querySelectorAll('a[href],iframe[src]').forEach(function (element) {
      element.append(' [' + (element.getAttribute('href') || element.getAttribute('src')) + ']');
    });
    doc.body.querySelectorAll('p,h3,h4,li,tr,dt,dd,br').forEach(function (element) { element.append('\n'); });
    return doc.body.textContent.trim() || 'Пустой текст';
  }
  function auditPage() {
    frame(side(null, ''), '<div class="crumbs"><a href="#/mentor">Кабинет супер-администратора</a></div><h1 class="t">Журнал правок</h1>' +
      '<p class="muted">Автор, время и изменения в уроках. Записи появляются после сохранения.</p><div id="audit-list" aria-live="polite"></div><button class="btn ghost" id="audit-more" hidden>Показать более ранние правки</button>');
    var list = document.getElementById('audit-list'), more = document.getElementById('audit-more');
    async function load(cursor) {
      more.disabled = true;
      if (!cursor) list.textContent = 'Загрузка…';
      try {
        var data = await courseRequest(access, 'audit', undefined, undefined, cursor);
        if (!list.isConnected) return;
        var html = data.entries.map(function (entry) {
          return '<details class="box"><summary><b>' + esc(entry.actor.name) + '</b> · ' + esc(new Date(entry.at).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', dateStyle: 'medium', timeStyle: 'short' })) + ' · Алматы' +
            ' · ' + esc(changeLabel(entry.changes[0].field)) + (entry.changes.length > 1 ? ' (+' + (entry.changes.length - 1) + ')' : '') + '</summary>' +
            entry.changes.map(function (change) {
              return '<h3>' + esc(changeLabel(change.field)) + '</h3><div class="audit-diff"><div><b>Было</b><pre>' +
                esc(auditText(change.field, change.before)) + '</pre></div><div><b>Стало</b><pre>' +
                esc(auditText(change.field, change.after)) + '</pre></div></div>';
            }).join('') + '</details>';
        }).join('');
        if (!cursor) list.textContent = '';
        if (html) list.insertAdjacentHTML('beforeend', html);
        else if (!cursor) list.textContent = 'Правок пока нет.';
        more.hidden = !data.next;
        more.onclick = function () { void load(data.next); };
      } catch (e) {
        if (!cursor) list.textContent = e.message;
        else status(e.message, 'err');
      } finally { more.disabled = false; }
    }
    void load();
  }
  function copy(s) { try { var pr = navigator.clipboard && navigator.clipboard.writeText(s); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
  function traineePage(tid) {
    var p = prof(tid); if (!p) { location.hash = '#/mentor'; return; }
    var s = stats(tid);
    var body = '<div class="crumbs"><a href="#/mentor">Кабинет наставника</a> / стажёр</div><h1 class="t">' + esc(p.name || 'Приглашение без имени') + '</h1>' +
      '<div class="box"><table class="tbl" style="margin:0"><tr><td>Роль</td><td>' + esc(K.roles[p.role] || '') + '</td></tr><tr><td>Наставник</td><td>' + esc(p.mentor || '—') + '</td></tr><tr><td>Старт</td><td>' + fmtD(p.start) + '</td></tr><tr><td>Прогресс</td><td><b>' + s.pct + '%</b> · уроков ' + s.lessons + ' из ' + s.lessonsTotal + '</td></tr><tr><td>Где сейчас</td><td>' + esc(s.stuck) + '</td></tr><tr><td>Последняя активность</td><td>' + fmt(s.last) + '</td></tr><tr><td>Личная ссылка</td><td><div class="linkbox" style="margin:0">' + esc(link(tid, p.token)) + '</div></td></tr></table></div>';
    K.days.concat([{ id: 'final', n: 'Итог', title: 'Итоговая аттестация', lessons: [], tasks: K.finalTasks }]).forEach(function (d) {
      var q = quiz(tid, d.id), tk = tasks(tid, d.id);
      body += '<div class="box"><h2>' + (d.id === 'final' ? 'Итоговая аттестация' : 'День ' + d.n + ' · ' + esc(DT(d))) + '</h2>';
      if (d.lessons.length) body += '<table class="tbl">' + d.lessons.filter(function (l) { return inRole(l, p.role); }).map(function (l) { var v = P['t.' + tid + '.l.' + l.id]; return '<tr><td><a href="#/l/' + l.id + '">' + esc(LT(l)) + '</a></td><td style="white-space:nowrap">' + (v ? '<span class="pill ok">' + fmt(v) + '</span>' : '<span class="pill">—</span>') + '</td></tr>'; }).join('') + '</table>';
      body += '<p style="margin:6px 0"><b>Задания:</b> ' + d.tasks.map(function (x, i) { if (!inRole(x, p.role)) return ''; return (tk[i] ? '<span class="pill ok">✓</span> ' : '<span class="pill">○</span> ') + esc(taskText(x)); }).filter(Boolean).join('<br>') + '</p>';
      body += '<p style="margin:6px 0"><b>Тест:</b> ' + (q ? (q.passed ? '<span class="pill ok">сдан</span>' : '<span class="pill bad">не сдан</span>') + ' лучший ' + q.best + '%, попыток ' + q.attempts + (q.viaRetry ? ', засчитан через повтор ошибок' : '') + ', ' + fmt(q.at) : '<span class="pill">не начат</span>') + '</p></div>';
    });
    body += '<div class="actions"><button class="btn ghost" id="rm">Убрать стажёра из списка</button></div>';
    frame(side(tid, ''), body);
    document.getElementById('rm').onclick = async function (event) {
      if (!confirm('Убрать ' + (p.name || 'приглашение') + ' из списка? Его ссылка перестанет работать.')) return;
      var np = Object.assign({}, p, { removed: new Date().toISOString() });
      var button = event.currentTarget, key = 't.' + tid + '.p', patch = {};
      patch[key] = np; button.disabled = true;
      try {
        await courseRequest(access, 'progress', patch);
        P[key] = np; location.hash = '#/mentor';
      } catch (e) {
        button.disabled = false; status(e.message, 'err');
      }
    };
  }

  boot();
})();
