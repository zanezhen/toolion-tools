/**
 * state.js —— 纯状态模型
 *
 * 这个模块是整个产品的灵魂：所有函数都是纯函数，不碰 DOM、不碰 localStorage、
 * 不读系统时间（时间一律由调用方传入）。这样任何一帧的状态都可以被重放和测试。
 */

export const HOUR = 3600000;

export const IS_EN = /^\/en(\/|$)/.test(typeof location !== 'undefined' ? location.pathname : '');

export const RULES = {
  hungerDecayPerHour: 5,      // 100 → 8 约 18 小时
  moodDecayPerHour: 4,
  cleanDecayPerHour: 3,
  hungryThreshold: 30,        // 低于此值心情加速下降
  moodPenaltyWhenHungry: 1.5,
  floor: 8                    // 永远不低于 8，不会死、不会归零
};

export const ACTIONS = {
  feed:  { effect: { hunger: +28, clean: -6 },           cooldown: 2000 },
  play:  { effect: { mood: +22, hunger: -8, clean: -4 }, cooldown: 3000 },
  clean: { effect: { clean: +35, mood: +4 },             cooldown: 4000 }
};

export const ACTION_LINES = IS_EN ? {
  feed:  ['Yum!', 'More, please~', 'Nom nom nom...', 'Thanks for the food!'],
  play:  ['So happy!', 'Again, again!', 'Hehe~', 'Spinning around~'],
  clean: ['So fresh!', 'Comfy~', 'Sparkling clean!', 'All clean now~']
} : {
  feed:  ['好吃！', '还想再来一份～', '嚼嚼嚼…', '谢谢投喂！'],
  play:  ['好开心！', '再来一次嘛！', '嘿嘿～', '转圈圈～'],
  clean: ['清爽多了！', '舒服～', '闪闪发光！', '洗白白啦～']
};

export const OFFLINE_LINES = IS_EN ? {
  happy:     'You are back~',
  sulk:      '...Hmph, I was not waiting for you.',
  overjoyed: '!!! You are finally here!'
} : {
  happy:     '你回来啦～',
  sulk:      '……哼，才没有等你。',
  overjoyed: '！！！你终于来了！'
};

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function makeId() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch (e) { /* 非安全上下文忽略 */ }
  return 'p' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * 新建一只宠物。
 * lastUpdatedAt   —— 衰减计算基准
 * lastInteractionAt —— 交互统计基准
 * lastSeenAt      —— 离线反应基准（页面隐藏/卸载时写入）
 */
export function createPet(now = Date.now()) {
  return {
    version: 1,
    id: makeId(),
    name: IS_EN ? 'Dumpling' : '团子',
    bornAt: now,
    lastUpdatedAt: now,
    lastInteractionAt: now,
    lastSeenAt: now,
    stats: { hunger: 80, mood: 80, clean: 80 },
    meta: { totalActions: 0 }
  };
}

/**
 * 把状态推进到 now。纯函数：不写存储、不触发副作用。
 * 渲染循环每帧调用它得到"此刻宠物应该是什么样"，但不保存。
 */
export function tick(s, now) {
  const h = (now - s.lastUpdatedAt) / HOUR;
  if (!(h > 0)) return s;

  const hunger = clamp(s.stats.hunger - RULES.hungerDecayPerHour * h, RULES.floor, 100);
  const clean  = clamp(s.stats.clean  - RULES.cleanDecayPerHour  * h, RULES.floor, 100);
  const penalty = hunger < RULES.hungryThreshold ? RULES.moodPenaltyWhenHungry : 1;
  const mood = clamp(s.stats.mood - RULES.moodDecayPerHour * h * penalty, RULES.floor, 100);

  return {
    ...s,
    lastUpdatedAt: now,
    stats: { hunger, mood, clean }
  };
}

/** 执行一次交互 */
export function applyAction(s, name, now = Date.now()) {
  const cfg = ACTIONS[name];
  if (!cfg) return s;

  const next = tick(s, now);
  const stats = { ...next.stats };
  for (const k of Object.keys(cfg.effect)) {
    stats[k] = clamp(stats[k] + cfg.effect[k], RULES.floor, 100);
  }

  return {
    ...next,
    stats,
    lastInteractionAt: now,
    meta: { ...next.meta, totalActions: (next.meta.totalActions || 0) + 1 }
  };
}

/**
 * 离线时长 → 情绪反应。
 * 用情绪反应替代打卡惩罚，这是"零负担"定位的核心机制。
 */
export function offlineReaction(awayMs) {
  const min = awayMs / 60000;
  if (!(min >= 1))  return null;   // 离开不到 1 分钟，不打扰
  if (min < 240)    return { kind: 'happy',     line: OFFLINE_LINES.happy };      // 1 分钟 – 4 小时
  if (min < 1440)   return { kind: 'sulk',      line: OFFLINE_LINES.sulk };       // 4 小时 – 24 小时
  return                   { kind: 'overjoyed', line: OFFLINE_LINES.overjoyed };  // 24 小时以上
}

/** 记录"最后见到用户的时间"，用于下次计算离线时长 */
export function markSeen(s, now = Date.now()) {
  const next = tick(s, now);
  return { ...next, lastSeenAt: now };
}