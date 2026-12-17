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
  var access = null, queueKey = null, expiryTimer = null;
  var queue = {};           // неотправленные изменения прогресса
  var timer = null, srv = null, editing = false;
  var menuScrollTop = 0;

  /* ---------- утилиты ---------- */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]; }); };
  function lsGet(k, d) { try { var v = localStorage.getItem(LS + ':' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(LS + ':' + k, JSON.stringify(v)); } catch (e) {} }
  function rid(n) { var a = new Uint8Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function fmt(iso) { if (!iso) return '—'; var d = new Date(iso); return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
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
    var headers = { 'Content-Type': 'application/json' };
    var credentials = auth;
    if (auth.appToken) { headers.Authorization = 'Bearer ' + auth.appToken; credentials = {}; }
    var response = await fetch(API, {
      method: 'POST', headers: headers,
      body: JSON.stringify(Object.assign({ action: action, patch: patch, name: name, cursor: cursor }, credentials)),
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
    ME = role === 'trainee' ? data.id || auth.id : null;
    P = data.progress || {};
    C = data.content || {};
    srv = true;
    queueKey = 'queue:' + (ME || (role === 'editor' ? 'editor:' + (data.id || auth.id) : 'mentor'));
    queue = lsGet(queueKey, {});
    Object.keys(queue).forEach(function (key) { if (queue[key] === null) delete P[key]; else P[key] = queue[key]; });
    if (Object.keys(queue).length) void push();
    window.addEventListener('hashchange', render);
    function checkExpiry() {
      if (!data.expiresAt) return;
      var remaining = data.expiresAt - Date.now();
      if (remaining > 0) {
        expiryTimer = setTimeout(checkExpiry, Math.min(remaining, 86400000));
        return;
      }
      window.removeEventListener('hashchange', render);
      lsSet('me', null);
      lockScreen('Срок ссылки истёк. Если у вас есть постоянный доступ, войдите через App.');
    }
    clearTimeout(expiryTimer);
    if (!data.expiresAt || data.expiresAt > Date.now()) render();
    checkExpiry();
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
      status([401, 403, 410].includes(e.status) ? e.message : 'Нет связи. Прогресс сохранён на устройстве, отправим позже.', 'err');
      clearTimeout(timer);
      if (![401, 403, 410].includes(e.status)) timer = setTimeout(push, 8000);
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
  function practiceWeek(t, did) { return P['t.' + t + '.w.' + did]; }
  function practiceResult(t, did) { return P['t.' + t + '.s.' + did]; }
  function dayPassed(t, day) { return day.practice ? practiceWeek(t, day.id)?.outcome === 'passed' : !!quiz(t, day.id)?.passed; }
  function readyForReview(t, day) {
    var result = practiceResult(t, day.id);
    var role = reportRole(t);
    return !!result?.sale &&
      (role === 'host' || (result.leads >= day.salesWeek.leads && result.booked >= day.salesWeek.meetings)) &&
      (role === 'lead' || result.meetings >= day.salesWeek.meetings);
  }
  function testDayCount() { return K.days.filter(function (day) { return !day.practice; }).length; }
  function stats(t) {
    var fin = quiz(t, 'final');
    var days = K.days.filter(function (d) { return !d.practice || !fin?.passed || dayPassed(t, d); });
    var role = reportRole(t), all = allLessons(role).filter(function (x) { return days.includes(x.d); });
    var n = all.filter(function (x) { return done(t, x.l.id); }).length;
    var qp = days.filter(function (d) { return !d.practice && dayPassed(t, d); }).length;
    var total = all.length + days.length + 1;
    var got = n + days.filter(function (d) { return dayPassed(t, d); }).length + (fin?.passed ? 1 : 0);
    var last = null;
    Object.keys(P).forEach(function (k) {
      if (k.indexOf('t.' + t + '.') !== 0) return;
      var v = P[k], at = typeof v === 'string' ? v : (v && !Array.isArray(v) ? v.at || v.created : null);
      if (at && !isNaN(Date.parse(at)) && (!last || at > last)) last = at;
    });
    var stuck = '';
    for (var i = 0; i < days.length && !stuck; i++) {
      var d = days[i];
      var nl = d.lessons.filter(function (l) { return inRole(l, role) && !done(t, l.id); })[0];
      if (nl) { stuck = 'День ' + d.n + ': «' + LT(nl) + '»'; break; }
      var q = quiz(t, d.id);
      if (!dayPassed(t, d)) stuck = d.practice ? 'Ученичество' :
        'День ' + d.n + ': тест' + (q ? ' (лучший ' + q.best + '%, попыток ' + q.attempts + ')' : '');
    }
    if (!stuck) stuck = fin && fin.passed ? 'Курс пройден' : 'Итоговая аттестация';
    var outcome = practiceWeek(t, 'd6')?.outcome;
    if (outcome === 'failed') stuck = 'Стажировка завершена без зачёта';
    return { lessons: n, lessonsTotal: all.length, pct: Math.round(got / total * 100), last: last, stuck: stuck, qp: qp, fin: fin, outcome: outcome };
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
    clearInterval(practiceClock);
    document.body.classList.remove('navopen', 'edit');
    root.innerHTML = '<div class="lock"><div class="mark">P</div><h1>Курс продаж Pllato</h1>' +
      '<p class="muted">Откройте личную ссылку или войдите через App. Супер-администратор входит с паролем HR.</p>' +
      '<input type="password" id="pw" aria-label="Пароль HR" placeholder="Пароль HR" autocomplete="current-password"><button class="btn" id="go">Войти как супер-администратор</button>' +
      '<div class="err" id="err" role="status">' + esc(msg || '') + '</div></div>';
    document.querySelector('.lock').insertAdjacentHTML('beforeend', '<a class="btn ghost app-entry" href="' + appCourseUrl() + '">Войти через App</a>');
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
    if (qs.get('mode') === 'app') return openFromApp();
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
        if (e.status === 401 || e.status === 410) lsSet('me', null);
        return lockScreen(e.message);
      }
    }
    var saved = sessionStorage.getItem('kurs_admin_pw');
    if (saved) checkHr(saved, true); else lockScreen('');
  }

  function appCourseUrl() { return location.pathname + '?mode=app'; }
  async function openFromApp() {
    try {
      var api = await import('../pllato-kz-shared/pllato-api.js?v=20261028-storage');
      var session = api.getSession();
      if (!session?.token) {
        location.replace('/login.html?next=' + encodeURIComponent(appCourseUrl() + location.hash));
        return;
      }
      var auth = { appToken: session.token };
      var data = await courseRequest(auth, 'read');
      if (data.registrationPending) registerTrainee(auth);
      else openCourse(auth, 'trainee', data);
    } catch (e) {
      lockScreen(e.message);
    }
  }

  /* ---------- каркас ---------- */
  function navLink(label, url, current) {
    return '<a href="' + url + '"' + (current ? ' aria-current="page"' : '') + '>' + label + '</a>';
  }
  function adminTabs(active) {
    return '<nav class="admin-tabs" aria-label="Управление курсом">' +
      navLink('Стажёры', '#/mentor', active === 'trainees') +
      navLink('Администраторы', '#/editors', active === 'editors') +
      navLink('Журнал правок', '#/audit', active === 'audit') + '</nav>';
  }
  function frame(sideHtml, mainHtml) {
    clearInterval(practiceClock);
    var previousMenu = document.getElementById('side');
    if (previousMenu && previousMenu.clientHeight) menuScrollTop = previousMenu.scrollTop;
    document.body.classList.remove('navopen');
    var p = prof(ME);
    var who = MODE === 'trainee' ? [p?.name || 'Стажёр', K.roles[p?.role]].filter(Boolean).join(' · ')
      : MODE === 'editor' ? editorName + ' · Администратор курса' : 'Супер-администратор';
    var managing = !sideHtml;
    var tabs = MODE === 'mentor' ? '<nav class="workspace-tabs" aria-label="Разделы курса">' +
      navLink('Курс', '#/home', !managing) + navLink('Управление', '#/mentor', managing) + '</nav>' : '';
    root.innerHTML = '<header class="top"><div class="top-in">' +
      (managing ? '' : '<button class="btn ghost sm menu-btn" id="menu" aria-controls="side" aria-expanded="false">Уроки</button>') +
      '<div class="brand"><a href="#/home">Курс продаж Pllato</a><small>' + esc(who) + '</small></div>' + tabs +
      (editable() ? '<button class="btn ghost sm" id="logout">Выйти</button>' : '') +
      '</div></header><div class="wrap' + (managing ? ' managing' : '') + '">' +
      (managing ? '' : '<nav class="side" id="side" aria-label="Уроки курса">' + sideHtml + '</nav>') +
      '<main id="main"><div class="st" id="st" role="status">' + (srv === false ? 'Нет связи с сервером' : '') + '</div>' + mainHtml + '</main></div>';
    var top = document.querySelector('.top');
    document.body.style.setProperty('--course-header', top.offsetHeight + 'px');
    if (menuResize) menuResize.disconnect();
    menuResize = new ResizeObserver(function () {
      document.body.style.setProperty('--course-header', top.offsetHeight + 'px');
    });
    menuResize.observe(top);
    var logout = document.getElementById('logout');
    if (logout) logout.onclick = async function () {
      if (editing && !await flushContent()) return;
      sessionStorage.removeItem('kurs_admin_pw');
      lsSet('me', null);
      location.href = location.pathname + '?mode=admin';
    };
    if (!managing) bindCourseMenu();
    window.scrollTo(0, 0);
  }
  var menuResize, practiceClock;
  function bindCourseMenu() {
    var menu = document.getElementById('side'), toggle = document.getElementById('menu');
    var search = document.getElementById('lesson-search'), clear = document.getElementById('clear-lessons');
    menu.scrollTop = menuScrollTop;
    function closeMenu() {
      if (!document.body.classList.contains('navopen')) return;
      menuScrollTop = menu.scrollTop;
      document.body.classList.remove('navopen');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = 'Уроки';
    }
    toggle.onclick = function () {
      if (document.body.classList.contains('navopen')) { closeMenu(); return; }
      document.body.classList.add('navopen');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.textContent = 'Закрыть';
      menu.scrollTop = menuScrollTop;
    };
    menu.onclick = function (event) {
      if (event.target.closest('a')) closeMenu();
    };
    search.oninput = function () {
      var terms = search.value.toLocaleLowerCase('ru').trim().split(/\s+/);
      var count = 0;
      menu.querySelectorAll('.lesson-group').forEach(function (group) {
        var visible = 0;
        group.querySelectorAll('a').forEach(function (link) {
          var value = (group.firstElementChild.textContent + ' ' + link.textContent).toLocaleLowerCase('ru');
          link.hidden = !terms.every(function (term) { return value.includes(term); });
          if (!link.hidden) visible++;
        });
        group.hidden = !visible;
        count += visible;
      });
      clear.hidden = !search.value;
      document.getElementById('lesson-empty').hidden = count > 0;
      menu.scrollTop = 0;
    };
    clear.onclick = function () {
      search.value = '';
      search.oninput();
      search.focus();
    };
    root.onkeydown = function (event) {
      if (event.key === 'Escape' && document.body.classList.contains('navopen')) {
        closeMenu();
        toggle.focus();
      }
    };
  }
  function side(t, cur) {
    var h = '<div class="side-tools"><div class="side-heading">Оглавление</div>' +
      '<div class="search-field"><input type="search" id="lesson-search" aria-label="Поиск по урокам" placeholder="Найти урок"><button type="button" id="clear-lessons" aria-label="Очистить поиск по урокам" hidden>×</button></div>';
    if (t) {
      var s = stats(t);
      h += '<div class="prog"><div class="lbl"><span>Прогресс курса</span><b>' + s.pct + '%</b></div><progress max="100" value="' + s.pct + '" aria-label="Прогресс курса"></progress></div>';
    }
    h += '</div><p class="muted" id="lesson-empty" hidden>Уроки не найдены.</p>';
    h += '<a class="it' + (cur === 'home' ? ' cur" aria-current="page' : '') + '" href="#/home">Начало курса</a>';
    K.days.forEach(function (d) {
      h += '<section class="lesson-group"><div class="day">День ' + d.n + ' · ' + esc(DT(d)) + '</div>';
      d.lessons.forEach(function (l) {
        h += '<a class="it' + (cur === l.id ? ' cur" aria-current="page' : '') + '" href="#/l/' + l.id + '">' +
          '<span class="dot' + (t && done(t, l.id) ? ' done' : '') + '" aria-hidden="true"></span><span>' +
          esc(LT(l)) + roleBadge(l.role) + (t && done(t, l.id) ? '<span class="sr-only"> · изучено</span>' : '') + '</span></a>';
      });
      h += '<a class="it' + (cur === 'd:' + d.id ? ' cur" aria-current="page' : '') +
        '" href="#/d/' + d.id + '"><span class="dot q' + (t && dayPassed(t, d) ? ' done' : '') +
        '" aria-hidden="true"></span>' + (d.practice ? 'Задания и завершение' : 'Задания и тест дня') + '</a></section>';
    });
    var fin = t && quiz(t, 'final');
    h += '<section class="lesson-group"><div class="day">Итог</div><a class="it' + (cur === 'final' ? ' cur" aria-current="page' : '') +
      '" href="#/final"><span class="dot q' + (fin && fin.passed ? ' done' : (t && !allDaysPassed(t) ? ' locked' : '')) +
      '" aria-hidden="true"></span>Итоговая аттестация</a></section>';
    return h;
  }
  function allDaysPassed(t) { return quiz(t, 'final')?.passed || K.days.every(function (d) { return dayPassed(t, d); }); }
  function ctx() { return MODE === 'trainee' ? ME : VIEW; }

  /* ---------- маршрутизация ---------- */
  var displayedHash = '';
  async function render() {
    var target = location.hash;
    if (editing) {
      var saved = await flushContent();
      if (target !== location.hash) return;
      if (!saved) { history.replaceState(null, '', location.pathname + location.search + displayedHash); return; }
    }
    displayedHash = target;
    editing = false;
    document.body.classList.remove('edit');
    var h = target.replace(/^#\/?/, '').split('/');
    if (MODE === 'mentor') {
      VIEW = h[0] === 't' ? h[1] : null;
      if (h[0] === '' || h[0] === 'mentor') return mentorPage();
      if (h[0] === 'editors') return editorsPage();
      if (h[0] === 'audit') return auditPage();
      if (VIEW) return traineePage(VIEW);
    }
    if (h[0] === 'l' && h[1]) return lessonPage(h[1]);
    if (h[0] === 'd' && h[1]) return dayPage(h[1]);
    if (h[0] === 'final') return finalPage();
    return homePage();
  }

  /* ---------- страницы курса ---------- */
  function homePage() {
    var t = ctx(), p = t && prof(t);
    var progress = p ? stats(t) : null;
    var body = '<div class="course-intro"><h1 class="t">' + esc(K.title) + '</h1>';
    if (p) {
      var next = nextStep(t);
      body += '<p class="muted">' + esc(K.roles[reportRole(t)]) + (p.mentor ? ' · Наставник ' + esc(p.mentor) : '') + '</p>' +
        '<div class="resume"><div><b>' + (next ? 'Следующий шаг' : 'Курс пройден') + '</b><div>' +
        esc(next ? next.label : 'Все уроки и тесты пройдены') + '</div><small>' + progress.lessons + ' из ' + progress.lessonsTotal +
        ' уроков · тесты ' + progress.qp + ' из ' + testDayCount() + '</small></div><a class="btn acc" href="' +
        (next ? next.url : '#/final') + '">' + (next ? (progress.lessons ? 'Продолжить' : 'Начать') : 'Открыть аттестацию') + '</a></div>';
    } else {
      body += '<p class="muted">Материалы для лид-менеджеров и клоузеров, практика и тесты.</p>';
    }
    body += '</div><h2 class="section-title">Программа курса</h2><div class="course-days">' + K.days.map(function (d) {
      var count = t ? d.lessons.filter(function (l) { return done(t, l.id); }).length : 0;
      return '<article class="course-day"><span class="day-number">' + d.n + '</span><div><h3><a href="#/l/' + d.lessons[0].id +
        '">' + esc(DT(d)) + '</a></h3><p>' + esc(d.goal) + '</p><small>' + (t ? count + ' из ' + d.lessons.length + ' уроков' : 'Уроков ' + d.lessons.length) +
        '</small></div><a class="btn ghost sm" href="#/d/' + d.id + '">' +
        (d.practice ? (t && dayPassed(t, d) ? 'Ученичество завершено' : 'Практика') :
          (t && dayPassed(t, d) ? 'Тест сдан' : 'Задания и тест')) + '</a></article>';
    }).join('') + '</div><div class="actions"><a class="btn ghost" href="#/final">Итоговая аттестация</a></div>';
    frame(side(t, 'home'), body);
  }
  function nextStep(t) {
    if (quiz(t, 'final')?.passed) return null;
    for (var d of K.days) {
      var lesson = d.lessons.find(function (l) { return !done(t, l.id); });
      if (lesson) return { label: LT(lesson), url: '#/l/' + lesson.id };
      if (!dayPassed(t, d)) return { label: d.practice ? 'Ученичество · задания' : 'Задания и тест · День ' + d.n, url: '#/d/' + d.id };
    }
    return { label: 'Итоговая аттестация', url: '#/final' };
  }

  function recordingSection(recordings) {
    if (!recordings?.length) return '';
    return '<section class="content box course-recordings" aria-labelledby="course-recordings-title">' +
      '<h3 id="course-recordings-title">Примеры Zoom из архива Pllato</h3>' +
      recordings.map(function (recording) {
        return '<article class="course-recording"><h4>' + esc(recording.title) + '</h4>' +
          '<p class="muted">' + esc(recording.date) + ' по Алматы</p>' +
          '<p>' + esc(recording.prompt) + '</p>' +
          '<button type="button" class="btn acc" data-recording="' + esc(recording.id) +
          '" aria-label="Смотреть видео: ' + esc(recording.title) + '">Смотреть видео</button>' +
          '<video controls playsinline preload="none" hidden aria-label="' + esc(recording.title) + '"></video>' +
          '<p class="recording-status" aria-live="polite"></p></article>';
      }).join('') + '</section>';
  }

  async function playLessonRecording(lesson, button) {
    var card = button.closest('.course-recording');
    var video = card.querySelector('video');
    var message = card.querySelector('.recording-status');
    function retry(text) {
      video.hidden = true;
      button.hidden = false;
      button.disabled = false;
      message.textContent = text;
    }
    button.disabled = true;
    message.textContent = 'Открываю запись…';
    try {
      var data = await courseRequest(access, 'video', { lesson: lesson, recording: button.dataset.recording });
      if (!button.isConnected) return;
      var url = new URL(data.url);
      if (url.origin !== new URL(API).origin || !/^\/api\/zoom\/watch\/[a-f0-9]{64}\/media$/.test(url.pathname)) {
        throw new Error('Не удалось открыть запись');
      }
      video.onerror = function () { retry('Видео не загрузилось. Нажмите «Смотреть видео», чтобы повторить.'); };
      message.textContent = '';
      button.hidden = true;
      video.hidden = false;
      video.src = url.href;
      video.focus();
      video.play().catch(function () { /* Browser may require a click on the native play control. */ });
    } catch (error) {
      retry(error.status ? error.message : 'Не удалось открыть запись. Попробуйте ещё раз.');
    }
  }

  function lessonPage(id) {
    var x = findLesson(id); if (!x) return homePage();
    var t = ctx(), all = allLessons(), idx = all.findIndex(function (y) { return y.l.id === id; });
    var next = all[idx + 1], nextHref = next && next.d.id === x.d.id ? '#/l/' + next.l.id : '#/d/' + x.d.id;
    var isDone = t && done(t, id);
    var role = roleBadge(x.l.role);
    var materials = C['cm.' + id];
    materials = typeof materials === 'string' ? clean(materials) : x.l.materialsHtml;
    var previous = all[idx - 1];
    var body = '<div class="lesson-head"><div class="crumbs">День ' + x.d.n + ' · <span id="dtitle">' + esc(DT(x.d)) +
      '</span></div><h1 class="t" id="ltitle">' + esc(LT(x.l)) + '</h1><div class="lesson-meta">' + role +
      (isDone ? '<span class="pill ok">Изучено ' + fmt(P['t.' + t + '.l.' + id]) + '</span>' : '') +
      (editable() ? '<div class="edit-tools"><button class="btn ghost sm" id="edit">Редактировать урок</button>' +
        ((C['c.' + id] !== undefined || C['cm.' + id] !== undefined || C['ct.' + id] || C['cd.' + x.d.id]) ?
          '<button class="btn ghost sm" id="reset">Вернуть исходный</button>' : '') + '</div>' : '') + '</div></div>' +
      (editable() ? '<p class="edit-hint" id="ehint" hidden>Заголовки и текст можно изменить прямо на странице. Изменения сохраняются автоматически.</p>' : '') +
      '<div class="content" id="lesson">' + lessonHtml(x.l) + '</div>' +
      recordingSection(x.l.recordings) +
      (x.l.materialsHtml || materials ? '<section class="content box" id="materials" aria-label="Дополнительные материалы">' + (materials || '') + '</section>' : '') +
      '<div class="actions lesson-actions">' +
      (previous ? '<a class="btn ghost" href="#/l/' + previous.l.id + '">← Предыдущий</a>' : '') +
      '<div class="lesson-forward">' +
      (MODE === 'trainee' && !isDone ? '<button class="btn acc" id="learned">Изучил(а)</button>' : '') +
      '<a class="btn ghost" href="' + nextHref + '">' + (next && next.d.id === x.d.id ? 'Следующий урок →' :
        x.d.practice ? 'К заданиям ученичества →' : 'К заданиям и тесту дня →') + '</a></div>';
    body += '</div>';
    frame(side(t, id), body);
    root.querySelectorAll('.course-recording [data-recording]').forEach(function (button) {
      button.onclick = function () { void playLessonRecording(id, button); };
    });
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
      hint.hidden = false;
      btn.textContent = 'Сохранить и закрыть';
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
  function practiceStatus(t, day) {
    var week = practiceWeek(t, day.id);
    if (!week) return 'Наставник назначает дату начала зачётной недели.';
    if (week.outcome === 'passed') return 'Стажировка зачтена. Допущен(а) на пост.';
    if (week.outcome === 'failed') return 'Стажировка завершена без выхода на пост.';
    var state = practiceTiming(t, day, Date.now()).state;
    if (state === 'scheduled') return 'Зачётная неделя ещё не началась.';
    if (state === 'review') return 'Результат готов к проверке наставником.';
    if (state === 'overdue') return 'Зачётная неделя закончилась. Решение за наставником.';
    return 'Идёт зачётная неделя.';
  }
  var practiceStates = {
    running: 'В работе', review: 'На проверке', overdue: 'Срок истёк',
    passed: 'Зачтено', failed: 'Без зачёта', scheduled: 'Запланировано', unscheduled: 'Старт не назначен',
  };
  function practiceTiming(tid, day, now) {
    var week = practiceWeek(tid, day.id);
    if (!week) return { state: 'unscheduled', detail: '' };
    var start = Date.parse(week.start + 'T00:00:00+05:00');
    var end = week.endsAt;
    if (week.outcome) return { state: week.outcome, detail: 'Решение ' + localDate(Date.parse(week.at)) };
    if (now < start) return { state: 'scheduled', detail: 'Старт ' + localDate(start) };
    var complete = readyForReview(tid, day);
    if (now >= end) {
      var result = practiceResult(tid, day.id);
      var submitted = Date.parse(result?.metAt || result?.at);
      if (complete && submitted >= start && submitted < end) return { state: 'review', detail: 'Отчёт сдан в срок' };
      return { state: 'overdue', detail: complete && submitted >= end ? 'Результат внесён после срока' : 'Срок был до ' + localDate(end - 1) + ' включительно' };
    }
    var remaining = Math.max(1, Math.ceil((end - now) / 60000));
    var days = Math.floor(remaining / 1440);
    var hours = Math.floor(remaining % 1440 / 60);
    var time = days ? days + ' д ' + hours + ' ч' : hours + ' ч ' + remaining % 60 + ' мин';
    if (!hours && !days) time = remaining + ' мин';
    return { state: complete ? 'review' : 'running', detail: 'Осталось ' + time + ' · до ' + localDate(end - 1) + ' вкл.' };
  }
  function practiceCounters(tid, day) {
    var result = practiceResult(tid, day.id);
    var role = reportRole(tid);
    var targets = day.salesWeek;
    var counters = [];
    if (role !== 'host') counters.push(['Лиды', result?.leads ?? 0, targets.leads], ['Zoom назначено', result?.booked ?? 0, targets.meetings]);
    if (role !== 'lead') counters.push(['Zoom проведено', result?.meetings ?? 0, targets.meetings]);
    counters.push(['Сделка в отчёте', Number(Boolean(result?.sale)), 1]);
    return '<ul class="practice-counts">' + counters.map(function (metric) {
      return '<li>' + metric[0] + ' <b>' + esc(metric[1]) + '/' + metric[2] + '</b></li>';
    }).join('') + '</ul>';
  }
  function practiceTimingLabel(timing) {
    return '<span class="pill practice-' + timing.state + '">' + practiceStates[timing.state] + '</span>' +
      (timing.detail ? '<div class="muted">' + esc(timing.detail) + '</div>' : '');
  }
  function bindPracticeClock(update) {
    clearInterval(practiceClock);
    update();
    practiceClock = setInterval(update, 15000);
  }
  function practiceDates(week) {
    if (!week) return '';
    var format = new Intl.DateTimeFormat('ru-RU', {timeZone:'Asia/Almaty', day:'numeric', month:'long', year:'numeric'});
    var start = Date.parse(week.start + 'T00:00:00+05:00');
    return '<p class="muted">' + esc(format.format(start)) + ' — ' + esc(format.format(week.endsAt - 1)) + ' включительно · Алматы</p>';
  }
  function dayPage(did) {
    var d = findDay(did); if (!d) return homePage();
    var t = ctx(), q = t && quiz(t, did), tk = t ? tasks(t, did) : [];
    var undone = t ? d.lessons.filter(function (l) { return !done(t, l.id); }) : [];
    var body = '<div class="crumbs">День ' + d.n + ' · ' + esc(DT(d)) + '</div><h1 class="t">' +
      (d.practice ? 'Ученичество' : 'Задания и тест дня') + '</h1><div class="content">';
    if (!d.practice && MODE === 'trainee' && undone.length) body += '<p class="draft">Не отмечены уроки: ' + undone.map(function (l) { return '<a href="#/l/' + l.id + '">' + esc(LT(l)) + '</a>'; }).join(', ') + '. Тест можно пройти, но сначала лучше дочитать.</p>';
    var week = d.practice && practiceWeek(t, did);
    if (d.practice) {
      var practiceRole = reportRole(t);
      body += '<p>Зачётная неделя длится семь календарных дней.</p>' +
        (practiceRole === 'host' ? '' : '<p><b>Лидоруб.</b> Отработать 50 выданных лидов, назначить 10 Zoom-встреч и подтвердить одну оплаченную продажу из своего списка.</p>') +
        (practiceRole === 'lead' ? '' : '<p><b>Хантер (клоузер).</b> Провести 10 выделенных Zoom-встреч и закрыть одну оплаченную продажу.</p>') +
        '<p><a href="#/l/' + d.lessons[0].id + '">Порядок ученичества</a></p>';
    }
    body += '<div class="box"><h2>Практические задания</h2>' + d.tasks.map(function (s, i) {
      if (!s) return '';
      return '<label class="task"><input type="checkbox" data-i="' + i + '"' + (tk[i] ? ' checked' : '') +
        (MODE !== 'trainee' || week?.outcome ? ' disabled' : '') +
        '><span>' + esc(taskText(s)) + (s.role ? roleBadge(s.role) : '') + '</span></label>';
    }).join('');
    if (d.practice) {
      var result = practiceResult(t, did);
      var started = week && Date.now() >= Date.parse(week.start + 'T00:00:00+05:00');
      body += '</div><section class="box"><h2>Зачётная неделя</h2>' + practiceDates(week) +
        (week ? '<div id="practice-clock"></div>' : '') +
        '<p id="practice-status" aria-live="polite">' + esc(practiceStatus(t, d)) + '</p>';
      if (MODE === 'trainee' && started && !week.outcome) {
        body += '<form id="practice-result" class="invite-form">' +
          (practiceRole === 'host' ? '' : '<label class="field">Отработано лидов из 50<input type="number" name="leads" min="0" max="100" required value="' + esc(result?.leads ?? 0) + '"></label>' +
          '<label class="field">Назначено Zoom из 10<input type="number" name="booked" min="0" max="100" required value="' + esc(result?.booked ?? 0) + '"></label>') +
          (practiceRole === 'lead' ? '' : '<label class="field">Проведено Zoom из 10<input type="number" name="meetings" min="0" max="100" required value="' + esc(result?.meetings ?? 0) + '"></label>') +
          '<label class="field">Карточка CRM по оплаченной продаже<input name="sale" maxlength="200" placeholder="Ссылка или номер сделки" value="' + esc(result?.sale || '') + '"></label>' +
          '<button class="btn acc" type="submit">Сохранить результат</button></form>';
      }
      body += (t && dayPassed(t, d) ? '<a class="btn acc" href="#/final">К итоговой аттестации</a>' :
        (MODE === 'trainee' ? '<button class="btn ghost" id="refresh-practice">Обновить статус</button>' : '')) + '</section></div>';
    } else {
      body += '<p class="muted" style="font-size:13px;margin:8px 0 0">Отмечайте, когда выполнили. Записи и материалы отправляйте наставнику в WhatsApp.</p></div>' +
        '<div class="box" id="qbox"><h2>Тест дня ' + d.n + '</h2>' + quizSummary(q) + '<div id="quiz"></div></div></div>';
    }
    frame(side(t, 'd:' + did), body);
    document.querySelectorAll('.task input').forEach(function (cb) {
      cb.onchange = function () {
        var arr = d.tasks.map(function (_, i) { return !!tasks(ME, did)[i]; });
        arr[+cb.dataset.i] = cb.checked;
        setP('t.' + ME + '.k.' + did, arr);
        if (d.practice) document.getElementById('practice-status').textContent = practiceStatus(ME, d);
      };
    });
    if (!d.practice) return startQuiz(did, d.quiz, null);
    var clock = document.getElementById('practice-clock');
    if (clock) bindPracticeClock(function () {
      clock.innerHTML = practiceTimingLabel(practiceTiming(t, d, Date.now()));
    });
    var resultForm = document.getElementById('practice-result');
    if (resultForm) resultForm.onsubmit = async function (event) {
      event.preventDefault();
      var key = 't.' + ME + '.s.' + did;
      var result = {
        leads: Number(resultForm.elements.namedItem('leads')?.value || 0),
        booked: Number(resultForm.elements.namedItem('booked')?.value || 0),
        meetings: Number(resultForm.elements.namedItem('meetings')?.value || 0),
        sale: resultForm.elements.namedItem('sale').value.trim(),
      };
      var button = resultForm.querySelector('button');
      var message = document.getElementById('practice-status');
      button.disabled = true;
      try {
        var saved = await courseRequest(access, 'progress', { [key]: result });
        P[key] = saved.practiceResult || result;
        if (clock) clock.innerHTML = practiceTimingLabel(practiceTiming(t, d, Date.now()));
        message.textContent = 'Результат сохранён. ' + practiceStatus(ME, d);
      } catch (error) { message.textContent = error.message; }
      finally { button.disabled = false; }
    };
    var refresh = document.getElementById('refresh-practice');
    if (refresh) refresh.onclick = async function () {
      refresh.disabled = true;
      try {
        var data = await courseRequest(access, 'read');
        var key = 't.' + ME + '.w.' + did;
        P[key] = data.progress?.[key];
        if (refresh.isConnected) dayPage(did);
      } catch (error) {
        if (refresh.isConnected) document.getElementById('practice-status').textContent = error.message;
      } finally { refresh.disabled = false; }
    };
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
        }).join('') + '<div class="actions" style="margin-top:12px"><button class="btn acc" id="check">Проверить</button>' + (editable() ? '<span class="muted" style="font-size:13px">Пробный тест, результат не сохраняется</span>' : '') + '</div><div id="res" role="status"></div>';
      document.getElementById('check').onclick = function () {
        var unanswered = Array.from(box.querySelectorAll('.qq')).filter(function (question) { return !question.querySelector('input:checked'); });
        if (unanswered.length) {
          unanswered[0].querySelector('input').focus();
          document.getElementById('res').textContent = 'Ответьте на все вопросы. Осталось ' + unanswered.length + '.';
          return;
        }
        var right = 0, wrong = [];
        forms.forEach(function (f, n) {
          var el = box.querySelector('.qq[data-n="' + n + '"]'), sel = box.querySelector('input[name="q' + n + '"]:checked');
          var ok = sel && +sel.value === questions[f.i].a;
          el.classList.remove('ok', 'bad'); el.classList.add(ok ? 'ok' : 'bad');
          el.querySelectorAll('label').forEach(function (lb) { if (+lb.querySelector('input').value === questions[f.i].a) lb.classList.add('right'); });
          if (ok) right++; else wrong.push(f.i);
        });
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
        res.scrollIntoView({block:'nearest'});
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
      body += '<p class="draft">Сдайте тесты учебных дней и получите подтверждение ученичества от наставника.</p><table class="tbl"><tr><th>День</th><th>Статус</th></tr>' + K.days.map(function (d) {
        return '<tr><td><a href="#/d/' + d.id + '">День ' + d.n + ' · ' + esc(DT(d)) + '</a></td><td>' +
          (dayPassed(t, d) ? '<span class="pill ok">Завершён</span>' : '<span class="pill bad">Ожидает завершения</span>') + '</td></tr>';
      }).join('') + '</table></div>';
      return frame(side(t, 'final'), body);
    }
    body += '<p>' + K.finalCount + ' вопросов по учебным дням. Порог — ' + K.passPct + '%. Затем устная аттестация и ролевая игра с наставником.</p>';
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
  var traineeFilters = { search: '', role: '', status: '', practice: '' };
  function accessDate(profile) {
    var issued = Date.parse(profile.created || profile.registeredAt || profile.start || '');
    return Number.isFinite(issued) ? issued + 30 * 86400000 : 0;
  }
  function localDate(ms) {
    return new Date(ms).toLocaleDateString('ru-RU', { timeZone: 'Asia/Almaty' });
  }
  function accessLabel(p) {
    if (p.closed) return 'Доступ закрыт';
    if (p.appEmail) return 'Через App';
    if (Date.now() >= accessDate(p)) return 'Срок ссылки истёк';
    return 'До ' + localDate(accessDate(p));
  }
  function avatar(name) {
    var initials = (name || '').trim().split(/\s+/).slice(0, 2).map(function (part) { return part[0] || ''; }).join('').toUpperCase();
    return '<span class="avatar" aria-hidden="true">' + esc(initials || '·') + '</span>';
  }
  function accessStatus(p, s) {
    if (p.closed) return ['closed', 'Закрыт'];
    if (!p.appEmail && Date.now() >= accessDate(p)) return ['expired', 'Срок истёк'];
    if (p.registrationPending) return ['pending', 'Ждёт регистрации'];
    if (s.outcome === 'failed') return ['closed', 'Стажировка завершена'];
    if (s.fin && s.fin.passed) return ['done', 'Курс пройден'];
    if (s.outcome === 'passed') return ['active', 'Допущен(а) на пост'];
    return ['active', 'В обучении'];
  }
  function inviteResult(target, url) {
    target.innerHTML = '<label class="field">Личная ссылка<input class="linkbox" type="text" readonly value="' + esc(url) +
      '"></label><button class="btn ghost" type="button">Копировать ссылку</button>';
    var input = target.querySelector('input');
    input.onclick = function () { input.select(); };
    var button = target.querySelector('button');
    button.onclick = function () { void copyFor(button, url, input); };
    input.focus();
    input.select();
  }
  async function copyFor(button, url, input) {
    try {
      await navigator.clipboard.writeText(url);
      var caption = button.textContent;
      button.textContent = 'Скопировано';
      setTimeout(function () { button.textContent = caption; }, 1600);
    } catch {
      if (input) { input.focus(); input.select(); }
      else {
        var box = document.createElement('div');
        box.className = 'copy-fallback';
        button.insertAdjacentElement('afterend', box);
        inviteResult(box, url);
        button.disabled = true;
      }
    }
  }
  function bindCopyLinks() {
    document.querySelectorAll('[data-copy]').forEach(function (button) {
      button.onclick = function () {
        var p = prof(button.dataset.copy);
        var url = Date.now() < accessDate(p) ? link(button.dataset.copy, p.token) : location.origin + appCourseUrl();
        void copyFor(button, url);
      };
    });
  }
  function mentorPage() {
    var list = profiles(false);
    var practice = K.days.find(function (day) { return day.practice; });
    var paused = Boolean(P['settings.closed']);
    var today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Almaty' }).format(new Date());
    var body = adminTabs('trainees') + '<div class="page-head"><div><h1 class="t">Стажёры</h1><p class="muted">Приглашения, доступ и прогресс обучения.</p></div>' +
      '<button class="btn ghost" id="refresh-report">Обновить</button></div>' +
      '<div class="course-access"><div><b>' + (paused ? 'Обучение приостановлено' : 'Курс открыт') +
      '</b><div class="muted">' + (paused ? 'Стажёры увидят уведомление при входе.' : 'Стажёры входят по действующей ссылке или через App.') +
      '</div></div><button class="btn ghost" id="pause-course">' + (paused ? 'Открыть курс' : 'Приостановить курс') + '</button></div>' +
      '<details class="box invite-panel" id="invite-panel"><summary>Пригласить стажёра</summary><p class="muted">Ссылка действует 30 дней. Стажёр укажет имя и фамилию при входе.</p>' +
      '<form id="invite-form" class="invite-form"><label class="field">Роль<select id="fRole">' +
      Object.entries(K.roles).map(function (pair) { return '<option value="' + pair[0] + '"' + (pair[0] === 'both' ? ' selected' : '') + '>' + esc(pair[1]) + '</option>'; }).join('') +
      '</select></label><label class="field">Наставник<input id="fMentor" maxlength="80" placeholder="По желанию"></label>' +
      '<label class="field">Дата старта<input id="fStart" type="date" value="' + today + '"></label>' +
      '<button class="btn acc" id="add">Создать ссылку на 30 дней</button></form><div id="newlink" class="invite-result" aria-live="polite"></div></details>' +
      '<section class="box directory"><div class="page-head"><h2>Список стажёров</h2><span class="muted" id="trainee-count" aria-live="polite"></span></div>' +
      '<h3 class="practice-heading">Зачётная неделя <small class="muted">· Алматы</small></h3>' +
      '<div class="practice-filters" role="group" aria-label="Статус зачётной недели">' +
      Object.entries(Object.assign({'': 'Все'}, practiceStates)).map(function (pair) {
        return '<button type="button" class="btn ghost sm" data-practice-filter="' + pair[0] +
          '" aria-pressed="false">' + pair[1] + ' <b>0</b></button>';
      }).join('') + '</div>' +
      '<div class="directory-filters"><label class="field">Поиск<input type="search" id="trainee-search" placeholder="Имя, наставник или почта"></label>' +
      '<label class="field">Роль<select id="trainee-role"><option value="">Все роли</option>' +
      Object.entries(K.roles).map(function (pair) { return '<option value="' + pair[0] + '">' + esc(pair[1]) + '</option>'; }).join('') +
      '</select></label><label class="field">Статус<select id="trainee-status"><option value="">Все статусы</option><option value="pending">Ждёт регистрации</option>' +
      '<option value="active">В обучении</option><option value="done">Курс пройден</option><option value="expired">Срок ссылки истёк</option><option value="closed">Доступ закрыт</option></select></label>' +
      '<button class="btn ghost" id="reset-trainees" hidden>Сбросить</button></div><div id="trainee-rows"></div></section>';
    frame(null, body);
    var people = list.map(function (p) { return { p: p, s: stats(p.tid) }; });
    var search = document.getElementById('trainee-search'), role = document.getElementById('trainee-role'), state = document.getElementById('trainee-status');
    var reset = document.getElementById('reset-trainees');
    var rows = document.getElementById('trainee-rows');
    var practiceFilters = root.querySelectorAll('[data-practice-filter]');
    var renderedRows;
    search.value = traineeFilters.search;
    role.value = traineeFilters.role;
    state.value = traineeFilters.status;
    function drawRows() {
      Object.assign(traineeFilters, { search: search.value, role: role.value, status: state.value });
      var query = search.value.trim().toLowerCase();
      var now = Date.now(), counts = {};
      var matching = people.filter(function (row) {
        var p = row.p;
        return (!role.value || reportRole(p.tid) === role.value) && (!state.value || accessStatus(p, row.s)[0] === state.value) &&
          (!query || [p.name || 'Приглашение без имени', p.mentor, p.appEmail].join(' ').toLowerCase().includes(query));
      });
      var result = matching.filter(function (row) {
        row.timing = practiceTiming(row.p.tid, practice, now);
        counts[row.timing.state] = (counts[row.timing.state] || 0) + 1;
        return !traineeFilters.practice || row.timing.state === traineeFilters.practice;
      });
      practiceFilters.forEach(function (button) {
        var filter = button.dataset.practiceFilter;
        button.setAttribute('aria-pressed', String(filter === traineeFilters.practice));
        button.querySelector('b').textContent = filter ? counts[filter] || 0 : matching.length;
      });
      reset.hidden = !search.value && !role.value && !state.value && !traineeFilters.practice;
      var count = document.getElementById('trainee-count');
      var countLabel = result.length + ' из ' + people.length;
      if (count.textContent !== countLabel) count.textContent = countLabel;
      var markup = result.length ? result.map(function (row) {
        var p = row.p, s = row.s, info = accessStatus(p, s);
        return '<article class="person-row trainee-row"><div class="person-name">' + avatar(p.name) + '<div><a href="#/t/' + p.tid + '">' +
          esc(p.name || 'Приглашение без имени') + '</a><div class="muted">' + esc(K.roles[reportRole(p.tid)]) +
          (p.mentor ? ' · ' + esc(p.mentor) : '') +
          '</div></div></div><div class="person-progress"><b>' + s.pct + '%</b><progress max="100" value="' + s.pct +
          '" aria-label="Прогресс"></progress><small>Уроки ' + s.lessons + '/' + s.lessonsTotal + ' · тесты ' + s.qp + '/' + testDayCount() + '</small></div><div>' +
          '<span class="pill state-' + info[0] + '">' + info[1] + '</span><div class="muted">' + esc(accessLabel(p)) +
          '</div>' + (info[0] === 'active' ? '<div class="muted" title="' + esc(s.stuck) + '">' + esc(s.stuck) + '</div>' : '') +
          '</div><div class="person-practice"><b class="practice-caption">Зачётная неделя</b>' + practiceTimingLabel(row.timing) +
          (row.timing.state === 'unscheduled' ? '' : practiceCounters(p.tid, practice)) +
          '</div><div class="person-actions"><a class="btn ghost sm" href="#/t/' + p.tid + '">Открыть</a>' +
          (!p.closed && (p.appEmail || Date.now() < accessDate(p)) ? '<button class="btn ghost sm" data-copy="' + p.tid + '">Копировать ссылку</button>' : '') +
          '</div></article>';
      }).join('') : '<p class="empty">' + (list.length ? 'По этим фильтрам стажёры не найдены.' : 'Пригласите первого стажёра.') + '</p>';
      if (markup !== renderedRows) {
        rows.innerHTML = renderedRows = markup;
        bindCopyLinks();
      }
    }
    search.oninput = role.onchange = state.onchange = drawRows;
    practiceFilters.forEach(function (button) {
      button.onclick = function () { traineeFilters.practice = button.dataset.practiceFilter; drawRows(); };
    });
    reset.onclick = function () { search.value = role.value = state.value = traineeFilters.practice = ''; drawRows(); search.focus(); };
    bindPracticeClock(function () {
      if (!rows.isConnected) return clearInterval(practiceClock);
      if (!rows.contains(document.activeElement)) drawRows();
    });
    document.getElementById('invite-form').onsubmit = async function (event) {
      event.preventDefault();
      var add = document.getElementById('add'), result = document.getElementById('newlink');
      add.disabled = true;
      var tid = rid(4), token = rid(16);
      var p = { name: '', registrationPending: true, role: document.getElementById('fRole').value,
        mentor: document.getElementById('fMentor').value.trim(), start: document.getElementById('fStart').value,
        token: token, created: new Date().toISOString() };
      var key = 't.' + tid + '.p', patch = { [key]: p };
      try {
        await courseRequest(access, 'progress', patch);
        P[key] = p;
        if (!add.isConnected) return;
        people.unshift({p: Object.assign({tid: tid}, p), s: stats(tid)});
        drawRows();
        inviteResult(result, link(tid, token));
      } catch (e) {
        result.textContent = 'Ссылка не создана. ' + e.message;
      } finally { add.disabled = false; }
    };
    document.getElementById('refresh-report').onclick = async function (event) {
      var button = event.currentTarget;
      button.disabled = true;
      try {
        var data = await courseRequest(access, 'read');
        P = data.progress;
        C = data.content;
        if (button.isConnected) { mentorPage(); status('Список обновлён', 'ok'); }
      } catch (e) {
        if (button.isConnected) { status(e.message, 'err'); button.disabled = false; }
      }
    };
    document.getElementById('pause-course').onclick = async function (event) {
      if (!paused && !confirm('Приостановить обучение для всех стажёров? Прогресс сохранится.')) return;
      var button = event.currentTarget;
      button.disabled = true;
      try {
        await courseRequest(access, 'progress', {'settings.closed': !paused});
        P['settings.closed'] = !paused;
        if (button.isConnected) mentorPage();
      } catch (e) { status(e.message, 'err'); button.disabled = false; }
    };
  }
  function editorsPage() {
    var rows = profiles(true).map(function (p) {
      return '<article class="person-row editor-row"><div class="person-name">' + avatar(p.name) + '<div><b>' +
        esc(p.name) + '</b><div class="muted">' + esc(p.appEmail || accessLabel(p)) + '</div></div></div>' +
        '<div class="person-actions">' + (p.appEmail || Date.now() < accessDate(p) ? '<button class="btn ghost sm" data-copy="' + p.tid +
        '">Копировать ссылку</button>' : '') + '<button class="btn ghost sm" data-revoke-editor="' + p.tid + '">Отозвать доступ</button></div></article>';
    });
    frame(null, adminTabs('editors') + '<div class="page-head"><div><h1 class="t">Администраторы</h1><p class="muted">Редакторы видят обе роли и могут править уроки.</p></div></div>' +
      '<section class="box"><h2>Добавить администратора</h2><form id="editor-form" class="invite-form">' +
      '<label class="field">Имя администратора<input name="editorName" maxlength="80" required></label>' +
      '<label class="field">Почта в App<input name="editorEmail" type="email" maxlength="254" placeholder="Для постоянного доступа"></label>' +
      '<button class="btn acc" type="submit">Создать ссылку администратора</button></form><p class="muted">Ссылка действует 30 дней. Для постоянного входа укажите почту аккаунта с доступом к курсу в App.</p>' +
      '<div id="editor-result" class="invite-result" aria-live="polite"></div></section>' +
      '<section class="box directory"><h2>Редакторы курса</h2>' + (rows.length ? rows.join('') : '<p class="empty">Редакторов пока нет.</p>') + '</section>');
    bindCopyLinks();
    var form = document.getElementById('editor-form'), result = document.getElementById('editor-result');
    form.onsubmit = async function (event) {
      event.preventDefault();
      var name = form.elements.namedItem('editorName').value.trim();
      if (!name) return;
      var button = form.querySelector('button'), tid = rid(4), token = rid(16);
      var key = 't.' + tid + '.p';
      var patch = { [key]: {name: name, role:'editor', token: token, created: new Date().toISOString(),
        appEmail: form.elements.namedItem('editorEmail').value.trim().toLowerCase()} };
      button.disabled = true;
      try {
        await courseRequest(access, 'progress', patch);
        P[key] = patch[key];
        if (!form.isConnected) return;
        editorsPage();
        inviteResult(document.getElementById('editor-result'), link(tid, token));
      } catch (e) { result.textContent = e.message; button.disabled = false; }
    };
    document.querySelectorAll('[data-revoke-editor]').forEach(function (button) {
      button.onclick = async function () {
        var id = button.dataset.revokeEditor, p = prof(id), key = 't.' + id + '.p';
        if (!confirm('Отозвать доступ администратора «' + p.name + '»?')) return;
        var patch = { [key]: Object.assign({}, p, {removed: new Date().toISOString()}) };
        button.disabled = true;
        try {
          await courseRequest(access, 'progress', patch);
          P[key] = patch[key];
          if (button.isConnected) editorsPage();
        } catch (e) { status(e.message, 'err'); button.disabled = false; }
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
    frame(null, adminTabs('audit') + '<h1 class="t">Журнал правок</h1>' +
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
  function traineePage(tid) {
    var p = prof(tid); if (!p || p.removed || p.role === 'editor') { location.hash = '#/mentor'; return; }
    var s = stats(tid), valid = Date.now() < accessDate(p);
    var practice = K.days.find(function (day) { return day.practice; });
    var body = adminTabs('trainees') + '<div class="crumbs"><a href="#/mentor">← Все стажёры</a></div><div class="page-head"><div><h1 class="t">' +
      esc(p.name || 'Приглашение без имени') + '</h1><p class="muted">' + esc(K.roles[reportRole(tid)]) + '</p></div></div>' +
      '<section class="box report-overview"><div><h2>Прогресс</h2><b>' + s.pct + '%</b><progress max="100" value="' + s.pct +
      '" aria-label="Прогресс стажёра"></progress><p>уроков ' + s.lessons + ' из ' + s.lessonsTotal + ' · тесты ' + s.qp + ' из ' + testDayCount() +
      '</p><p>' + esc(s.stuck) + '</p><small class="muted">Последняя активность ' + fmt(s.last) + '</small></div>' +
      '<div><h2>Стажировка</h2><dl class="gl"><dt>Наставник</dt><dd>' + esc(p.mentor || 'Не назначен') +
      '</dd><dt>Зачётная неделя</dt><dd><div id="mentor-practice-clock"></div>' +
      practiceCounters(tid, practice) + '</dd></dl></div></section>' +
      '<section class="box"><h2>Доступ к курсу</h2><p><b>' + esc(accessLabel(p)) + '</b></p><div class="person-actions">' +
      (valid && !p.closed ? '<button class="btn ghost sm" data-temp-link>Копировать временную ссылку · до ' + localDate(accessDate(p)) + '</button>' : '') +
      (p.appEmail && !p.closed ? '<button class="btn ghost sm" data-app-link>Копировать ссылку для App</button>' : '') +
      '<button class="btn ghost sm" id="rm">' + (p.closed ? 'Снять блокировку' : 'Закрыть доступ') + '</button></div>' +
      '<form class="invite-form" id="bind-app"><label class="field">Почта аккаунта App<input name="email" type="email" maxlength="254" value="' +
      esc(p.appEmail || '') + '" placeholder="name@company.kz"></label><button class="btn acc sm">Сохранить</button></form>' +
      '<p class="muted">Постоянный вход работает для этой почты с правом «Курс продаж» в App. Чтобы убрать привязку, очистите поле и сохраните.</p></section>' +
      '<h2 class="section-title">Отчёт по дням</h2>';
    K.days.concat([{ id: 'final', n: 'Итог', title: 'Итоговая аттестация', lessons: [], tasks: K.finalTasks }]).forEach(function (d) {
      var q = quiz(tid, d.id), tk = tasks(tid, d.id);
      body += '<details class="box report-day"><summary>' + (d.id === 'final' ? 'Итоговая аттестация' : 'День ' + d.n + ' · ' + esc(DT(d))) +
        '<span class="pill ' + (dayPassed(tid, d) ? 'ok' : '') + '">' + (dayPassed(tid, d) ? 'Завершён' :
          d.practice ? practiceStates[practiceTiming(tid, d, Date.now()).state] :
            q ? q.best + '%' : 'Не начат') + '</span></summary>';
      if (d.lessons.length) body += '<table class="tbl">' + d.lessons.filter(function (l) { return inRole(l, p.role); }).map(function (l) { var v = P['t.' + tid + '.l.' + l.id]; return '<tr><td><a href="#/l/' + l.id + '">' + esc(LT(l)) + '</a></td><td style="white-space:nowrap">' + (v ? '<span class="pill ok">' + fmt(v) + '</span>' : '<span class="pill">—</span>') + '</td></tr>'; }).join('') + '</table>';
      body += '<p style="margin:6px 0"><b>Задания:</b> ' + d.tasks.map(function (x, i) { if (!inRole(x, p.role)) return ''; return (tk[i] ? '<span class="pill ok">✓</span> ' : '<span class="pill">○</span> ') + esc(taskText(x)); }).filter(Boolean).join('<br>') + '</p>';
      if (d.practice) {
        var week = practiceWeek(tid, d.id), result = practiceResult(tid, d.id);
        var practiceRole = reportRole(tid);
        body += '<h3>Зачётная неделя</h3>' + practiceDates(week) +
          '<p>' + (practiceRole === 'host' ? '' : 'Отработано лидов: <b>' + esc(result?.leads ?? 0) + '/50</b> · Назначено Zoom: <b>' + esc(result?.booked ?? 0) + '/10</b> · ') +
          (practiceRole === 'lead' ? '' : 'Проведено Zoom: <b>' + esc(result?.meetings ?? 0) + '/10</b> · ') +
          'Сделка: ' + esc(result?.sale || 'ещё не указана') +
          '</p><p aria-live="polite" id="mentor-practice-status">' + esc(practiceStatus(tid, d)) + '</p>';
        if (!week?.outcome) {
          if (!result) body += '<form class="invite-form" id="start-practice"><label class="field">Начало недели<input type="date" name="start" required value="' +
            esc(week?.start || new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10)) + '"></label>' +
            '<button type="submit" class="btn acc sm">' + (week ? 'Изменить дату' : 'Назначить неделю') + '</button></form>';
          if (week) body += '<div class="person-actions"><button class="btn acc sm" data-practice-outcome="passed"' +
            (readyForReview(tid, d) ? '' : ' disabled') + '>Зачесть и допустить на пост</button>' +
            '<button class="btn ghost sm" data-practice-outcome="failed"' +
            (Date.now() >= week.endsAt ? '' : ' disabled') + '>Завершить стажировку</button></div>';
        }
        body += '</details>';
      } else {
        body += '<p style="margin:6px 0"><b>Тест:</b> ' + (q ? (q.passed ? '<span class="pill ok">сдан</span>' : '<span class="pill bad">не сдан</span>') + ' лучший ' + q.best + '%, попыток ' + q.attempts + (q.viaRetry ? ', засчитан через повтор ошибок' : '') + ', ' + fmt(q.at) : '<span class="pill">не начат</span>') + '</p></details>';
      }
    });
    frame(null, body);
    var clock = document.getElementById('mentor-practice-clock');
    bindPracticeClock(function () {
      var timing = practiceTiming(tid, practice, Date.now());
      clock.innerHTML = practiceTimingLabel(timing);
      var summary = document.getElementById('mentor-practice-status').closest('details').querySelector('summary .pill');
      if (timing.state !== 'passed') summary.textContent = practiceStates[timing.state];
      var finish = root.querySelector('[data-practice-outcome="failed"]');
      var week = practiceWeek(tid, practice.id);
      if (finish && Date.now() >= week.endsAt && finish.dataset.saving !== 'true') finish.disabled = false;
    });
    async function saveWeek(button, update) {
      var key = 't.' + tid + '.w.' + practice.id;
      button.disabled = true;
      button.dataset.saving = 'true';
      var message = document.getElementById('mentor-practice-status');
      try {
        await courseRequest(access, 'progress', { [key]: update });
        var data = await courseRequest(access, 'read');
        P[key] = data.progress?.[key];
        if (button.isConnected) {
          traineePage(tid);
          document.getElementById('mentor-practice-status').closest('details').open = true;
          status('Результат сохранён', 'ok');
        }
      } catch (error) {
        if (message.isConnected) message.textContent = error.message;
      } finally { button.disabled = false; delete button.dataset.saving; }
    }
    var startPractice = document.getElementById('start-practice');
    if (startPractice) startPractice.onsubmit = function (event) {
      event.preventDefault();
      void saveWeek(startPractice.querySelector('button'), { start: startPractice.elements.namedItem('start').value });
    };
    root.querySelectorAll('[data-practice-outcome]').forEach(function (button) {
      button.onclick = function () {
        var outcome = button.dataset.practiceOutcome;
        var question = outcome === 'passed' ? 'Подтвердить, что стажёр выполнил норму своей роли и сделал оплаченную продажу за неделю?' :
          'Завершить стажировку без зачёта и допуска на пост?';
        if (confirm(question)) void saveWeek(button, { outcome: outcome });
      };
    });
    var temp = document.querySelector('[data-temp-link]'), permanent = document.querySelector('[data-app-link]');
    if (temp) temp.onclick = function () { void copyFor(temp, link(tid, p.token)); };
    if (permanent) permanent.onclick = function () { void copyFor(permanent, location.origin + appCourseUrl()); };
    var key = 't.' + tid + '.p';
    async function update(button, change) {
      button.disabled = true;
      var profile = Object.assign({}, p, change);
      try {
        await courseRequest(access, 'progress', { [key]: profile });
        P[key] = profile;
        if (button.isConnected) { traineePage(tid); status('Доступ обновлён', 'ok'); }
      } catch (e) { button.disabled = false; status(e.message, 'err'); }
    }
    document.getElementById('bind-app').onsubmit = function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      void update(form.querySelector('button'), { appEmail: form.elements.namedItem('email').value.trim().toLowerCase() });
    };
    document.getElementById('rm').onclick = function (event) {
      if (!p.closed && !confirm('Закрыть доступ к курсу? Прогресс и результаты сохранятся.')) return;
      void update(event.currentTarget, { closed: !p.closed });
    };
  }

  boot();
})();
