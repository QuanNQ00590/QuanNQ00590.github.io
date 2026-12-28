/* Tinker Bench — toàn bộ hình ảnh được vẽ thủ tục bằng Canvas 2D.
   Phong cách: xưởng gỗ ấm áp, thiết bị màu pastel, nét bo tròn thân thiện. */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});
  const { GADGETS, GADGET_ORDER, PARTS, FAULTS } = TB.DATA;

  const W = 1280;
  const H = 720;
  const CX = 615;
  const CY = 478;
  const FONT = "'Trebuchet MS', 'Segoe UI', system-ui, -apple-system, sans-serif";

  const MAT = { x: 340, y: 362, w: 500, h: 300 };
  const TRAY = { x: 922, y: 366, w: 334, h: 296 };
  const COVER_OFF = { x: 286, y: -18, rot: 0.12 };

  const SLOT_PARTS = {};
  GADGET_ORDER.forEach((t) => {
    const map = {};
    (GADGETS[t].faults || []).forEach((fid) => {
      const f = FAULTS[fid];
      if (f && f.slot && GADGETS[t].slots[f.slot]) map[f.slot] = f.part;
    });
    SLOT_PARTS[t] = map;
  });

  /* ------------------------------------------------------------------
     Tiện ích màu cho lớp sơn (IAP/Đợt 3)
     ------------------------------------------------------------------ */

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function hexToRgb(hex) {
    let h = String(hex || '#888888').replace('#', '');
    if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
    const n = parseInt(h, 16);
    if (!Number.isFinite(n)) return [136, 136, 136];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mixHex(a, b, t) {
    const ca = hexToRgb(a), cb = hexToRgb(b);
    const k = clamp01(t);
    const r = Math.round(ca[0] + (cb[0] - ca[0]) * k);
    const g = Math.round(ca[1] + (cb[1] - ca[1]) * k);
    const bl = Math.round(ca[2] + (cb[2] - ca[2]) * k);
    return '#' + [r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  function paintStops(paint, fallback) {
    if (!paint || !paint.color) return fallback;
    const fin = paint.finish || 'matte';
    const topK = fin === 'metallic' ? 0.62 : fin === 'glossy' ? 0.4 : 0.24;
    const botK = fin === 'metallic' ? 0.52 : fin === 'glossy' ? 0.34 : 0.26;
    return [mixHex(paint.color, '#ffffff', topK), paint.color, mixHex(paint.color, '#0a0f1c', botK)];
  }

  function rrPath(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    rrPath(c, x, y, w, h, r);
  }

  function fillRR(c, x, y, w, h, r, fill, stroke, lw) {
    rr(c, x, y, w, h, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw || 1;
      c.stroke();
    }
  }

  function strokeRR(c, x, y, w, h, r, stroke, lw) {
    rr(c, x, y, w, h, r);
    c.strokeStyle = stroke;
    c.lineWidth = lw || 1;
    c.stroke();
  }

  function circle(c, x, y, r, fill, stroke, lw) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw || 1;
      c.stroke();
    }
  }

  function ellipse(c, x, y, rx, ry, fill) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }

  function txt(c, str, x, y, o) {
    o = o || {};
    c.save();
    c.font = `${o.weight || 700} ${o.size || 14}px ${FONT}`;
    c.fillStyle = o.color || '#fff';
    c.textAlign = o.align || 'center';
    c.textBaseline = o.baseline || 'middle';
    if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
    if (o.stroke) {
      c.lineWidth = o.strokeW || 3;
      c.strokeStyle = o.stroke;
      c.lineJoin = 'round';
      c.strokeText(str, x, y);
    }
    c.fillText(str, x, y);
    c.restore();
  }

  function line(c, x1, y1, x2, y2, color, lw, cap) {
    c.save();
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.strokeStyle = color;
    c.lineWidth = lw || 2;
    c.lineCap = cap || 'round';
    c.stroke();
    c.restore();
  }

  function pointInRect(px, py, r, pad) {
    pad = pad || 0;
    return px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
  }

  /* ============================================================
     XƯỞNG
     ============================================================ */

  function subArc(c, x, y, r) {
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, Math.PI * 2);
  }

  function cloudShape(c, x, y, s) {
    c.beginPath();
    subArc(c, x - 16 * s, y + 4 * s, 12 * s);
    subArc(c, x, y - 2 * s, 16 * s);
    subArc(c, x + 17 * s, y + 4 * s, 12 * s);
    subArc(c, x + 2 * s, y + 8 * s, 13 * s);
  }

  function drawCloud(c, x, y, s, alpha) {
    c.save();
    c.fillStyle = `rgba(255,255,255,${alpha})`;
    cloudShape(c, x, y, s);
    c.fill();
    c.restore();
  }

  function drawWindow(c, t) {
    const x = 334, y = 84, w = 236, h = 182;
    c.save();
    c.shadowColor = 'rgba(80,45,20,.28)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 8;
    fillRR(c, x - 10, y - 10, w + 20, h + 20, 14, '#fbf1de');
    c.restore();
    fillRR(c, x - 10, y - 10, w + 20, h + 20, 14, '#fbf1de', '#c9a678', 3);

    c.save();
    rr(c, x + 4, y + 4, w - 8, h - 8, 6);
    c.clip();
    const sky = c.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#6f9bd8');
    sky.addColorStop(0.55, '#f4b183');
    sky.addColorStop(1, '#ffe2a6');
    c.fillStyle = sky;
    c.fillRect(x, y, w, h);

    const sunX = x + w * 0.68, sunY = y + h * 0.6;
    const sg = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, 78);
    sg.addColorStop(0, 'rgba(255,246,200,.95)');
    sg.addColorStop(0.25, 'rgba(255,226,155,.65)');
    sg.addColorStop(1, 'rgba(255,210,140,0)');
    c.fillStyle = sg;
    c.fillRect(x, y, w, h);
    circle(c, sunX, sunY, 19, '#fff3c4');

    drawCloud(c, x + 42 + ((t * 4) % 30), y + 42, 0.9, 0.72);
    drawCloud(c, x + 152 + ((t * 3) % 36), y + 76, 0.62, 0.58);

    c.fillStyle = '#7f9c8a';
    c.beginPath();
    c.moveTo(x, y + h);
    c.quadraticCurveTo(x + 50, y + h - 56, x + 120, y + h - 22);
    c.quadraticCurveTo(x + 180, y + h - 62, x + w, y + h - 28);
    c.lineTo(x + w, y + h);
    c.closePath();
    c.fill();
    c.fillStyle = '#5d8373';
    c.beginPath();
    c.moveTo(x, y + h);
    c.quadraticCurveTo(x + 78, y + h - 32, x + 158, y + h - 8);
    c.quadraticCurveTo(x + 202, y + h - 28, x + w, y + h - 6);
    c.lineTo(x + w, y + h);
    c.closePath();
    c.fill();

    // Chim nhỏ bay xa
    c.strokeStyle = 'rgba(50,60,80,.45)';
    c.lineWidth = 1.7;
    c.lineCap = 'round';
    const bx = x + 70 + Math.sin(t * 0.7) * 8, by = y + 66 + Math.cos(t * 0.9) * 4;
    c.beginPath();
    c.moveTo(bx - 7, by);
    c.quadraticCurveTo(bx - 3, by - 4, bx, by);
    c.quadraticCurveTo(bx + 3, by - 4, bx + 7, by);
    c.stroke();
    c.restore();

    // Khung cửa
    c.fillStyle = '#fbf1de';
    c.fillRect(x + w / 2 - 4, y + 2, 8, h - 4);
    c.fillRect(x + 2, y + h * 0.54 - 4, w - 4, 8);
    c.strokeStyle = 'rgba(120,90,60,.25)';
    c.lineWidth = 1;
    c.strokeRect(x + 4, y + 4, w - 8, h - 8);

    // Bệ cửa sổ
    fillRR(c, x - 24, y + h + 2, w + 48, 16, 6, '#f3e4cb', '#c9a678', 2);

    // Chậu cây nhỏ trên bệ cửa
    c.save();
    c.translate(x + w - 20, y + h - 30);
    c.fillStyle = '#d97757';
    c.beginPath();
    c.moveTo(-15, 22);
    c.lineTo(15, 22);
    c.lineTo(11, 42);
    c.lineTo(-11, 42);
    c.closePath();
    c.fill();
    fillRR(c, -17, 18, 34, 8, 4, '#eb8f70');
    const leafAngles = [-2.4, -1.9, -1.2, -0.6, -2.8];
    leafAngles.forEach((a, i) => {
      c.save();
      c.translate(0, 18);
      c.rotate(a);
      c.fillStyle = i % 2 ? '#4f9a7c' : '#6bb58f';
      c.beginPath();
      c.ellipse(0, -20, 7, 19, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    });
    c.restore();
  }

  function drawPegboard(c, t) {
    const x = 592, y = 86, w = 322, h = 190;
    c.save();
    c.shadowColor = 'rgba(70,40,18,.25)';
    c.shadowBlur = 14;
    c.shadowOffsetY = 6;
    fillRR(c, x, y, w, h, 16, '#d9bd93');
    c.restore();
    fillRR(c, x, y, w, h, 16, '#d9bd93', '#b58f60', 3);
    fillRR(c, x + 6, y + 6, w - 12, h - 12, 12, null, 'rgba(255,255,255,.22)', 1.5);

    c.fillStyle = 'rgba(92,62,36,.26)';
    for (let gy = y + 18; gy < y + h - 8; gy += 20) {
      for (let gx = x + 18; gx < x + w - 8; gx += 20) {
        c.beginPath();
        c.arc(gx, gy, 2, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Tua vít treo ngang
    c.save();
    c.translate(x + 88, y + 54);
    c.rotate(-0.1);
    c.shadowColor = 'rgba(40,20,8,.25)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 4;
    fillRR(c, 8, -5, 74, 10, 4, '#8e9aa8');
    c.shadowColor = 'transparent';
    c.fillStyle = '#b8c2ce';
    c.beginPath();
    c.moveTo(80, -5);
    c.lineTo(94, -2);
    c.lineTo(94, 2);
    c.lineTo(80, 5);
    c.closePath();
    c.fill();
    fillRR(c, -52, -18, 68, 36, 15, '#e9674e');
    fillRR(c, -46, -12, 54, 8, 4, 'rgba(255,255,255,.24)');
    c.fillStyle = 'rgba(80,25,15,.28)';
    for (let i = 0; i < 4; i++) fillRR(c, -34 + i * 12, -5, 4, 18, 2, 'rgba(80,25,15,.28)');
    c.restore();

    // Cờ lê treo dọc
    c.save();
    c.translate(x + 182, y + 72);
    c.rotate(0.08);
    c.shadowColor = 'rgba(40,20,8,.25)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 4;
    c.strokeStyle = '#8794a3';
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -30);
    c.lineTo(0, 34);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(-2.5, -26);
    c.lineTo(-2.5, 26);
    c.stroke();
    c.shadowColor = 'transparent';
    circle(c, 0, -36, 15, null, '#8794a3', 10);
    c.fillStyle = '#d9bd93';
    c.fillRect(-6, -54, 12, 13);
    circle(c, 0, 40, 11, null, '#8794a3', 8);
    c.restore();

    // Cọ treo
    c.save();
    c.translate(x + 232, y + 88);
    c.rotate(-0.06);
    c.shadowColor = 'rgba(40,20,8,.25)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 4;
    fillRR(c, -7, -56, 14, 76, 6, '#b97742');
    fillRR(c, -12, 16, 24, 14, 4, '#8e9aa8');
    c.fillStyle = '#f0c36a';
    c.beginPath();
    c.moveTo(-13, 30);
    c.lineTo(13, 30);
    c.lineTo(10, 54);
    c.lineTo(-10, 54);
    c.closePath();
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(120,80,30,.35)';
    c.lineWidth = 1.5;
    for (let i = -7; i <= 7; i += 3.5) {
      c.beginPath();
      c.moveTo(i, 32);
      c.lineTo(i, 52);
      c.stroke();
    }
    c.restore();

    // Cuộn băng dính
    c.save();
    c.translate(x + 82, y + 136);
    c.shadowColor = 'rgba(40,20,8,.25)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 4;
    circle(c, 0, 0, 26, '#f0bd4f');
    c.shadowColor = 'transparent';
    circle(c, 0, 0, 26, null, '#c9952f', 3);
    circle(c, 0, 0, 13, '#d9bd93', 'rgba(80,50,25,.3)', 2);
    c.fillStyle = '#f7d98a';
    c.fillRect(17, -4, 20, 8);
    c.restore();

    // Hũ bút
    c.save();
    c.translate(x + 274, y + 148);
    fillRR(c, -18, -2, 36, 40, 8, '#6d9fb5', '#477a91', 2);
    ['#e9674e', '#f0bd4f', '#4f9a7c'].forEach((col, i) => {
      c.save();
      c.translate(-10 + i * 10, -2);
      c.rotate(-0.18 + i * 0.18);
      fillRR(c, -3, -38, 6, 42, 3, col);
      c.restore();
    });
    c.restore();

    txt(c, 'DỤNG CỤ', x + w / 2, y + h - 14, { size: 9.5, weight: 800, color: 'rgba(92,62,36,.55)' });
  }

  function drawShelf(c, t) {
    const sx = 922, sw = 338;

    // Kệ trên
    c.save();
    c.shadowColor = 'rgba(60,35,15,.28)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 6;
    fillRR(c, sx, 166, sw, 14, 5, '#b47a48');
    c.restore();
    fillRR(c, sx, 166, sw, 14, 5, '#b47a48', '#7f522b', 2);
    [sx + 32, sx + sw - 46].forEach((bx) => {
      c.fillStyle = '#8b5c34';
      c.beginPath();
      c.moveTo(bx, 180);
      c.lineTo(bx + 14, 180);
      c.lineTo(bx + 14, 200);
      c.closePath();
      c.fill();
    });

    // Cây cảnh
    c.save();
    c.translate(sx + 36, 138);
    c.fillStyle = '#d97757';
    c.beginPath();
    c.moveTo(-17, 12);
    c.lineTo(17, 12);
    c.lineTo(12, 30);
    c.lineTo(-12, 30);
    c.closePath();
    c.fill();
    fillRR(c, -19, 7, 38, 8, 4, '#eb8f70');
    [-0.55, 0, 0.55].forEach((a, i) => {
      c.save();
      c.translate(0, 7);
      c.rotate(a);
      c.fillStyle = i === 1 ? '#5aa383' : '#6eb892';
      c.beginPath();
      c.ellipse(0, -18, 8, 22, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    });
    c.restore();

    // Hộp xếp chồng
    fillRR(c, sx + 72, 118, 58, 48, 7, '#6fa8bd', '#4b8197', 2);
    fillRR(c, sx + 80, 128, 42, 24, 4, 'rgba(255,255,255,.18)');
    txt(c, 'ỐC', sx + 101, 141, { size: 10, weight: 800, color: 'rgba(255,255,255,.8)' });
    fillRR(c, sx + 112, 138, 46, 28, 6, '#f2b25c', '#c88839', 2);
    txt(c, 'VÍT', sx + 135, 153, { size: 9, weight: 800, color: '#7a4a1d' });

    // Radio cổ
    c.save();
    c.translate(sx + 212, 140);
    line(c, 32, -23, 52, -62, '#6f7b8a', 2.5);
    circle(c, 52, -63, 3, '#f0bd4f');
    fillRR(c, -46, -24, 92, 50, 8, '#f5e8cf', '#c1a67f', 2);
    circle(c, -24, 1, 16, '#36465d', '#233246', 3);
    circle(c, -24, 1, 7, '#6f8aa3');
    fillRR(c, 0, -12, 36, 9, 4, '#36465d');
    circle(c, 12, 9, 6, '#e9674e');
    circle(c, 28, 9, 6, '#f0bd4f');
    c.restore();

    // Sách + cúp nhỏ
    fillRR(c, sx + 278, 142, 44, 10, 3, '#7c9be0');
    fillRR(c, sx + 282, 132, 38, 10, 3, '#f08f74');
    fillRR(c, sx + 286, 122, 30, 10, 3, '#7fbf9f');
    c.save();
    c.translate(sx + 302, 108);
    c.fillStyle = '#f0bd4f';
    c.beginPath();
    c.moveTo(-10, -10);
    c.lineTo(10, -10);
    c.lineTo(7, 4);
    c.lineTo(0, 9);
    c.lineTo(-7, 4);
    c.closePath();
    c.fill();
    fillRR(c, -2.5, 8, 5, 7, 2, '#c9952f');
    fillRR(c, -8, 14, 16, 4, 2, '#8b5c34');
    c.restore();

    // Kệ dưới
    c.save();
    c.shadowColor = 'rgba(60,35,15,.22)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 5;
    fillRR(c, sx + 8, 286, sw - 16, 12, 5, '#b47a48');
    c.restore();
    fillRR(c, sx + 8, 286, sw - 16, 12, 5, '#b47a48', '#7f522b', 2);

    // Ba hộp đựng đồ
    const bins = [
      { x: sx + 24, w: 82, h: 60, col: '#d98a5e', col2: '#bd6c44', label: 'LINH KIỆN' },
      { x: sx + 116, w: 86, h: 52, col: '#6f9fb5', col2: '#54839a', label: 'DÂY CÁP' },
      { x: sx + 212, w: 104, h: 62, col: '#e7c064', col2: '#cda43f', label: 'PHỤ TÙNG' }
    ];
    bins.forEach((b) => {
      const y = 286 - b.h;
      fillRR(c, b.x, y, b.w, b.h, 9, b.col, b.col2, 2);
      fillRR(c, b.x + 8, y - 7, b.w - 16, 13, 6, b.col2);
      fillRR(c, b.x + b.w / 2 - 14, y + 8, 28, 8, 4, 'rgba(30,25,30,.28)');
      fillRR(c, b.x + 10, y + b.h - 26, b.w - 20, 18, 5, 'rgba(255,255,255,.85)');
      txt(c, b.label, b.x + b.w / 2, y + b.h - 17, { size: 8.5, weight: 800, color: '#5f4630' });
    });
  }

  function drawLeftWall(c, t) {
    // Đồng hồ treo tường
    c.save();
    c.translate(142, 142);
    c.shadowColor = 'rgba(60,35,15,.3)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 5;
    circle(c, 0, 0, 40, '#8b5c34');
    c.shadowColor = 'transparent';
    circle(c, 0, 0, 40, null, '#6c4526', 3);
    circle(c, 0, 0, 32, '#fdf4e3', '#d7c3a3', 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(c, Math.cos(a) * 26, Math.sin(a) * 26, Math.cos(a) * 29, Math.sin(a) * 29, 'rgba(100,70,40,.55)', i % 3 === 0 ? 2.4 : 1.4);
    }
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;
    const ha = (hr / 12) * Math.PI * 2 - Math.PI / 2;
    const ma = (min / 60) * Math.PI * 2 - Math.PI / 2;
    const sa = (sec / 60) * Math.PI * 2 - Math.PI / 2;
    line(c, 0, 0, Math.cos(ha) * 16, Math.sin(ha) * 16, '#3a2a1c', 4.2);
    line(c, 0, 0, Math.cos(ma) * 23, Math.sin(ma) * 23, '#3a2a1c', 3);
    line(c, 0, 0, Math.cos(sa) * 26, Math.sin(sa) * 26, '#e9674e', 1.8);
    circle(c, 0, 0, 4, '#e9674e');
    c.restore();

    // Khung chữ
    fillRR(c, 34, 200, 216, 102, 10, '#a26d43', '#6c4526', 5);
    fillRR(c, 42, 208, 200, 86, 6, '#f7ecd8', '#d8c3a2', 2);
    txt(c, 'TINKER BENCH', 142, 238, { size: 21, weight: 900, color: '#8a5a34' });
    line(c, 92, 254, 192, 254, 'rgba(160,110,60,.35)', 2);
    txt(c, 'Sửa tận tâm · Chữa tận tình', 142, 272, { size: 11.5, weight: 700, color: '#a07f5e' });
  }

  const MAT_THEME_DEFAULT = {
    bg: '#2e6865', inner: '#3b7e78', edge: '#1c4745',
    stitch: 'rgba(250,226,176,.42)', grid: 'rgba(255,255,255,.055)', label: 'rgba(255,240,210,.48)'
  };

  function drawMat(c, theme) {
    const m = MAT;
    const th = Object.assign({}, MAT_THEME_DEFAULT, theme || {});
    c.save();
    c.shadowColor = 'rgba(30,14,4,.35)';
    c.shadowBlur = 22;
    c.shadowOffsetY = 10;
    fillRR(c, m.x, m.y, m.w, m.h, 30, th.edge);
    c.restore();
    fillRR(c, m.x, m.y, m.w, m.h, 30, th.bg, th.edge, 4);
    fillRR(c, m.x + 13, m.y + 13, m.w - 26, m.h - 26, 22, th.inner);

    // Lưới kỹ thuật mờ kiểu thảm ESD
    c.save();
    rr(c, m.x + 26, m.y + 26, m.w - 52, m.h - 52, 14);
    c.clip();
    c.strokeStyle = th.grid;
    c.lineWidth = 1.2;
    for (let gx = m.x + 46; gx < m.x + m.w - 26; gx += 28) {
      c.beginPath(); c.moveTo(gx, m.y + 26); c.lineTo(gx, m.y + m.h - 26); c.stroke();
    }
    for (let gy = m.y + 46; gy < m.y + m.h - 26; gy += 28) {
      c.beginPath(); c.moveTo(m.x + 26, gy); c.lineTo(m.x + m.w - 26, gy); c.stroke();
    }
    c.restore();

    c.save();
    c.setLineDash([8, 8]);
    strokeRR(c, m.x + 24, m.y + 24, m.w - 48, m.h - 48, 16, th.stitch, 2);
    c.restore();

    // Điểm neo ở 4 góc
    const pts = [
      [m.x + 28, m.y + 28], [m.x + m.w - 28, m.y + 28],
      [m.x + 28, m.y + m.h - 28], [m.x + m.w - 28, m.y + m.h - 28]
    ];
    pts.forEach((p) => {
      circle(c, p[0], p[1], 6, 'rgba(0,0,0,.22)', th.stitch, 2);
    });

    // Nhãn ESD nhỏ ở góc thảm
    txt(c, 'ESD SAFE', m.x + 36, m.y + 42, { size: 7.5, weight: 800, color: th.label, align: 'left' });
    txt(c, 'TINKER BENCH  ·  BÀN SỬA CHỮA', m.x + m.w / 2, m.y + m.h - 34, {
      size: 10.5, weight: 800, color: th.label
    });
  }

  function drawBench(c, t, theme) {
    const g = c.createLinearGradient(0, 354, 0, 686);
    g.addColorStop(0, '#d79d65');
    g.addColorStop(0.45, '#c68953');
    g.addColorStop(1, '#af7242');
    c.fillStyle = g;
    c.fillRect(0, 354, W, 332);

    for (let y = 417; y < 682; y += 84) {
      c.fillStyle = 'rgba(80,45,20,.14)';
      c.fillRect(0, y, W, 3);
      c.fillStyle = 'rgba(255,230,190,.12)';
      c.fillRect(0, y + 3, W, 2);
    }

    c.strokeStyle = 'rgba(90,52,24,.1)';
    c.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const yy = 372 + i * 22;
      c.beginPath();
      for (let x = 0; x <= W; x += 80) {
        const y = yy + Math.sin((x + i * 53) * 0.012) * 3;
        if (x === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }

    c.fillStyle = 'rgba(255,235,200,.35)';
    c.fillRect(0, 354, W, 4);
    c.fillStyle = 'rgba(70,40,18,.25)';
    c.fillRect(0, 680, W, 7);

    const fg = c.createLinearGradient(0, 686, 0, 720);
    fg.addColorStop(0, '#945f36');
    fg.addColorStop(1, '#744624');
    c.fillStyle = fg;
    c.fillRect(0, 686, W, 34);
    c.strokeStyle = 'rgba(40,20,8,.35)';
    c.lineWidth = 3;
    c.strokeRect(20, 694, 300, 26);
    c.strokeRect(960, 694, 300, 26);
    fillRR(c, 150, 702, 42, 8, 4, '#d9b07a');
    fillRR(c, 1090, 702, 42, 8, 4, '#d9b07a');

    // Vệt nắng hắt từ cửa sổ
    const beam = c.createLinearGradient(430, 260, 640, 660);
    beam.addColorStop(0, 'rgba(255,240,200,.2)');
    beam.addColorStop(1, 'rgba(255,235,190,0)');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(346, 270);
    c.lineTo(572, 270);
    c.lineTo(770, 690);
    c.lineTo(360, 690);
    c.closePath();
    c.fill();

    drawMat(c, theme);

    // Hạt bụi lơ lửng trong nắng
    for (let i = 0; i < 14; i++) {
      const px = 400 + ((i * 97.3) % 310);
      const base = 320 + ((i * 61.7) % 260);
      const py = base + Math.sin(t * 0.5 + i * 1.7) * 14;
      const a = 0.12 + 0.1 * Math.sin(t * 1.2 + i);
      if (a > 0) circle(c, px, py, 1.6 + (i % 3) * 0.8, `rgba(255,246,214,${a})`);
    }
  }

  function drawWorkshopTier(c, t, tier, phase) {
    const tt = t || 0;
    const name = String(tier || 'home').toLowerCase();
    if (phase === 'wall') {
      if (name === 'street') {
        // Khung bằng khen treo tường phía trên kệ
        const cw = 92, ch = 62;
        c.save();
        c.translate(1038, 82);
        c.rotate(-0.025);
        c.shadowColor = 'rgba(50,28,10,.35)';
        c.shadowBlur = 10;
        c.shadowOffsetY = 4;
        fillRR(c, -cw / 2, -ch / 2, cw, ch, 5, '#7b4d2a');
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;
        c.shadowOffsetY = 0;
        fillRR(c, -cw / 2, -ch / 2, cw, ch, 5, '#7b4d2a', '#4b2b14', 2.2);
        fillRR(c, -cw / 2 + 6, -ch / 2 + 6, cw - 12, ch - 12, 2.5, '#fbf2df', '#c8a878', 1.2);
        strokeRR(c, -cw / 2 + 9, -ch / 2 + 9, cw - 18, ch - 18, 1.5, 'rgba(150,104,56,.4)', 1);
        txt(c, 'CHỨNG NHẬN', 0, -15, { size: 7.4, weight: 900, color: '#7a4a26' });
        line(c, -27, -7, 27, -7, 'rgba(140,94,48,.5)', 1.2);
        line(c, -21, 0, 21, 0, 'rgba(140,94,48,.28)', 1.5);
        line(c, -14, 6, 14, 6, 'rgba(140,94,48,.28)', 1.5);
        c.fillStyle = '#c9452f';
        c.beginPath();
        c.moveTo(-4.5, 15);
        c.lineTo(-6.5, 24);
        c.lineTo(-1.5, 21.5);
        c.lineTo(0, 24.5);
        c.lineTo(4.5, 15);
        c.closePath();
        c.fill();
        c.save();
        c.shadowColor = 'rgba(190,120,30,.5)';
        c.shadowBlur = 5;
        circle(c, 0, 13, 6.2, '#d9a23f', '#a36d20', 1.2);
        c.restore();
        circle(c, 0, 13, 2.3, 'rgba(255,236,180,.85)');
        circle(c, -cw / 2 + 10, -ch / 2 + 3, 2, '#d9b98c', '#6c4526', 1);
        circle(c, cw / 2 - 10, -ch / 2 + 3, 2, '#d9b98c', '#6c4526', 1);
        c.restore();
      }
      return;
    }
    const hiTech = name === 'hitech';
    const street = name === 'street';
    if (!hiTech && !street) return;

    // Dải LED âm tường dưới kệ dưới
    const sx = 922, sw = 338;
    const glow = 0.84 + 0.16 * Math.sin(tt * (hiTech ? 2.8 : 2.2));
    const rgb = hiTech ? [86, 214, 255] : [255, 176, 72];
    const wash = c.createLinearGradient(0, 298, 0, 346);
    wash.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.26 * glow})`);
    wash.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    c.fillStyle = wash;
    c.fillRect(sx + 6, 298, sw - 12, 46);
    c.save();
    c.shadowColor = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.9 * glow})`;
    c.shadowBlur = 16;
    const strip = c.createLinearGradient(sx + 14, 0, sx + sw - 14, 0);
    strip.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.85 * glow})`);
    strip.addColorStop(0.5, hiTech ? '#e2fcff' : '#fff3cc');
    strip.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.85 * glow})`);
    fillRR(c, sx + 14, 298, sw - 28, 4.2, 2.1, strip);
    c.restore();
    for (let i = 0; i < 5; i++) fillRR(c, sx + 36 + i * 66, 297.2, 7, 5.8, 1.8, 'rgba(46,32,22,.42)');
    if (!hiTech) return;

    // Dao động ký phát sáng trên kệ trên
    const ox = sx + 160, oy = 110, ow = 110, oh = 56;
    const ccx = ox + ow / 2, ccy = oy + oh / 2;
    const halo = c.createRadialGradient(ccx, ccy, 6, ccx, ccy, 88);
    halo.addColorStop(0, `rgba(86,224,255,${0.28 * glow})`);
    halo.addColorStop(1, 'rgba(86,224,255,0)');
    c.save();
    c.fillStyle = halo;
    c.fillRect(ccx - 96, ccy - 92, 192, 184);
    c.restore();
    c.save();
    c.shadowColor = 'rgba(0,8,16,.45)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 4;
    fillRR(c, ox, oy, ow, oh, 9, '#1a2736');
    c.restore();
    const casing = c.createLinearGradient(0, oy, 0, oy + oh);
    casing.addColorStop(0, '#31465e');
    casing.addColorStop(1, '#131d2a');
    fillRR(c, ox, oy, ow, oh, 9, casing, '#0a121c', 2.2);
    fillRR(c, ox + 5, oy + 4, ow - 10, 9, 4.5, 'rgba(255,255,255,.09)');
    const scrX = ox + 8, scrY = oy + 13, scrW = 57, scrH = 36;
    c.save();
    c.shadowColor = `rgba(110,232,255,${0.75 * glow})`;
    c.shadowBlur = 10;
    fillRR(c, scrX, scrY, scrW, scrH, 4, '#05161d', 'rgba(126,242,224,.45)', 1.3);
    c.restore();
    c.save();
    rr(c, scrX + 1.5, scrY + 1.5, scrW - 3, scrH - 3, 3.2);
    c.clip();
    c.strokeStyle = 'rgba(108,214,236,.16)';
    c.lineWidth = 1;
    for (let gx = scrX + 9; gx < scrX + scrW - 2; gx += 9) {
      c.beginPath();
      c.moveTo(gx, scrY + 2);
      c.lineTo(gx, scrY + scrH - 2);
      c.stroke();
    }
    for (let gy = scrY + 9; gy < scrY + scrH - 2; gy += 8) {
      c.beginPath();
      c.moveTo(scrX + 2, gy);
      c.lineTo(scrX + scrW - 2, gy);
      c.stroke();
    }
    const wave = c.createLinearGradient(scrX, 0, scrX + scrW, 0);
    wave.addColorStop(0, '#4fe3ff');
    wave.addColorStop(0.55, '#7ef2c0');
    wave.addColorStop(1, '#ffe08a');
    c.strokeStyle = wave;
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.shadowColor = 'rgba(96,232,255,.9)';
    c.shadowBlur = 7;
    const mid = scrY + scrH / 2;
    c.beginPath();
    for (let i = 0; i <= 22; i++) {
      const px = scrX + 3 + ((scrW - 6) * i) / 22;
      const env = Math.sin((i / 22) * Math.PI);
      const py = mid + Math.sin(i * 1.45 - tt * 5.2) * 10.5 * env * (i % 7 === 3 ? 1.15 : 0.55);
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
    c.restore();
    txt(c, 'OSC', ox + ow - 17, oy + 8.5, { size: 6.4, weight: 900, color: 'rgba(170,226,245,.85)' });
    const kx = scrX + scrW + 12;
    circle(c, kx, oy + 23, 5.6, '#223447', 'rgba(160,232,255,.55)', 1.4);
    line(c, kx, oy + 23, kx + 2.6, oy + 19.6, '#d8f6ff', 1.5);
    circle(c, kx + 14, oy + 23, 4.4, '#223447', 'rgba(160,232,255,.45)', 1.3);
    line(c, kx + 14, oy + 23, kx + 12, oy + 20.2, '#d8f6ff', 1.3);
    [0, 1, 2].forEach((i) => circle(c, kx - 2 + i * 9, oy + 39, 2.8, i === 0 ? '#7ef2c0' : (i === 1 ? '#4fe3ff' : 'rgba(255,255,255,.2)')));
    // Đầu dò tín hiệu nối lên từ đỉnh máy
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(8,12,20,.5)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(ox + ow - 26, oy);
    c.lineTo(sx + 264, 78);
    c.stroke();
    c.strokeStyle = '#b8cee0';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(ox + ow - 26, oy);
    c.lineTo(sx + 264, 78);
    c.stroke();
    c.restore();
    c.save();
    c.translate(1176, 94);
    c.rotate(-1.012);
    fillRR(c, -6, -3.5, 12, 7, 3, '#e0edf8', '#51657a', 1.2);
    c.restore();
    c.save();
    c.shadowColor = 'rgba(126,242,224,.9)';
    c.shadowBlur = 8;
    circle(c, sx + 264, 78, 3.6, '#7ef2c0', '#eaffff', 1.1);
    c.restore();
  }

  function drawWorkshop(c, t, env) {
    env = env || {};
    const wg = c.createLinearGradient(0, 0, 0, 352);
    wg.addColorStop(0, '#f4e5c9');
    wg.addColorStop(1, '#e4cfaa');
    c.fillStyle = wg;
    c.fillRect(0, 0, W, 352);

    // Họa tiết giấy dán tường
    for (let x = 0; x < W; x += 72) {
      c.fillStyle = x % 144 === 0 ? 'rgba(255,255,255,.15)' : 'rgba(140,104,66,.045)';
      c.fillRect(x, 0, 36, 308);
    }

    // Chân tường gỗ
    c.fillStyle = '#c99c6b';
    c.fillRect(0, 306, W, 48);
    c.fillStyle = 'rgba(255,255,255,.18)';
    c.fillRect(0, 306, W, 4);
    for (let x = 20; x < W; x += 110) {
      c.strokeStyle = 'rgba(92,58,32,.25)';
      c.lineWidth = 2;
      c.strokeRect(x, 317, 92, 27);
    }
    c.fillStyle = '#8a5b35';
    c.fillRect(0, 348, W, 6);

    // Ánh sáng ấm trần
    const warm = c.createRadialGradient(W * 0.52, 0, 20, W * 0.52, 0, 620);
    warm.addColorStop(0, 'rgba(255,236,190,.2)');
    warm.addColorStop(1, 'rgba(255,236,190,0)');
    c.fillStyle = warm;
    c.fillRect(0, 0, W, 420);

    drawLeftWall(c, t);
    drawWindow(c, t);
    drawPegboard(c, t);
    drawWorkshopTier(c, t, env.workshopTier, 'wall');
    drawShelf(c, t);
    drawWorkshopTier(c, t, env.workshopTier, 'shelf');
    drawBench(c, t, env.theme);
    drawDecor(c, t, env.decor || {});
  }

  /* ------------------------------------------------------------------
     Đồ trang trí 2D mua trong tab Xưởng
     ------------------------------------------------------------------ */

  function drawDecor(c, t, decor) {
    if (decor.fishtank) drawFishTankDecor(c, t);
    if (decor.lamp) drawLampDecor(c, t);
    if (decor.arcade) drawArcadeDecor(c, t);
    if (decor.plant) drawPlantDecor(c, t);
  }

  function drawLampDecor(c, t) {
    const bx = 66, by = 664;
    c.save();
    // Quầng sáng ấm
    const glow = c.createRadialGradient(bx + 14, by - 124, 6, bx + 14, by - 124, 150);
    glow.addColorStop(0, 'rgba(255,226,150,.28)');
    glow.addColorStop(0.55, 'rgba(255,210,130,.1)');
    glow.addColorStop(1, 'rgba(255,210,130,0)');
    c.fillStyle = glow;
    c.fillRect(bx - 140, by - 280, 300, 300);
    // Đế
    c.fillStyle = 'rgba(20,12,6,.28)';
    ellipse(c, bx + 4, by + 2, 46, 10, 'rgba(20,12,6,.28)');
    fillRR(c, bx - 40, by - 12, 80, 20, 10, '#2c3b4c', '#182430', 2.5);
    fillRR(c, bx - 32, by - 16, 64, 8, 4, 'rgba(255,255,255,.16)');
    // Thân đèn
    c.strokeStyle = '#d3a04b';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(bx, by - 12);
    c.quadraticCurveTo(bx - 22, by - 82, bx + 10, by - 138);
    c.stroke();
    circle(c, bx, by - 14, 7, '#b88639');
    // Chụp đèn
    c.save();
    c.translate(bx + 12, by - 138);
    c.rotate(-0.32);
    c.fillStyle = '#1f7a78';
    c.beginPath();
    c.moveTo(-22, -34);
    c.quadraticCurveTo(0, -46, 22, -34);
    c.lineTo(46, 20);
    c.quadraticCurveTo(0, 34, -46, 20);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.22)';
    c.lineWidth = 2;
    c.stroke();
    fillRR(c, -16, -42, 32, 10, 5, '#f0c05e');
    c.fillStyle = '#fff2b8';
    ellipse(c, 0, 24, 34, 10, 'rgba(255,244,196,.92)');
    c.restore();
    c.restore();
  }

  function drawPlantDecor(c, t) {
    const px = 300, py = 656;
    c.save();
    ellipse(c, px + 4, py + 6, 38, 9, 'rgba(20,12,6,.25)');
    // Lá
    const sway = Math.sin(t * 1.2) * 0.04;
    const leaves = [
      [-0.95, 64, 15, '#3f9a76'], [-0.45, 78, 17, '#56b088'], [0.05, 92, 18, '#6cc296'],
      [0.5, 76, 16, '#4aa57f'], [0.95, 58, 14, '#3a8f6c'], [-0.2, 54, 13, '#7bcf9f']
    ];
    leaves.forEach((lf, i) => {
      c.save();
      c.translate(px + (i - 2.5) * 5, py - 28);
      c.rotate(lf[0] + sway * (i % 2 ? 1 : -1));
      c.fillStyle = lf[3];
      c.beginPath();
      c.ellipse(0, -lf[1] / 2, lf[2], lf[1] / 2, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.2)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, -8);
      c.lineTo(0, -lf[1] + 8);
      c.stroke();
      c.restore();
    });
    // Chậu
    const pot = c.createLinearGradient(px - 34, 0, px + 34, 0);
    pot.addColorStop(0, '#d97c5c');
    pot.addColorStop(0.5, '#e88d6d');
    pot.addColorStop(1, '#b95f43');
    c.beginPath();
    c.moveTo(px - 34, py - 30);
    c.lineTo(px + 34, py - 30);
    c.lineTo(px + 25, py + 4);
    c.lineTo(px - 25, py + 4);
    c.closePath();
    c.fillStyle = pot;
    c.fill();
    fillRR(c, px - 38, py - 38, 76, 13, 6, '#f09a7c', 'rgba(120,55,30,.4)', 1.5);
    c.restore();
  }

  function drawArcadeDecor(c, t) {
    const ax = 162, ay = 662; // đáy tủ
    c.save();
    ellipse(c, ax + 3, ay + 4, 52, 9, 'rgba(18,10,5,.28)');
    // Thân tủ
    const body = c.createLinearGradient(ax - 44, 0, ax + 44, 0);
    body.addColorStop(0, '#3b2a68');
    body.addColorStop(0.55, '#56379b');
    body.addColorStop(1, '#2c1f52');
    fillRR(c, ax - 42, ay - 128, 84, 126, 8, body, '#1d1438', 2.5);
    fillRR(c, ax - 36, ay - 14, 72, 10, 4, '#1c1436');
    // Marquee phát sáng
    const pulse = 0.72 + 0.28 * Math.sin(t * 3.2);
    c.save();
    c.shadowColor = `rgba(255,110,220,${0.7 * pulse})`;
    c.shadowBlur = 14;
    fillRR(c, ax - 35, ay - 122, 70, 19, 5, '#ff74da');
    c.restore();
    txt(c, 'PIXEL', ax, ay - 112, { size: 10, weight: 900, color: '#3a1445' });
    // Màn hình
    fillRR(c, ax - 32, ay - 98, 64, 42, 5, '#101a2e', 'rgba(255,255,255,.2)', 1.5);
    const sg = c.createLinearGradient(ax - 28, ay - 94, ax + 28, ay - 60);
    sg.addColorStop(0, '#53e6d0');
    sg.addColorStop(1, '#2e88c7');
    fillRR(c, ax - 28, ay - 94, 56, 34, 3, sg);
    // Tàu pixel nhỏ
    const shipX = ax + Math.sin(t * 1.6) * 14;
    c.fillStyle = '#0f2540';
    c.fillRect(shipX - 7, ay - 76, 14, 5);
    c.fillRect(shipX - 2, ay - 81, 4, 5);
    c.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 5; i++) {
      const sx = ax - 24 + ((i * 23 + t * 12) % 48);
      const sy = ay - 92 + ((i * 11) % 26);
      c.fillRect(sx, sy, 2, 2);
    }
    // Bàn điều khiển
    c.save();
    c.translate(ax, ay - 44);
    c.rotate(-0.16);
    fillRR(c, -37, -6, 74, 18, 5, '#1e1638');
    fillRR(c, -24, -2, 14, 10, 3, '#ff5b7f');
    circle(c, 14, 2, 5, '#ffd166');
    circle(c, 27, 2, 5, '#62d9c7');
    c.restore();
    // Khe xu
    fillRR(c, ax - 15, ay - 20, 30, 8, 3, '#ff74da');
    c.restore();
  }

  function drawFishTankDecor(c, t) {
    const fx = 1180, fy = 664; // đáy bể
    c.save();
    ellipse(c, fx + 3, fy + 3, 64, 9, 'rgba(18,10,5,.26)');
    // Kệ gỗ nhỏ
    fillRR(c, fx - 62, fy - 10, 124, 12, 4, '#8a5a34', '#5c3a1f', 2);
    fillRR(c, fx - 54, fy, 10, 14, 3, '#6c4527');
    fillRR(c, fx + 44, fy, 10, 14, 3, '#6c4527');
    // Bể kính
    c.save();
    const glass = c.createLinearGradient(fx - 56, fy - 106, fx + 56, fy - 10);
    glass.addColorStop(0, 'rgba(125,220,245,.9)');
    glass.addColorStop(1, 'rgba(46,126,188,.92)');
    fillRR(c, fx - 56, fy - 106, 112, 96, 10, glass, 'rgba(230,250,255,.8)', 3);
    rr(c, fx - 53, fy - 103, 106, 90, 8);
    c.clip();
    // Đáy & cây thủy sinh
    c.fillStyle = '#e0bc83';
    c.beginPath();
    c.moveTo(fx - 55, fy - 22);
    c.quadraticCurveTo(fx - 20, fy - 34, fx + 10, fy - 24);
    c.quadraticCurveTo(fx + 35, fy - 16, fx + 55, fy - 26);
    c.lineTo(fx + 55, fy - 8);
    c.lineTo(fx - 55, fy - 8);
    c.closePath();
    c.fill();
    c.strokeStyle = '#2f9a6e';
    c.lineWidth = 4;
    c.lineCap = 'round';
    [-38, -30, 38].forEach((sx, i) => {
      c.beginPath();
      c.moveTo(fx + sx, fy - 24);
      c.quadraticCurveTo(fx + sx + Math.sin(t * 1.4 + i) * 8, fy - 52, fx + sx + Math.sin(t * 1.4 + i) * 5, fy - 76 - i * 4);
      c.stroke();
    });
    // Ba chú cá bơi
    const fishCols = ['#ff9a4d', '#ffe066', '#ff6b8b'];
    fishCols.forEach((col, i) => {
      const sp = 0.7 + i * 0.18;
      const cx = fx + Math.cos(t * sp + i * 2.1) * (34 - i * 5);
      const cy = fy - 72 + i * 15 + Math.sin(t * 2 + i) * 4;
      const dir = -Math.sin(t * sp + i * 2.1) >= 0 ? 1 : -1;
      c.save();
      c.translate(cx, cy);
      c.scale(dir, 1);
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, 0, 11, 6.5, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(-9, 0);
      c.lineTo(-18, -6 + Math.sin(t * 9 + i) * 2);
      c.lineTo(-18, 6 - Math.sin(t * 9 + i) * 2);
      c.closePath();
      c.fill();
      circle(c, 5, -2, 1.6, '#1b2438');
      c.restore();
    });
    // Bong bóng
    for (let i = 0; i < 5; i++) {
      const prog = (t * 0.22 + i * 0.2) % 1;
      const bx = fx - 20 + i * 11;
      const by = fy - 30 - prog * 64;
      c.strokeStyle = `rgba(255,255,255,${0.55 * (1 - prog)})`;
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
    // Mặt kính phản chiếu
    fillRR(c, fx - 52, fy - 102, 22, 86, 8, 'rgba(255,255,255,.13)');
    // Nắp bể
    fillRR(c, fx - 58, fy - 110, 116, 10, 5, '#3b4c6a', '#22304a', 2);
    c.restore();
  }

  /* ============================================================
     HÌNH DÁNG THIẾT BỊ
     ============================================================ */

  function controllerPath(c, s) {
    s = s || 1;
    c.moveTo(0, -72 * s);
    c.bezierCurveTo(-38 * s, -86 * s, -88 * s, -80 * s, -106 * s, -50 * s);
    c.bezierCurveTo(-128 * s, -14 * s, -142 * s, 32 * s, -120 * s, 64 * s);
    c.bezierCurveTo(-104 * s, 86 * s, -74 * s, 78 * s, -66 * s, 50 * s);
    c.bezierCurveTo(-54 * s, 40 * s, -40 * s, 42 * s, -24 * s, 46 * s);
    c.bezierCurveTo(-8 * s, 50 * s, 8 * s, 50 * s, 24 * s, 46 * s);
    c.bezierCurveTo(40 * s, 42 * s, 54 * s, 40 * s, 66 * s, 50 * s);
    c.bezierCurveTo(74 * s, 78 * s, 104 * s, 86 * s, 120 * s, 64 * s);
    c.bezierCurveTo(142 * s, 32 * s, 128 * s, -14 * s, 106 * s, -50 * s);
    c.bezierCurveTo(88 * s, -80 * s, 38 * s, -86 * s, 0 * s, -72 * s);
    c.closePath();
  }

  function bodyPath(c, type, s) {
    s = s || 1;
    c.beginPath();
    if (type === 'controller' || type === 'pro_controller') {
      controllerPath(c, s);
      return;
    }
    const g = GADGETS[type];
    if (!g) return;
    const w = g.w * s, h = g.h * s, r = g.r * s;
    switch (type) {
      case 'keyboard':
      case 'laptop':
      case 'console':
      case 'drone':
      case 'vr':
      case 'espresso':
      case 'gpu':
        rrPath(c, -w / 2, -h / 2, w, h, r);
        break;
      default:
        rrPath(c, -w / 2, -h / 2, w, h, r);
    }
  }

  function drawDeviceShadow(c, type, cx, cy, scale) {
    const g = GADGETS[type];
    const s = scale || 1;
    c.save();
    c.fillStyle = 'rgba(18,10,6,.26)';
    c.beginPath();
    c.ellipse(cx + 3, cy + g.h * 0.4 * s + 14, g.w * 0.47 * s, Math.max(24, g.h * 0.16 * s), 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawPartIcon(c, icon, x, y, size, color) {
    c.save();
    c.translate(x, y);
    c.scale(size / 32, size / 32);
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = 2.7;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    switch (icon) {
      case 'battery':
        rr(c, -11, -14, 22, 28, 5);
        c.stroke();
        fillRR(c, -6, -18, 12, 5, 2, color);
        c.beginPath();
        c.moveTo(2, -9);
        c.lineTo(-6, 2);
        c.lineTo(-1, 2);
        c.lineTo(-3, 10);
        c.lineTo(6, -2);
        c.lineTo(1, -2);
        c.closePath();
        c.fill();
        break;
      case 'screen':
        rr(c, -14, -11, 28, 22, 4);
        c.stroke();
        line(c, -8, 5, 2, -5, color, 2.4);
        line(c, -2, 5, 5, -2, color, 2.4);
        break;
      case 'port':
        rr(c, -13, -6, 26, 12, 5);
        c.stroke();
        fillRR(c, -8, -1.8, 16, 3.6, 1.8, color);
        break;
      case 'stick':
        circle(c, 0, 0, 12, null, color, 2.6);
        circle(c, 0, 0, 5.5, color);
        line(c, -15, 0, -11, 0, color, 2.2);
        line(c, 11, 0, 15, 0, color, 2.2);
        line(c, 0, -15, 0, -11, color, 2.2);
        line(c, 0, 11, 0, 15, color, 2.2);
        break;
      case 'buttons':
        [[0, -7.5], [7.5, 0], [0, 7.5], [-7.5, 0]].forEach((p) => circle(c, p[0], p[1], 4.4, color));
        break;
      case 'speaker':
        circle(c, 0, 0, 12, null, color, 2.6);
        circle(c, 0, 0, 6.5, null, color, 2);
        circle(c, 0, 0, 2.2, color);
        break;
      case 'lens':
        circle(c, 0, 0, 13, null, color, 2.6);
        circle(c, 0, 0, 7.5, null, color, 2.2);
        circle(c, 0, 0, 2.6, color);
        line(c, -6, -3, -2, -7, color, 2);
        break;
      case 'heart':
        c.beginPath();
        c.moveTo(0, 12);
        c.bezierCurveTo(-16, 1, -14, -11, -6, -11);
        c.bezierCurveTo(-2, -11, 0, -8, 0, -6);
        c.bezierCurveTo(0, -8, 2, -11, 6, -11);
        c.bezierCurveTo(14, -11, 16, 1, 0, 12);
        c.closePath();
        c.fill();
        break;
      case 'fan':
        circle(c, 0, 0, 12, null, color, 2.6);
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach((d) => {
          c.beginPath();
          c.moveTo(d[0] * 3, d[1] * 3);
          c.quadraticCurveTo(d[0] * 8 - d[1] * 4, d[1] * 8 + d[0] * 4, d[0] * 9.5 + d[1] * 2.5, d[1] * 9.5 - d[0] * 2.5);
          c.stroke();
        });
        circle(c, 0, 0, 2.6, color);
        break;
      case 'thermal':
        line(c, -8, -12, -8, 3, color, 2.4);
        line(c, 0, -15, 0, 3, color, 2.4);
        line(c, 8, -12, 8, 3, color, 2.4);
        fillRR(c, -12, 5, 24, 7, 3, color);
        break;
      case 'chip':
        rr(c, -8, -8, 16, 16, 2.5);
        c.stroke();
        fillRR(c, -3.5, -3.5, 7, 7, 1.5, color);
        [-5, 0, 5].forEach((i) => {
          line(c, i, -12, i, -8, color, 2.2);
          line(c, i, 8, i, 12, color, 2.2);
          line(c, -12, i, -8, i, color, 2.2);
          line(c, 8, i, 12, i, color, 2.2);
        });
        break;
      case 'switch':
        rr(c, -10, -11, 20, 20, 4);
        c.stroke();
        line(c, 0, -6, 0, 4, color, 2.6);
        line(c, -5, -1, 5, -1, color, 2.6);
        line(c, -6, 9, -6, 13, color, 2.4);
        line(c, 6, 9, 6, 13, color, 2.4);
        break;
      case 'motor':
        circle(c, -2, 0, 10, null, color, 2.6);
        circle(c, -2, 0, 3.2, color);
        line(c, 8, 0, 14, 0, color, 2.8);
        line(c, -12, -5, -12, 5, color, 2.4);
        line(c, -15, -3, -15, 3, color, 2.2);
        break;
      case 'heater':
        fillRR(c, -12, 6, 24, 6, 3, color);
        c.beginPath();
        c.moveTo(-7, 2);
        c.bezierCurveTo(-10, -3, -4, -6, -7, -12);
        c.moveTo(0, 2);
        c.bezierCurveTo(-3, -3, 3, -6, 0, -12);
        c.moveTo(7, 2);
        c.bezierCurveTo(4, -3, 10, -6, 7, -12);
        c.stroke();
        break;
      case 'led':
        circle(c, 0, -3, 9, null, color, 2.6);
        fillRR(c, -5, 6, 10, 4, 1.5, color);
        fillRR(c, -4, 11, 8, 3, 1.2, color);
        line(c, 0, -12, 0, -15, color, 2.2);
        line(c, -10, -9, -12, -12, color, 2.2);
        line(c, 10, -9, 12, -12, color, 2.2);
        break;
      default:
        circle(c, 0, 0, 9, color);
    }
    c.restore();
  }

  function drawDpad(c, cx, cy, s) {
    c.save();
    c.fillStyle = '#22324c';
    fillRR(c, cx - s * 0.36, cy - s, s * 0.72, s * 2, s * 0.16, '#22324c');
    fillRR(c, cx - s, cy - s * 0.36, s * 2, s * 0.72, s * 0.16, '#22324c');
    circle(c, cx, cy, s * 0.27, '#314765');
    c.fillStyle = 'rgba(255,255,255,.42)';
    const t = s * 0.12;
    // mũi tên nhỏ 4 hướng
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach((d) => {
      const ax = cx + d[0] * s * 0.68;
      const ay = cy + d[1] * s * 0.68;
      c.beginPath();
      if (d[1] !== 0) {
        c.moveTo(ax, ay + d[1] * t);
        c.lineTo(ax - t * 1.2, ay - d[1] * t * 0.5);
        c.lineTo(ax + t * 1.2, ay - d[1] * t * 0.5);
      } else {
        c.moveTo(ax + d[0] * t, ay);
        c.lineTo(ax - d[0] * t * 0.5, ay - t * 1.2);
        c.lineTo(ax - d[0] * t * 0.5, ay + t * 1.2);
      }
      c.closePath();
      c.fill();
    });
    c.restore();
  }

  function drawStick(c, cx, cy, r) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.3)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 4;
    circle(c, cx, cy, r, '#22314a');
    c.shadowColor = 'transparent';
    circle(c, cx, cy, r, null, 'rgba(255,255,255,.14)', 2);
    const cap = r * 0.68;
    const g = c.createRadialGradient(cx - cap * 0.4, cy - cap * 0.5, 2, cx, cy, cap * 1.15);
    g.addColorStop(0, '#536d92');
    g.addColorStop(0.55, '#334863');
    g.addColorStop(1, '#1d2a40');
    circle(c, cx, cy, cap, g);
    circle(c, cx, cy, cap, null, 'rgba(10,16,28,.5)', 2);
    c.strokeStyle = 'rgba(255,255,255,.28)';
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(cx, cy, cap * 0.62, Math.PI * 1.08, Math.PI * 1.48);
    c.stroke();
    c.restore();
  }

  function pixelHeart(c, cx, cy, px, color, alpha) {
    const rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
    c.save();
    c.globalAlpha *= alpha === undefined ? 1 : alpha;
    c.fillStyle = color;
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] === '1') c.fillRect(cx + (rx - 3.5) * px, cy + (ry - 3) * px, px + 0.5, px + 0.5);
      }
    });
    c.restore();
  }

  /* ============================================================
     VỎ THIẾT BỊ
     ============================================================ */

  function drawCoverPhone(c, power, paint) {
    // Nút bên hông
    fillRR(c, 71, -54, 8, 42, 4, '#1c3852');
    fillRR(c, -79, -18, 8, 26, 4, '#1c3852');
    fillRR(c, -79, 14, 8, 26, 4, '#1c3852');

    c.save();
    c.shadowColor = 'rgba(18,10,6,.36)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 11;
    const bg = c.createLinearGradient(-75, -122, 75, 122);
    const ps = paintStops(paint, ['#5d9fce', '#386f98', '#224664']);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -75, -122, 150, 244, 26, bg);
    c.restore();
    strokeRR(c, -71, -118, 142, 236, 23, 'rgba(255,255,255,.17)', 2);

    fillRR(c, -53, -95, 106, 196, 17, '#0f1725');
    c.save();
    rr(c, -48, -90, 96, 182, 13);
    c.clip();
    const sg = c.createLinearGradient(-48, -90, 48, 92);
    sg.addColorStop(0, '#7ce0f2');
    sg.addColorStop(0.5, '#5b8def');
    sg.addColorStop(1, '#8d6fe9');
    c.fillStyle = sg;
    c.fillRect(-48, -90, 96, 182);
    c.fillStyle = 'rgba(255,255,255,.15)';
    circle(c, 32, -52, 44, 'rgba(255,255,255,.15)');
    circle(c, -36, 58, 38, 'rgba(255,255,255,.12)');

    txt(c, '18:30', 0, -58, { size: 16, weight: 800, color: '#fff' });
    txt(c, 'NIMBUS', 0, -40, { size: 8.5, weight: 800, color: 'rgba(255,255,255,.85)' });

    fillRR(c, -36, -21, 72, 48, 10, 'rgba(255,255,255,.92)');
    circle(c, -22, -3, 7.5, '#3d6bd0');
    txt(c, '✓', -22, -2, { size: 11, weight: 900, color: '#fff' });
    txt(c, 'Đã hồi sinh!', -10, -6, { size: 7.8, weight: 800, color: '#24324d', align: 'left' });
    txt(c, 'Sẵn sàng hoạt động', -10, 6, { size: 6, weight: 600, color: 'rgba(36,50,77,.62)', align: 'left' });

    fillRR(c, -28, 52, 56, 22, 11, 'rgba(255,255,255,.24)');
    for (let i = 0; i < 3; i++) circle(c, -14 + i * 14, 63, 4.6, 'rgba(255,255,255,.82)');

    if (power < 1) {
      c.fillStyle = `rgba(8,12,22,${Math.max(0, 1 - power)})`;
      c.fillRect(-48, -90, 96, 182);
    }
    c.restore();

    strokeRR(c, -53, -95, 106, 196, 17, 'rgba(255,255,255,.12)', 1.5);
    fillRR(c, -22, -114, 44, 10, 5, '#0c1421');
    circle(c, 10, -109, 3, '#203650');
    txt(c, 'NIMBUS', 0, 113, { size: 8.5, weight: 800, color: 'rgba(255,255,255,.55)' });
  }

  function drawCoverEarbuds(c, power, paint) {
    c.save();
    c.shadowColor = 'rgba(18,10,6,.34)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 11;
    const bg = c.createLinearGradient(-95, -87, 95, 87);
    const ps = paintStops(paint, ['#b4c6fa', '#7f97e8', '#5b72c9']);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -95, -87, 190, 174, 44, bg);
    c.restore();
    strokeRR(c, -90, -82, 180, 164, 40, 'rgba(255,255,255,.2)', 2);

    // Bản lề
    fillRR(c, -25, -90, 50, 9, 4, '#c9d5fb', 'rgba(50,65,135,.35)', 1.5);

    // Đường hở nắp
    c.save();
    c.strokeStyle = 'rgba(28,40,95,.28)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-77, -33);
    c.quadraticCurveTo(0, -25, 77, -33);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.18)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-77, -30);
    c.quadraticCurveTo(0, -22, 77, -30);
    c.stroke();
    c.restore();

    // Đèn LED / vùng chạm nguồn
    if (power > 0.05) {
      c.save();
      c.shadowColor = '#84f5cf';
      c.shadowBlur = 18 * power;
      circle(c, 0, -52, 5.5, '#8df6d2');
      c.restore();
      circle(c, 0, -52, 10, `rgba(141,246,210,${0.22 * power})`);
    } else {
      circle(c, 0, -52, 5.2, '#3b4c89', 'rgba(20,30,75,.4)', 1.5);
    }

    // Hoa văn mây dập nổi
    c.save();
    cloudShape(c, 0, 4, 1.35);
    c.fillStyle = 'rgba(255,255,255,.2)';
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.3)';
    c.lineWidth = 2;
    c.stroke();
    cloudShape(c, -1, 2, 0.95);
    c.fillStyle = 'rgba(255,255,255,.13)';
    c.fill();
    c.restore();

    txt(c, 'MÂY', 0, 49, { size: 18, weight: 900, color: 'rgba(255,255,255,.84)' });
    txt(c, 'cloud audio', 0, 65, { size: 8.5, weight: 700, color: 'rgba(255,255,255,.44)' });

    // Chấm trang trí
    [[-64, 44], [64, 44], [-64, -44], [64, -44]].forEach((p) => circle(c, p[0], p[1], 2.4, 'rgba(255,255,255,.36)'));
  }

  function drawCoverController(c, power, paint) {
    // Cò sau
    fillRR(c, -98, -88, 54, 22, 10, '#bc4531');
    fillRR(c, 44, -88, 54, 22, 10, '#bc4531');

    c.save();
    c.shadowColor = 'rgba(18,10,6,.36)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 11;
    const bg = c.createLinearGradient(0, -86, 0, 86);
    const ps = paintStops(paint, ['#ff9f7f', '#ef6b50', '#cd4a34']);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    bodyPath(c, 'controller', 1);
    c.fillStyle = bg;
    c.fill();
    c.restore();

    c.save();
    bodyPath(c, 'controller', 0.93);
    c.strokeStyle = 'rgba(255,255,255,.2)';
    c.lineWidth = 2.2;
    c.stroke();
    bodyPath(c, 'controller', 0.97);
    c.clip();
    const shine = c.createRadialGradient(-58, -78, 6, -58, -78, 150);
    shine.addColorStop(0, 'rgba(255,255,255,.26)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = shine;
    c.fillRect(-150, -95, 300, 190);
    c.restore();

    // D-pad
    drawDpad(c, -76, -10, 19);

    // 4 nút mặt
    const btns = [
      { x: 76, y: -29, col: '#ffd166', label: 'A' },
      { x: 95, y: -10, col: '#6fd3c7', label: 'B' },
      { x: 76, y: 9, col: '#7ea8ff', label: 'C' },
      { x: 57, y: -10, col: '#f28bb0', label: 'D' }
    ];
    btns.forEach((b) => {
      c.save();
      c.shadowColor = 'rgba(30,10,5,.35)';
      c.shadowBlur = 6;
      c.shadowOffsetY = 3;
      circle(c, b.x, b.y, 10, b.col, 'rgba(40,20,15,.45)', 2);
      c.restore();
      circle(c, b.x - 2.5, b.y - 3, 3.2, 'rgba(255,255,255,.35)');
      txt(c, b.label, b.x, b.y + 0.5, { size: 9.5, weight: 900, color: '#22314a' });
    });

    // Cần gạt
    drawStick(c, -44, 27, 20);
    drawStick(c, 44, 27, 20);

    // Nút guide / nguồn
    if (power > 0.05) {
      c.save();
      c.shadowColor = '#8cf5cf';
      c.shadowBlur = 16 * power;
      circle(c, 0, -34, 13, '#23334d', '#8cf5cf', 3);
      c.restore();
      circle(c, 0, -34, 21, `rgba(140,245,207,${0.16 * power})`);
      // Vạch đèn LED hai bên
      line(c, -34, -22, -18, -27, `rgba(140,245,207,${0.85 * power})`, 2.5);
      line(c, 34, -22, 18, -27, `rgba(140,245,207,${0.85 * power})`, 2.5);
    } else {
      circle(c, 0, -34, 13, '#23334d', 'rgba(255,255,255,.25)', 2.5);
    }
    txt(c, '✦', 0, -33.5, { size: 12, weight: 900, color: power > 0.05 ? '#b8ffe8' : 'rgba(255,255,255,.65)' });

    txt(c, 'VUI', 0, 31, { size: 11, weight: 900, color: 'rgba(255,255,255,.62)' });
  }

  function drawCoverHandheld(c, power, paint) {
    c.save();
    c.shadowColor = 'rgba(18,10,6,.36)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 11;
    const bg = c.createLinearGradient(-132, -77, 132, 77);
    const ps = paintStops(paint, ['#fadf85', '#efbb4d', '#d79a30']);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -132, -77, 264, 154, 26, bg);
    c.restore();
    strokeRR(c, -127, -72, 254, 144, 22, 'rgba(255,255,255,.26)', 2);

    // Viền màn hình
    fillRR(c, -107, -58, 134, 106, 14, '#22314a');
    strokeRR(c, -107, -58, 134, 106, 14, 'rgba(255,255,255,.12)', 1.5);

    c.save();
    rr(c, -98, -49, 116, 88, 8);
    c.clip();
    const sg = c.createLinearGradient(-98, -49, 18, 39);
    sg.addColorStop(0, '#9ff6e0');
    sg.addColorStop(0.55, '#54bfd8');
    sg.addColorStop(1, '#3e8fc9');
    c.fillStyle = sg;
    c.fillRect(-98, -49, 116, 88);
    c.fillStyle = 'rgba(255,255,255,.12)';
    for (let yy = -49; yy < 39; yy += 11) c.fillRect(-98, yy, 116, 1.5);
    for (let xx = -98; xx < 18; xx += 11) c.fillRect(xx, -49, 1.5, 88);

    // Trái tim pixel
    pixelHeart(c, -40, -14, 7, '#ffffff', 0.95);
    pixelHeart(c, -40, -14, 7, 'rgba(255,143,130,.9)', 0);
    txt(c, 'READY!', -40, 27, { size: 10.5, weight: 900, color: '#fff', stroke: 'rgba(30,80,110,.45)', strokeW: 3 });

    if (power < 1) {
      c.fillStyle = `rgba(8,14,26,${Math.max(0, 1 - power)})`;
      c.fillRect(-98, -49, 116, 88);
    }
    c.restore();

    // Khi chưa bật: hình tim mờ trên màn hình tối
    if (power < 0.08) {
      c.save();
      rr(c, -98, -49, 116, 88, 8);
      c.clip();
      const dg = c.createLinearGradient(-98, -49, 18, 39);
      dg.addColorStop(0, '#1a2a40');
      dg.addColorStop(1, '#101b2d');
      c.fillStyle = dg;
      c.fillRect(-98, -49, 116, 88);
      pixelHeart(c, -40, -10, 7, 'rgba(255,255,255,.1)', 1);
      c.fillStyle = 'rgba(255,255,255,.05)';
      c.beginPath();
      c.moveTo(-98, -10);
      c.lineTo(-35, -49);
      c.lineTo(-5, -49);
      c.lineTo(-98, 4);
      c.closePath();
      c.fill();
      c.restore();
    }

    // D-pad
    drawDpad(c, 60, -2, 17);

    // Nút A/B
    circle(c, 94, -15, 10.5, '#e95a44', 'rgba(50,20,15,.4)', 2);
    circle(c, 91.5, -18, 3.2, 'rgba(255,255,255,.32)');
    txt(c, 'A', 94, -14.5, { size: 9.5, weight: 900, color: '#fff' });
    circle(c, 111, 9, 10.5, '#4a90e2', 'rgba(20,30,60,.4)', 2);
    circle(c, 108.5, 6, 3.2, 'rgba(255,255,255,.32)');
    txt(c, 'B', 111, 9.5, { size: 9.5, weight: 900, color: '#fff' });

    // Nút start/select
    fillRR(c, 48, 24, 24, 7, 3.5, '#2b3d5a');
    fillRR(c, 80, 24, 24, 7, 3.5, '#2b3d5a');

    // Lỗ loa
    for (let i = 0; i < 3; i++) fillRR(c, 90 + i * 7, 40, 4, 11, 2, 'rgba(86,58,20,.48)');

    // Chữ + nút nguồn
    txt(c, 'PIXEL', 60, -60, { size: 9, weight: 900, color: 'rgba(78,50,15,.52)' });
    c.save();
    c.strokeStyle = 'rgba(60,42,15,.55)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, -63, 5, -Math.PI * 0.3, Math.PI * 1.3);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -71);
    c.lineTo(0, -63);
    c.stroke();
    c.restore();
  }

  function drawCoverWatch(c, power, paint) {
    // Dây đeo
    const strap = '#2e3c5c';
    fillRR(c, -36, -112, 72, 48, 16, strap, 'rgba(10,15,30,.45)', 2);
    fillRR(c, -14, -108, 28, 8, 4, 'rgba(255,255,255,.09)');
    fillRR(c, -36, 64, 72, 50, 16, strap, 'rgba(10,15,30,.45)', 2);
    [0, 1, 2].forEach((i) => fillRR(c, -13, 80 + i * 10, 26, 5, 2.5, 'rgba(8,12,24,.45)'));

    c.save();
    c.shadowColor = 'rgba(18,10,6,.36)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 11;
    const bg = c.createLinearGradient(-75, -87, 75, 87);
    const ps = paintStops(paint, ['#b3a5ff', '#7c68e6', '#5742bf']);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -75, -87, 150, 174, 38, bg);
    c.restore();
    strokeRR(c, -70, -82, 140, 164, 33, 'rgba(255,255,255,.22)', 2);

    // Núm vặn & nút bên hông
    fillRR(c, 72, -36, 12, 28, 5, '#e8cb82', '#8c6b2c', 1.5);
    for (let i = 0; i < 4; i++) line(c, 75, -31 + i * 6, 82, -31 + i * 6, 'rgba(110,75,20,.5)', 1.4);
    fillRR(c, 74, 6, 7, 22, 3, '#243149');

    // Màn hình
    fillRR(c, -57, -58, 114, 72, 24, '#0d1524');
    c.save();
    rr(c, -52, -53, 104, 62, 19);
    c.clip();
    const sg = c.createLinearGradient(-52, -53, 52, 12);
    sg.addColorStop(0, '#ff9b6a');
    sg.addColorStop(0.5, '#d85da6');
    sg.addColorStop(1, '#6f5be0');
    c.fillStyle = sg;
    c.fillRect(-52, -53, 104, 62);
    circle(c, 34, -44, 30, 'rgba(255,255,255,.14)');
    // Vòng hoạt động
    c.strokeStyle = 'rgba(255,255,255,.3)';
    c.lineWidth = 5;
    c.beginPath(); c.arc(-28, -18, 17, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#ffe08a';
    c.beginPath(); c.arc(-28, -18, 17, -Math.PI / 2, Math.PI * 0.85); c.stroke();
    txt(c, '09:41', 14, -26, { size: 17, weight: 900, color: '#fff' });
    txt(c, 'LUMI WATCH', 16, -8, { size: 7.5, weight: 800, color: 'rgba(255,255,255,.82)' });
    drawPartIcon(c, 'heart', 16, -2, 14, '#ffe08a');
    if (power < 1) {
      c.fillStyle = `rgba(8,12,22,${Math.max(0, 1 - power)})`;
      c.fillRect(-52, -53, 104, 62);
    }
    c.restore();
    strokeRR(c, -57, -58, 114, 72, 24, 'rgba(255,255,255,.12)', 1.5);

    // Cảm biến & logo
    drawPartIcon(c, 'heart', 0, 34, 16, 'rgba(255,255,255,.66)');
    txt(c, 'LUMI', 0, 58, { size: 13, weight: 900, color: 'rgba(255,255,255,.8)' });
    txt(c, 'health · daily', 0, 71, { size: 7.5, weight: 700, color: 'rgba(255,255,255,.42)' });
  }

  function drawCoverCamera(c, power, paint) {
    c.save();
    c.shadowColor = 'rgba(18,10,6,.36)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 11;
    const bg = c.createLinearGradient(-116, -80, 116, 80);
    const ps = paintStops(paint, ['#74aaa8', '#46797d', '#28494f']);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -116, -80, 232, 160, 28, bg);
    c.restore();
    strokeRR(c, -111, -75, 222, 150, 24, 'rgba(255,255,255,.2)', 2);

    // Thanh trên + kính ngắm
    fillRR(c, -98, -68, 196, 22, 10, 'rgba(8,16,20,.3)');
    fillRR(c, -89, -64, 36, 14, 4, '#0c1720');
    fillRR(c, -85, -61, 13, 8, 2, 'rgba(130,220,230,.22)');
    txt(c, 'LUMI', 44, -56, { size: 10, weight: 900, color: 'rgba(255,255,255,.68)' });
    circle(c, -48, -57, 4, power > 0.05 ? '#8df6d2' : '#31425a', 'rgba(0,0,0,.35)', 1.5);

    // Nút chụp
    c.save();
    c.shadowColor = 'rgba(0,0,0,.35)';
    c.shadowBlur = 6;
    c.shadowOffsetY = 3;
    circle(c, 96, -64, 9, '#f3a63b', 'rgba(60,35,10,.55)', 2);
    c.restore();
    circle(c, 93.5, -66.5, 3, 'rgba(255,255,255,.4)');

    // Ống kính lớn
    c.save();
    c.shadowColor = 'rgba(0,0,0,.4)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 5;
    circle(c, 34, -2, 50, '#18222c');
    c.restore();
    circle(c, 34, -2, 50, null, '#a7b3c0', 6);
    circle(c, 34, -2, 45, null, 'rgba(255,255,255,.16)', 2);
    const lg = c.createRadialGradient(24, -14, 3, 34, -2, 40);
    lg.addColorStop(0, '#3b6d95');
    lg.addColorStop(0.55, '#1d3655');
    lg.addColorStop(1, '#0c1a2c');
    circle(c, 34, -2, 39, lg);
    circle(c, 34, -2, 27, '#0a1422', '#35526e', 3);
    const core = c.createRadialGradient(28, -8, 2, 34, -2, 20);
    core.addColorStop(0, '#4e8ab8');
    core.addColorStop(0.6, '#1c3a5a');
    core.addColorStop(1, '#07111f');
    circle(c, 34, -2, 18, core);
    c.save();
    c.translate(22, -20);
    c.rotate(-0.55);
    ellipse(c, 0, 0, 13, 5, 'rgba(255,255,255,.28)');
    c.restore();
    circle(c, 48, 12, 2.6, 'rgba(255,255,255,.35)');

    // Đèn flash + tay cầm
    circle(c, -30, -33, 6.5, '#fff1c2', 'rgba(100,75,30,.5)', 1.5);
    fillRR(c, -108, -24, 34, 88, 16, 'rgba(0,0,0,.2)', 'rgba(255,255,255,.14)', 1.5);
    for (let i = 0; i < 5; i++) fillRR(c, -102 + i * 6, -14, 3, 66, 1.5, 'rgba(0,0,0,.2)');
    txt(c, 'SNAP', 90, 54, { size: 9, weight: 900, color: 'rgba(255,255,255,.5)' });
  }

  function drawCoverTablet(c, power, paint) {
    c.save();
    c.shadowColor = 'rgba(18,10,6,.36)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 11;
    const bg = c.createLinearGradient(-125, -90, 125, 90);
    const ps = paintStops(paint, ['#8fc9f2', '#5796cc', '#33659e']);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -125, -90, 250, 180, 24, bg);
    c.restore();
    strokeRR(c, -120, -85, 240, 170, 21, 'rgba(255,255,255,.22)', 2);

    fillRR(c, -113, -79, 206, 158, 14, '#0f1725');
    c.save();
    rr(c, -106, -72, 192, 144, 9);
    c.clip();
    const sg = c.createLinearGradient(-106, -72, 86, 72);
    sg.addColorStop(0, '#7ce3f4');
    sg.addColorStop(0.5, '#5b8def');
    sg.addColorStop(1, '#8d6fe9');
    c.fillStyle = sg;
    c.fillRect(-106, -72, 192, 144);
    circle(c, 42, -38, 30, 'rgba(255,246,200,.9)');
    // Đồi mây
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.beginPath(); c.moveTo(-106, 72); c.lineTo(-106, 34); c.quadraticCurveTo(-66, -6, -22, 30); c.quadraticCurveTo(14, 4, 56, 36); c.lineTo(86, 22); c.lineTo(86, 72); c.closePath(); c.fill();
    c.fillStyle = 'rgba(39,63,120,.34)';
    c.beginPath(); c.moveTo(-106, 72); c.lineTo(-106, 54); c.quadraticCurveTo(-40, 22, 10, 52); c.quadraticCurveTo(48, 36, 86, 58); c.lineTo(86, 72); c.closePath(); c.fill();
    txt(c, '09:41', -72, -52, { size: 15, weight: 900, color: '#fff', align: 'left' });
    txt(c, 'Nimbus Pad', -72, -36, { size: 8.5, weight: 800, color: 'rgba(255,255,255,.82)', align: 'left' });
    // Thanh dock ứng dụng
    fillRR(c, -76, 44, 124, 24, 12, 'rgba(255,255,255,.22)');
    ['#ff8d6d', '#ffd166', '#6fd3c7', '#f28bb0'].forEach((col, i) => circle(c, -56 + i * 25, 56, 7, col, 'rgba(255,255,255,.45)', 1.5));
    if (power < 1) {
      c.fillStyle = `rgba(8,12,22,${Math.max(0, 1 - power)})`;
      c.fillRect(-106, -72, 192, 144);
    }
    c.restore();
    if (power < 0.08) {
      c.save();
      rr(c, -106, -72, 192, 144, 9);
      c.clip();
      c.fillStyle = 'rgba(255,255,255,.055)';
      c.beginPath(); c.moveTo(-106, -10); c.lineTo(-20, -72); c.lineTo(26, -72); c.lineTo(-106, 46); c.closePath(); c.fill();
      c.restore();
    }
    strokeRR(c, -113, -79, 206, 158, 14, 'rgba(255,255,255,.12)', 1.5);
    circle(c, 104, 0, 7.5, '#22314a', 'rgba(255,255,255,.22)', 1.8);
    circle(c, 0, -84, 2.6, '#1c2c44');
    txt(c, 'NIMBUS PAD', -55, 84, { size: 8.5, weight: 800, color: 'rgba(255,255,255,.55)' });
  }

  function drawCoverSpeaker(c, power, paint) {
    // Quai xách phía sau
    c.save();
    c.shadowColor = 'rgba(18,10,6,.28)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 5;
    c.strokeStyle = paint && paint.color ? mixHex(paint.color, '#000000', 0.28) : '#b9553f';
    c.lineWidth = 11;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-36, -72);
    c.quadraticCurveTo(0, -104, 36, -72);
    c.stroke();
    c.restore();

    c.save();
    c.shadowColor = 'rgba(18,10,6,.36)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 11;
    const bg = c.createLinearGradient(-119, -78, 119, 78);
    const ps = paintStops(paint, ['#ffad7c', '#ec7e5b', '#c5553d']);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -119, -78, 238, 156, 36, bg);
    c.restore();
    strokeRR(c, -113, -72, 226, 144, 31, 'rgba(255,255,255,.24)', 2);

    // Mặt lưới loa
    fillRR(c, -98, -48, 196, 72, 24, 'rgba(30,18,24,.32)');
    c.save();
    rr(c, -98, -48, 196, 72, 24);
    c.clip();
    c.fillStyle = 'rgba(255,255,255,.14)';
    for (let gy = -42; gy < 24; gy += 7) {
      for (let gx = -94; gx < 98; gx += 7) {
        circle(c, gx + ((Math.round(gy / 7) % 2) ? 3.5 : 0), gy, 1.15, 'rgba(255,255,255,.15)');
      }
    }
    [-46, 46].forEach((wx) => {
      circle(c, wx, -12, 25, 'rgba(0,0,0,.14)', 'rgba(255,255,255,.2)', 3);
      circle(c, wx, -12, 10, 'rgba(0,0,0,.16)', 'rgba(255,255,255,.16)', 2);
    });
    c.restore();

    // Đèn LED / nút nguồn
    if (power > 0.05) {
      c.save();
      c.shadowColor = '#8df6d2';
      c.shadowBlur = 16 * power;
      circle(c, 0, -65, 4.5, '#8df6d2');
      c.restore();
      circle(c, 0, -65, 10, `rgba(141,246,210,${0.2 * power})`);
      c.strokeStyle = `rgba(180,255,232,${0.5 * power})`;
      c.lineWidth = 2;
      [-46, 46].forEach((wx) => circle(c, wx, -12, 25, null, `rgba(180,255,232,${0.55 * power})`, 2.5));
    } else {
      circle(c, 0, -65, 4.5, '#7a3f3d', 'rgba(0,0,0,.25)', 1.5);
    }

    txt(c, 'SÓNG', 0, 44, { size: 16, weight: 900, color: 'rgba(255,255,255,.86)' });
    txt(c, 'portable audio', 0, 60, { size: 7.5, weight: 700, color: 'rgba(255,255,255,.46)' });
    fillRR(c, -92, 64, 34, 8, 4, 'rgba(30,15,12,.32)');
    fillRR(c, 58, 64, 34, 8, 4, 'rgba(30,15,12,.32)');
  }

  /* ---------- Lớp sơn: hiệu ứng bóng/kim loại & sticker ---------- */

  function drawPaintSheen(c, type, paint) {
    if (!paint || !paint.color) return;
    const g = GADGETS[type];
    const fin = paint.finish || 'matte';
    if (fin === 'matte') return;
    c.save();
    bodyPath(c, type, 0.985);
    c.clip();
    if (fin === 'glossy') {
      const lg = c.createLinearGradient(-g.w / 2, -g.h / 2, g.w / 2, g.h / 2);
      lg.addColorStop(0, 'rgba(255,255,255,.34)');
      lg.addColorStop(0.26, 'rgba(255,255,255,.08)');
      lg.addColorStop(0.42, 'rgba(255,255,255,0)');
      lg.addColorStop(0.8, 'rgba(255,255,255,.05)');
      c.fillStyle = lg;
      c.fillRect(-g.w, -g.h, g.w * 2, g.h * 2);
    } else {
      const mg = c.createLinearGradient(-g.w / 2, 0, g.w / 2, 0);
      mg.addColorStop(0, 'rgba(255,255,255,.04)');
      mg.addColorStop(0.22, 'rgba(255,255,255,.32)');
      mg.addColorStop(0.4, 'rgba(255,255,255,.06)');
      mg.addColorStop(0.68, 'rgba(0,0,0,.14)');
      mg.addColorStop(1, 'rgba(255,255,255,.12)');
      c.fillStyle = mg;
      c.fillRect(-g.w, -g.h, g.w * 2, g.h * 2);
    }
    c.restore();
  }

  function drawSticker(c, type, paint) {
    if (!paint || !paint.color || !paint.sticker || paint.sticker === 'none') return;
    const g = GADGETS[type];
    const pos = g.stickerPos || [0, 0, 14];
    const s = pos[2] || 14;
    c.save();
    c.translate(pos[0], pos[1]);
    c.shadowColor = 'rgba(0,0,0,.35)';
    c.shadowBlur = 5;
    c.shadowOffsetY = 2.5;
    if (paint.sticker === 'bolt') {
      c.fillStyle = '#ffe08a';
      c.strokeStyle = 'rgba(50,30,8,.6)';
      c.lineWidth = 2;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(0.2 * s, -1.2 * s);
      c.lineTo(-0.7 * s, 0.1 * s);
      c.lineTo(-0.1 * s, 0.1 * s);
      c.lineTo(-0.3 * s, 1.15 * s);
      c.lineTo(0.72 * s, -0.15 * s);
      c.lineTo(0.1 * s, -0.15 * s);
      c.closePath();
      c.fill();
      c.stroke();
    } else if (paint.sticker === 'star') {
      c.fillStyle = '#ffe08a';
      c.strokeStyle = 'rgba(50,30,8,.6)';
      c.lineWidth = 2;
      c.lineJoin = 'round';
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? s : s * 0.48;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      c.fillStyle = '#ff8fae';
      c.strokeStyle = 'rgba(70,18,36,.55)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, 1.05 * s);
      c.bezierCurveTo(-1.5 * s, 0.05 * s, -1.25 * s, -1.05 * s, -0.52 * s, -1.05 * s);
      c.bezierCurveTo(-0.18 * s, -1.05 * s, 0, -0.78 * s, 0, -0.55 * s);
      c.bezierCurveTo(0, -0.78 * s, 0.18 * s, -1.05 * s, 0.52 * s, -1.05 * s);
      c.bezierCurveTo(1.25 * s, -1.05 * s, 1.5 * s, 0.05 * s, 0, 1.05 * s);
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  function drawCoverKeyboard(c, power, paint) {
    const p = power === undefined ? 0.8 : Math.max(0, Math.min(1, power));
    const ps = paintStops(paint, ['#9db1ff', '#7388e8', '#4b5ec4']);
    const capLight = mixHex(ps[1], '#ffffff', 0.74);
    const capMid = mixHex(ps[1], '#ffffff', 0.56);
    const capTint = mixHex(ps[1], '#ffffff', 0.64);
    const accent = '#ffd166';
    // Quầng RGB hắt ra nền khi có nguồn
    if (p > 0.04) {
      const cols = ['rgba(255,92,164,', 'rgba(255,209,102,', 'rgba(88,224,181,', 'rgba(89,184,255,', 'rgba(181,123,255,'];
      c.save();
      for (let i = 0; i < 5; i++) {
        const gx = -104 + i * 52;
        const rg = c.createRadialGradient(gx, 62, 2, gx, 62, 40);
        rg.addColorStop(0, cols[i] + (0.5 * p) + ')');
        rg.addColorStop(1, cols[i] + '0)');
        c.fillStyle = rg;
        c.beginPath();
        c.arc(gx, 62, 40, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    c.save();
    c.shadowColor = 'rgba(10,14,28,.4)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 8;
    const bg = c.createLinearGradient(-134, -68, 134, 68);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.52, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -134, -68, 268, 136, 20, bg);
    c.restore();
    strokeRR(c, -130, -64, 260, 128, 17, 'rgba(255,255,255,.24)', 2);
    // Khoang gắn switch + keycap cơ
    fillRR(c, -127, -61, 254, 110, 12, 'rgba(15,22,38,.9)', 'rgba(255,255,255,.14)', 1.4);
    const rows = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
      [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
      [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.25],
      [1.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75],
      [1.25, 1.25, 1.25, 5, 1.25, 1.25, 1.25, 1.5]
    ];
    const x0 = -118, totalW = 236, keyH = 16, gap = 3.3, y0 = -55;
    rows.forEach((row, ri) => {
      const sumU = row.reduce((a, b) => a + b, 0);
      const unit = (totalW - (row.length - 1) * gap) / sumU;
      let kx = x0;
      const ky = y0 + ri * (keyH + gap);
      row.forEach((u, ki) => {
        const kw = u * unit;
        const isAccent = (ri === 0 && ki === 0) || (ri === 2 && ki === row.length - 1) || (ri === 4 && ki === 3);
        fillRR(c, kx, ky, kw, keyH, 3.4, '#0f1727');
        const kg = c.createLinearGradient(0, ky + 1, 0, ky + keyH - 1);
        if (isAccent) {
          kg.addColorStop(0, '#fff0bd');
          kg.addColorStop(0.55, accent);
          kg.addColorStop(1, '#d9992c');
        } else {
          kg.addColorStop(0, ri === 0 ? capLight : (ri % 2 ? capMid : capTint));
          kg.addColorStop(1, mixHex(ps[1], '#ffffff', 0.34));
        }
        fillRR(c, kx + 1.2, ky + 1.2, kw - 2.4, keyH - 3, 2.4, kg, 'rgba(20,28,52,.42)', 0.9);
        fillRR(c, kx + 3.2, ky + 2.8, Math.max(2, kw - 6.4), 2.2, 1.1, 'rgba(255,255,255,.34)');
        kx += kw + gap;
      });
    });
    // Dải RGB underglow mặt trước
    if (p > 0.04) {
      c.save();
      c.shadowColor = `rgba(255,95,210,${0.85 * p})`;
      c.shadowBlur = 16 * p;
      const strip = c.createLinearGradient(-112, 0, 112, 0);
      strip.addColorStop(0, '#ff5fa2');
      strip.addColorStop(0.25, '#ffd166');
      strip.addColorStop(0.5, '#58e0b5');
      strip.addColorStop(0.75, '#59b8ff');
      strip.addColorStop(1, '#b57bff');
      fillRR(c, -112, 50, 224, 5, 2.5, strip);
      c.restore();
    } else {
      fillRR(c, -112, 50, 224, 5, 2.5, '#202a40', 'rgba(255,255,255,.12)', 1);
    }
    circle(c, -116, -57, 2.6, p > 0.04 ? '#7ef2c0' : '#3b4a65');
    circle(c, 116, 58, 2.2, p > 0.04 ? '#ffd166' : '#3b4a65');
    txt(c, 'SYNTHKEYS', 0, 61, { size: 6.4, weight: 900, color: 'rgba(255,255,255,.72)' });
  }

  function drawCoverLaptop(c, power, paint) {
    const p = power === undefined ? 0.8 : Math.max(0, Math.min(1, power));
    const ps = paintStops(paint, ['#e4edf5', '#b9c9da', '#8299b0']);
    const rgb = hexToRgb(ps[1]);
    const lum = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114;
    const ink = lum > 155 ? 'rgba(24,38,58,.55)' : 'rgba(255,255,255,.6)';
    c.save();
    c.shadowColor = 'rgba(8,12,22,.4)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 10;
    const bg = c.createLinearGradient(-132, -88, 132, 88);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.48, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -132, -88, 264, 176, 22, bg);
    c.restore();
    strokeRR(c, -127, -83, 254, 166, 18, 'rgba(255,255,255,.24)', 2);
    // Mặt nắp kim loại
    const lid = c.createLinearGradient(-124, -80, 124, 80);
    lid.addColorStop(0, mixHex(ps[1], '#ffffff', 0.2));
    lid.addColorStop(0.5, mixHex(ps[1], '#ffffff', 0.04));
    lid.addColorStop(1, mixHex(ps[1], '#000000', 0.14));
    fillRR(c, -122, -78, 244, 156, 17, lid, 'rgba(30,44,64,.35)', 1.4);
    c.save();
    rr(c, -122, -78, 244, 156, 17);
    c.clip();
    // Vệt kim loại xước mờ
    c.strokeStyle = 'rgba(255,255,255,.1)';
    c.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const yy = -70 + i * 19;
      c.beginPath();
      c.moveTo(-126, yy + 36);
      c.lineTo(126, yy - 20);
      c.stroke();
    }
    c.restore();
    // Bản lề & nếp gập nắp
    fillRR(c, -108, -91, 216, 11, 5, '#2f3c50', 'rgba(8,12,20,.55)', 1.6);
    fillRR(c, -96, -89, 70, 3, 1.5, 'rgba(255,255,255,.2)');
    fillRR(c, -24, -90, 48, 4, 2, '#1d2738');
    c.save();
    c.strokeStyle = 'rgba(28,42,62,.35)';
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-116, -68);
    c.quadraticCurveTo(0, -59, 116, -68);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.32)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-116, -65.5);
    c.quadraticCurveTo(0, -56.5, 116, -65.5);
    c.stroke();
    c.restore();
    // Logo phát sáng
    const lx = 0, ly = -4;
    if (p > 0.04) {
      const halo = c.createRadialGradient(lx, ly, 4, lx, ly, 46);
      halo.addColorStop(0, `rgba(255,224,138,${0.34 * p})`);
      halo.addColorStop(0.45, `rgba(255,209,102,${0.16 * p})`);
      halo.addColorStop(1, 'rgba(255,209,102,0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(lx, ly, 46, 0, Math.PI * 2);
      c.fill();
    }
    c.save();
    if (p > 0.04) {
      c.shadowColor = `rgba(255,214,102,${0.95 * p})`;
      c.shadowBlur = 16 + 8 * p;
    }
    const logoG = c.createLinearGradient(lx - 16, ly - 16, lx + 16, ly + 16);
    if (p > 0.04) {
      logoG.addColorStop(0, '#fff7d6');
      logoG.addColorStop(0.5, '#ffd166');
      logoG.addColorStop(1, '#e0962c');
    } else {
      logoG.addColorStop(0, '#a7b8ca');
      logoG.addColorStop(1, '#7e92a8');
    }
    c.beginPath();
    c.arc(lx, ly, 16, 0, Math.PI * 2);
    c.fillStyle = logoG;
    c.fill();
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.strokeStyle = p > 0.04 ? 'rgba(255,250,230,.8)' : 'rgba(255,255,255,.42)';
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();
    txt(c, 'A', lx, ly - 0.5, { size: 15, weight: 900, color: p > 0.04 ? '#5b3a0d' : 'rgba(36,52,74,.55)' });
    // Chấu mở nắp & tem chữ
    fillRR(c, -24, 79, 48, 8, 4, 'rgba(22,32,48,.34)', 'rgba(255,255,255,.22)', 1);
    txt(c, 'AeroBook Air', 0, 62, { size: 8.6, weight: 800, color: ink });
    circle(c, 112, 70, 2.4, p > 0.04 ? '#7ef2c0' : 'rgba(36,52,74,.4)');
    circle(c, -112, 70, 2.4, 'rgba(36,52,74,.35)');
  }

  function drawCoverProController(c, power, paint) {
    const p = power === undefined ? 0.8 : Math.max(0, Math.min(1, power));
    const ps = paintStops(paint, ['#8398ff', '#4f68e0', '#2b3b98']);
    const dark = mixHex(ps[1], '#0a0f1e', 0.55);
    // Cò sau & paddle phía sau
    fillRR(c, -108, -94, 52, 22, 10, dark);
    fillRR(c, 56, -94, 52, 22, 10, dark);
    [-1, 1].forEach((side) => {
      c.save();
      c.translate(side * 55, 52);
      c.rotate(side * 0.28);
      c.shadowColor = 'rgba(8,10,20,.35)';
      c.shadowBlur = 8;
      c.shadowOffsetY = 4;
      const padG = c.createLinearGradient(0, -24, 0, 26);
      padG.addColorStop(0, '#3d4f78');
      padG.addColorStop(1, '#182238');
      fillRR(c, -17, -20, 34, 48, 14, padG, 'rgba(255,255,255,.22)', 1.6);
      c.restore();
      line(c, side * 55 - 8, 63, side * 55 + 8, 63, 'rgba(255,209,102,.65)', 2);
    });
    // Thân tay cầm
    c.save();
    c.shadowColor = 'rgba(8,10,26,.42)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 10;
    const bg = c.createLinearGradient(0, -86, 0, 86);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    bodyPath(c, 'pro_controller', 1);
    c.fillStyle = bg;
    c.fill();
    c.restore();
    c.save();
    bodyPath(c, 'pro_controller', 0.94);
    c.strokeStyle = 'rgba(255,255,255,.2)';
    c.lineWidth = 2.2;
    c.stroke();
    bodyPath(c, 'pro_controller', 0.98);
    c.clip();
    const shine = c.createRadialGradient(-58, -78, 6, -58, -78, 155);
    shine.addColorStop(0, 'rgba(255,255,255,.28)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = shine;
    c.fillRect(-150, -95, 300, 190);
    line(c, -112, 48, -84, 66, 'rgba(255,209,102,.34)', 2.4);
    line(c, 112, 48, 84, 66, 'rgba(255,209,102,.34)', 2.4);
    c.restore();
    // D-pad & nút mặt
    drawDpad(c, -76, -10, 18);
    const btns = [
      { x: 76, y: -28, col: '#ffd166', label: 'A' },
      { x: 95, y: -9, col: '#6fd3c7', label: 'B' },
      { x: 76, y: 10, col: '#7ea8ff', label: 'X' },
      { x: 57, y: -9, col: '#f28bb0', label: 'Y' }
    ];
    btns.forEach((b) => {
      c.save();
      c.shadowColor = 'rgba(20,10,35,.38)';
      c.shadowBlur = 6;
      c.shadowOffsetY = 3;
      circle(c, b.x, b.y, 9.6, b.col, 'rgba(30,18,52,.5)', 1.8);
      c.restore();
      circle(c, b.x - 2.4, b.y - 2.8, 3, 'rgba(255,255,255,.36)');
      txt(c, b.label, b.x, b.y + 0.5, { size: 9, weight: 900, color: '#1c2842' });
    });
    // Cần gạt
    drawStick(c, -42, 27, 19);
    drawStick(c, 42, 27, 19);
    const ringCol = p > 0.04 ? `rgba(255,209,102,${0.5 + 0.25 * p})` : 'rgba(255,255,255,.16)';
    circle(c, -42, 27, 21.5, null, ringCol, 1.6);
    circle(c, 42, 27, 21.5, null, ringCol, 1.6);
    // Thanh đèn light bar
    fillRR(c, -35, -52, 70, 13, 6.5, '#141d32', 'rgba(255,255,255,.16)', 1.4);
    if (p > 0.04) {
      const halo = c.createRadialGradient(0, -45, 3, 0, -45, 48);
      halo.addColorStop(0, `rgba(255,220,140,${0.28 * p})`);
      halo.addColorStop(1, 'rgba(255,220,140,0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(0, -45, 48, 0, Math.PI * 2);
      c.fill();
      c.save();
      c.shadowColor = `rgba(255,214,102,${0.95 * p})`;
      c.shadowBlur = 15 * (0.6 + 0.4 * p);
      const bar = c.createLinearGradient(-29, 0, 29, 0);
      bar.addColorStop(0, '#7ef2c0');
      bar.addColorStop(0.5, '#fff3c4');
      bar.addColorStop(1, '#ffd166');
      fillRR(c, -29, -49, 58, 7, 3.5, bar);
      c.restore();
    } else {
      fillRR(c, -29, -49, 58, 7, 3.5, '#2b3852');
    }
    // Nút guide trung tâm
    if (p > 0.04) {
      c.save();
      c.shadowColor = '#8cf5cf';
      c.shadowBlur = 12 * p;
      circle(c, 0, -27, 10, '#23334d', '#8cf5cf', 2.4);
      c.restore();
    } else {
      circle(c, 0, -27, 10, '#23334d', 'rgba(255,255,255,.25)', 2.2);
    }
    txt(c, '✦', 0, -26.5, { size: 10.5, weight: 900, color: p > 0.04 ? '#c8ffe9' : 'rgba(255,255,255,.62)' });
    txt(c, 'VUI PRO', 0, 34, { size: 9.6, weight: 900, color: 'rgba(255,255,255,.68)' });
    txt(c, 'PRO', 0, 45, { size: 6.4, weight: 900, color: 'rgba(255,209,102,.7)' });
  }

  function drawCoverConsole(c, power, paint) {
    const p = power === undefined ? 0.8 : Math.max(0, Math.min(1, power));
    const ps = paintStops(paint, ['#97efd7', '#55c4ae', '#2b9687']);
    const base = ps[1];
    c.save();
    c.shadowColor = 'rgba(6,18,20,.4)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 10;
    const bg = c.createLinearGradient(-118, -90, 118, 90);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -118, -90, 236, 180, 24, bg);
    c.restore();
    strokeRR(c, -113, -85, 226, 170, 20, 'rgba(255,255,255,.22)', 2);
    // Khối lập phương có khe tản nhiệt
    const cx = -50, cy = -4;
    const topPts = [[cx, cy - 56], [cx + 46, cy - 28], [cx, cy], [cx - 46, cy - 28]];
    const leftPts = [[cx - 46, cy - 28], [cx, cy], [cx, cy + 48], [cx - 46, cy + 20]];
    const rightPts = [[cx + 46, cy - 28], [cx, cy], [cx, cy + 48], [cx + 46, cy + 20]];
    const fillPoly = (pts, fill, stroke, lw) => {
      c.beginPath();
      pts.forEach((pt, i) => (i ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])));
      c.closePath();
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.lineJoin = 'round'; c.stroke(); }
    };
    fillPoly(topPts, mixHex(base, '#ffffff', 0.4), 'rgba(10,44,44,.5)', 2);
    fillPoly(leftPts, mixHex(base, '#ffffff', 0.1), 'rgba(10,44,44,.5)', 2);
    fillPoly(rightPts, mixHex(base, '#081c1c', 0.32), 'rgba(8,36,38,.5)', 2);
    line(c, cx, cy - 55, cx + 45, cy - 28, 'rgba(255,255,255,.45)', 1.7);
    line(c, cx, cy - 55, cx - 45, cy - 28, 'rgba(255,255,255,.32)', 1.7);
    // Khe tản nhiệt mặt trái
    c.save();
    c.beginPath();
    leftPts.forEach((pt, i) => (i ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])));
    c.closePath();
    c.clip();
    for (let i = 0; i < 4; i++) {
      const sy = cy - 18 + i * 9;
      line(c, cx - 34, sy, cx - 16, sy + 10.9, 'rgba(7,28,32,.72)', 4);
      line(c, cx - 34, sy + 2.1, cx - 16, sy + 13, 'rgba(255,255,255,.2)', 1.1);
    }
    c.restore();
    // Khe tản nhiệt mặt phải
    c.save();
    c.beginPath();
    rightPts.forEach((pt, i) => (i ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])));
    c.closePath();
    c.clip();
    for (let i = 0; i < 4; i++) {
      const sy = cy - 18 + i * 9;
      line(c, cx + 34, sy, cx + 16, sy + 10.9, 'rgba(5,24,28,.7)', 4);
      line(c, cx + 34, sy + 2.1, cx + 16, sy + 13, 'rgba(255,255,255,.14)', 1.1);
    }
    c.restore();
    // Vòng nguồn phát sáng
    const pr = { x: 60, y: -4 };
    const ringOn = p > 0.04;
    if (ringOn) {
      const halo = c.createRadialGradient(pr.x, pr.y, 4, pr.x, pr.y, 44);
      halo.addColorStop(0, `rgba(255,224,138,${0.32 * p})`);
      halo.addColorStop(1, 'rgba(255,224,138,0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(pr.x, pr.y, 44, 0, Math.PI * 2);
      c.fill();
    }
    circle(c, pr.x, pr.y, 26, 'rgba(9,32,36,.82)', 'rgba(255,255,255,.22)', 2);
    if (ringOn) {
      c.save();
      c.shadowColor = `rgba(255,214,102,${0.95 * p})`;
      c.shadowBlur = 16 * (0.55 + 0.45 * p);
      const rg = c.createLinearGradient(pr.x - 19, pr.y - 19, pr.x + 19, pr.y + 19);
      rg.addColorStop(0, '#fff4c9');
      rg.addColorStop(0.55, '#ffd166');
      rg.addColorStop(1, '#ff9d5c');
      circle(c, pr.x, pr.y, 18.5, null, rg, 4.6);
      c.restore();
    } else {
      circle(c, pr.x, pr.y, 18.5, null, 'rgba(255,255,255,.24)', 4);
    }
    c.save();
    c.strokeStyle = ringOn ? '#fff5d2' : 'rgba(255,255,255,.5)';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(pr.x, pr.y + 1.5, 8, -Math.PI * 0.32, Math.PI * 1.32);
    c.stroke();
    c.beginPath();
    c.moveTo(pr.x, pr.y - 9);
    c.lineTo(pr.x, pr.y - 1);
    c.stroke();
    c.restore();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      line(c, pr.x + Math.cos(a) * 22, pr.y + Math.sin(a) * 22, pr.x + Math.cos(a) * 25, pr.y + Math.sin(a) * 25, ringOn ? 'rgba(255,236,170,.8)' : 'rgba(255,255,255,.24)', 1.8);
    }
    txt(c, 'CUBEBOX', pr.x, 38, { size: 9.4, weight: 900, color: 'rgba(13,46,44,.7)' });
    txt(c, 'POWER', pr.x, 50, { size: 6.4, weight: 900, color: 'rgba(13,46,44,.48)' });
    circle(c, -96, 74, 2.6, ringOn ? '#ffd166' : '#2b4a48');
    circle(c, 96, 74, 2.6, 'rgba(13,46,44,.35)');
    fillRR(c, -24, 74, 48, 6, 3, 'rgba(13,46,44,.35)');
  }

  function drawCoverDrone(c, power, paint) {
    const p = power === undefined ? 0.8 : Math.max(0, Math.min(1, power));
    const ps = paintStops(paint, ['#ffdd88', '#f0b04e', '#cf8a2e']);
    const dark = '#1d2940';
    c.save();
    c.shadowColor = 'rgba(18,12,6,.35)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 9;
    const bg = c.createLinearGradient(-123, -88, 123, 88);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -123, -88, 246, 176, 30, bg);
    c.restore();
    strokeRR(c, -118, -83, 236, 166, 25, 'rgba(255,255,255,.25)', 2);
    // Khung carbon mờ
    fillRR(c, -110, -75, 220, 150, 26, 'rgba(22,30,48,.14)', 'rgba(255,255,255,.16)', 1.4);
    // 4 cánh tay
    const rotors = [[-78, -44], [78, -44], [-78, 44], [78, 44]];
    rotors.forEach((r) => {
      const qx = Math.sign(r[0]), qy = Math.sign(r[1]);
      line(c, qx * 18, qy * 12, r[0], r[1], 'rgba(16,24,40,.5)', 13);
      line(c, qx * 18, qy * 12, r[0], r[1], dark, 9.5);
      line(c, qx * 18, qy * 12, r[0] - qx * 6, r[1] - qy * 6, 'rgba(255,255,255,.18)', 2);
      circle(c, qx * 18, qy * 12, 6.5, mixHex(ps[1], '#000000', 0.28));
    });
    // 4 cụm cánh quạt
    rotors.forEach((r, i) => {
      circle(c, r[0], r[1], 26, 'rgba(12,18,32,.32)');
      circle(c, r[0], r[1], 24, 'rgba(16,24,40,.78)', 'rgba(255,255,255,.3)', 2.2);
      c.save();
      c.translate(r[0], r[1]);
      c.rotate(i * 0.62 - 0.3);
      c.globalAlpha = 0.55 + 0.3 * p;
      c.fillStyle = i % 2 ? 'rgba(226,240,255,.78)' : 'rgba(244,248,255,.88)';
      for (let b = 0; b < 2; b++) {
        c.rotate(Math.PI / 2);
        c.beginPath();
        c.ellipse(0, 0, 19, 4.2, 0.16, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      circle(c, r[0], r[1], 6.4, mixHex(ps[1], '#ffffff', 0.24), 'rgba(16,24,40,.65)', 1.8);
      circle(c, r[0] - 1.8, r[1] - 2, 2, 'rgba(255,255,255,.55)');
    });
    // Thân chính
    c.save();
    c.shadowColor = 'rgba(22,14,6,.35)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 6;
    const bodyG = c.createLinearGradient(-48, -38, 48, 38);
    bodyG.addColorStop(0, ps[0]);
    bodyG.addColorStop(0.55, ps[1]);
    bodyG.addColorStop(1, ps[2]);
    fillRR(c, -50, -38, 100, 76, 24, bodyG, 'rgba(44,30,12,.55)', 2.4);
    c.restore();
    fillRR(c, -38, -29, 76, 24, 11, 'rgba(255,255,255,.2)');
    line(c, -26, 16, 26, 16, 'rgba(30,20,8,.3)', 2);
    circle(c, -30, -12, 3.2, p > 0.04 ? '#7ef2c0' : '#3d4558');
    circle(c, 30, -12, 3.2, p > 0.04 ? '#ffd166' : '#3d4558');
    // Camera gimbal
    fillRR(c, -24, 10, 48, 14, 7, 'rgba(18,26,42,.82)', 'rgba(255,255,255,.2)', 1.4);
    fillRR(c, -16, 20, 32, 34, 13, dark, 'rgba(255,255,255,.2)', 1.8);
    circle(c, 0, 40, 19, 'rgba(10,16,28,.94)', 'rgba(160,228,248,.5)', 2.2);
    circle(c, 0, 40, 13, '#1a2940', 'rgba(99,207,232,.8)', 1.8);
    circle(c, 0, 40, 7, '#0b1626', 'rgba(255,255,255,.24)', 1);
    circle(c, -3, 36, 3.2, 'rgba(176,240,255,.8)');
    circle(c, 0, 61, 3, p > 0.04 ? '#7ef2c0' : 'rgba(255,255,255,.3)');
    txt(c, 'CÁNH ÉN', 0, -68, { size: 7.6, weight: 900, color: 'rgba(40,28,10,.55)' });
  }

  function drawCoverVr(c, power, paint) {
    const p = power === undefined ? 0.8 : Math.max(0, Math.min(1, power));
    const ps = paintStops(paint, ['#cdbcff', '#8f76ea', '#553cba']);
    // Dây đeo phía sau + khớp kẹp hai bên
    const strapCol = '#252b46';
    fillRR(c, -142, -40, 30, 80, 12, strapCol, 'rgba(10,12,24,.55)', 1.8);
    fillRR(c, 112, -40, 30, 80, 12, strapCol, 'rgba(10,12,24,.55)', 1.8);
    c.save();
    c.shadowColor = 'rgba(14,10,36,.42)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 10;
    const bg = c.createLinearGradient(-128, -77, 128, 77);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -128, -77, 256, 154, 38, bg);
    c.restore();
    strokeRR(c, -123, -72, 246, 144, 33, 'rgba(255,255,255,.22)', 2);
    // Khớp kẹp dây đeo hai bên
    [-1, 1].forEach((side) => {
      const kx = side * 119;
      fillRR(c, kx - 9, -30, 18, 20, 5, '#3b4a6c', 'rgba(255,255,255,.28)', 1.4);
      fillRR(c, kx - 9, 10, 18, 20, 5, '#3b4a6c', 'rgba(255,255,255,.28)', 1.4);
      fillRR(c, kx - 5, -26, 10, 3, 1.5, 'rgba(255,255,255,.22)');
      fillRR(c, kx - 5, 14, 10, 3, 1.5, 'rgba(255,255,255,.22)');
      circle(c, kx, -20, 2.6, 'rgba(255,255,255,.45)');
      circle(c, kx, 20, 2.6, 'rgba(255,255,255,.45)');
    });
    // Kính visor
    const glass = c.createLinearGradient(-110, -56, 110, 46);
    glass.addColorStop(0, '#0f1830');
    glass.addColorStop(0.5, '#1f2a55');
    glass.addColorStop(1, '#3a2a6c');
    fillRR(c, -110, -56, 220, 102, 32, glass, 'rgba(255,255,255,.22)', 1.8);
    c.save();
    rr(c, -108, -54, 216, 98, 30);
    c.clip();
    const sheen = c.createLinearGradient(-108, -54, 20, 44);
    sheen.addColorStop(0, 'rgba(255,255,255,.22)');
    sheen.addColorStop(0.4, 'rgba(255,255,255,.04)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sheen;
    c.beginPath();
    c.moveTo(-108, -54);
    c.lineTo(-10, -54);
    c.lineTo(-62, 44);
    c.lineTo(-108, 44);
    c.closePath();
    c.fill();
    if (p > 0.04) {
      c.globalAlpha = Math.max(0.25, p);
      [-50, 50].forEach((lx) => {
        const lens = c.createRadialGradient(lx, 0, 2, lx, 0, 36);
        lens.addColorStop(0, 'rgba(126,242,224,.55)');
        lens.addColorStop(0.55, 'rgba(92,170,255,.2)');
        lens.addColorStop(1, 'rgba(126,242,224,0)');
        c.fillStyle = lens;
        c.beginPath();
        c.arc(lx, 0, 36, 0, Math.PI * 2);
        c.fill();
        circle(c, lx, 0, 26, 'rgba(8,14,30,.72)', 'rgba(126,242,224,.58)', 2);
        circle(c, lx, 0, 12, 'rgba(126,242,224,.2)', 'rgba(126,242,224,.36)', 1.5);
        line(c, lx - 14, -13, lx - 5, -19, 'rgba(255,255,255,.3)', 1.8);
      });
    }
    c.restore();
    // Sống mũi + cảm biến
    fillRR(c, -14, -10, 28, 20, 9, 'rgba(14,20,44,.6)', 'rgba(255,255,255,.2)', 1.3);
    circle(c, 0, 0, 3.2, p > 0.04 ? '#7ef2c0' : '#36446a');
    circle(c, -82, 59, 2.8, p > 0.04 ? '#ffd166' : '#39405e');
    circle(c, 82, 59, 2.8, p > 0.04 ? '#63cfe8' : '#39405e');
    txt(c, 'HOLOVISOR', 0, 60, { size: 7.6, weight: 900, color: 'rgba(255,255,255,.58)' });
    fillRR(c, -26, 68, 52, 5, 2.5, 'rgba(14,12,40,.45)');
  }

  function drawCoverEspresso(c, power, paint) {
    const p = power === undefined ? 0.8 : Math.max(0, Math.min(1, power));
    const ps = paintStops(paint, ['#dca077', '#a86a45', '#78462b']);
    c.save();
    c.shadowColor = 'rgba(26,12,4,.4)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 10;
    const bg = c.createLinearGradient(-108, -98, 108, 98);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -108, -98, 216, 196, 26, bg);
    c.restore();
    strokeRR(c, -103, -93, 206, 186, 22, 'rgba(255,255,255,.22)', 2);
    // Khay hâm cốc trên đỉnh
    fillRR(c, -94, -88, 188, 24, 10, 'rgba(30,16,8,.45)', 'rgba(255,255,255,.16)', 1.4);
    for (let i = 0; i < 7; i++) fillRR(c, -82 + i * 25, -82, 14, 4, 2, 'rgba(255,224,176,.5)');
    circle(c, 86, -76, 2.8, p > 0.04 ? '#7ef2c0' : '#443226');
    // Bảng điều khiển phía trước
    fillRR(c, -94, -58, 188, 56, 12, 'rgba(255,255,255,.1)', 'rgba(255,255,255,.16)', 1.2);
    // Đồng hồ brew dial
    const dx = -58, dy = -28;
    if (p > 0.04) {
      const halo = c.createRadialGradient(dx, dy, 4, dx, dy, 38);
      halo.addColorStop(0, `rgba(255,224,176,${0.24 * p})`);
      halo.addColorStop(1, 'rgba(255,224,176,0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(dx, dy, 38, 0, Math.PI * 2);
      c.fill();
    }
    circle(c, dx, dy, 25, '#2b1a10', 'rgba(255,226,186,.7)', 2.4);
    circle(c, dx, dy, 20, '#f5e6cf', 'rgba(80,50,25,.6)', 1.6);
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * 1.25 + (i / 11) * Math.PI * 1.5;
      const r1 = i % 3 === 0 ? 14 : 15.5;
      line(c, dx + Math.cos(a) * r1, dy + Math.sin(a) * r1, dx + Math.cos(a) * 18.5, dy + Math.sin(a) * 18.5, i > 8 ? 'rgba(190,58,38,.85)' : 'rgba(84,54,28,.6)', i % 3 === 0 ? 1.7 : 1.1);
    }
    const na = p > 0.04 ? -Math.PI * 0.78 : -Math.PI * 0.95;
    line(c, dx, dy, dx + Math.cos(na) * 13.5, dy + Math.sin(na) * 13.5, '#c33d2b', 2.4);
    circle(c, dx, dy, 3.2, '#2b1a10', '#ffd9a8', 1);
    txt(c, 'BREW', dx, dy + 12.5, { size: 4.6, weight: 900, color: 'rgba(80,50,28,.6)' });
    // Nút chọn đồ uống
    [[10, '#ffd166'], [32, '#7ef2c0'], [54, '#ff8a6b']].forEach((b) => {
      circle(c, b[0], -36, 6.8, b[1], 'rgba(24,14,8,.55)', 1.6);
      circle(c, b[0] - 1.8, -38, 1.8, 'rgba(255,255,255,.45)');
    });
    fillRR(c, -10, -54, 78, 7, 3.5, 'rgba(28,16,10,.55)');
    // Tay pha & vòi
    fillRR(c, -36, -10, 72, 20, 8, 'rgba(28,16,10,.85)', 'rgba(255,255,255,.16)', 1.5);
    circle(c, -20, 11, 3.6, '#c9d2de', 'rgba(20,14,10,.6)', 1);
    circle(c, 20, 11, 3.6, '#c9d2de', 'rgba(20,14,10,.6)', 1);
    // Khay hứng cốc + cốc
    fillRR(c, -50, 58, 100, 18, 8, 'rgba(28,16,10,.82)', 'rgba(255,255,255,.16)', 1.5);
    for (let i = 0; i < 5; i++) line(c, -40 + i * 20, 63, -34 + i * 20, 71, 'rgba(255,224,176,.35)', 2);
    ellipse(c, 0, 54, 28, 5, 'rgba(244,234,220,.95)');
    fillRR(c, -18, 22, 36, 32, 8, '#f4eadc', 'rgba(60,34,18,.55)', 1.8);
    ellipse(c, 0, 23, 16, 4.2, '#6b3b1f');
    ellipse(c, -4, 22, 6, 1.5, 'rgba(255,224,176,.28)');
    circle(c, 21, 38, 8, null, '#f4eadc', 3.4);
    // Cần gạt hơi nước
    const wandJ = { x: 78, y: -12 };
    circle(c, wandJ.x, wandJ.y, 8, '#3a2a1e', 'rgba(255,224,176,.55)', 1.8);
    circle(c, wandJ.x, wandJ.y, 3.2, '#d8e2ee');
    c.save();
    c.lineCap = 'round';
    const wp = () => {
      c.beginPath();
      c.moveTo(wandJ.x, wandJ.y);
      c.quadraticCurveTo(100, 20, 86, 58);
    };
    c.strokeStyle = 'rgba(18,10,6,.45)';
    c.lineWidth = 8;
    wp();
    c.stroke();
    c.strokeStyle = '#d6e1ec';
    c.lineWidth = 4.4;
    wp();
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = 1.2;
    wp();
    c.stroke();
    c.restore();
    circle(c, 86, 60, 4.6, '#3a2a1e', '#d6e1ec', 1.6);
    if (p > 0.04) {
      c.save();
      c.strokeStyle = `rgba(235,248,255,${0.32 * p})`;
      c.lineWidth = 1.8;
      c.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.moveTo(86 + i * 4, 66);
        c.quadraticCurveTo(82 + i * 7, 73, 88 + i * 4, 80);
        c.stroke();
      }
      c.restore();
    }
    // Nhãn máy
    fillRR(c, -94, 78, 66, 12, 5, 'rgba(28,16,10,.5)');
    txt(c, 'BREWMATE', -61, 84.5, { size: 6.6, weight: 900, color: 'rgba(255,232,198,.82)' });
    circle(c, 78, 84, 2.8, p > 0.04 ? '#7ef2c0' : '#443226');
  }

  function drawCoverGpu(c, power, paint) {
    const p = power === undefined ? 0.8 : Math.max(0, Math.min(1, power));
    const ps = paintStops(paint, ['#6b7a92', '#3a4354', '#1b2230']);
    const accent = '#7ef2c0';
    c.save();
    c.shadowColor = 'rgba(4,8,16,.48)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 10;
    const bg = c.createLinearGradient(-136, -74, 136, 74);
    bg.addColorStop(0, ps[0]);
    bg.addColorStop(0.5, ps[1]);
    bg.addColorStop(1, ps[2]);
    fillRR(c, -136, -74, 272, 148, 18, bg);
    c.restore();
    // Vỏ kim loại
    c.save();
    rr(c, -130, -68, 260, 136, 15);
    c.clip();
    const shroud = c.createLinearGradient(0, -68, 0, 68);
    shroud.addColorStop(0, mixHex(ps[0], '#ffffff', 0.34));
    shroud.addColorStop(0.35, ps[0]);
    shroud.addColorStop(0.7, ps[1]);
    shroud.addColorStop(1, mixHex(ps[2], '#000000', 0.2));
    c.fillStyle = shroud;
    c.fillRect(-130, -68, 260, 136);
    c.strokeStyle = 'rgba(255,255,255,.1)';
    c.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const yy = -64 + i * 11;
      c.beginPath();
      c.moveTo(-132, yy + 26);
      c.lineTo(132, yy - 14);
      c.stroke();
    }
    c.restore();
    strokeRR(c, -129, -67, 258, 134, 14, 'rgba(235,244,255,.42)', 1.8);
    strokeRR(c, -124, -62, 248, 124, 11, 'rgba(8,12,20,.45)', 1.2);
    // Tấm ốp giữa
    const bridge = c.createLinearGradient(-18, 0, 18, 0);
    bridge.addColorStop(0, mixHex(ps[1], '#ffffff', 0.24));
    bridge.addColorStop(0.45, mixHex(ps[1], '#ffffff', 0.48));
    bridge.addColorStop(1, mixHex(ps[2], '#000000', 0.2));
    fillRR(c, -18, -58, 36, 100, 9, bridge, 'rgba(255,255,255,.35)', 1.4);
    // Hai cụm quạt axial
    const fans = [{ x: -66, rot: 0.25 }, { x: 66, rot: -0.35 }];
    fans.forEach((fn, fi) => {
      const fy = -8;
      circle(c, fn.x, fy, 46, '#0b111c', 'rgba(0,0,0,.5)', 2);
      const rim = c.createLinearGradient(fn.x - 45, fy - 45, fn.x + 45, fy + 45);
      rim.addColorStop(0, '#eef5ff');
      rim.addColorStop(0.45, '#8fa1b8');
      rim.addColorStop(1, '#4b5a6f');
      circle(c, fn.x, fy, 44, null, rim, 5);
      circle(c, fn.x, fy, 39.5, null, 'rgba(255,255,255,.12)', 1.2);
      c.save();
      c.translate(fn.x, fy);
      c.rotate(fn.rot);
      for (let b = 0; b < 9; b++) {
        c.rotate((Math.PI * 2) / 9);
        const blade = c.createLinearGradient(8, 0, 38, 0);
        blade.addColorStop(0, 'rgba(96,116,142,.95)');
        blade.addColorStop(1, 'rgba(38,50,68,.95)');
        c.beginPath();
        c.moveTo(10, -4);
        c.quadraticCurveTo(24, -13, 37, -7);
        c.quadraticCurveTo(32, 5, 11, 5);
        c.closePath();
        c.fillStyle = blade;
        c.fill();
        c.strokeStyle = 'rgba(200,222,248,.24)';
        c.lineWidth = 1;
        c.stroke();
      }
      c.restore();
      const hub = c.createRadialGradient(fn.x - 4, fy - 5, 1, fn.x, fy, 15);
      hub.addColorStop(0, '#c7d6e8');
      hub.addColorStop(0.45, '#6d7f96');
      hub.addColorStop(1, '#2b3647');
      circle(c, fn.x, fy, 13, hub, 'rgba(10,16,26,.7)', 1.8);
      if (p > 0.04) {
        c.save();
        c.shadowColor = accent;
        c.shadowBlur = 10 * p;
        circle(c, fn.x, fy, 10, null, `rgba(126,242,192,${0.55 + 0.35 * p})`, 1.8);
        c.restore();
      } else {
        circle(c, fn.x, fy, 10, null, 'rgba(255,255,255,.18)', 1.4);
      }
      circle(c, fn.x, fy, 3.6, '#162030', `rgba(126,242,192,${p > 0.04 ? 0.8 : 0.3})`, 1.2);
    });
    // Đèn nhấn & tem chữ
    if (p > 0.04) {
      c.save();
      c.shadowColor = accent;
      c.shadowBlur = 12 * p;
      fillRR(c, -54, 55, 108, 4.2, 2.1, `rgba(126,242,192,${0.6 + 0.35 * p})`);
      c.restore();
      c.save();
      c.shadowColor = accent;
      c.shadowBlur = 8 * p;
      fillRR(c, -4, -62, 8, 5, 2.5, accent);
      c.restore();
    } else {
      fillRR(c, -54, 55, 108, 4.2, 2.1, 'rgba(126,242,192,.3)');
      fillRR(c, -4, -62, 8, 5, 2.5, '#2b3647');
    }
    txt(c, 'NOVA V9', 0, 64, { size: 8.4, weight: 900, color: 'rgba(240,247,255,.85)' });
    txt(c, 'V9', 0, -52, { size: 6.4, weight: 900, color: 'rgba(230,242,255,.82)' });
    // Ốc & khe cắm nguồn
    [[-122, -58], [122, -58], [-122, 58], [122, 58]].forEach((q) => {
      circle(c, q[0], q[1], 4.6, '#1d2634', 'rgba(220,235,255,.45)', 1.2);
      line(c, q[0] - 2.4, q[1], q[0] + 2.4, q[1], 'rgba(220,235,255,.5)', 1.1);
      line(c, q[0], q[1] - 2.4, q[0], q[1] + 2.4, 'rgba(220,235,255,.5)', 1.1);
    });
    fillRR(c, 98, -74, 22, 7, 2.5, '#101722', 'rgba(255,255,255,.2)', 1);
    fillRR(c, -139, -66, 5, 132, 2, '#aab6c7', 'rgba(20,28,40,.5)', 1);
    fillRR(c, -139, -18, 14, 36, 4, '#9aa7b9', 'rgba(20,28,40,.5)', 1.4);
    for (let i = 0; i < 3; i++) fillRR(c, -136, -11 + i * 9, 8, 4, 1.5, 'rgba(24,32,44,.55)');
  }

  function drawCover(c, type, x, y, rot, alpha, opts) {
    opts = opts || {};
    const power = opts.power === undefined ? 0 : opts.power;
    const paint = opts.paint || null;
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    if (alpha !== undefined) c.globalAlpha *= alpha;
    switch (type) {
      case 'phone': drawCoverPhone(c, power, paint); break;
      case 'earbuds': drawCoverEarbuds(c, power, paint); break;
      case 'controller': drawCoverController(c, power, paint); break;
      case 'pro_controller': drawCoverProController(c, power, paint); break;
      case 'handheld': drawCoverHandheld(c, power, paint); break;
      case 'watch': drawCoverWatch(c, power, paint); break;
      case 'camera': drawCoverCamera(c, power, paint); break;
      case 'tablet': drawCoverTablet(c, power, paint); break;
      case 'speaker': drawCoverSpeaker(c, power, paint); break;
      case 'keyboard': drawCoverKeyboard(c, power, paint); break;
      case 'laptop': drawCoverLaptop(c, power, paint); break;
      case 'console': drawCoverConsole(c, power, paint); break;
      case 'drone': drawCoverDrone(c, power, paint); break;
      case 'vr': drawCoverVr(c, power, paint); break;
      case 'espresso': drawCoverEspresso(c, power, paint); break;
      case 'gpu': drawCoverGpu(c, power, paint); break;
      default:
        if (TB.ArtExtra && typeof TB.ArtExtra.has === 'function' && TB.ArtExtra.has(type)) {
          TB.ArtExtra.draw(c, type, power, paint);
        } else {
          drawCoverSpeaker(c, power, paint);
        }
    }
    drawPaintSheen(c, type, paint);
    drawSticker(c, type, paint);
    c.restore();
  }

  /** Vẽ ảnh xem trước thiết bị đã sơn lên một canvas DOM (dùng trong modal xưởng sơn). */
  function drawPaintPreview(targetCanvas, type, paint) {
    if (!targetCanvas) return;
    const c = targetCanvas.getContext('2d');
    const Wc = targetCanvas.width, Hc = targetCanvas.height;
    const g = GADGETS[type];
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, Wc, Hc);
    const bg = c.createLinearGradient(0, 0, Wc, Hc);
    bg.addColorStop(0, '#263149');
    bg.addColorStop(1, '#3b2c4f');
    c.fillStyle = bg;
    c.fillRect(0, 0, Wc, Hc);
    // Chấm lưới trang trí
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let y = 18; y < Hc; y += 26) for (let x = 18; x < Wc; x += 26) c.fillRect(x, y, 3, 3);
    // Quầng sáng
    const glow = c.createRadialGradient(Wc / 2, Hc / 2, 12, Wc / 2, Hc / 2, Math.max(Wc, Hc) * 0.6);
    const rgb = paint && paint.color ? hexToRgb(paint.color) : [255, 220, 150];
    glow.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${paint && paint.color ? 0.28 : 0.2})`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, Wc, Hc);
    const scale = Math.min((Wc - 72) / g.w, (Hc - 64) / g.h, 1.22);
    c.save();
    c.translate(Wc / 2, Hc / 2);
    c.scale(scale, scale);
    drawCover(c, type, 0, 0, 0, 1, { power: 0.82, shadow: true, paint });
    c.restore();
  }

  /* ============================================================
     LINH KIỆN BÊN TRONG
     ============================================================ */

  const DECOR_CHIPS = {
    phone: [[-56, -32, 16, 12], [56, -32, 16, 12], [-57, 82, 14, 20], [57, 82, 14, 20]],
    earbuds: [[0, -54, 34, 11], [-77, 34, 12, 20], [77, 34, 12, 20]],
    controller: [[-24, -40, 20, 13], [24, -40, 20, 13], [0, 26, 26, 15]],
    handheld: [[-86, 44, 24, 12], [-108, -42, 10, 22], [24, -58, 40, 8]],
    watch: [[-59, 12, 8, 18], [59, 12, 8, 18]],
    speaker: [[-92, 4, 10, 18], [92, 4, 10, 18], [0, -62, 34, 8]],
    camera: [[-22, -60, 26, 10], [90, 62, 18, 10]],
    tablet: [[-108, 14, 10, 22], [44, -64, 42, 10]],
    keyboard: [[-72, -51, 30, 8], [72, -51, 30, 8], [-104, 42, 12, 14], [104, 42, 12, 14]],
    laptop: [[-72, -67, 36, 9], [72, -67, 30, 9], [-72, 63, 40, 9], [72, 63, 32, 9]],
    pro_controller: [[-78, -48, 22, 10], [78, -48, 22, 10], [-30, -54, 24, 8], [30, -54, 24, 8]],
    console: [[-72, -69, 26, 8], [0, -69, 32, 8], [82, -50, 12, 20], [0, 67, 48, 8]],
    drone: [[0, -62, 30, 8], [-52, 64, 32, 8], [52, 64, 32, 8], [0, 30, 10, 24]],
    vr: [[-56, -59, 42, 9], [52, -59, 36, 9], [-64, 58, 30, 9], [64, 58, 30, 9]],
    espresso: [[-44, -76, 40, 9], [44, -76, 28, 9], [-52, 67, 40, 9], [42, 67, 40, 9]],
    gpu: [[-64, -57, 40, 8], [64, -57, 40, 8], [-108, 46, 10, 16], [108, 46, 10, 16]]
  };

  function drawModuleCard(c, x, y, w, h, part, o) {
    const p = PARTS[part];
    const alert = !!(o.faulty || o.loose);
    const accent = o.loose ? '#ffb347' : '#ff6b5e';
    c.save();
    const g = c.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, p.color);
    g.addColorStop(1, p.color2);
    if (alert && o.highlight) {
      c.shadowColor = o.loose ? 'rgba(255,179,71,.9)' : 'rgba(255,96,82,.85)';
      c.shadowBlur = 13 + 6 * Math.sin(o.t * 6);
    } else {
      c.shadowColor = 'rgba(0,0,0,.32)';
      c.shadowBlur = 8;
      c.shadowOffsetY = 3;
    }
    fillRR(c, x, y, w, h, 9, g);
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    fillRR(c, x + 3, y + 3, w - 6, Math.min(9, h * 0.3), 5, 'rgba(255,255,255,.17)');

    if (h >= 40) {
      const is = Math.min(32, h * 0.44);
      drawPartIcon(c, p.icon, x + w / 2, y + h * 0.4, is, 'rgba(255,255,255,.96)');
      let label = p.short;
      if (!o.installed) label = p.short + (o.loose ? ' lỏng' : ' cũ');
      txt(c, label, x + w / 2, y + h - 11, {
        size: label.length > 11 ? 8.8 : (label.length > 8 ? 9.5 : 10.5),
        weight: 800,
        color: 'rgba(255,255,255,.96)'
      });
    } else {
      drawPartIcon(c, p.icon, x + 15, y + h / 2, Math.min(17, h - 5), '#fff');
      txt(c, o.installed ? 'OK' : (o.loose ? 'LỎNG' : 'LỖI'), x + w * 0.57, y + h / 2 + 0.5, {
        size: h < 16 ? 8.5 : 9.5, weight: 900, color: 'rgba(255,255,255,.96)'
      });
    }

    if (alert && o.highlight) {
      const pulse = 0.55 + 0.35 * Math.sin(o.t * 6);
      c.save();
      c.setLineDash([]);
      strokeRR(c, x - 2, y - 2, w + 4, h + 4, 10, o.loose ? `rgba(255,186,86,${pulse})` : `rgba(255,102,88,${pulse})`, 3);
      c.restore();
      c.save();
      const isBig = h >= 40;
      const br = isBig ? 10.5 : 8.2;
      c.shadowColor = 'rgba(0,0,0,.35)';
      c.shadowBlur = 5;
      c.shadowOffsetY = 2;
      circle(c, x + w - 4, y + 4, br, accent, '#fff', 2);
      c.restore();
      txt(c, o.loose ? '↯' : '!', x + w - 4, y + 4.5, { size: isBig ? 13 : 10.5, weight: 900, color: '#fff' });
    }

    if (o.installed) {
      circle(c, x + w - 4, y + 4, 8.5, '#51c98b', '#fff', 2);
      c.save();
      c.strokeStyle = '#fff';
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x + w - 8, y + 4);
      c.lineTo(x + w - 5, y + 7.5);
      c.lineTo(x + w + 0.5, y + 0.5);
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  function drawUnknownModule(c, rect, o) {
    const x = rect.x - rect.w / 2;
    const y = rect.y - rect.h / 2;
    const w = rect.w;
    const h = rect.h;
    const pulse = 0.5 + 0.5 * Math.sin((o.t || 0) * 4 + rect.x * 0.02);
    c.save();
    if (o.quiet) c.globalAlpha *= 0.78;
    c.shadowColor = 'rgba(0,0,0,.28)';
    c.shadowBlur = 7;
    c.shadowOffsetY = 3;
    const grad = c.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#4a5d7c');
    grad.addColorStop(1, '#2b3850');
    fillRR(c, x, y, w, h, 9, grad);
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    strokeRR(c, x, y, w, h, 9,
      o.pulse ? `rgba(170,208,255,${0.38 + 0.4 * pulse})` : 'rgba(255,255,255,.16)',
      o.pulse ? 2.6 : 1.5);

    if (h >= 40) {
      const cy = y + h * 0.4;
      circle(c, x + w / 2, cy, Math.min(15, h * 0.22), 'rgba(185,215,255,.16)', 'rgba(200,226,255,.55)', 2);
      txt(c, '?', x + w / 2, cy + 0.5, { size: Math.min(19, h * 0.32), weight: 900, color: 'rgba(225,240,255,.9)' });
      txt(c, 'Chưa rõ', x + w / 2, y + h - 11, { size: 10, weight: 800, color: 'rgba(215,232,255,.82)' });
    } else {
      circle(c, x + 15, y + h / 2, Math.min(8, h / 2), 'rgba(185,215,255,.16)', 'rgba(200,226,255,.55)', 1.5);
      txt(c, '?', x + 15, y + h / 2 + 0.5, { size: Math.min(11, h - 5), weight: 900, color: 'rgba(225,240,255,.9)' });
      txt(c, 'Chưa rõ', x + w * 0.6, y + h / 2 + 0.5, { size: h < 16 ? 8.2 : 9, weight: 800, color: 'rgba(215,232,255,.8)' });
    }
    c.restore();
  }

  function drawStableModule(c, rect, part, t) {
    const p = PARTS[part];
    const x = rect.x - rect.w / 2;
    const y = rect.y - rect.h / 2;
    const w = rect.w;
    const h = rect.h;
    c.save();
    c.globalAlpha *= 0.7;
    const grad = c.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, p.color2);
    grad.addColorStop(1, '#35465c');
    c.save();
    c.shadowColor = 'rgba(0,0,0,.25)';
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    fillRR(c, x, y, w, h, 9, grad);
    c.restore();
    strokeRR(c, x, y, w, h, 9, 'rgba(255,255,255,.2)', 1.5);
    if (h >= 40) {
      drawPartIcon(c, p.icon, x + w / 2, y + h * 0.38, Math.min(25, h * 0.38), 'rgba(255,255,255,.7)');
      txt(c, p.short, x + w / 2, y + h - 10, { size: 9.5, weight: 800, color: 'rgba(255,255,255,.74)' });
    } else {
      drawPartIcon(c, p.icon, x + 15, y + h / 2, Math.min(15, h - 6), 'rgba(255,255,255,.72)');
      txt(c, 'Ổn định', x + w * 0.565, y + h / 2 + 0.5, { size: h < 16 ? 8.2 : 9, weight: 800, color: 'rgba(255,255,255,.76)' });
    }
    c.restore();

    // Huy hiệu xanh: linh kiện đang hoạt động tốt
    if (h < 22) {
      circle(c, x + w - 5, y + 5, 3.1, '#3da773', 'rgba(255,255,255,.85)', 1.2);
      return;
    }
    const r = h >= 40 ? 7.5 : 5.6;
    c.save();
    c.shadowColor = 'rgba(0,0,0,.28)';
    c.shadowBlur = 3;
    c.shadowOffsetY = 1;
    circle(c, x + w - 4.5, y + 4.5, r, '#3da773', 'rgba(255,255,255,.82)', 1.5);
    c.restore();
    c.save();
    c.strokeStyle = 'rgba(255,255,255,.92)';
    c.lineWidth = h >= 40 ? 1.9 : 1.4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x + w - 4.5 - r * 0.45, y + 4.5);
    c.lineTo(x + w - 4.5 - r * 0.1, y + 4.5 + r * 0.38);
    c.lineTo(x + w - 4.5 + r * 0.48, y + 4.5 - r * 0.34);
    c.stroke();
    c.restore();
  }

  function drawSlot(c, rect, slot, state, o) {
    const x = rect.x - rect.w / 2;
    const y = rect.y - rect.h / 2;
    const w = rect.w;
    const h = rect.h;
    const part = FAULTS[slot.faultId].part;
    if (state === 'faulty') {
      drawModuleCard(c, x, y, w, h, part, { faulty: true, loose: false, highlight: !!o.highlight, t: o.t });
    } else if (state === 'loose') {
      drawModuleCard(c, x, y, w, h, part, { faulty: false, loose: true, highlight: !!o.highlight, t: o.t });
    } else if (state === 'empty') {
      const pulse = 0.5 + 0.5 * Math.sin(o.t * 5 + rect.x * 0.03);
      const strong = o.dropTarget ? 1 : 0;
      c.save();
      rr(c, x, y, w, h, 9);
      c.fillStyle = 'rgba(9,13,22,.6)';
      c.fill();
      c.setLineDash([7, 5]);
      c.lineDashOffset = -o.t * 14;
      c.strokeStyle = `rgba(255,206,112,${strong ? 0.98 : 0.55 + 0.35 * pulse})`;
      c.lineWidth = strong ? 3.5 : 2.6;
      c.stroke();
      c.restore();
      if (h >= 40) {
        const plusY = y + h * 0.38;
        line(c, x + w / 2 - 9, plusY, x + w / 2 + 9, plusY, '#ffd166', 3.4);
        line(c, x + w / 2, plusY - 9, x + w / 2, plusY + 9, '#ffd166', 3.4);
        txt(c, 'Lắp ' + PARTS[part].short, x + w / 2, y + h - 12, {
          size: 10, weight: 800, color: 'rgba(255,236,196,.95)'
        });
      } else {
        line(c, x + 17 - 6, y + h / 2, x + 17 + 6, y + h / 2, '#ffd166', 2.6);
        line(c, x + 17, y + h / 2 - 6, x + 17, y + h / 2 + 6, '#ffd166', 2.6);
        txt(c, 'Lắp vào', x + w * 0.67, y + h / 2 + 0.5, { size: h < 16 ? 8.2 : 9.5, weight: 800, color: 'rgba(255,236,196,.95)' });
      }
    } else if (state === 'installed') {
      drawModuleCard(c, x, y, w, h, part, { installed: true, t: o.t });
    } else if (state === 'unknown') {
      drawUnknownModule(c, rect, o);
    }
  }

  function drawInternals(c, type, cx, cy, opts) {
    opts = opts || {};
    const job = opts.job || null;
    const t = opts.t || 0;
    const g = GADGETS[type];

    c.save();
    c.translate(cx, cy);

    // Thân máy / khung đỡ
    c.save();
    c.shadowColor = 'rgba(18,10,6,.3)';
    c.shadowBlur = 16;
    c.shadowOffsetY = 8;
    bodyPath(c, type, 0.94);
    c.fillStyle = '#222b3a';
    c.fill();
    c.restore();
    bodyPath(c, type, 0.94);
    c.fillStyle = '#252f3f';
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = 'rgba(8,12,20,.72)';
    c.stroke();

    bodyPath(c, type, 0.87);
    c.fillStyle = '#323f54';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(255,255,255,.07)';
    c.stroke();

    // Mạch trang trí
    c.save();
    bodyPath(c, type, 0.86);
    c.clip();
    const hw = (g.w / 2) * 0.82;
    const hh = (g.h / 2) * 0.8;
    c.strokeStyle = 'rgba(104,205,190,.3)';
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((sgn) => {
      c.beginPath();
      c.moveTo(sgn[0] * hw, sgn[1] * hh * 0.3);
      c.lineTo(sgn[0] * hw, sgn[1] * hh * 0.7);
      c.lineTo(sgn[0] * hw * 0.7, sgn[1] * hh);
      c.stroke();
      circle(c, sgn[0] * hw, sgn[1] * hh * 0.3, 3, 'rgba(104,205,190,.5)');
    });

    (DECOR_CHIPS[type] || []).forEach((ch) => {
      fillRR(c, ch[0] - ch[2] / 2, ch[1] - ch[3] / 2, ch[2], ch[3], 3, '#1b2331', 'rgba(255,255,255,.12)', 1.2);
      for (let i = 0; i < Math.max(2, Math.floor(ch[2] / 7)); i++) {
        c.fillStyle = 'rgba(218,178,102,.55)';
        c.fillRect(ch[0] - ch[2] / 2 + 4 + i * 6, ch[1] - ch[3] / 2 + 3, 2.5, 3);
      }
    });

    if (job) {
      const stage = job.stage;
      const slotByKey = {};
      job.slots.forEach((s, i) => {
        const key = s.slotKey || (FAULTS[s.faultId] && FAULTS[s.faultId].slot) || s.faultId;
        slotByKey[key] = i;
      });
      Object.keys(g.slots).forEach((key) => {
        const rect = g.slots[key];
        const idx = Object.prototype.hasOwnProperty.call(slotByKey, key) ? slotByKey[key] : -1;
        const slot = idx >= 0 ? job.slots[idx] : null;
        const part = (SLOT_PARTS[type] && SLOT_PARTS[type][key]) || 'pin';
        if (stage === 'inspect') {
          if (!slot) {
            if (job.diag && job.diag[key]) drawStableModule(c, rect, part, t);
            else drawUnknownModule(c, rect, { t, pulse: true });
          } else if (!slot.diagnosed) {
            drawUnknownModule(c, rect, { t, pulse: true });
          } else {
            drawSlot(c, rect, slot, slot.fix === 'reconnect' ? 'loose' : 'faulty', { t, highlight: true });
          }
        } else if (stage === 'replace') {
          if (!slot) {
            drawStableModule(c, rect, part, t);
          } else {
            let state = 'faulty';
            if (slot.installed) state = 'installed';
            else if (slot.fix === 'reconnect') state = 'loose';
            else if (slot.removed) state = 'empty';
            drawSlot(c, rect, slot, state, { t, highlight: true, dropTarget: opts.dropSlot === idx });
          }
        } else if (stage === 'reconnectPower') {
          if (!slot) drawStableModule(c, rect, part, t);
          else drawSlot(c, rect, slot, slot.installed ? 'installed' : (slot.removed ? 'empty' : 'faulty'), { t, highlight: false });
        } else if (stage === 'clean' || stage === 'disconnectPower') {
          drawUnknownModule(c, rect, { t, quiet: true, pulse: false });
        }
      });
    }
    c.restore();
    c.restore();
  }

  /* ============================================================
     CÁP NGUỒN: CÁP PIN & CÁP MÀN HÌNH
     ============================================================ */

  const SCREEN_ANCHOR = {
    phone: 'screen', earbuds: 'speaker', controller: 'button', handheld: 'screen',
    watch: 'screen', speaker: 'speaker', camera: 'lens', tablet: 'screen',
    keyboard: 'switch_bank', laptop: 'screen', pro_controller: 'button', console: 'pcb_chip',
    drone: 'pcb_chip', vr: 'screen', espresso: 'button', gpu: 'pcb_chip'
  };

  GADGET_ORDER.forEach((t) => {
    if (GADGETS[t] && GADGETS[t].anchor) SCREEN_ANCHOR[t] = GADGETS[t].anchor;
  });

  function cableLayout(type) {
    const g = GADGETS[type] || {};
    const w = g.w || 200;
    const h = g.h || 160;
    const isCtrl = type === 'controller' || type === 'pro_controller';
    // Cổng cáp đặt sát hai góc dưới của vỏ để không đè lên nhãn module bên trong
    const inset = 20;
    const portY = isCtrl ? h / 2 - 14 : h / 2 - 10;
    const ports = {
      battery: {
        x: w / 2 - inset, y: portY,
        color: '#ff8a6b', dark: '#b8492e', short: 'PIN', name: 'Cáp pin'
      },
      screen: {
        x: -w / 2 + inset, y: portY,
        color: '#63cfe8', dark: '#2a7896', short: 'MH', name: 'Cáp màn hình'
      }
    };
    return {
      ports,
      lifted: {
        battery: { x: ports.battery.x - 10, y: h / 2 + 32 },
        screen: { x: ports.screen.x + 10, y: h / 2 + 32 }
      }
    };
  }

  function cablePositions(type, job) {
    const L = cableLayout(type);
    const cables = (job && job.cables) || { battery: { connected: true, port: 'battery' }, screen: { connected: true, port: 'screen' } };
    const out = { ports: L.ports };
    ['battery', 'screen'].forEach((k) => {
      const cab = cables[k] || {};
      const connected = !!cab.connected;
      const port = connected && L.ports[cab.port] ? cab.port : null;
      const pos = connected && port ? L.ports[port] : L.lifted[k];
      out[k] = { x: pos.x, y: pos.y, connected, port: cab.port || null };
    });
    return out;
  }

  function drawCablePlug(c, x, y, key, st, selected, t) {
    const col = key === 'battery' ? '#ff8a6b' : '#63cfe8';
    const dark = key === 'battery' ? '#a53d24' : '#23657f';
    const w = 34, h = 21;
    if (selected) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 7);
      c.save();
      c.shadowColor = col;
      c.shadowBlur = 14 * pulse + 6;
      fillRR(c, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 8, 'rgba(255,255,255,.14)', `rgba(255,255,255,${pulse})`, 2);
      c.restore();
    }
    // Chân cắm
    c.fillStyle = '#cfd8e3';
    c.fillRect(x - 8, y + h / 2 - 1, 4, 5);
    c.fillRect(x + 4, y + h / 2 - 1, 4, 5);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.45)';
    c.shadowBlur = 7;
    c.shadowOffsetY = 3;
    fillRR(c, x - w / 2, y - h / 2, w, h, 6, col, dark, 2);
    c.restore();
    fillRR(c, x - w / 2 + 3, y - h / 2 + 3, w - 6, 5, 2.5, 'rgba(255,255,255,.3)');
    txt(c, key === 'battery' ? 'PIN' : 'MH', x, y + 0.5, { size: 9.5, weight: 900, color: '#14202e' });
    const led = st.connected ? (st.port === key ? '#7ef2c0' : '#ffd166') : 'rgba(0,0,0,.38)';
    c.save();
    if (st.connected) { c.shadowColor = led; c.shadowBlur = 8; }
    circle(c, x + w / 2 - 5, y - h / 2 + 5, 3, led, 'rgba(255,255,255,.75)', 1);
    c.restore();
  }

  /** Vẽ 2 cổng cáp và 2 dây cáp (pin + màn hình) theo trạng thái job.cables. */
  function drawPowerCables(c, type, cx, cy, job, t, opts) {
    if (!job) return;
    opts = opts || {};
    const g = GADGETS[type] || { w: 200, h: 160 };
    const L = cableLayout(type);
    const P = cablePositions(type, job);
    const selected = job.selectedCable || null;
    c.save();
    c.translate(cx, cy);

    // Đế cổng cắm trên bo mạch, sát mép dưới thiết bị
    Object.keys(L.ports).forEach((k) => {
      const p = L.ports[k];
      const accent = k === 'battery' ? '#ff8a6b' : '#63cfe8';
      fillRR(c, p.x - 18, p.y - 11, 36, 22, 7, 'rgba(8,12,20,.62)', accent, 1.8);
      fillRR(c, p.x - 10, p.y - 5, 20, 10, 3.5, 'rgba(4,8,14,.7)');
      c.fillStyle = 'rgba(205,220,236,.55)';
      c.fillRect(p.x - 7, p.y + 3, 4, 5);
      c.fillRect(p.x + 3, p.y + 3, 4, 5);
    });

    // Dây cáp (vẽ trước khi vẽ đầu cắm)
    ['battery', 'screen'].forEach((k) => {
      const def = L.ports[k];
      const pos = P[k];
      const dir = k === 'battery' ? 1 : -1;
      const anchor = { x: pos.x - dir * 18, y: g.h / 2 - 4 };
      const end = { x: pos.x, y: pos.y + 1 };
      const dy = end.y - anchor.y;
      const cx1 = anchor.x + dir * 10;
      const cy1 = anchor.y + Math.min(18, Math.max(4, dy * 0.35));
      const cx2 = end.x - dir * 12;
      const cy2 = end.y - Math.min(14, Math.max(2, dy * 0.25)) - (pos.connected ? 6 : 0);
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(4,8,14,.45)';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(anchor.x + 1.5, anchor.y + 2.5);
      c.bezierCurveTo(cx1 + 1.5, cy1 + 2.5, cx2 + 1.5, cy2 + 2.5, end.x + 1.5, end.y + 2.5);
      c.stroke();
      c.strokeStyle = def.dark;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(anchor.x, anchor.y);
      c.bezierCurveTo(cx1, cy1, cx2, cy2, end.x, end.y);
      c.stroke();
      c.strokeStyle = def.color;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(anchor.x, anchor.y);
      c.bezierCurveTo(cx1, cy1, cx2, cy2, end.x, end.y);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.26)';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(anchor.x - 1, anchor.y);
      c.bezierCurveTo(cx1 - 1, cy1 - 1, cx2 - 1, cy2 - 1, end.x - 1, end.y - 2);
      c.stroke();
      c.restore();
    });

    // Huy hiệu tên cổng (PIN / MH): nằm gọn ngay dưới mép máy, không đè nhãn module
    Object.keys(L.ports).forEach((k) => {
      const p = L.ports[k];
      const accent = k === 'battery' ? '#ff8a6b' : '#63cfe8';
      const bx = p.x, by = p.y + 17;
      c.save();
      c.shadowColor = 'rgba(0,0,0,.35)';
      c.shadowBlur = 4;
      c.shadowOffsetY = 1.5;
      fillRR(c, bx - 15, by, 30, 12.5, 6.25, 'rgba(14,21,34,.95)', accent, 1.4);
      c.restore();
      txt(c, k === 'battery' ? 'PIN' : 'MH', bx, by + 6.8, {
        size: 8.4, weight: 900, color: k === 'battery' ? '#ffd6ca' : '#c6f1ff'
      });
    });

    // Đầu cắm
    ['battery', 'screen'].forEach((k) => {
      const st = P[k];
      drawCablePlug(c, st.x, st.y, k, st, selected === k, t);
    });
    c.restore();
  }

  /* ============================================================
     KHAY ỐC TỪ TÍNH
     ============================================================ */

  const SCREW_TRAY = { x: 1006, y: 428, w: 200, h: 164 };

  function drawScrewTray(c, job, t, mode) {
    if (!job) return;
    const T0 = SCREW_TRAY;
    c.save();
    c.shadowColor = 'rgba(8,6,4,.35)';
    c.shadowBlur = 22;
    c.shadowOffsetY = 9;
    fillRR(c, T0.x, T0.y, T0.w, T0.h, 20, 'rgba(22,29,44,.94)');
    c.restore();
    fillRR(c, T0.x, T0.y, T0.w, T0.h, 20, 'rgba(22,29,44,.94)', 'rgba(255,255,255,.14)', 2);
    circle(c, T0.x + 24, T0.y + 25, 9, 'rgba(255,179,71,.2)');
    // biểu tượng ốc nhỏ
    circle(c, T0.x + 24, T0.y + 25, 5, '#c8d2dd', 'rgba(20,25,35,.6)', 1.2);
    line(c, T0.x + 21, T0.y + 25, T0.x + 27, T0.y + 25, '#3d495a', 1.6);
    line(c, T0.x + 24, T0.y + 22, T0.x + 24, T0.y + 28, '#3d495a', 1.6);
    txt(c, mode === 'install' ? 'LẮP ỐC TỪ KHAY' : 'KHAY ỐC TỪ TÍNH', T0.x + 38, T0.y + 23, { size: 10.5, weight: 900, color: '#ffd166', align: 'left' });
    const left = job.screws.filter((s) => s.state === 'out').length;
    fillRR(c, T0.x + 18, T0.y + 34, 72, 18, 9, 'rgba(255,255,255,.1)');
    txt(c, `Trong khay: ${left}`, T0.x + 54, T0.y + 43.5, { size: 8.8, weight: 800, color: 'rgba(255,247,232,.85)' });
    if (mode === 'install') {
      fillRR(c, T0.x + T0.w - 86, T0.y + 34, 70, 18, 9, 'rgba(90,220,170,.16)');
      txt(c, 'Giữ lỗ ốc trống', T0.x + T0.w - 51, T0.y + 43.5, { size: 8.2, weight: 800, color: '#a8f0d2' });
    }

    const centers = [
      [T0.x + 56, T0.y + 78], [T0.x + T0.w - 56, T0.y + 78],
      [T0.x + 56, T0.y + 128], [T0.x + T0.w - 56, T0.y + 128]
    ];
    centers.forEach((p, i) => {
      const sc = job.screws[i];
      const has = sc && sc.state === 'out';
      circle(c, p[0], p[1], 20, '#182235', 'rgba(255,255,255,.1)', 2);
      circle(c, p[0], p[1], 16, 'rgba(0,0,0,.22)');
      if (has) {
        c.save();
        c.shadowColor = 'rgba(0,0,0,.45)';
        c.shadowBlur = 6;
        c.shadowOffsetY = 3;
        const mg = c.createRadialGradient(p[0] - 4, p[1] - 5, 1, p[0], p[1], 13);
        mg.addColorStop(0, '#ffffff');
        mg.addColorStop(0.45, '#dbe2ea');
        mg.addColorStop(1, '#8b98a8');
        circle(c, p[0], p[1], 11.5, mg, 'rgba(20,25,35,.55)', 1.8);
        c.restore();
        c.save();
        c.translate(p[0], p[1]);
        c.rotate(0.5 + i * 0.7);
        c.strokeStyle = '#3d495a';
        c.lineWidth = 2.6;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-6, 0); c.lineTo(6, 0); c.moveTo(0, -6); c.lineTo(0, 6);
        c.stroke();
        c.restore();
      } else if (sc && sc.state === 'in') {
        // Ốc đã bắt trở lại nắp ở bước Lắp ốc
        txt(c, '✓', p[0], p[1] + 0.5, { size: 13, weight: 900, color: 'rgba(120,240,190,.6)' });
      } else {
        // Ốc còn đang bắt trên máy (chưa tháo) → ô khay để trống
        circle(c, p[0], p[1], 4.5, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.16)', 1.2);
      }
    });
    txt(c, mode === 'install' ? 'Giữ lên lỗ ốc trên nắp để lắp' : 'Ốc tháo ra được cất vào khay', T0.x + T0.w / 2, T0.y + T0.h - 15, {
      size: 8.8, weight: 700, color: 'rgba(255,247,232,.5)'
    });
  }

  /* ============================================================
     BỤI BẨN
     ============================================================ */

  function drawDustBlobs(c, blobs, t, soft) {
    blobs.forEach((d) => {
      if (d.amount <= 0.01) return;
      const pulse = 0.93 + 0.07 * Math.sin(t * 1.8 + d.seed * 10);
      const rad = d.r * (0.72 + 0.28 * d.amount) * pulse;
      const a = Math.min(1, d.amount) * (soft ? 0.9 : 1);
      const g = c.createRadialGradient(d.x, d.y, rad * 0.06, d.x, d.y, rad * 1.16);
      g.addColorStop(0, `rgba(228,212,182,${0.88 * a})`);
      g.addColorStop(0.55, `rgba(180,160,128,${0.72 * a})`);
      g.addColorStop(1, 'rgba(150,130,102,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(d.x, d.y, rad * 1.16, 0, Math.PI * 2);
      c.fill();

      for (let k = 0; k < 11; k++) {
        const ang = d.seed * 7 + k * 2.17;
        const rr2 = rad * (0.22 + 0.6 * ((k * 0.37 + d.seed) % 1));
        const sx = d.x + Math.cos(ang) * rr2;
        const sy = d.y + Math.sin(ang) * rr2 * 0.82;
        c.fillStyle = k % 3 === 0 ? `rgba(84,66,46,${0.5 * a})` : `rgba(244,232,208,${0.42 * a})`;
        c.beginPath();
        c.arc(sx, sy, 1.3 + (k % 3), 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = `rgba(214,198,170,${0.4 * a})`;
      c.lineWidth = 1.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(d.x - rad * 0.5, d.y + rad * 0.2);
      c.quadraticCurveTo(d.x, d.y - rad * 0.3, d.x + rad * 0.5, d.y + rad * 0.12);
      c.stroke();
    });
  }

  /** Bụi bẩn bên trong máy (toạ độ tuyệt đối, cắt theo khung máy). */
  function drawDust(c, job, t) {
    if (!job || !job.dust) return;
    c.save();
    c.translate(CX, CY);
    bodyPath(c, job.type, 0.84);
    c.clip();
    c.translate(-CX, -CY);
    drawDustBlobs(c, job.dust, t, false);
    c.restore();
  }

  /** Bụi bẩn trên vỏ ngoài (toạ độ tương đối theo nắp máy). */
  function drawExteriorDust(c, job, cover, t) {
    if (!job || !job.extDust || !job.extDust.length) return;
    if (!job.extDust.some((d) => d.amount > 0.01)) return;
    c.save();
    c.translate(CX + cover.x, CY + cover.y);
    if (cover.rot) c.rotate(cover.rot);
    bodyPath(c, job.type, 0.96);
    c.clip();
    drawDustBlobs(c, job.extDust, t, true);
    c.restore();
  }

  function drawBrushCursor(c, pointer, r, down, t) {
    if (!pointer || !pointer.inside) return;
    const x = pointer.x, y = pointer.y;
    c.save();
    c.translate(x, y);
    if (down) {
      const s = 1 + 0.05 * Math.sin(t * 16);
      c.scale(s, s);
      c.rotate(Math.sin(t * 20) * 0.05);
    }
    c.shadowColor = 'rgba(0,0,0,.35)';
    c.shadowBlur = 8;
    circle(c, 0, 0, r, down ? 'rgba(255,214,120,.14)' : 'rgba(255,247,232,.07)');
    c.shadowColor = 'transparent';
    circle(c, 0, 0, r, null, down ? 'rgba(255,214,120,.96)' : 'rgba(255,250,238,.86)', 3);
    c.setLineDash([7, 6]);
    c.lineDashOffset = -t * 20;
    circle(c, 0, 0, r - 7, null, 'rgba(255,255,255,.45)', 1.6);
    c.setLineDash([]);
    // Bristles
    c.strokeStyle = down ? 'rgba(255,214,120,.95)' : 'rgba(255,250,238,.8)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5));
      c.lineTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3));
      c.stroke();
    }
    // Biểu tượng bàn cọ nhỏ
    c.fillStyle = down ? 'rgba(255,214,120,.95)' : 'rgba(255,250,238,.9)';
    c.beginPath();
    c.arc(-r * 0.36, -r * 0.4, 4.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  /* ============================================================
     ỐC VÍT
     ============================================================ */

  function coverPoint(cover, lx, ly) {
    const cos = Math.cos(cover.rot || 0);
    const sin = Math.sin(cover.rot || 0);
    return {
      x: CX + cover.x + lx * cos - ly * sin,
      y: CY + cover.y + lx * sin + ly * cos
    };
  }

  function drawScrew(c, x, y, sc, o) {
    const state = sc ? sc.state : 'on';
    const p = sc ? sc.progress || 0 : 0;
    // Lỗ trống khi ốc đã tháo và chưa bắt đầu lắp lại
    if (state === 'out' && !(o.stage === 'screwInstall' && p > 0.01)) {
      circle(c, x, y, 8.5, 'rgba(8,12,20,.62)');
      c.save();
      c.strokeStyle = 'rgba(255,255,255,.28)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, 8.5, Math.PI * 0.15, Math.PI * 0.95);
      c.stroke();
      c.restore();
      return;
    }
    if (state === 'out' && o.stage === 'screwInstall') {
      // Đang lắp ốc: ốc hạ dần xuống lỗ
      const s = 0.82 + p * 0.18;
      c.save();
      c.globalAlpha *= 0.5 + 0.5 * p;
      circle(c, x, y, 8.5 * s, 'rgba(155,166,181,.8)');
      c.restore();
    }

    c.save();
    c.shadowColor = 'rgba(0,0,0,.34)';
    c.shadowBlur = 4;
    c.shadowOffsetY = 2.5;
    circle(c, x, y, 8.5, '#9aa6b5');
    c.restore();
    const mg = c.createRadialGradient(x - 3, y - 4, 1, x, y, 10);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.45, '#dbe2ea');
    mg.addColorStop(1, '#8b98a8');
    circle(c, x, y, 8.5, mg, 'rgba(20,25,35,.55)', 1.5);

    const rot = 0.5 + p * Math.PI * 4;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.strokeStyle = '#3d495a';
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-5, 0);
    c.lineTo(5, 0);
    c.moveTo(0, -5);
    c.lineTo(0, 5);
    c.stroke();
    c.restore();

    if (o.hover && p < 1) {
      c.save();
      c.setLineDash([4, 4]);
      c.lineDashOffset = -o.t * 12;
      circle(c, x, y, 16.5, null, 'rgba(255,255,255,.8)', 2);
      c.restore();
    }

    if (p > 0 && p < 1) {
      circle(c, x, y, 17.5, null, 'rgba(12,18,30,.55)', 5);
      c.save();
      c.strokeStyle = '#ffd166';
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(x, y, 17.5, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
      c.stroke();
      c.restore();
    }

    if (p >= 1 && state === 'in' && o.stage === 'screwInstall') {
      circle(c, x + 11, y - 11, 6, '#55cb8e', '#fff', 1.8);
      c.save();
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x + 8, y - 11);
      c.lineTo(x + 10.3, y - 8.5);
      c.lineTo(x + 14.5, y - 13.5);
      c.stroke();
      c.restore();
    }
  }

  function drawScrews(c, type, cover, screws, o) {
    o = o || {};
    const g = GADGETS[type];
    g.screws.forEach((s, i) => {
      const p = coverPoint(cover, s[0], s[1]);
      const sc = screws ? screws[i] : null;
      drawScrew(c, p.x, p.y, sc, {
        active: o.active === i,
        hover: o.hover === i,
        stage: o.stage,
        t: o.t || 0
      });
    });
  }

  function coverPointAt(type, cover, px, py) {
    // Kiểm tra điểm (px, py) có nằm trong vỏ máy đang ở vị trí cover hay không
    const g = GADGETS[type];
    const dx = px - (CX + cover.x);
    const dy = py - (CY + cover.y);
    const cos = Math.cos(-(cover.rot || 0));
    const sin = Math.sin(-(cover.rot || 0));
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    if (type === 'controller') {
      return lx > -146 && lx < 146 && ly > -92 && ly < 90;
    }
    const pad = 10;
    return Math.abs(lx) < g.w / 2 + pad && Math.abs(ly) < g.h / 2 + pad;
  }

  /* ============================================================
     GỢI Ý THAO TÁC TRÊN BÀN
     ============================================================ */

  function drawCoverHint(c, type, cover, mode, t) {
    const g = GADGETS[type];
    const pulse = 0.55 + 0.35 * Math.sin(t * 4.5);
    let targetCover;
    let label;
    if (mode === 'open') {
      targetCover = cover;
      label = 'KÉO NẮP RA';
    } else {
      targetCover = { x: 0, y: 0, rot: 0 };
      label = 'ĐẶT NẮP VỀ ĐÂY';
    }
    const hw = g.w / 2 + 13;
    const hh = g.h / 2 + 13;

    // Khung nét đứt quanh vị trí đích
    c.save();
    c.translate(CX + targetCover.x, CY + targetCover.y);
    c.rotate(targetCover.rot || 0);
    c.setLineDash([10, 8]);
    c.lineDashOffset = -t * 26;
    strokeRR(c, -hw, -hh, hw * 2, hh * 2, Math.min(g.r + 8, 38), `rgba(255,209,102,${pulse})`, 3.5);
    c.restore();

    if (mode === 'close') {
      // Vòng sáng mời gọi tại tâm máy
      c.save();
      c.globalAlpha = 0.25 + 0.2 * pulse;
      c.strokeStyle = '#ffd166';
      c.lineWidth = 3;
      c.setLineDash([6, 8]);
      c.beginPath();
      c.arc(CX, CY, Math.max(g.w, g.h) * 0.56, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Nhãn nổi
    const labelY = mode === 'open' ? CY + targetCover.y - hh - 32 : CY - hh - 32;
    c.save();
    c.font = `800 11.5px ${FONT}`;
    const tw = c.measureText(label).width + 34;
    fillRR(c, CX - tw / 2, labelY - 13, tw, 26, 13, 'rgba(22,29,44,.9)', 'rgba(255,214,102,.55)', 1.5);
    txt(c, '↕', CX - tw / 2 + 14, labelY + 0.5, { size: 13, weight: 900, color: '#ffd166' });
    txt(c, label, CX + 7, labelY + 0.5, { size: 11.5, weight: 800, color: '#ffe6ad' });
    c.restore();
  }

  function drawPowerTarget(c, type, power, t) {
    const g = GADGETS[type];
    const x = CX + power.x;
    const y = CY + power.y;
    const p = 0.5 + 0.5 * Math.sin(t * 5);
    c.save();
    c.fillStyle = `rgba(255,214,102,${0.12 + 0.08 * p})`;
    circle(c, x, y, 23, `rgba(255,214,102,${0.13 + 0.08 * p})`);
    c.strokeStyle = `rgba(255,214,102,${0.58 + 0.36 * p})`;
    c.lineWidth = 3.5;
    c.shadowColor = 'rgba(255,209,102,.65)';
    c.shadowBlur = 14;
    circle(c, x, y, 23 + 3 * p, null, c.strokeStyle, 3.5);
    c.shadowColor = 'transparent';
    // Biểu tượng nguồn
    c.strokeStyle = '#fff0c2';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y + 1, 8, -Math.PI * 0.32, Math.PI * 1.32);
    c.stroke();
    c.beginPath();
    c.moveTo(x, y - 10);
    c.lineTo(x, y - 1);
    c.stroke();
    // Nhãn
    c.font = `800 11px ${FONT}`;
    const label = 'BẬT NGUỒN';
    const tw = c.measureText(label).width + 20;
    const ly = y - 42;
    fillRR(c, x - tw / 2, ly - 12, tw, 24, 12, 'rgba(22,29,44,.9)', 'rgba(255,214,102,.5)', 1.4);
    txt(c, label, x, ly + 0.5, { size: 11, weight: 800, color: '#ffe6ad' });
    c.restore();
  }

  function drawPowerAura(c, type, power, t) {
    if (power <= 0.02) return;
    const g = GADGETS[type];
    const rad = Math.max(g.w, g.h) * 1.0;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const rg = c.createRadialGradient(CX, CY, 16, CX, CY, rad);
    const cool = ['earbuds', 'controller', 'power_bank', 'wireless_charger', 'headphones', 'smart_plug', 'fitness_band'].includes(type);
    rg.addColorStop(0, cool ? `rgba(150,245,215,${0.2 * power})` : `rgba(255,236,170,${0.22 * power})`);
    rg.addColorStop(0.55, cool ? `rgba(130,225,255,${0.09 * power})` : `rgba(140,225,255,${0.1 * power})`);
    rg.addColorStop(1, 'rgba(140,225,255,0)');
    c.fillStyle = rg;
    c.fillRect(CX - rad, CY - rad, rad * 2, rad * 2);
    c.restore();
  }

  /* ============================================================
     KHAY LINH KIỆN
     ============================================================ */

  function trayRects() {
    const cw = 145, ch = 92, gx = 14, gy = 14;
    const x0 = TRAY.x + (TRAY.w - (cw * 2 + gx)) / 2;
    const y0 = TRAY.y + 68;
    const out = [];
    for (let i = 0; i < 4; i++) {
      out.push({
        x: x0 + (i % 2) * (cw + gx),
        y: y0 + Math.floor(i / 2) * (ch + gy),
        w: cw,
        h: ch
      });
    }
    return out;
  }

  function drawPartCard(c, x, y, w, h, partId, opts) {
    opts = opts || {};
    const p = PARTS[partId];
    c.save();
    c.translate(x + w / 2, y + h / 2);
    if (opts.rot) c.rotate(opts.rot);
    if (opts.scale) c.scale(opts.scale, opts.scale);
    c.translate(-w / 2, -h / 2);

    c.save();
    c.shadowColor = 'rgba(0,0,0,.35)';
    c.shadowBlur = opts.selected ? 16 : 10;
    c.shadowOffsetY = 5;
    fillRR(c, 0, 0, w, h, 14, opts.selected ? '#fff7e3' : '#fff8ea');
    c.restore();
    strokeRR(c, 0, 0, w, h, 14, opts.selected ? '#ffb347' : '#e6d8bf', opts.selected ? 3.5 : 2);

    // Ô biểu tượng
    const g = c.createLinearGradient(12, 14, 56, 58);
    g.addColorStop(0, p.color);
    g.addColorStop(1, p.color2);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.18)';
    c.shadowBlur = 5;
    c.shadowOffsetY = 2.5;
    fillRR(c, 12, 14, 44, 44, 12, g);
    c.restore();
    fillRR(c, 16, 17, 36, 8, 4, 'rgba(255,255,255,.2)');
    drawPartIcon(c, p.icon, 34, 37, 27, '#fff');

    txt(c, p.short, 66, 29, { size: 13.5, weight: 900, color: '#2a3142', align: 'left' });
    fillRR(c, 66, 43, 38, 17, 8.5, '#dff4e8');
    txt(c, 'MỚI', 85, 52, { size: 8.5, weight: 900, color: '#2e8a5c' });

    // Chấm kéo
    c.fillStyle = 'rgba(90,75,55,.22)';
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) circle(c, w - 18 + i * 5, h - 20 + j * 5, 1.5, 'rgba(90,75,55,.24)');
    }

    if (opts.selected) {
      circle(c, w - 12, 12, 9.5, '#ffb347', '#fff', 2);
      c.strokeStyle = '#fff';
      c.lineWidth = 2.3;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(w - 16.5, 12);
      c.lineTo(w - 13.2, 15.2);
      c.lineTo(w - 7.5, 8.8);
      c.stroke();
    }
    c.restore();
  }

  function drawTray(c, job, drag, pointer, t) {
    if (!job) return;
    const rects = trayRects();
    const hoverTray = pointInRect(pointer.x, pointer.y, TRAY, 0);

    c.save();
    c.shadowColor = 'rgba(10,6,3,.38)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 10;
    fillRR(c, TRAY.x, TRAY.y, TRAY.w, TRAY.h, 22, 'rgba(22,29,44,.94)');
    c.restore();
    fillRR(c, TRAY.x, TRAY.y, TRAY.w, TRAY.h, 22, 'rgba(22,29,44,.94)', 'rgba(255,255,255,.14)', 2);
    fillRR(c, TRAY.x + 10, TRAY.y + 8, TRAY.w - 20, 40, 14, 'rgba(255,255,255,.045)');

    circle(c, TRAY.x + 27, TRAY.y + 28, 10, 'rgba(255,179,71,.2)');
    // Biểu tượng hộp nhỏ
    fillRR(c, TRAY.x + 21, TRAY.y + 25, 12, 8, 2, '#ffb347');
    fillRR(c, TRAY.x + 19, TRAY.y + 22, 16, 4, 2, '#ffd166');
    txt(c, 'LINH KIỆN MỚI', TRAY.x + 44, TRAY.y + 25, { size: 12.5, weight: 900, color: '#ffd166', align: 'left' });
    txt(c, 'Kéo thả hoặc chạm để chọn', TRAY.x + 44, TRAY.y + 40, { size: 10, weight: 600, color: 'rgba(255,247,232,.62)', align: 'left' });

    const remaining = job.tray.filter((it) => !it.placed).length;
    fillRR(c, TRAY.x + TRAY.w - 62, TRAY.y + 18, 48, 21, 10.5, 'rgba(255,255,255,.1)');
    txt(c, `Còn ${remaining}`, TRAY.x + TRAY.w - 38, TRAY.y + 29, { size: 9.5, weight: 800, color: 'rgba(255,247,232,.85)' });

    job.tray.forEach((item, i) => {
      if (item.placed) {
        const r = rects[i];
        c.save();
        c.setLineDash([6, 5]);
        strokeRR(c, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 12, 'rgba(255,255,255,.09)', 1.5);
        c.restore();
        return;
      }
      const r = rects[i];
      const isSelected = job.heldPart === i;
      const isHover = hoverTray && pointInRect(pointer.x, pointer.y, r, 0);
      const isDragging = drag && drag.kind === 'part' && drag.index === i && drag.moved;
      if (isDragging) {
        c.save();
        c.globalAlpha = 0.28;
        drawPartCard(c, r.x, r.y, r.w, r.h, item.partId, {});
        c.restore();
        return;
      }
      const yOff = isSelected ? -3 : isHover ? -2 : 0;
      drawPartCard(c, r.x, r.y + yOff, r.w, r.h, item.partId, {
        selected: isSelected,
        scale: isHover ? 1.015 : 1
      });
    });

    // Thẻ đang kéo
    if (drag && drag.kind === 'part' && drag.moved) {
      const item = job.tray[drag.index];
      if (item) {
        const r = rects[drag.index];
        drawPartCard(c, pointer.x - r.w / 2, pointer.y - r.h / 2 - 6, r.w, r.h, item.partId, {
          selected: true,
          rot: -0.035,
          scale: 1.04
        });
      }
    }
    c.restore();
  }

  /* ============================================================
     CẢNH IDLE (MÀN HÌNH BẮT ĐẦU)
     ============================================================ */

  function drawIdleDevice(c, t) {
    // Một chiếc máy chơi game đã hồi sinh, đang lấp lánh trên bàn
    const type = 'handheld';
    drawDeviceShadow(c, type, CX, CY, 1);
    drawCover(c, type, CX, CY, 0, 1, { power: 1, t });
    drawPowerAura(c, type, 1, t);

    // Lấp lánh quanh máy
    for (let i = 0; i < 9; i++) {
      const ang = t * 0.35 + i * 0.7;
      const rad = 195 + Math.sin(t * 1.1 + i) * 22;
      const x = CX + Math.cos(ang) * rad * 1.2;
      const y = CY + Math.sin(ang) * rad * 0.62 - 20;
      const a = 0.35 + 0.4 * Math.sin(t * 2 + i * 1.9);
      if (a <= 0.05) continue;
      const s = 3 + (i % 3) * 1.4;
      c.save();
      c.translate(x, y);
      c.rotate(i * 0.8 + t * 0.3);
      c.fillStyle = i % 2 ? `rgba(255,226,150,${a})` : `rgba(190,245,240,${a})`;
      c.beginPath();
      c.moveTo(0, -s * 2);
      c.quadraticCurveTo(s * 0.35, -s * 0.35, s * 2, 0);
      c.quadraticCurveTo(s * 0.35, s * 0.35, 0, s * 2);
      c.quadraticCurveTo(-s * 0.35, s * 0.35, -s * 2, 0);
      c.quadraticCurveTo(-s * 0.35, -s * 0.35, 0, -s * 2);
      c.fill();
      c.restore();
    }
  }

  const Art = {
    W, H, CX, CY, FONT, MAT, TRAY, COVER_OFF,
    rrPath, rr, fillRR, strokeRR, circle, ellipse, txt, line, pointInRect,
    drawWorkshop, drawIdleDevice,
    drawDeviceShadow, drawInternals, drawDust, drawExteriorDust, drawCover, drawScrews,
    drawPowerCables, cablePositions, drawScrewTray,
    drawPowerAura, drawCoverHint, drawPowerTarget, drawBrushCursor,
    drawTray, drawPartCard, trayRects, drawPartIcon, coverPoint, coverPointAt,
    drawPaintPreview, hexToRgb, mixHex, SLOT_PARTS,
    pixelHeart
  };

  TB.Art = Art;
})();
