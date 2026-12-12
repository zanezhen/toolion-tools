/*!
 * Toolion 分享卡片 · Canvas 渲染引擎 v1.0.0
 * 纯本地渲染：零依赖、零网络请求、零追踪。
 * 只把洞察数组「呈现」为一张 PNG，不新增任何洞察规则，不读取原始数据。
 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.ToolionShareCard) return;

  var W = 750;          // 逻辑宽度
  var SCALE = 2;        // 2x 输出（导出 1500px 宽）
  var PAD = 32;
  var HEADER_H = 96;
  var KPI_H = 96;
  var STATS_H = 64;
  var WATERMARK_H = 40;
  var MAX_H = 1200;
  var MIN_H = 400;

  var FAM = '-apple-system,"PingFang SC","Microsoft YaHei",system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  var LIGHT = { bg: '#ffffff', card: '#f8fafc', text: '#0f172a', muted: '#64748b', border: '#e2e8f0', track: '#e2e8f0' };
  var DARK  = { bg: '#0f172a', card: '#1e293b', text: '#f8fafc', muted: '#94a3b8', border: '#334155', track: '#334155' };
  var LEVEL_LIGHT = { danger: '#dc2626', warning: '#d97706', info: '#2563eb', success: '#16a34a' };
  var LEVEL_DARK  = { danger: '#f87171', warning: '#fbbf24', info: '#60a5fa', success: '#4ade80' };

  function FONT(weight, size) { return (weight ? weight + ' ' : '') + size + 'px ' + FAM; }
  function pal(theme) { return theme === 'light' ? LIGHT : DARK; }
  function lvColor(level, theme) {
    var m = theme === 'light' ? LEVEL_LIGHT : LEVEL_DARK;
    return m[level] || m.info;
  }

  var mcv = document.createElement('canvas');
  var mctx = mcv.getContext('2d');

  function roundRect(ctx, x, y, w, h, r) {
    if (h < 2 * r) r = h / 2;
    if (w < 2 * r) r = w / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function line(ctx, x1, y, x2, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x1, y + 0.5); ctx.lineTo(x2, y + 0.5); ctx.stroke();
  }
  function fitText(ctx, text, maxW, font) {
    text = String(text == null ? '' : text);
    ctx.font = font;
    if (ctx.measureText(text).width <= maxW) return text;
    var t = text;
    while (t.length && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  function wrap(ctx, text, font, maxW, maxLines) {
    ctx.font = font;
    text = String(text == null ? '' : text);
    var lines = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var t = cur + text[i];
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = text[i]; }
      else cur = t;
    }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (last.length && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
    return lines.length ? lines : [''];
  }

  // 数值提取
  function nthNumber(text, n) {
    var re = /¥?\s*-?[\d,]+(?:\.\d+)?\s*%?/g, m, i = 0;
    text = String(text == null ? '' : text);
    while ((m = re.exec(text))) { i++; if (i === (n || 1)) return m[0].replace(/\s+/g, ''); }
    return '';
  }
  function digitsOnly(text) {
    var m = String(text == null ? '' : text).match(/-?[\d,]+(?:\.\d+)?/);
    return m ? m[0].replace(/,/g, '') : '';
  }

  function findInsight(insights, id) {
    for (var i = 0; i < insights.length; i++) {
      if (insights[i] && insights[i].id === id) return insights[i];
    }
    return null;
  }

  // 客户名脱敏：对洞察对象做深拷贝并替换文本（默认开启，用户可关闭）
  function maskInsights(ins, on) {
    if (!on) return ins;
    var mf = (window.ToolionShareText && window.ToolionShareText.maskClientNames) || function (s) { return s; };
    function dm(v) {
      if (typeof v === 'string') return mf(v);
      if (Array.isArray(v)) return v.map(dm);
      if (v && typeof v === 'object') { var o = {}; for (var k in v) o[k] = dm(v[k]); return o; }
      return v;
    }
    return dm(ins);
  }

  function resolveKpi(kpi, insights, theme) {
    var ins = findInsight(insights, kpi.insight);
    var val = '', color = null;
    if (kpi.from === 'count') {
      if (ins) { var n = digitsOnly(ins.title); val = (n || '0') + (kpi.unit || ''); }
      else val = (kpi.fallback != null ? kpi.fallback : ('0' + (kpi.unit || '')));
    } else if (kpi.from === 'stats') {
      var st = (ins && ins.detail && ins.detail.stats) || [];
      for (var i = 0; i < st.length; i++) {
        if (st[i].label === kpi.key) { val = st[i].value; color = st[i].level || null; break; }
      }
    } else if (kpi.from === 'desc') {
      val = ins ? nthNumber(ins.desc, kpi.nth || 1) : '';
    } else {
      val = ins ? nthNumber(ins.title, kpi.nth || 1) : '';
    }
    if (val && kpi.unit && !/[%\u4e00-\u9fa5]\s*$/.test(val)) val = val + kpi.unit;
    return { label: kpi.label, value: val || '—', color: color ? lvColor(color, theme) : null };
  }

  function resolveStatsRow(id, insights, theme) {
    var ins = findInsight(insights, id);
    var st = (ins && ins.detail && ins.detail.stats) || [];
    return st.map(function (s) {
      return { label: s.label, value: String(s.value == null ? '' : s.value), color: s.level ? lvColor(s.level, theme) : null };
    });
  }

  function buildSections(insights, tpl, mode) {
    var out = [];
    (tpl.sections || []).forEach(function (sec) {
      if (mode === 'compact' && sec.prio > 1) return;
      var ins = findInsight(insights, sec.id);
      if (!ins) return;
      out.push({ insight: ins, kind: sec.kind, max: sec.max || 5 });
    });
    if (mode === 'compact') out = out.slice(0, 3);
    return out;
  }

  // 无模板时的兜底：按 level 排序取前若干条
  function defaultSections(insights) {
    var rank = { danger: 0, warning: 1, info: 2, success: 3 };
    return insights.slice().sort(function (a, b) {
      return (rank[a.level] == null ? 9 : rank[a.level]) - (rank[b.level] == null ? 9 : rank[b.level]);
    }).slice(0, 4).map(function (ins) {
      var d = ins.detail || {};
      var kind = (d.buckets && d.buckets.length) ? 'buckets'
        : (d.categories && d.categories.length) ? 'categories'
        : (d.items && d.items.length) ? 'items'
        : (d.columns && d.columns.length) ? 'columns' : 'text';
      return { insight: ins, kind: kind, max: 4 };
    });
  }

  function itemParts(it) {
    it = it || {};
    var name = it.name || it.term || '';
    if (it.term) name = '「' + name + '」';
    if (it.rank) name = it.rank + '. ' + name;
    var meta = [];
    if (it.field) meta.push(it.field);
    if (it.rowLabel) meta.push(it.rowLabel);
    var left = name + (meta.length ? '  ' + meta.join(' · ') : '');
    var right = it.value != null ? String(it.value) : (it.count != null ? String(it.count) : '');
    return { left: left, right: right, hl: !!it.highlight };
  }

  function toBars(kind, d) {
    if (kind === 'buckets') {
      return (d.buckets || []).map(function (b) {
        return { label: b.range || b.name || '', count: b.count, pct: b.pct, level: b.level || 'info' };
      });
    }
    var cats = d.categories || [], total = 0;
    cats.forEach(function (c) { total += (c.count || 0); });
    return cats.map(function (c) {
      return { label: c.name || '', count: c.count, pct: (c.pct != null ? c.pct : (total ? c.count / total : 0)), level: 'info', extra: c.total };
    });
  }

  function sectionHeight(sec) {
    var h = 34;
    var ins = sec.insight;
    if (ins.desc) {
      var dl = wrap(mctx, ins.desc, FONT(400, 13), W - PAD * 2 - 40, 3);
      h += dl.length * 20 + 6;
    }
    var d = ins.detail || {};
    if (sec.kind === 'items') h += Math.min((d.items || []).length, sec.max) * 22 + 6;
    else if (sec.kind === 'buckets') h += (d.buckets || []).length * 26 + 8;
    else if (sec.kind === 'categories') h += (d.categories || []).length * 26 + 8;
    else if (sec.kind === 'columns') h += Math.min((d.columns || []).length, 6) * 24 + 6;
    return h + 12;
  }

  function buildCardTitle(tpl, meta, now) {
    var sfx = (tpl && tpl.titleSuffix) || (meta && meta.fileName) || '洞察报告';
    return now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + sfx;
  }
  function fmtTime(d) {
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function drawBackground(ctx, w, h, P) { ctx.fillStyle = P.bg; ctx.fillRect(0, 0, w, h); }

  function drawHeader(ctx, tpl, meta, now, P) {
    var toolLabel = (tpl && tpl.toolLabel) || (meta && meta.toolLabel) || 'Toolion 洞察报告';
    var title = buildCardTitle(tpl, meta, now);
    ctx.textAlign = 'left';
    ctx.font = FONT(600, 16); ctx.fillStyle = P.text;
    ctx.fillText(fitText(ctx, toolLabel, W - PAD * 2, FONT(600, 16)), PAD, 34);
    ctx.font = FONT(700, 24); ctx.fillStyle = P.text;
    ctx.fillText(fitText(ctx, title, W - PAD * 2, FONT(700, 24)), PAD, 66);
    ctx.font = FONT(400, 12); ctx.fillStyle = P.muted;
    ctx.fillText(fmtTime(now) + ' 生成', PAD, 88);
    line(ctx, PAD, HEADER_H - 4, W - PAD, P.border);
  }

  function drawKPIs(ctx, kpis, top, P) {
    var n = kpis.length, gap = 16, avail = W - PAD * 2;
    if (n === 1) {
      var k0 = kpis[0];
      roundRect(ctx, PAD, top, avail, KPI_H, 12); ctx.fillStyle = P.card; ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = FONT(500, 14); ctx.fillStyle = P.muted;
      ctx.fillText(k0.label, W / 2, top + 32);
      ctx.font = FONT(700, 40); ctx.fillStyle = k0.color || P.text;
      ctx.fillText(fitText(ctx, k0.value, avail - 40, FONT(700, 40)), W / 2, top + 76);
      ctx.textAlign = 'left';
      return;
    }
    var colW = (avail - gap * (n - 1)) / n;
    kpis.forEach(function (k, i) {
      var x = PAD + i * (colW + gap);
      roundRect(ctx, x, top, colW, KPI_H, 12); ctx.fillStyle = P.card; ctx.fill();
      ctx.font = FONT(500, 13); ctx.fillStyle = P.muted;
      ctx.fillText(fitText(ctx, k.label, colW - 32, FONT(500, 13)), x + 16, top + 30);
      ctx.font = FONT(700, 28); ctx.fillStyle = k.color || P.text;
      ctx.fillText(fitText(ctx, k.value, colW - 32, FONT(700, 28)), x + 16, top + 66);
    });
  }

  function drawStatsRow(ctx, stats, top, P) {
    var n = stats.length, gap = 12, avail = W - PAD * 2;
    var colW = (avail - gap * (n - 1)) / n;
    stats.forEach(function (s, i) {
      var x = PAD + i * (colW + gap);
      roundRect(ctx, x, top, colW, STATS_H, 10); ctx.fillStyle = P.card; ctx.fill();
      ctx.font = FONT(500, 12); ctx.fillStyle = P.muted;
      ctx.fillText(fitText(ctx, s.label, colW - 24, FONT(500, 12)), x + 12, top + 24);
      ctx.font = FONT(700, 17); ctx.fillStyle = s.color || P.text;
      ctx.fillText(fitText(ctx, s.value, colW - 24, FONT(700, 17)), x + 12, top + 50);
    });
  }

  function drawBars(ctx, y, bars, theme, P) {
    var x = PAD + 8, trackW = W - PAD * 2 - 190;
    bars.forEach(function (b, i) {
      var by = y + i * 26 + 4;
      roundRect(ctx, x, by, trackW, 10, 5); ctx.fillStyle = P.track; ctx.fill();
      var fw = Math.max(6, trackW * Math.max(0, Math.min(1, b.pct || 0)));
      ctx.save();
      roundRect(ctx, x, by, fw, 10, 5); ctx.clip();
      ctx.fillStyle = lvColor(b.level, theme); ctx.fillRect(x, by, fw, 10);
      ctx.restore();
      ctx.font = FONT(500, 13); ctx.fillStyle = P.text;
      var pctTxt = Math.round((b.pct || 0) * 100) + '%';
      ctx.fillText(pctTxt + '  ' + b.label + (b.extra ? ' ' + b.extra : ''), x + trackW + 12, by + 10);
    });
  }

  function drawSection(ctx, s, y, theme, P) {
    var ins = s.insight, d = ins.detail || {};
    var x = PAD, w = W - PAD * 2;
    var col = lvColor(ins.level, theme);
    ctx.fillStyle = col; roundRect(ctx, x, y + 4, 4, Math.max(8, sectionHeight(s) - 20), 2); ctx.fill();
    var tx = x + 20, tw = w - 40, cy = y + 6;
    ctx.textAlign = 'left';
    ctx.font = FONT(700, 16); ctx.fillStyle = P.text;
    ctx.fillText(fitText(ctx, ins.title, tw, FONT(700, 16)), tx, cy + 16);
    cy += 30;
    if (ins.desc) {
      var dl = wrap(ctx, ins.desc, FONT(400, 13), tw, 3);
      ctx.font = FONT(400, 13); ctx.fillStyle = P.muted;
      dl.forEach(function (ln, i) { ctx.fillText(ln, tx, cy + 14 + i * 20); });
      cy += dl.length * 20 + 6;
    }
    if (s.kind === 'items') {
      (d.items || []).slice(0, s.max).forEach(function (it) {
        var t = itemParts(it);
        ctx.font = FONT(400, 13); ctx.fillStyle = t.hl ? lvColor('danger', theme) : P.muted;
        ctx.fillText(fitText(ctx, '• ' + t.left, tw - 150, FONT(400, 13)), tx + 8, cy + 14);
        if (t.right) { ctx.textAlign = 'right'; ctx.fillText(t.right, x + w - 20, cy + 14); ctx.textAlign = 'left'; }
        cy += 22;
      });
    } else if (s.kind === 'buckets' || s.kind === 'categories') {
      drawBars(ctx, cy, toBars(s.kind, d), theme, P);
    } else if (s.kind === 'columns') {
      (d.columns || []).slice(0, 6).forEach(function (c) {
        ctx.font = FONT(500, 13); ctx.fillStyle = P.text;
        ctx.fillText(fitText(ctx, c.name || '', tw - 160, FONT(500, 13)), tx + 8, cy + 14);
        ctx.font = FONT(400, 12); ctx.fillStyle = P.muted;
        var r = (c.method || '') + (c.affected != null ? (' · ' + c.affected + ' 格') : '');
        ctx.textAlign = 'right'; ctx.fillText(r, x + w - 20, cy + 14); ctx.textAlign = 'left';
        cy += 24;
      });
    }
    line(ctx, PAD, y + sectionHeight(s) - 2, W - PAD, P.border);
  }

  function drawWatermark(ctx, H, P) {
    ctx.textAlign = 'center';
    ctx.font = FONT(400, 11); ctx.fillStyle = '#94a3b8';
    ctx.fillText('由 Toolion 本地生成 · toolion.cn', W / 2, H - 16);
    ctx.textAlign = 'left';
  }

  function drawEmpty(ctx, H, P) {
    ctx.textAlign = 'center';
    ctx.font = FONT(400, 14); ctx.fillStyle = P.muted;
    ctx.fillText('暂无洞察数据', W / 2, HEADER_H + 60);
    ctx.textAlign = 'left';
  }

  function computeLayout(opts) {
    opts = opts || {};
    var tpl = (window.ToolionShareTemplates && window.ToolionShareTemplates.get(opts.tool)) || null;
    var insights = Array.isArray(opts.insights) ? opts.insights : [];
    var mode = opts.mode === 'compact' ? 'compact' : 'standard';
    var theme = opts.theme === 'light' ? 'light' : 'dark';
    var kpis = tpl ? (tpl.kpis || []).map(function (k) { return resolveKpi(k, insights, theme); }) : [];
    var statsRow = (tpl && tpl.statsFrom) ? resolveStatsRow(tpl.statsFrom, insights, theme) : [];
    var sections = tpl ? buildSections(insights, tpl, mode) : defaultSections(insights);
    var y = HEADER_H + 16, kpiTop = y;
    if (kpis.length) y += KPI_H + 16;
    var statsTop = y;
    if (statsRow.length) y += STATS_H + 12;
    sections.forEach(function (s) { s._y = y; s._h = sectionHeight(s); y += s._h; });
    y += 8;
    var H = Math.max(MIN_H, Math.min(y + WATERMARK_H, MAX_H));
    return { W: W, H: H, kpis: kpis, statsRow: statsRow, statsTop: statsTop, kpiTop: kpiTop, sections: sections, theme: theme, mode: mode };
  }

  function renderCanvas(opts) {
    opts = opts || {};
    var ins = maskInsights(Array.isArray(opts.insights) ? opts.insights : [], opts.maskClient);
    var o2 = {};
    for (var k in opts) { o2[k] = opts[k]; }
    o2.insights = ins;
    var L = computeLayout(o2);
    var tpl = (window.ToolionShareTemplates && window.ToolionShareTemplates.get(o2.tool)) || null;
    var meta = o2.meta || {};
    var now = (o2.now instanceof Date) ? o2.now : new Date();
    var P = pal(L.theme);

    var cv = document.createElement('canvas');
    cv.width = W * SCALE; cv.height = L.H * SCALE;
    var ctx = cv.getContext('2d');
    ctx.scale(SCALE, SCALE);

    drawBackground(ctx, W, L.H, P);
    drawHeader(ctx, tpl, meta, now, P);
    if (!ins.length) {
      drawEmpty(ctx, L.H, P);
    } else {
      if (L.kpis.length) drawKPIs(ctx, L.kpis, L.kpiTop, P);
      if (L.statsRow.length) drawStatsRow(ctx, L.statsRow, L.statsTop, P);
      L.sections.forEach(function (s) { drawSection(ctx, s, s._y, L.theme, P); });
    }
    drawWatermark(ctx, L.H, P);
    return cv;
  }

  function renderDataURL(opts) {
    return renderCanvas(opts).toDataURL('image/png');
  }

  function renderBlob(opts) {
    var cv = renderCanvas(opts);
    return new Promise(function (resolve, reject) {
      try {
        if (cv.toBlob) {
          cv.toBlob(function (b) {
            try { cv.width = 0; cv.height = 0; } catch (e) {}
            b ? resolve(b) : reject(new Error('toBlob 返回空'));
          }, 'image/png');
        } else {
          var url = cv.toDataURL('image/png');
          var bin = atob(url.split(',')[1]), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        }
      } catch (e) { reject(e); }
    });
  }

  window.ToolionShareCard = {
    version: '1.0.0',
    size: { width: W, scale: SCALE },
    renderCanvas: renderCanvas,
    renderDataURL: renderDataURL,
    renderBlob: renderBlob,
    layout: computeLayout
  };
})();
