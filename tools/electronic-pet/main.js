/**
 * main.js —— 装配与生命周期
 *
 * 唯一知道所有模块的地方。状态推导、渲染、交互、存储在这里被串起来。
 *
 * 核心约定：tick() 是纯函数，主循环每帧调用它得到"此刻宠物应该是什么样"，
 * 但只在交互和页面隐藏时落盘。标签页休眠、浏览器后台、离线三天，
 * 恢复时 tick 自动算出正确结果，不需要任何补帧逻辑。
 */

import {
  createPet, tick, applyAction, offlineReaction, markSeen, HOUR
} from './state.js';
import { save, load } from './store.js';
import { createRenderer } from './render.js';
import {
  createBubble, bindActions, randomActionLine, createStatsView
} from './ui.js';

function t(k) { return (window.I18n && window.I18n.t) ? window.I18n.t(k) : k; }

/* ---------------- DOM ---------------- */

const canvas   = document.getElementById('pet-canvas');
const bubbleEl = document.getElementById('pet-bubble');
const statsEl  = document.getElementById('pet-stats');
const buttons  = document.querySelectorAll('.pet-btn');

/* ---------------- 装配 ---------------- */

const renderer = createRenderer(canvas);
const bubble   = createBubble(bubbleEl);
const statsView = createStatsView(statsEl);

let pet = null;

/* ---------------- 动作 ---------------- */

bindActions(buttons, (name) => {
  const now = Date.now();
  pet = applyAction(pet, name, now);
  save(pet);

  bubble.show(randomActionLine(name), 1800);
  renderer.spawnParticles(name, renderer.width / 2, renderer.height * 0.55);
  statsView.update(pet.stats);
});

/* ---------------- 主循环 ---------------- */

let lastFrame = 0;
let lastDomUpdate = 0;
let lastAmbient = 0;

function checkAmbientBubble(now, view) {
  if (now - lastAmbient < 22000) return;
  if (bubble.isActive()) return;

  if (view.stats.hunger < 30) {
    bubble.show(t('ep_hungry'), 1600);
    lastAmbient = now;
  } else if (view.stats.clean < 30) {
    bubble.show(t('ep_itchy'), 1600);
    lastAmbient = now;
  } else if (view.stats.mood < 30) {
    bubble.show(t('ep_sad'), 1600);
    lastAmbient = now;
  }
}

function frame(now) {
  if (!lastFrame) lastFrame = now;
  const dt = Math.min(50, now - lastFrame);
  lastFrame = now;

  // 每帧推导，不保存
  const view = tick(pet, Date.now());

  renderer.updateParticles(dt);
  renderer.draw(view, now);

  if (now - lastDomUpdate > 260) {
    lastDomUpdate = now;
    statsView.update(view.stats);
    checkAmbientBubble(now, view);
  }

  requestAnimationFrame(frame);
}

/* ---------------- 启动 ---------------- */

function boot() {
  const now = Date.now();
  const loaded = load();

  if (!loaded) {
    pet = createPet(now);
    save(pet);
    setTimeout(() => {
      bubble.show(t('ep_hello').replace('{name}', pet.name), 3200);
    }, 400);
  } else {
    const away = now - (loaded.lastSeenAt || loaded.lastInteractionAt || now);
    const reaction = offlineReaction(away);

    pet = markSeen(loaded, now);
    save(pet);

    if (reaction) {
      setTimeout(() => bubble.show(reaction.line, 3400), 400);
    }
  }

  statsView.update(tick(pet, now).stats);
  requestAnimationFrame(frame);
}

boot();

/* ---------------- 生命周期 ---------------- */

document.addEventListener('visibilitychange', () => {
  const now = Date.now();

  if (document.visibilityState === 'visible') {
    // 回来：按 lastSeenAt 算离线时长，给情绪反馈
    const away = now - (pet.lastSeenAt || pet.lastInteractionAt || now);
    const reaction = offlineReaction(away);

    pet = markSeen(pet, now);
    save(pet);

    if (reaction) {
      bubble.show(reaction.line, 3400);
      renderer.spawnParticles('play', renderer.width / 2, renderer.height * 0.5);
    }
  } else {
    // 离开：只更新 lastSeenAt，不动交互统计
    pet = markSeen(pet, now);
    save(pet);
  }
});

window.addEventListener('pagehide', () => {
  pet = markSeen(pet, Date.now());
  save(pet);
});