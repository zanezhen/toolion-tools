/*!
 * nl-ui.js —— 工作区「一句话创建工作流」界面层（共享）
 * 版本：1.0.0
 *
 * 依赖：nl-parser.js（window.WorkspaceNL）、工作区适配对象
 *   window.ToolionWorkspace  （电商，workspace==='ecommerce'）
 *   window.FinanceWorkspace  （财务，workspace==='finance'）
 * 适配对象需提供：workspace、templates、createFromPlan(plan)
 *
 * 纯前端：解析全在本地，零网络请求；输入内容不写 localStorage。
 */
(function () {
  'use strict';

  var NL = window.WorkspaceNL;
  if (!NL) { console.warn('[nl-ui] 缺少 nl-parser.js'); return; }

  /* ------------ 适配器 ------------ */
  var WS = null;
  if (window.FinanceWorkspace && window.FinanceWorkspace.workspace === 'finance') WS = window.FinanceWorkspace;
  else if (window.ToolionWorkspace) WS = window.ToolionWorkspace;
  if (!WS) { console.warn('[nl-ui] 未找到工作区适配对象'); return; }

  var IS_FINANCE = WS.workspace === 'finance';
  var IS_EN = /^\/en(\/|$)/.test(location.pathname);
  function T(zh, en) { return IS_EN ? en : zh; }
  var OTHER_URL = IS_FINANCE ? '../batch-workspace/' : '../batch-finance-workspace/';
  var PLACEHOLDER = IS_FINANCE
    ? T('例如：帮我做 3 月份的银行流水对账，客户是 XX 公司（也可说：发票核对 / 客户汇总 / 数据外发脱敏）',
        'e.g. Reconcile the March bank statement; client is XX Co. (also: invoice check / client summary / data masking)')
    : T('例如：帮我做 3 月份上新（也可说：搬店到抖音 / 清理一下这批 SKU）',
        'e.g. Run the March new-product launch (also: move shop to TikTok / clean up this SKU batch)');

  var state = { result: null, editing: false };

  /* ------------ 小工具 ------------ */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[<>&"']/g, function (c) {
      return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(t) {
    if (!t) return T('（未识别）', '(not detected)');
    if (t.month) return IS_EN ? (t.year + '-' + pad(t.month)) : (t.year + '年' + t.month + '月');
    if (t.quarter) return IS_EN ? (t.year + ' Q' + t.quarter) : (t.year + '年Q' + t.quarter);
    return IS_EN ? String(t.year) : (t.year + '年');
  }
  function timeToText(t) {
    if (!t) return '';
    if (t.month) return t.year + '-' + pad(t.month);
    if (t.quarter) return t.year + 'Q' + t.quarter;
    return String(t.year);
  }
  function periodFromText(v) {
    var t = NL.parseTime(String(v || ''));
    if (!t) return '';
    if (t.month) return t.year + '-' + pad(t.month);
    if (t.quarter) return t.year + 'Q' + t.quarter;
    return String(t.year);
  }
  var TPL_EN = {
    'new-product': 'New product launch',
    'store-move': 'Store migration',
    'monthly-close': 'Month-end close',
    'monthly-reconciliation': 'Monthly bank reconciliation',
    'invoice-check': 'Batch invoice check',
    'client-summary': 'Client bookkeeping summary',
    'data-masking': 'Data masking for external sharing'
  };
  function tplNameOf(id) {
    if (IS_EN && TPL_EN[id]) return TPL_EN[id];
    var t = WS.templates && WS.templates[id];
    return t ? t.name : id;
  }

  /* ------------ 样式 ------------ */
  function injectCss() {
    if ($('wsnl-style')) return;
    var css = '' +
      '.wsnl-head{display:flex;align-items:center;gap:8px;font-size:1.05rem;font-weight:700;margin-bottom:14px;}' +
      '.wsnl-head .ico{font-size:1.05rem;}' +
      '.wsnl-input{width:100%;min-height:60px;resize:vertical;padding:12px 14px;border-radius:11px;border:1px solid var(--border);background:var(--surface-elev);color:var(--text);font-size:14.5px;font-family:inherit;line-height:1.6;outline:none;transition:all .3s cubic-bezier(.4,0,.2,1);}' +
      '.wsnl-input:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--ring-focus,rgba(59,130,246,.15));background:var(--surface);}' +
      '.wsnl-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;}' +
      '.wsnl-hint{font-size:12px;color:var(--text-muted);}' +
      '.wsnl-card{border:1px solid var(--border);border-radius:12px;background:var(--surface-elev);padding:14px 16px;margin-top:12px;}' +
      '.wsnl-card.good{border-left:3px solid var(--success);}' +
      '.wsnl-card.warn{border-left:3px solid var(--warning);}' +
      '.wsnl-card.bad{border-left:3px solid var(--danger);}' +
      '.wsnl-card-title{font-size:13.5px;font-weight:700;margin-bottom:10px;display:flex;align-items:center;gap:6px;}' +
      '.wsnl-row{display:flex;justify-content:space-between;gap:12px;font-size:13px;padding:4px 0;align-items:center;}' +
      '.wsnl-row .k{color:var(--text-muted);white-space:nowrap;}' +
      '.wsnl-row .v{font-weight:600;text-align:right;word-break:break-all;}' +
      '.wsnl-kw{margin-top:10px;font-size:12px;color:var(--text-muted);line-height:1.7;}' +
      '.wsnl-kw b{color:var(--accent);font-weight:600;}' +
      '.wsnl-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;}' +
      '.wsnl-chip{display:inline-flex;align-items:center;padding:6px 12px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12.5px;font-weight:600;cursor:pointer;}' +
      '.wsnl-chip:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-light,rgba(59,130,246,.08));}' +
      '.wsnl-edit{display:flex;flex-direction:column;gap:8px;margin-top:4px;}' +
      '.wsnl-edit label{font-size:12px;font-weight:600;color:var(--text-muted);}' +
      '.wsnl-edit .inp{width:100%;padding:8px 10px;border-radius:9px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:13.5px;font-family:inherit;outline:none;}' +
      '.wsnl-edit .inp:focus{border-color:var(--accent);}' +
      '.wsnl-msg{font-size:12.5px;color:var(--text-muted);margin-top:8px;}';
    var st = document.createElement('style');
    st.id = 'wsnl-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ------------ 挂载 ------------ */
  var els = {};
  function mount() {
    var host = $('nl-entry');
    if (!host) {
      host = document.createElement('section');
      host.className = 'card';
      host.id = 'nl-entry';
      var anchor = $('view-list');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(host, anchor);
      else document.querySelector('.wrap').appendChild(host);
    }
    host.innerHTML =
      '<div class="wsnl-head"><span class="ico">💬</span><span>' + T('一句话创建工作流', 'Create a workflow from one sentence') + '</span></div>' +
      '<textarea class="wsnl-input" id="wsnl-input" rows="2" placeholder="' + esc(PLACEHOLDER) + '" aria-label="' + T('任务描述', 'Task description') + '"></textarea>' +
      '<div class="wsnl-actions">' +
        '<span class="wsnl-hint">' + T('或者直接点下方模板创建 · 纯规则解析，不上传任何内容', 'Or pick a template below · pure rule-based parsing, nothing is uploaded') + '</span>' +
        '<button type="button" class="btn btn-primary btn-sm" id="wsnl-go">' + T('✨ 解析并创建', '✨ Parse & Create') + '</button>' +
      '</div>' +
      '<div id="wsnl-feedback"></div>' +
      '<div id="wsnl-card" hidden></div>';

    els.input = $('wsnl-input');
    els.go = $('wsnl-go');
    els.feedback = $('wsnl-feedback');
    els.card = $('wsnl-card');

    els.go.addEventListener('click', doParse);
    els.input.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); doParse(); }
    });
  }

  function clearOutput() {
    els.feedback.innerHTML = '';
    els.card.hidden = true;
    els.card.innerHTML = '';
    els.card.className = '';
    state.result = null;
    state.editing = false;
  }

  /* ------------ 解析 ------------ */
  function doParse() {
    var text = els.input.value.trim();
    if (!text) { showFeedback(T('请输入任务描述', 'Please enter a task description')); els.input.focus(); return; }
    var res = NL.parse(text, { workspace: WS.workspace });
    state.originalText = text;
    if (!res.ok) { renderFailure(res, text); return; }
    renderResult(res);
  }

  function showFeedback(msg, type) {
    els.feedback.innerHTML = '<div class="wsnl-msg" style="color:var(--danger);">' + esc(msg) + '</div>';
  }

  /* ------------ 失败兜底 ------------ */
  function renderFailure(res, text) {
    clearOutput();
    state.originalText = text;
    if (res.reason === 'empty_input') { showFeedback(T('请输入任务描述', 'Please enter a task description')); return; }

    if (res.reason === 'wrong_workspace') {
      els.card.hidden = false;
      els.card.className = 'wsnl-card warn';
      els.card.innerHTML =
        '<div class="wsnl-card-title">🧭 ' + esc(res.hint || T('这似乎属于另一个工作区', 'This seems to belong to another workspace')) + '</div>' +
        '<div class="wsnl-kw">' + T('识别到关键词：', 'Detected keyword: ') + '<b>' + esc(res.keyword || '') + '</b></div>' +
        '<div class="wsnl-btns">' +
          '<button type="button" class="btn btn-primary btn-sm" id="wsnl-switch">' + T('切换过去并带上这句话', 'Switch there and carry this text over') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="wsnl-fb-cancel">' + T('取消', 'Cancel') + '</button>' +
        '</div>';
      $('wsnl-switch').addEventListener('click', function () {
        location.href = OTHER_URL + '?prefill=' + encodeURIComponent(text);
      });
      $('wsnl-fb-cancel').addEventListener('click', clearOutput);
      return;
    }

    // no_match
    els.card.hidden = false;
    els.card.className = 'wsnl-card bad';
    var chips = Object.keys(WS.templates || {}).map(function (k) {
      return '<button type="button" class="wsnl-chip" data-tpl="' + esc(k) + '">' + esc(tplNameOf(k)) + '</button>';
    }).join('');
    els.card.innerHTML =
      '<div class="wsnl-card-title">' + T('🤔 没完全识别你的需求', '🤔 Could not fully understand your request') + '</div>' +
      '<div class="wsnl-msg" style="color:var(--text-muted);">' + T('没识别到任务类型，请从下方选择模板，或补充一句更完整的说明。', 'No task type detected. Pick a template below, or add a more complete description.') + '</div>' +
      '<div class="wsnl-btns">' + chips + '</div>';
    els.card.querySelectorAll('[data-tpl]').forEach(function (b) {
      b.addEventListener('click', function () { useTemplateFallback(b.dataset.tpl, text); });
    });
  }

  /* 从模板快捷创建一个解析结果（用户直接点模板时用） */
  function useTemplateFallback(tplId, text) {
    var t = (WS.templates || {})[tplId];
    if (!t) return;
    var time = NL.parseTime(NL.normalize(text || ''));
    var client = IS_FINANCE ? NL.parseClient(text || '') : null;
    var template = { id: tplId, name: tplNameOf(tplId), ambiguous: false, alternatives: [], matchedKeywords: [] };
    var res = {
      ok: true, workspace: WS.workspace, template: template, tool: null, time: time, client: client,
      projectName: NL.buildProjectName(template, null, time, client),
      confidence: 'medium', matchedKeywords: []
    };
    renderResult(res);
  }

  /* ------------ 成功：先展示、后确认 ------------ */
  function renderResult(res) {
    clearOutput();
    state.result = res;

    // 歧义：不硬选，先让用户挑
    if (res.template && res.template.ambiguous && res.template.alternatives && res.template.alternatives.length) {
      return renderAmbiguity(res);
    }
    renderConfirm(res, false);
  }

  function renderAmbiguity(res) {
    els.card.hidden = false;
    els.card.className = 'wsnl-card warn';
    var opts = [res.template].concat(res.template.alternatives);
    var btns = opts.map(function (o) {
      return '<button type="button" class="btn btn-secondary btn-sm" data-pick="' + esc(o.id) + '">' + esc(o.name) + '</button>';
    }).join('');
    els.card.innerHTML =
      '<div class="wsnl-card-title">' + T('⚠️ 识别到可能是：', '⚠️ This might be:') + '</div>' +
      '<div class="wsnl-msg" style="color:var(--text-muted);">' + T('只说「对账」这类通用词时无法确定具体流程，请点选一个：', 'A generic word like "reconciliation" does not determine the exact flow; please pick one:') + '</div>' +
      '<div class="wsnl-btns">' + btns + '<button type="button" class="btn btn-ghost btn-sm" id="wsnl-amb-cancel">' + T('取消', 'Cancel') + '</button></div>';
    els.card.querySelectorAll('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.pick;
        var t = { id: id, name: tplNameOf(id), ambiguous: false, alternatives: [], matchedKeywords: res.matchedKeywords || [] };
        var fresh = {
          ok: true, workspace: WS.workspace, template: t, tool: null, time: res.time, client: res.client,
          projectName: NL.buildProjectName(t, null, res.time, res.client),
          confidence: 'medium', matchedKeywords: res.matchedKeywords || []
        };
        renderResult(fresh);
      });
    });
    $('wsnl-amb-cancel').addEventListener('click', clearOutput);
  }

  function renderConfirm(res, editing) {
    els.card.hidden = false;
    var conf = res.confidence || 'medium';
    var cls = conf === 'high' ? 'wsnl-card good' : (conf === 'medium' ? 'wsnl-card warn' : 'wsnl-card warn');
    var icon = conf === 'high' ? '✅' : (conf === 'medium' ? '⚠️' : '🤔');
    var title = conf === 'high' ? T('识别到：', 'Detected:') : (conf === 'medium' ? T('识别到（建议核对）：', 'Detected (please verify):') : T('识别到可能的结果：', 'Possible result:'));
    els.card.className = cls;

    var kindLabel = res.template ? T('📋 模板', '📋 Template') : T('🔧 单步工具', '🔧 Single-step tool');
    var kindValue = res.template ? res.template.name : (res.tool ? res.tool.name : '—');

    var rowsHtml =
      '<div class="wsnl-row"><span class="k">' + kindLabel + '</span><span class="v">' + esc(kindValue) + '</span></div>' +
      '<div class="wsnl-row"><span class="k">' + T('📝 项目名', '📝 Project name') + '</span><span class="v">' + esc(res.projectName) + '</span></div>' +
      (IS_FINANCE ? '<div class="wsnl-row"><span class="k">' + T('🏢 客户名', '🏢 Client') + '</span><span class="v">' + esc(res.client || T('（未识别）', '(not detected)')) + '</span></div>' : '') +
      '<div class="wsnl-row"><span class="k">' + T('📅 时间', '📅 Period') + '</span><span class="v">' + esc(fmtTime(res.time)) + '</span></div>';

    var kw = (res.matchedKeywords || []).map(esc).join(' · ');

    if (!editing) {
      els.card.innerHTML =
        '<div class="wsnl-card-title">' + icon + ' ' + title + '</div>' +
        rowsHtml +
        (kw ? '<div class="wsnl-kw">' + T('匹配关键词：', 'Matched keywords: ') + '<b>' + kw + '</b></div>' : '') +
        '<div class="wsnl-btns">' +
          '<button type="button" class="btn btn-primary btn-sm" id="wsnl-confirm">' + T('✅ 确认创建', '✅ Confirm & Create') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="wsnl-edit">' + T('✏️ 修改', '✏️ Edit') + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="wsnl-cancel">' + T('❌ 取消', '❌ Cancel') + '</button>' +
        '</div>';
      $('wsnl-confirm').addEventListener('click', function () { createFromResult(res); });
      $('wsnl-edit').addEventListener('click', function () { renderConfirm(res, true); });
      $('wsnl-cancel').addEventListener('click', clearOutput);
      return;
    }

    // 编辑态
    var tplOpts = Object.keys(WS.templates || {}).map(function (k) {
      return '<option value="tpl:' + esc(k) + '">' + esc(tplNameOf(k)) + '</option>';
    }).join('');
    if (res.tool) tplOpts += '<option value="tool:' + esc(res.tool.id) + '">' + T('单步：', 'Single step: ') + esc(res.tool.name) + '</option>';
    var selVal = res.template ? ('tpl:' + res.template.id) : ('tool:' + (res.tool ? res.tool.id : ''));

    els.card.innerHTML =
      '<div class="wsnl-card-title">' + T('✏️ 修改后创建', '✏️ Edit, then create') + '</div>' +
      '<div class="wsnl-edit">' +
        '<div><label>' + T('模板 / 单步工具', 'Template / single-step tool') + '</label><select class="inp" id="wsnl-edit-tpl">' + tplOpts + '</select></div>' +
        '<div><label>' + T('项目名', 'Project name') + '</label><input class="inp" id="wsnl-edit-name" value="' + esc(res.projectName) + '"></div>' +
        (IS_FINANCE ? '<div><label>' + T('客户名', 'Client') + '</label><input class="inp" id="wsnl-edit-client" value="' + esc(res.client || '') + '" placeholder="' + T('选填', 'Optional') + '"></div>' : '') +
        '<div><label>' + T('时间', 'Period') + '</label><input class="inp" id="wsnl-edit-time" value="' + esc(timeToText(res.time)) + '" placeholder="' + T('如 2026-03 或留空', 'e.g. 2026-03, or leave blank') + '"></div>' +
      '</div>' +
      '<div class="wsnl-btns">' +
        '<button type="button" class="btn btn-primary btn-sm" id="wsnl-confirm2">' + T('✅ 确认创建', '✅ Confirm & Create') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="wsnl-cancel2">' + T('❌ 取消', '❌ Cancel') + '</button>' +
      '</div>';

    var sel = $('wsnl-edit-tpl');
    // 尽量选中当前项
    for (var i = 0; i < sel.options.length; i++) { if (sel.options[i].value === selVal) { sel.selectedIndex = i; break; } }

    $('wsnl-confirm2').addEventListener('click', function () {
      var v = sel.value;
      var name = $('wsnl-edit-name').value.trim() || res.projectName;
      var client = IS_FINANCE ? $('wsnl-edit-client').value.trim() : '';
      var period = periodFromText($('wsnl-edit-time').value.trim());
      var plan = { name: name, templateId: null, tools: null, client: client, period: period };
      if (v.indexOf('tpl:') === 0) plan.templateId = v.slice(4);
      else if (v.indexOf('tool:') === 0) plan.tools = [v.slice(5)];
      commit(plan);
    });
    $('wsnl-cancel2').addEventListener('click', clearOutput);
  }

  /* 从解析结果直接创建 */
  function createFromResult(res) {
    var plan = {
      name: res.projectName,
      templateId: res.template ? res.template.id : null,
      tools: res.template ? null : (res.tool ? [res.tool.id] : null),
      client: res.client || '',
      period: periodFromText(timeToText(res.time))
    };
    commit(plan);
  }

  function commit(plan) {
    try {
      WS.createFromPlan(plan);
      // 创建后工作区会切到项目详情页；清空输入，不保留内容
      els.input.value = '';
      clearOutput();
    } catch (e) {
      showFeedback(T('创建失败：', 'Create failed: ') + (e && e.message ? e.message : e));
    }
  }

  /* ------------ 启动 ------------ */
  function start() {
    injectCss();
    mount();
    // prefll：跨工作区带原文过来
    try {
      var q = new URLSearchParams(location.search);
      var pre = q.get('prefill');
      if (pre) { els.input.value = pre; setTimeout(doParse, 60); }
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.WorkspaceNLUI = { version: '1.0.0', parse: doParse };
})();
