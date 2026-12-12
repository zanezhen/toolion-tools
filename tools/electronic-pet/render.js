/**
 * render.js —— Canvas 绘制（M2：精灵图集版）
 *
 * 只负责"把状态画出来"，不改状态、不读存储、不碰按钮。
 * 宠物本体从 sprites.js 的图集里按帧 drawImage 取，其余（阴影、粒子、
 * 整体 bob）逻辑与原版一致。
 */

import { createSpriteSheet, COLS, ROW } from './sprites.js';

const FRAME_MS = {
  happy: 420,
  hungry: 220,
  dirty: 320,
  sad: 520
};

function pickState(stats) {
  if (stats.hunger < 30) return 'hungry';
  if (stats.clean < 30) return 'dirty';
  if (stats.mood < 30) return 'sad';
  return 'happy';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const sprites = createSpriteSheet();

  let W = 0;
  let H = 0;
  let dpr = 1;
  let reduceMotion = false;
  try {
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) { /* 老浏览器忽略 */ }

  const particles = [];
  const motionScale = () => (reduceMotion ? 0.25 : 1);

  const PARTICLE_COLORS = {
    feed:  ['#f59e0b', '#fbbf24', '#fb923c'],
    play:  ['#38bdf8', '#a78bfa', '#34d399'],
    clean: ['#7dd3fc', '#bae6fd', '#e0f2fe']
  };
  const PARTICLE_SHAPES = { feed: 'heart', play: 'star', clean: 'bubble' };

  /* ---------- 尺寸 ---------- */
  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------- 粒子 ---------- */
  function spawnParticles(kind, x, y) {
    const colors = PARTICLE_COLORS[kind] || PARTICLE_COLORS.play;
    const shape = PARTICLE_SHAPES[kind] || 'star';
    for (let i = 0; i < 9; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -1.1 - Math.random() * 1.9,
        life: 1,
        decay: 0.012 + Math.random() * 0.012,
        size: 4 + Math.random() * 4.5,
        color: colors[i % colors.length],
        shape,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.16
      });
    }
  }

  function updateParticles(dt) {
    const k = dt / 16.67;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * k;
      p.y += p.vy * k;
      p.vy += 0.045 * k;
      p.rot += p.vr * k;
      p.life -= p.decay * k;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawHeart(c, s) {
    c.beginPath();
    c.moveTo(0, s * 0.42);
    c.bezierCurveTo(-s, -s * 0.35, -s * 0.42, -s, 0, -s * 0.42);
    c.bezierCurveTo(s * 0.42, -s, s, -s * 0.35, 0, s * 0.42);
    c.fill();
  }

  function drawStarShape(c, s, n) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? s : s * 0.44;
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'heart') drawHeart(ctx, p.size);
      else if (p.shape === 'star') drawStarShape(ctx, p.size, 5);
      else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ---------- 主绘制 ---------- */
  function draw(s, now) {
    ctx.clearRect(0, 0, W, H);
    if (!W || !H) return;

    const state = pickState(s.stats);
    const frame = Math.floor(now / FRAME_MS[state]) % COLS;

    const cx = W / 2;
    const baseR = Math.min(W, H) * 0.185;
    const bob = Math.sin(now / 1600) * 3 * motionScale();
    const cy = H * 0.58 + bob;

    // 地面阴影（sprite 帧里不含阴影，在这里画）
    ctx.beginPath();
    ctx.ellipse(cx, H * 0.58 + baseR * 1.18, baseR * 0.92, baseR * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.10)';
    ctx.fill();

    // 从图集取帧
    // sprite 里身体直径约 0.66 * CELL，要让它等于 2 * baseR，所以放大倍数约 3.0
    const drawSize = baseR * 3.0;
    const sx = frame * sprites.cell;
    const sy = ROW[state] * sprites.cell;
    const dx = cx - drawSize / 2;
    const dy = cy - drawSize * 0.56;

    ctx.drawImage(
      sprites.canvas,
      sx, sy, sprites.cell, sprites.cell,
      dx, dy, drawSize, drawSize
    );

    drawParticles();
  }

  /* ---------- 尺寸监听 ---------- */
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resize).observe(canvas.parentElement);
  } else {
    window.addEventListener('resize', resize);
  }
  resize();

  return {
    resize,
    draw,
    spawnParticles,
    updateParticles,
    get width() { return W; },
    get height() { return H; }
  };
}