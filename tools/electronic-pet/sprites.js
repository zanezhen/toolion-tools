/**
 * sprites.js —— 运行时生成的精灵图集（粉红果冻精修版）
 */

export const CELL = 96;
export const COLS = 4;
export const ROWS = 4;

export const ROW = { happy: 0, hungry: 1, dirty: 2, sad: 3 };

const INK = '#3d1c24'; // 深红褐色眼珠

// 主色调配置
const BASE_PINK = '255, 158, 169';
const SHADOW_PINK = '252, 165, 165';

const STATE_CFG = {
  happy:  { eye: 'open', mouth: 'smile', blush: 0.65, dirt: false, tilt: 0 },
  hungry: { eye: 'wide', mouth: 'open',  blush: 0.25, dirt: false, tilt: 0 },
  dirty:  { eye: 'side', mouth: 'flat',  blush: 0.3,  dirt: true,  tilt: 0 },
  sad:    { eye: 'half', mouth: 'frown', blush: 0.1,  dirt: false, tilt: 0.05 }
};

const ORDER = ['happy', 'hungry', 'dirty', 'sad'];

export function createSpriteSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = CELL * COLS;
  canvas.height = CELL * ROWS;
  const ctx = canvas.getContext('2d');

  for (let row = 0; row < ROWS; row++) {
    const state = ORDER[row];
    for (let col = 0; col < COLS; col++) {
      paintFrame(ctx, col * CELL, row * CELL, state, col);
    }
  }

  return { canvas, cell: CELL, cols: COLS, rows: ROWS };
}

/* ==================================================================
 * 绘制单帧
 * ================================================================== */

function paintFrame(ctx, ox, oy, state, frame) {
  const cfg = STATE_CFG[state];

  ctx.save();
  ctx.translate(ox, oy);

  // 身体中心稍微偏下一点，给耳朵留空间
  const cx = CELL / 2;
  const cy = CELL * 0.56;
  const R = CELL * 0.31;
  const t = frame / COLS;

  // 呼吸动效：稍微改变拉伸
  const breathe = 1 + Math.sin(t * Math.PI * 2) * 0.025;
  
  ctx.translate(cx, cy);
  ctx.rotate(cfg.tilt);

  // 1. 画尾巴（在身体下层）
  drawTail(ctx, R, t, breathe);

  // 2. 画身体（包含耳朵，解决镂空问题）
  drawBody(ctx, R, breathe);

  // 3. 画小爪子（在身体前层）
  drawPaws(ctx, R, t, breathe);

  // 4. 腮红（在五官下层，边缘模糊融入脸颊）
  if (cfg.blush > 0) {
    ctx.save();
    ctx.filter = `blur(${R * 0.12}px)`;
    ctx.fillStyle = `rgba(255, 90, 110, ${cfg.blush})`;
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sign * R * 0.45, R * 0.18, R * 0.16, R * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. 五官
  drawEyes(ctx, R, cfg.eye, frame);
  drawMouth(ctx, R, cfg.mouth, frame);

  // 6. 脏点
  if (cfg.dirt) {
    drawDirt(ctx, R, frame);
  }

  ctx.restore(); // 恢复 rotate/translate
  ctx.restore(); // 恢复 ox/oy
}

/* ==================================================================
 * 零件绘制
 * ================================================================== */

function drawBody(ctx, R, breathe) {
  // 身体底部的阴影
  ctx.beginPath();
  ctx.ellipse(0, R * 0.8, R * 0.9, R * 0.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
  ctx.fill();

  // 1. 先画底层耳朵
  const drawEar = (sign) => {
    ctx.save();
    // 调整位置贴合身体顶部
    ctx.translate(sign * R * 0.62, -R * 0.65);
    ctx.rotate(sign * -0.65); 
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.28, R * 0.15, 0, 0, Math.PI * 2);
    // 用纯色填充
    ctx.fillStyle = 'rgba(255, 150, 165, 0.95)';
    ctx.fill();
    // 耳朵边缘反光
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = R * 0.03;
    ctx.stroke();
    ctx.restore();
  };
  
  drawEar(-1);
  drawEar(1);

  // 2. 画主身体（覆盖耳朵根部）
  const bodyGrad = ctx.createRadialGradient(
    -R * 0.2, -R * 0.4, R * 0.1, 
    0, R * 0.1, R * 1.05
  );
  bodyGrad.addColorStop(0, `rgba(255, 255, 255, 0.95)`); // 高光白
  bodyGrad.addColorStop(0.35, `rgba(${BASE_PINK}, 0.95)`); // 中间粉
  bodyGrad.addColorStop(1, `rgba(255, 125, 145, 0.9)`);  // 底部深粉

  ctx.beginPath();
  // 稍微压扁一点，更像趴着的果冻
  ctx.ellipse(0, 0, R * breathe, R * 0.92 / breathe, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 边缘反光 (模拟半透明散射感)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = R * 0.04;
  ctx.stroke();

  // 3. 顶部高光（限制尺寸，像果冻的镜面反光）
  ctx.beginPath();
  ctx.ellipse(-R * 0.2, -R * 0.35, R * 0.18, R * 0.1, -0.5, 0, Math.PI * 2);
  const hlGrad = ctx.createRadialGradient(-R*0.2, -R*0.35, 0, -R*0.2, -R*0.35, R*0.18);
  hlGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  hlGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = hlGrad;
  ctx.fill();
}

function drawTail(ctx, R, t, breathe) {
  ctx.save();
  // 移到右后方
  ctx.translate(R * 0.7, R * 0.45);
  ctx.rotate(0.5 + Math.sin(t * Math.PI * 2) * 0.05);
  
  // 尾巴形状
  ctx.beginPath();
  ctx.ellipse(0, 0, R * 0.35, R * 0.25, 0, 0, Math.PI * 2);
  
  const tailGrad = ctx.createRadialGradient(-R * 0.1, -R * 0.1, 0, 0, 0, R * 0.35);
  tailGrad.addColorStop(0, `rgba(${BASE_PINK}, 0.9)`);
  tailGrad.addColorStop(0.7, `rgba(255, 130, 150, 0.8)`);
  tailGrad.addColorStop(1, `rgba(255, 100, 120, 0.4)`);
  ctx.fillStyle = tailGrad;
  ctx.fill();
  
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = R * 0.02;
  ctx.stroke();
  
  ctx.restore();
}

function drawPaws(ctx, R, t, breathe) {
  const pawY = R * 0.78 + Math.sin(t * Math.PI * 2) * 1.5;
  
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.translate(sign * R * 0.35, pawY);
    
    // 画成小巧的圆润椭圆
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.14, R * 0.1, 0, 0, Math.PI * 2);
    
    const pawGrad = ctx.createLinearGradient(0, -R*0.1, 0, R*0.1);
    pawGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    pawGrad.addColorStop(1, `rgba(${BASE_PINK}, 0.9)`);
    ctx.fillStyle = pawGrad;
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = R * 0.015;
    ctx.stroke();
    
    ctx.restore();
  }
}

