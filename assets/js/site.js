/* Shared zero-dependency interactions:
   - Bulletproof Dark/Light theme toggle via event delegation + storage sync
   - Accessible Mobile Drawer (button, backdrop, Escape, resize auto-close)
   - Citation tabs, 1-click Copy, Expand/Collapse all <details>, Sticky TOC scroll-spy */
(function () {
  var THEME_KEY = 'site-theme';

  function getTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function syncThemeUI(theme) {
    var isDark = theme === 'dark';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    var meta = document.getElementById('meta-theme-color') || document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#121314' : '#FAF9F6');

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('title', isDark ? 'Cambiar a tema claro / Light mode' : 'Cambiar a tema oscuro / Dark mode');
      var icon = btn.querySelector('.theme-icon');
      var lbl = btn.querySelector('.theme-lbl');
      if (icon) icon.textContent = isDark ? '☀' : '☾';
      if (lbl) lbl.textContent = isDark ? 'Claro' : 'Oscuro';
    });
  }

  function toggleTheme() {
    var next = getTheme() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    syncThemeUI(next);
  }

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__siteToastTimer);
    window.__siteToastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2000);
  }

  function copyString(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(msg);
      }).catch(function () { fallbackCopy(text, msg); });
    } else {
      fallbackCopy(text, msg);
    }
  }

  function fallbackCopy(text, msg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    showToast(msg);
  }

  /* Mobile Drawer Helpers */
  function setDrawer(open) {
    var drawer = document.getElementById('mobile-drawer');
    var backdrop = document.getElementById('drawer-backdrop');
    var toggle = document.querySelector('[data-menu-toggle]');
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  }

  /* Global Event Delegation — impossible to miss bindings */
  document.addEventListener('click', function (e) {
    var themeBtn = e.target.closest('[data-theme-toggle]');
    if (themeBtn) {
      e.preventDefault();
      toggleTheme();
      return;
    }

    var menuBtn = e.target.closest('[data-menu-toggle]');
    if (menuBtn) {
      e.preventDefault();
      var drawer = document.getElementById('mobile-drawer');
      setDrawer(!(drawer && drawer.classList.contains('open')));
      return;
    }

    if (e.target.closest('[data-menu-close]') || e.target.id === 'drawer-backdrop') {
      e.preventDefault();
      setDrawer(false);
      return;
    }

    var citeTab = e.target.closest('[data-cite-target]');
    if (citeTab) {
      var group = citeTab.closest('[data-cite-group]');
      if (!group) return;
      var target = citeTab.getAttribute('data-cite-target');
      group.querySelectorAll('[data-cite-target]').forEach(function (t) {
        t.classList.toggle('active', t === citeTab);
        t.setAttribute('aria-selected', t === citeTab ? 'true' : 'false');
      });
      group.querySelectorAll('[data-cite-panel]').forEach(function (p) {
        p.classList.toggle('hidden', p.getAttribute('data-cite-panel') !== target);
      });
      return;
    }

    var copyBtn = e.target.closest('[data-copy-target]');
    if (copyBtn) {
      var id = copyBtn.getAttribute('data-copy-target');
      var src = document.getElementById(id);
      if (src) {
        var msg = copyBtn.getAttribute('data-copied-msg') || 'Copiado';
        copyString(src.textContent.trim(), msg);
      }
      return;
    }

    var copyLit = e.target.closest('[data-copy-text]');
    if (copyLit) {
      copyString(copyLit.getAttribute('data-copy-text'), copyLit.getAttribute('data-copied-msg') || 'Copiado');
      return;
    }

    var expandBtn = e.target.closest('[data-expand-all]');
    if (expandBtn) {
      var scope = document.querySelector(expandBtn.getAttribute('data-expand-all')) || document;
      var boxes = Array.prototype.slice.call(scope.querySelectorAll('details.doc-details'));
      var anyClosed = boxes.some(function (d) { return !d.open; });
      boxes.forEach(function (d) { d.open = anyClosed; });
      expandBtn.textContent = anyClosed
        ? (expandBtn.getAttribute('data-lbl-collapse') || 'Contraer todo')
        : (expandBtn.getAttribute('data-lbl-expand') || 'Expandir todo');
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setDrawer(false);
  });

  if (window.matchMedia) {
    var mq = window.matchMedia('(min-width: 768px)');
    if (mq.addEventListener) {
      mq.addEventListener('change', function (ev) { if (ev.matches) setDrawer(false); });
    }
  }

  window.addEventListener('storage', function (e) {
    if (e.key === THEME_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
      syncThemeUI(e.newValue);
    }
  });

  window.addEventListener('beforeprint', function () {
    document.querySelectorAll('details.doc-details').forEach(function (d) { d.open = true; });
  });

  function init() {
    syncThemeUI(getTheme());

    /* Sticky TOC Scroll-Spy */
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-desktop a[href^="#"]'));
    if (tocLinks.length && 'IntersectionObserver' in window) {
      var map = {};
      tocLinks.forEach(function (a) {
        var id = a.getAttribute('href').slice(1);
        var sec = document.getElementById(id);
        if (sec) map[id] = { link: a, el: sec };
      });
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && map[en.target.id]) {
            tocLinks.forEach(function (a) { a.classList.remove('active'); });
            map[en.target.id].link.classList.add('active');
          }
        });
      }, { rootMargin: '-18% 0px -70% 0px' });
      Object.keys(map).forEach(function (k) { obs.observe(map[k].el); });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
