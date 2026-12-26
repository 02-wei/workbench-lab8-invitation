/* ==========================================================================
   实验八 · 邀请函分步绘制器
   invitation.js —— Canvas 2D 分层绘制 + DOM 步骤交互
   画布逻辑尺寸 540 × 960，DPR = 2，实际像素 1080 × 1920
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. 常量与基础工具函数
     ------------------------------------------------------------------------ */

  const WIDTH = 540;
  const HEIGHT = 960;
  const DPR = 2;
  const MAX_STEP = 7;

  const SANS = '"Avenir Next", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  const SERIF = '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", serif';
  const MONO = '"SF Mono", "Cascadia Code", "Menlo", "Consolas", monospace';

  const COLORS = {
    ink: '#211B52',
    inkSoft: '#504A78',
    muted: '#676086',
    indigo: '#4F46E5',
    violet: '#7C3AED',
    pink: '#DB2777',
    amber: '#D97706',
  };

  /** 将数值限制在 [min, max] 区间内 */
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  /** 以圆角矩形路径开始一段新路径（现代浏览器原生支持 roundRect） */
  function roundedPath(context, x, y, width, height, radius) {
    context.beginPath();
    if (typeof context.roundRect === 'function') {
      context.roundRect(x, y, width, height, radius);
      return;
    }
    // 兼容旧环境：用 arcTo 手工构造同样的圆角矩形
    const r = Math.min(radius, width / 2, height / 2);
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  /** 创建线性渐变并批量设置色标 */
  function linearGradient(context, x0, y0, x1, y1, stops) {
    const gradient = context.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (stop) {
      gradient.addColorStop(stop[0], stop[1]);
    });
    return gradient;
  }

  /** 创建径向渐变并批量设置色标 */
  function radialGradient(context, x, y, r0, r1, stops) {
    const gradient = context.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(function (stop) {
      gradient.addColorStop(stop[0], stop[1]);
    });
    return gradient;
  }

  /** 手写字距：逐字测量并绘制，保证各端字号/间距一致 */
  function trackedWidth(context, text, spacing) {
    let width = 0;
    for (const character of text) {
      width += context.measureText(character).width + spacing;
    }
    return width - spacing;
  }

  function drawTrackedText(context, text, centerX, baselineY, spacing) {
    const width = trackedWidth(context, text, spacing);
    let cursorX = centerX - width / 2;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    for (const character of text) {
      context.fillText(character, cursorX, baselineY);
      cursorX += context.measureText(character).width + spacing;
    }
  }

  /** 只保留当前画布的干净状态：所有绘制都从同一基线开始 */
  function resetContext(context) {
    context.setTransform(DPR, 0, 0, DPR, 0, 0);
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
    context.shadowColor = 'rgba(0, 0, 0, 0)';
    context.shadowBlur = 0;
    context.shadowOffsetX = 0;
    context.shadowOffsetY = 0;
    context.lineCap = 'butt';
    context.lineJoin = 'miter';
    context.lineWidth = 1;
    context.setLineDash([]);
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
  }

  /* ------------------------------------------------------------------------
     2. 第一层：背景 —— 渐变 + 径向柔光
     ------------------------------------------------------------------------ */

  function drawBackground(context) {
    context.save();

    // 主背景：以淡紫为底，向冰蓝、粉紫和蜜桃色过渡
    const base = linearGradient(context, 0, 0, WIDTH, HEIGHT, [
      [0, '#EDE7FF'],
      [0.34, '#E5EDFF'],
      [0.66, '#F0E2FF'],
      [1, '#FFE8EF'],
    ]);
    context.fillStyle = base;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // 右上角蜜桃色柔光
    context.fillStyle = radialGradient(context, 470, 38, 0, 330, [
      [0, 'rgba(255, 184, 158, 0.68)'],
      [0.42, 'rgba(255, 198, 208, 0.32)'],
      [1, 'rgba(255, 214, 225, 0)'],
    ]);
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // 左侧中部的冰蓝柔光
    context.fillStyle = radialGradient(context, 10, 310, 0, 280, [
      [0, 'rgba(135, 211, 255, 0.46)'],
      [0.5, 'rgba(163, 222, 255, 0.18)'],
      [1, 'rgba(190, 230, 255, 0)'],
    ]);
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // 右下角的粉紫光晕
    context.fillStyle = radialGradient(context, 520, 800, 0, 315, [
      [0, 'rgba(244, 154, 220, 0.45)'],
      [0.5, 'rgba(226, 180, 255, 0.19)'],
      [1, 'rgba(230, 190, 255, 0)'],
    ]);
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // 左下角的紫蓝柔光
    context.fillStyle = radialGradient(context, 30, 980, 0, 300, [
      [0, 'rgba(139, 124, 255, 0.42)'],
      [0.55, 'rgba(165, 148, 255, 0.15)'],
      [1, 'rgba(190, 174, 255, 0)'],
    ]);
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // 标题区域的一层薄白光，让后续文字与网格之间有呼吸感
    context.fillStyle = radialGradient(context, 270, 168, 0, 196, [
      [0, 'rgba(255, 255, 255, 0.5)'],
      [0.6, 'rgba(255, 255, 255, 0.2)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.restore();
  }

  /* ------------------------------------------------------------------------
     3. 第二层：坐标系 —— 54px 网格、刻度、目标点虚线投影
     ------------------------------------------------------------------------ */

  function drawCoordinateSystem(context) {
    context.save();

    // 网格：每 54px 一条，每 108px 加重一条
    for (let x = 54; x < WIDTH; x += 54) {
      const major = x % 108 === 0;
      context.beginPath();
      context.moveTo(x + 0.5, 0);
      context.lineTo(x + 0.5, HEIGHT);
      context.strokeStyle = major ? 'rgba(79, 70, 229, 0.14)' : 'rgba(79, 70, 229, 0.07)';
      context.lineWidth = 1;
      context.stroke();
    }

    for (let y = 54; y < HEIGHT; y += 54) {
      const major = y % 108 === 0;
      context.beginPath();
      context.moveTo(0, y + 0.5);
      context.lineTo(WIDTH, y + 0.5);
      context.strokeStyle = major ? 'rgba(79, 70, 229, 0.14)' : 'rgba(79, 70, 229, 0.07)';
      context.lineWidth = 1;
      context.stroke();
    }

    // 顶部与左侧的刻度线
    context.strokeStyle = 'rgba(79, 70, 229, 0.3)';
    context.lineWidth = 1;
    for (let x = 54; x < WIDTH; x += 54) {
      const major = x % 108 === 0;
      context.beginPath();
      context.moveTo(x + 0.5, 0);
      context.lineTo(x + 0.5, major ? 8 : 5);
      context.stroke();
    }
    for (let y = 54; y < HEIGHT; y += 54) {
      const major = y % 108 === 0;
      context.beginPath();
      context.moveTo(0, y + 0.5);
      context.lineTo(major ? 8 : 5, y + 0.5);
      context.stroke();
    }

    // 极淡的刻度数字，帮助读取坐标但不会干扰主题
    context.font = '500 7.5px ' + MONO;
    context.fillStyle = 'rgba(79, 70, 229, 0.38)';
    context.textAlign = 'center';
    context.textBaseline = 'top';
    for (let x = 54; x < WIDTH; x += 54) {
      if (x % 108 === 0) {
        context.fillText(String(x), x, 11);
      }
    }
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    for (let y = 54; y < HEIGHT; y += 54) {
      if (y % 108 === 0) {
        context.fillText(String(y), 11, y);
      }
    }

    // 选取右上方网格交点 (432, 270) 作为参考点：它避开了标题文字，
    // 用两条粉色虚线投影把视线引向网格与坐标标注。
    const target = { x: 432, y: 270 };
    context.save();
    context.strokeStyle = 'rgba(219, 39, 119, 0.34)';
    context.lineWidth = 1.1;
    context.setLineDash([2.5, 4]);

    context.beginPath();
    context.moveTo(target.x, target.y - 54);
    context.lineTo(target.x, target.y);
    context.stroke();

    context.beginPath();
    context.moveTo(target.x, target.y);
    context.lineTo(512, target.y);
    context.stroke();
    context.restore();

    // 目标点圆环与小实心点
    context.strokeStyle = 'rgba(219, 39, 119, 0.82)';
    context.lineWidth = 1.3;
    context.beginPath();
    context.arc(target.x, target.y, 7, 0, Math.PI * 2);
    context.stroke();

    context.fillStyle = '#DB2777';
    context.beginPath();
    context.arc(target.x, target.y, 2.6, 0, Math.PI * 2);
    context.fill();

    // 坐标标注：放在参考点右上方，与主题行保持距离
    context.font = '600 8px ' + MONO;
    context.fillStyle = 'rgba(157, 23, 77, 0.7)';
    context.textAlign = 'left';
    context.textBaseline = 'bottom';
    context.fillText('TARGET  (432, 270)', target.x + 8, target.y - 10);

    context.restore();
  }

  /* ------------------------------------------------------------------------
     4. 第三层：直线 —— 装饰线、卡片分割线、时间轴
     ------------------------------------------------------------------------ */

  function drawLines(context) {
    context.save();

    // 中文主标题两侧的渐隐装饰线
    const leftLine = linearGradient(context, 92, 196, 128, 196, [
      [0, 'rgba(124, 58, 237, 0)'],
      [1, 'rgba(124, 58, 237, 0.56)'],
    ]);
    context.fillStyle = leftLine;
    context.fillRect(92, 195.2, 36, 1.6);
    context.fillStyle = 'rgba(124, 58, 237, 0.55)';
    context.beginPath();
    context.arc(132, 196, 1.7, 0, Math.PI * 2);
    context.fill();

    const rightLine = linearGradient(context, 448, 196, 412, 196, [
      [0, 'rgba(219, 39, 119, 0)'],
      [1, 'rgba(219, 39, 119, 0.56)'],
    ]);
    context.fillStyle = rightLine;
    context.fillRect(412, 195.2, 36, 1.6);
    context.fillStyle = 'rgba(219, 39, 119, 0.55)';
    context.beginPath();
    context.arc(408, 196, 1.7, 0, Math.PI * 2);
    context.fill();

    // 主题行下方的渐隐细线
    const subtitleLine = linearGradient(context, 152, 270, 388, 270, [
      [0, 'rgba(129, 140, 248, 0)'],
      [0.22, 'rgba(129, 140, 248, 0.55)'],
      [0.5, 'rgba(236, 72, 153, 0.62)'],
      [0.78, 'rgba(129, 140, 248, 0.55)'],
      [1, 'rgba(129, 140, 248, 0)'],
    ]);
    context.fillStyle = subtitleLine;
    context.fillRect(152, 269.3, 236, 1.4);

    // 细线中央的小菱星
    context.save();
    context.translate(270, 270);
    context.rotate(Math.PI / 4);
    context.fillStyle = 'rgba(236, 72, 153, 0.72)';
    context.fillRect(-2.4, -2.4, 4.8, 4.8);
    context.restore();

    // 大卡片内的水平分割线（议程 / 嘉宾）
    function drawCardRule(y) {
      const rule = linearGradient(context, 60, y, 480, y, [
        [0, 'rgba(67, 56, 202, 0.2)'],
        [0.62, 'rgba(67, 56, 202, 0.11)'],
        [1, 'rgba(67, 56, 202, 0.03)'],
      ]);
      context.strokeStyle = rule;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(60, y + 0.5);
      context.lineTo(480, y + 0.5);
      context.stroke();
    }
    drawCardRule(440);
    drawCardRule(714);

    // RSVP 卡片右侧的竖向分隔线
    const rsvpRule = linearGradient(context, 326, 850, 326, 906, [
      [0, 'rgba(99, 102, 241, 0)'],
      [0.25, 'rgba(99, 102, 241, 0.2)'],
      [0.75, 'rgba(99, 102, 241, 0.2)'],
      [1, 'rgba(99, 102, 241, 0)'],
    ]);
    context.strokeStyle = rsvpRule;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(326.5, 850);
    context.lineTo(326.5, 906);
    context.stroke();

    // 时间轴：5 个端点形成 4 段区间，前 3 段实线、午休段虚线
    const axisX = 164;
    const axisY = [440, 484, 527, 570, 613];
    context.save();
    context.lineCap = 'round';
    context.lineWidth = 2;

    context.strokeStyle = 'rgba(79, 70, 229, 0.5)';
    context.setLineDash([]);
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.moveTo(axisX, axisY[i]);
      context.lineTo(axisX, axisY[i + 1]);
      context.stroke();
    }

    context.strokeStyle = 'rgba(217, 119, 6, 0.6)';
    context.setLineDash([3, 5]);
    context.beginPath();
    context.moveTo(axisX, axisY[3]);
    context.lineTo(axisX, axisY[4]);
    context.stroke();
    context.restore();

    // 分割线端点的小圆帽，让细线看起来更精致
    context.fillStyle = 'rgba(124, 58, 237, 0.4)';
    context.beginPath();
    context.arc(60, 440.5, 1.8, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(60, 714.5, 1.8, 0, Math.PI * 2);
    context.fill();

    context.restore();
  }

  /* ------------------------------------------------------------------------
     5. 第四层：矩形 —— 胶囊标签、信息块、毛玻璃卡片、渐变按钮
     ------------------------------------------------------------------------ */

  function drawRectangles(context) {
    context.save();

    // 顶部胶囊标签
    context.save();
    roundedPath(context, 122, 38, 296, 30, 15);
    context.fillStyle = linearGradient(context, 122, 38, 122, 68, [
      [0, 'rgba(255, 255, 255, 0.94)'],
      [1, 'rgba(255, 255, 255, 0.58)'],
    ]);
    context.shadowColor = 'rgba(79, 70, 229, 0.14)';
    context.shadowBlur = 16;
    context.shadowOffsetY = 7;
    context.fill();
    context.restore();
    context.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    context.lineWidth = 1;
    context.stroke();

    // 三张信息块：日期 / 时间 / 地点
    const infoCards = [36, 196, 356];
    infoCards.forEach(function (x) {
      context.save();
      roundedPath(context, x, 294, 148, 88, 22);
      context.fillStyle = linearGradient(context, x, 294, x + 148, 382, [
        [0, 'rgba(255, 255, 255, 0.8)'],
        [1, 'rgba(255, 255, 255, 0.5)'],
      ]);
      context.shadowColor = 'rgba(76, 61, 157, 0.12)';
      context.shadowBlur = 22;
      context.shadowOffsetY = 10;
      context.fill();
      context.restore();

      context.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      context.lineWidth = 1;
      context.stroke();
    });

    // 三张毛玻璃大卡片
    function drawGlassCard(y, height, radius) {
      context.save();
      roundedPath(context, 36, y, 468, height, radius);
      context.fillStyle = linearGradient(context, 36, y, 36 + 468, y + height, [
        [0, 'rgba(255, 255, 255, 0.74)'],
        [0.5, 'rgba(255, 255, 255, 0.56)'],
        [1, 'rgba(255, 255, 255, 0.43)'],
      ]);
      context.shadowColor = 'rgba(76, 61, 157, 0.14)';
      context.shadowBlur = 32;
      context.shadowOffsetY = 14;
      context.fill();
      context.restore();

      context.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      context.lineWidth = 1.1;
      context.stroke();
    }
    drawGlassCard(396, 262, 28);
    drawGlassCard(670, 150, 28);
    drawGlassCard(832, 94, 28);

    // 四张嘉宾小卡
    const guestXs = [48, 161, 274, 387];
    guestXs.forEach(function (x) {
      context.save();
      roundedPath(context, x, 722, 105, 86, 16);
      context.fillStyle = linearGradient(context, x, 722, x + 105, 808, [
        [0, 'rgba(255, 255, 255, 0.74)'],
        [1, 'rgba(255, 255, 255, 0.4)'],
      ]);
      context.shadowColor = 'rgba(76, 61, 157, 0.09)';
      context.shadowBlur = 14;
      context.shadowOffsetY = 6;
      context.fill();
      context.restore();

      context.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      context.lineWidth = 1;
      context.stroke();
    });

    // RSVP 渐变胶囊按钮
    context.save();
    roundedPath(context, 342, 856, 150, 46, 23);
    context.fillStyle = linearGradient(context, 342, 856, 492, 902, [
      [0, '#4F46E5'],
      [0.52, '#7C3AED'],
      [1, '#DB2777'],
    ]);
    context.shadowColor = 'rgba(109, 40, 217, 0.36)';
    context.shadowBlur = 18;
    context.shadowOffsetY = 8;
    context.fill();
    context.restore();

    // 按钮内的高光边与顶部柔光
    context.save();
    roundedPath(context, 342, 856, 150, 46, 23);
    context.clip();
    context.fillStyle = radialGradient(context, 386, 852, 0, 108, [
      [0, 'rgba(255, 255, 255, 0.28)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);
    context.fillRect(342, 856, 150, 24);
    context.restore();

    context.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    context.lineWidth = 1;
    roundedPath(context, 342, 856, 150, 46, 23);
    context.stroke();

    context.restore();
  }

  /* ------------------------------------------------------------------------
     6. 第五层：弧形 —— 光环、时间轴节点、渐变头像底、信息图标
     ------------------------------------------------------------------------ */

  function drawInfoIcon(context, kind, centerX, centerY) {
    // 彩色圆形底座
    const palettes = {
      calendar: ['#4F46E5', '#7C3AED'],
      clock: ['#7C3AED', '#C026D3'],
      pin: ['#EC4899', '#FB923C'],
    };
    const palette = palettes[kind];

    context.save();
    context.beginPath();
    context.arc(centerX, centerY, 17, 0, Math.PI * 2);
    context.fillStyle = linearGradient(context, centerX - 14, centerY - 16, centerX + 14, centerY + 16, [
      [0, palette[0]],
      [1, palette[1]],
    ]);
    context.shadowColor = 'rgba(99, 72, 220, 0.28)';
    context.shadowBlur = 12;
    context.shadowOffsetY = 5;
    context.fill();
    context.restore();

    // 图标顶缘的柔光
    context.save();
    context.beginPath();
    context.arc(centerX, centerY, 16.2, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = radialGradient(context, centerX - 5, centerY - 10, 0, 23, [
      [0, 'rgba(255, 255, 255, 0.36)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);
    context.fillRect(centerX - 17, centerY - 17, 34, 34);
    context.restore();

    // 白色线性图标
    context.save();
    context.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    context.lineWidth = 1.55;
    context.lineCap = 'round';
    context.lineJoin = 'round';

    if (kind === 'calendar') {
      roundedPath(context, centerX - 7, centerY - 5.8, 14, 12.6, 2.6);
      context.stroke();
      context.beginPath();
      context.moveTo(centerX - 7, centerY - 2.2);
      context.lineTo(centerX + 7, centerY - 2.2);
      context.moveTo(centerX - 3.6, centerY - 8);
      context.lineTo(centerX - 3.6, centerY - 4.8);
      context.moveTo(centerX + 3.6, centerY - 8);
      context.lineTo(centerX + 3.6, centerY - 4.8);
      context.stroke();
      // 小方格：3 个小方点
      context.fillStyle = 'rgba(255, 255, 255, 0.95)';
      [[-3.2, 1.4], [0, 1.4], [3.2, 1.4]].forEach(function (dot) {
        context.beginPath();
        context.arc(centerX + dot[0], centerY + dot[1], 0.85, 0, Math.PI * 2);
        context.fill();
      });
    } else if (kind === 'clock') {
      context.beginPath();
      context.arc(centerX, centerY - 0.2, 7, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(centerX, centerY - 4.1);
      context.lineTo(centerX, centerY - 0.2);
      context.lineTo(centerX + 3.4, centerY + 1.8);
      context.stroke();
    } else {
      context.beginPath();
      context.moveTo(centerX, centerY + 7.6);
      context.bezierCurveTo(centerX - 1.4, centerY + 5.5, centerX - 6.3, centerY + 1.7, centerX - 6.3, centerY - 1.8);
      context.arc(centerX, centerY - 1.8, 6.3, Math.PI, Math.PI * 2, false);
      context.bezierCurveTo(centerX + 6.3, centerY + 1.7, centerX + 1.4, centerY + 5.5, centerX, centerY + 7.6);
      context.closePath();
      context.stroke();
      context.beginPath();
      context.arc(centerX, centerY - 1.8, 2.15, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  function drawArcs(context) {
    context.save();

    // 右上角的三重同心光环
    context.save();
    context.lineWidth = 1.3;
    context.strokeStyle = 'rgba(124, 58, 237, 0.2)';
    context.beginPath();
    context.arc(466, 98, 24, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(124, 58, 237, 0.17)';
    context.beginPath();
    context.arc(466, 98, 41, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(236, 72, 153, 0.17)';
    context.beginPath();
    context.arc(466, 98, 58, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = 'rgba(255, 255, 255, 0.28)';
    context.beginPath();
    context.arc(466, 98, 24, 0, Math.PI * 2);
    context.fill();
    context.restore();

    // 信息块图标：日历 / 时钟 / 定位
    drawInfoIcon(context, 'calendar', 66, 337);
    drawInfoIcon(context, 'clock', 226, 337);
    drawInfoIcon(context, 'pin', 386, 337);

    // 时间轴上的四个圆点（12:00 午休用琥珀色区分）
    const nodeYs = [484, 527, 570, 613];
    nodeYs.forEach(function (y, index) {
      const lunch = index === 2;
      const primary = lunch ? '#D97706' : '#4F46E5';
      const halo = lunch ? 'rgba(217, 119, 6, 0.14)' : 'rgba(79, 70, 229, 0.13)';

      context.fillStyle = halo;
      context.beginPath();
      context.arc(164, y, 8.6, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = primary;
      context.beginPath();
      context.arc(164, y, 4.5, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = 'rgba(255, 255, 255, 0.94)';
      context.beginPath();
      context.arc(164, y, 1.55, 0, Math.PI * 2);
      context.fill();
    });

    // 嘉宾头像的渐变圆形底
    const avatars = [
      { x: 77, from: '#4F46E5', to: '#38BDF8' },
      { x: 190, from: '#EC4899', to: '#FB923C' },
      { x: 303, from: '#8B5CF6', to: '#F472B6' },
      { x: 416, from: '#0EA5E9', to: '#34D399' },
    ];
    avatars.forEach(function (avatar) {
      context.save();
      context.beginPath();
      context.arc(avatar.x, 765, 22, 0, Math.PI * 2);
      context.fillStyle = linearGradient(context, avatar.x - 22, 743, avatar.x + 22, 787, [
        [0, avatar.from],
        [1, avatar.to],
      ]);
      context.shadowColor = 'rgba(67, 56, 202, 0.24)';
      context.shadowBlur = 10;
      context.shadowOffsetY = 4;
      context.fill();
      context.restore();

      context.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      context.lineWidth = 1.8;
      context.beginPath();
      context.arc(avatar.x, 765, 21.2, 0, Math.PI * 2);
      context.stroke();
    });

    // 圆形底上的两粒白色小星点，增加一点未来感
    context.fillStyle = 'rgba(255, 255, 255, 0.26)';
    context.beginPath();
    context.arc(115, 94, 2.2, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(506, 162, 1.6, 0, Math.PI * 2);
    context.fill();

    context.restore();
  }

  /* ------------------------------------------------------------------------
     7. 第六层：文本 —— 渐变标题、中文标题、各区块内容
     ------------------------------------------------------------------------ */

  function drawText(context) {
    context.save();

    // 顶部英文胶囊标签
    context.font = '700 10px ' + SANS;
    context.fillStyle = '#4338C9';
    drawTrackedText(context, '2027 · ANNUAL CREATIVE SUMMIT', 270, 57.5, 1.35);

    // 英文渐变主标题
    context.save();
    context.font = '700 68px ' + SANS;
    context.fillStyle = linearGradient(context, 68, 140, 472, 140, [
      [0, '#4338CA'],
      [0.48, '#7C3AED'],
      [1, '#DB2777'],
    ]);
    context.shadowColor = 'rgba(79, 70, 229, 0.2)';
    context.shadowBlur = 12;
    context.shadowOffsetY = 5;
    drawTrackedText(context, 'INVITATION', 270, 147, 4.2);
    context.restore();

    // 中文主标题（宋体，深靛色）
    context.save();
    context.font = '700 40px ' + SERIF;
    context.fillStyle = COLORS.ink;
    context.shadowColor = 'rgba(79, 70, 229, 0.16)';
    context.shadowBlur = 8;
    context.shadowOffsetY = 2;
    drawTrackedText(context, '未来灵感之夜', 270, 208, 3.2);
    context.restore();

    // 主题行
    context.font = '500 15.2px ' + SANS;
    context.fillStyle = COLORS.inkSoft;
    drawTrackedText(context, '以设计为名 · 赴一场未来之约', 270, 244.5, 1.3);

    // 主标题下方极小的英文脚标
    context.font = '600 8.4px ' + SANS;
    context.fillStyle = 'rgba(80, 74, 120, 0.62)';
    drawTrackedText(context, 'AN EVENING OF FUTURE INSPIRATION', 270, 290, 1.8);

    // 三张信息块：主信息与副信息
    const infoTexts = [
      { x: 36, primary: '01.16', secondary: '2027 · 周六' },
      { x: 196, primary: '09:30', secondary: '至 16:30' },
      { x: 356, primary: '云厅', secondary: '滨江创意中心' },
    ];
    infoTexts.forEach(function (item) {
      context.textAlign = 'left';
      context.textBaseline = 'alphabetic';
      context.font = '700 22px ' + SANS;
      context.fillStyle = '#211A4F';
      context.fillText(item.primary, item.x + 55, 337.5);
      context.font = '500 10.5px ' + SANS;
      context.fillStyle = '#605A86';
      context.fillText(item.secondary, item.x + 55, 355.5);
    });

    // 议程卡片标题行
    context.textBaseline = 'alphabetic';
    context.textAlign = 'left';
    context.font = '700 21px ' + SERIF;
    context.fillStyle = COLORS.ink;
    context.fillText('活动议程', 60, 427);

    context.textAlign = 'right';
    context.font = '700 9.3px ' + SANS;
    context.fillStyle = 'rgba(103, 96, 134, 0.74)';
    drawRightTrackedText(context, 'AGENDA', 480, 424.5, 1.8);

    // 议程四行内容
    const agenda = [
      { y: 484, time: '09:30', title: '来宾签到', detail: '领取灵感手册与伴手礼' },
      { y: 527, time: '10:00', title: '主旨演讲', detail: '设计与未来的双向奔赴' },
      { y: 570, time: '12:00', title: '午间休息', detail: '自由交流 · 午餐时光' },
      { y: 613, time: '14:00', title: '圆桌对话', detail: '创意的边界与更多可能' },
    ];
    agenda.forEach(function (item, index) {
      const lunch = index === 2;
      context.textAlign = 'right';
      context.font = '700 13px ' + SANS;
      context.fillStyle = lunch ? '#B45309' : '#4338CA';
      context.fillText(item.time, 141, item.y + 4.5);

      context.textAlign = 'left';
      context.font = '600 14.2px ' + SANS;
      context.fillStyle = '#27214F';
      context.fillText(item.title, 184, item.y - 2);

      context.font = '400 10.8px ' + SANS;
      context.fillStyle = COLORS.muted;
      context.fillText(item.detail, 184, item.y + 15.5);
    });

    // 嘉宾卡片标题行
    context.textAlign = 'left';
    context.font = '700 21px ' + SERIF;
    context.fillStyle = COLORS.ink;
    context.fillText('特邀嘉宾', 60, 701);

    context.textAlign = 'right';
    context.font = '700 9.3px ' + SANS;
    context.fillStyle = 'rgba(103, 96, 134, 0.74)';
    drawRightTrackedText(context, 'GUESTS', 480, 698.5, 1.8);

    // 四位嘉宾的姓名与角色
    const guests = [
      { x: 48, name: '陈知远', role: '设计总监' },
      { x: 161, name: '林清和', role: '品牌总监' },
      { x: 274, name: '苏晚晴', role: '艺术策展' },
      { x: 387, name: '周予安', role: '创新顾问' },
    ];
    guests.forEach(function (guest) {
      context.textAlign = 'left';
      context.font = '700 14.2px ' + SANS;
      context.fillStyle = '#221B52';
      context.fillText(guest.name, guest.x + 55, 761);

      context.font = '500 10.4px ' + SANS;
      context.fillStyle = '#676086';
      context.fillText(guest.role, guest.x + 55, 777);
    });

    // RSVP 文案
    context.textAlign = 'left';
    context.font = '700 9.6px ' + SANS;
    context.fillStyle = '#4F46E5';
    context.fillText('R S V P', 60, 855);

    context.font = '700 24px ' + SERIF;
    context.fillStyle = '#221B52';
    context.fillText('诚邀莅临', 60, 882);

    context.font = '400 10.6px ' + SANS;
    context.fillStyle = '#665E89';
    context.fillText('期待与您共赴这场灵感之约', 60, 900);

    // 按钮文字与箭头（垂直居中）
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '700 14px ' + SANS;
    context.fillStyle = '#FFFFFF';
    context.fillText('确认出席', 407, 879.3);

    context.save();
    context.strokeStyle = '#FFFFFF';
    context.lineWidth = 1.8;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(446, 879.5);
    context.lineTo(460, 879.5);
    context.moveTo(455, 874.5);
    context.lineTo(460, 879.5);
    context.lineTo(455, 884.5);
    context.stroke();
    context.restore();

    context.restore();
  }

  /** 右对齐并带字距的小标题 */
  function drawRightTrackedText(context, text, rightX, baselineY, spacing) {
    const width = trackedWidth(context, text, spacing);
    let cursorX = rightX - width;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    for (const character of text) {
      context.fillText(character, cursorX, baselineY);
      cursorX += context.measureText(character).width + spacing;
    }
  }

  /* ------------------------------------------------------------------------
     8. 第七层：图像 —— 离屏头像小图 + 离屏颗粒纹理
     ------------------------------------------------------------------------ */

  /** 可复现的伪随机数（Mulberry32），保证每次颗粒一致 */
  function mulberry32(seed) {
    let state = seed >>> 0;
    return function () {
      state = (state + 0x6D2B79F5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** 使用离屏 canvas 生成 120×120 的透明颗粒小图 */
  function createGrainTile() {
    const tile = document.createElement('canvas');
    tile.width = 120;
    tile.height = 120;
    const tileContext = tile.getContext('2d');
    const imageData = tileContext.createImageData(120, 120);
    const data = imageData.data;
    const random = mulberry32(20270116);

    for (let i = 0; i < data.length; i += 4) {
      const roll = random();
      if (roll < 0.06) {
        // 深层靛紫细颗粒
        data[i] = 65;
        data[i + 1] = 54;
        data[i + 2] = 128;
        data[i + 3] = Math.floor(10 + random() * 22);
      } else if (roll < 0.15) {
        // 透亮的白色细颗粒
        data[i] = 255;
        data[i + 1] = 241;
        data[i + 2] = 248;
        data[i + 3] = Math.floor(16 + random() * 36);
      } else {
        data[i + 3] = 0;
      }
    }
    tileContext.putImageData(imageData, 0, 0);
    return tile;
  }

  /** 离屏头像通用小工具 */
  function avatarEllipse(g, x, y, rx, ry, color) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }

  function avatarLine(g, points, color, width) {
    g.beginPath();
    g.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) {
      g.lineTo(points[i][0], points[i][1]);
    }
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  }

  /** 生成 4 张 160×160 的原创扁平风人物头像（离屏 canvas） */
  function createAvatarSprite(index) {
    const sprite = document.createElement('canvas');
    sprite.width = 160;
    sprite.height = 160;
    const g = sprite.getContext('2d');

    const backgrounds = [
      ['#4F46E5', '#38BDF8'],
      ['#EC4899', '#FB923C'],
      ['#8B5CF6', '#F472B6'],
      ['#0EA5E9', '#34D399'],
    ];
    const bg = linearGradient(g, 15, 10, 145, 156, [
      [0, backgrounds[index][0]],
      [1, backgrounds[index][1]],
    ]);
    g.fillStyle = bg;
    g.fillRect(0, 0, 160, 160);

    // 背景光斑与斜向装饰
    g.save();
    g.globalAlpha = 0.15;
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(126, 34, 38, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 0.1;
    g.beginPath();
    g.arc(24, 132, 46, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.save();
    g.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(18, 30, 34, -0.3, 1.1);
    g.stroke();
    g.restore();

    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';

    if (index === 0) {
      /* ----- 陈知远：深蓝西装、侧分短发、细框眼镜 ----- */
      // 肩部与西装
      g.beginPath();
      g.moveTo(6, 164);
      g.bezierCurveTo(12, 137, 48, 128, 80, 128);
      g.bezierCurveTo(112, 128, 148, 137, 154, 164);
      g.closePath();
      g.fillStyle = linearGradient(g, 30, 126, 130, 166, [[0, '#2E2A78'], [1, '#17143F']]);
      g.fill();
      // 衬衫 V 区
      g.beginPath();
      g.moveTo(66, 129);
      g.lineTo(80, 154);
      g.lineTo(94, 129);
      g.closePath();
      g.fillStyle = '#F6F4FF';
      g.fill();
      // 西装翻领
      avatarLine(g, [[66, 129], [76, 151], [66, 158]], 'rgba(255, 255, 255, 0.23)', 2);
      avatarLine(g, [[94, 129], [84, 151], [94, 158]], 'rgba(255, 255, 255, 0.23)', 2);
      // 领带
      g.beginPath();
      g.moveTo(80, 143);
      g.lineTo(85, 148);
      g.lineTo(82, 164);
      g.lineTo(78, 164);
      g.lineTo(75, 148);
      g.closePath();
      g.fillStyle = '#8B5CF6';
      g.fill();
      // 脖子
      roundedPath(g, 68, 99, 24, 34, 8);
      g.fillStyle = '#E8B092';
      g.fill();
      avatarEllipse(g, 80, 112, 13, 9, 'rgba(133, 75, 68, 0.22)');

      // 耳朵与脸
      avatarEllipse(g, 52.5, 74, 5.8, 7.2, '#F1B89B');
      avatarEllipse(g, 107.5, 74, 5.8, 7.2, '#F1B89B');
      g.beginPath();
      g.ellipse(80, 70, 25.4, 32.4, 0, 0, Math.PI * 2);
      g.fillStyle = linearGradient(g, 55, 40, 103, 104, [[0, '#FFE3CE'], [1, '#F3B99B']]);
      g.fill();
      // 下颌阴影
      g.save();
      g.globalAlpha = 0.12;
      avatarEllipse(g, 80, 95, 17, 7, '#9A554A');
      g.restore();

      // 侧分短发
      g.beginPath();
      g.moveTo(52.5, 72);
      g.bezierCurveTo(47, 50, 59, 34, 82, 31.5);
      g.bezierCurveTo(105, 31, 114, 49, 107, 72);
      g.bezierCurveTo(104, 58, 99, 52, 89, 47);
      g.bezierCurveTo(76, 53, 62, 52, 52.5, 72);
      g.closePath();
      g.fillStyle = '#19173E';
      g.fill();
      g.beginPath();
      g.moveTo(55, 55);
      g.bezierCurveTo(64, 41, 80, 36, 94, 39);
      g.strokeStyle = 'rgba(130, 127, 208, 0.32)';
      g.lineWidth = 2.4;
      g.stroke();
      // 鬓角
      g.beginPath();
      g.moveTo(55, 65);
      g.lineTo(55, 77);
      g.lineTo(58, 72);
      g.closePath();
      g.fillStyle = '#19173E';
      g.fill();

      // 眉毛
      avatarLine(g, [[67, 60.5], [74.5, 59.2], [76, 60.2]], '#251B45', 2.2);
      avatarLine(g, [[84.5, 60.2], [87, 59.2], [94, 60.8]], '#251B45', 2.2);
      // 眼睛
      avatarEllipse(g, 71.6, 68.3, 2, 2.5, '#221B45');
      avatarEllipse(g, 88.8, 68.3, 2, 2.5, '#221B45');
      avatarEllipse(g, 72.2, 67.4, 0.65, 0.65, '#FFFFFF');
      avatarEllipse(g, 89.4, 67.4, 0.65, 0.65, '#FFFFFF');
      // 细框眼镜
      g.strokeStyle = 'rgba(28, 24, 62, 0.78)';
      g.lineWidth = 1.7;
      g.beginPath();
      g.roundRect(62.8, 62.2, 16, 12.2, 5);
      g.stroke();
      g.beginPath();
      g.roundRect(81.8, 62.2, 16, 12.2, 5);
      g.stroke();
      avatarLine(g, [[78.8, 67.3], [81.8, 67.3]], 'rgba(28, 24, 62, 0.78)', 1.5);
      avatarLine(g, [[62.8, 67.2], [55.6, 66.2]], 'rgba(28, 24, 62, 0.7)', 1.4);
      avatarLine(g, [[97.8, 67.2], [105, 66.2]], 'rgba(28, 24, 62, 0.7)', 1.4);
      // 鼻子与嘴
      avatarLine(g, [[80.2, 70.5], [79.2, 77.5], [81.8, 78.2]], 'rgba(174, 108, 86, 0.62)', 1.4);
      g.beginPath();
      g.moveTo(73, 85.5);
      g.quadraticCurveTo(80.2, 90.6, 87.6, 85.5);
      g.strokeStyle = '#AD5C61';
      g.lineWidth = 1.9;
      g.stroke();
      g.save();
      g.globalAlpha = 0.15;
      avatarEllipse(g, 64.5, 79.5, 5.5, 3.1, '#E96666');
      avatarEllipse(g, 96, 79.5, 5.5, 3.1, '#E96666');
      g.restore();
    } else if (index === 1) {
      /* ----- 林清和：酒红西装、栗色长发、金色耳环 ----- */
      const hairColor = linearGradient(g, 45, 28, 118, 135, [[0, '#74374C'], [1, '#35182F']]);
      // 后侧长发
      g.beginPath();
      g.moveTo(42, 127);
      g.bezierCurveTo(37, 98, 37, 56, 49, 40);
      g.bezierCurveTo(62, 22, 100, 22, 113, 42);
      g.bezierCurveTo(126, 63, 122, 99, 118, 127);
      g.bezierCurveTo(111, 130, 104, 124, 102, 111);
      g.lineTo(58, 111);
      g.bezierCurveTo(56, 125, 49, 130, 42, 127);
      g.closePath();
      g.fillStyle = hairColor;
      g.fill();
      // 肩部与外套
      g.beginPath();
      g.moveTo(10, 165);
      g.bezierCurveTo(18, 137, 48, 129, 80, 129);
      g.bezierCurveTo(112, 129, 142, 137, 150, 165);
      g.closePath();
      g.fillStyle = linearGradient(g, 30, 128, 132, 165, [[0, '#92355F'], [1, '#5A1D46']]);
      g.fill();
      // 内搭与项链
      g.beginPath();
      g.moveTo(66, 130);
      g.lineTo(80, 153);
      g.lineTo(94, 130);
      g.closePath();
      g.fillStyle = '#FCE8D8';
      g.fill();
      g.save();
      g.strokeStyle = '#FFD58A';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(80, 132, 10, 0.25, Math.PI - 0.25);
      g.stroke();
      g.restore();
      avatarEllipse(g, 80, 141, 2.1, 2.1, '#FFD58A');
      // 翻领
      avatarLine(g, [[66, 130], [74, 151], [64, 156]], 'rgba(255, 221, 235, 0.34)', 2);
      avatarLine(g, [[94, 130], [86, 151], [96, 156]], 'rgba(255, 221, 235, 0.34)', 2);

      // 脖子
      roundedPath(g, 69, 100, 22, 35, 8);
      g.fillStyle = '#E8B094';
      g.fill();
      avatarEllipse(g, 80, 113, 12, 8, 'rgba(143, 78, 72, 0.2)');
      // 耳环
      avatarEllipse(g, 52, 87.5, 2.6, 2.6, '#FFD58A');
      avatarEllipse(g, 108, 87.5, 2.6, 2.6, '#FFD58A');

      // 脸
      g.beginPath();
      g.ellipse(80, 71.5, 23.5, 30.6, 0, 0, Math.PI * 2);
      g.fillStyle = linearGradient(g, 57, 42, 103, 103, [[0, '#FFE0C8'], [1, '#F2B99F']]);
      g.fill();

      // 前侧刘海（中分弧线）
      g.beginPath();
      g.moveTo(50, 76);
      g.bezierCurveTo(45, 45, 64, 29, 82, 29.5);
      g.bezierCurveTo(104, 30, 116, 48, 110, 79);
      g.bezierCurveTo(104, 58, 96, 49, 82, 41.5);
      g.bezierCurveTo(69, 51, 58, 60, 50, 76);
      g.closePath();
      g.fillStyle = hairColor;
      g.fill();
      // 两侧发束
      g.beginPath();
      g.moveTo(49, 75);
      g.bezierCurveTo(40, 95, 42, 115, 49, 125);
      g.bezierCurveTo(54, 106, 54, 86, 58, 66);
      g.closePath();
      g.fillStyle = hairColor;
      g.fill();
      g.beginPath();
      g.moveTo(111, 75);
      g.bezierCurveTo(120, 95, 118, 114, 111, 125);
      g.bezierCurveTo(107, 106, 106, 86, 102, 66);
      g.closePath();
      g.fillStyle = hairColor;
      g.fill();
      g.beginPath();
      g.moveTo(53, 57);
      g.bezierCurveTo(60, 40, 78, 33, 95, 38);
      g.strokeStyle = 'rgba(255, 190, 199, 0.24)';
      g.lineWidth = 2.2;
      g.stroke();

      // 眉毛
      g.strokeStyle = '#5A283B';
      g.lineWidth = 1.8;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(66.5, 61.2);
      g.quadraticCurveTo(71.5, 58.1, 77, 60.2);
      g.moveTo(83.6, 60.2);
      g.quadraticCurveTo(89, 58.1, 94, 61.2);
      g.stroke();
      // 眼睛与睫毛
      avatarEllipse(g, 71.4, 69.3, 2.5, 2.6, '#3D2034');
      avatarEllipse(g, 88.6, 69.3, 2.5, 2.6, '#3D2034');
      avatarEllipse(g, 72, 68.4, 0.7, 0.7, '#FFFFFF');
      avatarEllipse(g, 89.2, 68.4, 0.7, 0.7, '#FFFFFF');
      g.strokeStyle = '#3D2034';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(67.2, 68.2);
      g.lineTo(65.3, 66.7);
      g.moveTo(92.8, 68.2);
      g.lineTo(94.8, 66.7);
      g.stroke();
      // 鼻子
      avatarLine(g, [[80, 72], [78.7, 78.8], [81.5, 79.3]], 'rgba(181, 111, 91, 0.55)', 1.25);
      // 唇
      g.beginPath();
      g.moveTo(73.3, 85.8);
      g.quadraticCurveTo(80, 83.9, 86.8, 85.8);
      g.quadraticCurveTo(80, 93.4, 73.3, 85.8);
      g.closePath();
      g.fillStyle = '#C15168';
      g.fill();
      g.beginPath();
      g.moveTo(73.6, 85.9);
      g.quadraticCurveTo(80, 87.8, 86.5, 85.9);
      g.strokeStyle = 'rgba(255, 225, 225, 0.42)';
      g.lineWidth = 1;
      g.stroke();
      // 腮红
      g.save();
      g.globalAlpha = 0.2;
      avatarEllipse(g, 65.2, 80.5, 5.4, 3, '#F06A75');
      avatarEllipse(g, 95, 80.5, 5.4, 3, '#F06A75');
      g.restore();
    } else if (index === 2) {
      /* ----- 苏晚晴：深紫高领、黑色齐刘海短发、莓果色唇 ----- */
      const darkHair = linearGradient(g, 45, 28, 115, 130, [[0, '#2B2351'], [1, '#141132']]);
      // 后侧短发
      g.beginPath();
      g.moveTo(45, 102);
      g.bezierCurveTo(38, 75, 48, 40, 79, 32);
      g.bezierCurveTo(111, 29, 124, 61, 115, 102);
      g.bezierCurveTo(111, 113, 99, 114, 92, 109);
      g.lineTo(68, 109);
      g.bezierCurveTo(59, 114, 49, 113, 45, 102);
      g.closePath();
      g.fillStyle = darkHair;
      g.fill();

      // 肩部与毛衣
      g.beginPath();
      g.moveTo(8, 165);
      g.bezierCurveTo(16, 138, 47, 131, 80, 131);
      g.bezierCurveTo(113, 131, 144, 138, 152, 165);
      g.closePath();
      g.fillStyle = linearGradient(g, 28, 130, 132, 166, [[0, '#5B21B6'], [1, '#312E81']]);
      g.fill();
      // 高领
      roundedPath(g, 64, 110, 32, 29, 10);
      g.fillStyle = linearGradient(g, 64, 110, 96, 139, [[0, '#6D28D9'], [1, '#3B2A8E']]);
      g.fill();
      g.save();
      g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      g.lineWidth = 1.4;
      for (let x = 69; x <= 92; x += 5.5) {
        g.beginPath();
        g.moveTo(x, 116);
        g.lineTo(x - 0.6, 134);
        g.stroke();
      }
      g.restore();

      // 脖子
      roundedPath(g, 68, 98, 24, 27, 8);
      g.fillStyle = '#E7AB92';
      g.fill();

      // 耳朵
      avatarEllipse(g, 52, 75, 5.2, 6.8, '#F6C3B0');
      avatarEllipse(g, 108, 75, 5.2, 6.8, '#F6C3B0');
      // 脸
      g.beginPath();
      g.ellipse(80, 73, 25.2, 31.4, 0, 0, Math.PI * 2);
      g.fillStyle = linearGradient(g, 55, 44, 105, 104, [[0, '#FFE8DD'], [1, '#F4C2B2']]);
      g.fill();

      // 齐刘海短发前片
      g.beginPath();
      g.moveTo(48.5, 96);
      g.bezierCurveTo(43, 68, 49, 43, 68, 34);
      g.bezierCurveTo(86, 26, 107, 36, 111, 60);
      g.bezierCurveTo(115, 75, 113, 87, 110.5, 97);
      g.lineTo(105.5, 97);
      g.bezierCurveTo(104, 76, 99, 62, 94, 55);
      g.bezierCurveTo(84, 59, 68, 59.5, 60, 55);
      g.bezierCurveTo(55.5, 65, 53.8, 80, 54, 97);
      g.closePath();
      g.fillStyle = darkHair;
      g.fill();
      // 刘海高光
      g.save();
      g.strokeStyle = 'rgba(177, 165, 255, 0.25)';
      g.lineWidth = 2.3;
      g.beginPath();
      g.moveTo(57, 51);
      g.bezierCurveTo(66, 40, 80, 36, 95, 41);
      g.stroke();
      g.restore();
      // 小发夹
      g.save();
      g.translate(100, 55);
      g.rotate(0.46);
      roundedPath(g, -6, -1.5, 12, 3, 1.5);
      g.fillStyle = '#FDA4D1';
      g.fill();
      g.restore();

      // 眉毛
      g.strokeStyle = '#2C1E44';
      g.lineWidth = 1.8;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(66.5, 65.2);
      g.quadraticCurveTo(71.5, 62.4, 76.5, 64.2);
      g.moveTo(83.5, 64.2);
      g.quadraticCurveTo(88.8, 62.4, 94, 65.2);
      g.stroke();
      // 眼睛
      avatarEllipse(g, 71.4, 71.5, 2.6, 2.5, '#2A1B40');
      avatarEllipse(g, 88.6, 71.5, 2.6, 2.5, '#2A1B40');
      avatarEllipse(g, 72.1, 70.6, 0.72, 0.72, '#FFFFFF');
      avatarEllipse(g, 89.3, 70.6, 0.72, 0.72, '#FFFFFF');
      g.strokeStyle = '#2A1B40';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(66.8, 71.2);
      g.quadraticCurveTo(71.3, 66.9, 76.5, 70.2);
      g.moveTo(83.5, 70.2);
      g.quadraticCurveTo(88.8, 66.9, 93.5, 71.2);
      g.stroke();
      // 鼻子
      avatarLine(g, [[80, 74], [78.7, 80.8], [81.3, 81.4]], 'rgba(180, 110, 94, 0.5)', 1.2);
      // 莓果色唇
      g.beginPath();
      g.moveTo(72.8, 87.2);
      g.quadraticCurveTo(76.8, 84.3, 80, 86);
      g.quadraticCurveTo(83.2, 84.3, 87.2, 87.2);
      g.quadraticCurveTo(80, 94.3, 72.8, 87.2);
      g.closePath();
      g.fillStyle = '#B93A70';
      g.fill();
      g.beginPath();
      g.moveTo(73.3, 87.4);
      g.quadraticCurveTo(80, 90.1, 86.7, 87.4);
      g.strokeStyle = 'rgba(255, 212, 224, 0.5)';
      g.lineWidth = 1;
      g.stroke();
      // 腮红
      g.save();
      g.globalAlpha = 0.2;
      avatarEllipse(g, 64.6, 82.6, 5.4, 3, '#F47A99');
      avatarEllipse(g, 95.4, 82.6, 5.4, 3, '#F47A99');
      g.restore();
      // 珍珠耳钉
      avatarEllipse(g, 52.5, 88, 2.6, 2.6, '#FFF1F8');
      avatarEllipse(g, 107.5, 88, 2.6, 2.6, '#FFF1F8');
    } else {
      /* ----- 周予安：陶橘色外套、深肤、蓬松卷发、琥珀圆镜 ----- */
      const curlColor = '#1A173D';
      // 卷发后轮廓
      avatarEllipse(g, 80, 55, 35, 31, curlColor);
      [
        [53, 43, 11], [65, 33, 13], [81, 29, 14], [98, 32, 13], [110, 44, 11],
        [45, 66, 9], [115, 66, 9], [48, 54, 10], [112, 55, 10],
      ].forEach(function (bubble) {
        avatarEllipse(g, bubble[0], bubble[1], bubble[2], bubble[2], curlColor);
      });

      // 肩部与外套（陶橘色，和蓝绿背景形成对比）
      g.beginPath();
      g.moveTo(8, 165);
      g.bezierCurveTo(15, 137, 46, 129, 80, 129);
      g.bezierCurveTo(114, 129, 145, 137, 152, 165);
      g.closePath();
      g.fillStyle = linearGradient(g, 30, 128, 130, 165, [[0, '#C2410C'], [1, '#7C2D12']]);
      g.fill();
      // 白色圆领内搭
      g.beginPath();
      g.moveTo(63, 131);
      g.quadraticCurveTo(80, 149, 97, 131);
      g.quadraticCurveTo(80, 138, 63, 131);
      g.closePath();
      g.fillStyle = '#FFF4E8';
      g.fill();
      // 拉链与抽绳
      g.save();
      g.strokeStyle = 'rgba(255, 232, 205, 0.35)';
      g.lineWidth = 1.6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(80, 142);
      g.lineTo(80, 160);
      g.moveTo(69, 137);
      g.lineTo(67, 152);
      g.moveTo(91, 137);
      g.lineTo(93, 152);
      g.stroke();
      g.restore();

      // 脖子与阴影
      roundedPath(g, 67, 99, 26, 35, 8);
      g.fillStyle = '#C98B63';
      g.fill();
      avatarEllipse(g, 80, 113, 14, 8, 'rgba(95, 46, 38, 0.24)');

      // 耳朵与脸
      avatarEllipse(g, 51.5, 74, 6, 7.4, '#D6986F');
      avatarEllipse(g, 108.5, 74, 6, 7.4, '#D6986F');
      g.beginPath();
      g.ellipse(80, 72, 25.2, 31.6, 0, 0, Math.PI * 2);
      g.fillStyle = linearGradient(g, 55, 43, 105, 103, [[0, '#F3C5A1'], [1, '#D99A73']]);
      g.fill();

      // 前额卷发（一排小卷）
      [
        [55, 55, 8], [65, 51, 9], [77, 48, 9.5], [89, 50, 9], [101, 55, 8.4], [108, 63, 6.5], [52, 64, 6.5],
      ].forEach(function (bubble) {
        avatarEllipse(g, bubble[0], bubble[1], bubble[2], bubble[2], curlColor);
      });
      // 卷发高光弧
      g.save();
      g.strokeStyle = 'rgba(158, 145, 255, 0.26)';
      g.lineWidth = 2.2;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(68, 44, 11, Math.PI * 1.06, Math.PI * 1.6);
      g.stroke();
      g.beginPath();
      g.arc(92, 43, 12, Math.PI * 1.12, Math.PI * 1.62);
      g.stroke();
      g.restore();

      // 眉毛
      g.strokeStyle = '#251C35';
      g.lineWidth = 2.2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(66.4, 64.2);
      g.quadraticCurveTo(71.5, 61.8, 77, 63.8);
      g.moveTo(83.3, 63.8);
      g.quadraticCurveTo(89, 61.8, 93.9, 64.3);
      g.stroke();
      // 眼睛
      avatarEllipse(g, 71.5, 71.2, 2.3, 2.5, '#211831');
      avatarEllipse(g, 88.6, 71.2, 2.3, 2.5, '#211831');
      avatarEllipse(g, 72.1, 70.3, 0.68, 0.68, '#FFFFFF');
      avatarEllipse(g, 89.2, 70.3, 0.68, 0.68, '#FFFFFF');
      // 琥珀色圆镜
      g.strokeStyle = 'rgba(145, 83, 26, 0.88)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.arc(71.3, 70.5, 9.2, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(88.7, 70.5, 9.2, 0, Math.PI * 2);
      g.stroke();
      avatarLine(g, [[80.5, 70.2], [79.5, 70.2]], 'rgba(145, 83, 26, 0.88)', 1.6);
      avatarLine(g, [[62.1, 69.8], [53.5, 67.9]], 'rgba(145, 83, 26, 0.8)', 1.6);
      avatarLine(g, [[97.9, 69.8], [106.5, 67.9]], 'rgba(145, 83, 26, 0.8)', 1.6);
      // 镜片轻微反光
      g.save();
      g.globalAlpha = 0.13;
      avatarEllipse(g, 68.8, 67.7, 3.4, 2.2, '#FFFFFF');
      avatarEllipse(g, 86.2, 67.7, 3.4, 2.2, '#FFFFFF');
      g.restore();
      // 鼻子
      avatarLine(g, [[80, 73.5], [78.8, 80.2], [82, 80.9]], 'rgba(135, 78, 55, 0.6)', 1.45);
      // 胡须阴影与微笑
      g.save();
      g.globalAlpha = 0.38;
      g.beginPath();
      g.moveTo(67, 84);
      g.quadraticCurveTo(80, 101, 93, 84);
      g.quadraticCurveTo(86, 90, 80, 89.5);
      g.quadraticCurveTo(74, 90, 67, 84);
      g.closePath();
      g.fillStyle = '#2C2030';
      g.fill();
      g.restore();
      g.beginPath();
      g.moveTo(72.2, 86.2);
      g.quadraticCurveTo(80, 93.4, 87.8, 86.2);
      g.strokeStyle = '#F5E3D4';
      g.lineWidth = 2.4;
      g.lineCap = 'round';
      g.stroke();
      g.save();
      g.globalAlpha = 0.13;
      avatarEllipse(g, 64.7, 80.2, 5.5, 3.1, '#F07847');
      avatarEllipse(g, 95.3, 80.2, 5.5, 3.1, '#F07847');
      g.restore();
    }

    g.restore();
    return sprite;
  }

  let grainTile = null;
  let grainPattern = null;
  let avatarSprites = null;

  function drawImages(context) {
    if (!avatarSprites) {
      avatarSprites = [0, 1, 2, 3].map(createAvatarSprite);
    }
    if (!grainTile) {
      grainTile = createGrainTile();
    }
    if (!grainPattern) {
      grainPattern = context.createPattern(grainTile, 'repeat');
    }

    context.save();

    // 将离屏生成的头像小图经 clip 裁圆后，用 drawImage 画入主画布
    const avatarCenters = [77, 190, 303, 416];
    avatarCenters.forEach(function (centerX, index) {
      const diameter = 44;
      context.save();
      context.beginPath();
      context.arc(centerX, 765, 22, 0, Math.PI * 2);
      context.clip();
      context.drawImage(avatarSprites[index], centerX - diameter / 2, 765 - diameter / 2, diameter, diameter);
      context.restore();

      // 圆形高光描边
      context.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      context.lineWidth = 1.6;
      context.beginPath();
      context.arc(centerX, 765, 21.4, 0, Math.PI * 2);
      context.stroke();
    });

    // 离屏生成的颗粒小图以 createPattern 平铺整页，叠加纸感
    if (grainPattern) {
      context.save();
      context.fillStyle = grainPattern;
      context.fillRect(0, 0, WIDTH, HEIGHT);
      context.restore();
    }

    context.restore();
  }

  /* ------------------------------------------------------------------------
     9. 图层调度：清空后按 1 → targetStep 逐层重绘
     ------------------------------------------------------------------------ */

  const LAYERS = [
    null,
    drawBackground,
    drawCoordinateSystem,
    drawLines,
    drawRectangles,
    drawArcs,
    drawText,
    drawImages,
  ];

  const canvas = document.getElementById('scene');
  const context = canvas.getContext('2d');

  function renderScene(step) {
    // 每次重绘都重新设置 DPR 与变换矩阵，避免缩放累计
    resetContext(context);
    for (let layer = 1; layer <= step; layer += 1) {
      LAYERS[layer](context);
    }
  }

  /* ------------------------------------------------------------------------
     10. 右侧说明面板数据
     ------------------------------------------------------------------------ */

  const STEPS = [
    {
      status: '等待开始',
      title: '一张空白，等待落笔',
      summary: '先认识画布与重绘模型：切换步骤时清空整张画布，再按图层顺序，从第 1 层画到当前层。',
      apis: ['canvas', 'getContext("2d")', 'setTransform()', 'clearRect()'],
      code: [
        'const DPR = 2;',
        'canvas.width  = 540 * DPR;  // 1080',
        'canvas.height = 960 * DPR;  // 1920',
        '',
        'function renderScene(step) {',
        '  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);',
        '  ctx.clearRect(0, 0, 540, 960);',
        '  for (let i = 1; i <= step; i++) {',
        '    LAYERS[i](ctx);',
        '  }',
        '}',
      ].join('\n'),
      pitfalls: [
        '修改 canvas.width / height 会重置上下文，样式、变换和路径都要重新设置。',
        'DPR 只为高分辨率屏幕放大像素，绘制坐标仍使用 540 × 960 的逻辑尺寸。',
        '切换步骤要“先清空、再重绘”，这样后退和跳转才不残留旧图层。',
      ],
    },
    {
      status: '渐变背景',
      title: '铺一层柔光：渐变背景',
      summary: '用线性渐变确定整体色调，再叠加多层低透明度径向渐变，模拟光线从不同方向漫开。',
      apis: ['createLinearGradient()', 'createRadialGradient()', 'addColorStop()', 'fillRect()'],
      code: [
        'const base = ctx.createLinearGradient(0, 0, 540, 960);',
        'base.addColorStop(0,    "#EDE7FF");',
        'base.addColorStop(0.66, "#F0E2FF");',
        'base.addColorStop(1,    "#FFE8EF");',
        'ctx.fillStyle = base;',
        'ctx.fillRect(0, 0, 540, 960);',
        '',
        '// 径向柔光：中心浓、向边缘透明',
        'const glow = ctx.createRadialGradient(',
        '  470, 38, 0, 470, 38, 330);',
        'glow.addColorStop(0,    "rgba(255,184,158,.68)");',
        'glow.addColorStop(1,    "rgba(255,214,225,0)");',
        'ctx.fillStyle = glow;',
        'ctx.fillRect(0, 0, 540, 960);',
      ].join('\n'),
      pitfalls: [
        '渐变坐标是绘制坐标系中的位置，不是 CSS 像素；外圈颜色停靠点应设透明色。',
        'addColorStop() 的位置必须在 0–1 之间且从小到大，否则可能不生效。',
        '径向柔光要使用半透明色叠加，直接使用不透明色会得到生硬的色块。',
      ],
    },
    {
      status: '坐标系',
      title: '建立秩序：坐标系与网格',
      summary: '用 54px 的网格建立坐标参照，再用两条粉色虚线把目光引向参考点 (432, 270)。',
      apis: ['beginPath()', 'moveTo()', 'lineTo()', 'stroke()', 'setLineDash()'],
      code: [
        'for (let x = 54; x < 540; x += 54) {',
        '  const major = x % 108 === 0;',
        '  ctx.beginPath();',
        '  ctx.moveTo(x + 0.5, 0);   // +0.5 对齐像素',
        '  ctx.lineTo(x + 0.5, 960);',
        '  ctx.strokeStyle = major',
        '    ? "rgba(79,70,229,.14)"',
        '    : "rgba(79,70,229,.07)";',
        '  ctx.stroke();',
        '}',
        '// 目标点 (432, 270)：两条粉色虚线投影',
        'ctx.setLineDash([2.5, 4]);',
        'ctx.beginPath();',
        'ctx.moveTo(432, 216);',
        'ctx.lineTo(432, 270);',
        'ctx.moveTo(432, 270);',
        'ctx.lineTo(512, 270);',
        'ctx.stroke();',
      ].join('\n'),
      pitfalls: [
        '+0.5 的像素对齐能让 1px 细线落在像素中心，避免发虚。',
        'setLineDash() 会持续影响后续路径，用完要恢复为 []；stroke() 只描边当前路径。',
        '每画一条独立线之前调用 beginPath()，否则旧路径会被重复描边。',
      ],
    },
    {
      status: '直线与时间轴',
      title: '连接注意力：直线与时间轴',
      summary: '直线既能做装饰，也能组织信息：用渐隐细线划分标题，用实线与虚线区分时间轴的两个阶段。',
      apis: ['moveTo()', 'lineTo()', 'stroke()', 'setLineDash()', 'lineCap'],
      code: [
        'const y = [440, 484, 527, 570, 613];',
        'ctx.save();',
        'ctx.lineCap = "round";',
        'ctx.lineWidth = 2;',
        'ctx.strokeStyle = "rgba(79,70,229,.5)";',
        'for (let i = 0; i < 3; i++) {',
        '  ctx.beginPath();',
        '  ctx.moveTo(164, y[i]);',
        '  ctx.lineTo(164, y[i + 1]);',
        '  ctx.stroke();',
        '}',
        '// 午休段：虚线 + 暖色',
        'ctx.setLineDash([3, 5]);',
        'ctx.strokeStyle = "rgba(217,119,6,.6)";',
        'ctx.beginPath();',
        'ctx.moveTo(164, y[3]);',
        'ctx.lineTo(164, y[4]);',
        'ctx.stroke();',
        'ctx.restore();',
      ].join('\n'),
      pitfalls: [
        'setLineDash() 与 strokeStyle、lineWidth 都属于绘图状态，建议在 save() / restore() 内修改。',
        '虚线的起点由 moveTo() 决定；多条虚线要重新 beginPath() 才能重置虚线段。',
        '5 个端点连成 4 段：循环 i < 3 画前三段靛蓝实线，最后一段再切换成琥珀虚线，别把午休段也画成蓝色。',
      ],
    },
    {
      status: '圆角矩形与卡片',
      title: '托起信息：圆角矩形与胶囊',
      summary: '用 roundRect() 一次生成圆角路径，再配合半透明白色填充、白色描边与柔和阴影，做出轻盈的毛玻璃卡片。',
      apis: ['roundRect()', 'fill()', 'stroke()', 'createLinearGradient()', 'save() / restore()'],
      code: [
        'function drawGlassCard(y, h, r) {',
        '  const fill = ctx.createLinearGradient(',
        '    36, y, 504, y + h);',
        '  fill.addColorStop(0, "rgba(255,255,255,.74)");',
        '  fill.addColorStop(1, "rgba(255,255,255,.43)");',
        '',
        '  ctx.save();',
        '  ctx.beginPath();',
        '  ctx.roundRect(36, y, 468, h, r);',
        '  ctx.fillStyle = fill;',
        '  ctx.shadowColor = "rgba(76,61,157,.14)";',
        '  ctx.shadowBlur = 32;',
        '  ctx.shadowOffsetY = 14;',
        '  ctx.fill();',
        '  ctx.restore();',
        '',
        '  ctx.strokeStyle = "rgba(255,255,255,.92)";',
        '  ctx.lineWidth = 1.1;',
        '  ctx.stroke();',
        '}',
      ].join('\n'),
      pitfalls: [
        'beginPath() 要在 roundRect() 之前调用；已有子路径时直接 roundRect() 会接着原路径画。',
        '圆角半径不能超过宽或高的一半，极窄的胶囊要用 height / 2。',
        '阴影属于绘图状态，restore() 后再 stroke()，边框就不会带上模糊阴影。',
      ],
    },
    {
      status: '圆弧、圆点与图标',
      title: '赋予温度：圆弧、圆点与图标',
      summary: '用 arc() 画同心光环、时间节点和头像底座；再用简单几何线条组合出日历、时钟、定位三种白色线性图标。',
      apis: ['arc()', 'beginPath()', 'fill()', 'stroke()', 'createLinearGradient()'],
      code: [
        '// 时间轴节点',
        'const y = [484, 527, 570, 613];',
        'y.forEach((cy, i) => {',
        '  const lunch = i === 2;',
        '  ctx.fillStyle = lunch',
        '    ? "rgba(217,119,6,.14)"',
        '    : "rgba(79,70,229,.13)";',
        '  ctx.beginPath();',
        '  ctx.arc(164, cy, 8.6, 0, Math.PI * 2);',
        '  ctx.fill();',
        '',
        '  ctx.fillStyle = lunch ? "#D97706" : "#4F46E5";',
        '  ctx.beginPath();',
        '  ctx.arc(164, cy, 4.5, 0, Math.PI * 2);',
        '  ctx.fill();',
        '});',
      ].join('\n'),
      pitfalls: [
        '角度单位是弧度：整圆为 Math.PI * 2，半圆为 Math.PI；不要直接传 360。',
        'arc() 会根据当前路径自动补一条连接到圆起点的直线，因此务必配合 beginPath()。',
        '先画光晕再画实心点，最后画白色高光；顺序颠倒，小点会被外圈覆盖。',
      ],
    },
    {
      status: '文字与渐变标题',
      title: '说出邀请：文字与渐变标题',
      summary: '用 fillText() 和字体、对齐、基线属性排出信息层级；把线性渐变赋给 fillStyle，让主标题从靛蓝自然过渡到玫粉。',
      apis: ['fillText()', 'measureText()', 'textAlign', 'textBaseline', 'createLinearGradient()'],
      code: [
        'ctx.textAlign = "left";',
        'ctx.textBaseline = "alphabetic";',
        '',
        '// trackedWidth()：逐字 measureText 并累加 4.2px 字距',
        'ctx.font = "700 68px Avenir Next, Arial";',
        'const title = "INVITATION";',
        'const spacing = 4.2;',
        'const width = trackedWidth(ctx, title, spacing);',
        'const gradient = ctx.createLinearGradient(',
        '  68, 140, 472, 140);',
        'gradient.addColorStop(0,    "#4338CA");',
        'gradient.addColorStop(0.5,  "#7C3AED");',
        'gradient.addColorStop(1,    "#DB2777");',
        'ctx.fillStyle = gradient;',
        'let x = 270 - width / 2;',
        'for (const ch of title) {',
        '  ctx.fillText(ch, x, 147);',
        '  x += ctx.measureText(ch).width + spacing;',
        '}',
      ].join('\n'),
      pitfalls: [
        'fillText() 的字号单位是逻辑像素，文本基线由 textBaseline 决定；改字重需重设 font。',
        '渐变针对当前文本坐标：文字移动后要重新创建或平移坐标系，否则颜色不随文字变化。',
        'measureText() 返回的对象是只读度量结果；宽度变化时需重新测量，不能把宽度写死。',
      ],
    },
    {
      status: '离屏头像与颗粒',
      title: '注入质感：离屏头像与颗粒',
      summary: '用离屏 canvas 预先绘制四张原创小头像，再经 clip() 裁成圆形后 drawImage() 绘入主画布；另一张离屏颗粒小图以 createPattern() 平铺全页。',
      apis: ["createElement('canvas')", 'clip()', 'drawImage()', 'createPattern()', 'save() / restore()'],
      code: [
        'const sprite = document.createElement("canvas");',
        'sprite.width = sprite.height = 160;',
        'const g = sprite.getContext("2d");',
        '// …在离屏画布上绘制人物…',
        '',
        '// 主画布：裁圆后贴入头像',
        'ctx.save();',
        'ctx.beginPath();',
        'ctx.arc(centerX, 765, 22, 0, Math.PI * 2);',
        'ctx.clip();',
        'ctx.drawImage(sprite,',
        '  centerX - 22, 765 - 22, 44, 44);',
        'ctx.restore();',
        '',
        '// 颗粒平铺（grainTile 是提前绘制好的 120×120 离屏画布）',
        'const grainTile = createGrainTile();',
        'const pattern = ctx.createPattern(grainTile, "repeat");',
        'ctx.fillStyle = pattern;',
        'ctx.fillRect(0, 0, 540, 960);',
      ].join('\n'),
      pitfalls: [
        'clip() 只对后续绘制生效，且必须在 save() / restore() 之间使用，否则裁切区域会一直保留。',
        'drawImage() 的 3 参数写法不指定宽高，5 参数（dx, dy, dw, dh）写法按目标尺寸缩放。',
        'createPattern() 返回的图案不会被 fillStyle 自动拉伸，平铺时尽量选可无缝重复的小图。',
      ],
    },
  ];

  /* ------------------------------------------------------------------------
     11. DOM 引用与界面联动
     ------------------------------------------------------------------------ */

  const dom = {
    canvas: canvas,
    emptyHint: document.getElementById('emptyHint'),
    stepList: document.querySelector('.step-list'),
    stepButtons: Array.from(document.querySelectorAll('.step-btn')),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    allBtn: document.getElementById('allBtn'),
    resetBtn: document.getElementById('resetBtn'),
    stepStatus: document.getElementById('stepStatus'),
    progressDone: document.getElementById('progressDone'),
    progressFill: document.getElementById('progressFill'),
    panelIndex: document.getElementById('panelIndex'),
    panelTitle: document.getElementById('panelTitle'),
    panelDescription: document.getElementById('panelDescription'),
    apiTags: document.getElementById('apiTags'),
    codeSample: document.getElementById('codeSample'),
    pitfalls: document.getElementById('pitfalls'),
    codeBlock: document.querySelector('.code-block'),
  };

  let currentStep = 0;

  function updateIndicator(step) {
    const info = STEPS[step];
    dom.emptyHint.classList.toggle('is-hidden', step > 0);

    dom.canvas.setAttribute(
      'aria-label',
      step === 0
        ? '邀请函绘制画布，当前为空白画布'
        : '邀请函绘制画布，已绘制到步骤 ' + step + '：' + info.title
    );

    dom.stepButtons.forEach(function (button) {
      const buttonStep = Number(button.dataset.step);
      const isActive = buttonStep === step;
      const isDone = buttonStep <= step && step > 0;
      button.classList.toggle('is-active', isActive);
      button.classList.toggle('is-done', isDone);
      if (isActive) {
        button.setAttribute('aria-current', 'step');
      } else {
        button.removeAttribute('aria-current');
      }
    });

    dom.progressDone.textContent = String(step);
    dom.progressFill.style.width = (step / MAX_STEP) * 100 + '%';
    dom.stepStatus.textContent = '步骤 ' + step + ' / ' + MAX_STEP + ' · ' + info.status;

    dom.panelIndex.textContent = 'STEP ' + String(step).padStart(2, '0') + ' / ' + String(MAX_STEP).padStart(2, '0');
    dom.panelTitle.textContent = info.title;
    dom.panelDescription.textContent = info.summary;
    dom.codeSample.textContent = info.code;

    dom.apiTags.replaceChildren();
    info.apis.forEach(function (api) {
      const item = document.createElement('li');
      item.textContent = api;
      dom.apiTags.appendChild(item);
    });

    dom.pitfalls.replaceChildren();
    info.pitfalls.forEach(function (pitfall) {
      const item = document.createElement('li');
      item.textContent = pitfall;
      dom.pitfalls.appendChild(item);
    });

    if (dom.codeBlock) {
      dom.codeBlock.scrollTop = 0;
      dom.codeBlock.scrollLeft = 0;
    }

    dom.prevBtn.disabled = step === 0;
    dom.nextBtn.disabled = step === MAX_STEP;
    dom.allBtn.disabled = step === MAX_STEP;

    // 移动端只横向滚动步骤条，把当前步骤按钮带到中间；
    // 不用 scrollIntoView，避免把页面纵向拉回顶部的步骤区。
    const activeButton = dom.stepButtons.find(function (button) {
      return Number(button.dataset.step) === step;
    });
    if (activeButton && dom.stepList && window.matchMedia('(max-width: 819px)').matches) {
      const listRect = dom.stepList.getBoundingClientRect();
      const buttonRect = activeButton.getBoundingClientRect();
      const centeredLeft =
        dom.stepList.scrollLeft +
        (buttonRect.left - listRect.left) -
        (dom.stepList.clientWidth - activeButton.offsetWidth) / 2;
      const maxScroll = Math.max(0, dom.stepList.scrollWidth - dom.stepList.clientWidth);
      if (typeof dom.stepList.scrollTo === 'function') {
        dom.stepList.scrollTo({
          left: Math.max(0, Math.min(maxScroll, centeredLeft)),
          behavior: 'smooth',
        });
      } else {
        dom.stepList.scrollLeft = Math.max(0, Math.min(maxScroll, centeredLeft));
      }
    }
  }

  /**
   * 跳转到指定步骤：先限制在 0–7，再清空并按层重绘，最后同步右侧面板与按钮状态
   */
  function goToStep(rawStep) {
    const step = clamp(Math.round(Number(rawStep) || 0), 0, MAX_STEP);
    currentStep = step;
    renderScene(step);
    updateIndicator(step);
    return currentStep;
  }

  /* ------------------------------------------------------------------------
     12. 事件绑定
     ------------------------------------------------------------------------ */

  dom.stepButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      goToStep(Number(button.dataset.step));
    });
  });

  dom.prevBtn.addEventListener('click', function () {
    goToStep(currentStep - 1);
  });

  dom.nextBtn.addEventListener('click', function () {
    goToStep(currentStep + 1);
  });

  dom.allBtn.addEventListener('click', function () {
    goToStep(MAX_STEP);
  });

  dom.resetBtn.addEventListener('click', function () {
    goToStep(0);
  });

  document.addEventListener('keydown', function (event) {
    // 不拦截浏览器的组合快捷键（如 Alt + ← 后退）
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goToStep(currentStep + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goToStep(currentStep - 1);
    }
  });

  // 初始化：确保实际像素尺寸无误，然后显示空白画布
  canvas.width = WIDTH * DPR;
  canvas.height = HEIGHT * DPR;
  goToStep(0);

  // 暴露只读调试接口，便于自动化验证与课堂演示
  window.InvitationLab = {
    get step() {
      return currentStep;
    },
    goToStep: goToStep,
    renderScene: renderScene,
    stepData: STEPS,
    width: WIDTH,
    height: HEIGHT,
    dpr: DPR,
  };
})();
