/**
 * store.js —— 本地存档
 *
 * 单只宠物状态约 300 字节，写入频率是"每次交互一次"，远低于 localStorage 的
 * 性能边界。IndexedDB 是过度设计，等真要做多宠物或历史记录再换。
 */

import { createPet, clamp, RULES } from './state.js';

export const STORAGE_KEY = 'toolion.pet.v1';

export function save(s) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch (e) {
    // 隐私模式或配额满，静默失败，不打断游戏
    return false;
  }
}

export function load() {
  let raw = null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  if (!raw) return null;

  let data = null;
  try { data = JSON.parse(raw); } catch (e) { return null; }
  if (!data || typeof data !== 'object') return null;

  return migrate(data);
}

/**
 * 补默认字段、修正越界数值，不丢用户数据。
 * 以后加字段只需在这里补，版本号不用强行升。
 */
export function migrate(old) {
  const base = createPet();
  const stats = old.stats || {};

  return {
    version: 1,
    id: old.id || base.id,
    name: old.name || base.name,
    bornAt: old.bornAt || base.bornAt,
    lastUpdatedAt: old.lastUpdatedAt || base.lastUpdatedAt,
    lastInteractionAt: old.lastInteractionAt || base.lastInteractionAt,
    lastSeenAt: old.lastSeenAt || old.lastInteractionAt || base.lastSeenAt,
    stats: {
      hunger: clamp(Number(stats.hunger) || base.stats.hunger, RULES.floor, 100),
      mood:   clamp(Number(stats.mood)   || base.stats.mood,   RULES.floor, 100),
      clean:  clamp(Number(stats.clean)  || base.stats.clean,  RULES.floor, 100)
    },
    meta: { totalActions: (old.meta && old.meta.totalActions) || 0 }
  };
}

export function clear() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
}