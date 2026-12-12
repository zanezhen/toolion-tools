/*!
 * Toolion 洞察层 · 渲染内核 v1.0.0
 * 纯前端 · 无网络 · 无第三方依赖
 * 本内核随各工具的 insights.js 一同下发（内联），保证每个工具可独立上线。
 * 只负责"把洞察数组渲染成卡片"，不含任何业务规则。
 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.ToolionInsight) return;

  var LEVELS = {
    danger:  { label: '风险' },
    warning: { label: '注意' },
    info:    { label: '提示' },
    success: { label: '良好' }
  };
  var RANK = { danger: 0, warning: 1, info: 2, success: 3 };
  var LEVEL_COLOR = { danger: '#dc2626', warning: '#d97706', info: '#2563eb', success: '#16a34a' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[<>&"']/g, function (c) {
      return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pctText(v) {
    if (v == null || isNaN(v)) return '—';
    return Math.round(v * 100) + '%';
  }
  function nowStr() {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  var CSS = [
    '.toi-area{margin:0 0 14px;}',
    '.toi-card{border:1px solid var(--border);border-radius:12px;background:var(--surface);overflow:hidden;}',
    '.toi-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-bottom:1px solid var(--border);flex-wrap:wrap;}',
    '.toi-title{font-weight:700;font-size:14px;}',
    '.toi-head .toi-actions{display:flex;gap:6px;flex-wrap:wrap;}',
    '.toi-btn{border:1px solid var(--border);background:var(--surface-elev,#f1f5f9);color:var(--text,#0f172a);border-radius:8px;padding:4px 10px;font-size:12px;cursor:pointer;line-height:1.4;}',
    '.toi-btn:hover{border-color:var(--accent);}',
    '.toi-list{display:flex;flex-direction:column;}',
    '.toi-item{border-left:4px solid var(--border);padding:10px 14px;border-top:1px solid var(--border);}',
    '.toi-item:first-child{border-top:none;}',
    '.toi-item.danger{border-left-color:var(--danger);}',
    '.toi-item.warning{border-left-color:var(--warning);}',
    '.toi-item.info{border-left-color:var(--accent);}',
    '.toi-item.success{border-left-color:var(--success);}',
    '.toi-item .toi-row{display:flex;align-items:baseline;gap:8px;}',
    '.toi-badge{font-size:11px;padding:1px 7px;border-radius:999px;border:1px solid currentColor;white-space:nowrap;}',
    '.toi-item.danger .toi-badge{color:var(--danger);}',
    '.toi-item.warning .toi-badge{color:var(--warning);}',
    '.toi-item.info .toi-badge{color:var(--accent);}',
    '.toi-item.success .toi-badge{color:var(--success);}',
    '.toi-ititle{font-weight:600;font-size:13px;flex:1;cursor:pointer;}',
    '.toi-caret{color:var(--text-muted);font-size:11px;cursor:pointer;user-select:none;}',
    '.toi-desc{color:var(--text-muted);font-size:12px;margin-top:4px;}',
    '.toi-body{margin-top:8px;display:none;}',
    '.toi-item.open .toi-body{display:block;}',
    '.toi-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;}',
    '.toi-stat{border:1px solid var(--border);border-radius:8px;padding:6px 8px;}',
    '.toi-stat .k{font-size:11px;color:var(--text-muted);}',
    '.toi-stat .v{font-weight:700;font-size:14px;}',
    '.toi-items{margin:0;padding:0;list-style:none;font-size:12px;}',
    '.toi-items li{padding:4px 0;border-bottom:1px dashed var(--border);display:flex;gap:8px;justify-content:space-between;}',
    '.toi-items li:last-child{border-bottom:none;}',
    '.toi-items li.hl{color:var(--danger);font-weight:700;}',
    '.toi-sug{margin-top:8px;font-size:12px;background:var(--accent-light,#eff6ff);border-radius:8px;padding:6px 8px;}',
    '.toi-actions-inline{margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;}',
    '.toi-tol{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;padding:10px 14px;border-top:1px solid var(--border);}',
    '.toi-tol .f{display:flex;flex-direction:column;gap:3px;font-size:11px;color:var(--text-muted);}',
    '.toi-tol input{width:92px;padding:4px 6px;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:var(--text,#0f172a);}',
    '.toi-empty{color:var(--text-muted);font-size:12px;}',
    '.toi-danger{color:var(--danger);}',
    '.toi-warning{color:var(--warning);}',
    '.toi-info{color:var(--accent);}',
    '.toi-success{color:var(--success);}',
    '#toi-print-root{display:none;}',
    '@media print{body.toi-printing>*{display:none !important;}body.toi-printing #toi-print-root{display:block !important;}}'
  ].join('');

  function injectCss() {
    if (document.getElementById('toi-css')) return;
    var s = document.createElement('style');
    s.id = 'toi-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // 自动在锚点元素前插入洞察区容器（已存在则复用）
  function area(anchor, id) {
    id = id || 'toi-insight-area';
    var el = document.getElementById(id);
    if (el) return el;
    el = document.createElement('div');
    el.className = 'toi-area';
    el.id = id;
    el.hidden = true;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor);
    else document.body.appendChild(el);
    return el;
  }

  function detailHtml(it) {
    var d = it.detail || {};
    var h = '';
    if (d.stats && d.stats.length) {
      h += '<div class="toi-stats">' + d.stats.map(function (s) {
        return '<div class="toi-stat"><div class="k">' + esc(s.label) + '</div><div class="v' + (s.level ? ' toi-' + s.level : '') + '">' + esc(s.value) + '</div></div>';
      }).join('') + '</div>';
    }
    if (d.items && d.items.length) {
      h += '<ul class="toi-items">' + d.items.map(function (x) {
        var name = x.name || x.term || '';
        var right = x.value != null ? esc(x.value) : (x.count != null ? esc(String(x.count)) : '');
        return '<li class="' + (x.highlight ? 'hl' : '') + '"><span>' + (x.rank ? x.rank + '. ' : '') + esc(name) + (x.field ? ' · ' + esc(x.field) : '') + (x.rowLabel ? ' · ' + esc(x.rowLabel) : '') + '</span><span>' + right + '</span></li>';
      }).join('') + '</ul>';
    }
    if (d.buckets && d.buckets.length) {
      h += '<ul class="toi-items">' + d.buckets.map(function (b) {
        return '<li><span>' + esc(b.range || b.name || '') + '</span><span class="toi-' + (b.level || 'info') + '">' + esc(String(b.count)) + ' 项 · ' + esc(pctText(b.pct)) + '</span></li>';
      }).join('') + '</ul>';
    }
    if (d.categories && d.categories.length) {
      h += '<ul class="toi-items">' + d.categories.map(function (b) {
        return '<li><span>' + esc(b.name || '') + '</span><span>' + esc(String(b.count)) + ' 项 · ' + esc(b.total || '') + '</span></li>';
      }).join('') + '</ul>';
    }
    if (d.columns && d.columns.length) {
      h += '<ul class="toi-items">' + d.columns.map(function (b) {
        return '<li><span>' + esc(b.name || '') + '</span><span>' + esc(b.method || '') + ' · ' + esc(String(b.affected == null ? '' : b.affected)) + ' 格</span></li>';
      }).join('') + '</ul>';
    }
    if (it.suggestion) h += '<div class="toi-sug">建议：' + esc(it.suggestion) + '</div>';
    if (it.actions && it.actions.length) {
      h += '<div class="toi-actions-inline">' + it.actions.map(function (a) {
        return '<button class="toi-btn" data-scroll="' + esc(a.target || '') + '">' + esc(a.label || '查看详情') + '</button>';
      }).join('') + '</div>';
    }
    if (!h) h = '<div class="toi-desc">无更多明细</div>';
    return h;
  }

  function cardHtml(it) {
    var lv = LEVELS[it.level] ? it.level : 'info';
    var h = '<div class="toi-item ' + lv + ' open">';
    h += '<div class="toi-row"><span class="toi-badge">' + LEVELS[lv].label + '</span>' +
         '<span class="toi-ititle">' + esc(it.title) + '</span>' +
         '<span class="toi-caret">\u25be</span></div>';
    if (it.desc) h += '<div class="toi-desc">' + esc(it.desc) + '</div>';
    h += '<div class="toi-body">' + detailHtml(it) + '</div></div>';
    return h;
  }

  function tolHtml(cfg, labels) {
    return Object.keys(cfg).map(function (k) {
      return '<label class="f">' + esc(labels[k] || k) + '<input type="number" step="any" data-tol="' + esc(k) + '" value="' + esc(cfg[k]) + '"></label>';
    }).join('');
  }

  function flash(btn, msg) {
    try { var old = btn.textContent; btn.textContent = msg; setTimeout(function () { btn.textContent = old; }, 1200); } catch (e) {}
  }

  function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
        return;
      }
    } catch (e) {}
    fallbackCopy(text);
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    } catch (e) {}
  }

  function buildText(meta, insights) {
    meta = meta || {}; insights = insights || [];
    var L = [];
    L.push('【' + (meta.projectName || meta.title || '洞察报告') + '】');
    insights.forEach(function (it) {
      var tag = LEVELS[it.level] ? LEVELS[it.level].label : '提示';
      L.push('[' + tag + '] ' + it.title);
      if (it.desc) L.push('  ' + it.desc);
      var d = it.detail || {};
      (d.stats || []).forEach(function (s) { L.push('  - ' + s.label + ' ' + s.value); });
      (d.items || []).slice(0, 10).forEach(function (x) { L.push('  - ' + (x.name || x.term || '') + (x.value != null ? ' ' + x.value : '')); });
      (d.buckets || []).forEach(function (b) { L.push('  - ' + (b.range || '') + ' ' + b.count + ' 项（' + pctText(b.pct) + '）'); });
      (d.categories || []).forEach(function (b) { L.push('  - ' + (b.name || '') + ' ' + b.count + ' 项 ' + (b.total || '')); });
      (d.columns || []).forEach(function (b) { L.push('  - ' + b.name + '（' + (b.method || '') + '） ' + (b.affected == null ? '' : b.affected) + ' 格'); });
      if (it.suggestion) L.push('  建议：' + it.suggestion);
      L.push('');
    });
    L.push('—— ' + (meta.toolLabel || 'Toolion') + ' · ' + nowStr());
    return L.join('\n');
  }

  function drawLines(ctx, lines, y, lh, x, align) {
    ctx.textAlign = align || 'left';
    for (var i = 0; i < lines.length; i++) { ctx.fillText(lines[i], x, y + lh - 6); y += lh; }
    return y;
  }
  function colorOf(lv) { return LEVEL_COLOR[lv] || '#2563eb'; }

  function exportPng(meta, insights) {
    try {
      meta = meta || {}; insights = insights || [];
      var W = 800, PAD = 28, CW = W - PAD * 2;
      var cv = document.createElement('canvas'); cv.width = W; cv.height = 100;
      var ctx = cv.getContext('2d');
      var FAM = '"Microsoft YaHei","PingFang SC",system-ui,sans-serif';
      var F = {
        title: 'bold 20px ' + FAM,
        sub: '13px ' + FAM,
        it: 'bold 15px ' + FAM,
        ds: '13px ' + FAM,
        sg: '12px ' + FAM
      };
      function lines(text, font, maxW) {
        ctx.font = font;
        text = String(text == null ? '' : text);
        var out = [], cur = '';
        for (var i = 0; i < text.length; i++) {
          var t = cur + text[i];
          if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = text[i]; } else cur = t;
        }
        if (cur) out.push(cur);
        return out.length ? out : [''];
      }
      var LH = { title: 28, sub: 20, it: 24, ds: 20, sg: 19 };
      var blocks = [];
      blocks.push({ t: 'title', lines: lines(meta.projectName || meta.title || '洞察报告', F.title, CW) });
      var sub = (meta.toolLabel ? ('工具：' + meta.toolLabel + '　') : '') + '生成时间：' + nowStr();
      blocks.push({ t: 'sub', lines: lines(sub, F.sub, CW) });
      blocks.push({ t: 'gap', gap: 8 });
      insights.forEach(function (it) {
        var lv = LEVELS[it.level] ? it.level : 'info';
        blocks.push({ t: 'it', lv: lv, lines: lines('[' + LEVELS[lv].label + '] ' + it.title, F.it, CW - 10) });
        if (it.desc) blocks.push({ t: 'ds', lines: lines(it.desc, F.ds, CW - 10) });
        var d = it.detail || {};
        (d.stats || []).forEach(function (s) { blocks.push({ t: 'sg', lines: lines('\u00b7 ' + s.label + '：' + s.value, F.sg, CW - 20) }); });
        (d.items || []).forEach(function (x) { blocks.push({ t: 'sg', lines: lines('\u00b7 ' + (x.name || x.term || '') + '：' + (x.value != null ? x.value : ''), F.sg, CW - 20) }); });
        (d.buckets || []).forEach(function (b) { blocks.push({ t: 'sg', lines: lines('\u00b7 ' + (b.range || '') + '：' + b.count + ' 项（' + pctText(b.pct) + '）', F.sg, CW - 20) }); });
        (d.categories || []).forEach(function (b) { blocks.push({ t: 'sg', lines: lines('\u00b7 ' + (b.name || '') + '：' + b.count + ' 项 ' + (b.total || ''), F.sg, CW - 20) }); });
        (d.columns || []).forEach(function (b) { blocks.push({ t: 'sg', lines: lines('\u00b7 ' + b.name + '（' + (b.method || '') + '）：' + (b.affected == null ? '' : b.affected) + ' 格', F.sg, CW - 20) }); });
        if (it.suggestion) blocks.push({ t: 'sg', lines: lines('建议：' + it.suggestion, F.sg, CW - 20) });
        blocks.push({ t: 'gap', gap: 10 });
      });
      var H = PAD;
      blocks.forEach(function (b) {
        if (b.t === 'gap') H += b.gap;
        else H += b.lines.length * LH[b.t];
      });
      H += 46 + PAD;
      cv.height = H;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      var y = PAD;
      blocks.forEach(function (b) {
        if (b.t === 'gap') { y += b.gap; return; }
        if (b.t === 'title') { ctx.font = F.title; ctx.fillStyle = '#0f172a'; y = drawLines(ctx, b.lines, y, LH.title, W / 2, 'center'); return; }
        if (b.t === 'sub') { ctx.font = F.sub; ctx.fillStyle = '#64748b'; y = drawLines(ctx, b.lines, y, LH.sub, W / 2, 'center'); return; }
        if (b.t === 'it') { ctx.font = F.it; ctx.fillStyle = colorOf(b.lv); y = drawLines(ctx, b.lines, y, LH.it, PAD, 'left'); return; }
        if (b.t === 'ds') { ctx.font = F.ds; ctx.fillStyle = '#334155'; y = drawLines(ctx, b.lines, y, LH.ds, PAD + 10, 'left'); return; }
        ctx.font = F.sg; ctx.fillStyle = '#475569'; y = drawLines(ctx, b.lines, y, LH.sg, PAD + 20, 'left');
      });
      ctx.font = F.sub; ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'left';
      ctx.fillText('— Toolion 洞察报告（本地生成，不含原始数据）', PAD, H - 18);
      var a = document.createElement('a');
      a.href = cv.toDataURL('image/png');
      a.download = (meta.fileName || '洞察报告') + '-' + nowStr().replace(/[^\d]/g, '') + '.png';
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { try { console.warn('导出 PNG 失败', e); } catch (_) {} }
  }

  function printPdf(meta, insights) {
    try {
      meta = meta || {}; insights = insights || [];
      var old = document.getElementById('toi-print-root'); if (old) old.remove();
      var root = document.createElement('div'); root.id = 'toi-print-root';
      var h = '<h1 style="font-size:20px;margin:0 0 6px;">' + esc(meta.projectName || meta.title || '洞察报告') + '</h1>';
      h += '<div style="color:#666;font-size:12px;margin-bottom:14px;">' + (meta.toolLabel ? ('工具：' + esc(meta.toolLabel) + '　') : '') + '生成时间：' + esc(nowStr()) + '</div>';
      insights.forEach(function (it) {
        var lv = LEVELS[it.level] ? it.level : 'info';
        h += '<div style="border-left:4px solid ' + colorOf(lv) + ';padding:6px 10px;margin:10px 0;">';
        h += '<div style="font-weight:700;">' + esc(it.title) + '</div>';
        if (it.desc) h += '<div style="font-size:12px;color:#444;">' + esc(it.desc) + '</div>';
        var d = it.detail || {};
        (d.stats || []).forEach(function (s) { h += '<div style="font-size:12px;">' + esc(s.label) + '：' + esc(s.value) + '</div>'; });
        (d.items || []).forEach(function (x) { h += '<div style="font-size:12px;">\u00b7 ' + esc(x.name || x.term || '') + (x.value != null ? ('：' + esc(x.value)) : '') + '</div>'; });
        (d.buckets || []).forEach(function (b) { h += '<div style="font-size:12px;">\u00b7 ' + esc(b.range || '') + '：' + b.count + ' 项（' + pctText(b.pct) + '）</div>'; });
        (d.categories || []).forEach(function (b) { h += '<div style="font-size:12px;">\u00b7 ' + esc(b.name || '') + '：' + b.count + ' 项</div>'; });
        (d.columns || []).forEach(function (b) { h += '<div style="font-size:12px;">\u00b7 ' + esc(b.name) + '（' + esc(b.method || '') + '）：' + (b.affected == null ? '' : b.affected) + ' 格</div>'; });
        if (it.suggestion) h += '<div style="font-size:12px;color:#0b6;margin-top:4px;">建议：' + esc(it.suggestion) + '</div>';
        h += '</div>';
      });
      h += '<div style="color:#999;font-size:11px;margin-top:16px;">— Toolion 洞察报告（本地生成，不含原始数据）</div>';
      root.innerHTML = h;
      document.body.appendChild(root);
      document.body.classList.add('toi-printing');
      var done = function () { document.body.classList.remove('toi-printing'); if (root.parentNode) root.remove(); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      setTimeout(function () { window.print(); setTimeout(done, 800); }, 60);
    } catch (e) {}
  }

  function bind(areaEl, insights, meta, opts) {
    areaEl.querySelectorAll('.toi-ititle, .toi-caret').forEach(function (el) {
      el.addEventListener('click', function () {
        var item = el.closest('.toi-item'); if (!item) return;
        item.classList.toggle('open');
        var c = item.querySelector('.toi-caret');
        if (c) c.textContent = item.classList.contains('open') ? '\u25be' : '\u25b8';
      });
    });
    areaEl.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-act');
        if (act === 'copy') { copyText(buildText(meta, insights)); flash(b, '已复制'); }
        else if (act === 'png') exportPng(meta, insights);
        else if (act === 'pdf') printPdf(meta, insights);
        else if (act === 'tol') { var t = areaEl.querySelector('.toi-tol'); if (t) t.hidden = !t.hidden; }
      });
    });
    areaEl.querySelectorAll('[data-scroll]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = document.getElementById(b.getAttribute('data-scroll'));
        if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    if (opts.thresholds) {
      areaEl.querySelectorAll('[data-tol]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          if (typeof opts.onThresholds !== 'function') return;
          var v = parseFloat(inp.value); if (isNaN(v)) return;
          var cfg = {};
          Object.keys(opts.thresholds).forEach(function (k) { cfg[k] = opts.thresholds[k]; });
          cfg[inp.getAttribute('data-tol')] = v;
          opts.onThresholds(cfg);
        });
      });
    }
  }

  function render(areaEl, opts) {
    opts = opts || {}; injectCss();
    if (!areaEl) return [];
    var insights = (opts.insights || []).slice().sort(function (a, b) {
      var ra = RANK[a.level]; if (ra == null) ra = 9;
      var rb = RANK[b.level]; if (rb == null) rb = 9;
      return ra - rb;
    });
    if (!insights.length) { areaEl.hidden = true; areaEl.innerHTML = ''; return insights; }
    var meta = opts.meta || {};
    areaEl.hidden = false;
    var h = '<div class="toi-card"><div class="toi-head"><div class="toi-title">\ud83d\udcca ' + esc(meta.headerTitle || '洞察报告') + '</div><div class="toi-actions">' +
      '<button class="toi-btn" data-act="copy">复制结论</button>' +
      '<button class="toi-btn" data-act="png">导出 PNG</button>' +
      '<button class="toi-btn" data-act="pdf">导出 PDF</button>' +
      (opts.thresholds ? '<button class="toi-btn" data-act="tol">\u2699 阈值</button>' : '') +
      '</div></div>';
    if (meta.subtitle) h += '<div class="toi-empty" style="padding:8px 14px 0;">' + esc(meta.subtitle) + '</div>';
    h += '<div class="toi-list">' + insights.map(cardHtml).join('') + '</div>';
    if (opts.thresholds) h += '<div class="toi-tol" hidden>' + tolHtml(opts.thresholds, opts.thresholdLabels || {}) + '</div>';
    h += '</div>';
    areaEl.innerHTML = h;
    bind(areaEl, insights, meta, opts);
    return insights;
  }

  window.ToolionInsight = {
    version: '1.0.0',
    LEVELS: LEVELS,
    RANK: RANK,
    esc: esc,
    pctText: pctText,
    nowStr: nowStr,
    area: area,
    render: render,
    buildText: buildText,
    copyText: copyText,
    exportPng: exportPng,
    printPdf: printPdf
  };
})();
/* =========================================================================
 * Workspace 项目报告 v1.0.0
 * - 复用各步骤回传的 insights 字段，跨步骤提炼"项目报告"
 * - 纯前端、无网络；build() 为纯函数（传入 proj + 步骤结果），不抛异常
 * ========================================================================= */
