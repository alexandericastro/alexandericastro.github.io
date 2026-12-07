/* Shared zero-dependency site engine — alexandericastro.github.io (v20261206j)
   Fixes: #252 anchor persistence across applyLang, #253 Promise-safe copy, #255 race-safe flash,
   #256 openHashDetails scroll, #257 offsetTop scroll-spy, #245 pointer drag pan, #393 ?lang=,
   #405 lightbox counter, #410 preferred cite tab memory, #207 deferred DataCite, #466 navTools */
(function () {
  var THEME_KEY = 'site-theme';
  var LANG_KEY = 'site-lang';
  var CITE_FMT_KEY = 'pref-cite-fmt';
  var lastFocusedEl = null;
  var lbTriggers = [];
  var lbIndex = -1;
  var lbScale = 1;
  var maxScroll = 1;
  var printSavedDetails = null;
  var toastTimer = null;
  var toastClear = null;
  var memCiteCache = {};

  function getTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function detectDeviceLang() {
    try {
      if (navigator.userAgent && /bot|crawl|spider|slurp|bingpreview|mediapartners/i.test(navigator.userAgent)) {
        return 'es';
      }
    } catch (e) {}
    var list = [];
    try {
      if (Array.isArray(navigator.languages) && navigator.languages.length) list = navigator.languages;
      else if (navigator.language) list = [navigator.language];
      else if (navigator.userLanguage) list = [navigator.userLanguage];
    } catch (e) {}
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || '').toLowerCase();
      if (code.indexOf('es') === 0) return 'es';
      if (code.indexOf('pt') === 0) return 'pt';
      if (code.indexOf('en') === 0) return 'en';
    }
    return list.length ? 'en' : 'es';
  }

  function getLang() {
    if (!document.documentElement.hasAttribute('data-fixed-lang')) {
      try {
        var qLang = new URLSearchParams(window.location.search).get('lang');
        if (qLang === 'es' || qLang === 'en' || qLang === 'pt') return qLang;
      } catch (e) {}
    }
    var attr = document.documentElement.dataset.siteLang;
    if (attr === 'es' || attr === 'en' || attr === 'pt') return attr;
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === 'es' || saved === 'en' || saved === 'pt') return saved;
    } catch (e) {}
    return detectDeviceLang();
  }

  var THEME_ICONS_SVG =
    '<svg class="svg-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
    '<svg class="svg-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';

  var COMMON_I18N = {
    es: {
      skipLink: 'Saltar al contenido',
      navBio: 'Inicio', navPub: 'Publicaciones', navData: 'Datos y Código', navTools: 'Herramientas', navPort: 'Portafolio', navCv: 'CV', navContact: 'Contacto',
      drawerTitle: 'Navegación', drawerLang: 'Idioma', drawerQuick: 'Acceso directo',
      drawerQuickPre: 'Preprint Zenodo (2026)', drawerQuickTes: 'Tesis UTN (2022)', drawerQuickContact: 'Contacto directo',
      copyEmail: 'Copiar correo', copiedEmail: 'Correo copiado: alex.imba95@gmail.com',
      printCv: 'Imprimir / Guardar CV (PDF)',
      kPreprint: 'Preprint', kThesis: 'Tesis', kArticle: 'Artículo',
      navPriv: 'Privacidad y aviso',
      lblExpand: 'Expandir todo', lblCollapse: 'Contraer todo',
      ariaNavMain: 'Navegación principal', ariaLangGroup: 'Idioma',
      ariaMenuOpen: 'Abrir menú de navegación', ariaMenuClose: 'Cerrar menú',
      ariaMobileDrawer: 'Menú móvil', ariaBreadcrumb: 'Ruta de navegación',
      copiedGeneric: 'Copiado al portapapeles', copyFailed: 'No se pudo copiar automáticamente; selecciona el texto.',
      copiedApa: 'Cita APA 7 copiada', copiedBib: 'Entrada BibTeX copiada',
      copiedRis: 'Registro RIS copiado', copiedAbnt: 'Cita ABNT copiada',
      copiedBio: 'Texto copiado al portapapeles', copiedSha: 'Hash SHA-256 copiado',
      copiedShaCmd: 'Comando sha256sum copiado', copiedCode: 'Código copiado',
      copiedLink: 'Enlace de sección copiado', copiedUrl: 'Enlace canónico copiado',
      copiedDoi: 'Concept DOI copiado', copiedOrcid: 'ORCID copiado',
      downloadedFile: 'Archivo descargado',
      copySectionAria: 'Copiar enlace de esta sección',
      tocCopyBtn: 'Copiar enlace de esta ficha',
      citesSuffix: 'citas · DataCite',
      lbDialog: 'Visor de imagen científica', lbOut: 'Alejar', lbIn: 'Acercar',
      lbReset: 'Restablecer zoom al 100%', lbDl: 'PNG ↓', lbClose: '× Cerrar',
      lbPrev: 'Figura anterior', lbNext: 'Figura siguiente', lbErr: 'No se pudo cargar la imagen.'
    },
    en: {
      skipLink: 'Skip to main content',
      navBio: 'Home', navPub: 'Publications', navData: 'Data & Code', navTools: 'Tools', navPort: 'Portfolio', navCv: 'CV', navContact: 'Contact',
      drawerTitle: 'Navigation', drawerLang: 'Language', drawerQuick: 'Quick links',
      drawerQuickPre: 'Zenodo Preprint (2026)', drawerQuickTes: 'UTN Thesis (2022)', drawerQuickContact: 'Direct contact',
      copyEmail: 'Copy email', copiedEmail: 'Email copied: alex.imba95@gmail.com',
      printCv: 'Print / Save CV (PDF)',
      kPreprint: 'Preprint', kThesis: 'Thesis', kArticle: 'Article',
      navPriv: 'Privacy & Notice',
      lblExpand: 'Expand all', lblCollapse: 'Collapse all',
      ariaNavMain: 'Primary navigation', ariaLangGroup: 'Language',
      ariaMenuOpen: 'Open navigation menu', ariaMenuClose: 'Close menu',
      ariaMobileDrawer: 'Mobile menu', ariaBreadcrumb: 'Breadcrumb',
      copiedGeneric: 'Copied to clipboard', copyFailed: 'Automatic copy blocked; please copy manually.',
      copiedApa: 'APA 7 citation copied', copiedBib: 'BibTeX entry copied',
      copiedRis: 'RIS record copied', copiedAbnt: 'ABNT citation copied',
      copiedBio: 'Copied to clipboard', copiedSha: 'SHA-256 checksum copied',
      copiedShaCmd: 'sha256sum command copied', copiedCode: 'Code snippet copied',
      copiedLink: 'Section link copied', copiedUrl: 'Canonical link copied',
      copiedDoi: 'Concept DOI copied', copiedOrcid: 'ORCID copied',
      downloadedFile: 'File downloaded',
      copySectionAria: 'Copy link to this section',
      tocCopyBtn: 'Copy page link',
      citesSuffix: 'citations · DataCite',
      lbDialog: 'Scientific image viewer', lbOut: 'Zoom out', lbIn: 'Zoom in',
      lbReset: 'Reset zoom to 100%', lbDl: 'PNG ↓', lbClose: '× Close',
      lbPrev: 'Previous figure', lbNext: 'Next figure', lbErr: 'Image could not be loaded.'
    },
    pt: {
      skipLink: 'Ir para o conteúdo',
      navBio: 'Início', navPub: 'Publicações', navData: 'Dados e Código', navTools: 'Ferramentas', navPort: 'Portfólio', navCv: 'CV', navContact: 'Contato',
      drawerTitle: 'Navegação', drawerLang: 'Idioma', drawerQuick: 'Acesso direto',
      drawerQuickPre: 'Preprint Zenodo (2026)', drawerQuickTes: 'Tese UTN (2022)', drawerQuickContact: 'Contato direto',
      copyEmail: 'Copiar e-mail', copiedEmail: 'E-mail copiado: alex.imba95@gmail.com',
      printCv: 'Imprimir / Salvar CV (PDF)',
      kPreprint: 'Preprint', kThesis: 'Tese', kArticle: 'Artigo',
      navPriv: 'Privacidade e aviso',
      lblExpand: 'Expandir tudo', lblCollapse: 'Recolher tudo',
      ariaNavMain: 'Navegação principal', ariaLangGroup: 'Idioma',
      ariaMenuOpen: 'Abrir menu de navegação', ariaMenuClose: 'Fechar menu',
      ariaMobileDrawer: 'Menu móvel', ariaBreadcrumb: 'Trilha de navegação',
      copiedGeneric: 'Copiado para a área de transferência', copyFailed: 'Não foi possível copiar; copie manualmente.',
      copiedApa: 'Citação APA 7 copiada', copiedBib: 'Entrada BibTeX copiada',
      copiedRis: 'Registro RIS copiado', copiedAbnt: 'Citação ABNT copiada',
      copiedBio: 'Copiado para a área de transferência', copiedSha: 'Hash SHA-256 copiado',
      copiedShaCmd: 'Comando sha256sum copiado', copiedCode: 'Código copiado',
      copiedLink: 'Link da seção copiado', copiedUrl: 'Link canônico copiado',
      copiedDoi: 'Concept DOI copiado', copiedOrcid: 'ORCID copiado',
      downloadedFile: 'Arquivo baixado',
      copySectionAria: 'Copiar link desta seção',
      tocCopyBtn: 'Copiar link desta ficha',
      citesSuffix: 'citações · DataCite',
      lbDialog: 'Visualizador de imagem científica', lbOut: 'Reduzir zoom', lbIn: 'Ampliar zoom',
      lbReset: 'Redefinir zoom para 100%', lbDl: 'PNG ↓', lbClose: '× Fechar',
      lbPrev: 'Figura anterior', lbNext: 'Próxima figura', lbErr: 'Não foi possível carregar a imagem.'
    }
  };

  function t(key) {
    var lang = getLang();
    var pageDict = (window.PAGE_I18N && window.PAGE_I18N[lang]) ? window.PAGE_I18N[lang] : null;
    if (pageDict && pageDict[key] !== undefined) return pageDict[key];
    var common = COMMON_I18N[lang] || COMMON_I18N.es;
    return common[key];
  }

  function syncThemeUI(theme) {
    var isDark = theme === 'dark';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.documentElement.style.backgroundColor = isDark ? '#111315' : '#FAF9F6';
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
      if (!btn.querySelector('.svg-moon')) btn.innerHTML = THEME_ICONS_SVG;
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

  function syncExpandButtons() {
    var c = COMMON_I18N[getLang()] || COMMON_I18N.es;
    document.querySelectorAll('[data-expand-all]').forEach(function (btn) {
      var scope = document.querySelector(btn.getAttribute('data-expand-all')) || document;
      var boxes = Array.prototype.slice.call(scope.querySelectorAll('details.doc-details'));
      if (!boxes.length) return;
      var anyClosed = boxes.some(function (d) { return !d.open; });
      btn.textContent = anyClosed ? c.lblExpand : c.lblCollapse;
      btn.setAttribute('aria-expanded', anyClosed ? 'false' : 'true');
    });
  }

  function injectHeadingAnchors() {
    var aria = t('copySectionAria') || 'Copiar enlace de esta sección';
    document.querySelectorAll('main h2[id], main .section-bar[id] > h2, main section[id] > .container > .section-heading > h2, main section[id] > .container-narrow > .section-heading > h2, main article.surface-block[id] > h3').forEach(function (hd) {
      if (hd.querySelector('.heading-anchor')) return;
      var id = hd.id || (hd.closest('[id]') ? hd.closest('[id]').id : '');
      if (!id || id === 'main-content') return;
      var a = document.createElement('a');
      a.className = 'heading-anchor no-print';
      a.href = '#' + id;
      a.textContent = '#';
      a.setAttribute('aria-label', aria);
      a.setAttribute('title', aria);
      hd.appendChild(a);
    });
  }

  function cancelFlashes() {
    document.querySelectorAll('[data-flashing="1"]').forEach(function (btn) {
      if (btn._flashTimer) { clearTimeout(btn._flashTimer); btn._flashTimer = null; }
      if (btn._origHtml !== undefined) { btn.innerHTML = btn._origHtml; delete btn._origHtml; }
      btn.classList.remove('is-copied');
      btn.style.minWidth = '';
      btn.dataset.flashing = '0';
    });
  }

  function applyLang(lang, save) {
    if (lang !== 'es' && lang !== 'en' && lang !== 'pt') lang = 'es';
    cancelFlashes();
    document.documentElement.dataset.siteLang = lang;
    if (!document.documentElement.hasAttribute('data-fixed-lang')) {
      document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    }
    if (save) {
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    }

    document.querySelectorAll('[data-set-lang]').forEach(function (el) {
      var active = el.getAttribute('data-set-lang') === lang;
      el.classList.toggle('active', active);
      el.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    var common = COMMON_I18N[lang] || COMMON_I18N.es;
    var pageDict = (window.PAGE_I18N && window.PAGE_I18N[lang]) ? window.PAGE_I18N[lang] : null;

    if (pageDict && pageDict.pageTitle) document.title = pageDict.pageTitle;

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

    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria');
      var val = (pageDict && pageDict[key] !== undefined) ? pageDict[key] : common[key];
      if (val !== undefined) el.setAttribute('aria-label', val);
    });

    document.querySelectorAll('[data-i18n-href]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-href');
      var val = (pageDict && pageDict[key] !== undefined) ? pageDict[key] : common[key];
      if (val !== undefined) el.setAttribute('href', val);
    });

    /* Fix #252: Re-inject copyable # anchors AFTER data-i18n updates h2/h3 textContent */
    injectHeadingAnchors();
    document.querySelectorAll('.heading-anchor').forEach(function (a) {
      a.setAttribute('aria-label', common.copySectionAria);
      a.setAttribute('title', common.copySectionAria);
    });

    syncExpandButtons();
    syncThemeUI(getTheme());
    updateCitationLabels();
    if (typeof window.onSiteLangChange === 'function') window.onSiteLangChange(lang);
    recalcMaxScroll();
  }

  function flashButton(btn, isDownload) {
    if (!btn || btn.dataset.flashing === '1') return;
    var isIcon = btn.hasAttribute('data-copy-icon');
    var orig = isIcon ? btn.innerHTML : btn.textContent;
    if (isIcon) btn._origHtml = orig;
    var lang = getLang();
    btn.dataset.flashing = '1';
    btn.classList.add('is-copied');
    if (isIcon) {
      btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    } else if (isDownload) {
      btn.textContent = lang === 'en' ? '✓ Downloaded' : (lang === 'pt' ? '✓ Baixado' : '✓ Descargado');
    } else {
      btn.textContent = lang === 'en' ? '✓ Copied' : '✓ Copiado';
    }
    btn._flashTimer = setTimeout(function () {
      if (isIcon) { btn.innerHTML = orig; delete btn._origHtml; }
      else btn.textContent = orig;
      btn.classList.remove('is-copied');
      btn.dataset.flashing = '0';
      btn._flashTimer = null;
    }, 1500);
  }

  function openHashDetails() {
    var h = window.location.hash;
    if (!h || h.length < 2) return;
    var target = document.getElementById(h.slice(1));
    if (!target) return;
    var det = target.tagName === 'DETAILS' ? target : target.closest('details');
    if (det && !det.open) {
      det.open = true;
      recalcMaxScroll();
      window.requestAnimationFrame(function () {
        if (target.scrollIntoView) target.scrollIntoView({ block: 'start' });
      });
    }
  }

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el || !msg) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    clearTimeout(toastClear);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
      toastClear = setTimeout(function () {
        if (!el.classList.contains('show')) el.textContent = '';
      }, 240);
    }, 2200);
  }

  /* Fix #253: Promise-based copy reporting true success/failure */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    var ok = false;
    try { ok = !!document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyString(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        showToast(msg);
        return true;
      }).catch(function () {
        var ok = fallbackCopy(text);
        showToast(ok ? msg : t('copyFailed'));
        return ok;
      });
    }
    var okSync = fallbackCopy(text);
    showToast(okSync ? msg : t('copyFailed'));
    return Promise.resolve(okSync);
  }

  function downloadTextFile(text, filename, btn) {
    var mime = /\.ris$/i.test(filename) ? 'application/x-research-info-systems;charset=utf-8' : 'application/x-bibtex;charset=utf-8';
    var blob = new Blob([text + '\n'], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'citation.bib';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast(t('downloadedFile') + ': ' + a.download);
    if (btn) flashButton(btn, true);
  }

  function setBackgroundInert(active) {
    document.querySelectorAll('header.site-header, main, footer.site-footer, #back-to-top').forEach(function (el) {
      if ('inert' in el) el.inert = active;
      if (active) el.setAttribute('aria-hidden', 'true');
      else el.removeAttribute('aria-hidden');
    });
  }

  function getFocusable(container) {
    return Array.prototype.slice.call(
      container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) { return el.offsetParent !== null; });
  }

  function trapFocus(e, container) {
    if (e.key !== 'Tab' || !container) return;
    var items = getFocusable(container);
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function setDrawer(open) {
    var drawer = document.getElementById('mobile-drawer');
    var backdrop = document.getElementById('drawer-backdrop');
    var toggle = document.querySelector('[data-menu-toggle]');
    if (!drawer || !backdrop) return;
    var wasOpen = drawer.classList.contains('open');
    if (open && !wasOpen) lastFocusedEl = document.activeElement;
    drawer.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    setBackgroundInert(open);
    if (open) {
      var closeBtn = drawer.querySelector('[data-menu-close]');
      if (closeBtn) closeBtn.focus();
    } else if (wasOpen && lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function activateCiteTab(citeTab, persist) {
    var group = citeTab.closest('[data-cite-group]');
    if (!group) return;
    var target = citeTab.getAttribute('data-cite-target');
    group.querySelectorAll('[data-cite-target]').forEach(function (tab) {
      var on = tab === citeTab;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
    });
    group.querySelectorAll('[data-cite-panel]').forEach(function (p) {
      var show = p.getAttribute('data-cite-panel') === target;
      p.classList.toggle('hidden', !show);
      p.hidden = !show;
    });
    if (persist) {
      var lbl = (citeTab.textContent || '').trim().toLowerCase();
      if (['apa 7', 'bibtex', 'ris', 'abnt'].indexOf(lbl) !== -1) {
        try { sessionStorage.setItem(CITE_FMT_KEY, lbl); } catch (e) {}
      }
    }
  }

  function restorePreferredCiteTab() {
    var pref = null;
    try { pref = sessionStorage.getItem(CITE_FMT_KEY); } catch (e) {}
    if (!pref) return;
    document.querySelectorAll('[data-cite-group]').forEach(function (group) {
      var tabs = Array.prototype.slice.call(group.querySelectorAll('[data-cite-target]'));
      var match = tabs.find(function (b) { return (b.textContent || '').trim().toLowerCase() === pref; });
      if (match) activateCiteTab(match, false);
    });
  }

  /* Unified single click handler (#258) */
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

    var tocMobLink = e.target.closest('.toc-mobile a[href^="#"]');
    if (tocMobLink) {
      var mobDet = tocMobLink.closest('details.toc-mobile');
      if (mobDet) mobDet.open = false;
    }

    var hAnchor = e.target.closest('a.heading-anchor');
    if (hAnchor) {
      e.preventDefault();
      var hash = hAnchor.getAttribute('href');
      var fullUrl = window.location.origin + window.location.pathname + hash;
      if (window.history && history.replaceState) history.replaceState(null, '', hash);
      copyString(fullUrl, t('copiedLink')).then(function (ok) {
        if (ok) {
          hAnchor.textContent = '✓';
          hAnchor.style.color = 'var(--accent-data)';
          setTimeout(function () { hAnchor.textContent = '#'; hAnchor.style.color = ''; }, 1300);
        }
      });
      return;
    }

    var printBtn = e.target.closest('[data-print-page]');
    if (printBtn) { e.preventDefault(); window.print(); return; }

    var citeTab = e.target.closest('[data-cite-target]');
    if (citeTab) { activateCiteTab(citeTab, true); return; }

    var copyBtn = e.target.closest('[data-copy-target]');
    if (copyBtn) {
      var src = document.getElementById(copyBtn.getAttribute('data-copy-target'));
      if (src) {
        var key = copyBtn.getAttribute('data-copied-key');
        var msg = (key && t(key)) || copyBtn.getAttribute('data-copied-msg') || t('copiedGeneric');
        copyString(src.textContent.trim(), msg).then(function (ok) { if (ok) flashButton(copyBtn, false); });
      }
      return;
    }

    var copyLit = e.target.closest('[data-copy-text]');
    if (copyLit) {
      var keyLit = copyLit.getAttribute('data-copied-key');
      var fallbackMsg = (keyLit && t(keyLit)) || copyLit.getAttribute('data-copied-msg') || t('copiedEmail');
      var txt = copyLit.getAttribute('data-copy-text');
      if (txt === '__CANONICAL__') {
        var can = document.querySelector('link[rel="canonical"]');
        txt = can ? can.href : (window.location.origin + window.location.pathname);
      }
      copyString(txt, fallbackMsg).then(function (ok) { if (ok) flashButton(copyLit, false); });
      return;
    }

    var dlBtn = e.target.closest('[data-download-target]');
    if (dlBtn) {
      e.preventDefault();
      var dlSrc = document.getElementById(dlBtn.getAttribute('data-download-target'));
      if (dlSrc) downloadTextFile(dlSrc.textContent.trim(), dlBtn.getAttribute('data-download-name') || 'citation.bib', dlBtn);
      return;
    }

    var expandBtn = e.target.closest('[data-expand-all]');
    if (expandBtn) {
      var scope = document.querySelector(expandBtn.getAttribute('data-expand-all')) || document;
      var boxes = Array.prototype.slice.call(scope.querySelectorAll('details.doc-details'));
      var anyClosed = boxes.some(function (d) { return !d.open; });
      boxes.forEach(function (d) { d.open = anyClosed; });
      syncExpandButtons();
      recalcMaxScroll();
      return;
    }

    var trigger = e.target.closest('a.lightbox-trigger');
    if (trigger) {
      e.preventDefault();
      openLightbox(trigger);
    }
  });

  document.addEventListener('keydown', function (e) {
    var drawer = document.getElementById('mobile-drawer');
    var lb = document.getElementById('site-lightbox');
    var lbOpen = lb && lb.classList.contains('open');
    var drawerOpen = drawer && drawer.classList.contains('open');

    if (e.key === 'Escape') {
      if (lbOpen) { closeLightbox(); return; }
      if (drawerOpen) { setDrawer(false); return; }
      var openMobToc = document.querySelector('details.toc-mobile[open]');
      if (openMobToc) {
        openMobToc.open = false;
        var s = openMobToc.querySelector('summary');
        if (s) s.focus();
        return;
      }
    }

    if (drawerOpen) { trapFocus(e, drawer); return; }
    if (lbOpen) {
      trapFocus(e, lb);
      if (e.key === '+' || e.key === '=') { e.preventDefault(); lb._setZoom(lbScale + 0.35); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); lb._setZoom(lbScale - 0.35); }
      else if (e.key === '0') { e.preventDefault(); lb._setZoom(1); }
      else if (e.key === 'ArrowRight' && lbTriggers.length > 1) { e.preventDefault(); stepLightbox(1); }
      else if (e.key === 'ArrowLeft' && lbTriggers.length > 1) { e.preventDefault(); stepLightbox(-1); }
      return;
    }

    var tab = e.target.closest('[role="tab"]');
    if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End')) {
      var list = tab.closest('[role="tablist"]');
      if (!list) return;
      var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
      var idx = tabs.indexOf(tab);
      if (idx === -1) return;
      e.preventDefault();
      var nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      tabs[nextIdx].focus();
      tabs[nextIdx].click();
    }
  });

  var touchStartX = 0, touchStartY = 0;
  document.addEventListener('touchstart', function (e) {
    var drawer = document.getElementById('mobile-drawer');
    if (drawer && drawer.classList.contains('open') && e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    var drawer = document.getElementById('mobile-drawer');
    if (!drawer || !drawer.classList.contains('open') || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - touchStartX;
    var dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
    if (dx > 64 && dy < 44) setDrawer(false);
  }, { passive: true });

  /* Sober Image Lightbox — Instant WebP + Preload + Click-to-Zoom at Cursor + Drag Pan */
  var lbLoadSeq = 0;
  var lbPreloaded = {};

  function getTriggerDisplaySrc(trigger) {
    if (!trigger) return '';
    var imgEl = trigger.querySelector('img');
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && imgEl.currentSrc) {
      return imgEl.currentSrc;
    }
    var srcEl = trigger.querySelector('picture source[type="image/webp"]');
    if (srcEl) {
      var webp = (srcEl.getAttribute('srcset') || '').split(',')[0].trim().split(/\s+/)[0];
      if (webp) return webp;
    }
    return trigger.getAttribute('href') || '';
  }

  function preloadGalleryImages(triggers) {
    triggers.forEach(function (tr) {
      var u = getTriggerDisplaySrc(tr);
      if (!u || lbPreloaded[u]) return;
      var pre = new Image();
      pre.onload = function () { lbPreloaded[u] = true; };
      pre.src = u;
    });
  }

  function ensureLightbox() {
    var el = document.getElementById('site-lightbox');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'site-lightbox';
    el.className = 'lb-modal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', t('lbDialog'));
    el.innerHTML =
      '<div class="lb-bar">' +
        '<span class="mono" id="lb-zoom-lbl" aria-live="polite" aria-atomic="true">100%</span>' +
        '<button type="button" class="lb-btn" id="lb-close" aria-label="Cerrar">× Cerrar</button>' +
      '</div>' +
      '<div class="lb-stage" id="lb-stage"><img id="lb-img" src="" alt="" draggable="false" /></div>' +
      '<div class="lb-dock">' +
        '<div class="lb-caption" id="lb-cap"></div>' +
        '<div class="lb-controls lb-thumb-bar">' +
          '<button type="button" class="lb-btn lb-nav-btn hidden" id="lb-prev" aria-label="Figura anterior">←</button>' +
          '<div class="lb-zoom-group">' +
            '<button type="button" class="lb-btn" id="lb-out" aria-label="Alejar">−</button>' +
            '<button type="button" class="lb-btn" id="lb-reset">100%</button>' +
            '<button type="button" class="lb-btn" id="lb-in" aria-label="Acercar">+</button>' +
            '<a class="lb-btn" id="lb-dl" href="#" download>PNG ↓</a>' +
          '</div>' +
          '<button type="button" class="lb-btn lb-nav-btn hidden" id="lb-next" aria-label="Figura siguiente">→</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);

    var stage = el.querySelector('#lb-stage');
    var img = el.querySelector('#lb-img');
    var baseW = 0;

    function updateZoomLabel() {
      var lbl = el.querySelector('#lb-zoom-lbl');
      if (lbl) {
        var cnt = lbTriggers.length > 1 ? ((lbIndex + 1) + ' / ' + lbTriggers.length + ' · ') : '';
        lbl.textContent = cnt + Math.round(lbScale * 100) + '%';
      }
    }

    function setZoom(z, focusX, focusY) {
      var prevScale = lbScale;
      var nextScale = Math.max(0.5, Math.min(3, Math.round(z * 100) / 100));
      var rectBefore = img.getBoundingClientRect();
      var sRect = stage.getBoundingClientRect();

      if (prevScale <= 1.01 && rectBefore.width > 40) {
        baseW = rectBefore.width;
      }

      var hasFocus = typeof focusX === 'number' && typeof focusY === 'number' && rectBefore.width > 0 && rectBefore.height > 0;
      var rx = hasFocus ? Math.max(0, Math.min(1, (focusX - rectBefore.left) / rectBefore.width)) : 0.5;
      var ry = hasFocus ? Math.max(0, Math.min(1, (focusY - rectBefore.top) / rectBefore.height)) : 0.5;
      var vx = hasFocus ? (focusX - sRect.left) : (sRect.width / 2);
      var vy = hasFocus ? (focusY - sRect.top) : (sRect.height / 2);

      lbScale = nextScale;
      img.style.transform = '';

      if (Math.abs(lbScale - 1) <= 0.02) {
        lbScale = 1;
        img.style.width = '';
        img.style.height = '';
        img.style.maxWidth = '';
        img.style.maxHeight = '';
        img.classList.remove('is-zoomed');
        stage.scrollLeft = 0;
        stage.scrollTop = 0;
      } else {
        if (!baseW) {
          baseW = img.clientWidth || Math.min(sRect.width * 0.92, img.naturalWidth || 900);
        }
        img.style.maxWidth = 'none';
        img.style.maxHeight = 'none';
        img.style.width = Math.max(120, Math.round(baseW * lbScale)) + 'px';
        img.style.height = 'auto';
        img.classList.toggle('is-zoomed', lbScale > 1.01);

        var rectAfter = img.getBoundingClientRect();
        var imgLeftInStage = rectAfter.left - sRect.left + stage.scrollLeft;
        var imgTopInStage = rectAfter.top - sRect.top + stage.scrollTop;
        stage.scrollLeft = Math.max(0, imgLeftInStage + rx * rectAfter.width - vx);
        stage.scrollTop = Math.max(0, imgTopInStage + ry * rectAfter.height - vy);
      }
      updateZoomLabel();
    }

    function resetBase() {
      baseW = 0;
      lbScale = 1;
      img.style.transform = '';
      img.style.width = '';
      img.style.height = '';
      img.style.maxWidth = '';
      img.style.maxHeight = '';
      img.classList.remove('is-zoomed');
      stage.scrollLeft = 0;
      stage.scrollTop = 0;
      updateZoomLabel();
    }

    /* Click-to-zoom at exact cursor point (PC magnifying glass) + mouse drag pan + mobile swipe */
    var dragging = false, moved = false, downX = 0, downY = 0, sLeft = 0, sTop = 0, activePtr = null;
    var swipeX = 0, swipeY = 0, swiping = false;

    stage.addEventListener('touchstart', function (ev) {
      if (lbScale > 1.01 || lbTriggers.length <= 1 || ev.touches.length !== 1) { swiping = false; return; }
      swiping = true;
      swipeX = ev.touches[0].clientX;
      swipeY = ev.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (ev) {
      if (!swiping || !ev.changedTouches.length) return;
      swiping = false;
      var dx = ev.changedTouches[0].clientX - swipeX;
      var dy = Math.abs(ev.changedTouches[0].clientY - swipeY);
      if (Math.abs(dx) > 54 && dy < 54) stepLightbox(dx < 0 ? 1 : -1);
    }, { passive: true });

    img.addEventListener('pointerdown', function (ev) {
      if (ev.button && ev.button !== 0) return;
      activePtr = ev.pointerId;
      downX = ev.clientX;
      downY = ev.clientY;
      moved = false;
      if (lbScale > 1.01 && ev.pointerType !== 'touch') {
        dragging = true;
        sLeft = stage.scrollLeft;
        sTop = stage.scrollTop;
        img.classList.add('is-dragging');
        if (img.setPointerCapture) img.setPointerCapture(ev.pointerId);
      }
    });
    img.addEventListener('pointermove', function (ev) {
      if (activePtr !== ev.pointerId) return;
      if (Math.abs(ev.clientX - downX) > 6 || Math.abs(ev.clientY - downY) > 6) moved = true;
      if (!dragging) return;
      stage.scrollLeft = sLeft - (ev.clientX - downX);
      stage.scrollTop = sTop - (ev.clientY - downY);
    });
    function finishPointer(ev, allowClickZoom) {
      if (activePtr !== ev.pointerId) return;
      var wasMoved = moved;
      dragging = false;
      activePtr = null;
      img.classList.remove('is-dragging');
      if (allowClickZoom && !wasMoved && !img.classList.contains('is-loading')) {
        if (lbScale <= 1.01) setZoom(2, ev.clientX, ev.clientY);
        else setZoom(1);
      }
    }
    img.addEventListener('pointerup', function (ev) { finishPointer(ev, true); });
    img.addEventListener('pointercancel', function (ev) { finishPointer(ev, false); });

    el.querySelector('#lb-in').addEventListener('click', function () { setZoom(lbScale + 0.4); });
    el.querySelector('#lb-out').addEventListener('click', function () { setZoom(lbScale - 0.4); });
    el.querySelector('#lb-reset').addEventListener('click', function () { setZoom(1); });
    el.querySelector('#lb-prev').addEventListener('click', function () { stepLightbox(-1); });
    el.querySelector('#lb-next').addEventListener('click', function () { stepLightbox(1); });
    el.querySelector('#lb-close').addEventListener('click', closeLightbox);
    img.addEventListener('error', function () {
      img.classList.remove('is-loading');
      stage.classList.remove('is-loading');
      var cap = el.querySelector('#lb-cap');
      if (cap) cap.textContent = t('lbErr');
    });
    stage.addEventListener('click', function (ev) { if (ev.target.id === 'lb-stage') closeLightbox(); });
    stage.addEventListener('wheel', function (ev) {
      if (!el.classList.contains('open')) return;
      ev.preventDefault();
      setZoom(lbScale + (ev.deltaY < 0 ? 0.25 : -0.25), ev.clientX, ev.clientY);
    }, { passive: false });

    el._setZoom = setZoom;
    el._resetBase = resetBase;
    el._updateZoomLabel = updateZoomLabel;
    return el;
  }

  function extractLiveCaption(trigger, fallbackAlt) {
    var fig = trigger ? trigger.closest('figure') : null;
    if (fig) {
      var fc = fig.querySelector('figcaption');
      if (fc) {
        var clone = fc.cloneNode(true);
        clone.querySelectorAll('.fig-actions').forEach(function (n) { n.remove(); });
        var txt = clone.textContent.replace(/\s+/g, ' ').trim();
        if (txt) return txt;
      }
    }
    return (trigger && trigger.getAttribute('data-caption')) || fallbackAlt || '';
  }

  function loadLightboxTrigger(trigger) {
    var lb = ensureLightbox();
    var stage = lb.querySelector('#lb-stage');
    var img = lb.querySelector('#lb-img');
    var dl = lb.querySelector('#lb-dl');
    var cap = lb.querySelector('#lb-cap');

    var imgEl = trigger.querySelector('img');
    var href = trigger.getAttribute('href') || '';
    var displaySrc = getTriggerDisplaySrc(trigger) || href;
    var alt = imgEl ? imgEl.getAttribute('alt') : '';
    var caption = extractLiveCaption(trigger, alt);

    dl.href = href;
    dl.setAttribute('download', href.split('/').pop() || 'figura.png');

    lb.setAttribute('aria-label', t('lbDialog'));
    lb.querySelector('#lb-out').setAttribute('aria-label', t('lbOut'));
    lb.querySelector('#lb-in').setAttribute('aria-label', t('lbIn'));
    lb.querySelector('#lb-reset').setAttribute('aria-label', t('lbReset'));
    lb.querySelector('#lb-prev').setAttribute('aria-label', t('lbPrev'));
    lb.querySelector('#lb-next').setAttribute('aria-label', t('lbNext'));
    dl.textContent = t('lbDl');
    var closeBtn = lb.querySelector('#lb-close');
    closeBtn.textContent = t('lbClose');
    closeBtn.setAttribute('aria-label', t('lbClose').replace('× ', ''));
    cap.textContent = caption;

    var multi = lbTriggers.length > 1;
    lb.querySelector('#lb-prev').classList.toggle('hidden', !multi);
    lb.querySelector('#lb-next').classList.toggle('hidden', !multi);

    var seq = ++lbLoadSeq;
    var alreadyReady = (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && imgEl.currentSrc === displaySrc) || !!lbPreloaded[displaySrc];

    if (alreadyReady) {
      img.classList.remove('is-loading');
      stage.classList.remove('is-loading');
      img.alt = alt || '';
      img.src = displaySrc;
      lb._resetBase();
    } else {
      lb._resetBase();
      img.classList.add('is-loading');
      stage.classList.add('is-loading');
      img.alt = alt || '';
      var loader = new Image();
      loader.onload = function () {
        lbPreloaded[displaySrc] = true;
        if (seq !== lbLoadSeq) return;
        img.src = displaySrc;
        img.classList.remove('is-loading');
        stage.classList.remove('is-loading');
        lb._resetBase();
      };
      loader.onerror = function () {
        if (seq !== lbLoadSeq) return;
        if (displaySrc !== href && href) {
          img.src = href;
        }
        img.classList.remove('is-loading');
        stage.classList.remove('is-loading');
      };
      loader.src = displaySrc;
    }
  }

  function stepLightbox(delta) {
    if (lbTriggers.length < 2) return;
    lbIndex = (lbIndex + delta + lbTriggers.length) % lbTriggers.length;
    loadLightboxTrigger(lbTriggers[lbIndex]);
  }

  function openLightbox(trigger) {
    lbTriggers = Array.prototype.slice.call(document.querySelectorAll('a.lightbox-trigger'));
    lbIndex = Math.max(0, lbTriggers.indexOf(trigger));
    var lb = ensureLightbox();
    if (!lb.classList.contains('open')) lastFocusedEl = document.activeElement;
    loadLightboxTrigger(trigger);
    preloadGalleryImages(lbTriggers);
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    setBackgroundInert(true);
    var closeBtn = lb.querySelector('#lb-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    var lb = document.getElementById('site-lightbox');
    if (lb && lb.classList.contains('open')) {
      lbLoadSeq++;
      lb.classList.remove('open');
      document.body.style.overflow = '';
      setBackgroundInert(false);
      if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
        lastFocusedEl.focus();
        lastFocusedEl = null;
      }
    }
  }

  /* Deferred DataCite counter with offline guard + in-memory cache (#207, #262) */
  function updateCitationLabels() {
    var suffix = t('citesSuffix') || 'citas · DataCite';
    document.querySelectorAll('[data-datacite-doi]').forEach(function (slot) {
      var doi = slot.getAttribute('data-datacite-doi');
      if (doi && memCiteCache[doi] !== undefined && memCiteCache[doi] >= 3) {
        slot.textContent = memCiteCache[doi] + ' ' + suffix;
        slot.classList.remove('hidden');
      }
    });
  }

  function hydrateCitations() {
    if (navigator.onLine === false) return;
    document.querySelectorAll('[data-datacite-doi]').forEach(function (slot) {
      var doi = slot.getAttribute('data-datacite-doi');
      if (!doi || memCiteCache[doi] !== undefined) return;
      var suffix = t('citesSuffix') || 'citas · DataCite';
      var cacheKey = 'dc-cites:' + doi;
      try {
        var cached = sessionStorage.getItem(cacheKey);
        if (cached) {
          var parsed = JSON.parse(cached);
          if (parsed && (Date.now() - parsed.ts) < 3600000) {
            memCiteCache[doi] = parsed.n;
            if (parsed.n >= 3) { slot.textContent = parsed.n + ' ' + suffix; slot.classList.remove('hidden'); }
            return;
          }
        }
      } catch (e) {}
      if (!window.fetch || slot.dataset.dcFetching === '1') return;
      slot.dataset.dcFetching = '1';
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 4000) : null;
      fetch('https://api.datacite.org/dois/' + encodeURIComponent(doi), ctrl ? { signal: ctrl.signal } : undefined)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var n = j && j.data && j.data.attributes ? Number(j.data.attributes.citationCount || 0) : 0;
          memCiteCache[doi] = n;
          try { sessionStorage.setItem(cacheKey, JSON.stringify({ n: n, ts: Date.now() })); } catch (e) {}
          if (n >= 3) { slot.textContent = n + ' ' + (t('citesSuffix') || 'citas · DataCite'); slot.classList.remove('hidden'); }
        })
        .catch(function () { memCiteCache[doi] = -1; })
        .finally(function () { if (timer) clearTimeout(timer); slot.dataset.dcFetching = '0'; });
    });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia('(min-width: 768px)');
    if (mq.addEventListener) mq.addEventListener('change', function (ev) { if (ev.matches) setDrawer(false); });
    var darkMq = window.matchMedia('(prefers-color-scheme: dark)');
    if (darkMq.addEventListener) {
      darkMq.addEventListener('change', function (ev) {
        var manual = null;
        try { manual = localStorage.getItem(THEME_KEY); } catch (e) {}
        if (!manual) syncThemeUI(ev.matches ? 'dark' : 'light');
      });
    }
  }

  window.addEventListener('storage', function (e) {
    if (e.key === THEME_KEY && (e.newValue === 'dark' || e.newValue === 'light')) syncThemeUI(e.newValue);
    if (e.key === LANG_KEY && (e.newValue === 'es' || e.newValue === 'en' || e.newValue === 'pt')) {
      if (!document.documentElement.hasAttribute('data-fixed-lang')) applyLang(e.newValue, false);
    }
  });

  window.addEventListener('beforeprint', function () {
    printSavedDetails = [];
    document.querySelectorAll('details.doc-details').forEach(function (d) {
      printSavedDetails.push({ el: d, wasOpen: d.open });
      d.open = true;
    });
  });
  window.addEventListener('afterprint', function () {
    if (!printSavedDetails) return;
    printSavedDetails.forEach(function (item) { item.el.open = item.wasOpen; });
    printSavedDetails = null;
    syncExpandButtons();
  });

  function recalcMaxScroll() {
    maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  /* Scroll Chrome + Blind-Spot-Free offsetTop Scroll-Spy (#257) */
  function initScrollChrome() {
    var path = (window.location.pathname || '/').toLowerCase();
    var showProgress =
      path.indexOf('/big-five-ansiedad') !== -1 ||
      path.indexOf('/tesis-utn-personalidad') !== -1 ||
      path.indexOf('/datos/utn-bfq-277') !== -1;
    var header = document.querySelector('.site-header');
    var bar = document.getElementById('scroll-progress');
    if (showProgress && header && !bar) {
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

    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-desktop a[href^="#"]'));
    var tocItems = tocLinks.map(function (a) {
      return { link: a, el: document.getElementById(a.getAttribute('href').slice(1)) };
    }).filter(function (x) { return !!x.el; });

    function setActiveToc(activeLink) {
      tocLinks.forEach(function (a) {
        var on = a === activeLink;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    var ticking = false;
    var resizeTicking = false;

    function updateScroll() {
      ticking = false;
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      if (header) header.classList.toggle('scrolled', y > 8);
      if (bar) {
        if (maxScroll < 260) {
          bar.style.opacity = '0';
          bar.style.transform = 'scaleX(0)';
        } else {
          bar.style.opacity = '';
          var ratio = Math.min(1, Math.max(0, y / maxScroll));
          bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
        }
      }
      if (topBtn) topBtn.classList.toggle('visible', y > 340);

      if (tocItems.length) {
        if (maxScroll > 100 && y >= maxScroll - 56) {
          setActiveToc(tocItems[tocItems.length - 1].link);
        } else {
          var active = tocItems[0].link;
          for (var i = 0; i < tocItems.length; i++) {
            var topPos = tocItems[i].el.getBoundingClientRect().top + y;
            if (topPos <= y + 120) active = tocItems[i].link;
          }
          setActiveToc(active);
        }
      }
    }

    recalcMaxScroll();
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateScroll); }
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (!resizeTicking) {
        resizeTicking = true;
        window.requestAnimationFrame(function () { resizeTicking = false; recalcMaxScroll(); updateScroll(); });
      }
    }, { passive: true });
    window.addEventListener('load', function () { recalcMaxScroll(); updateScroll(); });
    updateScroll();
  }

  function init() {
    initScrollChrome();

    document.querySelectorAll('details.doc-details').forEach(function (d) {
      d.addEventListener('toggle', function () {
        syncExpandButtons();
        recalcMaxScroll();
      });
    });

    if (document.documentElement.hasAttribute('data-fixed-lang')) {
      injectHeadingAnchors();
      syncThemeUI(getTheme());
      syncExpandButtons();
    } else {
      applyLang(getLang(), false);
    }

    restorePreferredCiteTab();
    openHashDetails();
    window.addEventListener('hashchange', openHashDetails);

    /* Defer non-critical DataCite fetch out of LCP window (#207) */
    if ('requestIdleCallback' in window) window.requestIdleCallback(hydrateCitations, { timeout: 2000 });
    else setTimeout(hydrateCitations, 900);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
