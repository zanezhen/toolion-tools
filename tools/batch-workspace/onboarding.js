/* ============================================================
 * Toolion 新手引导与示例转化（新建独立文件，被工作区首页引用）
 * ------------------------------------------------------------
 * 职责：
 *   1) 首次进入工作区首页：弹出「3 个示例」引导弹窗；
 *   2) 项目列表：给示例项目加 [示例] 徽标 + 「转为真实项目 / 移除示例」按钮（展示层增强）；
 *   3) 示例跑完：详情页顶部显示「完成」转化横幅；
 *   4) 次日轻提示。
 * 不侵入工作区引擎：仅调用工作区新增的示例 API（createDemo/convertDemo/removeDemo/getCurrent）；
 * 展示层改动全部通过 DOM 后处理完成，示例完成与否不上报、不追踪。
 * ============================================================ */
(function () {
  'use strict';

  var SEEN_KEY = 'toolion.onboarding.seen';
  var AWAIT_KEY = 'toolion.demo.awaitReal';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[<>&"']/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function workspaceType() {
    if (window.FinanceWorkspace) return 'finance';
    if (window.ToolionWorkspace) return 'ecommerce';
    return /finance/i.test(location.pathname) ? 'finance' : 'ecommerce';
  }
  function getWS() { return window.FinanceWorkspace || window.ToolionWorkspace || null; }

  var TYPE = workspaceType();
  var WS = getWS();
  var DP = window.ToolionDemoProjects;

  function ls(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function lsDel(key) { try { localStorage.removeItem(key); } catch (e) {} }

  function findProj(id) {
    if (!WS || !WS.getStore) return null;
    var st = WS.getStore();
    var list = (st && st.projects) || [];
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
    return null;
  }

  /* ---------------- 样式 ---------------- */
  function injectStyles() {
    if ($('toolion-onboarding-style')) return;
    var css = '' +
      '.ob-overlay{position:fixed;inset:0;z-index:3000;background:rgba(2,6,23,.62);display:flex;align-items:center;justify-content:center;padding:20px;animation:obFade .2s ease-out;}' +
      '@keyframes obFade{from{opacity:0}to{opacity:1}}' +
      '.ob-modal{background:var(--surface,#fff);border:1px solid var(--border,#e2e8f0);border-radius:16px;max-width:520px;width:100%;max-height:90vh;overflow:auto;padding:24px;box-shadow:0 20px 50px rgba(2,6,23,.35);}' +
      '.ob-modal h2{font-size:1.15rem;font-weight:800;margin:0 0 6px;}' +
      '.ob-modal .ob-sub{color:var(--text-muted,#64748b);font-size:13.5px;line-height:1.6;margin:0 0 16px;}' +
      '.ob-modal hr{border:none;border-top:1px solid var(--border,#e2e8f0);margin:2px 0 16px;}' +
      '.ob-card{border:1px solid var(--border,#e2e8f0);border-radius:12px;padding:14px 16px;margin-bottom:12px;display:flex;align-items:center;gap:12px;background:var(--surface-elev,#f1f5f9);transition:border-color .2s,background .2s;}' +
      '.ob-card:hover{border-color:var(--accent,#3b82f6);background:var(--accent-light,#eff6ff);}' +
      '.ob-card-icon{font-size:26px;line-height:1;flex-shrink:0;}' +
      '.ob-card-body{flex:1;min-width:0;}' +
      '.ob-card-title{font-size:14.5px;font-weight:700;margin-bottom:2px;}' +
      '.ob-card-path{font-size:12px;color:var(--text-muted,#64748b);}' +
      '.ob-card-meta{font-size:11.5px;color:var(--accent,#3b82f6);margin-top:4px;}' +
      '.ob-card-go{flex-shrink:0;padding:8px 14px;border-radius:9px;border:1px solid var(--accent,#3b82f6);background:var(--accent,#3b82f6);color:#fff;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;}' +
      '.ob-card-go:hover{filter:brightness(1.06);}' +
      '.ob-skip{display:block;width:100%;margin-top:4px;padding:10px;border-radius:9px;border:1px solid transparent;background:transparent;color:var(--text-muted,#64748b);font-size:13px;font-weight:600;cursor:pointer;}' +
      '.ob-skip:hover{color:var(--accent,#3b82f6);background:var(--accent-light,#eff6ff);}' +
      '.ob-mobile-skip{display:none;}' +
      /* 示例项目卡片 */
      '.project-card.demo-card{border-style:dashed;border-color:#94a3b8;position:relative;}' +
      '.demo-badge{display:inline-block;font-size:10.5px;font-weight:700;color:#64748b;background:#e2e8f0;border-radius:5px;padding:1px 7px;margin-bottom:6px;}' +
      '[data-theme="dark"] .demo-badge{background:#334155;color:#cbd5e1;}' +
      '.demo-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;}' +
      /* 完成横幅 */
      '.demo-complete-banner{margin:0 0 14px;padding:16px;border-radius:12px;background:#f0fdf4;border:1px solid #86efac;display:flex;flex-direction:column;gap:10px;}' +
      '[data-theme="dark"] .demo-complete-banner{background:rgba(34,197,94,.12);border-color:rgba(74,222,128,.35);}' +
      '.demo-complete-title{font-size:15px;font-weight:800;color:#15803d;}' +
      '[data-theme="dark"] .demo-complete-title{color:#86efac;}' +
      '.demo-complete-sub{font-size:13px;color:#166534;}' +
      '[data-theme="dark"] .demo-complete-sub{color:#bbf7d0;}' +
      '.demo-complete-actions{display:flex;gap:8px;flex-wrap:wrap;}' +
      /* 次日轻提示 */
      '.demo-nextday{margin:0 0 14px;padding:12px 14px;border-radius:12px;background:#fffbeb;border:1px solid #fde68a;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}' +
      '[data-theme="dark"] .demo-nextday{background:rgba(245,158,11,.12);border-color:rgba(251,191,36,.35);}' +
      '.demo-nextday .nd-text{flex:1;font-size:13px;color:#92400e;min-width:180px;}' +
      '[data-theme="dark"] .demo-nextday .nd-text{color:#fcd34d;}' +
      '@media(max-width:640px){' +
      '.ob-overlay{padding:0;align-items:stretch;}' +
      '.ob-modal{max-width:none;width:100%;max-height:100vh;height:100%;border-radius:0;padding:20px;}' +
      '.ob-mobile-skip{display:block;position:absolute;top:16px;right:20px;font-size:13px;color:var(--text-muted,#64748b);background:transparent;border:none;cursor:pointer;font-weight:600;}' +
      '.ob-card{flex-wrap:wrap;}' +
      '.ob-card-go{width:100%;text-align:center;}' +
      '}';
    var st = document.createElement('style');
    st.id = 'toolion-onboarding-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------------- 首次引导弹窗 ---------------- */
  function isHome() {
    var d = $('view-detail');
    return !d || d.hidden;
  }

  function shouldShow() {
    if (ls(SEEN_KEY) != null) return false;
    if (!isHome()) return false;
    if (/^#project\//.test(location.hash)) return false;
    var st = WS && WS.getStore && WS.getStore();
    if (st && st.projects && st.projects.length) return false;   // 有项目则不打扰
    return true;
  }

  function cardHtml(def) {
    return '<div class="ob-card" data-demo="' + esc(def.id) + '">' +
      '<span class="ob-card-icon">' + (def.icon || '📦') + '</span>' +
      '<span class="ob-card-body">' +
      '<span class="ob-card-title">' + esc(def.name.replace(/^Example:\s*/, '')) + '</span>' +
      '<span class="ob-card-path">' + esc(def.desc) + '</span>' +
      '<span class="ob-card-meta">' + esc(DP.metaText(def)) + '</span>' +
      '</span>' +
      '<button type="button" class="ob-card-go" data-go="' + esc(def.id) + '">Try this →</button>' +
      '</div>';
  }

  function showOnboarding() {
    var defs = DP.forWorkspace(TYPE) || [];
    if (!defs.length) return;
    var overlay = document.createElement('div');
    overlay.className = 'ob-overlay';
    overlay.id = 'ob-overlay';
    overlay.innerHTML =
      '<div class="ob-modal" role="dialog" aria-modal="true" aria-label="Welcome to Toolion Workspace">' +
      '<button type="button" class="ob-mobile-skip" data-skip="1">Skip</button>' +
      '<h2>👋 Welcome to Toolion Workspace</h2>' +
      '<p class="ob-sub">The workspace links Toolion tools into a complete workflow. Try a demo first — you can finish it quickly.</p>' +
      '<hr>' +
      defs.map(cardHtml).join('') +
      '<button type="button" class="ob-skip" data-skip="1">Skip and start on my own</button>' +
      '</div>';
    document.body.appendChild(overlay);

    overlay.addEventListener('click', function (e) { if (e.target === overlay) dismiss(); });
    overlay.querySelectorAll('[data-skip]').forEach(function (b) { b.addEventListener('click', function () { dismiss(); }); });
    overlay.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { startDemo(b.getAttribute('data-go')); });
    });
    document.addEventListener('keydown', onEsc);
  }

  function onEsc(e) { if (e.key === 'Escape') dismiss(); }

  function closeOnboarding() {
    var o = $('ob-overlay');
    if (o) o.remove();
    document.removeEventListener('keydown', onEsc);
  }
  function dismiss() { lsSet(SEEN_KEY, 'true'); closeOnboarding(); }

  function startDemo(id) {
    lsSet(SEEN_KEY, 'true');
    closeOnboarding();
    var def = DP.find(TYPE, id);
    if (!def) return;
    if (WS && typeof WS.createDemo === 'function') {
      try { WS.createDemo(def); } catch (e) { console.warn('[onboarding] createDemo failed', e); }
    }
  }

  /* ---------------- 项目列表示例徽标 / 按钮 ---------------- */
  function decorateCards() {
    var grid = $('project-grid');
    if (!grid) return;
    grid.querySelectorAll('.project-card').forEach(function (card) {
      var id = card.dataset.id;
      var proj = findProj(id);
      if (!proj || !proj.isDemo) return;
      if (card.getAttribute('data-demo-decorated')) return;
      card.setAttribute('data-demo-decorated', '1');
      card.classList.add('demo-card');
      var badge = document.createElement('div');
      badge.className = 'demo-badge';
      badge.textContent = 'Demo';
      card.insertBefore(badge, card.firstChild);
      var actions = document.createElement('div');
      actions.className = 'demo-actions';
      actions.innerHTML =
        '<button type="button" class="btn btn-ghost btn-sm" data-demo-convert="' + esc(id) + '">Convert to real project</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-demo-remove="' + esc(id) + '">Remove demo</button>';
      actions.addEventListener('click', function (e) { e.stopPropagation(); });
      actions.querySelector('[data-demo-convert]').addEventListener('click', function (e) {
        e.stopPropagation();
        if (!confirm('After converting to a real project, the demo data will be cleared and the step structure kept. Continue?')) return;
        if (WS && WS.convertDemo) WS.convertDemo(id);
        markAwaitReal(proj.name.replace(/^Example:\s*/, ''));
      });
      actions.querySelector('[data-demo-remove]').addEventListener('click', function (e) {
        e.stopPropagation();
        if (!confirm('Remove the demo project? The demo data will be cleared, but the tools themselves are unaffected.')) return;
        if (WS && WS.removeDemo) WS.removeDemo(id);
      });
      card.appendChild(actions);
    });
  }

  function hookList() {
    var grid = $('project-grid');
    if (!grid) return;
    decorateCards();
    new MutationObserver(function () { decorateCards(); }).observe(grid, { childList: true });
  }

  /* ---------------- 完成后的转化横幅 ---------------- */
  function isFinished(proj) {
    if (!proj || !proj.steps || !proj.steps.length) return false;
    return proj.steps.every(function (s) { return s.status === 'done' || s.status === 'error'; });
  }

  function refreshCompleteBanner() {
    var view = $('view-detail');
    var box = $('step-list');
    var existing = $('demo-complete-banner');
    if (!view || view.hidden || !box) { if (existing) existing.remove(); return; }
    var id = (WS && WS.getCurrent) ? WS.getCurrent() : null;
    var proj = id ? findProj(id) : null;
    if (!proj || !proj.isDemo || !isFinished(proj)) { if (existing) existing.remove(); return; }
    if (existing) return;
    var banner = document.createElement('div');
    banner.className = 'demo-complete-banner';
    banner.id = 'demo-complete-banner';
    banner.innerHTML =
      '<div class="demo-complete-title">🎉 You finished the demo project!</div>' +
      '<div class="demo-complete-sub">Now try it with your own data:</div>' +
      '<div class="demo-complete-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-act="convert">📁 Convert to real project (clear demo data)</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-act="new">➕ New project (keep demo as reference)</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="view-insights">👀 Take a look at the insight report first</button>' +
      '</div>';
    box.parentNode.insertBefore(banner, box);
    banner.querySelector('[data-act="convert"]').addEventListener('click', function () {
      if (!confirm('After converting to a real project, the demo data will be cleared and the step structure kept. Continue?')) return;
      if (WS && WS.convertDemo) WS.convertDemo(proj.id);
      markAwaitReal(proj.name.replace(/^Example:\s*/, ''));
    });
    banner.querySelector('[data-act="new"]').addEventListener('click', function () {
      var b = $('btn-new-project');
      if (b) b.click();
      markAwaitReal(proj.name.replace(/^Example:\s*/, ''));
    });
    banner.querySelector('[data-act="view-insights"]').addEventListener('click', function () {
      var target = document.querySelector('.insight-report, [data-insight-report], #insight-report, #project-report');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else box.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }

  function hookDetail() {
    var box = $('step-list');
    var view = $('view-detail');
    var obs = new MutationObserver(function () { refreshCompleteBanner(); });
    if (box) obs.observe(box, { childList: true });
    if (view) { obs.observe(view, { attributes: true, attributeFilter: ['hidden'] }); }
    // 返回列表时移除横幅
    var back = $('btn-back');
    if (back) back.addEventListener('click', function () { setTimeout(refreshCompleteBanner, 30); });
    refreshCompleteBanner();
  }

  /* ---------------- 次日轻提示 ---------------- */
  function markAwaitReal(projectName) {
    lsSet(AWAIT_KEY, JSON.stringify({ name: projectName || '', at: Date.now() }));
  }

  function maybeShowNextDayHint() {
    var raw = ls(AWAIT_KEY);
    if (!raw) return;
    var info; try { info = JSON.parse(raw); } catch (e) { return; }
    if (!info || !info.at) return;
    if (Date.now() - info.at < 24 * 3600 * 1000) return;   // 未满一天不打扰
    var host = document.querySelector('.wrap');
    if (!host || $('demo-nextday')) return;
    var tip = document.createElement('div');
    tip.className = 'demo-nextday';
    tip.id = 'demo-nextday';
    tip.innerHTML =
      '<span class="nd-text">💡 Tip: You created "' + esc(info.name || 'New project') + '" yesterday. Need any help?</span>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-nd="later">Keep exploring with demo data</button>' +
      '<button type="button" class="btn btn-primary btn-sm" data-nd="real">Start using for real</button>';
    host.insertBefore(tip, host.firstChild);
    function close() { tip.remove(); lsDel(AWAIT_KEY); }
    tip.querySelector('[data-nd="later"]').addEventListener('click', close);
    tip.querySelector('[data-nd="real"]').addEventListener('click', close);
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    if (!WS || !DP) return;          // 仅在工作区页面生效
    injectStyles();
    try { if (shouldShow()) showOnboarding(); } catch (e) { console.warn('[onboarding]', e); }
    try { hookList(); } catch (e) { console.warn('[onboarding]', e); }
    try { hookDetail(); } catch (e) { console.warn('[onboarding]', e); }
    try { maybeShowNextDayHint(); } catch (e) { console.warn('[onboarding]', e); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ToolionOnboarding = {
    version: '1.0.0',
    show: showOnboarding,
    reset: function () { lsDel(SEEN_KEY); lsDel(AWAIT_KEY); }
  };
})();