(function () {
  'use strict';
  var TOI = window.ToolionInsight;
  if (!TOI) return;

  var RANK = { danger: 0, warning: 1, info: 2, success: 3 };

  function fmtDur(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return s + ' 秒';
    var m = Math.round(s / 60);
    if (m < 60) return m + ' 分钟';
    var h = Math.floor(m / 60), mm = m % 60;
    return h + ' 小时' + (mm ? (' ' + mm + ' 分钟') : '');
  }
  function worstLevel(list) {
    var best = null;
    list.forEach(function (x) { var r = RANK[x.level]; if (r == null) r = 9; if (best === null || r < best.r) best = { r: r, level: x.level }; });
    return best ? best.level : 'info';
  }

  function build(proj, dataStore, TOOLS) {
    var report = { insights: [], steps: [], completed: false, total: 0 };
    try {
      if (!proj || !proj.steps) return report;
      dataStore = dataStore || {}; TOOLS = TOOLS || {};
      var steps = proj.steps, total = steps.length;
      report.total = total;

      var done = 0, err = 0, running = 0, pending = 0;
      var summaries = [], allStepInsights = [], stepBlocks = [];
      var firstCreated = null, lastUpdated = null;

      steps.forEach(function (s, i) {
        if (s.status === 'done') done++;
        else if (s.status === 'error') err++;
        else if (s.status === 'running') running++;
        else pending++;

        var d = dataStore[proj.id + '|' + s.id];
        var r = (d && d.result) || null;
        if (r && r.summary) summaries.push(r.summary);
        var ins = (r && r.insights) || [];
        var toolName = (TOOLS[s.tool] || {}).name || s.tool;
        if (ins.length) allStepInsights = allStepInsights.concat(ins);
        stepBlocks.push({ index: i + 1, tool: s.tool, toolName: toolName, status: s.status, summary: (r && r.summary) || '', insights: ins });

        var c = s.createdAt || proj.createdAt || Date.now();
        var u = s.updatedAt || s.createdAt || c;
        if (firstCreated === null || c < firstCreated) firstCreated = c;
        if (lastUpdated === null || u > lastUpdated) lastUpdated = u;
      });

      report.completed = total > 0 && (done + err === total);
      report.steps = stepBlocks;

      // 关键结论：跨步骤洞察按严重度取前 5
      var sorted = allStepInsights.slice().sort(function (a, b) {
        var ra = RANK[a.level]; if (ra == null) ra = 9;
        var rb = RANK[b.level]; if (rb == null) rb = 9;
        return ra - rb;
      });
      report.keyInsights = sorted.slice(0, 5).map(function (it) { return { level: it.level, title: it.title, desc: it.desc || '' }; });
      report.overallSummary = summaries.join('；') || (report.completed ? '项目已完成' : '项目进行中');

      // project_summary
      report.insights.push({
        id: 'project_summary', level: report.completed ? 'success' : 'info',
        title: report.completed ? ('项目已完成（' + total + ' 步）') : ('项目进行中（已完成 ' + done + '/' + total + ' 步）'),
        desc: report.overallSummary,
        detail: {
          stats: [
            { label: '完成', value: done + ' 步', level: 'success' },
            { label: '出错', value: err + ' 步', level: err ? 'danger' : '' },
            { label: '未开始', value: pending + ' 步', level: pending ? 'warning' : '' }
          ]
        }
      });

      // project_key_insights
      if (report.keyInsights.length) {
        report.insights.push({
          id: 'project_key_insights', level: worstLevel(report.keyInsights),
          title: '关键结论（Top ' + report.keyInsights.length + '）',
          desc: '汇总各步骤最重要的问题与结论',
          detail: { items: report.keyInsights.map(function (k) { return { name: k.title, value: '' }; }) }
        });
      }

      // project_blockers
      if (err > 0) {
        report.insights.push({
          id: 'project_blockers', level: 'danger',
          title: err + ' 个步骤出错，需重跑',
          desc: stepBlocks.filter(function (b) { return b.status === 'error'; }).map(function (b) { return '步骤' + b.index + '·' + b.toolName; }).join('、'),
          suggestion: '请在出错步骤点「重跑」，或补全输入数据后重试'
        });
      }

      // project_chain_alert：上游已 done 但某步仍未执行
      var firstPending = -1, sawDone = false;
      steps.forEach(function (s, i) {
        if (s.status === 'done') sawDone = true;
        if (firstPending < 0 && sawDone && s.status !== 'done' && s.status !== 'error') firstPending = i;
      });
      if (firstPending >= 0) {
        var ps = steps[firstPending];
        report.insights.push({
          id: 'project_chain_alert', level: 'warning',
          title: '步骤 ' + (firstPending + 1) + ' 未执行，建议完成',
          desc: (TOOLS[ps.tool] || {}).name || ps.tool,
          suggestion: '完整跑完流程后再导出，结论更完整'
        });
      }

      // project_time_summary
      if (total) {
        var dur = Math.max(0, (lastUpdated || Date.now()) - (firstCreated || Date.now()));
        report.insights.push({
          id: 'project_time_summary', level: 'info',
          title: '总耗时 ' + fmtDur(dur),
          desc: '平均每步 ' + fmtDur(total ? dur / total : 0)
        });
      }
    } catch (e) { /* 纯函数不抛异常 */ }
    return report;
  }

  function render(proj, dataStore, TOOLS) {
    try {
      var anchor = document.getElementById('step-list');
      var el = TOI.area(anchor, 'ws-project-report');
      var hasAnyResult = proj && proj.steps && proj.steps.some(function (s) {
        var d = dataStore[proj.id + '|' + s.id]; return d && d.result;
      });
      if (!proj || !proj.steps || !proj.steps.length || !hasAnyResult) { el.hidden = true; el.innerHTML = ''; return null; }

      var rep = build(proj, dataStore, TOOLS);
      var done = rep.steps.filter(function (b) { return b.status === 'done'; }).length;
      var err = rep.steps.filter(function (b) { return b.status === 'error'; }).length;
      var subtitle = proj.name + ' · ' + rep.total + ' 个步骤，' + done + ' 个完成' + (err ? ('，' + err + ' 个出错') : '');

      var insights = rep.insights.slice();
      // 各步骤洞察（可折叠）
      rep.steps.forEach(function (b) {
        if (!b.insights.length) return;
        insights.push({
          id: 'step_' + b.index, level: worstLevel(b.insights),
          title: '步骤 ' + b.index + '·' + b.toolName + '：' + b.insights.length + ' 条洞察',
          desc: b.summary || '',
          detail: { items: b.insights.map(function (it) { return { name: it.title, value: it.desc || '' }; }) }
        });
      });

      TOI.render(el, {
        insights: insights,
        meta: { headerTitle: '项目报告', subtitle: subtitle, toolLabel: '工作区', projectName: proj.name, fileName: '项目报告' }
      });
      return rep;
    } catch (e) { return null; }
  }

  window.ToolionProjectReport = {
    version: '1.0.0',
    build: build,
    render: render
  };
})();
