/*!
 * Toolion 分享卡片 · 模板配置 v1.0.0
 * 纯配置层：定义各工具的卡片标题、KPI 取数与洞察挑选规则。
 * 不含渲染逻辑；不依赖 DOM 事件；不发起任何网络请求。
 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.ToolionShareTemplates) return;

  /* KPI 取数约定：
   *   from:'stats' → 在该洞察 detail.stats 中按 key 取 value
   *   from:'title' → 从 title 文本提取第 nth 个数值（默认第 1 个）
   *   from:'desc'  → 从 desc 文本提取第 nth 个数值（默认第 1 个）
   *   from:'count' → 从 title 提取数字并附加 unit；洞察不存在时用 fallback
   *   unit         → 可选，数值后缀（如「列」「个」）
   * sections 里的 prio 越小越优先；紧凑版只保留 prio <= 1 的段落（最多 3 段）。
   */
  var TEMPLATES = {
    'profit-studio': {
      tool: 'profit-studio',
      toolLabel: '📊 电商利润批量测算',
      titleSuffix: '利润洞察',
      textTitle: '利润盘点',
      kpis: [
        { label: '平均净利率', insight: 'profit_overview', from: 'title' },
        { label: '平均净利', insight: 'profit_overview', from: 'stats', key: '平均净利' },
        { label: '亏损 SKU', insight: 'profit_loss_alert', from: 'count', unit: '个', fallback: '0 个' }
      ],
      sections: [
        { id: 'profit_loss_alert', kind: 'items', max: 3, prio: 0 },
        { id: 'profit_top_skus', kind: 'items', max: 3, prio: 1 },
        { id: 'profit_distribution', kind: 'buckets', prio: 3 }
      ]
    },

    'reconciliation-studio': {
      tool: 'reconciliation-studio',
      toolLabel: '🔍 多平台财务账单对账',
      titleSuffix: '对账报告',
      textTitle: '对账',
      kpis: [
        { label: '匹配率', insight: 'rec_match_rate', from: 'title' }
      ],
      statsFrom: 'rec_match_rate',
      sections: [
        { id: 'rec_diff_alert', kind: 'text', prio: 0 },
        { id: 'rec_diff_category', kind: 'categories', prio: 2 },
        { id: 'rec_suggestion_tolerance', kind: 'text', prio: 3 }
      ]
    },

    'compliance-studio': {
      tool: 'compliance-studio',
      toolLabel: '🛡️ 电商合规批量预检',
      titleSuffix: '合规预检报告',
      textTitle: '合规',
      kpis: [
        { label: '合规率', insight: 'comp_compliance_rate', from: 'title' },
        { label: '需整改', insight: 'comp_compliance_rate', from: 'stats', key: '需整改' },
        { label: '高风险', insight: 'comp_compliance_rate', from: 'stats', key: '高风险' }
      ],
      sections: [
        { id: 'comp_high_risk', kind: 'items', max: 5, prio: 0 },
        { id: 'comp_field_distribution', kind: 'buckets', prio: 2 },
        { id: 'comp_batch_suggestion', kind: 'text', prio: 3 }
      ]
    },

    'data-masking-studio': {
      tool: 'data-masking-studio',
      toolLabel: '🔒 批量数据脱敏',
      titleSuffix: '数据脱敏报告',
      textTitle: '脱敏',
      kpis: [
        { label: '脱敏列数', insight: 'mask_overview', from: 'title', nth: 1, unit: '列' },
        { label: '影响单元格', insight: 'mask_overview', from: 'title', nth: 2, unit: '个' },
        { label: '数据行数', insight: 'mask_overview', from: 'desc', nth: 1, unit: '行' }
      ],
      sections: [
        { id: 'mask_risk_reminder', kind: 'text', prio: 0 },
        { id: 'mask_overview', kind: 'columns', prio: 1 },
        { id: 'mask_column_distribution', kind: 'buckets', prio: 3 }
      ]
    }
  };

  window.ToolionShareTemplates = {
    version: '1.0.0',
    all: TEMPLATES,
    get: function (tool) { return TEMPLATES[tool] || null; }
  };
})();
