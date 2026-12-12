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
 * Profit Studio 洞察层 v1.0.0
 * - 纯输出层：只从 state.batch.result 提炼结论，不改任何引擎函数
 * - generate(result, rule, thresholds) 为纯函数，不依赖 DOM、不抛异常
 * ========================================================================= */
(function () {
  'use strict';
  var TOI = window.ToolionInsight;
  if (!TOI) return;

  var TOOL_LABEL = '利润批量测算';
  var DEFAULT_THRESHOLDS = {
    topSkuMinCount: 3,
    distributionMinCount: 10,
    lowMarginThreshold: 0.10,
    topMarginThreshold: 0.30
  };
  var TH_LABELS = {
    topSkuMinCount: 'Top SKU 最少条数',
    distributionMinCount: '分布分析最少条数',
    lowMarginThreshold: '低净利率阈值(0-1)',
    topMarginThreshold: '高净利率阈值(0-1)'
  };
  var LS_KEY = 'toolion.profit.insight.thresholds';

  function yuan(cents) { return (Number(cents || 0) / 100).toFixed(2); }
  function pct(v) { return v == null || isNaN(v) ? '—' : (Number(v) * 100).toFixed(1) + '%'; }
  function avg(arr, f) { if (!arr.length) return 0; var s = 0; for (var i = 0; i < arr.length; i++) s += (f(arr[i]) || 0); return s / arr.length; }

  function merged(t) {
    var o = {}; for (var k in DEFAULT_THRESHOLDS) o[k] = DEFAULT_THRESHOLDS[k];
    if (t) { for (var k2 in o) { if (t[k2] != null && !isNaN(Number(t[k2]))) o[k2] = Number(t[k2]); } }
    return o;
  }
  function loadTh() { var t = {}; try { var s = localStorage.getItem(LS_KEY); if (s) t = JSON.parse(s) || {}; } catch (e) {} return merged(t); }
  function saveTh(t) { try { localStorage.setItem(LS_KEY, JSON.stringify(t)); } catch (e) {} }

  function generate(result, rule, th) {
    var out = [];
    try {
      result = result || {};
      var rows = Array.isArray(result.rows) ? result.rows : [];
      th = merged(th);

      var okRows = rows.filter(function (r) { return r && !r.bad && !r.tailPending && r.net != null; });
      var ok = (result.ok != null) ? Number(result.ok) : okRows.length;
      var lossRows = okRows.filter(function (r) { return r.net < 0; });
      var loss = (result.loss != null) ? Number(result.loss) : lossRows.length;
      var badRows = rows.filter(function (r) { return r && r.bad; });
      var bad = (result.bad != null) ? Number(result.bad) : badRows.length;
      var tailRows = rows.filter(function (r) { return r && r.tailPending; });

      // 规则 1：profit_overview（总有成功行）
      if (ok > 0 && okRows.length > 0) {
        var avgNet = avg(okRows, function (r) { return r.net; });
        var avgNM = avg(okRows, function (r) { return r.netMargin; });
        var avgGM = avg(okRows, function (r) { return r.grossMargin; });
        var avgRoi = avg(okRows, function (r) { return r.roi; });
        out.push({
          id: 'profit_overview', tool: 'profit-studio', level: 'success',
          title: '平均净利率 ' + pct(avgNM),
          desc: ok + ' 个 SKU 平均净利 ¥' + yuan(avgNet) + '，平均毛利率 ' + pct(avgGM),
          detail: {
            stats: [
              { label: '平均净利', value: '¥' + yuan(avgNet) },
              { label: '平均净利率', value: pct(avgNM) },
              { label: '平均毛利率', value: pct(avgGM) },
              { label: '平均 ROI', value: pct(avgRoi) }
            ]
          }
        });
      }

      // 规则 2：profit_loss_alert（loss > 0）
      if (loss > 0) {
        var sortedLoss = lossRows.slice().sort(function (a, b) { return a.net - b.net; });
        var totalLoss = 0, minNet = 0;
        lossRows.forEach(function (r) { totalLoss += Math.abs(r.net); if (r.net < minNet) minNet = r.net; });
        var items = sortedLoss.slice(0, 20).map(function (r) {
          return { name: r.name || '', value: '-¥' + yuan(Math.abs(r.net)), highlight: (r.net === minNet) };
        });
        out.push({
          id: 'profit_loss_alert', tool: 'profit-studio', level: 'danger',
          title: '发现 ' + loss + ' 个亏损 SKU',
          desc: '共亏损 ¥' + yuan(totalLoss) + '，最大单笔亏损 ¥' + yuan(Math.abs(minNet)),
          detail: { items: items },
          suggestion: '建议优先调整这 ' + loss + ' 个 SKU 的定价或成本结构，使净利转正',
          actions: [{ type: 'scroll_to', target: 'batch-vt', label: '查看亏损 SKU' }]
        });
      }

      // 规则 8：profit_negative_everywhere（ok > 0 && loss === ok）
      if (ok > 0 && loss >= ok) {
        out.push({
          id: 'profit_negative_everywhere', tool: 'profit-studio', level: 'danger',
          title: '所有 SKU 均亏损',
          desc: ok + ' 个有效 SKU 全部亏损，当前规则下无利可图',
          suggestion: '建议重新核算采购成本、运费与平台费率，或整体上调售价'
        });
      }

      // 规则 5：profit_low_margin（存在 0 <= netMargin < 阈值）
      var lowTh = th.lowMarginThreshold;
      var lowRows = okRows.filter(function (r) { return r.netMargin != null && r.netMargin >= 0 && r.netMargin < lowTh; });
      if (lowRows.length) {
        out.push({
          id: 'profit_low_margin', tool: 'profit-studio', level: 'warning',
          title: lowRows.length + ' 个 SKU 净利率低于 ' + (lowTh * 100) + '%',
          desc: '这些 SKU 净利率介于 0 与 ' + (lowTh * 100) + '% 之间，接近盈亏平衡',
          detail: { items: lowRows.slice(0, 20).map(function (r) { return { name: r.name || '', value: '净利率 ' + pct(r.netMargin) }; }) },
          suggestion: '建议调价或降低成本，把净利率提升到 ' + (lowTh * 100) + '% 以上'
        });
      }

      // 规则 6：profit_data_incomplete（bad > 0）
      if (bad > 0) {
        var names = badRows.slice(0, 5).map(function (r) { return r.name || ''; }).filter(Boolean).join('、');
        out.push({
          id: 'profit_data_incomplete', tool: 'profit-studio', level: 'warning',
          title: bad + ' 行数据不全未计算',
          desc: names ? ('涉及：' + names + (badRows.length > 5 ? ' 等' : '')) : '存在缺少售价/成本的 SKU 行',
          suggestion: '补全售价、采购成本、重量字段后重跑'
        });
      }

      // 规则 7：profit_tail_pending（存在 tailPending）
      if (tailRows.length) {
        out.push({
          id: 'profit_tail_pending', tool: 'profit-studio', level: 'warning',
          title: '部分 SKU 运费未匹配',
          desc: tailRows.length + ' 个 SKU 未匹配到运费模板，净利暂无法计算',
          detail: { items: tailRows.slice(0, 20).map(function (r) { return { name: r.name || '', value: '运费待确认' }; }) },
          suggestion: '检查运费模板覆盖，或为该收货地区补充运费规则'
        });
      }

      // 规则 3：profit_top_skus（ok >= topSkuMinCount）
      var topMin = th.topSkuMinCount;
      if (okRows.length >= topMin) {
        var top = okRows.slice().sort(function (a, b) { return (b.netMargin || 0) - (a.netMargin || 0); }).slice(0, topMin);
        var minTop = top[top.length - 1].netMargin;
        out.push({
          id: 'profit_top_skus', tool: 'profit-studio', level: 'info',
          title: 'Top ' + top.length + ' 高利润 SKU',
          desc: '净利率最高的 ' + top.length + ' 个 SKU 均超过 ' + pct(minTop),
          detail: {
            items: top.map(function (r, i) {
              return { name: r.name || '', value: '净利率 ' + pct(r.netMargin) + ' · 净利 ¥' + yuan(r.net), rank: i + 1 };
            })
          },
          suggestion: '可作为店铺主推款，建议加大推广投入'
        });
      }

      // 规则 4：profit_distribution（ok >= distributionMinCount）
      var distMin = th.distributionMinCount;
      if (okRows.length >= distMin) {
        var buckets = [
          { range: '< 0%', level: 'danger', test: function (v) { return v < 0; } },
          { range: '0-10%', level: 'warning', test: function (v) { return v >= 0 && v < 0.10; } },
          { range: '10-30%', level: 'success', test: function (v) { return v >= 0.10 && v < 0.30; } },
          { range: '> 30%', level: 'success', test: function (v) { return v >= 0.30; } }
        ];
        var total = okRows.length, topBucket = null;
        buckets.forEach(function (b) {
          b.count = okRows.filter(function (r) { return b.test(r.netMargin || 0); }).length;
          b.pct = b.count / total;
          if (!topBucket || b.count > topBucket.count) topBucket = b;
        });
        out.push({
          id: 'profit_distribution', tool: 'profit-studio', level: 'info',
          title: '净利率分布',
          desc: Math.round(topBucket.pct * 100) + '% 的 SKU 净利率位于「' + topBucket.range + '」区间（共 ' + total + ' 个成功 SKU）',
          detail: { buckets: buckets.map(function (b) { return { range: b.range, count: b.count, pct: b.pct, level: b.level }; }) }
        });
      }
    } catch (e) { /* 纯函数不抛异常 */ }
    return out;
  }

  var currentTh = loadTh();

  function render(result, rule) {
    try {
      var list = generate(result, rule, currentTh);
      var anchor = document.getElementById('batch-vt');
      var el = TOI.area(anchor, 'profit-insight-area');
      TOI.render(el, {
        insights: list,
        meta: { headerTitle: '洞察报告', toolLabel: TOOL_LABEL, projectName: '利润批量测算', fileName: '利润洞察' },
        thresholds: currentTh,
        thresholdLabels: TH_LABELS,
        onThresholds: function (cfg) { currentTh = merged(cfg); saveTh(currentTh); render(result, rule); }
      });
      return list;
    } catch (e) { return []; }
  }

  window.ProfitInsights = {
    version: '1.0.0',
    tool: 'profit-studio',
    defaults: DEFAULT_THRESHOLDS,
    generate: generate,
    render: render,
    getThresholds: function () { return currentTh; },
    setThresholds: function (t) { currentTh = merged(t); saveTh(currentTh); return currentTh; }
  };
})();
