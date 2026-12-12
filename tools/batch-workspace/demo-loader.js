/* ============================================================
 * Toolion 示例模式加载器（新建独立文件，被各工具页引用）
 * ------------------------------------------------------------
 * 职责：工具页被示例项目以「打开工具」拉起时（URL 带 ?demo=1&demoData=<json>）
 *   1) 在页面顶部插入「示例模式」横幅；
 *   2) 从同域静态目录拉取预置示例数据，转成 File 交给工具页注册的导入器。
 * 不改动任何工具引擎；示例数据为公开静态资源，不经过业务后端、不上报。
 * 工具页接入：在 init() 末尾执行  window.__toolionDemoImporter = addFiles;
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
      '<span class="demo-banner-text">示例模式：当前使用的是预置示例数据' +
      '<span class="demo-banner-hint">跑完后可以「转为真实项目」用你自己的数据</span></span>' +
      '<button type="button" class="demo-banner-close" aria-label="关闭">✕</button>';
    if (wrap.firstChild) wrap.insertBefore(banner, wrap.firstChild); else wrap.appendChild(banner);
    banner.querySelector('.demo-banner-close').addEventListener('click', function () {
      banner.remove();
      try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
    });
    return banner;
  }

  async function fetchAsFile(url) {
    var res = await fetch(url, { credentials: 'omit' });
    if (!res.ok) throw new Error(url.split('/').pop() + ' 加载失败(' + res.status + ')');
    var blob = await res.blob();
    var name = decodeURIComponent(url.split('/').pop().split('?')[0]) || 'demo-data';
    return new File([blob], name, { type: blob.type || '' });
  }

  // 等待工具页注册导入器（最多约 3s）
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
      toast('示例数据加载失败：' + (e && e.message ? e.message : ''), 'error');
      return;
    }
    var importer = await waitImporter();
    if (typeof importer !== 'function') {
      toast('示例数据已就绪，但当前页面未注册导入器', 'info');
      return;
    }
    try {
      await importer(files, { mode: demoMode || 'single' });
      toast('已加载示例数据，可以直接开始', 'success');
    } catch (e) {
      toast('示例数据载入失败：' + (e && e.message ? e.message : ''), 'error');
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
