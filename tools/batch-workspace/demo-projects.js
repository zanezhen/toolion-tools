/* ============================================================
 * Toolion 示例项目定义（新建独立文件，被工作区引导与工具页加载器引用）
 * ------------------------------------------------------------
 * - 纯静态定义，不含用户数据；示例数据均为 /batch-workspace/demo-data/ 下的公开资源
 * - 数据结构：{ 工作区类型: [ {id,key,name,templateName,icon,desc,duration,steps[]} ] }
 * - steps[i]: { tool, label, demoData:[url...], demoMode:'single'|'left-right', hint, upstream }
 *   demoData 为空表示该步骤沿用上一步的流转结果（不预置文件）
 * ============================================================ */
(function () {
  'use strict';

  var DATA_BASE = '/batch-workspace/demo-data/';

  var EC = DATA_BASE + 'ecommerce/';
  var FIN = DATA_BASE + 'finance/';

  var DEMO_PROJECTS = {
    ecommerce: [
      {
        id: 'demo-ecommerce-new-product',
        key: 'new-product',
        name: '示例：电商上新流程',
        templateName: '上新流程（示例）',
        icon: '🛒',
        desc: '图片 → 表格 → 文案 → 合规 → 利润',
        duration: 180,
        steps: [
          { tool: 'image-studio', label: '主图处理', demoData: [EC + 'new-product/images/01.jpg', EC + 'new-product/images/02.jpg', EC + 'new-product/images/03.jpg'], demoMode: 'single', upstream: null, hint: '点击「打开工具」，会自动加载 3 张示例商品图，体验批量裁切/压缩/加水印' },
          { tool: 'sku-studio', label: 'SKU 清洗', demoData: [EC + 'new-product/sku.xlsx'], demoMode: 'single', upstream: 'image-studio', hint: '示例数据已填入，点击「本地执行」清洗表格' },
          { tool: 'copy-studio', label: '文案生成', demoData: null, demoMode: 'single', upstream: 'sku-studio', hint: '上一步的清洗结果已自动传入，勾选平台，点击「批量生成」' },
          { tool: 'compliance-studio', label: '合规预检', demoData: null, demoMode: 'single', upstream: 'copy-studio', hint: '上一步的文案已自动传入，点击「执行扫描」查看合规结果' },
          { tool: 'profit-studio', label: '利润测算', demoData: [EC + 'new-product/costs.xlsx'], demoMode: 'single', upstream: 'sku-studio', hint: '示例数据已填入，点击「批量计算」查看利润洞察' }
        ]
      },
      {
        id: 'demo-ecommerce-profit-analysis',
        key: 'profit-analysis',
        name: '示例：电商利润分析',
        templateName: '利润分析（示例）',
        icon: '📊',
        desc: '直接体验利润测算 + 洞察报告',
        duration: 60,
        steps: [
          { tool: 'profit-studio', label: '利润测算', demoData: [EC + 'profit-analysis/sku.xlsx'], demoMode: 'single', upstream: null, hint: '点击「打开工具」看示例数据，点击「批量计算」查看利润洞察和分享卡片' }
        ]
      },
      {
        id: 'demo-ecommerce-store-move',
        key: 'store-move',
        name: '示例：电商搬店流程',
        templateName: '搬店流程（示例）',
        icon: '🏪',
        desc: 'SKU → 文案 → 合规',
        duration: 120,
        steps: [
          { tool: 'sku-studio', label: 'SKU 迁移清洗', demoData: [EC + 'store-move/taobao-export.xlsx'], demoMode: 'single', upstream: null, hint: '示例数据已填入，选择「淘宝 → 拼多多」模板，点击「本地执行」' },
          { tool: 'copy-studio', label: '文案生成', demoData: null, demoMode: 'single', upstream: 'sku-studio', hint: '上一步的清洗结果已自动传入，选择「拼多多」，点击「批量生成」' },
          { tool: 'compliance-studio', label: '合规预检', demoData: null, demoMode: 'single', upstream: 'copy-studio', hint: '上一步的文案已自动传入，点击「执行扫描」查看合规结果' }
        ]
      }
    ],
    finance: [
      {
        id: 'demo-finance-monthly-reconciliation',
        key: 'monthly-reconciliation',
        name: '示例：财务月度对账',
        templateName: '月度对账（示例）',
        icon: '💰',
        desc: '流水 → 对账 → 脱敏',
        duration: 120,
        steps: [
          { tool: 'reconciliation-studio', label: '银行流水对账', demoData: [FIN + 'monthly-reconciliation/bank-flow.xlsx', FIN + 'monthly-reconciliation/erp-ledger.xlsx'], demoMode: 'left-right', upstream: null, hint: '点击「打开工具」，示例数据已填入。左侧是银行流水，右侧是账面凭证。点击「执行对账」' },
          { tool: 'reconciliation-studio', label: '查看对账结果', demoData: null, demoMode: 'single', upstream: 'reconciliation-studio', hint: '查看对账结果：匹配成功、单边账。导出对账底稿' },
          { tool: 'data-masking-studio', label: '脱敏外发（可选）', demoData: null, demoMode: 'single', upstream: 'reconciliation-studio', hint: '上一步的结果已自动传入，点击「执行脱敏」体验财务数据外发脱敏' }
        ]
      },
      {
        id: 'demo-finance-invoice-check',
        key: 'invoice-check',
        name: '示例：财务发票核对',
        templateName: '发票核对（示例）',
        icon: '🧾',
        desc: '税局明细 + 内部收票',
        duration: 90,
        steps: [
          { tool: 'reconciliation-invoice', label: '发票核对', demoData: [FIN + 'invoice-check/tax-invoices.xlsx', FIN + 'invoice-check/internal-receipts.xlsx'], demoMode: 'left-right', upstream: null, hint: '点击「打开工具」，示例数据已填入。左侧是税局发票明细，右侧是内部收票记录。点击「执行对账」' },
          { tool: 'reconciliation-invoice', label: '查看差异', demoData: null, demoMode: 'single', upstream: 'reconciliation-invoice', hint: '查看差异：缺票、重票、金额不符。导出差异台账' }
        ]
      },
      {
        id: 'demo-finance-data-masking',
        key: 'data-masking',
        name: '示例：财务数据脱敏',
        templateName: '数据脱敏（示例）',
        icon: '🔒',
        desc: '直接体验批量脱敏 + 分享卡片',
        duration: 60,
        steps: [
          { tool: 'data-masking-studio', label: '批量脱敏', demoData: [FIN + 'data-masking/finance-data.xlsx'], demoMode: 'single', upstream: null, hint: '点击「打开工具」看示例数据，点击「执行脱敏」查看脱敏报告和分享卡片' }
        ]
      }
    ]
  };

  /* 每个示例的「轻量度」文案：步骤数 · 耗时 · 是否带数据 */
  function stepCount(def) { return def.steps.length; }
  function durationText(def) {
    var sec = def.duration || def.steps.length * 60;
    var min = Math.max(1, Math.round(sec / 60));
    return '约 ' + min + ' 分钟';
  }
  function hasData(def) {
    return def.steps.some(function (s) { return s.demoData && s.demoData.length; });
  }
  function metaText(def) {
    return stepCount(def) + ' 个步骤 · ' + durationText(def) + (hasData(def) ? ' · 已预置示例数据' : '');
  }

  window.ToolionDemoProjects = {
    dataBase: DATA_BASE,
    all: DEMO_PROJECTS,
    forWorkspace: function (type) { return DEMO_PROJECTS[type] || []; },
    find: function (type, id) {
      var list = DEMO_PROJECTS[type] || [];
      for (var i = 0; i < list.length; i++) { if (list[i].id === id || list[i].key === id) return list[i]; }
      return null;
    },
    stepCount: stepCount,
    durationText: durationText,
    hasData: hasData,
    metaText: metaText
  };
})();
