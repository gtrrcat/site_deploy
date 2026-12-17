/* KOLO BRANI v7: звук, прогресс и достижения, карта, библиотека, испытание, хроника */
(function () {
  "use strict";
  if (typeof MUSEUM === "undefined") return;
  var PAGE = document.body.getAttribute("data-page") || "index";

  /* ---------- утилиты ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function byId(a, id) { for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function fig(id) { return byId(MUSEUM.figures, id); }
  function loc(id) { return byId(MUSEUM.locations, id); }
  function fac(id) { return byId(MUSEUM.factions, id); }
  function url(id) { return "object.html?id=" + encodeURIComponent(id); }
  function param(k) { return new URLSearchParams(location.search).get(k) || ""; }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function sentence(t) { var m = /^(.+?[.!?])(\s|$)/.exec(t || ""); return m ? m[1] : (t || ""); }
  function toast(msg) {
    var t = document.getElementById("museum-toast");
    if (!t) { t = document.createElement("div"); t.id = "museum-toast"; t.className = "museum-toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("is-visible"); clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove("is-visible"); }, 2800);
  }
  function banner(kicker, title, text, img) {
    return '<section class="page-banner" style="--page-banner-image:url(\'' + esc(img) + '\')"><div class="page-banner-content"><span class="eyebrow">' + esc(kicker) + "</span><h1>" + esc(title) + "</h1><p>" + esc(text) + "</p></div></section>";
  }

  /* ---------- ЗВУК: Web Audio, сэмплы встроены в sounds.js (работает и с file://) ---------- */
  var snd = { ctx: null, buf: {} };
  function soundOn() { try { return localStorage.getItem("kb_sound") === "on"; } catch (e) { return false; } }
  function audio() {
    if (!snd.ctx) {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      snd.ctx = new C();
      ["click", "fav"].forEach(function (k) {
        var src = (window.KB_SND || {})[k]; if (!src) return;
        try {
          var b = atob(src.split(",")[1]), u = new Uint8Array(b.length);
          for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
          snd.ctx.decodeAudioData(u.buffer, function (buf) { snd.buf[k] = buf; }, function () {});
        } catch (e) {}
      });
    }
    if (snd.ctx.state === "suspended") snd.ctx.resume();
    return snd.ctx;
  }
  function beep(c) {
    var t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(320, t + 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.14);
  }
  function play(kind) {
    if (!soundOn()) return;
    var c = audio(); if (!c) return;
    window.__kbPlays = (window.__kbPlays || 0) + 1;
    var b = snd.buf[kind]; if (!b) { beep(c); return; }
    var s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; g.gain.value = kind === "fav" ? 0.55 : 0.5; s.connect(g); g.connect(c.destination); s.start(0);
  }
  var SEL = 'a[href], button, [role="button"], [role="option"], [role="tab"], summary, label, select, input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"], [data-sound], .card, .map-pin, .explore-tile, .route-tile';
  function clickable(t) {
    var e = t;
    for (var i = 0; e && e.nodeType === 1 && i < 7; i++, e = e.parentElement) {
      if (e.disabled || e.getAttribute("aria-disabled") === "true") return null;
      if (e.matches(SEL)) return e;
      try { if (getComputedStyle(e).cursor === "pointer") return e; } catch (x) {}
    }
    return null;
  }
  function initSound() {
    var tg = document.getElementById("sound-toggle");
    function paint() {
      if (!tg) return; var on = soundOn();
      tg.setAttribute("aria-pressed", String(on)); tg.classList.toggle("is-sound-on", on);
      tg.setAttribute("aria-label", on ? "Выключить звуковые отклики" : "Включить звуковые отклики");
      tg.innerHTML = '<span class="sound-toggle-icon" aria-hidden="true">' + (on ? "♫" : "♪") + "</span><span>" + (on ? "Звук включён" : "Звук выключен") + "</span>";
    }
    if (tg) tg.addEventListener("click", function () { try { localStorage.setItem("kb_sound", soundOn() ? "off" : "on"); } catch (e) {} paint(); play("click"); });
    paint();
    function handle(ev) {
      var el = clickable(ev.target); if (!el || el.id === "sound-toggle") return;
      if (/^(text|search|email|number|password|url)$/i.test(el.type || "")) return;
      play(el.closest("[data-favorite-id]") ? "fav" : "click");
    }
    document.addEventListener("pointerdown", function (e) { if (e.button === 0 || e.pointerType === "touch") handle(e); }, true);
    document.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") handle(e); }, true);
    /* переход по ссылке ждёт, пока звук доиграет, иначе страница выгружается и обрывает его */
    document.addEventListener("click", function (e) {
      if (!soundOn() || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      var h = a.getAttribute("href") || "";
      if (!h || h.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(h)) return;
      if (a.protocol !== location.protocol || a.host !== location.host) return;
      e.preventDefault(); setTimeout(function () { location.href = a.href; }, 190);
    });
  }

  /* ---------- ПРОГРЕСС И ДОСТИЖЕНИЯ ---------- */
  var P = load("kb_progress", null) || {};
  P.seen = P.seen || {}; P.studied = P.studied || {}; P.books = P.books || {}; P.quiz = P.quiz || { best: 0, runs: 0 }; P.ach = P.ach || {};
  function saveP() { save("kb_progress", P); }
  var BOOKS = [
    { id: "circle", title: "Круг Брани", blurb: "Как три рода поделили землю, не пролив ни капли крови, и придумали игру.", pages: [
      ["Первая межа", "В год, когда Студенец вышел из берегов, три рода сошлись у Межевого Брода делить землю. Ни один не имел права первым поднять оружие: любая кровь у воды считалась проклятой. Старейшины решили иначе: начертить на плоском камне круг и сыграть, чтобы никто не пролил ни капли."],
      ["Три рода", "Дружина Межного Камня принесла камень и огонь. Чащобный Сход пришёл с корнями и нитью. Студёная Заводь выплыла из камыша со льдом и светом. Каждый род выставил фигуры, и каждая повторяла то, что умела в жизни: сторож стоял стеной, пряха била издалека, вестник слушал воду."],
      ["Правило шага", "Так родилось главное правило Коло Брани: фигура ходит так, как жила. Тот, кто привык стоять, не умеет отступать. Тот, кто привык скользить по камышу, не умеет держать строй. У каждого хода есть причина, а у каждой причины есть история, и разделить их нельзя."],
      ["Круг замыкается", "С тех пор споры о земле решаются не мечом, а на круге. Игра пережила пожар острога, ледоход и три поколения. Говорят, пока в Коло Брани играют хотя бы вдвоём, Межа держится, а значит, жив и весь этот мир."]
    ] },
    { id: "zvonar", title: "Заметки Верстового Звонаря", blurb: "Дневник дозорного с Межи: туман, камыш и колокол, который отмеряет версты.", pages: [
      ["Первая верста", "Записываю, потому что иначе забуду: сегодня туман пришёл раньше колокола. Я отбил десять ударов, и берег ответил лишь эхом. Значит, кто-то уже стоит на воде, а Заводь, как всегда, не здоровается."],
      ["Камыш", "Скользун прошёл мимо, не потревожив ни одной былинки. Я понял это лишь потому, что утки не взлетели. Сход говорит, будто у Заводи нет следов. Неправда: следы есть, но только на воде, а вода никому ничего не рассказывает."],
      ["Пепельный Стан", "Видел зарево над Станом. Пряха не стреляет, пока не натянет нить между двумя берёзами, и никто не знает, где она её прячет. Зольник держит очаг так, словно в нём вся его родня. Может, так оно и есть."],
      ["Последний удар", "Если ты читаешь это, колокол уже в твоей руке. Бей редко и громко: верста, две, три. Звон отмеряет межу, а межа держит всех: и нас, и Сход, и Заводь. Колокол звонит не по врагу, а по тому, что стоит у тебя за спиной."]
    ] }
  ];
  function totals() {
    var seenF = MUSEUM.figures.filter(function (f) { return P.seen[f.id]; }).length;
    var studF = MUSEUM.figures.filter(function (f) { return P.studied[f.id]; }).length;
    var seenL = MUSEUM.locations.filter(function (l) { return P.seen[l.id]; }).length;
    var seenA = MUSEUM.factions.filter(function (f) { return P.seen[f.id]; }).length;
    var booksDone = BOOKS.filter(function (b) { return (P.books[b.id] || 0) >= b.pages.length; }).length;
    return { seenF: seenF, studF: studF, seenL: seenL, seenA: seenA, booksDone: booksDone, points: seenF + seenL + seenA + studF * 2 + booksDone * 3 + (P.quiz.best || 0) };
  }
  var RANKS = [[0, "Новичок"], [10, "Дозорный"], [25, "Хранитель межи"], [45, "Летописец"], [65, "Мастер Коло"]];
  function rank(p) { var r = RANKS[0], n = null; for (var i = 0; i < RANKS.length; i++) { if (p >= RANKS[i][0]) { r = RANKS[i]; n = RANKS[i + 1] || null; } } return { name: r[1], next: n }; }
  var ACH = [
    { id: "first", t: "Первый шаг", d: "Откройте любую карточку экспоната", f: function () { return Object.keys(P.seen).length >= 1; } },
    { id: "allfac", t: "Три знамени", d: "Откройте по фигуре из каждой фракции", f: function () { return MUSEUM.factions.every(function (a) { return MUSEUM.figures.some(function (f) { return f.factionId === a.id && P.seen[f.id]; }); }); } },
    { id: "cart", t: "Картограф", d: "Откройте все земли", f: function () { return MUSEUM.locations.every(function (l) { return P.seen[l.id]; }); } },
    { id: "coll", t: "Коллекционер", d: "Добавьте в избранное 3 фигуры", f: function () { return load("kb_favorites", []).length >= 3; } },
    { id: "study5", t: "Прилежный читатель", d: "Изучите 5 фигур", f: function () { return totals().studF >= 5; } },
    { id: "full", t: "Полное собрание", d: "Откройте все фигуры", f: function () { return totals().seenF >= MUSEUM.figures.length; } },
    { id: "books", t: "Хранитель книг", d: "Дочитайте все книги библиотеки", f: function () { return totals().booksDone >= BOOKS.length; } },
    { id: "quiz8", t: "Знаток мира", d: "Наберите 8 из 10 в испытании", f: function () { return (P.quiz.best || 0) >= 8; } }
  ].concat(MUSEUM.factions.map(function (a) {
    return { id: "m-" + a.id, t: "Знаток: " + a.name, d: "Изучите всех фигур фракции", f: function () { var fs = MUSEUM.figures.filter(function (x) { return x.factionId === a.id; }); return fs.length > 0 && fs.every(function (x) { return P.studied[x.id]; }); } };
  }));
  /* уведомление о достижении: не блокирует страницу, закрывается само или крестиком, звук только при включённом звуке */
  function chime() {
    if (!soundOn()) return; var c = audio(); if (!c) return;
    window.__kbPlays = (window.__kbPlays || 0) + 1;
    [659.25, 783.99, 1046.5].forEach(function (f, i) {
      var t = c.currentTime + i * 0.11, o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.65);
    });
  }
  function achOff() { try { return localStorage.getItem("kb_ach_off") === "1"; } catch (e) { return false; } }
  function achPop(a) {
    if (achOff()) return;
    var st = document.getElementById("ach-stack");
    if (!st) { st = document.createElement("div"); st.id = "ach-stack"; st.className = "ach-stack"; st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite"); document.body.appendChild(st); }
    var el = document.createElement("div"); el.className = "ach-pop";
    el.innerHTML = '<span class="ach-pop-icon" aria-hidden="true">✦</span><div class="ach-pop-text"><small>Достижение получено</small><strong>' + esc(a.t) + "</strong><span>" + esc(a.d) + '</span><a href="chronicle.html">Открыть хронику</a></div><button type="button" class="ach-pop-close" aria-label="Закрыть уведомление">×</button>';
    st.appendChild(el); chime();
    var timer;
    function close() { clearTimeout(timer); el.classList.add("is-out"); setTimeout(function () { el.remove(); }, 380); }
    function arm() { timer = setTimeout(close, 6500); }
    arm(); el.addEventListener("mouseenter", function () { clearTimeout(timer); }); el.addEventListener("mouseleave", arm);
    el.querySelector(".ach-pop-close").addEventListener("click", close);
  }
  function check() {
    var n = 0;
    ACH.forEach(function (a) { if (!P.ach[a.id] && a.f()) { P.ach[a.id] = Date.now(); setTimeout(function () { achPop(a); }, n * 900); n++; } });
    saveP();
  }
  function trackObject() {
    var id = param("id"), o = fig(id) || loc(id) || fac(id); if (!o) return;
    P.seen[id] = P.seen[id] || Date.now(); check();
    function badge() { var h = document.querySelector("main h1"); if (h && !h.querySelector(".studied-badge")) h.insertAdjacentHTML("beforeend", ' <span class="studied-badge">✓ изучено</span>'); }
    if (P.studied[id]) { badge(); return; }
    var active = 0, depth = 0;
    function onScroll() { var h = document.documentElement.scrollHeight; depth = Math.max(depth, (window.scrollY + window.innerHeight) / h); }
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    var timer = setInterval(function () {
      if (!document.hidden) active++;
      if (active >= 15 && depth >= 0.8) { clearInterval(timer); P.studied[id] = Date.now(); toast("Изучено: " + o.name); badge(); check(); }
    }, 1000);
  }

  /* ---------- КАРТА ---------- */
  function initMap() {
    var main = document.getElementById("main"); if (!main) return;
    var locs = MUSEUM.locations;
    main.innerHTML = '<div class="container map-page"><div class="map-bar"><div><span class="eyebrow">ТЕРРИТОРИЯ</span><h1>Карта мира</h1></div>' +
      '<div class="map-tools" role="group" aria-label="Управление картой"><button class="btn" id="map-zin" type="button" aria-label="Приблизить">＋</button><button class="btn" id="map-zout" type="button" aria-label="Отдалить">－</button><button class="btn" id="map-reset" type="button">Сбросить вид</button><button class="btn" id="map-full" type="button">Во весь экран</button></div></div>' +
      '<p class="map-hint">Нажмите на метку: у метки откроется карточка земли с её природой, народами и фигурами. Esc закрывает карточку, выбор запоминается.</p><div class="map-stage" id="map-stage" data-side="right"><div class="map-view" id="map-view"><div class="map-layer" id="map-layer">' +
      locs.map(function (l) {
        var n = MUSEUM.figures.filter(function (f) { return f.locationId === l.id; }).length;
        return '<button class="map-pin" type="button" data-id="' + esc(l.id) + '" style="left:' + l.mapX + "%;top:" + l.mapY + '%" aria-label="' + esc(l.name) + ", фигур: " + n + '"><span class="pin-dot"></span><span class="pin-label">' + esc(l.name) + '<small class="pin-check" aria-hidden="true"></small></span></button>';
      }).join("") +
      '</div><aside class="map-pop is-closed" id="map-panel" aria-live="polite"></aside></div></div><section class="map-detail" id="map-detail" aria-live="polite"></section>' +
      '<ul class="map-list" aria-label="Список земель">' + locs.map(function (l) { return '<li><button class="btn" type="button" data-id="' + esc(l.id) + '">' + esc(l.name) + "</button></li>"; }).join("") + "</ul></div>";
    var stage = document.getElementById("map-stage"), view = document.getElementById("map-view"), layer = document.getElementById("map-layer"), panel = document.getElementById("map-panel"), detail = document.getElementById("map-detail");
    var z = 1, tx = 0, ty = 0, cur = "";
    function apply() {
      var W = view.clientWidth, H = view.clientHeight;
      tx = Math.min(0, Math.max(W - W * z, tx)); ty = Math.min(0, Math.max(H - H * z, ty));
      layer.style.setProperty("--z", z); layer.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + z + ")"; view.classList.toggle("is-zoomed", z > 1); placePop();
    }
    function rel(r, v) { return { l: r.left - v.left, t: r.top - v.top, r: r.right - v.left, b: r.bottom - v.top, h: r.height }; }
    function placePop() {
      if (!cur || panel.classList.contains("is-closed") || window.innerWidth <= 700) { panel.style.left = ""; panel.style.top = ""; return; }
      var btn = layer.querySelector('.map-pin[data-id="' + cur + '"]'); if (!btn) return;
      var vr = view.getBoundingClientRect(); panel.style.width = vr.width < 900 ? "210px" : "";
      var pr = rel(btn.getBoundingClientRect(), vr), w = panel.offsetWidth, h = panel.offsetHeight, best = null;
      var others = [].slice.call(layer.querySelectorAll(".map-pin")).filter(function (p) { return p.getAttribute("data-id") !== cur; }).map(function (p) { return rel(p.getBoundingClientRect(), vr); });
      [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]].forEach(function (c) {
        var left = c[0] > 0 ? pr.r + 12 : c[0] < 0 ? pr.l - 12 - w : (pr.l + pr.r) / 2 - w / 2, top, pen = 0;
        if (c[0] === 0) top = c[1] < 0 ? pr.t - 10 - h : pr.b + 10;
        else top = c[1] === 0 ? pr.t + pr.h / 2 - h / 2 : (c[1] < 0 ? pr.b - h : pr.t);
        var l2 = Math.max(8, Math.min(vr.width - w - 8, left)), t2 = Math.max(8, Math.min(vr.height - h - 8, top));
        pen += Math.abs(l2 - left) + Math.abs(t2 - top); left = l2; top = t2;
        var bx = { l: left, t: top, r: left + w, b: top + h };
        others.forEach(function (o) { if (bx.l < o.r + 6 && bx.r > o.l - 6 && bx.t < o.b + 6 && bx.b > o.t - 6) pen += 1000; });
        if (bx.l < pr.r + 6 && bx.r > pr.l - 6 && bx.t < pr.b + 6 && bx.b > pr.t - 6) pen += 5000;
        if (!best || pen < best.pen) best = { pen: pen, left: left, top: top };
      });
      panel.style.left = best.left + "px"; panel.style.top = best.top + "px";
    }
    window.addEventListener("resize", placePop);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") panel.classList.add("is-closed"); });
    function zoomTo(nz, cx, cy) { nz = Math.max(1, Math.min(3.2, nz)); var k = nz / z; tx = cx - (cx - tx) * k; ty = cy - (cy - ty) * k; z = nz; apply(); }
    function center() { return [view.clientWidth / 2, view.clientHeight / 2]; }
    document.getElementById("map-zin").addEventListener("click", function () { var c = center(); zoomTo(z * 1.4, c[0], c[1]); });
    document.getElementById("map-zout").addEventListener("click", function () { var c = center(); zoomTo(z / 1.4, c[0], c[1]); });
    document.getElementById("map-reset").addEventListener("click", function () { z = 1; tx = 0; ty = 0; apply(); });
    document.getElementById("map-full").addEventListener("click", function () { try { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen(); } catch (e) {} });
    document.addEventListener("fullscreenchange", function () { setTimeout(apply, 120); });
    view.addEventListener("wheel", function (e) { if (!e.ctrlKey && !e.shiftKey) return; e.preventDefault(); var r = view.getBoundingClientRect(); zoomTo(e.deltaY < 0 ? z * 1.2 : z / 1.2, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    view.addEventListener("dblclick", function (e) { if (e.target.closest(".map-pin")) return; var r = view.getBoundingClientRect(); zoomTo(z > 1 ? 1 : 2, e.clientX - r.left, e.clientY - r.top); });
    var drag = null;
    view.addEventListener("pointerdown", function (e) { if (z <= 1 || e.target.closest(".map-pin")) return; drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty }; view.setPointerCapture(e.pointerId); view.classList.add("is-dragging"); });
    view.addEventListener("pointermove", function (e) { if (!drag) return; tx = drag.tx + e.clientX - drag.x; ty = drag.ty + e.clientY - drag.y; apply(); });
    function endDrag() { drag = null; view.classList.remove("is-dragging"); }
    view.addEventListener("pointerup", endDrag); view.addEventListener("pointercancel", endDrag);

    function select(id, fromUrl) {
      var l = loc(id); if (!l) return; cur = id; save("kb_map_sel", id);
      document.querySelectorAll(".map-pin, .map-list .btn").forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-id") === id); b.setAttribute("aria-pressed", String(b.getAttribute("data-id") === id)); });
      var figs = MUSEUM.figures.filter(function (f) { return f.locationId === id; });
      panel.classList.remove("is-closed");
      panel.innerHTML = '<button class="map-close" type="button" aria-label="Закрыть карточку земли">×</button><div class="map-pop-body"><h2>' + esc(l.name) + '</h2><p class="map-pop-figs">' + figs.map(function (f) { return '<a href="' + url(f.id) + '">' + esc(f.name) + "</a>"; }).join("") + '</p><div class="map-pop-actions"><a class="btn btn-primary" href="' + url(id) + '">Открыть землю</a><a class="btn" href="#map-detail" id="map-more">Подробнее ↓</a></div></div>';
      detail.innerHTML = '<img class="map-panel-img" src="' + esc(l.image) + '" alt="' + esc(l.imageAlt) + '"><div class="map-panel-body"><span class="eyebrow">ВЫБРАННАЯ ЗЕМЛЯ</span><h2>' + esc(l.name) + "</h2><p>" + esc(l.description) + '</p><p class="map-fact"><strong>Природа:</strong> ' + esc(l.nature) + '</p><p class="map-fact"><strong>Народы:</strong> ' + esc(l.peoples) + "</p>" +
        '<h3>Фигуры отсюда (' + figs.length + ")</h3><ul class=\"map-figs\">" + figs.map(function (f) { var a = fac(f.factionId); return '<li><a class="map-fig faction-' + esc(f.factionId) + '" href="' + url(f.id) + '"><img src="' + esc(f.image) + '" alt="" width="44" height="33"><span>' + esc(f.name) + "<small>" + esc(f.role) + (a ? " · " + esc(a.name) : "") + "</small></span></a></li>"; }).join("") + "</ul></div>";
      var more = document.getElementById("map-more"); if (more) more.addEventListener("click", function (ev) { ev.preventDefault(); detail.scrollIntoView({ behavior: "smooth", block: "start" }); });
      panel.querySelector(".map-close").addEventListener("click", function () { panel.classList.add("is-closed"); });
      placePop();
      if (fromUrl) { var pin = layer.querySelector('.map-pin[data-id="' + id + '"]'); if (pin) { pin.classList.add("is-ping"); setTimeout(function () { pin.classList.remove("is-ping"); }, 2200); } stage.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    }
    layer.querySelectorAll(".map-pin").forEach(function (p) {
      var id = p.getAttribute("data-id"); if (P.seen[id]) p.classList.add("is-seen");
      p.addEventListener("click", function () { select(id); });
    });
    document.querySelectorAll(".map-list .btn").forEach(function (b) { b.addEventListener("click", function () { select(b.getAttribute("data-id")); }); });
    var start = param("focus"); if (!loc(start)) start = load("kb_map_sel", "");
    if (loc(start)) select(start, !!param("focus"));
  }

  /* ---------- БИБЛИОТЕКА ---------- */
  function initLibrary() {
    var main = document.getElementById("main"); if (!main) return;
    var bid = param("book"), b = null; BOOKS.forEach(function (x) { if (x.id === bid) b = x; });
    if (!b) {
      main.innerHTML = '<div class="container">' + banner("БИБЛИОТЕКА", "Книги о мире Коло Брани", "Короткие хроники и дневники. Дочитанная книга приносит очки в хронике.", "art/backgrounds/factions-banner.webp") +
        '<div class="book-grid">' + BOOKS.map(function (x) {
          var read = P.books[x.id] || 0, done = read >= x.pages.length;
          return '<article class="book-card"><div class="book-cover"><span>' + esc(x.title) + '</span></div><div class="book-body"><h2>' + esc(x.title) + "</h2><p>" + esc(x.blurb) + '</p><p class="book-meta">' + x.pages.length + " страницы · " + (done ? "прочитано ✓" : read ? "остановились на стр. " + read : "не начата") + '</p><a class="btn btn-primary" href="library.html?book=' + x.id + "&page=" + (done ? 1 : Math.max(1, read)) + '">' + (done ? "Перечитать" : read ? "Продолжить" : "Читать") + "</a></div></article>";
        }).join("") + "</div></div>";
      return;
    }
    var n = b.pages.length, pg = Math.min(n, Math.max(1, parseInt(param("page"), 10) || 1)), d = b.pages[pg - 1];
    P.books[b.id] = Math.max(P.books[b.id] || 0, pg); check();
    var base = "library.html?book=" + b.id + "&page=";
    main.innerHTML = '<div class="container"><article class="book-reader"><header class="book-head"><a class="btn" href="library.html">← Все книги</a><span>' + esc(b.title) + " · страница " + pg + " из " + n + '</span></header><div class="book-page"><h1>' + esc(d[0]) + "</h1><p>" + esc(d[1]) + '</p></div><div class="book-dots" aria-hidden="true">' +
      b.pages.map(function (_, i) { return '<i class="' + (i + 1 === pg ? "on" : i + 1 < pg ? "past" : "") + '"></i>'; }).join("") + '</div><nav class="book-nav" aria-label="Страницы книги">' +
      (pg > 1 ? '<a class="btn" id="book-prev" href="' + base + (pg - 1) + '">← Назад</a>' : "<span></span>") +
      (pg < n ? '<a class="btn btn-primary" id="book-next" href="' + base + (pg + 1) + '">Дальше →</a>' : '<a class="btn btn-primary" href="library.html">Закончить чтение ✓</a>') + "</nav></article></div>";
    document.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" && pg < n) location.href = base + (pg + 1);
      if (e.key === "ArrowLeft" && pg > 1) location.href = base + (pg - 1);
    });
  }

  /* ---------- ИСПЫТАНИЕ ---------- */
  function makeQuiz() {
    var types = shuffle(["moves", "loc", "fac", "trait", "role"]), figs = shuffle(MUSEUM.figures).slice(0, 10), roles = [];
    MUSEUM.figures.forEach(function (f) { if (roles.indexOf(f.role) < 0) roles.push(f.role); });
    return figs.map(function (f, i) {
      var t = types[i % types.length], opts, right, text, why = f.name + ": " + f.why;
      function others() { return shuffle(MUSEUM.figures.filter(function (x) { return x.id !== f.id; })).slice(0, 3).map(function (x) { return x.name; }); }
      if (t === "moves") { text = "Какая фигура ходит так: «" + sentence(f.moves) + "»?"; right = f.name; opts = others(); }
      else if (t === "trait") { text = "У какой фигуры такой характер: «" + f.trait + "»?"; right = f.name; opts = others(); }
      else if (t === "loc") { text = "Из какой земли родом " + f.name + "?"; right = loc(f.locationId).name; opts = MUSEUM.locations.map(function (l) { return l.name; }).filter(function (x) { return x !== right; }).slice(0, 3); }
      else if (t === "fac") { text = "К какой фракции принадлежит " + f.name + "?"; right = fac(f.factionId).name; opts = MUSEUM.factions.map(function (a) { return a.name; }).filter(function (x) { return x !== right; }); }
      else { text = "Какая роль на поле у фигуры " + f.name + "?"; right = f.role; opts = shuffle(roles.filter(function (r) { return r !== right; })).slice(0, 3); }
      return { text: text, right: right, opts: shuffle(opts.concat([right])), why: why, fid: f.id };
    });
  }
  function initQuiz() {
    var main = document.getElementById("main"); if (!main) return;
    function intro() {
      main.innerHTML = '<div class="container">' + banner("ИСПЫТАНИЕ", "Проверьте, как вы знаете мир", "10 вопросов о фигурах, землях и фракциях. Каждый ответ объясняет, почему фигура устроена именно так.", "art/backgrounds/catalog-banner.webp") +
        '<div class="quiz-card"><p>Лучший результат: <strong>' + (P.quiz.best || 0) + " из 10</strong> · попыток: " + (P.quiz.runs || 0) + '</p><button class="btn btn-primary" id="quiz-start" type="button">Начать испытание</button></div></div>';
      document.getElementById("quiz-start").addEventListener("click", run);
    }
    function run() {
      var qs = makeQuiz(), i = 0, score = 0;
      function ask() {
        var q = qs[i];
        main.innerHTML = '<div class="container"><div class="quiz-card"><div class="quiz-top"><span>Вопрос ' + (i + 1) + " из " + qs.length + "</span><span>Верно: " + score + '</span></div><div class="bar"><i style="width:' + (i / qs.length * 100) + '%"></i></div><h2 class="quiz-q">' + esc(q.text) + '</h2><div class="quiz-opts">' +
          q.opts.map(function (o) { return '<button class="btn quiz-opt" type="button" data-v="' + esc(o) + '">' + esc(o) + "</button>"; }).join("") + '</div><div class="quiz-fb" id="quiz-fb" aria-live="polite"></div></div></div>';
        main.querySelectorAll(".quiz-opt").forEach(function (b) {
          b.addEventListener("click", function () {
            var ok = b.getAttribute("data-v") === q.right; if (ok) score++;
            main.querySelectorAll(".quiz-opt").forEach(function (x) { x.disabled = true; if (x.getAttribute("data-v") === q.right) x.classList.add("is-right"); });
            if (!ok) b.classList.add("is-wrong");
            document.getElementById("quiz-fb").innerHTML = "<p><strong>" + (ok ? "Верно." : "Неверно. Правильный ответ: " + esc(q.right) + ".") + "</strong> " + esc(q.why) + '</p><button class="btn btn-primary" id="quiz-next" type="button">' + (i + 1 < qs.length ? "Дальше" : "Показать результат") + "</button>";
            document.getElementById("quiz-next").focus();
            document.getElementById("quiz-next").addEventListener("click", function () { i++; if (i < qs.length) ask(); else finish(); });
          });
        });
      }
      function finish() {
        P.quiz.runs = (P.quiz.runs || 0) + 1; P.quiz.best = Math.max(P.quiz.best || 0, score); check();
        var verdict = score >= 9 ? "Вы знаете мир почти как его летописцы." : score >= 6 ? "Хороший результат: основа мира вам ясна." : "Загляните в карточки фигур: у каждого хода есть своя история.";
        main.innerHTML = '<div class="container"><div class="quiz-card"><h2>Результат: ' + score + " из " + qs.length + "</h2><p>" + verdict + " Лучший результат: " + P.quiz.best + ' из 10.</p><div class="quiz-actions"><button class="btn btn-primary" id="quiz-again" type="button">Ещё раз</button><a class="btn" href="chronicle.html">Моя хроника</a><a class="btn" href="catalog.html">К каталогу</a></div></div></div>';
        document.getElementById("quiz-again").addEventListener("click", run);
      }
      ask();
    }
    intro();
  }

  /* ---------- ХРОНИКА ---------- */
  function initChronicle() {
    var main = document.getElementById("main"); if (!main) return;
    function draw() {
      var t = totals(), r = rank(t.points), got = ACH.filter(function (a) { return P.ach[a.id]; }).length;
      function bar(label, v, max) { return '<div class="stat"><div class="stat-top"><span>' + label + "</span><b>" + v + " / " + max + '</b></div><div class="bar"><i style="width:' + (max ? v / max * 100 : 0) + '%"></i></div></div>'; }
      main.innerHTML = '<div class="container">' + banner("ХРОНИКА", "Ваш путь по миру", "Всё сохраняется только в вашем браузере. «Изучено» засчитывается, если вы около 15 секунд читали страницу и дошли до её конца.", "art/backgrounds/about-banner.webp") +
        '<p class="ach-switch"><label><input type="checkbox" id="ach-off"' + (achOff() ? " checked" : "") + '> Не показывать уведомления о достижениях (они всё равно засчитываются)</label></p>' +
        '<div class="rank-card"><div><span class="eyebrow">ЗВАНИЕ</span><h2>' + r.name + "</h2><p>Очков: <strong>" + t.points + "</strong>" + (r.next ? " · до звания «" + r.next[1] + "» ещё " + (r.next[0] - t.points) : " · высшее звание") + "</p></div></div>" +
        '<div class="stats">' + bar("Фигур открыто", t.seenF, MUSEUM.figures.length) + bar("Фигур изучено", t.studF, MUSEUM.figures.length) + bar("Земель открыто", t.seenL, MUSEUM.locations.length) + bar("Фракций открыто", t.seenA, MUSEUM.factions.length) + bar("Книг прочитано", t.booksDone, BOOKS.length) + bar("Лучший результат испытания", P.quiz.best || 0, 10) + "</div>" +
        "<h2>Достижения (" + got + " из " + ACH.length + ')</h2><ul class="ach-grid">' + ACH.map(function (a) {
          var on = !!P.ach[a.id]; return '<li class="ach' + (on ? " is-on" : "") + '"><span class="ach-icon" aria-hidden="true">' + (on ? "✦" : "◇") + "</span><div><strong>" + esc(a.t) + "</strong><small>" + esc(a.d) + "</small></div></li>";
        }).join("") + '</ul><div class="reset-box"><button class="btn" id="reset-ask" type="button">Сбросить прогресс</button></div></div>';
      var offBox = document.getElementById("ach-off");
      if (offBox) offBox.addEventListener("change", function () { try { localStorage.setItem("kb_ach_off", offBox.checked ? "1" : "0"); } catch (e) {} });
      document.getElementById("reset-ask").addEventListener("click", function () {
        document.querySelector(".reset-box").innerHTML = '<span>Стереть весь прогресс и достижения?</span> <button class="btn btn-primary" id="reset-yes" type="button">Да, сбросить</button> <button class="btn" id="reset-no" type="button">Отмена</button>';
        document.getElementById("reset-yes").addEventListener("click", function () { P.seen = {}; P.studied = {}; P.books = {}; P.quiz = { best: 0, runs: 0 }; P.ach = {}; saveP(); draw(); });
        document.getElementById("reset-no").addEventListener("click", draw);
      });
    }
    draw();
  }

  /* ---------- запуск ---------- */
  function start() {
    initSound();
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-favorite-id]")) setTimeout(check, 200); });
    if (PAGE === "object") trackObject();
    if (PAGE === "map") initMap();
    if (PAGE === "library") initLibrary();
    if (PAGE === "quiz") initQuiz();
    if (PAGE === "chronicle") initChronicle();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
