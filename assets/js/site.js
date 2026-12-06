/* Shared zero-dependency site engine:
   - Bulletproof Dark/Light theme toggle via event delegation + storage sync
   - Global ES / EN / PT language engine (persisted via localStorage)
   - Accessible Mobile Drawer (button, backdrop, Escape, resize auto-close)
   - Citation tabs, 1-click Copy, Expand/Collapse all <details>, Print CV, Sticky TOC scroll-spy */
(function () {
  var THEME_KEY = 'site-theme';
  var LANG_KEY = 'site-lang';

  function getTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function getLang() {
    var attr = document.documentElement.dataset.siteLang;
    if (attr === 'es' || attr === 'en' || attr === 'pt') return attr;
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === 'es' || saved === 'en' || saved === 'pt') return saved;
    } catch (e) {}
    return 'es';
  }

  var THEME_ICONS_SVG =
    '<svg class="svg-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
    '<svg class="svg-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';

  function syncThemeUI(theme) {
    var isDark = theme === 'dark';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    var meta = document.getElementById('meta-theme-color') || document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#111315' : '#FAF9F6');

    var lang = getLang();
    var tip = isDark
      ? (lang === 'en' ? 'Switch to light mode' : (lang === 'pt' ? 'Alternar para modo claro' : 'Cambiar a tema claro'))
      : (lang === 'en' ? 'Switch to dark mode' : (lang === 'pt' ? 'Alternar para modo escuro' : 'Cambiar a tema oscuro'));

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', tip);
      btn.setAttribute('title', tip);
      if (!btn.querySelector('.svg-moon')) {
        btn.innerHTML = THEME_ICONS_SVG;
      }
    });

    var topBtn = document.getElementById('back-to-top');
    if (topBtn) {
      var topTip = lang === 'en' ? 'Back to top' : (lang === 'pt' ? 'Voltar ao topo' : 'Volver arriba');
      topBtn.setAttribute('aria-label', topTip);
      topBtn.setAttribute('title', topTip);
    }
  }

  function toggleTheme() {
    var next = getTheme() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    syncThemeUI(next);
  }

  /* Global shared nav & common labels in ES / EN / PT */
  var COMMON_I18N = {
    es: {
      navBio: 'Inicio', navPub: 'Publicaciones', navData: 'Datos y Código', navPort: 'Portafolio y CV',
      drawerTitle: 'Navegación', drawerLang: 'Idioma', drawerQuick: 'Acceso directo',
      copyEmail: 'Copiar correo', copiedEmail: 'Correo copiado: alex.imba95@gmail.com',
      printCv: 'Imprimir / Guardar CV (PDF)',
      kPreprint: 'Preprint', kThesis: 'Tesis', kArticle: 'Artículo',
      navPriv: 'Privacidad y aviso',
      lblExpand: 'Expandir todo', lblCollapse: 'Contraer todo'
    },
    en: {
      navBio: 'Home', navPub: 'Publications', navData: 'Data & Code', navPort: 'Portfolio & CV',
      drawerTitle: 'Navigation', drawerLang: 'Language', drawerQuick: 'Quick links',
      copyEmail: 'Copy email', copiedEmail: 'Email copied: alex.imba95@gmail.com',
      printCv: 'Print / Save CV (PDF)',
      kPreprint: 'Preprint', kThesis: 'Thesis', kArticle: 'Article',
      navPriv: 'Privacy & Notice',
      lblExpand: 'Expand all', lblCollapse: 'Collapse all'
    },
    pt: {
      navBio: 'Início', navPub: 'Publicações', navData: 'Dados e Código', navPort: 'Portfólio e CV',
      drawerTitle: 'Navegação', drawerLang: 'Idioma', drawerQuick: 'Acesso direto',
      copyEmail: 'Copiar e-mail', copiedEmail: 'E-mail copiado: alex.imba95@gmail.com',
      printCv: 'Imprimir / Salvar CV (PDF)',
      kPreprint: 'Preprint', kThesis: 'Tese', kArticle: 'Artigo',
      navPriv: 'Privacidade e aviso',
      lblExpand: 'Expandir tudo', lblCollapse: 'Recolher tudo'
    }
  };

  function applyLang(lang, save) {
    if (lang !== 'es' && lang !== 'en' && lang !== 'pt') lang = 'es';
    document.documentElement.dataset.siteLang = lang;
    if (!document.documentElement.hasAttribute('data-fixed-lang')) {
      document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    }
    if (save) {
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    }

    /* Update button active states */
    document.querySelectorAll('[data-set-lang]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-set-lang') === lang);
    });

    /* Apply common dictionary + optional per-page window.PAGE_I18N */
    var common = COMMON_I18N[lang] || COMMON_I18N.es;
    var pageDict = (window.PAGE_I18N && window.PAGE_I18N[lang]) ? window.PAGE_I18N[lang] : null;

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var val = (pageDict && pageDict[key] !== undefined) ? pageDict[key] : common[key];
      if (val !== undefined) {
        if (el.hasAttribute('data-i18n-html')) el.innerHTML = val;
        else el.textContent = val;
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      var val = (pageDict && pageDict[key] !== undefined) ? pageDict[key] : common[key];
      if (val !== undefined) el.setAttribute('placeholder', val);
    });

    syncThemeUI(getTheme());
    if (typeof window.onSiteLangChange === 'function') {
      window.onSiteLangChange(lang);
    }
  }

  function flashButton(btn) {
    if (!btn || btn.dataset.flashing === '1') return;
    var orig = btn.textContent;
    var lang = getLang();
    btn.dataset.flashing = '1';
    btn.textContent = lang === 'en' ? '✓ Copied' : (lang === 'pt' ? '✓ Copiado' : '✓ Copiado');
    setTimeout(function () {
      btn.textContent = orig;
      btn.dataset.flashing = '0';
    }, 1600);
  }

  function openHashDetails() {
    var h = window.location.hash;
    if (!h || h.length < 2) return;
    var target = document.getElementById(h.slice(1));
    if (!target) return;
    var det = target.tagName === 'DETAILS' ? target : target.closest('details');
    if (det) det.open = true;
  }

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__siteToastTimer);
    window.__siteToastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }

  function copyString(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(msg); }).catch(function () { fallbackCopy(text, msg); });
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

  /* Global Event Delegation */
  document.addEventListener('click', function (e) {
    var themeBtn = e.target.closest('[data-theme-toggle]');
    if (themeBtn) { e.preventDefault(); toggleTheme(); return; }

    var langBtn = e.target.closest('[data-set-lang]');
    if (langBtn) {
      e.preventDefault();
      applyLang(langBtn.getAttribute('data-set-lang'), true);
      if (langBtn.classList.contains('drawer-lang-btn')) setDrawer(false);
      return;
    }

    var saveLangLink = e.target.closest('[data-save-lang]');
    if (saveLangLink) {
      try { localStorage.setItem(LANG_KEY, saveLangLink.getAttribute('data-save-lang')); } catch (err) {}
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

    var printBtn = e.target.closest('[data-print-page]');
    if (printBtn) { e.preventDefault(); window.print(); return; }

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
      var src = document.getElementById(copyBtn.getAttribute('data-copy-target'));
      if (src) {
        copyString(src.textContent.trim(), copyBtn.getAttribute('data-copied-msg') || 'Copiado');
        flashButton(copyBtn);
      }
      return;
    }

    var copyLit = e.target.closest('[data-copy-text]');
    if (copyLit) {
      var lang = getLang();
      var fallbackMsg = COMMON_I18N[lang].copiedEmail;
      copyString(copyLit.getAttribute('data-copy-text'), copyLit.getAttribute('data-copied-msg') || fallbackMsg);
      flashButton(copyLit);
      return;
    }

    var expandBtn = e.target.closest('[data-expand-all]');
    if (expandBtn) {
      var scope = document.querySelector(expandBtn.getAttribute('data-expand-all')) || document;
      var boxes = Array.prototype.slice.call(scope.querySelectorAll('details.doc-details'));
      var anyClosed = boxes.some(function (d) { return !d.open; });
      boxes.forEach(function (d) { d.open = anyClosed; });
      var c = COMMON_I18N[getLang()] || COMMON_I18N.es;
      expandBtn.textContent = anyClosed ? c.lblCollapse : c.lblExpand;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setDrawer(false);
      closeLightbox();
    }
  });

  /* Sober Image Lightbox (Zoom +/-/Reset + Download PNG, 100% Googlebot-safe) */
  var lbScale = 1;
  function ensureLightbox() {
    var el = document.getElementById('site-lightbox');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'site-lightbox';
    el.className = 'lb-modal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Visor de imagen científica');
    el.innerHTML =
      '<div class="lb-bar">' +
        '<span class="mono" id="lb-zoom-lbl" style="font-size:0.78rem;">100%</span>' +
        '<div class="lb-controls">' +
          '<button type="button" class="lb-btn" id="lb-out" aria-label="Alejar">−</button>' +
          '<button type="button" class="lb-btn" id="lb-reset">100%</button>' +
          '<button type="button" class="lb-btn" id="lb-in" aria-label="Acercar">+</button>' +
          '<a class="lb-btn" id="lb-dl" href="#" download>Descargar PNG ↓</a>' +
          '<button type="button" class="lb-btn" id="lb-close" aria-label="Cerrar">× Cerrar</button>' +
        '</div>' +
      '</div>' +
      '<div class="lb-stage" id="lb-stage"><img id="lb-img" src="" alt="" /></div>' +
      '<div class="lb-caption" id="lb-cap"></div>';
    document.body.appendChild(el);

    function setZoom(z) {
      lbScale = Math.max(0.5, Math.min(3, Math.round(z * 100) / 100));
      var img = document.getElementById('lb-img');
      if (img) img.style.transform = 'scale(' + lbScale + ')';
      var lbl = document.getElementById('lb-zoom-lbl');
      if (lbl) lbl.textContent = Math.round(lbScale * 100) + '%';
    }
    el.querySelector('#lb-in').addEventListener('click', function () { setZoom(lbScale + 0.35); });
    el.querySelector('#lb-out').addEventListener('click', function () { setZoom(lbScale - 0.35); });
    el.querySelector('#lb-reset').addEventListener('click', function () { setZoom(1); });
    el.querySelector('#lb-close').addEventListener('click', closeLightbox);
    el.querySelector('#lb-stage').addEventListener('click', function (ev) {
      if (ev.target.id === 'lb-stage') closeLightbox();
    });
    el.querySelector('#lb-stage').addEventListener('wheel', function (ev) {
      if (!el.classList.contains('open')) return;
      ev.preventDefault();
      setZoom(lbScale + (ev.deltaY < 0 ? 0.2 : -0.2));
    }, { passive: false });
    el._setZoom = setZoom;
    return el;
  }

  function openLightbox(href, alt, caption) {
    var lb = ensureLightbox();
    var img = lb.querySelector('#lb-img');
    var dl = lb.querySelector('#lb-dl');
    var cap = lb.querySelector('#lb-cap');
    img.src = href;
    img.alt = alt || '';
    dl.href = href;
    dl.setAttribute('download', href.split('/').pop() || 'figura.png');
    var lang = getLang();
    dl.textContent = lang === 'en' ? 'Download PNG ↓' : (lang === 'pt' ? 'Baixar PNG ↓' : 'Descargar PNG ↓');
    var closeBtn = lb.querySelector('#lb-close');
    if (closeBtn) closeBtn.textContent = lang === 'en' ? '× Close' : (lang === 'pt' ? '× Fechar' : '× Cerrar');
    cap.textContent = caption || alt || '';
    lb._setZoom(1);
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    var lb = document.getElementById('site-lightbox');
    if (lb && lb.classList.contains('open')) {
      lb.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('a.lightbox-trigger');
    if (trigger) {
      e.preventDefault();
      var img = trigger.querySelector('img');
      openLightbox(
        trigger.getAttribute('href'),
        img ? img.getAttribute('alt') : '',
        trigger.getAttribute('data-caption') || ''
      );
    }
  });

  /* Silent DataCite Citation Counter (>= 3 threshold — zero negative social proof) */
  function hydrateCitations() {
    document.querySelectorAll('[data-datacite-doi]').forEach(function (slot) {
      var doi = slot.getAttribute('data-datacite-doi');
      if (!doi || !window.fetch) return;
      fetch('https://api.datacite.org/dois/' + encodeURIComponent(doi))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var n = j && j.data && j.data.attributes ? Number(j.data.attributes.citationCount || 0) : 0;
          if (n >= 3) {
            slot.textContent = n + ' citas · DataCite';
            slot.classList.remove('hidden');
          }
        })
        .catch(function () {});
    });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia('(min-width: 768px)');
    if (mq.addEventListener) {
      mq.addEventListener('change', function (ev) { if (ev.matches) setDrawer(false); });
    }
  }

  window.addEventListener('storage', function (e) {
    if (e.key === THEME_KEY && (e.newValue === 'dark' || e.newValue === 'light')) syncThemeUI(e.newValue);
    if (e.key === LANG_KEY && (e.newValue === 'es' || e.newValue === 'en' || e.newValue === 'pt')) {
      if (!document.documentElement.hasAttribute('data-fixed-lang')) applyLang(e.newValue, false);
    }
  });

  window.addEventListener('beforeprint', function () {
    document.querySelectorAll('details.doc-details').forEach(function (d) { d.open = true; });
  });

  /* Sober Reading Progress Bar & Back-to-Top Button */
  function initScrollChrome() {
    var header = document.querySelector('.site-header');
    var bar = document.getElementById('scroll-progress');
    if (header && !bar) {
      bar = document.createElement('div');
      bar.id = 'scroll-progress';
      bar.className = 'scroll-progress';
      bar.setAttribute('aria-hidden', 'true');
      header.appendChild(bar);
    }

    var topBtn = document.getElementById('back-to-top');
    if (!topBtn) {
      topBtn = document.createElement('button');
      topBtn.id = 'back-to-top';
      topBtn.type = 'button';
      topBtn.className = 'back-to-top no-print';
      topBtn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
      topBtn.addEventListener('click', function () {
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      });
      document.body.appendChild(topBtn);
    }

    var ticking = false;
    function updateScroll() {
      ticking = false;
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, y / max));
      if (bar) bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      if (topBtn) topBtn.classList.toggle('visible', y > 340);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScroll);
      }
    }, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    updateScroll();
  }

  function init() {
    initScrollChrome();
    if (document.documentElement.hasAttribute('data-fixed-lang')) {
      syncThemeUI(getTheme());
    } else {
      applyLang(getLang(), false);
    }
    hydrateCitations();
    openHashDetails();
    window.addEventListener('hashchange', openHashDetails);

    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-desktop a[href^="#"]'));
    if (tocLinks.length && 'IntersectionObserver' in window) {
      var map = {};
      tocLinks.forEach(function (a) {
        var sec = document.getElementById(a.getAttribute('href').slice(1));
        if (sec) map[sec.id] = { link: a, el: sec };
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
