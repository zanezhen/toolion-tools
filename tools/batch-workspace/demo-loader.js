/* ============================================================
 * Toolion sample-mode loader (standalone file, referenced by tool pages)
 * ------------------------------------------------------------
 * Purpose: when a tool page is launched by a sample project via "Open tool" (URL carries ?demo=1&demoData=<json>)
 *   1) inject a "Sample mode" banner at the top of the page;
 *   2) fetch preset sample data from the same-origin static directory, wrap it as a File and hand it to the importer registered by the tool page.
 * No tool engine is modified; sample data are public static assets, never sent through any backend and never reported.
 * Tool-page wiring: at the end of init() run  window.__toolionDemoImporter = addFiles;
 * ============================================================ */
(function () {
  'use strict';

  var DISMISS_KEY = 'toolion.demo.banner.dismissed';

  function qs(name) {
    try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[<>&"]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]; }); }

  function toast(msg, type) {
    try {
      var c = document.getElementById('toast-container');
      if (!c) { console.log('[demo]', msg); return; }
      var el = document.createElement('div');
      el.className = 'toast ' + (type || 'info');
      el.textContent = msg;
      c.appendChild(el);
      setTimeout(function () {
        el.style.transition = 'opacity .25s,transform .25s'; el.style.opacity = '0'; el.style.transform = 'translateY(8px)';
        setTimeout(function () { el.remove(); }, 260);
      }, 3200);
    } catch (e) {}
  }

  function injectStyle() {
    if (document.getElementById('toolion-demo-style')) return;
    var css = '' +
      '.demo-banner{background:linear-gradient(90deg,#eff6ff 0%,#dbeafe 100%);border-left:3px solid #3b82f6;padding:12px 16px;margin-bottom:16px;display:flex;align-items:center;gap:12px;border-radius:8px;position:relative;z-index:2;}' +
      '[data-theme="dark"] .demo-banner{background:linear-gradient(90deg,rgba(30,58,138,.35) 0%,rgba(30,64,175,.25) 100%);border-left-color:#60a5fa;}' +
      '.demo-banner-icon{font-size:20px;line-height:1;}' +
      '.demo-banner-text{flex:1;font-size:14px;color:#1e40af;min-width:0;}' +
      '[data-theme="dark"] .demo-banner-text{color:#bfdbfe;}' +
      '.demo-banner-hint{display:block;font-size:12px;color:#3b82f6;margin-top:2px;}' +
      '[data-theme="dark"] .demo-banner-hint{color:#93c5fd;}' +
      '.demo-banner-close{background:transparent;border:none;color:#60a5fa;cursor:pointer;padding:4px 8px;border-radius:6px;font-size:14px;line-height:1;flex-shrink:0;}' +
      '.demo-banner-close:hover{background:rgba(59,130,246,.12);}' +
      '@media(max-width:640px){.demo-banner{flex-wrap:wrap;align-items:flex-start;}.demo-banner-text{flex-basis:100%;}.demo-banner-icon{font-size:18px;}}';
    var st = document.createElement('style');
    st.id = 'toolion-demo-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function mountBanner() {
    var wrap = document.querySelector('.wrap') || document.body;
    var banner = document.createElement('div');
    banner.className = 'demo-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML =
      '<span class="demo-banner-icon">📘</span>' +
      '<span class="demo-banner-text">Sample mode: you are using preset sample data' +
      '<span class="demo-banner-hint">When you are done, use "Convert to real project" to work with your own data</span></span>' +
      '<button type="button" class="demo-banner-close" aria-label="Close">✕</button>';
    if (wrap.firstChild) wrap.insertBefore(banner, wrap.firstChild); else wrap.appendChild(banner);
    banner.querySelector('.demo-banner-close').addEventListener('click', function () {
      banner.remove();
      try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
    });
    return banner;
  }

  async function fetchAsFile(url) {
    var res = await fetch(url, { credentials: 'omit' });
    if (!res.ok) throw new Error(url.split('/').pop() + ' failed to load (' + res.status + ')');
    var blob = await res.blob();
    var name = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'demo-data';
    return new File([blob], name, { type: blob.type || '' });
  }

  // Wait for the tool page to register its importer (up to ~3s)
  function waitImporter() {
    return new Promise(function (resolve) {
      var tries = 0;
      (function poll() {
        if (typeof window.__toolionDemoImporter === 'function') return resolve(window.__toolionDemoImporter);
        if (++tries > 30) return resolve(null);
        setTimeout(poll, 100);
      })();
    });
  }

  function parseUrls(raw) {
    var urls;
    try { urls = JSON.parse(raw); } catch (e) { urls = null; }
    if (!urls) urls = String(raw).split(',');
    if (!Array.isArray(urls)) urls = [urls];
    return urls.filter(function (u) { return u && typeof u === 'string'; });
  }

  async function loadDemo(demoData, demoMode) {
    var urls = parseUrls(demoData);
    if (!urls.length) return;
    var files;
    try {
      files = await Promise.all(urls.map(fetchAsFile));
    } catch (e) {
      toast('Failed to load sample data: ' + (e && e.message ? e.message : ''), 'error');
      return;
    }
    var importer = await waitImporter();
    if (typeof importer !== 'function') {
      toast('Sample data is ready, but this page has not registered an importer', 'info');
      return;
    }
    try {
      await importer(files, { mode: demoMode || 'single' });
      toast('Sample data loaded - you can start now', 'success');
    } catch (e) {
      toast('Failed to load sample data: ' + (e && e.message ? e.message : ''), 'error');
    }
  }

  function init() {
    var demo = qs('demo');
    var demoData = qs('demoData');
    if (!demo && !demoData) return;
    injectStyle();
    var dismissed = false;
    try { dismissed = sessionStorage.getItem(DISMISS_KEY) === '1'; } catch (e) {}
    if (!dismissed) mountBanner();
    if (demoData) loadDemo(demoData, qs('demoMode'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ToolionDemo = { version: '1.0.0', reload: function () { init(); }, fetchAsFile: fetchAsFile };
})();