function drawEyes(ctx, R, style, frame) {
  const dx = R * 0.35;
  const dy = -R * 0.05;
  const er = R * 0.12; // 眼睛尺寸调小，更显乖巧

  const blink = (style === 'open' || style === 'wide') && (frame === 1 || frame === 3);

  if (style === 'half' || blink) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, R * 0.05);
    ctx.lineCap = 'round';
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sign * dx, dy + er * 0.3, er, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    return;
  }

  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.translate(sign * dx, dy);
    
    const eWidth = style === 'wide' ? er * 1.15 : er;
    const eHeight = style === 'wide' ? er * 1.25 : er;

    // 眼底阴影
    ctx.beginPath();
    ctx.ellipse(0, 0, eWidth, eHeight, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fill();

    // 深色底 (玫瑰红渐变)
    ctx.beginPath();
    ctx.ellipse(0, 0, eWidth * 0.95, eHeight * 0.95, 0, 0, Math.PI * 2);
    const eyeGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, eWidth);
    eyeGrad.addColorStop(0, '#e11d48'); // 亮玫瑰红
    eyeGrad.addColorStop(0.6, '#9f1239'); // 深红过渡
    eyeGrad.addColorStop(1, '#4c0519');   // 边缘极暗
    ctx.fillStyle = eyeGrad;
    ctx.fill();

    // 瞳孔高光位置微调
    let hlX = -eWidth * 0.3;
    let hlY = -eHeight * 0.3;
    if (style === 'side') {
      hlX += eWidth * 0.4;
      hlY += eHeight * 0.1;
    }

    // 主高光
    ctx.beginPath();
    ctx.arc(hlX, hlY, eWidth * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // 副高光
    ctx.beginPath();
    ctx.arc(hlX + eWidth * 0.4, hlY + eHeight * 0.3, eWidth * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill();

    ctx.restore();
  }
}

function drawMouth(ctx, R, style, frame) {
  const my = R * 0.22;
  const nx = 0;

  // 小巧的鼻子
  ctx.beginPath();
  ctx.ellipse(nx, my - R * 0.04, R * 0.035, R * 0.02, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(190, 70, 80, 0.9)';
  ctx.fill();

  ctx.strokeStyle = 'rgba(190, 70, 80, 0.9)';
  ctx.lineWidth = Math.max(1.5, R * 0.025);
  ctx.lineCap = 'round';

  if (style === 'open') {
    // 张嘴（饿了）
    const k = 1 + Math.sin(frame * Math.PI / 2) * 0.1;
    ctx.beginPath();
    ctx.ellipse(nx, my + R * 0.06, R * 0.045 * k, R * 0.05 * k, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(190, 70, 80, 0.9)';
    ctx.fill();
    return;
  }

  ctx.beginPath();

  if (style === 'smile') {
    // 秀气的 ω 嘴（用两段小圆弧拼接）
    ctx.arc(nx - R * 0.04, my, R * 0.04, 0, Math.PI);
    ctx.arc(nx + R * 0.04, my, R * 0.04, 0, Math.PI);
  } else if (style === 'flat') {
    ctx.moveTo(nx - R * 0.04, my + R * 0.02);
    ctx.lineTo(nx + R * 0.04, my + R * 0.02);
  } else if (style === 'frown') {
    ctx.arc(nx, my + R * 0.06, R * 0.04, Math.PI, Math.PI * 2);
  }
  ctx.stroke();
}

function drawDirt(ctx, R, frame) {
  ctx.fillStyle = 'rgba(100, 80, 80, 0.3)';
  const spots = [[-0.45, 0.1], [0.4, 0.3], [0.2, -0.35]];
  for (let i = 0; i < spots.length; i++) {
    const jitter = Math.sin(frame * 1.5 + i) * R * 0.02;
    ctx.beginPath();
    ctx.arc(spots[i][0] * R + jitter, spots[i][1] * R, R * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
}