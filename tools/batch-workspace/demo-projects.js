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
        name: 'Example: E-commerce New Product Flow',
        templateName: 'New Product Flow (Example)',
        icon: '🛒',
        desc: 'Images → Spreadsheet → Copy → Compliance → Profit',
        duration: 180,
        steps: [
          { tool: 'image-studio', label: 'Main Image Processing', demoData: [EC + 'new-product/images/01.jpg', EC + 'new-product/images/02.jpg', EC + 'new-product/images/03.jpg'], demoMode: 'single', upstream: null, hint: 'Click "Open Tool" to automatically load 3 sample product images and experience batch cropping/compression/watermarking' },
          { tool: 'sku-studio', label: 'SKU Cleaning', demoData: [EC + 'new-product/sku.xlsx'], demoMode: 'single', upstream: 'image-studio', hint: 'Sample data has been filled in; click "Run Locally" to clean the spreadsheet' },
          { tool: 'copy-studio', label: 'Copy Generation', demoData: null, demoMode: 'single', upstream: 'sku-studio', hint: 'The cleaning result from the previous step has been passed in automatically. Check the platform and click "Batch Generate"' },
          { tool: 'compliance-studio', label: 'Compliance Pre-check', demoData: null, demoMode: 'single', upstream: 'copy-studio', hint: 'The copy from the previous step has been passed in automatically; click "Run Scan" to view the compliance result' },
          { tool: 'profit-studio', label: 'Profit Calculation', demoData: [EC + 'new-product/costs.xlsx'], demoMode: 'single', upstream: 'sku-studio', hint: 'Sample data has been filled in; click "Batch Calculate" to view profit insights' }
        ]
      },
      {
        id: 'demo-ecommerce-profit-analysis',
        key: 'profit-analysis',
        name: 'Example: E-commerce Profit Analysis',
        templateName: 'Profit Analysis (Example)',
        icon: '📊',
        desc: 'Directly experience profit calculation + insight report',
        duration: 60,
        steps: [
          { tool: 'profit-studio', label: 'Profit Calculation', demoData: [EC + 'profit-analysis/sku.xlsx'], demoMode: 'single', upstream: null, hint: 'Click "Open Tool" to view sample data, then click "Batch Calculate" to view profit insights and the sharing card' }
        ]
      },
      {
        id: 'demo-ecommerce-store-move',
        key: 'store-move',
        name: 'Example: E-commerce Store Migration Flow',
        templateName: 'Store Migration Flow (Example)',
        icon: '🏪',
        desc: 'SKU → Copy → Compliance',
        duration: 120,
        steps: [
          { tool: 'sku-studio', label: 'SKU Migration Cleaning', demoData: [EC + 'store-move/taobao-export.xlsx'], demoMode: 'single', upstream: null, hint: 'Sample data has been filled in. Select the "Taobao → Pinduoduo" template and click "Run Locally"' },
          { tool: 'copy-studio', label: 'Copy Generation', demoData: null, demoMode: 'single', upstream: 'sku-studio', hint: 'The cleaning result from the previous step has been passed in automatically. Select "Pinduoduo" and click "Batch Generate"' },
          { tool: 'compliance-studio', label: 'Compliance Pre-check', demoData: null, demoMode: 'single', upstream: 'copy-studio', hint: 'The copy from the previous step has been passed in automatically; click "Run Scan" to view the compliance result' }
        ]
      }
    ],
    finance: [
      {
        id: 'demo-finance-monthly-reconciliation',
        key: 'monthly-reconciliation',
        name: 'Example: Finance Monthly Reconciliation',
        templateName: 'Monthly Reconciliation (Example)',
        icon: '💰',
        desc: 'Statements → Reconciliation → Masking',
        duration: 120,
        steps: [
          { tool: 'reconciliation-studio', label: 'Bank Statement Reconciliation', demoData: [FIN + 'monthly-reconciliation/bank-flow.xlsx', FIN + 'monthly-reconciliation/erp-ledger.xlsx'], demoMode: 'left-right', upstream: null, hint: 'Click "Open Tool"; sample data has been filled in. The left side is bank statements, and the right side is ledger vouchers. Click "Run Reconciliation"' },
          { tool: 'reconciliation-studio', label: 'View Reconciliation Result', demoData: null, demoMode: 'single', upstream: 'reconciliation-studio', hint: 'View the reconciliation result: successful matches and one-sided entries. Export the reconciliation working paper' },
          { tool: 'data-masking-studio', label: 'Masking for Outbound Sharing (Optional)', demoData: null, demoMode: 'single', upstream: 'reconciliation-studio', hint: 'The result from the previous step has been passed in automatically; click "Run Masking" to experience masking of financial data for outbound sharing' }
        ]
      },
      {
        id: 'demo-finance-invoice-check',
        key: 'invoice-check',
        name: 'Example: Finance Invoice Verification',
        templateName: 'Invoice Verification (Example)',
        icon: '🧾',
        desc: 'Tax Bureau details + internal receipts',
        duration: 90,
        steps: [
          { tool: 'reconciliation-invoice', label: 'Invoice Verification', demoData: [FIN + 'invoice-check/tax-invoices.xlsx', FIN + 'invoice-check/internal-receipts.xlsx'], demoMode: 'left-right', upstream: null, hint: 'Click "Open Tool"; sample data has been filled in. The left side is tax bureau invoice details, and the right side is internal receipt records. Click "Run Reconciliation"' },
          { tool: 'reconciliation-invoice', label: 'View Differences', demoData: null, demoMode: 'single', upstream: 'reconciliation-invoice', hint: 'View differences: missing invoices, duplicate invoices, and amount mismatches. Export the difference ledger' }
        ]
      },
      {
        id: 'demo-finance-data-masking',
        key: 'data-masking',
        name: 'Example: Finance Data Masking',
        templateName: 'Data Masking (Example)',
        icon: '🔒',
        desc: 'Directly experience batch masking + sharing card',
        duration: 60,
        steps: [
          { tool: 'data-masking-studio', label: 'Batch Masking', demoData: [FIN + 'data-masking/finance-data.xlsx'], demoMode: 'single', upstream: null, hint: 'Click "Open Tool" to view sample data, then click "Run Masking" to view the masking report and sharing card' }
        ]
      }
    ]
  };

  /* 每个示例的「轻量度」文案：步骤数 · 耗时 · 是否带数据 */
  function stepCount(def) { return def.steps.length; }
  function durationText(def) {
    var sec = def.duration || def.steps.length * 60;
    var min = Math.max(1, Math.round(sec / 60));
    return 'Approx. ' + min + ' min';
  }
  function hasData(def) {
    return def.steps.some(function (s) { return s.demoData && s.demoData.length; });
  }
  function metaText(def) {
    return stepCount(def) + ' steps · ' + durationText(def) + (hasData(def) ? ' · Sample data pre-loaded' : '');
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
