/*!
 * WorkspaceNL —— 工作区「一句话创建工作流」解析器
 * 版本：1.0.0
 * 定位：把「记住 8 个工具 + 多个模板」降到「说一句话」。
 *
 * 纯规则实现，零依赖、零网络请求、零 LLM。
 * 解析结果本身不创建任何东西，只交给 UI 展示、由用户确认后再创建。
 *
 * 对外接口（挂在 window.WorkspaceNL 上）：
 *   parse(text, workspace)             主入口，返回 ParseResult
 *   parseTime(text)                    单独识别时间（调试用）
 *   parseClient(text)                  单独识别客户名（调试用）
 *   parseTemplate(text, workspace)     单独识别模板（调试用）
 *   parseTools(text, workspace)        单独识别单步工具（调试用）
 *   buildProjectName(template, tool, time, client)
 *   normalize(text)
 *   rules                              { TEMPLATE_RULES, TOOL_RULES, CROSS_WORKSPACE_RULES }
 *   TOOL_NAMES
 */
(function (root) {
  'use strict';

  var VERSION = '1.0.0';

  /* 语言判定：/en/ 下的页面用英文显示名，并叠加英文关键词参与匹配 */
  var IS_EN = /^\/en(\/|$)/.test((typeof location !== 'undefined' && location.pathname) || '');
  function pickName(obj) { return (IS_EN && obj && obj.nameEn) ? obj.nameEn : (obj ? obj.name : ''); }
  function kwsOf(rule, kind) {
    var zh = (rule.keywords && rule.keywords[kind]) || [];
    var en = (IS_EN && rule.keywordsEn && rule.keywordsEn[kind]) || [];
    return zh.concat(en);
  }
  function toolKws(rule) {
    return rule.keywords.concat(IS_EN && rule.keywordsEn ? rule.keywordsEn : []);
  }

  /* ============================================================
   * 一、规则数据
   * ============================================================ */

  /*
   * 模板识别规则。
   * 命中条件：primary 命中 ≥ 1，或 secondary 命中 ≥ 2。
   * 这样「单说对账」不会凭一个通用词就误判，必须说清「流水 / 发票」才算 primary。
   * 注意：id 一律使用**部署目录里真实的模板键**，便于直接交给 createProject。
   */
  var TEMPLATE_RULES = {
    ecommerce: [
      {
        id: 'new-product',
        name: '上新流程',
        nameEn: 'New product launch',
        priority: 10,
        keywords: {
          primary: ['上新', '新品', '新商品', '上架', '发布'],
          secondary: ['主图', '文案', '合规', '利润', '跑一遍', '全流程', '一条龙']
        },
        keywordsEn: {
          primary: ['new product', 'new arrival', 'launch', 'publish', 'list product'],
          secondary: ['main image', 'listing copy', 'compliance', 'profit', 'full flow', 'end to end']
        }
      },
      {
        id: 'store-move',
        name: '搬店流程',
        nameEn: 'Store migration',
        priority: 10,
        keywords: {
          primary: ['搬店', '搬家', '搬迁', '换平台', '换店', '转到', '搬到', '迁到', '迁移', '迁店', '搬', '迁'],
          secondary: ['抖音', '拼多多', '淘宝', '京东', '小红书', '平台', '店铺']
        },
        keywordsEn: {
          primary: ['migrate store', 'move store', 'migrate shop', 'move shop', 'switch platform', 'switch store', 'transfer store', 'migrate to', 'move to', 'migration'],
          secondary: ['tiktok', 'ebay', 'amazon', 'walmart', 'etsy', 'platform', 'store', 'shop']
        }
      },
      {
        id: 'monthly-close',
        name: '月度结账',
        nameEn: 'Month-end close',
        priority: 8,
        keywords: {
          primary: ['月度结账', '月结', '结账'],
          secondary: ['发票', '对账', '账单']
        },
        keywordsEn: {
          primary: ['month-end close', 'monthly close', 'close the books', 'closing the books'],
          secondary: ['invoice', 'reconciliation', 'statement']
        }
      }
    ],
    finance: [
      {
        id: 'monthly-reconciliation',
        name: '月度流水对账',
        nameEn: 'Monthly bank reconciliation',
        priority: 10,
        keywords: {
          primary: ['流水对账', '银行对账', '银行流水', '核对流水', '核流水', '对账', '核账'],
          secondary: ['银行', '流水', '核对', '匹配', '账单', '账', '余额', '账实']
        },
        keywordsEn: {
          primary: ['bank reconciliation', 'reconcile the bank', 'bank statement', 'reconcile transactions', 'reconciliation', 'reconcile'],
          secondary: ['bank', 'transactions', 'statement', 'match', 'balance', 'ledger']
        }
      },
      {
        id: 'invoice-check',
        name: '批量发票核对',
        nameEn: 'Batch invoice check',
        priority: 10,
        keywords: {
          primary: ['发票核对', '核对发票', '发票检查', '查发票', '核发票', '核票', '发票', '对账'],
          secondary: ['核对', '查', '税', '开票', '进项', '销项']
        },
        keywordsEn: {
          primary: ['invoice check', 'check invoices', 'invoice review', 'verify invoices', 'invoices'],
          secondary: ['check', 'verify', 'tax', 'input vat', 'output vat']
        }
      },
      {
        id: 'client-summary',
        name: '代账客户汇总',
        nameEn: 'Client bookkeeping summary',
        priority: 9,
        keywords: {
          primary: ['客户汇总', '凭证汇总', '账目汇总', '汇总凭证', '凭证', '汇总'],
          secondary: ['账', '合并', '整理', '台账', '多sheet', 'sheet', '清洗']
        },
        keywordsEn: {
          primary: ['client summary', 'voucher summary', 'account summary', 'consolidate', 'summarize'],
          secondary: ['ledger', 'merge', 'organize', 'sheet', 'clean up']
        }
      },
      {
        id: 'data-masking',
        name: '数据外发脱敏',
        nameEn: 'Data masking for external sharing',
        priority: 10,
        keywords: {
          primary: ['脱敏', '数据外发', '外发脱敏', '打码'],
          secondary: ['外发', '审计', '外包', '隐藏', '敏感', '区间化']
        },
        keywordsEn: {
          primary: ['data masking', 'mask the data', 'mask data', 'anonymize', 'redact'],
          secondary: ['external', 'audit', 'outsourcing', 'hide', 'sensitive']
        }
      }
    ]
  };

  /*
   * 单步工具识别规则（模板没匹配上时的兜底）。
   * 命中 1 个关键词即可；工具比模板更泛，所以优先级低于模板。
   */
  var TOOL_RULES = {
    ecommerce: [
      { tool: 'image-studio', keywords: ['主图', '图片处理', '裁图', '加水印', '压缩图片'],
        keywordsEn: ['main image', 'image processing', 'crop image', 'watermark', 'compress image'] },
      { tool: 'ocr-studio', keywords: ['ocr', '识别图片', '提取文字', '看图'],
        keywordsEn: ['ocr', 'read image', 'extract text', 'scan image'] },
      { tool: 'sku-studio', keywords: ['清洗sku', '整理sku', 'sku清洗', '清理sku', '表格清洗', '整理表格', 'sku'],
        keywordsEn: ['clean sku', 'tidy sku', 'organize sku', 'clean spreadsheet', 'clean up the table', 'sku'] },
      { tool: 'copy-studio', keywords: ['生成文案', '写文案', '文案生成', '写标题', '文案'],
        keywordsEn: ['write copy', 'generate copy', 'write a title', 'copywriting', 'listing copy'] },
      { tool: 'compliance-studio', keywords: ['合规检查', '违禁词', '查违禁', '广告法', '合规'],
        keywordsEn: ['compliance check', 'banned words', 'check prohibited words', 'advertising law', 'compliance'] },
      { tool: 'profit-studio', keywords: ['算利润', '利润测算', '算净利', '盈亏', '利润'],
        keywordsEn: ['calculate profit', 'profit calculation', 'net profit', 'profit and loss', 'profit'] },
      { tool: 'reconciliation-studio', keywords: ['对账', '平台账单', '核账'],
        keywordsEn: ['reconcile', 'platform statement', 'reconcile statement'] },
      { tool: 'data-masking-studio', keywords: ['脱敏', '打码', '隐藏信息'],
        keywordsEn: ['mask data', 'data masking', 'hide information', 'redact'] }
    ],
    finance: [
      { tool: 'reconciliation-studio', keywords: ['对账', '核账', '流水'],
        keywordsEn: ['reconcile', 'reconciliation', 'transactions'] },
      { tool: 'data-masking-studio', keywords: ['脱敏', '打码', '外发'],
        keywordsEn: ['mask data', 'data masking', 'external sharing'] },
      { tool: 'profit-studio', keywords: ['税负', '算税', '毛利'],
        keywordsEn: ['tax burden', 'calculate tax', 'gross margin'] },
      { tool: 'ocr-studio', keywords: ['ocr', '识别发票', '提取流水', '识别流水'],
        keywordsEn: ['ocr', 'read invoices', 'extract transactions', 'read transactions'] }
    ]
  };

  /*
   * 跨工作区冲突检测：在错误的工作区说了另一个工作区的任务。
   * 只作为提示，不阻断——但若当前工作区没有任何模板命中，则判定为走错了工作区。
   */
  var CROSS_WORKSPACE_RULES = {
    ecommerce: {
      financeKeywords: ['发票', '银行流水', '代账', '凭证', '报税', '税务', '增值税', '进项', '销项', '做账', '记账'],
      financeKeywordsEn: ['invoice', 'bank statement', 'bookkeeping', 'voucher', 'tax filing', 'tax', 'vat', 'input vat', 'output vat', 'accounting'],
      hint: '这看起来是财务场景，请切换到财务代账工作区',
      hintEn: 'This looks like a finance task. Switch to the finance bookkeeping workspace.',
      switchTo: 'finance'
    },
    finance: {
      ecommerceKeywords: ['上新', '新品', '主图', '商品主图', '店铺装修', '宝贝', '详情页', 'sku', '搬家', '搬店'],
      ecommerceKeywordsEn: ['new product', 'new arrival', 'main image', 'product image', 'store decoration', 'listing', 'detail page', 'sku', 'move store', 'store move'],
      hint: '这看起来是电商场景，请切换到电商工作区',
      hintEn: 'This looks like an e-commerce task. Switch to the e-commerce workspace.',
      switchTo: 'ecommerce'
    }
  };

  /* 工具显示名（用于单步项目的项目名与展示） */
  var TOOL_NAMES = {
    ecommerce: {
      'image-studio': '主图批量处理',
      'ocr-studio': '图片文字提取',
      'sku-studio': 'SKU 批量清洗',
      'copy-studio': '批量文案生成',
      'compliance-studio': '合规批量预检',
      'profit-studio': '利润批量测算',
      'reconciliation-studio': '账单自动对账',
      'data-masking-studio': '批量数据脱敏'
    },
    finance: {
      'ocr-studio': '导入流水/发票',
      'sku-studio': '凭证表清洗',
      'reconciliation-studio': '对账 / 发票核对',
      'reconciliation-invoice': '发票核对',
      'profit-studio': '税负 / 毛利测算',
      'data-masking-studio': '财务数据脱敏'
    }
  };

  /* 工具显示名（英文） */
  var TOOL_NAMES_EN = {
    ecommerce: {
      'image-studio': 'Batch main-image processing',
      'ocr-studio': 'Image text extraction',
      'sku-studio': 'Batch SKU cleanup',
      'copy-studio': 'Batch copywriting',
      'compliance-studio': 'Batch compliance pre-check',
      'profit-studio': 'Batch profit calculation',
      'reconciliation-studio': 'Auto statement reconciliation',
      'data-masking-studio': 'Batch data masking'
    },
    finance: {
      'ocr-studio': 'Import transactions/invoices',
      'sku-studio': 'Voucher table cleanup',
      'reconciliation-studio': 'Reconciliation / invoice check',
      'reconciliation-invoice': 'Invoice check',
      'profit-studio': 'Tax / gross margin calculation',
      'data-masking-studio': 'Finance data masking'
    }
  };

  /* ============================================================
   * 二、文本规范化
   * ============================================================ */

  /* 去空格、标点统一、全角数字转半角、小写（用于关键词匹配） */
  function normalize(text) {
    return String(text == null ? '' : text)
      .replace(/\s+/g, '')
      .replace(/[，,。.！!？?；;：:、]/g, '，')
      .replace(/[０-９]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0xFEE0);
      })
      .toLowerCase();
  }

  /* 只去空格，保留大小写与标点（用于客户名识别，客户名可能含空格且区分大小写） */
  function stripSpaces(text) {
    return String(text == null ? '' : text).replace(/\s+/g, '');
  }

  /* ============================================================
   * 三、各项识别
   * ============================================================ */

  /* 跨工作区冲突 */
  function detectConflict(normalizedText, workspace) {
    var rule = CROSS_WORKSPACE_RULES[workspace];
    if (!rule) return null;
    var kws = workspace === 'ecommerce' ? rule.financeKeywords : rule.ecommerceKeywords;
    if (IS_EN) {
      var kwsEn = workspace === 'ecommerce' ? rule.financeKeywordsEn : rule.ecommerceKeywordsEn;
      if (kwsEn) kws = kws.concat(kwsEn);
    }
    var hint = (IS_EN && rule.hintEn) ? rule.hintEn : rule.hint;
    for (var i = 0; i < kws.length; i++) {
      if (normalizedText.indexOf(kws[i]) >= 0) {
        return { hint: hint, keyword: kws[i], switchTo: rule.switchTo };
      }
    }
    return null;
  }

  /* 时间识别 */
  function detectTime(rawText) {
    var text = String(rawText == null ? '' : rawText);
    var now = new Date();
    var currentYear = now.getFullYear();
    var currentMonth = now.getMonth() + 1;

    // 优先级 1：四位年 + 月（2025年3月 / 2025-03 / 2025/3）
    var m1 = /(\d{4})[年\-\/](\d{1,2})[月\-\/]?/.exec(text);
    if (m1) return { year: parseInt(m1[1], 10), month: parseInt(m1[2], 10), raw: m1[0] };

    // 优先级 2：两位年 + 月（25年3月）
    var m2 = /(\d{2})年(\d{1,2})月/.exec(text);
    if (m2) return { year: 2000 + parseInt(m2[1], 10), month: parseInt(m2[2], 10), raw: m2[0] };

    // 优先级 3：相对时间
    if (/上个月|上月/.test(text)) {
      var m = currentMonth - 1;
      var y = currentYear;
      if (m === 0) { m = 12; y--; }
      return { year: y, month: m, raw: '上月' };
    }
    if (/本月|这个月|当前月|当月/.test(text)) {
      return { year: currentYear, month: currentMonth, raw: '本月' };
    }
    if (/去年/.test(text)) {
      var mAfter = /去年(\d{1,2})月/.exec(text);
      if (mAfter) return { year: currentYear - 1, month: parseInt(mAfter[1], 10), raw: '去年' + mAfter[1] + '月' };
      return { year: currentYear - 1, raw: '去年' };
    }
    if (/今年/.test(text)) {
      var mThis = /今年(\d{1,2})月/.exec(text);
      if (mThis) return { year: currentYear, month: parseInt(mThis[1], 10), raw: '今年' + mThis[1] + '月' };
      return { year: currentYear, raw: '今年' };
    }

    // 优先级 4：季度
    var m4 = /(?:第?([一二三四1234])季度)|(?:q([1-4]))/i.exec(text);
    if (m4) {
      var q = m4[1] || m4[2];
      var qMap = { '一': 1, '二': 2, '三': 3, '四': 4, '1': 1, '2': 2, '3': 3, '4': 4 };
      var qNum = qMap[q];
      if (qNum) return { year: currentYear, quarter: qNum, raw: m4[0] };
    }

    // 优先级 5：只有月份（默认当前年）
    var m3 = /(\d{1,2})月/.exec(text);
    if (m3) {
      var mm = parseInt(m3[1], 10);
      if (mm >= 1 && mm <= 12) return { year: currentYear, month: mm, raw: m3[0] };
    }

    return null;
  }

  /* 客户名识别（仅财务工作区用；在去空格的原文上匹配，避免 "XX 公司" 被空格截断） */
  function detectClient(rawText) {
    var s = stripSpaces(rawText);

    // 优先级 1：明确的「客户是/客户叫/客户为/客户名/给」
    var m1 = /(?:客户是|客户叫|客户为|客户名(?:为|是)?|给)([^\s，。]{1,20}?(?:公司|厂|店|商行|工作室|集团|企业))/.exec(s);
    if (m1) return m1[1];

    // 优先级 2：明确的「XX公司的」
    var m2 = /([^\s，。]{1,20}?(?:公司|厂|店|商行|工作室|集团|企业))的/.exec(s);
    if (m2) return m2[1];

    // 优先级 3：兜底，抓「公司」等后缀前的 2~15 个字
    var m3 = /([^\s，。]{2,15}?(?:公司|厂|店|商行|工作室|集团|企业))/.exec(s);
    if (m3) return m3[1];

    // 优先级 4：客户A / 客户1
    var m4 = /(客户[A-Za-z0-9]+)/.exec(s);
    if (m4) return m4[1];

    return null;
  }

  /* 模板识别 */
  function detectTemplate(normalizedText, workspace) {
    var rules = TEMPLATE_RULES[workspace] || [];
    var candidates = [];

    rules.forEach(function (rule) {
      var primaryHits = kwsOf(rule, 'primary').filter(function (k) { return normalizedText.indexOf(k) >= 0; });
      var secondaryHits = kwsOf(rule, 'secondary').filter(function (k) { return normalizedText.indexOf(k) >= 0; });
      var matched = primaryHits.length >= 1 || secondaryHits.length >= 2;
      if (matched) {
        candidates.push({
          id: rule.id,
          name: pickName(rule),
          priority: rule.priority,
          primaryCount: primaryHits.length,
          score: primaryHits.length * 10 + secondaryHits.length,
          matchedKeywords: primaryHits.concat(secondaryHits)
        });
      }
    });

    candidates.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return b.priority - a.priority;
    });

    if (!candidates.length) return null;

    var winner = candidates[0];
    var out = {
      id: winner.id,
      name: winner.name,
      score: winner.score,
      primaryCount: winner.primaryCount,
      matchedKeywords: winner.matchedKeywords,
      ambiguous: false,
      alternatives: []
    };

    // 多个候选且分数接近（差 ≤ 2）→ 有歧义，不硬选
    if (candidates.length >= 2 && candidates[0].score - candidates[1].score <= 2) {
      out.ambiguous = true;
      out.alternatives = candidates.slice(1, 3).map(function (c) {
        return { id: c.id, name: c.name, score: c.score };
      });
    }
    return out;
  }

  /* 单步工具识别 */
  function detectTools(normalizedText, workspace) {
    var rules = TOOL_RULES[workspace] || [];
    for (var i = 0; i < rules.length; i++) {
      var hits = toolKws(rules[i]).filter(function (k) { return normalizedText.indexOf(k) >= 0; });
      if (hits.length >= 1) {
        return {
          id: rules[i].tool,
          name: ((IS_EN && TOOL_NAMES_EN[workspace] && TOOL_NAMES_EN[workspace][rules[i].tool]) ||
                 (TOOL_NAMES[workspace] && TOOL_NAMES[workspace][rules[i].tool])) || rules[i].tool,
          matchedKeywords: hits
        };
      }
    }
    return null;
  }

  /* 项目名生成 */
  function buildProjectName(template, tool, time, client) {
    var parts = [];
    if (time) {
      if (IS_EN) {
        if (time.month) parts.push(time.year + '-' + (time.month < 10 ? '0' + time.month : time.month));
        else if (time.quarter) parts.push(time.year + 'Q' + time.quarter);
        else parts.push(String(time.year));
      } else if (time.month) parts.push(time.year + '年' + time.month + '月');
      else if (time.quarter) parts.push(time.year + '年Q' + time.quarter);
      else parts.push(time.year + '年');
    }
    if (template) parts.push(template.name);
    else if (tool) parts.push(tool.name || tool);
    if (client) parts.push(client);

    var name = parts.length ? parts.join('-') : (IS_EN ? 'Untitled project' : '未命名项目');
    if (name.length > 30) name = name.slice(0, 30) + '…';
    return name;
  }

  /* 置信度计算 */
  function buildConfidence(matches) {
    var score = 0;
    if (matches.template) score += 50;
    if (matches.template && !matches.template.ambiguous) score += 20;
    if (matches.time) score += 15;
    if (matches.client) score += 15;

    if (score >= 85) return 'high';
    if (score >= 60) return 'medium';
    return 'low';
  }

  /* ============================================================
   * 四、主入口
   * ============================================================ */

  function parse(text, context) {
    context = context || {};
    var workspace = context.workspace === 'finance' ? 'finance' : 'ecommerce';

    if (text == null || String(text).trim() === '') {
      return { ok: false, reason: 'empty_input', hint: IS_EN ? 'Please enter a task description' : '请输入任务描述' };
    }

    var normalized = normalize(text);

    // 1. 模板识别
    var template = detectTemplate(normalized, workspace);

    // 2. 跨工作区检测（当前工作区没有「强命中」模板才算走错门：
    //    只有次要词命中的弱匹配不足以否掉跨区提示，否则电商「发票对账」会被月度结账拦下）
    var conflict = detectConflict(normalized, workspace);
    var weakTemplate = template && (!template.primaryCount);
    if (conflict && (!template || weakTemplate)) {
      return {
        ok: false,
        reason: 'wrong_workspace',
        hint: conflict.hint,
        switchTo: conflict.switchTo,
        keyword: conflict.keyword
      };
    }

    // 3. 时间识别
    var time = detectTime(normalized);

    // 4. 客户名识别（仅财务）
    var client = workspace === 'finance' ? detectClient(stripSpaces(text)) : null;

    // 5. 单步工具识别（模板没匹配上时）
    var tool = null;
    if (!template) tool = detectTools(normalized, workspace);

    // 6. 都没匹配上 → 失败
    if (!template && !tool) {
      return { ok: false, reason: 'no_match', hint: IS_EN ? 'No task type detected' : '没识别到任务类型' };
    }

    // 7. 项目名
    var projectName = buildProjectName(template, tool, time, client);

    // 8. 置信度
    var confidence = buildConfidence({ template: template, time: time, client: client, tool: tool });

    var result = {
      ok: true,
      workspace: workspace,
      template: template,
      tool: tool,
      time: time,
      client: client,
      projectName: projectName,
      confidence: confidence,
      matchedKeywords: template ? template.matchedKeywords : (tool ? tool.matchedKeywords : [])
    };
    if (conflict) result.crossWorkspaceHint = conflict.hint;
    return result;
  }

  /* ============================================================
   * 五、对外接口
   * ============================================================ */

  var api = {
    version: VERSION,
    parse: parse,
    parseTime: detectTime,
    parseClient: detectClient,
    parseTemplate: function (text, workspace) { return detectTemplate(normalize(text), workspace || 'ecommerce'); },
    parseTools: function (text, workspace) { return detectTools(normalize(text), workspace || 'ecommerce'); },
    buildProjectName: buildProjectName,
    normalize: normalize,
    rules: {
      TEMPLATE_RULES: TEMPLATE_RULES,
      TOOL_RULES: TOOL_RULES,
      CROSS_WORKSPACE_RULES: CROSS_WORKSPACE_RULES
    },
    TOOL_NAMES: TOOL_NAMES
  };

  root.WorkspaceNL = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
