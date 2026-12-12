/*!
 * Toolion 分享卡片 · 预览弹层 UI v1.0.0
 * 零侵入接入：包装洞察层的 render，在洞察区头部注入分享按钮组。
 * 不修改 insights.js；不含任何网络请求与埋点。
 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.ToolionShareUI) return;

  var CSS = [
    '.tshare-overlay{position:fixed;inset:0;background:rgba(15,23,42,.62);z-index:3000;display:flex;align-items:center;justify-content:center;padding:16px;}',
    '.tshare-overlay[hidden]{display:none;}',
    '.tshare-modal{background:var(--surface,#fff);border:1px solid var(--border,#e2e8f0);border-radius:14px;width:100%;max-width:820px;max-height:calc(100vh - 32px);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35);}',
    '.tshare-head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--border,#e2e8f0);}',
    '.tshare-head h3{margin:0;font-size:15px;font-weight:700;color:var(--text,#0f172a);}',
    '.tshare-close{border:none;background:transparent;color:var(--text-muted,#64748b);font-size:16px;cursor:pointer;line-height:1;padding:4px 6px;border-radius:6px;}',
    '.tshare-close:hover{background:var(--accent-light,#eff6ff);color:var(--accent,#3b82f6);}',
    '.tshare-body{padding:16px 18px;overflow:auto;display:flex;flex-direction:column;gap:14px;}',
    '.tshare-toggles{display:flex;flex-wrap:wrap;gap:16px;align-items:center;}',
    '.tshare-tg{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted,#64748b);}',
    '.tshare-tg button{border:1px solid var(--border,#e2e8f0);background:var(--surface-elev,#f1f5f9);color:var(--text,#0f172a);border-radius:8px;padding:4px 10px;font-size:12px;cursor:pointer;font-family:inherit;}',
    '.tshare-tg button.active{border-color:var(--accent,#3b82f6);color:var(--accent,#3b82f6);background:var(--accent-light,#eff6ff);font-weight:600;}',
    '.tshare-chk{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-muted,#64748b);cursor:pointer;user-select:none;}',
    '.tshare-preview{display:flex;justify-content:center;align-items:center;background:rgba(100,116,139,.08);border-radius:10px;padding:14px;min-height:220px;}',
    '.tshare-preview img{max-width:100%;max-height:60vh;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.18);}',
    '.tshare-loading{display:flex;flex-direction:column;align-items:center;gap:10px;color:var(--text-muted,#64748b);font-size:12px;}',
    '.tshare-spin{width:26px;height:26px;border:3px solid var(--border,#e2e8f0);border-top-color:var(--accent,#3b82f6);border-radius:50%;animation:tshare-spin .8s linear infinite;}',
    '@keyframes tshare-spin{to{transform:rotate(360deg);}}',
    '.tshare-foot{display:flex;gap:10px;justify-content:flex-end;padding:14px 18px;border-top:1px solid var(--border,#e2e8f0);flex-wrap:wrap;}',
    '.tshare-foot .btn{border:1px solid transparent;border-radius:9px;padding:9px 16px;font-size:13.5px;font-weight:600;cursor:pointer;font-family:inherit;}',
    '.tshare-foot .btn-ghost{background:transparent;color:var(--text-muted,#64748b);}',
    '.tshare-foot .btn-secondary{background:var(--surface-elev,#f1f5f9);color:var(--text,#0f172a);border-color:var(--border,#e2e8f0);}',
    '.tshare-foot .btn-primary{background:var(--accent,#3b82f6);color:#fff;border-color:var(--accent,#3b82f6);}',
    '.tshare-foot .btn:hover{filter:brightness(.98);}',
    '@media (max-width:640px){.tshare-overlay{padding:0;}.tshare-modal{max-width:100%;height:100%;max-height:100%;border-radius:0;}.tshare-preview img{max-height:48vh;}.tshare-foot{flex-direction:column;}.tshare-foot .btn{width:100%;}}'
  ].join('');

  function injectCss() {
    if (document.getElementById('tshare-css')) return;
    var s = document.createElement('style');
    s.id = 'tshare-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function toast(msg, type) {
    var c = document.getElementById('toast-container');
    if (!c) {
      c = document.createElement('div');
      c.id = 'toast-container';
      c.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:4000;display:flex;flex-direction:column;gap:8px;max-width:min(380px,calc(100vw - 32px));';
      document.body.appendChild(c);
    }
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s,transform .25s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(function () { el.remove(); }, 260);
    }, 3200);
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    return new Promise(function (resolve) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(fallbackCopy(text)); });
          return;
        }
      } catch (e) {}
      resolve(fallbackCopy(text));
    });
  }

  function stamp() {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  var overlay = null, modal = null;
  var st = { insights: [], meta: {}, mode: 'standard', theme: 'dark', maskClient: true, previewURL: '' };

  function ensureModal() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'tshare-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="tshare-modal" role="dialog" aria-modal="true" aria-label="分享卡片预览">' +
        '<div class="tshare-head"><h3>分享卡片预览</h3><button class="tshare-close" aria-label="关闭">\u2715</button></div>' +
        '<div class="tshare-body">' +
          '<div class="tshare-toggles">' +
            '<div class="tshare-tg"><span>版本：</span>' +
              '<button type="button" data-mode="standard" class="active">标准版</button>' +
              '<button type="button" data-mode="compact">紧凑版</button></div>' +
            '<div class="tshare-tg"><span>主题：</span>' +
              '<button type="button" data-theme="light">\u2600\ufe0f 亮色</button>' +
              '<button type="button" data-theme="dark">\ud83c\udf19 暗色</button></div>' +
            '<label class="tshare-chk"><input type="checkbox" data-role="mask" checked> 客户名脱敏</label>' +
          '</div>' +
          '<div class="tshare-preview"></div>' +
        '</div>' +
        '<div class="tshare-foot">' +
          '<button type="button" class="btn btn-ghost" data-role="cancel">取消</button>' +
          '<button type="button" class="btn btn-secondary" data-role="copy">\ud83d\udccb 复制到剪贴板</button>' +
          '<button type="button" class="btn btn-primary" data-role="download">\u2b07\ufe0f 下载 PNG</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    overlay.querySelector('.tshare-close').addEventListener('click', closeModal);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
    overlay.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.mode = b.getAttribute('data-mode');
        overlay.querySelectorAll('[data-mode]').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderPreview();
      });
    });
    overlay.querySelectorAll('[data-theme]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.theme = b.getAttribute('data-theme');
        overlay.querySelectorAll('[data-theme]').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderPreview();
      });
    });
    overlay.querySelector('[data-role="mask"]').addEventListener('change', function (e) {
      st.maskClient = !!e.target.checked;
      renderPreview();
    });
    overlay.querySelector('[data-role="cancel"]').addEventListener('click', closeModal);
    overlay.querySelector('[data-role="copy"]').addEventListener('click', copyImage);
    overlay.querySelector('[data-role="download"]').addEventListener('click', downloadPng);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay && !overlay.hidden) closeModal(); });
  }

  function cardOpts() {
    return {
      tool: (st.insights[0] && st.insights[0].tool) || '',
      insights: st.insights,
      meta: st.meta,
      mode: st.mode,
      theme: st.theme,
      maskClient: st.maskClient
    };
  }

  function renderPreview() {
    if (!overlay) return;
    var prev = overlay.querySelector('.tshare-preview');
    prev.innerHTML = '<div class="tshare-loading"><div class="tshare-spin"></div><span>正在生成卡片…</span></div>';
    setTimeout(function () {
      try {
        var url = window.ToolionShareCard.renderDataURL(cardOpts());
        prev.innerHTML = '';
        var img = document.createElement('img');
        img.alt = '分享卡片预览';
        img.src = url;
        prev.appendChild(img);
        st.previewURL = url;
      } catch (e) {
        prev.innerHTML = '<div class="tshare-loading">卡片生成失败，请重试</div>';
      }
    }, 30);
  }

  function openModal(insights, meta) {
    st.insights = insights || [];
    st.meta = meta || {};
    st.mode = 'standard';
    st.theme = currentTheme();
    st.maskClient = true;
    ensureModal();
    overlay.querySelectorAll('[data-mode]').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-mode') === 'standard'); });
    overlay.querySelectorAll('[data-theme]').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-theme') === st.theme); });
    overlay.querySelector('[data-role="mask"]').checked = true;
    overlay.hidden = false;
    renderPreview();
  }

  function closeModal() {
    if (overlay) overlay.hidden = true;
    st.previewURL = '';
  }

  function downloadPng() {
    window.ToolionShareCard.renderBlob(cardOpts()).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'Toolion-' + stamp() + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      closeModal();
      toast('已下载分享图', 'success');
    }).catch(function () { toast('生成失败，请重试', 'error'); });
  }

  function copyImage() {
    window.ToolionShareCard.renderBlob(cardOpts()).then(function (blob) {
      if (!navigator.clipboard || !window.ClipboardItem) {
        toast('当前浏览器不支持复制图片，请使用下载', 'info');
        return;
      }
      try {
        var item = new ClipboardItem({ 'image/png': blob });
        navigator.clipboard.write([item]).then(function () {
          closeModal();
          toast('已复制到剪贴板', 'success');
        }, function () { toast('复制失败，请使用下载', 'error'); });
      } catch (e) { toast('复制失败，请使用下载', 'error'); }
    }).catch(function () { toast('生成失败，请重试', 'error'); });
  }

  function copyOneLine(insights, meta, btn) {
    var text = window.ToolionShareText.build(insights, meta, {
      tool: (insights[0] && insights[0].tool) || '',
      maskClient: true
    });
    copyText(text).then(function (ok) {
      if (ok) {
        toast('已复制，可直接粘贴到微信/邮件', 'success');
        if (btn) { var old = btn.textContent; btn.textContent = '已复制'; setTimeout(function () { btn.textContent = old; }, 1200); }
      } else {
        try { window.prompt('复制以下内容：', text); } catch (e) {}
        toast('复制失败，请手动复制', 'info');
      }
    });
  }

  function enhance(areaEl, insights, meta) {
    if (!areaEl || !areaEl.querySelector) return;
    var actions = areaEl.querySelector('.toi-head .toi-actions') || areaEl.querySelector('.toi-actions');
    if (!actions) return;
    if (actions.querySelector('[data-tshare]')) return;
    var oldPng = actions.querySelector('[data-act="png"]');
    if (oldPng) oldPng.style.display = 'none';

    var bImg = document.createElement('button');
    bImg.type = 'button';
    bImg.className = 'toi-btn';
    bImg.setAttribute('data-tshare', 'png');
    bImg.textContent = '\ud83d\uddbc\ufe0f 生成分享图';
    bImg.addEventListener('click', function (e) { e.preventDefault(); openModal(insights, meta); });

    var bTxt = document.createElement('button');
    bTxt.type = 'button';
    bTxt.className = 'toi-btn';
    bTxt.setAttribute('data-tshare', 'text');
    bTxt.textContent = '\ud83d\udccb 复制一句话';
    bTxt.addEventListener('click', function (e) { e.preventDefault(); copyOneLine(insights, meta, bTxt); });

    actions.insertBefore(bImg, actions.firstChild);
    actions.insertBefore(bTxt, bImg.nextSibling);
  }

  function wrapRender() {
    var TOI = window.ToolionInsight;
    if (!TOI || !TOI.render || TOI.__tshareWrapped) return !!TOI;
    var orig = TOI.render;
    TOI.render = function (areaEl, opts) {
      var out = orig.apply(this, arguments);
      try { enhance(areaEl, out, (opts && opts.meta) || {}); } catch (e) {}
      return out;
    };
    TOI.__tshareWrapped = true;
    return true;
  }

  var tries = 0;
  function init() {
    injectCss();
    if (wrapRender()) return;
    if (tries++ < 25) setTimeout(init, 200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ToolionShareUI = {
    version: '1.0.0',
    enhance: enhance,
    openModal: openModal,
    closeModal: closeModal,
    toast: toast
  };
})();
