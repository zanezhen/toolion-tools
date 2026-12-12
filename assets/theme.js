(function() {
  var THEME_KEY = 'theme';
  var htmlEl = document.documentElement;

  // 全局应用 UI 统一样式：header 毛玻璃、按钮、背景/卡片配色、相关工具卡片、滚动条等
  (function injectGlobalAppStyle() {
    try {
      var st = document.createElement('style');
      st.textContent = [
        '.navbar,.nav,.app-header,.topbar,header.app-header,.nav-top,.home-topbar,header.sticky{background:rgba(255,255,255,0.8)!important;border-bottom:1px solid var(--border,#e2e8f0)!important;backdrop-filter:blur(20px)!important;-webkit-backdrop-filter:blur(20px)!important}',
        '.navbar{position:sticky!important;top:0!important;z-index:100!important}',
        '.conv-switcher-wrap{position:relative!important;display:inline-block!important}',
        '[data-theme="dark"] .navbar,[data-theme="dark"] .nav,[data-theme="dark"] .app-header,[data-theme="dark"] .topbar,[data-theme="dark"] header.app-header,[data-theme="dark"] .nav-top,[data-theme="dark"] .home-topbar,[data-theme="dark"] header.sticky{background:rgba(10,16,32,0.8)!important;border-bottom-color:var(--border,#334155)!important}',
        '.navbar .theme-toggle-btn,.navbar .btn-icon,.navbar .lang-switch,.navbar .nav-back,.navbar #lang-switch-btn,.navbar #langSwitch-btn,.navbar #langSwitch,.nav .theme-toggle-btn,.nav .btn-icon,.nav .lang-switch,.nav .nav-back,.app-header .theme-toggle-btn,.app-header .btn-icon{display:inline-flex!important;align-items:center!important;gap:6px!important;padding:8px 12px!important;border-radius:8px!important;background:color-mix(in srgb,var(--surface,var(--card,var(--bg,#fff))) 80%,transparent)!important;border:1px solid var(--border,#e2e8f0)!important;color:var(--text,var(--ink,#14213d))!important;cursor:pointer!important;transition:all .2s!important}',
        '[data-theme="dark"] .navbar .theme-toggle-btn,[data-theme="dark"] .navbar .btn-icon,[data-theme="dark"] .navbar .lang-switch,[data-theme="dark"] .navbar .nav-back,[data-theme="dark"] .nav .theme-toggle-btn,[data-theme="dark"] .nav .btn-icon,[data-theme="dark"] .app-header .theme-toggle-btn,[data-theme="dark"] .app-header .btn-icon{background:color-mix(in srgb,var(--surface,var(--card,var(--bg,#1e1e1e))) 80%,transparent)!important;border-color:var(--border,#334155)!important;color:var(--text,var(--ink,#e5e7eb))!important}',
        '.app-container .btn-primary,.main-wrapper .btn-primary,.btn-primary{background:var(--accent,var(--color-primary,#4f46e5))!important;color:#fff!important;border:1px solid var(--accent,var(--color-primary,#4f46e5))!important;border-radius:8px!important}',
        '.app-container .btn-secondary,.main-wrapper .btn-secondary,.btn-secondary{background:transparent!important;color:var(--text,var(--ink,#14213d))!important;border:1px solid var(--border,#e2e8f0)!important;border-radius:8px!important}',
        '[data-theme="dark"] .btn-secondary{color:var(--text,var(--ink,#e5e7eb))!important;border-color:var(--border,#334155)!important}',
        '.nav-top button,.nav-top .btn-icon,.nav-top .theme-toggle-btn,.nav-top .nav-back,.home-topbar button,.home-topbar .btn-icon,.home-topbar .theme-toggle-btn,header.sticky button,header.sticky .btn-icon,header.sticky .theme-toggle-btn,header.sticky a[title="返回主页"]{display:inline-flex!important;align-items:center!important;gap:6px!important;padding:8px 12px!important;border-radius:8px!important;background:rgba(255,255,255,0.8)!important;border:1px solid var(--border,#e2e8f0)!important;color:var(--text,var(--ink,#14213d))!important;cursor:pointer!important;transition:all .2s!important}',
        '[data-theme="dark"] .nav-top button,[data-theme="dark"] .nav-top .btn-icon,[data-theme="dark"] .nav-top .nav-back,[data-theme="dark"] .home-topbar button,[data-theme="dark"] .home-topbar .btn-icon,[data-theme="dark"] header.sticky button,[data-theme="dark"] header.sticky .btn-icon,[data-theme="dark"] header.sticky a[title="返回主页"]{background:rgba(10,16,32,0.8)!important;border-color:var(--border,#334155)!important;color:var(--text,var(--ink,#e5e7eb))!important}',
        '.nav-top .btn-primary,.home-topbar .btn-primary,header.sticky .btn-primary{background:var(--accent,var(--color-primary,#4f46e5))!important;color:#fff!important;border-color:var(--accent,var(--color-primary,#4f46e5))!important}',
        'a[title="返回主页"],#theme-toggle-btn,.theme-toggle-btn,.theme-btn{display:inline-flex!important;align-items:center!important;gap:6px!important;padding:8px 12px!important;border-radius:8px!important;background:rgba(255,255,255,0.8)!important;border:1px solid var(--border,#e2e8f0)!important;color:var(--text,var(--ink,#14213d))!important;cursor:pointer!important;transition:all .2s!important;text-decoration:none!important}',
        '[data-theme="dark"] a[title="返回主页"],[data-theme="dark"] #theme-toggle-btn,[data-theme="dark"] .theme-toggle-btn,[data-theme="dark"] .theme-btn{background:rgba(10,16,32,0.8)!important;border-color:var(--border,#334155)!important;color:var(--text,var(--ink,#e5e7eb))!important}',
        'a[title="返回主页"],.navbar .nav-back,.nav .nav-back,.app-header .nav-back,.nav-top .nav-back,.home-topbar .nav-back,header.sticky a[title="返回主页"]{background:transparent!important}',
        '[data-theme="dark"] a[title="返回主页"],[data-theme="dark"] .navbar .nav-back,[data-theme="dark"] .nav .nav-back,[data-theme="dark"] .app-header .nav-back,[data-theme="dark"] .nav-top .nav-back,[data-theme="dark"] .home-topbar .nav-back,[data-theme="dark"] header.sticky a[title="返回主页"]{background:transparent!important}',
        '#theme-toggle-btn svg,.theme-toggle-btn svg,.theme-btn svg,#theme-toggle-btn img,.theme-toggle-btn img{width:14px!important;height:14px!important;flex-shrink:0!important}',
        '.navbar [data-i18n="langSwitch"],.navbar #lang-switch-btn,.navbar #langSwitch-btn,.navbar #langSwitch,.navbar .lang-switch,.navbar #lang-label,.nav [data-i18n="langSwitch"],.nav #lang-switch-btn,.nav .lang-switch,.nav #lang-label,.app-header [data-i18n="langSwitch"],.app-header #lang-switch-btn,.app-header #langSwitch-btn,.home-topbar [data-i18n="langSwitch"],.home-topbar #langSwitch-btn,.home-topbar .lang-switch-btn-home,.home-topbar .lang-switch{display:none!important}',
        ':root,[data-theme="light"]{--bg:#f4f6fa!important;--card:#ffffff!important}',
        '[data-theme="dark"]{--bg:#0a1020!important;--card:#101a30!important}',
        'html{background:#f4f6fa!important}',
        '[data-theme="dark"] html{background:#0a1020!important}',
        'body{background:#f4f6fa!important}',
        '[data-theme="dark"] body{background:#0a1020!important}',
        'body{min-height:100vh}',
        '#site-footer{margin-top:auto!important}',
        '.card,.panel{background:#fff!important}',
        '[data-theme="dark"] .card,[data-theme="dark"] .panel{background:#101a30!important}',
        '.related-section{background:var(--card,#fff)!important;border:1px solid var(--line,var(--border,#e2e8f0))!important;border-radius:14px!important;padding:20px!important;margin-top:24px!important}',
        '.related-section:not(.card){position:relative!important;left:50%!important;transform:translateX(-50%)!important;width:1120px!important;max-width:calc(100vw - 32px)!important;margin-left:0!important;margin-right:0!important;border:1px solid var(--border,#d1d5db)!important}',
        '[data-theme="dark"] .related-section:not(.card){border-color:var(--border,#334155)!important}',
        '[data-theme="dark"] .related-section{background:#101a30!important}',
        '.related-section h2{font-size:1.05rem;font-weight:700;margin:0 0 12px!important;color:var(--text,var(--ink,#14213d))!important}',
        '.related-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))!important;gap:10px!important}',
        '.related-item{display:block!important;padding:12px 14px!important;border:1px solid var(--line,var(--border,#e2e8f0))!important;border-radius:10px!important;background:transparent!important;text-decoration:none!important;transition:all .15s!important}',
        '.related-item:hover{border-color:var(--accent,#4f46e5)!important}',
        '.related-name{display:block!important;font-weight:600!important;font-size:14px!important;color:var(--text,var(--ink,#14213d))!important}',
        '.related-desc{display:block!important;font-size:12px!important;color:var(--text-muted,var(--ink-mute,#64748b))!important;margin-top:2px!important}',
        '#panel-reader{background:var(--bg,#f4f6fa)!important}',
        '[data-theme="dark"] #panel-reader{background:var(--bg,#0a1020)!important}',
        '::-webkit-scrollbar{width:10px!important;height:10px!important}',
        '::-webkit-scrollbar-track{background:transparent!important}',
        '[data-theme="dark"] ::-webkit-scrollbar-track{background:#0a1020!important}',
        '[data-theme="dark"]::-webkit-scrollbar-track{background:#0a1020!important}',
        '::-webkit-scrollbar-thumb{background:#cbd5e1!important;border-radius:8px!important;border:2px solid transparent!important;background-clip:content-box!important}',
        '::-webkit-scrollbar-thumb:hover{background:#94a3b8!important;background-clip:content-box!important}',
        '[data-theme="dark"] ::-webkit-scrollbar-thumb{background:#1e293b!important;background-clip:content-box!important}',
        '[data-theme="dark"] ::-webkit-scrollbar-thumb:hover{background:#334155!important;background-clip:content-box!important}',
        '*{scrollbar-width:thin!important;scrollbar-color:#cbd5e1 transparent!important}',
        '[data-theme="dark"] *{scrollbar-color:#1e293b #0a1020!important}',
        '[data-theme="dark"]{scrollbar-color:#1e293b #0a1020!important}',
        '[data-theme="dark"]::-webkit-scrollbar-thumb{background:#1e293b!important;background-clip:content-box!important}',
        '[data-theme="dark"]::-webkit-scrollbar-thumb:hover{background:#334155!important;background-clip:content-box!important}',
        // 暗色可读性：品牌/强调色实心按钮在暗色下底色偏亮，白字看不清 -> 统一改用深色文字
        '[data-theme="dark"] .app-container .btn-primary,[data-theme="dark"] .main-wrapper .btn-primary,[data-theme="dark"] .btn-primary,[data-theme="dark"] .nav-top .btn-primary,[data-theme="dark"] .home-topbar .btn-primary,[data-theme="dark"] header.sticky .btn-primary,[data-theme="dark"] .scene-cta.primary,[data-theme="dark"] .card-title .step,[data-theme="dark"] .strategy.active .tag,[data-theme="dark"] .chip.active,[data-theme="dark"] .preset-chip.active,[data-theme="dark"] .tab-btn.active,[data-theme="dark"] .seg button.active,[data-theme="dark"] .btn.active,[data-theme="dark"] .unit-toggle button.active,[data-theme="dark"] .now-tabs button.active,[data-theme="dark"] .nav-auth-btn-primary,[data-theme="dark"] .nav-btn-primary,[data-theme="dark"] .upgrade-btn-primary,[data-theme="dark"] .hero-btn-primary,[data-theme="dark"] .ob-card-go,[data-theme="dark"] .btn-timer,[data-theme="dark"] .pause-btn.paused{color:#0f172a!important}',
        // 对比度修复：首页/卡片描述文字（浅底过淡 2.37~2.56）
        '.app-card-text p,.feature-card p{color:#64748b!important}',
        '[data-theme="dark"] .app-card-text p,[data-theme="dark"] .feature-card p{color:#cbd5e1!important}'
      ].join('');
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { /* ignore */ }
  })();

  // 所有 App 的主题按钮统一显示“点击后将切换到的主题”，
  // 这里做一次全局兜底，避免各 App 初始化时机不同导致首屏显示当前主题。
  function syncThemeLabels(theme) {
    // 延迟到其它同步脚本之后执行，确保统一文案最终生效
    setTimeout(function () {
      var isEn;
      if (window.I18n && window.I18n.getLang) {
        isEn = window.I18n.getLang() === 'en';
      } else {
        var p = location.pathname;
        isEn = (p === '/en' || p.indexOf('/en/') === 0) ||
          (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
      }
      var next = theme === 'dark' ? (isEn ? 'Light' : '亮色') : (isEn ? 'Dark' : '暗色');
      var labels = document.querySelectorAll('#theme-label, [data-theme-label], .theme-label, #theme-text');
      for (var i = 0; i < labels.length; i++) {
        if (labels[i].textContent !== next) labels[i].textContent = next;
      }
      // 统一主题按钮为 imagecraft 风格：太阳+Light / 月亮+Dark
      var isDark = theme === 'dark';
      var iconInner = isDark
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>'
        : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
      var btns = document.querySelectorAll('#theme-toggle-btn, .theme-toggle-btn, .theme-btn');
      for (var j = 0; j < btns.length; j++) {
        var btn = btns[j];
        var existing = btn.querySelectorAll('svg');
        for (var k = 0; k < existing.length; k++) existing[k].remove();
        try {
          var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('width', '14');
          svg.setAttribute('height', '14');
          svg.setAttribute('viewBox', '0 0 24 24');
          svg.setAttribute('fill', 'none');
          svg.setAttribute('stroke', 'currentColor');
          svg.setAttribute('stroke-width', '2');
          svg.setAttribute('stroke-linecap', 'round');
          svg.setAttribute('stroke-linejoin', 'round');
          svg.innerHTML = iconInner;
          btn.insertBefore(svg, btn.firstChild);
        } catch (e) { /* ignore */ }
        var lbl = btn.querySelector('#theme-label, [data-theme-label], .theme-label, #theme-text, span');
        if (!lbl) { lbl = document.createElement('span'); btn.appendChild(lbl); }
        if (lbl.textContent !== next) lbl.textContent = next;
      }
    }, 0);
  }

  function setTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    window.dispatchEvent(new CustomEvent('theme:changed', { detail: { theme: theme } }));
    // 放在事件派发之后，确保各 App 自己的监听不会把标签刷回当前主题
    syncThemeLabels(theme);
  }

  function getTheme() {
    return htmlEl.getAttribute('data-theme') || 'dark';
  }

  function getSystemTheme() {
    if (window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    return 'dark';
  }

  function initTheme() {
    var savedTheme = localStorage.getItem(THEME_KEY);
    var currentTheme = savedTheme || getSystemTheme();
    setTheme(currentTheme);
    // 首屏静态 HTML 可能先渲染了默认文案，DOM 就绪后再校正一次
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function() { syncThemeLabels(getTheme()); });
    } else {
      syncThemeLabels(getTheme());
    }
    // i18n.applyTranslations 可能在 DOMContentLoaded 之后把 data-i18n 文案刷回当前态，延迟再校正
    setTimeout(function() { syncThemeLabels(getTheme()); }, 0);
    setTimeout(function() { syncThemeLabels(getTheme()); }, 120);
    window.addEventListener('load', function() { syncThemeLabels(getTheme()); });
    window.addEventListener('i18n:langChanged', function() {
      syncThemeLabels(getTheme());
      setTimeout(function() { syncThemeLabels(getTheme()); }, 0);
    });
    // 多标签页/与其它应用（含 Admin）保持同步
    window.addEventListener('storage', function(e) {
      if (e.key === THEME_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
        setTheme(e.newValue);
      }
    });
  }

  function toggleTheme() {
    var currentTheme = getTheme();
    var newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  }

  // ===== 语言感知的站内链接本地化（/en/ ↔ /）=====
  // 覆盖未接入 i18n.js 的应用：英文页下站内绝对路径链接自动加 /en 前缀。
  var LOCALIZE_SKIP = ['/api/', '/uploads/', '../assets/', '/s/', '/q/', '/admin'];
  function isEnPath() { var p = location.pathname; return p === '/en' || p.indexOf('/en/') === 0; }
  function localizePath(path) {
    if (!path || typeof path !== 'string') return path;
    if (path.charAt(0) !== '/') return path;
    if (path.indexOf('//') === 0) return path;
    if (path === '/en' || path.indexOf('/en/') === 0) return path;
    for (var i = 0; i < LOCALIZE_SKIP.length; i++) {
      var sp = LOCALIZE_SKIP[i];
      if (path === sp || path.indexOf(sp) === 0) return path;
    }
    return isEnPath() ? '/en' + path : path;
  }
  function localizeLinks(root) {
    if (!root || !root.querySelectorAll) return;
    Array.prototype.forEach.call(root.querySelectorAll('a[href]'), function (a) {
      var h = a.getAttribute('href'); if (!h) return;
      var l = localizePath(h); if (l !== h) a.setAttribute('href', l);
    });
  }
  function localizeRelatedHeading() {
    var isEn;
    if (window.I18n && window.I18n.getLang) isEn = window.I18n.getLang() === 'en';
    else { var p = location.pathname; isEn = (p === '/en' || p.indexOf('/en/') === 0) ||
          (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0; }
    var next = isEn ? 'Related' : '相关应用';
    var hs = document.querySelectorAll('h2');
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].textContent.trim() === '相关应用') hs[i].textContent = next;
    }
  }

  function initLinkLocalization() {
    // i18n.js 已接管（含动态链接观察器）时不重复处理
    if (window.I18n && window.I18n.localizeLinks) { window.I18n.localizeLinks(document); return; }
    localizeLinks(document);
    if (window.MutationObserver && document.body) {
      var obs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (n.nodeType !== 1) continue;
            if (n.tagName === 'A' && n.hasAttribute('href')) {
              var h = n.getAttribute('href'); var l = localizePath(h); if (l !== h) n.setAttribute('href', l);
            }
            localizeLinks(n);
          }
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  window.ThemeManager = {
    setTheme: setTheme,
    getTheme: getTheme,
    toggleTheme: toggleTheme,
    init: initTheme,
    localizePath: localizePath,
    localizeLinks: localizeLinks
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initTheme(); initLinkLocalization(); localizeRelatedHeading(); });
  } else {
    initTheme();
    initLinkLocalization();
    localizeRelatedHeading();
  }
})();