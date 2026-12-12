/*!
 * Toolion 分享卡片 · 一句话总结 v1.0.0
 * 把洞察浓缩成一段可直接粘贴到微信/周报的文字；纯本地拼装，零网络请求。
 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.ToolionShareText) return;

  var TAIL = '—— 来自 Toolion 本地分析';
  var MAX_LEN = 200;

  function find(ins, id) {
    for (var i = 0; i < ins.length; i++) { if (ins[i] && ins[i].id === id) return ins[i]; }
    return null;
  }
  function nth(text, n) {
    var re = /¥?\s*-?[\d,]+(?:\.\d+)?\s*%?/g, m, i = 0;
    text = String(text == null ? '' : text);
    while ((m = re.exec(text))) { i++; if (i === (n || 1)) return m[0].replace(/\s+/g, ''); }
    return '';
  }
  function digits(text) {
    var m = String(text == null ? '' : text).match(/-?[\d,]+(?:\.\d+)?/);
    return m ? m[0].replace(/,/g, '') : '';
  }
  function statValue(ins, key) {
    var st = (ins && ins.detail && ins.detail.stats) || [];
    for (var i = 0; i < st.length; i++) { if (st[i].label === key) return st[i].value; }
    return '';
  }
  function clean(s) { return String(s == null ? '' : s).replace(/[。；;，,、\s]+$/, ''); }

  function coreFor(tool, ins, ym) {
    var lead = '', suggest = '';
    if (tool === 'profit-studio') {
      var ov = find(ins, 'profit_overview'), loss = find(ins, 'profit_loss_alert'), top = find(ins, 'profit_top_skus');
      var n = ov ? nth(ov.desc, 1) : '', rate = ov ? nth(ov.title, 1) : '', netv = statValue(ov, '平均净利');
      lead = '【' + ym + '利润盘点】' + (n ? n + ' 个 SKU ' : '') + '平均净利率 ' + (rate || '—') + '，平均净利 ' + (netv || '—') + '。';
      if (loss) {
        var ln = digits(loss.title), ltotal = nth(loss.desc, 1);
        lead += ln + ' 个亏损 SKU 共亏 ' + (ltotal || '—') + '；';
      } else { lead += '未发现亏损 SKU；'; }
      if (top && top.detail && top.detail.items && top.detail.items.length) {
        var t0 = top.detail.items[0], tr = nth(t0.value || '', 1);
        lead += '最赚钱的是 ' + (t0.name || '—') + (tr ? '（净利率 ' + tr + '）' : '') + '。';
      }
      suggest = loss ? clean(loss.suggestion) : (top ? clean(top.suggestion) : '');
    } else if (tool === 'reconciliation-studio') {
      var mr = find(ins, 'rec_match_rate'), da = find(ins, 'rec_diff_alert'), dc = find(ins, 'rec_diff_category');
      var rate2 = mr ? nth(mr.title, 1) : '';
      var total = mr ? nth(mr.desc, 1) : '', matched = mr ? nth(mr.desc, 2) : '';
      lead = '【' + ym + '对账】' + (total ? total + ' 笔中 ' + matched + ' 笔匹配' : '匹配率 ' + (rate2 || '—')) + '（' + (rate2 || '—') + '）';
      if (da) {
        lead += '，' + digits(da.title) + ' 笔差异合计 ' + (nth(da.desc, 1) || '—');
        if (dc && dc.detail && dc.detail.categories && dc.detail.categories.length) {
          var c0 = dc.detail.categories[0];
          lead += '，差异集中在' + (c0.name || '') + '类（占 ' + Math.round((c0.pct || 0) * 100) + '%）';
        }
        lead += '。';
        suggest = clean(da.suggestion);
      } else { lead += '，未发现差异。'; }
    } else if (tool === 'compliance-studio') {
      var cr = find(ins, 'comp_compliance_rate'), hi = find(ins, 'comp_high_risk'), fd = find(ins, 'comp_field_distribution'), bs = find(ins, 'comp_batch_suggestion');
      var rate3 = cr ? nth(cr.title, 1) : '';
      var rc = cr ? nth(cr.desc, 1) : '', pass = cr ? nth(cr.desc, 2) : '', fix = cr ? nth(cr.desc, 3) : '', high = cr ? nth(cr.desc, 4) : '';
      lead = '【' + ym + '合规】' + (rc ? rc + ' 行中 ' + pass + ' 行通过' : '合规率 ' + (rate3 || '—')) + '（' + (rate3 || '—') + '），' + (fix || '—') + ' 行需整改' + (high ? '，其中 ' + high + ' 条高风险' : '') + '。';
      if (fd) {
        var f0 = (fd.detail && fd.detail.buckets && fd.detail.buckets[0]) || null;
        lead += '命中集中在' + (fd.title.replace(/.*「([^」]+)」.*/, '$1') || '') + '字段' + (f0 ? '（' + Math.round((f0.pct || 0) * 100) + '%）' : '') + '，';
      }
      if (bs) { lead += bs.title.replace(/，建议批量替换$/, '') + '建议批量替换。'; }
      else { lead = lead.replace(/，$/, '。'); }
      suggest = hi ? clean(hi.suggestion) : '';
    } else if (tool === 'data-masking-studio') {
      var mo = find(ins, 'mask_overview'), rr = find(ins, 'mask_risk_reminder');
      var cols = mo ? nth(mo.title, 1) : '', cells = mo ? nth(mo.title, 2) : '', rows = mo ? nth(mo.desc, 1) : '';
      lead = '【' + ym + '脱敏】已脱敏 ' + (cols || '—') + ' 列共 ' + (cells || '—') + ' 个单元格（' + (rows || '—') + ' 行数据）。';
      if (rr) {
        var m = String(rr.desc || '').match(/「([^」]+)」/);
        lead += (m ? '「' + m[1] + '」' : '掩码列') + '掩码后仍可能被推断，';
        suggest = clean(rr.suggestion);
      }
    }
    return { lead: lead, suggest: suggest };
  }

  var MASK_SPLIT = /([^\u4e00-\u9fa5A-Za-z0-9]|[与和及])/;
  var CO_RE = /[\u4e00-\u9fa5A-Za-z0-9]{2,20}?(?:有限责任公司|股份有限公司|有限公司|集团公司)/g;
  function maskClientNames(text) {
    return String(text == null ? '' : text).split(MASK_SPLIT).map(function (seg) {
      return seg.replace(CO_RE, function (m) {
        return m.length <= 4 ? (m.slice(0, 2) + '**') : (m.slice(0, 2) + '**' + m.slice(-2));
      });
    }).join('');
  }

  function build(insights, meta, opts) {
    try {
      insights = Array.isArray(insights) ? insights : [];
      meta = meta || {}; opts = opts || {};
      var tool = opts.tool || (insights[0] && insights[0].tool) || '';
      var now = (opts.now instanceof Date) ? opts.now : new Date();
      var ym = now.getFullYear() + '年' + (now.getMonth() + 1) + '月';
      var core = coreFor(tool, insights, ym);
      var lead = core.lead || ('【' + ym + '洞察】' + (meta.projectName || meta.toolLabel || ''));
      var suggest = core.suggest || '';
      var full = lead + (suggest ? suggest + '。' : '') + TAIL;
      var text;
      if (full.length <= MAX_LEN) {
        text = full;
      } else if ((lead + TAIL).length <= MAX_LEN) {
        text = lead + TAIL;
      } else {
        var room = MAX_LEN - TAIL.length - 1;
        text = lead.slice(0, room) + '…' + TAIL;
      }
      if (opts.maskClient !== false) text = maskClientNames(text);
      return text;
    } catch (e) {
      return '【洞察报告】' + TAIL;
    }
  }

  window.ToolionShareText = {
    version: '1.0.0',
    tail: TAIL,
    build: build,
    maskClientNames: maskClientNames
  };
})();
