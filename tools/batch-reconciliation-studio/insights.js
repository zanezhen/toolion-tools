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
 * Reconciliation Studio 洞察层 v1.0.0
 * - 纯输出层：只从 state.result 提炼结论，不改 reconcile 引擎
 * - generate(result) 为纯函数，含确定性差异归因，不依赖 DOM、不抛异常
 * ========================================================================= */
(function () {
  'use strict';
  var TOI = window.ToolionInsight;
  if (!TOI) return;

  var TOOL_LABEL = '账单自动对账';
  var FIELD_LABEL = {
    netReceived: '实收', txAmount: '交易额', refund: '退款', freightIns: '运费险',
    commission: '佣金', serviceFee: '服务费', settleAmount: '结算金额'
  };
  function fl(k) { return FIELD_LABEL[k] || k; }
  function yuan(cents) { return (Number(cents || 0) / 100).toFixed(2); }

  // 确定性差异归因（与文档 4.3 一致，不含随机/启发式）
  function classify(d) {
    var ad = Math.abs(d.primaryDiff || 0);
    if (ad < 5) return '手续费差异';
    if (d.dayTag) return '跨期';
    if (ad >= 100 && ad % 100 === 0) return '单位差异';
    var ds = d.diffs || [];
    for (var i = 0; i < ds.length; i++) { if (ds[i].field === 'freightIns' && ds[i].diff !== 0) return '运费险差异'; }
    return '无法归因';
  }

  function generate(result) {
    var out = [];
    try {
      result = result || {};
      var matched = result.matched || [], diff = result.diff || [];
      var leftOnly = result.leftOnly || [], rightOnly = result.rightOnly || [], crossPeriod = result.crossPeriod || [];
      var total = Number(result.total || 0);
      var matchedCount = Number(result.matchedCount != null ? result.matchedCount : (matched.length + diff.length));
      var rate = Number(result.matchRate || 0);
      var single = leftOnly.length + rightOnly.length;

      // 规则 1：rec_match_rate（必出）
      var level = rate >= 95 ? 'success' : (rate >= 90 ? 'info' : 'danger');
      out.push({
        id: 'rec_match_rate', tool: 'reconciliation-studio', level: level,
        title: '匹配率 ' + rate.toFixed(1) + '%',
        desc: total + ' 笔中 ' + matchedCount + ' 笔成功配对，' + (diff.length + single) + ' 笔异常',
        detail: {
          stats: [
            { label: '匹配成功', value: matchedCount + ' 笔', level: 'success' },
            { label: '金额不符', value: diff.length + ' 笔', level: diff.length ? 'danger' : '' },
            { label: '平台单边', value: leftOnly.length + ' 笔', level: leftOnly.length ? 'warning' : '' },
            { label: 'ERP 单边', value: rightOnly.length + ' 笔', level: rightOnly.length ? 'warning' : '' }
          ]
        }
      });

      // 规则 2：rec_diff_alert（diff.length > 0）
      if (diff.length) {
        var sorted = diff.slice().sort(function (a, b) { return Math.abs(b.primaryDiff) - Math.abs(a.primaryDiff); });
        var maxAbs = Math.abs(sorted[0].primaryDiff || 0);
        out.push({
          id: 'rec_diff_alert', tool: 'reconciliation-studio', level: 'danger',
          title: diff.length + ' 笔金额不符',
          desc: '合计差额 ¥' + yuan(result.diffTotal || 0) + '，最大单笔 ¥' + yuan(maxAbs),
          detail: {
            items: sorted.slice(0, 20).map(function (d) {
              return { name: d.key || '(无订单号)', value: '¥' + yuan(Math.abs(d.primaryDiff)), highlight: Math.abs(d.primaryDiff) === maxAbs };
            })
          },
          suggestion: '建议优先核对差额最大的订单，确认是否为退款/手续费/跨期结算导致',
          actions: [{ type: 'scroll_to', target: 'result-vt', label: '查看差异明细' }]
        });
      }

      // 规则 3：rec_diff_category（diff.length >= 3，自动归因）
      if (diff.length >= 3) {
        var cats = {};
        diff.forEach(function (d) {
          var c = classify(d);
          cats[c] = cats[c] || { name: c, count: 0, total: 0 };
          cats[c].count++;
          cats[c].total += Math.abs(d.primaryDiff || 0);
        });
        var catList = Object.keys(cats).map(function (k) { return cats[k]; }).sort(function (a, b) { return b.count - a.count; });
        var top = catList[0];
        out.push({
          id: 'rec_diff_category', tool: 'reconciliation-studio', level: 'warning',
          title: '差异集中在「' + top.name + '」类',
          desc: diff.length + ' 笔差异中 ' + top.count + ' 笔与' + top.name + '相关，合计 ¥' + yuan(top.total),
          detail: {
            categories: catList.map(function (c) { return { name: c.name, count: c.count, total: '¥' + yuan(c.total), pct: c.count / diff.length }; })
          },
          suggestion: top.name === '手续费差异'
            ? '手续费差异可能是支付渠道费率变化导致，建议核对账单明细'
            : '建议按类别逐一核对差异票据，确认归因是否准确'
        });
      }

      // 规则 4：rec_left_only
      if (leftOnly.length) {
        out.push({
          id: 'rec_left_only', tool: 'reconciliation-studio', level: 'warning',
          title: '平台单边 ' + leftOnly.length + ' 笔，可能 ERP 漏单',
          desc: '平台侧合计 ¥' + yuan(result.leftSingleAmt || 0),
          suggestion: '核对 ERP 是否漏记订单，或确认成交未同步至 ERP'
        });
      }

      // 规则 5：rec_right_only
      if (rightOnly.length) {
        out.push({
          id: 'rec_right_only', tool: 'reconciliation-studio', level: 'warning',
          title: 'ERP 单边 ' + rightOnly.length + ' 笔，可能跨月未结算',
          desc: 'ERP 侧合计 ¥' + yuan(result.rightSingleAmt || 0),
          suggestion: '核对是否跨月未结算，或平台账单尚未出账'
        });
      }

      // 规则 6：rec_day_tag
      var dayTagCount = crossPeriod.length || diff.filter(function (d) { return d.dayTag; }).length;
      if (dayTagCount > 0) {
        out.push({
          id: 'rec_day_tag', tool: 'reconciliation-studio', level: 'info',
          title: '有 ' + dayTagCount + ' 笔跨期匹配',
          desc: '订单时间与结算时间跨度超过设置的天数容差',
          suggestion: '跨期差异通常由账期错位导致，建议结合账期规则复核'
        });
      }

      // 规则 7：rec_suggestion_tolerance（大量小额差异）
      var small = diff.filter(function (d) { return Math.abs(d.primaryDiff || 0) <= 5; });
      if (diff.length && small.length >= 3 && small.length >= diff.length * 0.5) {
        out.push({
          id: 'rec_suggestion_tolerance', tool: 'reconciliation-studio', level: 'info',
          title: '建议调整容差至 0.05 元',
          desc: '当前 ' + diff.length + ' 笔差异中 ' + small.length + ' 笔差额 ≤ 0.05 元，调整容差后可消除大部分差异',
          suggestion: '调整后需人工复核一次，确认差异确实来自手续费等合理原因'
        });
      }
    } catch (e) { /* 纯函数不抛异常 */ }
    return out;
  }

  function render(result) {
    try {
      var list = generate(result);
      var anchor = document.getElementById('tabs');
      var el = TOI.area(anchor, 'recon-insight-area');
      TOI.render(el, {
        insights: list,
        meta: { headerTitle: '洞察报告', toolLabel: TOOL_LABEL, projectName: '账单自动对账', fileName: '对账洞察' }
      });
      return list;
    } catch (e) { return []; }
  }

  window.ReconciliationInsights = {
    version: '1.0.0',
    tool: 'reconciliation-studio',
    generate: generate,
    render: render
  };
})();
