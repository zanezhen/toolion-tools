/**
 * ui.js —— DOM 交互层
 *
 * 三件事：气泡控制、按钮绑定与冷却、状态条更新。
 * 不碰 Canvas、不碰存储、不做状态计算。
 */

import { ACTIONS, ACTION_LINES } from './state.js';

const IS_EN = /^\/en(\/|$)/.test(typeof location !== 'undefined' ? location.pathname : '');

/* ---------------- 气泡 ---------------- */

/**
 * 气泡控制器。show() 会打断当前气泡，保证最新台词优先。
 * 同时负责"是否正在显示"，供主循环判断能否插播 ambient 台词。
 */
export function createBubble(el) {
  let timer = 0;

  function show(text, ms = 2200) {
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => {
      el.classList.remove('show');
    }, ms);
  }

  function isActive() {
    return el.classList.contains('show');
  }

  function hide() {
    clearTimeout(timer);
    el.classList.remove('show');
  }

  return { show, isActive, hide };
}

/* ---------------- 按钮 ---------------- */

/**
 * 绑定三个动作按钮。冷却在 UI 层处理，避免污染状态模型。
 * onAction(name) 由调用方决定做什么（推进状态、存盘、放粒子…）。
 */
export function bindActions(buttons, onAction) {
  const cooldowns = {};

  for (const btn of buttons) {
    const name = btn.dataset.action;

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();

      const now = Date.now();
      if ((cooldowns[name] || 0) > now) return;

      const cfg = ACTIONS[name];
      if (!cfg) return;

      cooldowns[name] = now + cfg.cooldown;
      btn.disabled = true;
      setTimeout(() => { btn.disabled = false; }, cfg.cooldown);

      onAction(name);
    });
  }

  return { cooldowns };
}

/** 取一条随机动作台词 */
export function randomActionLine(name) {
  const lines = ACTION_LINES[name];
  if (!lines || !lines.length) return '';
  return lines[(Math.random() * lines.length) | 0];
}

/* ---------------- 状态条 ---------------- */

const STAT_LABELS = IS_EN
  ? { hunger: 'Fullness', mood: 'Mood', clean: 'Cleanliness' }
  : { hunger: '饱腹', mood: '心情', clean: '清洁' };

/**
 * 更新三条状态条，并把数值同步到 aria-label。
 * 默认不显示数字——让玩家通过宠物行为读状态，是轻量版的核心体验。
 */
export function createStatsView(rootEl) {
  const fills = {
    hunger: rootEl.querySelector('[data-fill="hunger"]'),
    mood:   rootEl.querySelector('[data-fill="mood"]'),
    clean:  rootEl.querySelector('[data-fill="clean"]')
  };

  function update(stats) {
    const parts = [];

    for (const k of ['hunger', 'mood', 'clean']) {
      const v = stats[k];
      const el = fills[k];
      if (el) {
        el.style.width = v.toFixed(1) + '%';
        el.classList.toggle('warn', v < 55 && v >= 30);
        el.classList.toggle('low', v < 30);
      }
      parts.push(`${STAT_LABELS[k]} ${Math.round(v)}%`);
    }

    rootEl.setAttribute('aria-label', (IS_EN ? 'Pet stats: ' : '宠物状态：') + parts.join(IS_EN ? ', ' : '，'));
  }

  return { update };
}