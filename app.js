(function () {
  "use strict";

  var NAV_ITEMS = [
    { id: "index", href: "index.html", label: "Главная" },
    { id: "catalog", href: "catalog.html", label: "Каталог фигур" },
    { id: "map", href: "map.html", label: "Карта мира" },
    { id: "factions", href: "factions.html", label: "Фракции" },
    { id: "about", href: "about.html", label: "О проекте" }
  ];

  var FACTION_COLORS = {
    strazha: { fill: "#3b2419", stroke: "#e59c57", text: "#f6b877" },
    chashcha: { fill: "#1a2f20", stroke: "#6ab875", text: "#a2d8a6" },
    zavod: { fill: "#162c30", stroke: "#58b5ba", text: "#90d8dc" }
  };


  /* v2: показывать только заполненные экспонаты (требование «нет пустых страниц») */
  function filled(o, keys) { return keys.every(function (k) { return o[k] && String(o[k]).trim(); }); }
  MUSEUM.factions = MUSEUM.factions.filter(function (f) { return filled(f, ["name", "summary", "image", "imageAlt"]); });
  MUSEUM.locations = MUSEUM.locations.filter(function (l) { return filled(l, ["name", "description", "nature", "peoples", "image", "imageAlt"]); });
  MUSEUM.figures = MUSEUM.figures.filter(function (f) {
    return filled(f, ["name", "role", "moves", "lore", "why", "people", "trait", "fact", "image", "imageAlt"]) &&
      MUSEUM.factions.some(function (x) { return x.id === f.factionId; }) &&
      MUSEUM.locations.some(function (x) { return x.id === f.locationId; });
  });
  /* если файл арта не найден — подставляется SVG-заглушка с тем же именем */
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && !t.dataset.fb && /\.(png|webp|jpe?g)$/i.test(t.src)) { t.dataset.fb = "1"; t.src = t.src.replace(/\.(png|webp|jpe?g)$/i, ".svg"); }
  }, true);

  function anyObject(id) { return getFigureById(id) || getFactionById(id) || getLocationById(id); }
  function setupReading(main) {
    var id = new URLSearchParams(window.location.search).get("id") || "";
    var o = anyObject(id); if (!o) return;
    try {
      var key = "kb_pos_" + id, y = Number(localStorage.getItem(key)) || 0, t;
      localStorage.setItem("kb_last", JSON.stringify({ id: id, name: o.name }));
      if (y > 0) window.scrollTo(0, y);
      window.addEventListener("scroll", function () {
        clearTimeout(t);
        t = setTimeout(function () { localStorage.setItem(key, String(window.scrollY)); }, 250);
      });
    } catch (e) {}
  }
  function resumeLink(main) {
    try {
      var l = JSON.parse(localStorage.getItem("kb_last") || "null");
      if (!l || !anyObject(l.id)) return;
      var box = main.querySelector(".container") || main;
      box.insertAdjacentHTML("afterbegin", '<p class="resume-bar">Вы остановились на «' + escapeHtml(l.name) + '». <a class="btn" href="' + objectUrl(l.id) + '">Продолжить чтение</a></p>');
    } catch (e) {}
  }
  function setupPresent(main) {
    var box = main.querySelector(".container") || main;
    box.insertAdjacentHTML("afterbegin", '<div class="present-bar"><button id="present-btn" class="btn" type="button" aria-pressed="false">Показать на экране</button></div>');
    var btn = document.getElementById("present-btn");
    function off() { document.body.classList.remove("present"); btn.textContent = "Показать на экране"; btn.setAttribute("aria-pressed", "false"); }
    btn.addEventListener("click", function () {
      var on = !document.body.classList.contains("present");
      if (!on) { off(); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} return; }
      document.body.classList.add("present"); btn.textContent = "Выйти из показа"; btn.setAttribute("aria-pressed", "true");
      try { document.documentElement.requestFullscreen(); } catch (e) {}
    });
    document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement) off(); });
  }
  function addLegend(main) {
    var p = main.querySelector(".svg-panel"); if (!p) return;
    p.insertAdjacentHTML("afterend", '<ul class="legend" aria-label="Фракции">' + MUSEUM.factions.map(function (f) {
      return '<li><img class="faction-sym" src="' + escapeHtml(f.image) + '" alt="" width="28" height="28"> <a class="badge badge--' + escapeHtml(f.id) + '" href="' + objectUrl(f.id) + '">' + escapeHtml(f.name) + "</a></li>";
    }).join("") + "</ul>");
  }
  function extendLocation(main) {
    var id = new URLSearchParams(window.location.search).get("id") || "";
    var l = getLocationById(id); if (!l) return;
    var html = '<section class="detail-card"><h2>Природные условия</h2><p>' + escapeHtml(l.nature) + '</p></section>' +
      '<section class="detail-card"><h2>Народы этой земли</h2><p>' + escapeHtml(l.peoples) + '</p></section>' +
      '<p><a class="btn" href="map.html?focus=' + escapeHtml(l.id) + '">Показать на карте</a></p>';
    var t = main.querySelector(".detail-blocks") || main.querySelector("article") || main.querySelector(".container");
    if (t) t.insertAdjacentHTML("afterbegin", html);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeSearch(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/ё/g, "е")
      .trim();
  }

  function firstSentence(text) {
    var str = String(text || "").trim();
    var idx = str.indexOf(".");
    if (idx === -1) return str;
    return str.slice(0, idx + 1);
  }

  function getFactionById(id) {
    return MUSEUM.factions.find(function (f) { return f.id === id; }) || null;
  }

  function getLocationById(id) {
    return MUSEUM.locations.find(function (l) { return l.id === id; }) || null;
  }

  function getFigureById(id) {
    return MUSEUM.figures.find(function (fig) { return fig.id === id; }) || null;
  }

  function getFiguresByFaction(factionId) {
    return MUSEUM.figures.filter(function (fig) { return fig.factionId === factionId; });
  }

  function getFiguresByLocation(locationId) {
    return MUSEUM.figures.filter(function (fig) { return fig.locationId === locationId; });
  }

  function getLocationsByFaction(factionId) {
    return MUSEUM.locations.filter(function (loc) {
      return loc.factionIds.indexOf(factionId) !== -1;
    });
  }

  function getRelationsForFaction(factionId) {
    return MUSEUM.relations.filter(function (rel) {
      return rel.from === factionId || rel.to === factionId;
    });
  }

  function relationClass(type) {
    if (type === "Союз") return "relation-type--ally";
    if (type === "Вражда") return "relation-type--enemy";
    return "relation-type--neutral";
  }

  function objectUrl(id) {
    return "object.html?id=" + encodeURIComponent(id);
  }


  var FAVORITES_KEY = "kb_favorites";
  function readFavorites() {
    try {
      var raw = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (id) { return typeof id === "string" && !!getFigureById(id); });
    } catch (e) { return []; }
  }
  function isFavorite(id) { return readFavorites().indexOf(id) !== -1; }
  function writeFavorites(ids) {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids)); } catch (e) {}
  }
  function renderFavoriteButton(id, detail) {
    var active = isFavorite(id);
    var figure = getFigureById(id) || {};
    var action = active ? 'Убрать из избранного' : 'Добавить в избранное';
    return '<button class="favorite-toggle' + (detail ? ' favorite-toggle--detail' : '') + '" type="button" data-favorite-id="' + escapeHtml(id) + '" aria-label="' + action + ' — ' + escapeHtml(figure.name || 'фигура') + '" title="' + action + '" aria-pressed="' + (active ? 'true' : 'false') + '"><span class="favorite-toggle-icon" aria-hidden="true">' + (active ? '★' : '☆') + '</span></button>';
  }
  function updateFavoriteUI() {
    var ids = readFavorites();
    var count = ids.length;
    document.querySelectorAll('[data-favorites-count]').forEach(function (node) { node.textContent = String(count); });
    document.querySelectorAll('[data-favorite-id]').forEach(function (button) {
      var id = button.getAttribute('data-favorite-id');
      var active = ids.indexOf(id) !== -1;
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      var figure = getFigureById(id) || {};
      var action = active ? 'Убрать из избранного' : 'Добавить в избранное';
      var icon = button.querySelector('.favorite-toggle-icon');
      if (icon) icon.textContent = active ? '★' : '☆';
      button.setAttribute('aria-label', action + ' — ' + (figure.name || 'фигура'));
      button.title = action;
      button.classList.toggle('is-pop', active);
    });
    var preview = document.querySelector('[data-favorites-preview]');
    if (preview) {
      var names = ids.map(getFigureById).filter(Boolean);
      preview.innerHTML = names.length ? names.slice(0, 4).map(function (fig) {
        return '<a class="favorites-preview-item" href="' + objectUrl(fig.id) + '"><span>' + escapeHtml(fig.name) + '</span><small>' + escapeHtml(fig.role) + '</small></a>';
      }).join('') : '<p class="favorites-empty">Пока здесь пусто. Нажмите ☆ на карточке фигуры, чтобы сохранить её.</p>';
      if (names.length > 4) preview.insertAdjacentHTML('beforeend', '<p class="favorites-more">И ещё ' + (names.length - 4) + '</p>');
    }
    var catalogCount = document.getElementById('catalog-favorites-count');
    if (catalogCount) catalogCount.textContent = String(count);
    var allCount = document.getElementById('catalog-all-count');
    if (allCount) allCount.textContent = String(MUSEUM.figures.length);
  }
  function showFavoriteToast(message) {
    var toast = document.getElementById('museum-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'museum-toast';
      toast.className = 'museum-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toast._hideTimer);
    toast._hideTimer = window.setTimeout(function () { toast.classList.remove('is-visible'); }, 2100);
  }
  function initFavorites() {
    document.addEventListener('click', function (event) {
      var button = event.target.closest('[data-favorite-id]');
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      var id = button.getAttribute('data-favorite-id');
      if (!getFigureById(id)) return;
      var ids = readFavorites();
      var active = ids.indexOf(id) !== -1;
      if (active) ids = ids.filter(function (item) { return item !== id; });
      else ids.push(id);
      writeFavorites(ids);
      updateFavoriteUI();
      showFavoriteToast(active ? 'Фигура убрана из избранного' : 'Фигура добавлена в избранное');
      document.dispatchEvent(new CustomEvent('kb-favorites-changed'));
    });
    updateFavoriteUI();
  }


  function renderPageBanner(kicker, title, description, imagePath, extraClass) {
    return '<section class="page-banner ' + (extraClass || '') + '" style="--page-banner-image:url(\'' + escapeHtml(imagePath) + '\')">' +
      '<div class="page-banner-content">' +
        '<span class="eyebrow">' + escapeHtml(kicker) + '</span>' +
        '<h1>' + escapeHtml(title) + '</h1>' +
        (description ? '<p>' + escapeHtml(description) + '</p>' : '') +
      '</div>' +
    '</section>';
  }

  function initAtmosphere() {
    var reduced = false;
    try { reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem('kb_intro_seen') === '1';
      if (document.body.getAttribute('data-page') === 'index') sessionStorage.setItem('kb_intro_seen', '1');
    } catch (e) {}

    if (reduced || alreadySeen || document.body.getAttribute('data-page') !== 'index') {
      document.body.classList.add('page-entered');
      return;
    }

    var screen = document.createElement('div');
    screen.className = 'intro-screen intro-screen--closed';
    screen.setAttribute('role', 'status');
    screen.setAttribute('aria-live', 'polite');
    screen.innerHTML = '<div class="intro-content">' +
      '<span class="intro-overline">МУЗЕЙ ТАКТИЧЕСКОЙ ИГРЫ</span>' +
      '<div class="intro-logo">KOLO <span>BRANI</span></div>' +
      '<p class="intro-caption">МИР, В КОТОРОМ КАЖДЫЙ ШАГ ИМЕЕТ СВОЮ ИСТОРИЮ</p>' +
      '<div class="intro-loading"><span class="loading-dots">LOADING<span>.</span><span>.</span><span>.</span></span><span class="loading-line"><i></i></span></div>' +
    '</div>';
    document.body.appendChild(screen);
    document.body.classList.add('intro-active');
    window.requestAnimationFrame(function () { screen.classList.add('intro-screen--enter'); });

    var started = Date.now();
    var done = false;
    function closeIntro() {
      if (done) return;
      done = true;
      var remaining = Math.max(0, 1450 - (Date.now() - started));
      window.setTimeout(function () {
        screen.classList.remove('intro-screen--closed', 'intro-screen--enter');
        screen.classList.add('intro-screen--leave');
        document.body.classList.remove('intro-active');
        document.body.classList.add('page-entered');
        window.setTimeout(function () { if (screen.parentNode) screen.parentNode.removeChild(screen); }, 1100);
      }, remaining);
    }

    var images = Array.prototype.slice.call(document.images);
    var waits = images.map(function (img) {
      if (img.complete) return Promise.resolve();
      return new Promise(function (resolve) {
        var finish = function () { img.removeEventListener('load', finish); img.removeEventListener('error', finish); resolve(); };
        img.addEventListener('load', finish, { once: true });
        img.addEventListener('error', finish, { once: true });
        window.setTimeout(finish, 1500);
      });
    });
    Promise.all(waits).then(closeIntro);
    window.setTimeout(closeIntro, 2300);
  }

  function initSound() {
    var toggle = document.getElementById('sound-toggle');
    if (!toggle) return;
    var enabled = false;
    var clickSound = new Audio('art/ui-click.wav');
    var favoriteSound = new Audio('art/ui-favorite.wav');
    clickSound.preload = 'auto';
    favoriteSound.preload = 'auto';
    clickSound.volume = 0.34;
    favoriteSound.volume = 0.38;
    try { enabled = localStorage.getItem('kb_sound') === 'on'; } catch (e) {}

    function updateButton() {
      toggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      toggle.setAttribute('aria-label', enabled ? 'Выключить мягкие звуковые отклики' : 'Включить мягкие звуковые отклики');
      toggle.innerHTML = '<span class="sound-toggle-icon" aria-hidden="true">' + (enabled ? '♫' : '♪') + '</span><span>' + (enabled ? 'Звук включён' : 'Звук выключен') + '</span>';
      toggle.classList.toggle('is-sound-on', enabled);
    }
    function play(source) {
      if (!enabled || !source) return;
      try {
        var instance = source.cloneNode();
        instance.volume = source.volume;
        var promise = instance.play();
        if (promise && promise.catch) promise.catch(function () {});
      } catch (e) {}
    }
    toggle.addEventListener('click', function () {
      enabled = !enabled;
      try { localStorage.setItem('kb_sound', enabled ? 'on' : 'off'); } catch (e) {}
      updateButton();
      if (enabled) play(clickSound);
    });
    var lastSoundControl = null;
    var lastSoundAt = 0;
    function playForTarget(target) {
      if (!target || !target.closest) return null;
      var control = target.closest('a, button, [role="button"], summary, input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"]');
      if (!control || control.id === 'sound-toggle') return null;
      if (control.matches('[data-favorite-id]')) play(favoriteSound);
      else play(clickSound);
      return control;
    }
    function rememberSoundControl(control) {
      if (!control) return;
      lastSoundControl = control;
      lastSoundAt = Date.now();
    }
    document.addEventListener('pointerdown', function (event) {
      if (event.button !== undefined && event.button !== 0) return;
      rememberSoundControl(playForTarget(event.target));
    }, true);
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      rememberSoundControl(playForTarget(event.target));
    }, true);
    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var control = target.closest('a, button, [role="button"], summary, input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"]');
      if (!control || control.id === 'sound-toggle') return;
      if (control === lastSoundControl && Date.now() - lastSoundAt < 700) {
        lastSoundControl = null;
        return;
      }
      rememberSoundControl(playForTarget(control));
    }, true);

    /* v6: переход по ссылке откладывается на длину звука, иначе страница выгружается и звук обрывается */
    document.addEventListener('click', function (event) {
      if (!enabled || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var a = event.target.closest && event.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var h = a.getAttribute('href') || '';
      if (!h || h.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(h)) return;
      if (a.protocol !== window.location.protocol || a.host !== window.location.host) return;
      event.preventDefault();
      window.setTimeout(function () { window.location.href = a.href; }, 200);
    });
    updateButton();
  }

  function initButtonJuice() {
    var selector = 'button, .btn, a[role="button"], .explore-tile';
    var activePointerControl = null;
    function spring(target) {
      if (!target) return;
      target.classList.remove('is-pressed');
      target.classList.remove('is-bounce');
      void target.offsetWidth;
      target.classList.add('is-bounce');
      window.setTimeout(function () { target.classList.remove('is-bounce'); }, 430);
    }
    document.addEventListener('pointerdown', function (event) {
      var target = event.target.closest(selector);
      if (!target || event.button !== 0 || target.disabled) return;
      target.classList.remove('is-bounce');
      target.classList.add('is-pressed');
      activePointerControl = target;
      var rect = target.getBoundingClientRect();
      var ripple = document.createElement('span');
      ripple.className = 'button-ripple';
      ripple.style.left = (event.clientX - rect.left) + 'px';
      ripple.style.top = (event.clientY - rect.top) + 'px';
      target.querySelectorAll('.button-ripple').forEach(function (old) { old.remove(); });
      target.appendChild(ripple);
      window.setTimeout(function () { if (ripple.parentNode) ripple.parentNode.removeChild(ripple); }, 650);
    });
    document.addEventListener('pointerup', function (event) {
      spring(activePointerControl || event.target.closest(selector));
      activePointerControl = null;
    });
    document.addEventListener('pointercancel', function (event) {
      var target = activePointerControl || event.target.closest(selector);
      if (target) target.classList.remove('is-pressed');
      activePointerControl = null;
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      var target = event.target.closest(selector);
      if (target && !target.disabled) target.classList.add('is-pressed');
    });
    document.addEventListener('keyup', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      spring(event.target.closest(selector));
    });
  }

  function initRevealMotion() {
    var reduced = false;
    try { reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduced || !('IntersectionObserver' in window)) return;
    var targets = document.querySelectorAll('.section, .card, .info-panel, .relation-card, .location-list-item');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    Array.prototype.forEach.call(targets, function (node, index) {
      node.classList.add('reveal-on-scroll');
      node.style.setProperty('--reveal-delay', Math.min(index % 4, 3) * 55 + 'ms');
      observer.observe(node);
    });
  }

  function initArtViewer() {
    var images = document.querySelectorAll('.art-frame img');
    if (!images.length || !document.body) return;
    var dialog = document.createElement('dialog');
    dialog.className = 'art-lightbox';
    dialog.innerHTML = '<button class="lightbox-close" type="button" aria-label="Закрыть изображение">×</button><img alt=""><p class="lightbox-caption"></p>';
    document.body.appendChild(dialog);
    var largeImage = dialog.querySelector('img');
    var caption = dialog.querySelector('.lightbox-caption');
    var close = dialog.querySelector('.lightbox-close');
    Array.prototype.forEach.call(images, function (img) {
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'Увеличить изображение: ' + (img.alt || 'арт экспоната'));
    });
    function openImage(img) {
      largeImage.src = img.currentSrc || img.src;
      largeImage.alt = img.alt || '';
      caption.textContent = img.alt || '';
      if (typeof dialog.showModal === 'function') dialog.showModal();
    }
    document.addEventListener('click', function (event) {
      var img = event.target.closest('.art-frame img');
      if (img) openImage(img);
    });
    images.forEach(function (img) {
      img.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openImage(img); }
      });
    });
    close.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
  }

  function renderHeader(activePage) {
    var header = document.getElementById("site-header");
    if (!header) return;
    function current(page) { return page === activePage ? ' aria-current="page"' : ''; }
    header.innerHTML =
      '<div class="container header-inner">' +
        '<a class="brand" href="index.html">' +
          '<span class="brand-mark" aria-hidden="true"><span class="brand-mark-inner"></span></span>' +
          '<span class="brand-wordmark">KOLO BRANI<span class="brand-subtitle">Онлайн-музей тактической игры</span></span>' +
        '</a>' +
        '<div class="header-actions"><nav class="site-nav" aria-label="Основная навигация">' +
          '<ul>' +
            '<li><a href="index.html"' + current('index') + '>Главная</a></li>' +
            '<li class="nav-dropdown" id="explore-menu">' +
              '<button class="nav-dropdown-toggle" type="button" aria-expanded="false" aria-controls="explore-menu-panel">Исследовать <span aria-hidden="true">⌄</span></button>' +
              '<div class="nav-dropdown-panel" id="explore-menu-panel">' +
                '<span class="dropdown-kicker">МИР КОЛО БРАНИ</span>' +
                '<a class="dropdown-feature" href="catalog.html"' + current('catalog') + '><span class="dropdown-icon">✦</span><span><strong>Каталог фигур</strong><small>12 игровых фигур и их правила</small></span><span class="dropdown-arrow">↗</span></a>' +
                '<a class="dropdown-feature" href="map.html"' + current('map') + '><span class="dropdown-icon">⌖</span><span><strong>Карта мира</strong><small>Четыре земли и их обитатели</small></span><span class="dropdown-arrow">↗</span></a>' +
                '<a class="dropdown-feature" href="factions.html"' + current('factions') + '><span class="dropdown-icon">◈</span><span><strong>Фракции</strong><small>Союзы, вражда и история</small></span><span class="dropdown-arrow">↗</span></a>' +
                '<a class="dropdown-feature" href="library.html"' + current('library') + '><span class="dropdown-icon">❖</span><span><strong>Библиотека</strong><small>Книги и дневники мира</small></span></a>' +
                '<a class="dropdown-feature" href="quiz.html"' + current('quiz') + '><span class="dropdown-icon">✧</span><span><strong>Испытание</strong><small>Проверьте знание мира</small></span></a>' +
                '<a class="dropdown-feature" href="chronicle.html"' + current('chronicle') + '><span class="dropdown-icon">✦</span><span><strong>Хроника</strong><small>Ваш прогресс и достижения</small></span></a>' +
              '</div>' +
            '</li>' +
            '<li><a href="about.html"' + current('about') + '>О проекте</a></li>' +
          '</ul>' +
        '</nav>' +
        '<div class="header-utility">' +
          '<div class="favorites-menu" id="favorites-menu">' +
            '<a class="header-favorites" href="catalog.html?favorites=1" aria-label="Открыть избранные фигуры"><span class="header-favorites-star" aria-hidden="true">★</span><span>Избранное</span><b data-favorites-count>0</b><span class="header-chevron" aria-hidden="true">⌄</span></a>' +
            '<div class="favorites-dropdown"><span class="dropdown-kicker">ВАША КОЛЛЕКЦИЯ</span><div data-favorites-preview><p class="favorites-empty">Пока здесь пусто. Нажмите ☆ на карточке фигуры, чтобы сохранить её.</p></div><a class="favorites-open-all" href="catalog.html?favorites=1">Открыть избранное <span>→</span></a></div>' +
          '</div>' +
          '<button id="sound-toggle" class="sound-toggle" type="button" aria-pressed="false" aria-label="Включить звуковые отклики"><span class="sound-toggle-icon" aria-hidden="true">♪</span><span>Звук выключен</span></button>' +
        '</div></div>' +
      '</div>' +
      '<div class="ornament-strip" aria-hidden="true"></div>';

    var dropdown = document.getElementById('explore-menu');
    var trigger = dropdown && dropdown.querySelector('.nav-dropdown-toggle');
    if (trigger) {
      trigger.addEventListener('click', function () {
        var open = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', open ? 'false' : 'true');
        dropdown.classList.toggle('is-open', !open);
      });
      document.addEventListener('click', function (event) {
        if (!dropdown.contains(event.target)) {
          trigger.setAttribute('aria-expanded', 'false');
          dropdown.classList.remove('is-open');
        }
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          trigger.setAttribute('aria-expanded', 'false');
          dropdown.classList.remove('is-open');
          trigger.focus();
        }
      });
    }
  }

  function renderFooter() {
    var footer = document.getElementById("site-footer");
    if (!footer) return;

    footer.innerHTML =
      '<div class="ornament-strip" aria-hidden="true"></div>' +
      '<div class="container footer-inner">' +
        "<div>Онлайн-музей вымышленной игры «Коло Брани» — авторский мир по мотивам славянского фольклора.</div>" +
        '<div class="footer-links">' +
          '<a href="catalog.html">Каталог фигур</a>' +
          '<a href="map.html">Карта мира</a>' +
          '<a href="factions.html">Фракции</a>' +
          '<a href="about.html">О проекте</a>' +
        "</div>" +
      "</div>";
  }

  function renderFigureCard(figure) {
    var faction = getFactionById(figure.factionId);
    var location = getLocationById(figure.locationId);
    var url = objectUrl(figure.id);
    return (
      '<article class="card figure-card">' +
        '<div class="card-media card-media--figure">' +
          '<a class="card-media-link" href="' + url + '">' +
            '<img src="' + escapeHtml(figure.image) + '" alt="' + escapeHtml(figure.imageAlt) + '" width="320" height="240" loading="lazy" decoding="async">' +
          '</a>' + renderFavoriteButton(figure.id, false) +
          '<span class="card-art-corner" aria-hidden="true">✦</span>' +
        '</div>' +
        '<div class="card-body">' +
          '<h3 class="card-title"><a href="' + url + '">' + escapeHtml(figure.name) + '</a></h3>' +
          '<dl class="facts facts--card">' +
            '<div class="fact fact--role"><dt>Роль</dt><dd>' + escapeHtml(figure.role) + '</dd></div>' +
            (faction ? '<div class="fact fact--faction fkc-' + escapeHtml(faction.id) + '"><dt>Фракция</dt><dd><a href="' + objectUrl(faction.id) + '">' + escapeHtml(faction.name) + '</a></dd></div>' : '') +
            '<div class="fact fact--trait"><dt>Характер</dt><dd>' + escapeHtml(figure.trait || '') + '</dd></div>' +
            (location ? '<div class="fact fact--land"><dt>Родная земля</dt><dd><a href="' + objectUrl(location.id) + '">' + escapeHtml(location.name) + '</a></dd></div>' : '') +
          '</dl>' +
          '<p class="card-text">' + escapeHtml(firstSentence(figure.moves)) + '</p>' +
        '</div>' +
      '</article>'
    );
  }

  function renderFactionCard(faction) {
    var url = objectUrl(faction.id);
    var figures = getFiguresByFaction(faction.id);
    var locations = getLocationsByFaction(faction.id);

    var locLinks = locations.map(function (loc) {
      return '<a href="' + objectUrl(loc.id) + '">' + escapeHtml(loc.name) + "</a>";
    }).join(", ");

    var figChips = figures.map(function (fig) {
      return '<a class="badge" href="' + objectUrl(fig.id) + '">' + escapeHtml(fig.name) + "</a>";
    }).join("");

    return (
      '<article class="card">' +
        '<a class="card-media card-media--emblem" href="' + url + '">' +
          '<img src="' + escapeHtml(faction.image) + '" alt="' + escapeHtml(faction.imageAlt) + '" width="240" height="240" loading="lazy" decoding="async">' +
        "</a>" +
        '<div class="card-body">' +
          '<div class="card-meta">' +
            '<span class="badge badge--' + escapeHtml(faction.id) + '">Фигур: ' + figures.length + "</span>" +
          "</div>" +
          '<h3 class="card-title"><a href="' + url + '">' + escapeHtml(faction.name) + "</a></h3>" +
          '<p class="card-text">' + escapeHtml(faction.summary) + "</p>" +
          '<div class="card-text"><strong>Земли:</strong> ' + locLinks + "</div>" +
          '<div class="card-meta">' + figChips + "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function renderLocationCard(location) {
    var url = objectUrl(location.id);
    var factions = location.factionIds.map(getFactionById).filter(Boolean);
    var figures = getFiguresByLocation(location.id);

    return (
      '<article class="card">' +
        '<a class="card-media" href="' + url + '">' +
          '<img src="' + escapeHtml(location.image) + '" alt="' + escapeHtml(location.imageAlt) + '" width="320" height="240" loading="lazy" decoding="async">' +
        "</a>" +
        '<div class="card-body">' +
          '<div class="card-meta">' +
            factions.map(function (f) {
              return '<a class="badge badge--' + escapeHtml(f.id) + '" href="' + objectUrl(f.id) + '">' + escapeHtml(f.name) + "</a>";
            }).join("") +
          "</div>" +
          '<h3 class="card-title"><a href="' + url + '">' + escapeHtml(location.name) + "</a></h3>" +
          '<p class="card-text">' + escapeHtml(firstSentence(location.description)) + "</p>" +
          '<div class="card-footer-link">Фигур отсюда: ' + figures.length + "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function buildWorldMapSvg(options) {
    var focusId = options && options.focusId ? options.focusId : "";
    var titleText = options && options.title ? options.title : "Карта мира «Коло Брани»";

    var markers = MUSEUM.locations.map(function (loc) {
      var cx = (loc.mapX * 8).toFixed(1);
      var cy = (loc.mapY * 4.8).toFixed(1);
      var primaryFaction = loc.factionIds[0] || "strazha";
      var palette = FACTION_COLORS[primaryFaction] || FACTION_COLORS.strazha;
      var isFocused = loc.id === focusId;
      var figCount = getFiguresByLocation(loc.id).length;
      var labelW = Math.max(126, loc.name.length * 9 + 24);
      var labelX = Number(cx) - labelW / 2;
      if (labelX < 10) labelX = 10;
      if (labelX + labelW > 790) labelX = 790 - labelW;
      var labelY = Number(cy) + 22;

      return (
        '<a class="svg-node-link" href="' + objectUrl(loc.id) + '" aria-label="Локация: ' + escapeHtml(loc.name) + ", фигур: " + figCount + '">' +
          '<circle class="node-focus-halo" cx="' + cx + '" cy="' + cy + '" r="' + (isFocused ? 25 : 21) + '" fill="none" stroke="' + (isFocused ? "#f7cf86" : "transparent") + '" stroke-width="' + (isFocused ? 3 : 0) + '" opacity="' + (isFocused ? 1 : 0) + '"/>' +
          '<circle class="node-ring" cx="' + cx + '" cy="' + cy + '" r="15" fill="' + palette.fill + '" stroke="' + palette.stroke + '" stroke-width="' + (isFocused ? 3.5 : 2.5) + '"/>' +
          '<polygon points="' + cx + "," + (Number(cy) - 7) + " " + (Number(cx) + 7) + "," + cy + " " + cx + "," + (Number(cy) + 7) + " " + (Number(cx) - 7) + "," + cy + '" fill="' + (isFocused ? "#f7cf86" : palette.text) + '"/>' +
          '<rect x="' + labelX.toFixed(1) + '" y="' + labelY.toFixed(1) + '" width="' + labelW + '" height="27" rx="5" fill="#151210" fill-opacity="0.92" stroke="' + (isFocused ? "#e5a94c" : "#6a5849") + '" stroke-width="1.2"/>' +
          '<text x="' + (labelX + labelW / 2).toFixed(1) + '" y="' + (labelY + 18).toFixed(1) + '" text-anchor="middle" fill="#f4ece1" font-family="system-ui, sans-serif" font-size="13.5" font-weight="' + (isFocused ? "700" : "600") + '">' + escapeHtml(loc.name) + "</text>" +
        "</a>"
      );
    }).join("");

    return (
      '<svg class="svg-canvas" viewBox="0 0 800 480" role="group" aria-label="' + escapeHtml(titleText) + '">' +
        '<rect x="0" y="0" width="800" height="480" fill="#171916"/>' +
        '<rect x="12" y="12" width="776" height="456" rx="8" fill="none" stroke="#4a3d33" stroke-width="1.5"/>' +
        '<g stroke="#292d27" stroke-width="1">' +
          '<line x1="200" y1="12" x2="200" y2="468"/><line x1="400" y1="12" x2="400" y2="468"/><line x1="600" y1="12" x2="600" y2="468"/>' +
          '<line x1="12" y1="160" x2="788" y2="160"/><line x1="12" y1="320" x2="788" y2="320"/>' +
        "</g>" +
        '<ellipse cx="560" cy="145" rx="185" ry="105" fill="#1c2a1f" opacity="0.75"/>' +
        '<ellipse cx="185" cy="125" rx="130" ry="80" fill="#17272b" opacity="0.8"/>' +
        '<ellipse cx="595" cy="345" rx="140" ry="85" fill="#2a1f19" opacity="0.75"/>' +
        '<path d="M168 42 C158 95, 196 142, 185 192 C175 245, 224 275, 226 320 C228 380, 178 425, 198 468" fill="none" stroke="#2c5960" stroke-width="26" stroke-linecap="round" opacity="0.75"/>' +
        '<path d="M168 42 C158 95, 196 142, 185 192 C175 245, 224 275, 226 320 C228 380, 178 425, 198 468" fill="none" stroke="#478990" stroke-width="4" stroke-dasharray="10 8" opacity="0.7"/>' +
        '<path d="M224 288 C365 292, 465 325, 592 346" fill="none" stroke="#99774c" stroke-width="3" stroke-dasharray="7 6" opacity="0.85"/>' +
        '<path d="M560 125 C552 210, 578 270, 592 346" fill="none" stroke="#7d6447" stroke-width="2.5" stroke-dasharray="5 6" opacity="0.75"/>' +
        '<g fill="#3f6246" opacity="0.65">' +
          '<polygon points="495,95 508,72 521,95"/><polygon points="622,110 636,84 650,110"/>' +
          '<polygon points="650,155 664,132 678,155"/><polygon points="475,168 487,147 499,168"/>' +
        "</g>" +
        '<text x="34" y="42" fill="#b7aa98" font-family="Palatino Linotype, Georgia, serif" font-size="14" font-style="italic">Река Студенец</text>' +
        '<text x="485" y="54" fill="#a8c9ab" font-family="Palatino Linotype, Georgia, serif" font-size="14" font-style="italic">Глухие урочища</text>' +
        '<g transform="translate(736,56)" stroke="#9b7b4c" fill="none">' +
          '<circle cx="0" cy="0" r="22" stroke-width="1.2"/>' +
          '<polygon points="0,-16 4,0 0,16 -4,0" fill="#e5a94c" stroke="none"/>' +
          '<polygon points="-16,0 0,-4 16,0 0,4" fill="#8b735a" stroke="none"/>' +
          '<text x="0" y="-27" text-anchor="middle" fill="#e5a94c" stroke="none" font-size="11" font-weight="700">С</text>' +
        "</g>" +
        markers +
      "</svg>"
    );
  }

  function buildFactionGraphSvg() {
    var coords = {
      chashcha: { x: 380, y: 92 },
      strazha: { x: 175, y: 304 },
      zavod: { x: 585, y: 304 }
    };

    var edgeStyles = {
      "Союз": { stroke: "#8ed49a", dash: "", text: "#8ed49a", offsetX: 28, offsetY: -8 },
      "Вражда": { stroke: "#f28e7d", dash: "9 6", text: "#f28e7d", offsetX: -28, offsetY: -8 },
      "Нейтралитет": { stroke: "#eab967", dash: "3 6", text: "#eab967", offsetX: 0, offsetY: -22 }
    };

    var edgesSvg = MUSEUM.relations.map(function (rel) {
      var p1 = coords[rel.from];
      var p2 = coords[rel.to];
      if (!p1 || !p2) return "";
      var style = edgeStyles[rel.type] || edgeStyles["Нейтралитет"];
      var mx = (p1.x + p2.x) / 2 + style.offsetX;
      var my = (p1.y + p2.y) / 2 + style.offsetY;
      var badgeW = 122;

      return (
        "<g>" +
          '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="' + style.stroke + '" stroke-width="3" ' + (style.dash ? 'stroke-dasharray="' + style.dash + '"' : "") + "/>" +
          '<rect x="' + (mx - badgeW / 2) + '" y="' + (my - 14) + '" width="' + badgeW + '" height="28" rx="14" fill="#151210" stroke="' + style.stroke + '" stroke-width="1.5"/>' +
          '<text x="' + mx + '" y="' + (my + 5) + '" text-anchor="middle" fill="' + style.text + '" font-family="system-ui, sans-serif" font-size="13.5" font-weight="700">' + escapeHtml(rel.type) + "</text>" +
        "</g>"
      );
    }).join("");

    var nodesSvg = MUSEUM.factions.map(function (faction) {
      var c = coords[faction.id];
      var palette = FACTION_COLORS[faction.id] || FACTION_COLORS.strazha;
      var figCount = getFiguresByFaction(faction.id).length;
      var labelW = 232;

      return (
        '<a class="svg-node-link" href="' + objectUrl(faction.id) + '" aria-label="Фракция: ' + escapeHtml(faction.name) + ", фигур: " + figCount + '">' +
          '<circle class="node-focus-halo" cx="' + c.x + '" cy="' + c.y + '" r="54" fill="none" stroke="transparent" stroke-width="0" opacity="0"/>' +
          '<circle class="node-ring" cx="' + c.x + '" cy="' + c.y + '" r="46" fill="' + palette.fill + '" stroke="' + palette.stroke + '" stroke-width="3"/>' +
          '<text x="' + c.x + '" y="' + (c.y - 2) + '" text-anchor="middle" fill="' + palette.text + '" font-family="Palatino Linotype, Georgia, serif" font-size="22" font-weight="700">' + figCount + "</text>" +
          '<text x="' + c.x + '" y="' + (c.y + 16) + '" text-anchor="middle" fill="#d1c1ad" font-family="system-ui, sans-serif" font-size="11.5">фигуры</text>' +
          '<rect x="' + (c.x - labelW / 2) + '" y="' + (c.y + 38) + '" width="' + labelW + '" height="30" rx="6" fill="#151210" stroke="' + palette.stroke + '" stroke-width="1.4"/>' +
          '<text x="' + c.x + '" y="' + (c.y + 58) + '" text-anchor="middle" fill="#f4ece1" font-family="system-ui, sans-serif" font-size="13.5" font-weight="700">' + escapeHtml(faction.name) + "</text>" +
        "</a>"
      );
    }).join("");

    return (
      '<svg class="svg-canvas" viewBox="0 0 760 400" role="group" aria-label="Схема отношений между тремя фракциями игры Коло Брани">' +
        '<rect x="0" y="0" width="760" height="400" fill="#161412"/>' +
        '<rect x="10" y="10" width="740" height="380" rx="8" fill="none" stroke="#4a3d33" stroke-width="1.5"/>' +
        edgesSvg +
        nodesSvg +
      "</svg>"
    );
  }

  function execCommandCopy(text) {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return execCommandCopy(text);
      });
    }
    return Promise.resolve(execCommandCopy(text));
  }

  function attachCopyHandler(button, statusEl) {
    if (!button || !statusEl) return;
    button.addEventListener("click", function () {
      var url = window.location.href;
      copyText(url).then(function (ok) {
        statusEl.textContent = "";
        window.setTimeout(function () {
          if (ok) {
            statusEl.textContent = "Ссылка на карточку скопирована в буфер обмена.";
          } else {
            statusEl.textContent = "Скопируйте адрес из строки браузера: " + url;
          }
        }, 25);
      });
    });
  }

  function initHomePage(main) { initHomePageCore(main); resumeLink(main); }
  function initHomePageCore(main) {
    var featuredIds = ["zolnik-storozh", "kornevoy-povodyr", "kamyshovy-skolzun", "podlyodny-vestnik"];
    var favIds = readFavorites(); var hasFav = favIds.length > 0;
    var featuredFigures = (hasFav ? favIds : featuredIds).map(getFigureById).filter(Boolean).slice(0, 4);

    main.innerHTML =
      '<div class="container">' +
        '<section class="hero-panel" aria-labelledby="home-title">' +
          '<div class="hero-backdrop" aria-hidden="true"></div>' +
          '<canvas class="hero-embers" aria-hidden="true"></canvas>' +
          '<div class="hero-content">' +
            '<span class="eyebrow">ОНЛАЙН-МУЗЕЙ ВЫМЫШЛЕННОЙ ТАКТИЧЕСКОЙ ИГРЫ</span>' +
            '<h1 id="home-title" class="hero-title"><span>KOLO</span><span>BRANI</span></h1>' +
            '<p class="hero-tagline">Мир, где каждый шаг имеет свою историю.</p>' +
            '<p class="lead">Исследуйте фигуры, узнавайте их правила хода, изучайте фракции и земли, на которых разворачивается их противостояние.</p>' +
            '<div class="hero-stats" aria-label="Состав музея">' +
              '<span><strong>' + MUSEUM.figures.length + '</strong> фигур</span>' +
              '<span><strong>' + MUSEUM.factions.length + '</strong> фракции</span>' +
              '<span><strong>' + MUSEUM.locations.length + '</strong> земли</span>' +
            '</div>' +
          '</div>' +
          '<form id="home-search-form" class="search-box" role="search">' +
            '<label class="search-label" for="home-figure-search">Найти фигуру</label>' +
            '<div class="search-row">' +
              '<div class="search-input-wrap">' +
                '<input id="home-figure-search" class="input-field" type="search" autocomplete="off" placeholder="Название фигуры, например Зольник-Сторож" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="home-search-listbox">' +
                '<ul id="home-search-listbox" class="search-suggestions" role="listbox" hidden></ul>' +
              "</div>" +
              '<button class="btn btn-primary" type="submit">Найти экспонат</button>' +
            "</div>" +
            '<div class="quick-examples"><a class="btn random-figure-btn" id="random-figure" href="catalog.html">Случайная фигура</a> Популярные экспонаты: ' +
              '<a href="' + objectUrl("zolnik-storozh") + '">Зольник-Сторож</a>, ' +
              '<a href="' + objectUrl("kamyshovy-skolzun") + '">Камышовый Скользун</a>, ' +
              '<a href="' + objectUrl("bolotny-svetec") + '">Болотный Светец</a>' +
            '</div>' +
          '</form>' +
          '<div class="hero-bottom-note"><span class="hero-rune">✦</span> Собрание существ, чья механика рождается из характера и происхождения</div>' +
        '</section>' +
        '<section class="section" aria-labelledby="home-figures-heading">' +
          '<div class="section-head">' +
            '<div><span class="eyebrow">' + (hasFav ? 'ВАША КОЛЛЕКЦИЯ' : 'ГЛАВНЫЙ ЗАЛ') + '</span><h2 id="home-figures-heading">' + (hasFav ? 'Ваше избранное' : 'С чего начать') + '</h2></div>' +
            '<a class="btn" href="catalog.html">Все ' + MUSEUM.figures.length + ' фигур в каталоге</a>' +
          "</div>" +
          '<div class="card-grid">' + featuredFigures.map(renderFigureCard).join("") + "</div>" +
        "</section>" +
        '<section class="section" aria-labelledby="home-factions-heading">' +
          '<div class="section-head">' +
            '<div><span class="eyebrow">ТРИ СИЛЫ ОДНОГО МИРА</span><h2 id="home-factions-heading">Фракции</h2></div>' +
            '<a class="btn" href="factions.html">Изучить отношения</a>' +
          "</div>" +
          '<div class="card-grid card-grid--three">' + MUSEUM.factions.map(renderFactionCard).join("") + "</div>" +
        "</section>" +
        '<section class="section" aria-labelledby="home-locations-heading">' +
          '<div class="section-head">' +
            '<div><span class="eyebrow">ЧЕТЫРЕ ЗЕМЛИ И ОДНА ГРАНИЦА</span><h2 id="home-locations-heading">Локации мира</h2></div>' +
            '<a class="btn" href="map.html">Открыть карту</a>' +
          "</div>" +
          '<div class="card-grid">' + MUSEUM.locations.map(renderLocationCard).join("") + "</div>" +
        "</section>" +
        '<section class="home-explore section" aria-label="Другие разделы музея">' +
          '<a class="explore-tile" href="map.html"><span>01 / ТЕРРИТОРИЯ</span><strong>Карта мира</strong><small>Четыре земли и их история</small></a>' +
          '<a class="explore-tile" href="catalog.html"><span>02 / СОБРАНИЕ</span><strong>Каталог фигур</strong><small>Поиск по имени, роли, фракции и месту</small></a>' +
          '<a class="explore-tile" href="about.html"><span>03 / ЗАМЫСЕЛ</span><strong>О проекте</strong><small>Идея, устройство и создание музея</small></a>' +
        '</section>' +
      "</div>";

    var form = document.getElementById("home-search-form");
    var input = document.getElementById("home-figure-search");
    var listbox = document.getElementById("home-search-listbox");
    var activeIndex = -1;
    var currentMatches = [];

    function closeListbox() {
      listbox.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      activeIndex = -1;
    }

    function getMatches(query) {
      var q = normalizeSearch(query);
      if (!q) return MUSEUM.figures.slice();
      return MUSEUM.figures.filter(function (fig) {
        return normalizeSearch(fig.name).indexOf(q) !== -1;
      });
    }

    function renderSuggestions() {
      var val = input.value;
      if (!val.trim()) {
        closeListbox();
        return;
      }
      currentMatches = getMatches(val);
      activeIndex = -1;

      if (currentMatches.length === 0) {
        listbox.innerHTML = '<li class="suggestion-empty">Совпадений не найдено. Нажмите Enter для поиска в каталоге.</li>';
      } else {
        listbox.innerHTML = currentMatches.map(function (fig, idx) {
          var faction = getFactionById(fig.factionId);
          return (
            '<li id="home-opt-' + idx + '" class="suggestion-option" role="option" aria-selected="false" data-figure-id="' + escapeHtml(fig.id) + '">' +
              '<span class="suggestion-name">' + escapeHtml(fig.name) + "</span>" +
              '<span class="suggestion-meta">' + escapeHtml(fig.role) + (faction ? " • " + escapeHtml(faction.name) : "") + "</span>" +
            "</li>"
          );
        }).join("");
      }

      listbox.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }

    function updateHighlight(nextIndex) {
      var options = listbox.querySelectorAll('[role="option"]');
      if (!options.length) return;
      if (nextIndex < 0) nextIndex = options.length - 1;
      if (nextIndex >= options.length) nextIndex = 0;
      activeIndex = nextIndex;
      options.forEach(function (opt, idx) {
        var selected = idx === activeIndex;
        opt.setAttribute("aria-selected", selected ? "true" : "false");
        if (selected) {
          input.setAttribute("aria-activedescendant", opt.id);
          opt.scrollIntoView({ block: "nearest" });
        }
      });
    }

    input.addEventListener("input", renderSuggestions);

    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        if (listbox.hidden) renderSuggestions();
        e.preventDefault();
        updateHighlight(activeIndex + 1);
      } else if (e.key === "ArrowUp") {
        if (listbox.hidden) renderSuggestions();
        e.preventDefault();
        updateHighlight(activeIndex - 1);
      } else if (e.key === "Escape") {
        closeListbox();
      } else if (e.key === "Enter" && activeIndex >= 0 && currentMatches[activeIndex]) {
        e.preventDefault();
        window.location.href = objectUrl(currentMatches[activeIndex].id);
      }
    });

    listbox.addEventListener("click", function (e) {
      var opt = e.target.closest("[data-figure-id]");
      if (opt) {
        window.location.href = objectUrl(opt.getAttribute("data-figure-id"));
      }
    });

    document.addEventListener("click", function (e) {
      if (!form.contains(e.target)) closeListbox();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q) {
        window.location.href = "catalog.html";
        return;
      }
      var matches = getMatches(q);
      if (activeIndex >= 0 && matches[activeIndex]) {
        window.location.href = objectUrl(matches[activeIndex].id);
      } else if (matches.length >= 1) {
        window.location.href = objectUrl(matches[0].id);
      } else {
        window.location.href = "catalog.html?q=" + encodeURIComponent(q);
      }
    });
  }

  function readCatalogStateFromUrl() {
    var raw = "";
    if (window.location.hash && window.location.hash.indexOf("#?") === 0) {
      raw = window.location.hash.slice(2);
    } else if (window.location.search) {
      raw = window.location.search.slice(1);
    }
    var params = new URLSearchParams(raw);
    return {
      q: (params.get("q") || "").trim(),
      faction: params.get("faction") || "",
      location: params.get("location") || "",
      role: params.get("role") || "",
      favorites: params.get("favorites") === "1"
    };
  }

  function writeCatalogStateToUrl(state, historyMode) {
    var params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.faction) params.set("faction", state.faction);
    if (state.location) params.set("location", state.location);
    if (state.role) params.set("role", state.role);
    if (state.favorites) params.set("favorites", "1");
    var qs = params.toString();
    var nextUrl = window.location.pathname + (qs ? "?" + qs : "");
    var currentUrl = window.location.pathname + window.location.search;

    if (currentUrl === nextUrl && !window.location.hash) return;

    try {
      if (historyMode === "push") {
        window.history.pushState({ catalog: true }, "", nextUrl);
      } else {
        window.history.replaceState({ catalog: true }, "", nextUrl);
      }
    } catch (e) {
      // Some browsers restrict History API changes on file:// pages.
      // A hash query keeps the filters shareable and works without a server.
      var nextHash = qs ? "#?" + qs : "";
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
    }
  }

  function initCatalogPage(main) {
    var roles = [];
    MUSEUM.figures.forEach(function (fig) {
      if (roles.indexOf(fig.role) === -1) roles.push(fig.role);
    });

    function buildChipRow(groupName, items, allLabel) {
      var chips = ['<button type="button" class="chip" data-filter-group="' + groupName + '" data-filter-value="" aria-pressed="true">' + escapeHtml(allLabel) + "</button>"];
      items.forEach(function (item) {
        chips.push('<button type="button" class="chip" data-filter-group="' + groupName + '" data-filter-value="' + escapeHtml(item.value) + '" aria-pressed="false">' + escapeHtml(item.label) + "</button>");
      });
      return '<div class="chip-group">' + chips.join("") + "</div>";
    }

    var factionOptions = MUSEUM.factions.map(function (f) { return { value: f.id, label: f.name }; });
    var locationOptions = MUSEUM.locations.map(function (l) { return { value: l.id, label: l.name }; });
    var roleOptions = roles.map(function (r) { return { value: r, label: r }; });

    main.innerHTML =
      '<div class="container">' +
        renderPageBanner("АРХИВ ЭКСПОНАТОВ", "Каталог фигур", "Найдите фигуру по имени, фракции, родной земле или тактической роли.", "art/backgrounds/catalog-banner.webp", "page-banner--catalog") +
        '<section class="filter-panel" aria-label="Поиск и фильтры каталога">' +
          '<div>' +
            '<label class="filter-block-label" for="catalog-search-input">Поиск по названию</label>' +
            '<input id="catalog-search-input" class="input-field" type="search" placeholder="Введите название фигуры...">' +
          "</div>" +
          '<div><span class="filter-block-label">Фракция</span>' + buildChipRow("faction", factionOptions, "Все фракции") + "</div>" +
          '<div><span class="filter-block-label">Родная локация</span>' + buildChipRow("location", locationOptions, "Все локации") + "</div>" +
          '<div><span class="filter-block-label">Роль на поле</span>' + buildChipRow("role", roleOptions, "Все роли") + "</div>" +
        "</section>" +
        '<div class="catalog-toolbar">' +
          '<div class="catalog-toolbar-left">' +
            '<div class="catalog-view-switch" role="group" aria-label="Какие фигуры показывать">' +
              '<button id="catalog-all-btn" class="catalog-view-btn" type="button" aria-pressed="true">Все фигуры <b id="catalog-all-count">' + MUSEUM.figures.length + '</b></button>' +
              '<button id="catalog-favorites-btn" class="catalog-view-btn favorites-filter" type="button" aria-pressed="false">Избранное <b id="catalog-favorites-count">0</b></button>' +
            '</div>' +
            '<div id="catalog-counter" class="results-counter" aria-live="polite"></div>' +
          '</div>' +
          '<button id="catalog-reset-btn" class="btn" type="button" hidden>Сбросить фильтры</button>' +
        "</div>" +
        '<div id="catalog-results"></div>' +
      "</div>";

    var searchInput = document.getElementById("catalog-search-input");
    var counterEl = document.getElementById("catalog-counter");
    var resetBtn = document.getElementById("catalog-reset-btn");
    var allBtn = document.getElementById("catalog-all-btn");
    var favoritesBtn = document.getElementById("catalog-favorites-btn");
    var resultsEl = document.getElementById("catalog-results");
    var state = readCatalogStateFromUrl();

    function applyFiltersAndRender(historyMode) {
      if (historyMode) {
        writeCatalogStateToUrl(state, historyMode);
      }

      searchInput.value = state.q;
      main.querySelectorAll("[data-filter-group]").forEach(function (btn) {
        var group = btn.getAttribute("data-filter-group");
        var val = btn.getAttribute("data-filter-value");
        btn.setAttribute("aria-pressed", state[group] === val ? "true" : "false");
      });

      var hasActive = Boolean(state.q || state.faction || state.location || state.role || state.favorites);
      resetBtn.hidden = !hasActive;
      if (favoritesBtn) {
        favoritesBtn.setAttribute("aria-pressed", state.favorites ? "true" : "false");
        favoritesBtn.classList.toggle("is-active", state.favorites);
      }
      if (allBtn) allBtn.setAttribute("aria-pressed", state.favorites ? "false" : "true");

      var qNorm = normalizeSearch(state.q);
      var filtered = MUSEUM.figures.filter(function (fig) {
        if (qNorm && normalizeSearch(fig.name).indexOf(qNorm) === -1) return false;
        if (state.faction && fig.factionId !== state.faction) return false;
        if (state.location && fig.locationId !== state.location) return false;
        if (state.role && fig.role !== state.role) return false;
        if (state.favorites && !isFavorite(fig.id)) return false;
        return true;
      });

      counterEl.textContent = state.favorites
        ? "Избранные фигуры: " + filtered.length + " из " + readFavorites().length
        : "Все фигуры: " + filtered.length + " из " + MUSEUM.figures.length;

      if (filtered.length === 0) {
        resultsEl.innerHTML =
          '<div class="empty-state">' +
            (state.favorites && readFavorites().length === 0 ? "<h2>Избранное пока пусто</h2><p>Нажмите кнопку «В избранное» на карточке любой фигуры. Сохранённые фигуры появятся здесь автоматически.</p>" : "<h2>Ничего не найдено</h2><p>По выбранному сочетанию фильтров и запроса фигур нет. Снимите часть ограничений или сбросьте поиск.</p>") +
            '<p><button id="empty-reset-btn" class="btn btn-primary" type="button">Показать все фигуры</button></p>' +
          "</div>";
        var emptyReset = document.getElementById("empty-reset-btn");
        if (emptyReset) {
          emptyReset.addEventListener("click", resetFilters);
        }
      } else {
        resultsEl.innerHTML = '<div class="card-grid">' + filtered.map(renderFigureCard).join("") + "</div>";
      }
      updateFavoriteUI();
    }

    function resetFilters() {
      state = { q: "", faction: "", location: "", role: "", favorites: false };
      applyFiltersAndRender("push");
    }

    searchInput.addEventListener("input", function () {
      state.q = searchInput.value.trim();
      applyFiltersAndRender("replace");
    });

    main.addEventListener("click", function (e) {
      var chip = e.target.closest("[data-filter-group]");
      if (!chip) return;
      var group = chip.getAttribute("data-filter-group");
      var val = chip.getAttribute("data-filter-value");
      state[group] = val;
      applyFiltersAndRender("push");
    });

    resetBtn.addEventListener("click", resetFilters);
    if (allBtn) allBtn.addEventListener("click", function () {
      state.favorites = false;
      applyFiltersAndRender("push");
    });
    if (favoritesBtn) favoritesBtn.addEventListener("click", function () {
      state.favorites = true;
      applyFiltersAndRender("push");
    });
    document.addEventListener("kb-favorites-changed", function () {
      if (state.favorites) applyFiltersAndRender(false);
    });

    window.addEventListener("pageshow", function () {
      state = readCatalogStateFromUrl();
      applyFiltersAndRender(false);
    });

    window.addEventListener("popstate", function () {
      state = readCatalogStateFromUrl();
      applyFiltersAndRender(false);
    });

    window.addEventListener("hashchange", function () {
      state = readCatalogStateFromUrl();
      applyFiltersAndRender(false);
    });

    applyFiltersAndRender(false);
  }

  function renderNotFoundObject(main, missingId) {
    document.title = "Экспонат не найден — Онлайн-музей «Коло Брани»";
    main.innerHTML =
      '<div class="container">' +
        '<div class="empty-state">' +
          "<h1>Экспонат не найден</h1>" +
          "<p>В собрании музея нет карточки с таким адресом" + (missingId ? " («" + escapeHtml(missingId) + "»)" : "") + ". Возможно, ссылка устарела или содержит опечатку.</p>" +
          '<p style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.75rem;margin-top:1.2rem;">' +
            '<a class="btn btn-primary" href="catalog.html">Перейти в каталог фигур</a>' +
            '<a class="btn" href="factions.html">Смотреть фракции</a>' +
            '<a class="btn" href="map.html">Открыть карту мира</a>' +
          "</p>" +
        "</div>" +
      "</div>";
  }

  function getFigureGallery(figure) {
    var items = Array.isArray(figure.gallery) ? figure.gallery.filter(function (item) {
      return item && typeof item.src === "string" && item.src.trim();
    }) : [];
    if (!items.length) items = [{ src: figure.image, alt: figure.imageAlt || figure.name, label: "Основной вид" }];
    return items.map(function (item, index) {
      return {
        src: item.src,
        alt: item.alt || (figure.name + " — ракурс " + (index + 1)),
        label: item.label || (index === 0 ? "Основной вид" : "Ракурс " + (index + 1))
      };
    });
  }

  function renderFigureGallery(figure) {
    var images = getFigureGallery(figure);
    var first = images[0];
    var thumbs = images.map(function (item, index) {
      return '<button class="gallery-thumb' + (index === 0 ? ' is-active' : '') + '" type="button" data-gallery-index="' + index + '" data-gallery-src="' + escapeHtml(item.src) + '" data-gallery-alt="' + escapeHtml(item.alt) + '" aria-pressed="' + (index === 0 ? 'true' : 'false') + '" aria-label="Показать: ' + escapeHtml(item.label) + '"><img src="' + escapeHtml(item.src) + '" alt="" loading="lazy" decoding="async"><span>' + escapeHtml(item.label) + '</span></button>';
    }).join("");
    return '<div class="figure-gallery" data-figure-gallery>' +
      '<div class="art-frame art-frame--gallery"><img class="gallery-main-image" data-gallery-main src="' + escapeHtml(first.src) + '" alt="' + escapeHtml(first.alt) + '" width="900" height="900" loading="eager" decoding="async"></div>' +
      '<div class="gallery-footer"><span class="gallery-count" data-gallery-count>Вид 1 / ' + images.length + '</span>' +
      (images.length === 1 ? '<span class="gallery-hint">Дополнительные ракурсы можно добавить позже</span>' : '') +
      '</div>' +
      (images.length > 1 ? '<div class="gallery-thumbnails" role="group" aria-label="Ракурсы фигуры">' + thumbs + '</div>' : '') +
      '</div>';
  }

  function initFigureGallery() {
    document.addEventListener("click", function (event) {
      var thumb = event.target.closest("[data-gallery-src]");
      if (!thumb) return;
      var gallery = thumb.closest("[data-figure-gallery]");
      if (!gallery) return;
      var mainImage = gallery.querySelector("[data-gallery-main]");
      if (!mainImage) return;
      mainImage.src = thumb.getAttribute("data-gallery-src");
      mainImage.alt = thumb.getAttribute("data-gallery-alt") || "";
      gallery.querySelectorAll("[data-gallery-src]").forEach(function (button) {
        var active = button.getAttribute("data-gallery-index") === thumb.getAttribute("data-gallery-index");
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      var count = gallery.querySelector("[data-gallery-count]");
      if (count) count.textContent = "Вид " + (Number(thumb.getAttribute("data-gallery-index")) + 1) + " / " + gallery.querySelectorAll("[data-gallery-src]").length;
    });
  }

  function renderFigureDetail(main, figure) {
    var faction = getFactionById(figure.factionId);
    var location = getLocationById(figure.locationId);
    var sameLocation = getFiguresByLocation(figure.locationId).filter(function (f) { return f.id !== figure.id; });
    var sameFaction = getFiguresByFaction(figure.factionId).filter(function (f) { return f.id !== figure.id; });

    document.title = figure.name + " — Фигура музея «Коло Брани»";

    main.innerHTML =
      '<div class="container">' +
        '<nav class="breadcrumbs" aria-label="Хлебные крошки">' +
          "<ol>" +
            '<li><a href="index.html">Главная</a></li>' +
            '<li><a href="catalog.html">Каталог фигур</a></li>' +
            '<li aria-current="page">' + escapeHtml(figure.name) + "</li>" +
          "</ol>" +
        "</nav>" +
        '<div class="object-layout">' +
          '<aside class="art-showcase">' +
            renderFigureGallery(figure) +
            '<div class="share-bar">' +
              renderFavoriteButton(figure.id, true) +
              '<button id="copy-link-btn" class="btn" type="button">Скопировать ссылку</button>' +
              '<a class="btn" href="map.html?focus=' + escapeHtml(figure.locationId) + '">Показать на карте</a>' +
              '<span id="copy-link-status" class="copy-status" aria-live="polite"></span>' +
            "</div>" +
          "</aside>" +
          '<article>' +
            "<h1>" + escapeHtml(figure.name) + "</h1>" +
            '<dl class="facts facts--detail">' +
              '<div class="fact fact--role"><dt>Роль</dt><dd>' + escapeHtml(figure.role) + '</dd></div>' +
              '<div class="fact fact--trait"><dt>Характер</dt><dd>' + escapeHtml(figure.trait) + '</dd></div>' +
              '<div class="fact fact--people"><dt>Народ</dt><dd>' + escapeHtml(figure.people) + '</dd></div>' +
              (faction ? '<div class="fact fact--faction fkc-' + escapeHtml(faction.id) + '"><dt>Фракция</dt><dd><img class="faction-sym" src="' + escapeHtml(faction.image) + '" alt="" width="28" height="28"> <a href="' + objectUrl(faction.id) + '">' + escapeHtml(faction.name) + '</a></dd></div>' : '') +
              (location ? '<div class="fact fact--land"><dt>Родная земля</dt><dd><a href="' + objectUrl(location.id) + '">' + escapeHtml(location.name) + '</a></dd></div>' : '') +
            '</dl>' +
            '<div class="detail-blocks">' +
              '<section class="detail-card detail-card--rule">' +
                "<h2>Как ходит и бьёт</h2>" +
                "<p>" + escapeHtml(figure.moves) + "</p>" +
              "</section>" +
              '<section class="detail-card">' +
                "<h2>Происхождение</h2>" +
                "<p>" + escapeHtml(figure.lore) + "</p>" +
              "</section>" +
              '<section class="detail-card detail-card--why">' +
                "<h2>Почему она так устроена</h2>" +
                "<p>" + escapeHtml(figure.why) + "</p>" +
              "</section>" +
              '<section class="detail-card detail-card--fact"><h2>Интересный факт</h2><p>' + escapeHtml(figure.fact) + "</p></section>" +
            "</div>" +
          "</article>" +
        "</div>" +
        '<section class="section" aria-labelledby="same-loc-heading">' +
          '<div class="section-head">' +
            '<h2 id="same-loc-heading">Из той же локации: ' + (location ? escapeHtml(location.name) : "") + "</h2>" +
            (location ? '<a class="btn" href="' + objectUrl(location.id) + '">Открыть локацию</a>' : "") +
          "</div>" +
          '<div class="card-grid">' + sameLocation.map(renderFigureCard).join("") + "</div>" +
        "</section>" +
        '<section class="section" aria-labelledby="same-fac-heading">' +
          '<div class="section-head">' +
            '<h2 id="same-fac-heading">Из той же фракции: ' + (faction ? escapeHtml(faction.name) : "") + "</h2>" +
            (faction ? '<a class="btn" href="' + objectUrl(faction.id) + '">Открыть фракцию</a>' : "") +
          "</div>" +
          '<div class="card-grid">' + sameFaction.map(renderFigureCard).join("") + "</div>" +
        "</section>" +
      "</div>";

    attachCopyHandler(document.getElementById("copy-link-btn"), document.getElementById("copy-link-status"));
  }

  function renderFactionDetail(main, faction) {
    var figures = getFiguresByFaction(faction.id);
    var locations = getLocationsByFaction(faction.id);
    var relations = getRelationsForFaction(faction.id);

    document.title = faction.name + " — Фракция музея «Коло Брани»";

    var relationsHtml = relations.map(function (rel) {
      var otherId = rel.from === faction.id ? rel.to : rel.from;
      var other = getFactionById(otherId);
      if (!other) return "";
      return (
        '<article class="relation-card">' +
          '<span class="relation-type ' + relationClass(rel.type) + '">' + escapeHtml(rel.type) + "</span>" +
          '<h3><a href="' + objectUrl(other.id) + '">' + escapeHtml(other.name) + "</a></h3>" +
          "<p>" + escapeHtml(rel.note) + "</p>" +
        "</article>"
      );
    }).join("");

    main.innerHTML =
      '<div class="container">' +
        '<nav class="breadcrumbs" aria-label="Хлебные крошки">' +
          "<ol>" +
            '<li><a href="index.html">Главная</a></li>' +
            '<li><a href="factions.html">Фракции</a></li>' +
            '<li aria-current="page">' + escapeHtml(faction.name) + "</li>" +
          "</ol>" +
        "</nav>" +
        '<div class="object-layout">' +
          '<aside class="art-showcase">' +
            '<div class="art-frame">' +
              '<img src="' + escapeHtml(faction.image) + '" alt="' + escapeHtml(faction.imageAlt) + '" width="240" height="240" loading="lazy" decoding="async">' +
            "</div>" +
            '<div class="share-bar">' +
              '<button id="copy-link-btn" class="btn" type="button">Скопировать ссылку</button>' +
              '<span id="copy-link-status" class="copy-status" aria-live="polite"></span>' +
            "</div>" +
          "</aside>" +
          "<article>" +
            '<div class="object-meta-row"><span class="badge badge--' + escapeHtml(faction.id) + '">Фракция</span></div>' +
            "<h1>" + escapeHtml(faction.name) + "</h1>" +
            '<div class="detail-card">' +
              "<h2>О фракции</h2>" +
              "<p>" + escapeHtml(faction.summary) + "</p>" +
              '<p style="margin-top:0.85rem;"><a href="factions.html">Открыть общую схему отношений фракций</a></p>' +
            "</div>" +
          "</article>" +
        "</div>" +
        '<section class="section" aria-labelledby="fac-relations-heading">' +
          '<div class="section-head"><h2 id="fac-relations-heading">Отношения с другими фракциями</h2></div>' +
          '<div class="relations-list">' + relationsHtml + "</div>" +
        "</section>" +
        '<section class="section" aria-labelledby="fac-locations-heading">' +
          '<div class="section-head"><h2 id="fac-locations-heading">Родные локации</h2></div>' +
          '<div class="card-grid">' + locations.map(renderLocationCard).join("") + "</div>" +
        "</section>" +
        '<section class="section" aria-labelledby="fac-figures-heading">' +
          '<div class="section-head"><h2 id="fac-figures-heading">Состав фракции (' + figures.length + ")</h2></div>" +
          '<div class="card-grid">' + figures.map(renderFigureCard).join("") + "</div>" +
        "</section>" +
      "</div>";

    attachCopyHandler(document.getElementById("copy-link-btn"), document.getElementById("copy-link-status"));
  }

  function renderLocationDetail(main, location) {
    var factions = location.factionIds.map(getFactionById).filter(Boolean);
    var figures = getFiguresByLocation(location.id);

    document.title = location.name + " — Локация музея «Коло Брани»";

    main.innerHTML =
      '<div class="container">' +
        '<nav class="breadcrumbs" aria-label="Хлебные крошки">' +
          "<ol>" +
            '<li><a href="index.html">Главная</a></li>' +
            '<li><a href="map.html">Карта мира</a></li>' +
            '<li aria-current="page">' + escapeHtml(location.name) + "</li>" +
          "</ol>" +
        "</nav>" +
        '<section class="location-hero" style="--location-hero-image:url(\'art/backgrounds/location-' + escapeHtml(location.id) + '-wide.webp\')">' +
          '<div class="location-hero-content"><span class="eyebrow">ЗЕМЛИ КОЛО БРАНИ</span><h1>' + escapeHtml(location.name) + '</h1><p>' + escapeHtml(location.nature) + '</p></div>' +
        '</section>' +
        '<div class="object-layout">' +
          '<aside class="art-showcase">' +
            '<div class="art-frame">' +
              '<img src="' + escapeHtml(location.image) + '" alt="' + escapeHtml(location.imageAlt) + '" width="320" height="240" loading="lazy" decoding="async">' +
            "</div>" +
            '<div class="share-bar">' +
              '<button id="copy-link-btn" class="btn" type="button">Скопировать ссылку</button>' +
              '<span id="copy-link-status" class="copy-status" aria-live="polite"></span>' +
            "</div>" +
          "</aside>" +
          "<article>" +
            '<div class="object-meta-row">' +
              '<span class="badge">Локация</span>' +
              factions.map(function (f) {
                return '<a class="badge badge--' + escapeHtml(f.id) + '" href="' + objectUrl(f.id) + '">' + escapeHtml(f.name) + "</a>";
              }).join("") +
            "</div>" +
            '<div class="detail-card">' +
              "<h2>Описание местности</h2>" +
              "<p>" + escapeHtml(location.description) + "</p>" +
            "</div>" +
          "</article>" +
        "</div>" +
        '<section class="section" aria-labelledby="loc-map-heading">' +
          '<div class="section-head">' +
            '<h2 id="loc-map-heading">Положение на карте мира</h2>' +
            '<a class="btn" href="map.html?focus=' + encodeURIComponent(location.id) + '">Открыть большую карту</a>' +
          "</div>" +
          '<div class="svg-panel">' +
            buildWorldMapSvg({ focusId: location.id, title: "Положение локации " + location.name + " на карте мира" }) +
          "</div>" +
        "</section>" +
        '<section class="section" aria-labelledby="loc-figures-heading">' +
          '<div class="section-head"><h2 id="loc-figures-heading">Фигуры из этой локации (' + figures.length + ")</h2></div>" +
          '<div class="card-grid">' + figures.map(renderFigureCard).join("") + "</div>" +
        "</section>" +
      "</div>";

    attachCopyHandler(document.getElementById("copy-link-btn"), document.getElementById("copy-link-status"));
  }

  function initObjectPage(main) { initObjectPageCore(main); setupReading(main); setupPresent(main); extendLocation(main); }
  function initObjectPageCore(main) {
    var params = new URLSearchParams(window.location.search);
    var id = (params.get("id") || "").trim();

    if (!id) {
      renderNotFoundObject(main, "");
      return;
    }

    var figure = getFigureById(id);
    if (figure) {
      renderFigureDetail(main, figure);
      return;
    }

    var faction = getFactionById(id);
    if (faction) {
      renderFactionDetail(main, faction);
      return;
    }

    var location = getLocationById(id);
    if (location) {
      renderLocationDetail(main, location);
      return;
    }

    renderNotFoundObject(main, id);
  }

  function initMapPage(main) { initMapPageCore(main); setupPresent(main); addLegend(main); }
  function initMapPageCore(main) {
    var params = new URLSearchParams(window.location.search);
    var focusId = params.get("focus") || "";

    var listHtml = MUSEUM.locations.map(function (loc) {
      var factions = loc.factionIds.map(getFactionById).filter(Boolean);
      var figures = getFiguresByLocation(loc.id);
      var isFocused = loc.id === focusId;

      return (
        '<article class="location-list-item' + (isFocused ? " location-list-item--active" : "") + '">' +
          '<a class="location-list-thumb" href="' + objectUrl(loc.id) + '"><img src="' + escapeHtml(loc.image) + '" alt="" loading="lazy" decoding="async"></a>' +
          '<div class="location-list-copy">' +
            '<h3><a href="' + objectUrl(loc.id) + '">' + escapeHtml(loc.name) + "</a></h3>" +
            '<div class="card-meta" style="margin-bottom:0.5rem;">' +
              factions.map(function (f) {
                return '<a class="badge badge--' + escapeHtml(f.id) + '" href="' + objectUrl(f.id) + '">' + escapeHtml(f.name) + "</a>";
              }).join("") +
            "</div>" +
            '<p class="card-text">' + escapeHtml(firstSentence(loc.description)) + "</p>" +
            '<div class="card-text" style="margin-top:0.45rem;"><strong>Фигуры:</strong> ' +
              figures.map(function (fig) {
                return '<a href="' + objectUrl(fig.id) + '">' + escapeHtml(fig.name) + "</a>";
              }).join(", ") +
            "</div>" +
          '</div>' +
        "</article>"
      );
    }).join("");

    main.innerHTML =
      '<div class="container">' +
        renderPageBanner("ЗЕМЛИ И ПЕРЕПРАВЫ", "Карта мира", "Выберите метку на карте или землю в списке, чтобы открыть её историю и связанные с ней фигуры.", "art/backgrounds/map-banner.webp", "page-banner--map") +
        '<div class="map-layout" style="margin-top:1.35rem;">' +
          '<section class="svg-panel" aria-label="Интерактивная карта локаций">' +
            buildWorldMapSvg({ focusId: focusId, title: "Интерактивная карта мира Коло Брани" }) +
          "</section>" +
          '<section aria-label="Список локаций">' +
            '<div class="location-list">' + listHtml + "</div>" +
          "</section>" +
        "</div>" +
      "</div>";
  }

  function initFactionsPage(main) { initFactionsPageCore(main); addLegend(main); }
  function initFactionsPageCore(main) {
    var relationsHtml = MUSEUM.relations.map(function (rel) {
      var fromFaction = getFactionById(rel.from);
      var toFaction = getFactionById(rel.to);
      if (!fromFaction || !toFaction) return "";

      return (
        '<article class="relation-card">' +
          '<span class="relation-type ' + relationClass(rel.type) + '">' + escapeHtml(rel.type) + "</span>" +
          '<h3><a href="' + objectUrl(fromFaction.id) + '">' + escapeHtml(fromFaction.name) + '</a> и <a href="' + objectUrl(toFaction.id) + '">' + escapeHtml(toFaction.name) + "</a></h3>" +
          "<p>" + escapeHtml(rel.note) + "</p>" +
        "</article>"
      );
    }).join("");

    main.innerHTML =
      '<div class="container">' +
        renderPageBanner("СОЮЗЫ И ПРОТИВОСТОЯНИЯ", "Фракции мира", "Изучите три силы Коло Брани, их земли, состав и историю отношений.", "art/backgrounds/factions-banner.webp", "page-banner--factions") +
        '<section class="section" style="margin-top:1.35rem;" aria-labelledby="schema-heading">' +
          '<div class="section-head"><h2 id="schema-heading">Схема отношений</h2></div>' +
          '<div class="svg-panel">' + buildFactionGraphSvg() + "</div>" +
          '<div class="relations-list">' + relationsHtml + "</div>" +
        "</section>" +
        '<section class="section" aria-labelledby="all-factions-heading">' +
          '<div class="section-head"><h2 id="all-factions-heading">Все фракции мира</h2></div>' +
          '<div class="card-grid card-grid--three">' + MUSEUM.factions.map(renderFactionCard).join("") + "</div>" +
        "</section>" +
      "</div>";
  }

  function initAboutPage(main) {
    main.innerHTML =
      '<div class="container">' +
        renderPageBanner("ЗАМЫСЕЛ И СОЗДАНИЕ", "О проекте", "Как устроен мир, почему фигуры ходят именно так и как создавался онлайн-музей.", "art/backgrounds/about-banner.webp", "page-banner--about") +
        '<div class="about-grid">' +
          '<section class="info-panel">' +
            "<h2>Об авторском мире</h2>" +
            "<p>Онлайн-музей посвящён вымышленной пошаговой тактической игре «Коло Брани». Весь сеттинг, названия фракций, земель и фигур полностью оригинальны. Образы духов очага, лесных сторожей и болотных огоньков поданы как свободная авторская интерпретация мотивов славянского фольклора и народных сказок, а не как историческая реконструкция.</p>" +
            "<p>Главная идея музея — показать, что механика каждой фигуры на клетчатом поле не случайна: длина шага, прыжок или направление удара вытекают из её характера и происхождения.</p>" +
          "</section>" +
          '<section class="info-panel">' +
            "<h2>Источники вдохновения</h2>" +
            "<ul>" +
              "<li>Восточнославянские народные сказки, былички и поверья о духах леса, пограничных межевых знаках и омутах.</li>" +
              "<li>Классические пошаговые настольные игры на клетчатой доске с разными правилами хода для каждой фигуры.</li>" +
              "<li>Традиционный геометрический орнамент северной резьбы и ткачества как ориентир для сдержанного оформления.</li>" +
            "</ul>" +
          "</section>" +
          '<section class="info-panel">' +
            "<h2>Состав собрания музея</h2>" +
            "<p>В текущей экспозиции представлены " + MUSEUM.factions.length + " фракции, " + MUSEUM.locations.length + " локации и " + MUSEUM.figures.length + " полностью описанных фигур. Все переходы между карточками связаны через единый каталог данных.</p>" +
          "</section>" +
          '<section class="info-panel">' +
            "<h2>Авторство и лицензии на арты</h2>" +
            "<p><strong>Автор проекта и лора:</strong> Борисов Никита Дмитриевич</p>" +
            "<p><strong>Инструмент создания прототипа:</strong> Claude</p>" +
            "<p><strong>Иллюстрации и эмблемы:</strong> визуальные материалы созданы с использованием генеративного ИИ и затем отобраны и подключены к страницам музея. Инструмент и модели: Flux-2-Klein_9B.</p>" +
            "<p><strong>Промпты:</strong> исходные запросы для генерации иллюстраций фиксируются в журнале промптов проекта.</p>" +
          "</section>" +
        "</div>" +
      "</div>";
  }

  /* ===== v6: прогресс чтения, искры в hero, акцент фракции, случайная фигура ===== */
  function initScrollProgress() {
    var bar = document.createElement('div'); bar.className = 'scroll-progress'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<i></i>';
    document.body.appendChild(bar);
    var fill = bar.firstChild, ticking = false;
    function upd() { var h = document.documentElement.scrollHeight - window.innerHeight; fill.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')'; ticking = false; }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }
  function initEmbers() {
    var cv = document.querySelector('.hero-embers');
    var reduced = false; try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (!cv || reduced || !cv.getContext) return;
    var ctx = cv.getContext('2d'), w = 0, h = 0, dots = [];
    function size() { w = cv.width = cv.offsetWidth; h = cv.height = cv.offsetHeight; }
    function mk(initial) { return { x: Math.random() * w, y: initial ? Math.random() * h : h + 10, r: 0.8 + Math.random() * 1.8, v: 0.25 + Math.random() * 0.6, d: Math.random() * 6.28, a: 0.25 + Math.random() * 0.55 }; }
    size(); for (var i = 0; i < 38; i++) dots.push(mk(true));
    window.addEventListener('resize', size);
    function frame() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        dots.forEach(function (p, i) {
          p.y -= p.v; p.d += 0.02; p.x += Math.sin(p.d) * 0.35;
          if (p.y < -10) dots[i] = mk(false);
          var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          g.addColorStop(0, 'rgba(255,196,110,' + p.a + ')'); g.addColorStop(1, 'rgba(255,150,60,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.28); ctx.fill();
        });
      }
      window.requestAnimationFrame(frame);
    }
    frame();
  }
  function applyFactionAccent() {
    var id = new URLSearchParams(window.location.search).get('id') || '';
    var f = getFigureById(id), fid = f ? f.factionId : (getFactionById(id) ? id : '');
    var pal = FACTION_COLORS[fid];
    if (document.body.getAttribute('data-page') !== 'object' || !pal) return;
    document.body.style.setProperty('--fc', pal.stroke); document.body.classList.add('has-fc');
  }
  function initRandomFigure() {
    var r = document.getElementById('random-figure'); if (!r || !MUSEUM.figures.length) return;
    function pick() { r.href = objectUrl(MUSEUM.figures[Math.floor(Math.random() * MUSEUM.figures.length)].id); }
    pick(); r.addEventListener('click', pick);
  }

  function bootstrap() {
    var page = document.body.getAttribute("data-page") || "index";
    renderHeader(page);
    renderFooter();

    var main = document.getElementById("main");
    if (!main || typeof MUSEUM === "undefined") return;

    if (page === "index") {
      initHomePage(main);
    } else if (page === "catalog") {
      initCatalogPage(main);
    } else if (page === "object") {
      initObjectPage(main);
    } else if (page === "map") {
      initMapPage(main);
    } else if (page === "factions") {
      initFactionsPage(main);
    } else if (page === "about") {
      initAboutPage(main);
    }
    initFavorites();
    initButtonJuice();
    initRevealMotion();
    initArtViewer();
    initFigureGallery();
    initAtmosphere();
    initScrollProgress();
    initEmbers();
    applyFactionAccent();
    initRandomFigure();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
