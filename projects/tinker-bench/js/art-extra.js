/* Tinker Bench v3.1 — Bộ vẽ 50 dạng thiết bị công nghệ mới (Canvas 2D thủ tục).
   Nạp sau js/data.js + js/data-extra.js + js/art.js.
   Mỗi hàm vẽ một dạng thiết bị riêng (không phải đổi màu model cũ), có nút nguồn
   đúng toạ độ GADGETS[type].power để khớp hit-test bước Bật thử ON/OFF. */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});
  const Art = TB.Art, DATA = TB.DATA;
  if (!Art || !DATA) return;
  const { fillRR, strokeRR, circle, ellipse, txt, line } = Art;
  const GADGETS = DATA.GADGETS;

  const OUT = 'rgba(10,14,24,.46)';
  const LIGHT = 'rgba(255,255,255,.18)';

  function bodyOf(paint, g) { return (paint && paint.color) || g.color; }
  function dk(col, t) { return Art.mixHex(col, '#080c14', t); }
  function lt(col, t) { return Art.mixHex(col, '#ffffff', t); }
  function grad(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    return g;
  }
  function rad(c, x, y, r0, r1, stops) {
    const g = c.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    return g;
  }
  function sh(c, blur, oy, fn, color) {
    c.save();
    c.shadowColor = color || 'rgba(6,10,18,.4)';
    c.shadowBlur = blur;
    c.shadowOffsetY = oy;
    fn();
    c.restore();
  }
  function poly(c, pts, fill, stroke, lw) {
    c.beginPath();
    pts.forEach((pt, i) => (i ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.lineJoin = 'round'; c.stroke(); }
  }
  function grille(c, x, y, w, h, cols, rows, col, dotR) {
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < cols; i++) {
        const px = x + (w * (i + 0.5)) / cols;
        const py = y + (h * (r + 0.5)) / rows;
        circle(c, px, py, dotR || 2.1, col);
      }
    }
  }
  function led(c, x, y, r, p, col, off) {
    col = col || '#7ef2c0';
    if (p > 0.03) {
      c.save();
      c.shadowColor = col;
      c.shadowBlur = 9;
      circle(c, x, y, r, col, 'rgba(255,255,255,.6)', 0.8);
      c.restore();
    } else {
      circle(c, x, y, r, off || 'rgba(16,24,34,.8)', 'rgba(255,255,255,.22)', 0.8);
    }
  }
  function miniPower(c, x, y, p, col) {
    col = col || '#ffd166';
    sh(c, 6, 2, () => circle(c, x, y, 10.5, 'rgba(12,18,28,.78)', 'rgba(255,255,255,.24)', 1.3), 'rgba(0,0,0,.35)');
    if (p > 0.03) {
      c.save();
      c.shadowColor = col;
      c.shadowBlur = 10 * (0.5 + 0.5 * p);
      circle(c, x, y, 10.5, null, col, 1.6);
      c.restore();
    }
    c.save();
    c.strokeStyle = p > 0.03 ? col : 'rgba(238,244,255,.82)';
    c.lineWidth = 1.9;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y + 0.7, 4.2, -Math.PI * 0.36, Math.PI * 1.36);
    c.stroke();
    c.beginPath();
    c.moveTo(x, y - 5.4);
    c.lineTo(x, y - 0.4);
    c.stroke();
    c.restore();
  }
  function glass(c, x, y, w, h, r, p, c1, c2) {
    const g = grad(c, x, y, x + w, y + h, [
      [0, p > 0.04 ? (c1 || '#17385a') : '#0c1118'],
      [1, p > 0.04 ? (c2 || '#2b6c86') : '#131b25']
    ]);
    fillRR(c, x, y, w, h, r, g, 'rgba(255,255,255,.14)', 1.4);
  }
  function sheen(c, x, y, w, h, r) {
    c.save();
    fillRR(c, x, y, w, h, r, 'rgba(255,255,255,.04)', null, 0);
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = 'rgba(255,255,255,.12)';
    c.beginPath();
    c.moveTo(x + w * 0.08, y);
    c.lineTo(x + w * 0.3, y);
    c.lineTo(x + w * 0.16, y + h);
    c.lineTo(x - w * 0.06, y + h);
    c.closePath();
    c.fill();
    c.restore();
  }

  /* ============================================================
     LV.2 — SẠC DỰ PHÒNG · CỦ SẠC · SẠC KHÔNG DÂY · TAI NGHE CHỤP TAI
     ============================================================ */

  function powerBank(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 18, 8, () => fillRR(c, -66, -112, 132, 224, 22, grad(c, -66, -112, 66, 112, [[0, lt(body, 0.16)], [0.5, body], [1, dk(body, 0.28)]]), OUT, 2.5));
    fillRR(c, -56, -100, 112, 200, 16, 'rgba(255,255,255,.05)', 'rgba(255,255,255,.12)', 1.2);
    // Dải đèn LED dung lượng
    for (let i = 0; i < 4; i++) led(c, -24 + i * 16, -80, 4, p, '#7ef2c0', 'rgba(12,22,32,.8)');
    // Màn pin lớn
    fillRR(c, -46, -66, 92, 82, 18, grad(c, -46, -66, 46, 16, [[0, 'rgba(8,14,22,.86)'], [1, 'rgba(20,38,48,.86)']]), 'rgba(255,255,255,.14)', 1.4);
    fillRR(c, -24, -52, 48, 34, 8, 'rgba(255,255,255,.08)', 'rgba(126,242,192,.55)', 2);
    fillRR(c, 24, -42, 6, 12, 3, 'rgba(126,242,192,.7)');
    for (let i = 0; i < 3; i++) fillRR(c, -19 + i * 12, -46, 8, 22, 3, p > 0.03 ? '#7ef2c0' : 'rgba(126,242,192,.25)');
    txt(c, p > 0.03 ? '78%' : '--%', 0, 0, { size: 13, weight: 900, color: '#d8fff0' });
    // Logo & cổng
    txt(c, 'VOLTGO', 0, 34, { size: 11, weight: 900, color: 'rgba(255,255,255,.8)' });
    txt(c, '20.000 mAh · 22.5W', 0, 48, { size: 8, weight: 700, color: 'rgba(255,255,255,.45)' });
    fillRR(c, -40, 58, 36, 16, 5, '#111923', 'rgba(255,255,255,.22)', 1.4);
    fillRR(c, -34, 63, 24, 5, 2.5, 'rgba(255,209,102,.55)');
    fillRR(c, 8, 60, 30, 12, 5, '#111923', 'rgba(255,255,255,.22)', 1.2);
    fillRR(c, 13, 64, 20, 4, 2, 'rgba(126,242,192,.5)');
    // Nút nguồn
    miniPower(c, g.power.x, g.power.y, p, g.accent);
  }

  function charger(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Chân cắm điện
    sh(c, 8, 4, () => {
      fillRR(c, -34, -84, 20, 24, 4, grad(c, -34, -84, -14, -60, [[0, '#f7fafc'], [1, '#9aa8b8']]), 'rgba(40,50,64,.5)', 1.6);
      fillRR(c, 14, -84, 20, 24, 4, grad(c, 14, -84, 34, -60, [[0, '#f7fafc'], [1, '#9aa8b8']]), 'rgba(40,50,64,.5)', 1.6);
    });
    sh(c, 18, 8, () => fillRR(c, -86, -66, 172, 136, 34, grad(c, -86, -66, 86, 70, [[0, lt(body, 0.3)], [0.55, body], [1, dk(body, 0.22)]]), OUT, 2.5));
    fillRR(c, -74, -54, 148, 112, 24, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.16)', 1.2);
    // Màn hiển thị công suất
    fillRR(c, -38, -46, 76, 42, 12, grad(c, -38, -46, 38, -4, [[0, '#0b1622'], [1, '#173042']]), 'rgba(255,255,255,.16)', 1.4);
    txt(c, p > 0.03 ? '65W' : '--', 0, -25, { size: 18, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#42596c' });
    txt(c, 'PD · QC 4+', 0, -10, { size: 7, weight: 800, color: 'rgba(180,235,255,.62)' });
    // Cổng sạc
    fillRR(c, -24, 8, 48, 11, 5.5, '#0c141e', 'rgba(255,255,255,.24)', 1.4);
    fillRR(c, -16, 11.5, 32, 4, 2, 'rgba(126,242,192,.55)');
    fillRR(c, -40, 26, 34, 22, 6, '#0c141e', 'rgba(255,255,255,.2)', 1.4);
    fillRR(c, -34, 33, 22, 8, 2, 'rgba(255,209,102,.55)');
    txt(c, 'WATTNEST', 34, 38, { size: 8, weight: 900, color: 'rgba(30,42,58,.6)' });
    led(c, 62, 16, 3.2, p, '#ffd166', 'rgba(30,42,58,.25)');
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function wirelessCharger(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 18, 9, () => {
      c.save();
      c.beginPath();
      c.ellipse(0, 16, 104, 48, 0, 0, Math.PI * 2);
      c.fillStyle = dk(body, 0.35);
      c.fill();
      c.restore();
      fillRR(c, -104, -52, 208, 106, 30, grad(c, -104, -52, 104, 54, [[0, lt(body, 0.22)], [0.5, body], [1, dk(body, 0.3)]]), OUT, 2.5);
    });
    // Mặt đế sạc tròn
    ellipse(c, 0, -10, 84, 46, grad(c, -84, -56, 84, 36, [[0, '#232e3f'], [1, '#111825']]));
    ellipse(c, 0, -12, 76, 40, null);
    c.save();
    c.strokeStyle = 'rgba(126,242,192,.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, -12, 70, 36, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(126,242,192,.22)';
    c.beginPath();
    c.ellipse(0, -12, 54, 27, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    // Vòng sáng & tia sét
    const pulse = 0.55 + 0.45 * Math.sin((power || 0.8) * 12);
    c.save();
    c.globalAlpha = p > 0.03 ? 0.35 + 0.35 * pulse : 0.15;
    ellipse(c, 0, -12, 46, 22, 'rgba(126,242,192,.35)');
    c.restore();
    poly(c, [[4, -32], [-12, -10], [-1, -10], [-6, 12], [12, -14], [1, -14]], p > 0.03 ? '#7ef2c0' : 'rgba(126,242,192,.3)', 'rgba(8,30,26,.4)', 1.2);
    txt(c, 'WAVECHARGE', 0, 32, { size: 9, weight: 900, color: 'rgba(255,255,255,.62)' });
    fillRR(c, -24, 42, 48, 9, 4.5, '#0d141d', 'rgba(255,255,255,.24)', 1.3);
    fillRR(c, -14, 45, 28, 3.5, 1.8, 'rgba(126,242,192,.5)');
    led(c, -64, 44, 3, p, '#7ef2c0', 'rgba(10,18,28,.8)');
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  function headphones(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Quai đeo
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = OUT;
    c.lineWidth = 30;
    c.beginPath();
    c.moveTo(-84, 8);
    c.bezierCurveTo(-92, -108, 92, -108, 84, 8);
    c.stroke();
    c.strokeStyle = grad(c, -90, -90, 90, 10, [[0, lt(body, 0.18)], [1, dk(body, 0.22)]]);
    c.lineWidth = 22;
    c.beginPath();
    c.moveTo(-84, 8);
    c.bezierCurveTo(-92, -108, 92, -108, 84, 8);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.18)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-80, 0);
    c.bezierCurveTo(-86, -92, -30, -102, 0, -100);
    c.stroke();
    c.restore();
    // Đệm đầu
    fillRR(c, -44, -108, 88, 16, 8, 'rgba(12,16,26,.55)', 'rgba(255,255,255,.14)', 1.2);
    // Hai củ tai
    [[-72, 34, -1], [72, 34, 1]].forEach((e, i) => {
      const ex = e[0], ey = e[1];
      sh(c, 16, 8, () => fillRR(c, ex - 36, ey - 50, 72, 100, 32, grad(c, ex - 36, ey - 50, ex + 36, ey + 50, [[0, lt(body, 0.16)], [0.55, body], [1, dk(body, 0.28)]]), OUT, 2.5));
      fillRR(c, ex - 26, ey - 40, 52, 80, 24, i === 0 ? grad(c, ex - 26, ey - 40, ex + 26, ey + 40, [[0, 'rgba(24,24,34,.88)'], [1, 'rgba(44,38,50,.88)']]) : grad(c, ex - 26, ey - 40, ex + 26, ey + 40, [[0, 'rgba(30,28,40,.7)'], [1, 'rgba(16,16,26,.9)']]), 'rgba(255,255,255,.12)', 1.4);
      circle(c, ex, ey, 15, 'rgba(255,255,255,.07)', 'rgba(255,255,255,.18)', 1.4);
      circle(c, ex, ey, 6, i === 0 ? 'rgba(255,209,102,.55)' : 'rgba(126,242,192,.55)');
      // Khớp nối
      fillRR(c, ex - 8 + (i ? -26 : 26), ey - 58, 16, 16, 5, dk(body, 0.2), LIGHT, 1.2);
      if (i === 1) {
        // Cụm phím trên củ tai phải
        [[-14, -26], [14, -26], [0, -8]].forEach((b) => fillRR(c, ex + b[0] - 5, ey + b[1] - 3, 10, 6, 3, 'rgba(255,255,255,.24)'));
      }
    });
    led(c, -72, 22, 3.2, p, '#7ef2c0', 'rgba(255,255,255,.2)');
    miniPower(c, g.power.x, g.power.y, p, g.accent);
  }

  /* ============================================================
     LV.3 — VÒNG ĐEO TAY · Ổ CẮM · ĐÈN BÀN · LOA THÔNG MINH
     ============================================================ */

  function fitnessBand(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Dây đeo
    fillRR(c, -28, -114, 56, 76, 22, grad(c, -28, -114, 28, -38, [[0, dk(body, 0.3)], [1, body]]), OUT, 2);
    fillRR(c, -28, 10, 56, 92, 22, grad(c, -28, 10, 28, 102, [[0, body], [1, dk(body, 0.34)]]), OUT, 2);
    for (let i = 0; i < 4; i++) circle(c, 0, 66 + i * 9, 2.2, 'rgba(8,14,22,.45)');
    // Mặt module
    sh(c, 18, 8, () => fillRR(c, -54, -64, 108, 132, 32, grad(c, -54, -64, 54, 68, [[0, lt(body, 0.24)], [0.55, body], [1, dk(body, 0.26)]]), OUT, 2.5));
    glass(c, -44, -54, 88, 88, 22, p, '#0f2330', '#1e5d64');
    if (p > 0.03) {
      txt(c, '08:30', 0, -26, { size: 17, weight: 900, color: '#f4fffb' });
      c.save();
      c.strokeStyle = '#7ef2c0';
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-30, 6); c.lineTo(-16, -4); c.lineTo(-4, 10); c.lineTo(10, -10); c.lineTo(22, 4); c.lineTo(32, -2);
      c.stroke();
      c.restore();
      circle(c, -26, 18, 4, '#ff8a6b');
      txt(c, '72 bpm', 6, 21, { size: 8, weight: 800, color: 'rgba(230,255,248,.8)' });
    } else {
      txt(c, 'FitLoop', 0, -6, { size: 11, weight: 800, color: 'rgba(200,225,235,.35)' });
    }
    fillRR(c, -18, 46, 36, 12, 6, 'rgba(255,255,255,.14)', 'rgba(255,255,255,.2)', 1);
    led(c, 0, 52, 2.4, p, g.accent, 'rgba(12,20,28,.6)');
    miniPower(c, g.power.x, g.power.y, p, g.accent);
  }

  function smartPlug(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 18, 9, () => fillRR(c, -84, -84, 168, 168, 38, grad(c, -84, -84, 84, 84, [[0, lt(body, 0.25)], [0.5, body], [1, dk(body, 0.22)]]), OUT, 2.5));
    fillRR(c, -72, -72, 144, 144, 30, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.2)', 1.2);
    // Ổ cắm
    fillRR(c, -46, -64, 92, 66, 18, grad(c, -46, -64, 46, 2, [[0, '#f7fafc'], [1, '#cfd9e4']]), 'rgba(30,40,54,.35)', 1.8);
    [[-20, -42], [20, -42]].forEach((h) => { fillRR(c, h[0] - 3.5, h[1] - 10, 7, 20, 3.5, '#1a2330'); });
    fillRR(c, -3.5, -24, 7, 14, 3.5, '#1a2330');
    // Đèn & chữ
    led(c, 44, -36, 4, p, '#5ad1b0', 'rgba(30,40,54,.3)');
    txt(c, 'PLUGMATE', 0, 18, { size: 11, weight: 900, color: 'rgba(28,40,58,.62)' });
    c.save();
    c.strokeStyle = 'rgba(28,40,58,.45)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    for (let i = 1; i <= 3; i++) {
      c.beginPath();
      c.arc(52, 4, 5 + i * 5, -Math.PI * 0.25, Math.PI * 0.25);
      c.stroke();
    }
    c.restore();
    txt(c, 'Wi-Fi', 52, 26, { size: 7.5, weight: 800, color: 'rgba(28,40,58,.5)' });
    miniPower(c, g.power.x, g.power.y, p, '#5ad1b0');
  }

  function smartLamp(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Quầng sáng khi bật
    if (p > 0.03) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      ellipse(c, -18, -22, 108, 74, rad(c, -18, -22, 4, 104, [[0, `rgba(255,220,140,${0.42 * p})`], [1, 'rgba(255,220,140,0)']]));
      c.restore();
    }
    // Đế đèn
    sh(c, 16, 8, () => fillRR(c, -106, 50, 212, 46, 22, grad(c, -106, 50, 106, 96, [[0, lt(body, 0.12)], [0.6, dk(body, 0.18)], [1, dk(body, 0.38)]]), OUT, 2.5));
    fillRR(c, -92, 58, 184, 8, 4, 'rgba(255,255,255,.14)');
    // Cần đèn
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = OUT;
    c.lineWidth = 19;
    c.beginPath();
    c.moveTo(72, 62);
    c.bezierCurveTo(92, 20, 88, -44, 38, -76);
    c.stroke();
    c.strokeStyle = grad(c, 70, 60, 90, -50, [[0, dk(body, 0.25)], [1, lt(body, 0.1)]]);
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(72, 62);
    c.bezierCurveTo(92, 20, 88, -44, 38, -76);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.28)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(68, 54);
    c.bezierCurveTo(86, 18, 84, -42, 40, -72);
    c.stroke();
    c.restore();
    // Chụp đèn
    sh(c, 18, 8, () => {
      c.beginPath();
      c.moveTo(-86, -100);
      c.quadraticCurveTo(-18, -112, 44, -94);
      c.lineTo(62, -26);
      c.quadraticCurveTo(-14, -8, -104, -28);
      c.closePath();
      c.fillStyle = grad(c, -90, -100, 50, -20, [[0, lt(body, 0.3)], [0.5, body], [1, dk(body, 0.26)]]);
      c.fill();
      c.strokeStyle = OUT;
      c.lineWidth = 2.5;
      c.stroke();
    });
    c.save();
    c.beginPath();
    c.moveTo(-82, -96);
    c.quadraticCurveTo(-16, -106, 40, -90);
    c.lineTo(52, -46);
    c.quadraticCurveTo(-18, -32, -94, -46);
    c.closePath();
    c.fillStyle = grad(c, -84, -96, 40, -38, [[0, 'rgba(255,255,255,.22)'], [1, 'rgba(0,0,0,.12)']]);
    c.fill();
    c.restore();
    ellipse(c, -22, -24, 62, 12, p > 0.03 ? `rgba(255,240,190,${0.55 + 0.3 * p})` : 'rgba(40,34,24,.55)');
    // Nút nguồn trên đế
    miniPower(c, g.power.x, g.power.y, p, '#fff0c2');
    led(c, -70, 74, 3.2, p, '#ffd166', 'rgba(30,24,14,.6)');
  }

  function smartSpeaker(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 18, 9, () => fillRR(c, -70, -88, 140, 176, 46, grad(c, -70, -88, 70, 88, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.32)]]), OUT, 2.5));
    // Vải loa
    c.save();
    fillRR(c, -62, -62, 124, 140, 36, 'rgba(0,0,0,.018)', 'rgba(255,255,255,.1)', 0);
    c.beginPath();
    c.rect(-62, -62, 124, 140);
    c.clip();
    for (let r = 0; r < 11; r++) for (let i = 0; i < 9; i++) {
      circle(c, -52 + i * 13 + (r % 2 ? 4 : 0), -54 + r * 12, 1.5, 'rgba(255,255,255,.1)');
    }
    c.restore();
    // Đỉnh loa + vòng LED
    ellipse(c, 0, -58, 54, 18, grad(c, -54, -76, 54, -40, [[0, '#202834'], [1, '#10161f']]));
    c.save();
    c.strokeStyle = p > 0.03 ? '#7ef2c0' : 'rgba(126,242,192,.22)';
    c.lineWidth = 3.5;
    c.shadowColor = '#7ef2c0';
    c.shadowBlur = p > 0.03 ? 12 : 0;
    c.beginPath();
    c.ellipse(0, -58, 40, 11, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    // Dải nhấn thân loa
    fillRR(c, -46, 30, 92, 4, 2, 'rgba(255,255,255,.16)');
    txt(c, 'MINIMIND', 0, 50, { size: 9.5, weight: 900, color: 'rgba(255,255,255,.55)' });
    for (let i = 0; i < 4; i++) circle(c, -24 + i * 16, 66, 3, p > 0.03 && i < 3 ? 'rgba(126,242,192,.85)' : 'rgba(255,255,255,.16)');
    ellipse(c, 0, 86, 58, 10, 'rgba(0,0,0,.24)');
    miniPower(c, g.power.x, g.power.y, p, g.accent);
  }

  /* ============================================================
     LV.4 — MÀN HÌNH · MÁY IN · ROUTER · WEBCAM · HUB USB-C
     ============================================================ */

  function monitor(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Chân đế
    fillRR(c, -16, 64, 32, 20, 6, dk(body, 0.25), OUT, 2);
    sh(c, 12, 5, () => fillRR(c, -70, 76, 140, 14, 7, grad(c, -70, 76, 70, 90, [[0, lt(body, 0.12)], [1, dk(body, 0.35)]]), OUT, 2));
    // Khung màn hình
    sh(c, 18, 8, () => fillRR(c, -134, -88, 268, 160, 16, grad(c, -134, -88, 134, 72, [[0, lt(body, 0.16)], [0.55, body], [1, dk(body, 0.25)]]), OUT, 2.5));
    fillRR(c, -122, -76, 244, 112, 8, '#0c121a', 'rgba(255,255,255,.12)', 1.4);
    glass(c, -120, -74, 240, 108, 6, p, '#143550', '#246a84');
    if (p > 0.03) {
      c.save();
      c.globalAlpha = 0.55 + 0.25 * p;
      c.strokeStyle = 'rgba(140,235,255,.5)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-112, 22); c.lineTo(-70, 22); c.lineTo(-52, 8); c.lineTo(-34, 22); c.lineTo(-8, 22);
      c.stroke();
      fillRR(c, -104, -58, 64, 10, 4, 'rgba(255,255,255,.35)');
      fillRR(c, -104, -40, 110, 6, 3, 'rgba(255,255,255,.16)');
      fillRR(c, 20, -58, 78, 48, 6, 'rgba(255,209,102,.18)', 'rgba(255,209,102,.4)', 1.2);
      c.restore();
    }
    txt(c, 'CLEARVIEW 27', -58, 56, { size: 10, weight: 900, color: 'rgba(255,255,255,.55)' });
    led(c, -118, 56, 3.2, p, '#ffd166', 'rgba(20,28,38,.7)');
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function printer(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Khay giấy dưới
    sh(c, 16, 8, () => {
      fillRR(c, -118, 28, 236, 48, 14, grad(c, -118, 28, 118, 76, [[0, lt(body, 0.04)], [1, dk(body, 0.3)]]), OUT, 2.2);
      fillRR(c, -134, -74, 268, 112, 20, grad(c, -134, -74, 134, 38, [[0, lt(body, 0.28)], [0.5, body], [1, dk(body, 0.16)]]), OUT, 2.5);
    });
    // Nắp scan
    fillRR(c, -126, -88, 252, 22, 11, grad(c, -126, -88, 126, -66, [[0, lt(body, 0.35)], [1, body]]), 'rgba(30,40,54,.35)', 1.8);
    fillRR(c, -94, -82, 160, 5, 2.5, 'rgba(20,28,40,.28)');
    // Khe giấy & tờ giấy đang in
    fillRR(c, -70, -52, 140, 10, 5, '#131b26', 'rgba(255,255,255,.16)', 1.2);
    fillRR(c, 20, -42, 66, 44, 3, grad(c, 20, -42, 86, 2, [[0, '#ffffff'], [1, '#e8eef4']]), 'rgba(30,40,54,.35)', 1.2);
    for (let i = 0; i < 3; i++) fillRR(c, 28, -32 + i * 9, 44 - i * 8, 3, 1.5, 'rgba(60,80,100,.35)');
    // Bảng điều khiển
    fillRR(c, -110, -64, 62, 28, 8, grad(c, -110, -64, -48, -36, [[0, '#0d1824'], [1, '#1b3348']]), 'rgba(255,255,255,.18)', 1.3);
    txt(c, p > 0.03 ? 'READY' : 'OFF', -79, -49, { size: 8.5, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#3c4d60' });
    for (let i = 0; i < 3; i++) circle(c, -38 + i * 12, -50, 3.4, i === 0 && p > 0.03 ? '#ffd166' : 'rgba(40,52,68,.5)');
    // Khay giấy ra
    fillRR(c, -98, 36, 196, 30, 10, 'rgba(16,24,34,.8)', 'rgba(255,255,255,.14)', 1.4);
    fillRR(c, -74, 40, 148, 20, 4, grad(c, -74, 40, 74, 60, [[0, '#ffffff'], [1, '#e2e9f0']]), 'rgba(20,30,44,.3)', 1);
    for (let i = 0; i < 3; i++) fillRR(c, -64, 44 + i * 5, 108 - i * 20, 2, 1, 'rgba(60,80,100,.3)');
    txt(c, 'PRINTPAL', -102, 24, { size: 9, weight: 900, color: 'rgba(30,42,58,.55)' });
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function router(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Ăng-ten
    [[-104, -72, -122, -22], [-62, -80, -76, -20], [62, -80, 76, -20], [104, -72, 122, -22]].forEach((a) => {
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = OUT;
      c.lineWidth = 13;
      c.beginPath(); c.moveTo(a[2], a[3]); c.lineTo(a[0], a[1]); c.stroke();
      c.strokeStyle = grad(c, a[2], a[3], a[0], a[1], [[0, dk(body, 0.2)], [1, lt(body, 0.2)]]);
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(a[2], a[3]); c.lineTo(a[0], a[1]); c.stroke();
      c.restore();
      circle(c, a[0], a[1], 6.5, dk(body, 0.15), 'rgba(255,255,255,.18)', 1.2);
    });
    // Thân router
    sh(c, 18, 9, () => fillRR(c, -128, -26, 256, 98, 22, grad(c, -128, -26, 128, 72, [[0, lt(body, 0.18)], [0.5, body], [1, dk(body, 0.3)]]), OUT, 2.5));
    fillRR(c, -116, -16, 232, 10, 5, 'rgba(255,255,255,.1)');
    // Khe tản nhiệt
    for (let i = 0; i < 9; i++) fillRR(c, -92 + i * 20, 6, 12, 26, 4, 'rgba(8,12,18,.42)');
    txt(c, 'MESHWAVE', -88, 52, { size: 9.5, weight: 900, color: 'rgba(255,255,255,.52)' });
    // Đèn trạng thái
    for (let i = 0; i < 4; i++) led(c, 44 + i * 14, 52, 3, p, i === 0 ? '#7ef2c0' : '#63cfe8', 'rgba(12,20,28,.75)');
    c.save();
    c.strokeStyle = 'rgba(126,242,192,.55)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(104, 4, 5 + i * 5, -Math.PI * 0.3, Math.PI * 0.3); c.stroke(); }
    c.restore();
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  function webcam(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Kẹp đế
    sh(c, 12, 6, () => fillRR(c, -72, 40, 144, 38, 16, grad(c, -72, 40, 72, 78, [[0, lt(body, 0.12)], [1, dk(body, 0.32)]]), OUT, 2.2));
    fillRR(c, -20, 20, 40, 30, 10, dk(body, 0.18), OUT, 2);
    // Thân camera
    sh(c, 18, 9, () => fillRR(c, -100, -60, 200, 86, 42, grad(c, -100, -60, 100, 26, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.28)]]), OUT, 2.5));
    fillRR(c, -90, -52, 180, 22, 11, 'rgba(255,255,255,.1)');
    // Ống kính
    circle(c, -22, -16, 39, grad(c, -62, -56, 20, 26, [[0, '#3a4658'], [1, '#141a24']]), OUT, 2.5);
    circle(c, -22, -16, 30, '#0b1018', 'rgba(255,255,255,.22)', 2);
    circle(c, -22, -16, 21, rad(c, -29, -24, 2, 24, [[0, '#8fd8ff'], [0.5, '#2a5a80'], [1, '#0c1826']]), 'rgba(140,225,255,.55)', 1.6);
    circle(c, -29, -24, 5, 'rgba(255,255,255,.55)');
    led(c, 66, -32, 4.5, p, '#7ef2c0', 'rgba(18,26,36,.8)');
    grille(c, 42, -20, 40, 28, 5, 3, 'rgba(255,255,255,.16)', 1.8);
    txt(c, 'VISIONCAM', -72, -42, { size: 7.5, weight: 900, color: 'rgba(255,255,255,.6)' });
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function usbHub(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 18, 9, () => fillRR(c, -126, -62, 252, 124, 22, grad(c, -126, -62, 126, 62, [[0, lt(body, 0.28)], [0.5, body], [1, dk(body, 0.26)]]), OUT, 2.5));
    fillRR(c, -114, -50, 228, 72, 14, grad(c, -114, -50, 114, 22, [[0, 'rgba(18,26,38,.78)'], [1, 'rgba(36,48,66,.7)']]), 'rgba(255,255,255,.14)', 1.4);
    txt(c, 'PORTHUB 8-in-1', -100, -30, { size: 11, weight: 900, color: 'rgba(255,255,255,.75)' });
    // Các cổng cắm
    const ports = [[-92, '#63cfe8'], [-64, '#63cfe8'], [-32, '#7ef2c0'], [0, '#7ef2c0'], [32, '#ffd166'], [64, '#ffd166'], [92, '#ff8a6b']];
    ports.forEach((pt, i) => {
      const w = i >= 5 ? 20 : 24;
      fillRR(c, pt[0] - w / 2, -8, w, 16, 4, '#0a1018', 'rgba(255,255,255,.22)', 1.2);
      fillRR(c, pt[0] - w / 2 + 4, -3, w - 8, 6, 2, 'rgba(255,255,255,.12)');
      led(c, pt[0], -46, 2.6, p, pt[1], 'rgba(255,255,255,.16)');
    });
    // Cổng lớn HDMI + USB-C
    fillRR(c, -100, 30, 54, 18, 5, '#0d141d', 'rgba(255,255,255,.22)', 1.3);
    fillRR(c, -92, 36, 38, 6, 2, 'rgba(255,209,102,.5)');
    fillRR(c, 46, 33, 54, 12, 6, '#0d141d', 'rgba(255,255,255,.22)', 1.3);
    fillRR(c, 54, 37, 38, 4, 2, 'rgba(126,242,192,.55)');
    txt(c, '8 PORTS · 100W PD', -2, 52, { size: 8, weight: 800, color: 'rgba(30,42,58,.55)' });
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  /* ============================================================
     LV.5 — PC ĐỂ BÀN · MÁY CHIẾU · MÁY QUAY PHIM · CAMERA HÀNH TRÌNH
     ============================================================ */

  function desktop(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Thùng máy
    sh(c, 20, 9, () => fillRR(c, -88, -108, 176, 216, 20, grad(c, -88, -108, 88, 108, [[0, lt(body, 0.16)], [0.5, body], [1, dk(body, 0.3)]]), OUT, 2.6));
    fillRR(c, -76, -96, 152, 192, 14, grad(c, -76, -96, 76, 96, [[0, 'rgba(10,15,24,.86)'], [1, 'rgba(28,38,54,.86)']]), 'rgba(255,255,255,.14)', 1.5);
    // Khe gió trước
    for (let i = 0; i < 6; i++) fillRR(c, -62, -84 + i * 11, 72, 4, 2, 'rgba(255,255,255,.11)');
    // Dải LED RGB
    c.save();
    c.shadowColor = '#7ef2c0';
    c.shadowBlur = p > 0.03 ? 12 : 0;
    fillRR(c, 34, -86, 8, 98, 4, grad(c, 34, -86, 42, 12, [[0, '#63cfe8'], [0.5, '#7ef2c0'], [1, '#ffd166']]));
    c.restore();
    // Quạt trước
    circle(c, 6, -50, 24, 'rgba(10,16,24,.8)', 'rgba(126,242,192,.45)', 2);
    for (let k = 0; k < 5; k++) {
      c.save();
      c.translate(6, -50);
      c.rotate(k * Math.PI * 2 / 5 + p * 0.6);
      ellipse(c, 10, 0, 12, 4.5, 'rgba(126,242,192,.28)');
      c.restore();
    }
    circle(c, 6, -50, 5, dk(body, 0.1));
    // Khu vực nút nguồn + logo
    fillRR(c, 16, 82, 52, 20, 10, 'rgba(255,255,255,.06)', 'rgba(255,255,255,.14)', 1.2);
    txt(c, 'TOWERONE', -30, 76, { size: 9.5, weight: 900, color: 'rgba(255,255,255,.55)' });
    led(c, -58, 88, 3, p, '#ffd166', 'rgba(12,20,28,.8)');
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  function projector(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Chân đệm
    fillRR(c, -96, 66, 32, 10, 5, '#202834');
    fillRR(c, 64, 66, 32, 10, 5, '#202834');
    sh(c, 18, 9, () => fillRR(c, -118, -74, 236, 144, 28, grad(c, -118, -74, 118, 70, [[0, lt(body, 0.35)], [0.5, body], [1, dk(body, 0.28)]]), OUT, 2.5));
    fillRR(c, -108, -64, 216, 30, 14, 'rgba(255,255,255,.16)');
    // Khe gió bên trái
    for (let i = 0; i < 7; i++) fillRR(c, -100, -26 + i * 9, 54, 4, 2, 'rgba(30,42,58,.42)');
    // Ống kính
    circle(c, 58, -14, 42, grad(c, 16, -56, 100, 28, [[0, '#3c4656'], [1, '#151b25']]), OUT, 2.6);
    circle(c, 58, -14, 33, '#0a1018', 'rgba(255,255,255,.24)', 2);
    circle(c, 58, -14, 23, rad(c, 52, -22, 2, 26, [[0, p > 0.03 ? '#fff0c2' : '#7c8da0'], [0.45, p > 0.03 ? '#ffb347' : '#33404f'], [1, '#10161f']]), 'rgba(255,209,102,.55)', 1.6);
    circle(c, 51, -23, 5, 'rgba(255,255,255,.55)');
    // Bảng điều khiển
    fillRR(c, -96, 32, 76, 22, 10, 'rgba(30,42,58,.16)', 'rgba(30,42,58,.25)', 1.2);
    txt(c, 'MINIBEAM', -58, 47, { size: 8.5, weight: 900, color: 'rgba(30,42,58,.62)' });
    for (let i = 0; i < 3; i++) circle(c, -78 + i * 13, 18, 3, i === 0 && p > 0.03 ? '#ffd166' : 'rgba(30,42,58,.3)');
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function dvCamera(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Màn hình lật bên trái
    sh(c, 12, 6, () => fillRR(c, -116, -58, 66, 102, 12, grad(c, -116, -58, -50, 44, [[0, lt(body, 0.15)], [1, dk(body, 0.3)]]), OUT, 2.4));
    glass(c, -108, -50, 50, 76, 6, p, '#0e2233', '#1d5266');
    if (p > 0.03) {
      circle(c, -98, -38, 3, '#ff6b6b');
      txt(c, 'REC', -70, -34, { size: 7, weight: 900, color: '#ffd9d9' });
    }
    // Thân máy
    sh(c, 18, 8, () => fillRR(c, -70, -64, 164, 124, 28, grad(c, -70, -64, 94, 60, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.3)]]), OUT, 2.5));
    fillRR(c, -56, -50, 92, 16, 8, 'rgba(255,255,255,.1)');
    // Ống kính
    fillRR(c, 64, -42, 54, 84, 22, grad(c, 64, -42, 118, 42, [[0, '#3d4758'], [1, '#141a24']]), OUT, 2.5);
    circle(c, 96, 0, 34, '#161c26', 'rgba(255,255,255,.2)', 2);
    circle(c, 96, 0, 24, rad(c, 90, -8, 2, 28, [[0, '#8fd8ff'], [0.5, '#234f72'], [1, '#0a121c']]), 'rgba(140,225,255,.55)', 1.7);
    circle(c, 89, -8, 5, 'rgba(255,255,255,.5)');
    // Nút REC đỏ + logo
    circle(c, -42, 14, 10, p > 0.03 ? '#ff6b6b' : '#5a2a2e', 'rgba(255,255,255,.3)', 1.5);
    txt(c, 'POCKETFILM', -20, 46, { size: 8, weight: 900, color: 'rgba(255,255,255,.5)' });
    grille(c, 34, -34, 26, 20, 3, 3, 'rgba(255,255,255,.16)', 2);
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function dashcam(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Đế hút/gá
    fillRR(c, -70, -74, 128, 22, 10, grad(c, -70, -74, 58, -52, [[0, '#3a4354'], [1, '#1c222c']]), OUT, 2);
    circle(c, -54, -65, 7, 'rgba(20,26,36,.8)', 'rgba(255,255,255,.16)', 1.2);
    sh(c, 18, 9, () => fillRR(c, -104, -54, 208, 108, 26, grad(c, -104, -54, 104, 54, [[0, lt(body, 0.2)], [0.5, body], [1, dk(body, 0.3)]]), OUT, 2.5));
    // Màn hình nhỏ
    fillRR(c, -92, -40, 62, 50, 8, '#0c141d', 'rgba(255,255,255,.18)', 1.5);
    glass(c, -87, -35, 52, 40, 5, p, '#123044', '#1f5568');
    if (p > 0.03) {
      c.save();
      c.strokeStyle = 'rgba(255,220,130,.75)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-80, 2); c.lineTo(-60, -22); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.4)';
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(-82, -4); c.lineTo(-44, -6);
      c.stroke();
      c.restore();
      txt(c, '1080p', -83, -25, { size: 7, weight: 900, color: '#e6f7ff' });
    }
    // Ống kính
    circle(c, 50, -6, 42, grad(c, 8, -48, 92, 36, [[0, '#424d5e'], [1, '#161c26']]), OUT, 2.5);
    circle(c, 50, -6, 32, '#0a1018', 'rgba(255,255,255,.22)', 2);
    circle(c, 50, -6, 22, rad(c, 44, -14, 2, 25, [[0, '#8fd8ff'], [0.5, '#234f72'], [1, '#0a121c']]), 'rgba(140,225,255,.55)', 1.6);
    circle(c, 43, -14, 5, 'rgba(255,255,255,.5)');
    led(c, -14, -36, 3.2, p, '#63cfe8', 'rgba(16,24,34,.8)');
    txt(c, 'ROAD-EYE', -84, 36, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.5)' });
    grille(c, -22, 28, 36, 16, 4, 2, 'rgba(255,255,255,.13)', 1.7);
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  /* ============================================================
     LV.6 — TIVI · LOA THANH · KHUNG ẢNH SỐ · Ổ CỨNG DI ĐỘNG
     ============================================================ */

  function tv(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Chân tivi
    fillRR(c, -16, 60, 32, 14, 5, dk(body, 0.3), OUT, 1.8);
    fillRR(c, -96, 70, 56, 12, 6, dk(body, 0.28), OUT, 1.8);
    fillRR(c, 40, 70, 56, 12, 6, dk(body, 0.28), OUT, 1.8);
    sh(c, 18, 8, () => fillRR(c, -134, -84, 268, 148, 14, grad(c, -134, -84, 134, 64, [[0, lt(body, 0.16)], [0.6, body], [1, dk(body, 0.3)]]), OUT, 2.5));
    fillRR(c, -122, -72, 244, 114, 7, '#0a0f16', 'rgba(255,255,255,.12)', 1.4);
    glass(c, -120, -70, 240, 110, 6, p, '#133450', '#20627e');
    if (p > 0.03) {
      c.save();
      c.globalAlpha = 0.5 + 0.3 * p;
      ellipse(c, -58, -36, 38, 24, 'rgba(255,209,102,.28)');
      c.fillStyle = 'rgba(120,235,205,.35)';
      c.beginPath();
      c.moveTo(-120, 38); c.quadraticCurveTo(-70, -4, -18, 38); c.closePath(); c.fill();
      c.beginPath();
      c.moveTo(-40, 38); c.quadraticCurveTo(20, -12, 108, 38); c.closePath(); c.fill();
      fillRR(c, 58, -50, 52, 8, 4, 'rgba(255,255,255,.32)');
      fillRR(c, 58, -34, 36, 6, 3, 'rgba(255,255,255,.16)');
      c.restore();
    }
    txt(c, 'VISION 55', -112, 56, { size: 9.5, weight: 900, color: 'rgba(255,255,255,.55)' });
    // Loa thanh dưới
    grille(c, -40, 50, 86, 8, 14, 1, 'rgba(255,255,255,.18)', 1.6);
    led(c, 104, 54, 3, p, '#63cfe8', 'rgba(255,255,255,.15)');
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function soundbar(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Chân đế nhỏ
    fillRR(c, -110, 52, 46, 8, 4, '#141920');
    fillRR(c, 64, 52, 46, 8, 4, '#141920');
    sh(c, 18, 9, () => fillRR(c, -136, -54, 272, 108, 32, grad(c, -136, -54, 136, 54, [[0, lt(body, 0.18)], [0.5, body], [1, dk(body, 0.32)]]), OUT, 2.5));
    // Mặt lưới vải
    fillRR(c, -124, -38, 202, 76, 20, grad(c, -124, -38, 78, 38, [[0, '#1b2029'], [1, '#0d1117']]), 'rgba(255,255,255,.12)', 1.5);
    grille(c, -116, -30, 186, 60, 24, 8, 'rgba(255,255,255,.09)', 1.7);
    // Dải loa con
    ellipse(c, -92, 0, 22, 22, 'rgba(255,255,255,.05)');
    ellipse(c, -30, 0, 22, 22, 'rgba(255,255,255,.05)');
    ellipse(c, 36, 0, 22, 22, 'rgba(255,255,255,.05)');
    // Bảng điều khiển phải
    fillRR(c, 86, -38, 42, 76, 14, 'rgba(8,12,18,.55)', 'rgba(255,255,255,.14)', 1.3);
    for (let i = 0; i < 4; i++) circle(c, 107, -26 + i * 14, 3.2, i === 0 && p > 0.03 ? '#ffd166' : 'rgba(255,255,255,.22)');
    led(c, 118, 30, 3, p, '#7ef2c0', 'rgba(255,255,255,.15)');
    txt(c, 'CINEBAR', 20, 50, { size: 8, weight: 900, color: 'rgba(255,255,255,.35)' });
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function photoFrame(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 18, 9, () => fillRR(c, -104, -86, 208, 172, 16, grad(c, -104, -86, 104, 86, [[0, lt(body, 0.25)], [0.5, body], [1, dk(body, 0.3)]]), OUT, 2.5));
    fillRR(c, -94, -76, 188, 152, 10, 'rgba(30,20,12,.2)');
    fillRR(c, -90, -72, 180, 118, 8, grad(c, -90, -72, 90, 46, [[0, '#fffaf0'], [1, '#e8dcc8']]), 'rgba(60,40,20,.28)', 1.5);
    // Ảnh trong khung
    const img = grad(c, -82, -64, 82, 38, [[0, p > 0.03 ? '#17466a' : '#1d232c'], [0.5, p > 0.03 ? '#3b7fa6' : '#262e3a'], [1, p > 0.03 ? '#f1a75a' : '#12161e']]);
    fillRR(c, -82, -64, 164, 102, 4, img);
    if (p > 0.03) {
      circle(c, 38, -34, 16, 'rgba(255,235,170,.9)');
      c.fillStyle = 'rgba(24,60,58,.75)';
      c.beginPath();
      c.moveTo(-82, 38); c.lineTo(-36, -8); c.lineTo(4, 30); c.lineTo(46, -16); c.lineTo(82, 24); c.lineTo(82, 38);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(12,34,40,.8)';
      c.beginPath();
      c.moveTo(-82, 38); c.quadraticCurveTo(-40, 12, 10, 38); c.closePath(); c.fill();
    }
    // Thanh điều khiển dưới
    led(c, 24, 68, 3.2, p, '#ffd166', 'rgba(30,20,12,.6)');
    for (let i = 0; i < 3; i++) circle(c, 48 + i * 11, 68, 3, 'rgba(20,14,8,.35)');
    txt(c, 'MEMOFRAME', -82, 71, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.65)' });
    miniPower(c, g.power.x, g.power.y, p, '#ffe0b0');
  }

  function portableSsd(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 18, 9, () => fillRR(c, -93, -64, 186, 128, 24, grad(c, -93, -64, 93, 64, [[0, lt(body, 0.25)], [0.5, body], [1, dk(body, 0.3)]]), OUT, 2.5));
    strokeRR(c, -84, -55, 168, 110, 18, 'rgba(255,255,255,.12)', 1.4);
    // Nhãn
    fillRR(c, -48, -42, 116, 58, 12, 'rgba(8,14,24,.34)', 'rgba(255,255,255,.14)', 1.3);
    txt(c, 'DATAPOD', 10, -22, { size: 11, weight: 900, color: 'rgba(255,255,255,.86)' });
    txt(c, '1 TB · NVMe', 10, -6, { size: 8, weight: 800, color: 'rgba(126,242,192,.8)' });
    // Đèn & cổng
    led(c, -62, -18, 3.4, p, '#7ef2c0', 'rgba(12,20,30,.8)');
    for (let i = 0; i < 3; i++) fillRR(c, 30, 2 + i * 5, 34 - i * 6, 2.5, 1.2, 'rgba(255,255,255,.2)');
    fillRR(c, 4, 28, 40, 11, 5.5, '#0c141e', 'rgba(255,255,255,.24)', 1.3);
    fillRR(c, 12, 32, 24, 3.5, 1.7, 'rgba(126,242,192,.55)');
    txt(c, 'USB 3.2', 72, 38, { size: 7.5, weight: 800, color: 'rgba(255,255,255,.4)' });
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  /* ============================================================
     LV.7 — MÁY LỌC KHÔNG KHÍ · KHÓA THÔNG MINH · CAMERA AN NINH · TỦ LẠNH · NỒI CƠM
     ============================================================ */

  function airPurifier(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    ellipse(c, 0, 104, 78, 14, 'rgba(20,16,10,.2)');
    sh(c, 20, 9, () => fillRR(c, -84, -108, 168, 216, 44, grad(c, -84, -108, 84, 108, [[0, lt(body, 0.22)], [0.55, body], [1, dk(body, 0.22)]]), OUT, 2.5));
    // Mặt trên + khe gió
    ellipse(c, 0, -86, 62, 20, grad(c, -62, -106, 62, -66, [[0, '#283444'], [1, '#131a24']]));
    for (let i = 0; i < 5; i++) line(c, -38 + i * 19, -96, -30 + i * 19, -76, 'rgba(255,255,255,.14)', 2.4, 'round');
    // Thân lưới lọc
    fillRR(c, -68, -54, 136, 112, 30, 'rgba(0,0,0,.035)', 'rgba(0,0,0,.06)', 1);
    grille(c, -60, -46, 120, 96, 12, 10, 'rgba(30,42,58,.22)', 1.9);
    // Màn hiển thị AQI
    fillRR(c, -30, -46, 60, 24, 9, grad(c, -30, -46, 30, -22, [[0, '#0c1822'], [1, '#173244']]), 'rgba(255,255,255,.16)', 1.2);
    txt(c, p > 0.03 ? 'AQI 12' : '--', 0, -30, { size: 9, weight: 900, color: p > 0.03 ? '#7ef2c0' : '#3e5366' });
    // Dải đèn & chân
    fillRR(c, -48, 68, 96, 8, 4, 'rgba(30,42,58,.16)');
    led(c, 0, 72, 3.2, p, '#63cfe8', 'rgba(30,42,58,.5)');
    fillRR(c, -68, 94, 136, 8, 4, 'rgba(20,28,40,.22)');
    txt(c, 'PUREWIND', 0, 58, { size: 8.5, weight: 900, color: 'rgba(30,42,58,.45)' });
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function smartLock(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 20, 9, () => fillRR(c, -62, -114, 124, 228, 30, grad(c, -62, -114, 62, 114, [[0, lt(body, 0.2)], [0.5, body], [1, dk(body, 0.32)]]), OUT, 2.6));
    // Bàn phím
    fillRR(c, -46, -98, 92, 92, 16, grad(c, -46, -98, 46, -6, [[0, '#0c121b'], [1, '#1a2432']]), 'rgba(255,255,255,.16)', 1.5);
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    keys.forEach((k, i) => {
      const kx = -28 + (i % 3) * 28, ky = -80 + Math.floor(i / 3) * 20;
      fillRR(c, kx - 9, ky - 7, 18, 14, 5, 'rgba(255,255,255,.07)', 'rgba(255,255,255,.1)', 1);
      txt(c, k, kx, ky + 0.5, { size: 7.5, weight: 800, color: 'rgba(220,235,250,.62)' });
    });
    // Cảm biến vân tay
    circle(c, 44, -56, 12, 'rgba(10,16,24,.86)', 'rgba(255,209,102,.5)', 1.6);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.strokeStyle = 'rgba(255,209,102,.55)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(44, -54, 4 + i * 2.6, Math.PI * 0.15, Math.PI * 0.95);
      c.stroke();
      c.restore();
    }
    // Tay khóa
    sh(c, 12, 5, () => {
      fillRR(c, -14, 6, 86, 22, 11, grad(c, -14, 6, 72, 28, [[0, '#d6dde6'], [0.5, '#9aa7b7'], [1, '#6b788a']]), OUT, 2.2);
    });
    circle(c, -4, 17, 21, grad(c, -25, -4, 17, 38, [[0, '#8d9aab'], [1, '#4e5a6b']]), OUT, 2.2);
    circle(c, -4, 17, 10, 'rgba(20,26,36,.55)', 'rgba(255,255,255,.2)', 1.4);
    led(c, -36, 18, 3.2, p, '#7ef2c0', 'rgba(12,18,28,.7)');
    // Tem thương hiệu & khe khóa cơ
    txt(c, 'GUARDKEY', -14, 80, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.45)' });
    circle(c, 0, 88, 6, 'rgba(10,14,22,.7)', 'rgba(255,255,255,.2)', 1.2);
    fillRR(c, -1.5, 86, 3, 9, 1.5, 'rgba(230,238,248,.45)');
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function ipCamera(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Đế xoay
    sh(c, 14, 7, () => fillRR(c, -72, 62, 144, 36, 18, grad(c, -72, 62, 72, 98, [[0, lt(body, 0.14)], [1, dk(body, 0.25)]]), OUT, 2.4));
    // Cổ nối
    fillRR(c, -30, 28, 60, 44, 14, grad(c, -30, 28, 30, 72, [[0, dk(body, 0.1)], [1, dk(body, 0.3)]]), OUT, 2.2);
    // Đầu camera
    sh(c, 18, 9, () => fillRR(c, -90, -86, 180, 126, 54, grad(c, -90, -86, 90, 40, [[0, lt(body, 0.22)], [0.55, body], [1, dk(body, 0.24)]]), OUT, 2.5));
    fillRR(c, -76, -74, 60, 14, 7, 'rgba(255,255,255,.22)');
    // Cụm ống kính
    circle(c, 0, -24, 42, grad(c, -42, -66, 42, 18, [[0, '#39475a'], [1, '#121924']]), OUT, 2.5);
    circle(c, 0, -24, 33, '#0a1119', 'rgba(255,255,255,.22)', 2);
    circle(c, 0, -24, 23, rad(c, -8, -32, 2, 26, [[0, '#9fe2ff'], [0.5, '#25557c'], [1, '#0a1420']]), 'rgba(120,220,255,.6)', 1.7);
    circle(c, -8, -32, 5.5, 'rgba(255,255,255,.6)');
    // Đèn hồng ngoại + trạng thái
    [[-54, -58], [54, -58], [-58, 6], [58, 6]].forEach((d) => circle(c, d[0], d[1], 4, 'rgba(30,36,48,.7)', 'rgba(255,255,255,.2)', 1.1));
    led(c, 55, -34, 4, p, '#7ef2c0', 'rgba(20,28,38,.8)');
    grille(c, -24, 34, 48, 14, 6, 2, 'rgba(30,42,58,.28)', 1.7);
    txt(c, 'HOMEEYE', 0, 86, { size: 8, weight: 900, color: 'rgba(30,42,58,.5)' });
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function refrigerator(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Chân
    fillRR(c, -72, 112, 28, 12, 4, '#2c3440');
    fillRR(c, 44, 112, 28, 12, 4, '#2c3440');
    sh(c, 20, 9, () => fillRR(c, -90, -116, 180, 232, 24, grad(c, -90, -116, 90, 116, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.2)]]), OUT, 2.6));
    // Cửa trên & cửa dưới
    fillRR(c, -82, -108, 164, 112, 18, grad(c, -82, -108, 82, 4, [[0, lt(body, 0.28)], [1, lt(body, 0.04)]]), 'rgba(40,54,70,.35)', 1.6);
    fillRR(c, -82, 8, 164, 100, 18, grad(c, -82, 8, 82, 108, [[0, dk(body, 0.04)], [1, dk(body, 0.18)]]), 'rgba(40,54,70,.35)', 1.6);
    // Tay nắm
    sh(c, 6, 3, () => {
      fillRR(c, 58, -84, 10, 54, 5, grad(c, 58, -84, 68, -30, [[0, '#ffffff'], [0.5, '#c2ccd6'], [1, '#8794a4']]), 'rgba(30,42,56,.45)', 1.4);
      fillRR(c, 58, 28, 10, 54, 5, grad(c, 58, 28, 68, 82, [[0, '#ffffff'], [0.5, '#c2ccd6'], [1, '#8794a4']]), 'rgba(30,42,56,.45)', 1.4);
    });
    // Màn nhiệt độ + đèn
    fillRR(c, -64, -86, 46, 26, 8, grad(c, -64, -86, -18, -60, [[0, '#0d1a24'], [1, '#1b3547']]), 'rgba(255,255,255,.18)', 1.3);
    txt(c, p > 0.03 ? '4°C' : '--', -41, -69, { size: 10, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#3e5366' });
    led(c, -58, -46, 2.8, p, '#63cfe8', 'rgba(30,42,58,.4)');
    // Nhãn & nam châm
    txt(c, 'FROSTMATE', -36, 64, { size: 9, weight: 900, color: 'rgba(30,42,58,.5)' });
    circle(c, -58, 40, 9, '#ff8a6b', 'rgba(255,255,255,.4)', 1.4);
    circle(c, -58, 40, 4, 'rgba(255,255,255,.5)');
    fillRR(c, -24, 34, 30, 22, 5, '#ffd166', 'rgba(60,40,10,.3)', 1.2);
    txt(c, 'SALE', -9, 46, { size: 6.5, weight: 900, color: '#6a4a12' });
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function riceCooker(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Đế
    sh(c, 16, 8, () => fillRR(c, -88, 50, 176, 28, 14, grad(c, -88, 50, 88, 78, [[0, '#3a4352'], [1, '#1d242f']]), OUT, 2.2));
    // Nồi
    sh(c, 20, 9, () => fillRR(c, -104, -54, 208, 114, 44, grad(c, -104, -54, 104, 60, [[0, lt(body, 0.25)], [0.5, body], [1, dk(body, 0.24)]]), OUT, 2.5));
    fillRR(c, -92, 30, 184, 12, 6, 'rgba(255,255,255,.18)');
    // Nắp
    sh(c, 14, 6, () => {
      c.beginPath();
      c.moveTo(-96, -38);
      c.quadraticCurveTo(-88, -88, 0, -92);
      c.quadraticCurveTo(88, -88, 96, -38);
      c.quadraticCurveTo(0, -22, -96, -38);
      c.closePath();
      c.fillStyle = grad(c, -96, -92, 96, -26, [[0, lt(body, 0.38)], [0.5, dk(body, 0.1)], [1, dk(body, 0.3)]]);
      c.fill();
      c.strokeStyle = OUT;
      c.lineWidth = 2.5;
      c.stroke();
    });
    fillRR(c, -70, -84, 140, 10, 5, 'rgba(255,255,255,.2)');
    fillRR(c, -14, -90, 28, 12, 6, '#3a4350', OUT, 1.5);
    // Bảng điều khiển trước
    fillRR(c, -78, -14, 156, 44, 16, grad(c, -78, -14, 78, 30, [[0, '#111b26'], [1, '#223346']]), 'rgba(255,255,255,.16)', 1.5);
    txt(c, p > 0.03 ? 'RICE · 38p' : '--:--', -36, 12, { size: 12, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#43566a' });
    [[40, '#ffd166'], [56, '#7ef2c0'], [72, '#ff8a6b']].forEach((b) => circle(c, b[0], 7, 6, b[1], 'rgba(10,16,24,.5)', 1.3));
    for (let i = 0; i < 4; i++) fillRR(c, -68, 36 + i * 3, 136, 1.5, 0.8, 'rgba(30,42,58,.26)');
    txt(c, 'RICEMATE', -56, 52, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.42)' });
    miniPower(c, g.power.x, g.power.y, p, '#e06d4f');
  }

  /* ============================================================
     LV.8 — MÁY GIẶT · LÒ VI SÓNG · ROBOT HÚT BỤI · NỒI CHIÊN KHÔNG DẦU
     ============================================================ */

  function washingMachine(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 20, 9, () => fillRR(c, -104, -112, 208, 224, 26, grad(c, -104, -112, 104, 112, [[0, lt(body, 0.18)], [0.55, body], [1, dk(body, 0.22)]]), OUT, 2.6));
    // Bảng điều khiển trên
    fillRR(c, -92, -102, 184, 40, 14, grad(c, -92, -102, 92, -62, [[0, 'rgba(20,30,44,.16)'], [1, 'rgba(20,30,44,.08)']]), 'rgba(30,42,58,.28)', 1.5);
    fillRR(c, -84, -94, 54, 24, 8, '#0e1822', 'rgba(255,255,255,.16)', 1.2);
    txt(c, 'COTTON', -57, -81, { size: 7.5, weight: 900, color: '#8fd8ff' });
    fillRR(c, 26, -95, 56, 26, 8, grad(c, 26, -95, 82, -69, [[0, '#0d1924'], [1, '#1b3448']]), 'rgba(255,255,255,.18)', 1.3);
    txt(c, p > 0.03 ? '1:24' : '--:--', 54, -79, { size: 10, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#40566b' });
    // Núm xoay
    circle(c, -22, -82, 14, grad(c, -36, -96, -8, -68, [[0, '#f4f7fb'], [1, '#9eaab8']]), 'rgba(30,42,58,.4)', 1.5);
    fillRR(c, -24, -95, 4, 9, 2, '#ffd166');
    // Cửa lồng giặt
    circle(c, 0, 22, 68, grad(c, -68, -46, 68, 90, [[0, '#ffffff'], [0.4, '#8b98a8'], [1, '#3e4959']]), OUT, 2.6);
    circle(c, 0, 22, 57, '#1a2432', 'rgba(255,255,255,.25)', 2);
    const glassG = rad(c, -12, 8, 4, 62, [[0, p > 0.03 ? 'rgba(140,220,255,.65)' : 'rgba(120,150,180,.32)'], [0.55, p > 0.03 ? 'rgba(40,110,160,.62)' : 'rgba(40,56,76,.6)'], [1, 'rgba(10,16,26,.9)']]);
    circle(c, 0, 22, 48, glassG, 'rgba(140,225,255,.35)', 1.6);
    if (p > 0.03) {
      c.save();
      c.strokeStyle = 'rgba(255,255,255,.42)';
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(-8, 28, 12 + i * 9, Math.PI * 0.1, Math.PI * 0.75);
        c.stroke();
      }
      c.restore();
    }
    ellipse(c, 0, 22, 38, 10, 'rgba(255,255,255,.1)');
    // Tay nắm cửa
    fillRR(c, 52, 12, 12, 36, 6, grad(c, 52, 12, 64, 48, [[0, '#f4f7fb'], [1, '#8794a4']]), 'rgba(30,42,58,.35)', 1.3);
    // Chân máy
    fillRR(c, -84, 108, 34, 8, 4, '#2a3340');
    fillRR(c, 50, 108, 34, 8, 4, '#2a3340');
    txt(c, 'AQUASPIN', 0, 78, { size: 8.5, weight: 900, color: 'rgba(30,42,58,.45)' });
    miniPower(c, g.power.x, g.power.y, p, '#5a8dee');
  }

  function microwave(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    fillRR(c, -110, 66, 36, 10, 4, '#1f2732');
    fillRR(c, 74, 66, 36, 10, 4, '#1f2732');
    sh(c, 20, 9, () => fillRR(c, -134, -76, 268, 148, 20, grad(c, -134, -76, 134, 72, [[0, lt(body, 0.3)], [0.5, body], [1, dk(body, 0.25)]]), OUT, 2.6));
    // Cửa lò + kính
    fillRR(c, -124, -64, 170, 118, 16, grad(c, -124, -64, 46, 54, [[0, '#3b4553'], [1, '#202734']]), OUT, 2.2);
    fillRR(c, -114, -54, 150, 98, 11, '#0c1219', 'rgba(255,255,255,.16)', 1.5);
    const inG = grad(c, -114, -54, 36, 44, [[0, p > 0.03 ? 'rgba(255,190,90,.55)' : '#141c26'], [1, p > 0.03 ? 'rgba(255,128,70,.4)' : '#0c1219']]);
    fillRR(c, -110, -50, 142, 90, 9, inG);
    if (p > 0.03) {
      // Đĩa quay & hơi nóng
      ellipse(c, -40, 28, 46, 10, 'rgba(255,255,255,.16)');
      c.save();
      c.strokeStyle = 'rgba(255,240,200,.4)';
      c.lineWidth = 2;
      c.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(-68 + i * 28, 8);
        c.quadraticCurveTo(-76 + i * 28, -8, -66 + i * 28, -22);
        c.stroke();
      }
      c.restore();
    }
    // Tay nắm cửa
    sh(c, 8, 4, () => fillRR(c, 30, -46, 12, 82, 6, grad(c, 30, -46, 42, 36, [[0, '#ffffff'], [0.5, '#c5ced8'], [1, '#8592a2']]), 'rgba(30,42,58,.4)', 1.4));
    // Bảng điều khiển phải
    fillRR(c, 54, -62, 68, 116, 12, grad(c, 54, -62, 122, 54, [[0, 'rgba(12,18,26,.86)'], [1, 'rgba(30,42,58,.86)']]), 'rgba(255,255,255,.16)', 1.4);
    fillRR(c, 64, -52, 48, 27, 6, '#081018', 'rgba(255,255,255,.16)', 1.1);
    txt(c, p > 0.03 ? '0:30' : '--:--', 88, -36, { size: 9.5, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#3e5266' });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
      const active = r === 0 && i === 1 && p > 0.03;
      fillRR(c, 64 + i * 16, -14 + r * 18, 12, 12, 4, active ? '#ffd166' : 'rgba(255,255,255,.12)', 'rgba(255,255,255,.14)', 0.8);
    }
    circle(c, 88, 48, 9, grad(c, 79, 39, 97, 57, [[0, '#e5ebf1'], [1, '#7f8c9b']]), 'rgba(20,26,36,.5)', 1.4);
    txt(c, 'QUICKWAVE', -32, 62, { size: 8.5, weight: 900, color: 'rgba(30,42,58,.55)' });
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function robotVacuum(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    ellipse(c, 0, 78, 100, 14, 'rgba(16,12,8,.25)');
    // Bumper + thân đĩa
    sh(c, 20, 9, () => {
      c.beginPath();
      c.ellipse(0, 6, 114, 78, 0, 0, Math.PI * 2);
      c.fillStyle = dk(body, 0.28);
      c.fill();
    });
    c.save();
    c.beginPath();
    c.ellipse(0, 2, 112, 74, 0, 0, Math.PI * 2);
    c.fillStyle = grad(c, -112, -72, 112, 76, [[0, lt(body, 0.22)], [0.55, body], [1, dk(body, 0.3)]]);
    c.fill();
    c.strokeStyle = OUT;
    c.lineWidth = 2.6;
    c.stroke();
    c.restore();
    // Nắp trên
    c.save();
    c.beginPath();
    c.ellipse(0, -4, 92, 56, 0, 0, Math.PI * 2);
    c.fillStyle = grad(c, -92, -60, 92, 52, [[0, lt(body, 0.3)], [1, dk(body, 0.12)]]);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.16)';
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();
    // Cảm biến lidar
    sh(c, 10, 4, () => {
      circle(c, 0, -40, 26, grad(c, -26, -66, 26, -14, [[0, '#4a5669'], [1, '#1b222d']]), 'rgba(255,255,255,.2)', 1.6);
    });
    circle(c, 0, -40, 16, '#0d131c', p > 0.03 ? 'rgba(126,242,192,.7)' : 'rgba(255,255,255,.14)', 1.8);
    c.save();
    if (p > 0.03) { c.shadowColor = '#7ef2c0'; c.shadowBlur = 10; }
    circle(c, 0, -40, 7, p > 0.03 ? '#7ef2c0' : '#26303d');
    c.restore();
    // Cảm biến / nút bấm / logo
    led(c, -66, 8, 3.4, p, '#63cfe8', 'rgba(255,255,255,.16)');
    fillRR(c, 46, -6, 34, 10, 5, 'rgba(255,255,255,.12)', 'rgba(255,255,255,.16)', 1);
    fillRR(c, 52, -3, 8, 4, 2, 'rgba(255,255,255,.3)');
    txt(c, 'DUSTBOT', -72, 44, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.42)' });
    // Chổi quét bên
    line(c, -105, 14, -118, 26, 'rgba(30,38,50,.8)', 3, 'round');
    line(c, -105, 20, -114, 34, 'rgba(30,38,50,.8)', 3, 'round');
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  function airFryer(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 20, 9, () => fillRR(c, -90, -104, 180, 208, 40, grad(c, -90, -104, 90, 104, [[0, lt(body, 0.22)], [0.55, body], [1, dk(body, 0.3)]]), OUT, 2.6));
    // Bảng điều khiển trên
    fillRR(c, -74, -94, 148, 46, 18, grad(c, -74, -94, 74, -48, [[0, '#0c141d'], [1, '#1d2c3c']]), 'rgba(255,255,255,.16)', 1.5);
    txt(c, p > 0.03 ? '180°C' : '--°C', -26, -70, { size: 13, weight: 900, color: p > 0.03 ? '#ffd166' : '#3e5266' });
    txt(c, p > 0.03 ? '12:00' : '--:--', -24, -56, { size: 8, weight: 800, color: 'rgba(255,255,255,.55)' });
    led(c, 44, -80, 3.2, p, '#ffb347', 'rgba(255,255,255,.15)');
    // Ngăn kéo
    fillRR(c, -80, 2, 160, 88, 24, grad(c, -80, 2, 80, 90, [[0, 'rgba(255,255,255,.1)'], [1, 'rgba(0,0,0,.18)']]), 'rgba(255,255,255,.16)', 1.8);
    fillRR(c, -34, 26, 68, 24, 12, grad(c, -34, 26, 34, 50, [[0, '#e8edf3'], [0.5, '#aab5c2'], [1, '#7b8796']]), 'rgba(20,26,36,.45)', 1.8);
    fillRR(c, -24, 31, 48, 4, 2, 'rgba(255,255,255,.4)');
    grille(c, -66, 60, 132, 20, 12, 2, 'rgba(255,255,255,.12)', 1.8);
    txt(c, 'AIRCRISP', 0, -32, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.5)' });
    for (let i = 0; i < 4; i++) fillRR(c, -72, 54 + i * 0, 0, 0, 0, 'rgba(0,0,0,0)');
    miniPower(c, g.power.x, g.power.y, p, '#ffb347');
  }

  /* ============================================================
     LV.9 — ẤM SIÊU TỐC · MÁY XAY · QUẠT THÔNG MINH · MÁY LẠNH · MÁY HÚT BỤI CẦM TAY
     ============================================================ */

  function kettle(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Vòi rót bên trái
    poly(c, [[-78, -38], [-108, -52], [-104, -14], [-80, -4]], grad(c, -108, -52, -78, -4, [[0, lt(body, 0.18)], [1, dk(body, 0.2)]]), OUT, 2.4);
    // Quai cầm bên phải
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = OUT;
    c.lineWidth = 24;
    c.beginPath();
    c.moveTo(70, -48);
    c.bezierCurveTo(108, -40, 108, 36, 68, 50);
    c.stroke();
    c.strokeStyle = grad(c, 70, -48, 104, 50, [[0, dk(body, 0.3)], [0.5, dk(body, 0.12)], [1, dk(body, 0.35)]]);
    c.lineWidth = 15;
    c.beginPath();
    c.moveTo(70, -48);
    c.bezierCurveTo(108, -40, 108, 36, 68, 50);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.2)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(74, -44);
    c.bezierCurveTo(102, -36, 102, 30, 72, 44);
    c.stroke();
    c.restore();
    // Đế điện
    sh(c, 14, 7, () => fillRR(c, -86, 56, 172, 38, 16, grad(c, -86, 56, 86, 94, [[0, '#46505f'], [1, '#1c232d']]), OUT, 2.4));
    // Thân ấm
    sh(c, 20, 9, () => fillRR(c, -84, -66, 168, 128, 44, grad(c, -84, -66, 84, 62, [[0, lt(body, 0.35)], [0.45, body], [1, dk(body, 0.3)]]), OUT, 2.6));
    fillRR(c, -68, -54, 22, 90, 11, 'rgba(255,255,255,.22)');
    // Dải mực nước & đèn nhiệt
    fillRR(c, 42, -38, 8, 76, 4, 'rgba(12,20,30,.35)', 'rgba(255,255,255,.25)', 1.1);
    fillRR(c, 44, 10, 4, 26, 2, p > 0.03 ? '#ff8a6b' : 'rgba(255,130,100,.2)');
    // Nắp & nút nguồn
    sh(c, 12, 5, () => fillRR(c, -62, -88, 124, 30, 15, grad(c, -62, -88, 62, -58, [[0, lt(body, 0.4)], [1, dk(body, 0.18)]]), OUT, 2.2));
    fillRR(c, -44, -82, 88, 8, 4, 'rgba(255,255,255,.22)');
    led(c, -68, 74, 3.2, p, '#63cfe8', 'rgba(14,22,30,.7)');
    txt(c, 'SWIFTBOIL', 26, 78, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.62)' });
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function blender(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Cối thủy tinh
    sh(c, 14, 6, () => {
      poly(c, [[-62, -98], [62, -98], [48, 42], [-48, 42]], grad(c, -62, -98, 62, 42, [[0, 'rgba(228,246,255,.34)'], [0.5, 'rgba(160,215,240,.2)'], [1, 'rgba(120,185,220,.3)']]), 'rgba(255,255,255,.55)', 2.2);
    });
    // Nước sinh tố
    poly(c, [[-50, 34], [50, 34], [44, -24], [-44, -24]], grad(c, -44, -24, 44, 34, [[0, p > 0.03 ? 'rgba(255,170,90,.7)' : 'rgba(140,170,190,.25)'], [1, p > 0.03 ? 'rgba(230,90,80,.72)' : 'rgba(100,130,150,.22)']]));
    ellipse(c, 0, -24, 44, 7, p > 0.03 ? 'rgba(255,210,160,.55)' : 'rgba(180,210,230,.25)');
    // Lưỡi dao
    c.save();
    c.translate(0, 30);
    c.strokeStyle = '#dbe4ee';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.rotate(p * 0.8);
    line(c, -18, -4, 18, 4, '#e8eff6', 3, 'round');
    line(c, -10, 5, 12, -5, '#a9b7c8', 2.4, 'round');
    c.restore();
    // Vạch chia & quai
    for (let i = 0; i < 4; i++) line(c, -52 + i * 3, -70 + i * 18, -38 + i * 2, -70 + i * 18, 'rgba(255,255,255,.4)', 1.6, 'round');
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(56, -62);
    c.quadraticCurveTo(86, -34, 52, 6);
    c.stroke();
    c.restore();
    // Nắp cối
    sh(c, 10, 5, () => fillRR(c, -66, -108, 132, 22, 10, grad(c, -66, -108, 66, -86, [[0, lt(body, 0.3)], [1, dk(body, 0.2)]]), OUT, 2.2));
    fillRR(c, -20, -104, 40, 8, 4, 'rgba(255,255,255,.24)');
    // Đế motor
    sh(c, 20, 9, () => fillRR(c, -84, 36, 168, 78, 24, grad(c, -84, 36, 84, 114, [[0, lt(body, 0.2)], [0.5, body], [1, dk(body, 0.3)]]), OUT, 2.6));
    fillRR(c, -64, 42, 128, 8, 4, 'rgba(255,255,255,.16)');
    txt(c, 'BLENDPRO', -54, 66, { size: 9, weight: 900, color: 'rgba(255,255,255,.62)' });
    for (let i = 0; i < 3; i++) led(c, -50 + i * 13, 82, 2.8, p, i === 0 ? '#ffd166' : '#7ef2c0', 'rgba(12,20,30,.65)');
    circle(c, 48, 78, 17, grad(c, 31, 61, 65, 95, [[0, '#eef3f8'], [1, '#8d9aa9']]), 'rgba(20,28,40,.45)', 1.6);
    line(c, 48, 68, 54, 78, '#3a4656', 3, 'round');
    miniPower(c, g.power.x, g.power.y, p, '#ffe08a');
  }

  function smartFan(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Đế quạt
    ellipse(c, 0, 104, 84, 16, 'rgba(20,16,10,.2)');
    sh(c, 14, 7, () => {
      c.save();
      c.beginPath();
      c.ellipse(0, 96, 76, 20, 0, 0, Math.PI * 2);
      c.fillStyle = grad(c, -76, 76, 76, 116, [[0, lt(body, 0.16)], [0.6, dk(body, 0.14)], [1, dk(body, 0.34)]]);
      c.fill();
      c.strokeStyle = OUT;
      c.lineWidth = 2.4;
      c.stroke();
      c.restore();
    });
    // Trụ đứng
    fillRR(c, -8, 34, 16, 58, 7, grad(c, -8, 34, 8, 92, [[0, lt(body, 0.12)], [1, dk(body, 0.3)]]), OUT, 2);
    // Hộp điều khiển
    sh(c, 10, 5, () => fillRR(c, -50, 10, 100, 36, 16, grad(c, -50, 10, 50, 46, [[0, lt(body, 0.18)], [1, dk(body, 0.18)]]), OUT, 2.2));
    fillRR(c, -38, 18, 36, 14, 7, '#0c1620', 'rgba(255,255,255,.16)', 1.1);
    txt(c, p > 0.03 ? 'SILENT' : 'OFF', -20, 26, { size: 6.5, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#3e5266' });
    for (let i = 0; i < 3; i++) circle(c, 14 + i * 12, 25, 4, i === 0 && p > 0.03 ? '#63cfe8' : 'rgba(30,42,58,.35)');
    // Đầu quạt
    sh(c, 20, 9, () => {
      circle(c, 0, -64, 56, grad(c, -56, -120, 56, -8, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.25)]]), OUT, 2.6);
    });
    circle(c, 0, -64, 48, '#17212e', 'rgba(255,255,255,.16)', 2);
    // Cánh quạt
    c.save();
    c.translate(0, -64);
    c.rotate(p > 0.03 ? 0.5 : 0);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate(i * Math.PI * 2 / 3);
      c.fillStyle = i === 0 ? 'rgba(99,207,232,.55)' : 'rgba(255,255,255,.28)';
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(22, -24, 40, -6);
      c.quadraticCurveTo(24, 10, 0, 0);
      c.fill();
      c.restore();
    }
    c.restore();
    // Lồng bảo vệ
    c.save();
    c.strokeStyle = 'rgba(255,255,255,.2)';
    c.lineWidth = 1.3;
    [18, 30, 42].forEach((r) => { c.beginPath(); c.arc(0, -64, r, 0, Math.PI * 2); c.stroke(); });
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      c.beginPath();
      c.moveTo(Math.cos(a) * 10, -64 + Math.sin(a) * 10);
      c.lineTo(Math.cos(a) * 48, -64 + Math.sin(a) * 48);
      c.stroke();
    }
    c.restore();
    circle(c, 0, -64, 12, grad(c, -12, -76, 12, -52, [[0, '#f0f4f8'], [1, '#8f9cab']]), OUT, 1.8);
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function airConditioner(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 20, 10, () => fillRR(c, -136, -62, 272, 104, 32, grad(c, -136, -62, 136, 42, [[0, lt(body, 0.25)], [0.55, body], [1, dk(body, 0.2)]]), OUT, 2.6));
    fillRR(c, -124, -52, 248, 24, 12, 'rgba(255,255,255,.2)');
    // Màn hình nhiệt độ bên phải
    fillRR(c, 78, -42, 42, 26, 8, grad(c, 78, -42, 120, -16, [[0, '#0c1823'], [1, '#1a3a4c']]), 'rgba(255,255,255,.16)', 1.3);
    txt(c, p > 0.03 ? '26°' : '--', 99, -24, { size: 11, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#3e5366' });
    led(c, 70, -28, 3.2, p, '#63cfe8', 'rgba(30,42,58,.35)');
    // Cửa gió
    fillRR(c, -120, 12, 240, 22, 10, grad(c, -120, 12, 120, 34, [[0, '#0e1620'], [1, '#1c2a3a']]), 'rgba(255,255,255,.14)', 1.4);
    for (let i = 0; i < 17; i++) line(c, -110 + i * 13.4, 15, -106 + i * 13.4, 31, 'rgba(255,255,255,.18)', 2, 'round');
    if (p > 0.03) {
      c.save();
      c.strokeStyle = 'rgba(140,225,255,.5)';
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(-88 + i * 42, 42);
        c.quadraticCurveTo(-80 + i * 42, 52, -88 + i * 42, 61);
        c.stroke();
      }
      c.restore();
    }
    // Họa tiết bông tuyết & nhãn
    txt(c, 'COOLAIR · INVERTER', -114, -14, { size: 9, weight: 900, color: 'rgba(30,42,58,.45)' });
    c.save();
    c.strokeStyle = 'rgba(99,207,232,.55)';
    c.lineWidth = 2;
    c.translate(40, -26);
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI / 3);
      c.beginPath();
      c.moveTo(-8, 0); c.lineTo(8, 0);
      c.stroke();
    }
    c.restore();
    // Nút nguồn dưới cửa gió
    fillRR(c, -24, 28, 48, 18, 9, 'rgba(12,20,30,.45)', 'rgba(255,255,255,.16)', 1.2);
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function vacuumStick(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Đầu hút sàn phía dưới
    sh(c, 14, 7, () => fillRR(c, -94, 64, 174, 32, 15, grad(c, -94, 64, 80, 96, [[0, '#343d4b'], [1, '#161c25']]), OUT, 2.4));
    fillRR(c, -84, 70, 102, 7, 3.5, p > 0.03 ? 'rgba(255,209,102,.75)' : 'rgba(255,255,255,.14)');
    ellipse(c, -62, 92, 24, 7, 'rgba(10,14,20,.5)');
    // Ống nối
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = OUT;
    c.lineWidth = 24;
    c.beginPath();
    c.moveTo(24, -6);
    c.lineTo(-22, 68);
    c.stroke();
    c.strokeStyle = grad(c, 24, -6, -22, 68, [[0, dk(body, 0.1)], [1, lt(body, 0.16)]]);
    c.lineWidth = 17;
    c.beginPath();
    c.moveTo(24, -6);
    c.lineTo(-22, 68);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.25)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(19, -4);
    c.lineTo(-26, 68);
    c.stroke();
    c.restore();
    // Ngăn chứa bụi trong
    fillRR(c, -84, -102, 72, 88, 24, grad(c, -84, -102, -12, -14, [[0, 'rgba(230,246,255,.32)'], [1, 'rgba(130,195,225,.2)']]), 'rgba(255,255,255,.5)', 2);
    ellipse(c, -48, -34, 22, 12, 'rgba(120,92,64,.5)');
    for (let i = 0; i < 3; i++) circle(c, -58 + i * 9, -44 - (i % 2) * 5, 3.5, 'rgba(140,110,80,.6)');
    // Cụm motor cầm tay
    sh(c, 18, 9, () => fillRR(c, 0, -110, 92, 102, 28, grad(c, 0, -110, 92, -8, [[0, lt(body, 0.24)], [0.55, body], [1, dk(body, 0.28)]]), OUT, 2.6));
    fillRR(c, 10, -100, 72, 16, 8, 'rgba(255,255,255,.16)');
    grille(c, 16, -74, 60, 34, 8, 3, 'rgba(20,24,32,.38)', 2.2);
    txt(c, 'WINDSTICK', 46, -26, { size: 8, weight: 900, color: 'rgba(255,255,255,.65)' });
    for (let i = 0; i < 3; i++) led(c, 26 + i * 13, -12, 3, p, i === 0 ? '#ffe08a' : '#7ef2c0', 'rgba(20,26,34,.6)');
    fillRR(c, 36, -60, 44, 10, 5, 'rgba(20,26,36,.5)', 'rgba(255,255,255,.16)', 1.1);
    miniPower(c, g.power.x, g.power.y, p, '#ffe08a');
  }

  /* ============================================================
     LV.10 — BẢNG VẼ · BỘ ĐÀM · ĐIỆN THOẠI BÀN · GPS
     ============================================================ */

  function graphicsTablet(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 20, 9, () => fillRR(c, -132, -82, 264, 164, 20, grad(c, -132, -82, 132, 82, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.3)]]), OUT, 2.6));
    // Vùng vẽ
    fillRR(c, -96, -68, 180, 136, 10, grad(c, -96, -68, 84, 68, [[0, p > 0.03 ? '#16283b' : '#10161f'], [1, p > 0.03 ? '#1f425a' : '#141c26']]), 'rgba(255,255,255,.16)', 1.6);
    if (p > 0.03) {
      c.save();
      c.strokeStyle = 'rgba(126,242,192,.5)';
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-70, 26);
      c.bezierCurveTo(-40, -46, 4, 44, 34, -20);
      c.bezierCurveTo(46, -42, 62, -30, 68, -10);
      c.stroke();
      c.restore();
      circle(c, 68, -10, 5, '#ffd166', 'rgba(255,255,255,.5)', 1.2);
    }
    c.save();
    c.strokeStyle = 'rgba(255,255,255,.06)';
    c.lineWidth = 1;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-96 + i * 30, -68); c.lineTo(-96 + i * 30, 68); c.stroke(); }
    for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-96, -68 + i * 27.2); c.lineTo(84, -68 + i * 27.2); c.stroke(); }
    c.restore();
    // Phím tắt bên trái
    for (let i = 0; i < 5; i++) {
      fillRR(c, -124, -56 + i * 24, 16, 16, 5, i === 0 && p > 0.03 ? 'rgba(126,242,192,.7)' : 'rgba(255,255,255,.14)', 'rgba(255,255,255,.16)', 1);
    }
    // Bút cảm ứng đặt cạnh
    c.save();
    c.translate(106, 10);
    c.rotate(0.16);
    sh(c, 6, 3, () => {
      fillRR(c, -5, -42, 10, 72, 5, grad(c, -5, -42, 5, 30, [[0, '#e8eef5'], [1, '#7f8c9c']]), 'rgba(20,28,40,.5)', 1.4);
      poly(c, [[-5, 30], [5, 30], [0, 44]], '#ffd166', 'rgba(40,30,10,.4)', 1.2);
    });
    c.restore();
    fillRR(c, 94, -58, 26, 8, 4, 'rgba(126,242,192,.45)');
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  function walkieTalkie(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Ăng-ten
    sh(c, 8, 4, () => {
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = '#161c26';
      c.lineWidth = 14;
      c.beginPath(); c.moveTo(36, -98); c.lineTo(46, -124); c.stroke();
      c.strokeStyle = grad(c, 36, -98, 46, -124, [[0, '#3a4354'], [1, '#12161e']]);
      c.lineWidth = 9;
      c.beginPath(); c.moveTo(36, -98); c.lineTo(46, -124); c.stroke();
      c.restore();
    });
    // Núm xoay
    circle(c, -34, -98, 12, grad(c, -46, -110, -22, -86, [[0, '#3d4858'], [1, '#161c26']]), OUT, 2);
    line(c, -34, -108, -34, -92, 'rgba(255,255,255,.25)', 2.4, 'round');
    // Thân máy
    sh(c, 20, 9, () => fillRR(c, -62, -108, 124, 216, 28, grad(c, -62, -108, 62, 108, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.34)]]), OUT, 2.6));
    fillRR(c, -50, -96, 100, 184, 20, 'rgba(255,255,255,.05)', 'rgba(255,255,255,.1)', 1.2);
    // Loa grille
    fillRR(c, -44, -80, 88, 62, 16, grad(c, -44, -80, 44, -18, [[0, '#1a222d'], [1, '#0b1017']]), 'rgba(255,255,255,.14)', 1.4);
    grille(c, -34, -72, 68, 46, 8, 5, 'rgba(255,255,255,.16)', 2.2);
    // Màn hình LCD
    fillRR(c, -40, -8, 80, 34, 8, grad(c, -40, -8, 40, 26, [[0, '#0b1f18'], [1, '#184234']]), 'rgba(255,255,255,.16)', 1.3);
    txt(c, p > 0.03 ? 'CH 03' : 'OFF', -22, 11, { size: 10, weight: 900, color: p > 0.03 ? '#9ff5cf' : '#2c5346' });
    c.save();
    c.fillStyle = 'rgba(159,245,207,.65)';
    for (let i = 0; i < 4; i++) c.fillRect(14 + i * 4, 16 - i * 4, 3, 4 + i * 4);
    c.restore();
    // Phím chức năng
    [[-30, 38, '#ffd166'], [0, 38, '#ffd166'], [30, 38, '#ff8a6b']].forEach((b, i) => {
      fillRR(c, b[0] - 12, b[1] - 6, 24, 12, 6, i === 2 ? 'rgba(255,138,107,.75)' : 'rgba(255,255,255,.16)', 'rgba(255,255,255,.2)', 1.1);
    });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
      fillRR(c, -38 + i * 28, 56 + r * 14, 22, 10, 5, 'rgba(255,255,255,.13)', 'rgba(255,255,255,.15)', 1);
    }
    // Nút PTT bên hông
    sh(c, 6, 3, () => fillRR(c, -72, -44, 12, 62, 6, grad(c, -72, -44, -60, 18, [[0, '#5a6679'], [1, '#252d3a']]), OUT, 2));
    txt(c, 'TALKLINK', 0, -90, { size: 7.5, weight: 900, color: 'rgba(255,255,255,.45)' });
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function dectPhone(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 20, 9, () => fillRR(c, -118, -78, 236, 156, 26, grad(c, -118, -78, 118, 78, [[0, lt(body, 0.22)], [0.55, body], [1, dk(body, 0.22)]]), OUT, 2.6));
    // Đế & ống nghe bên trái
    fillRR(c, -112, -70, 82, 140, 28, 'rgba(30,42,58,.14)');
    sh(c, 14, 7, () => fillRR(c, -104, -68, 70, 136, 30, grad(c, -104, -68, -34, 68, [[0, lt(body, 0.34)], [0.5, dk(body, 0.08)], [1, dk(body, 0.3)]]), OUT, 2.4));
    ellipse(c, -69, -40, 24, 18, 'rgba(20,30,42,.72)');
    grille(c, -82, -50, 26, 20, 4, 3, 'rgba(255,255,255,.2)', 1.8);
    ellipse(c, -69, 42, 24, 18, 'rgba(20,30,42,.72)');
    grille(c, -82, 32, 26, 20, 4, 3, 'rgba(255,255,255,.2)', 1.8);
    fillRR(c, -74, -10, 10, 26, 5, 'rgba(255,255,255,.24)');
    // Màn hình
    fillRR(c, 0, -68, 94, 46, 10, grad(c, 0, -68, 94, -22, [[0, '#0c1823'], [1, '#1a384c']]), 'rgba(255,255,255,.16)', 1.4);
    txt(c, p > 0.03 ? '09:41' : '--:--', 20, -48, { size: 13, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#3e5366' });
    txt(c, p > 0.03 ? 'DESKLINE' : 'NO LINK', 20, -32, { size: 7, weight: 800, color: 'rgba(180,230,250,.6)' });
    led(c, 84, -60, 2.8, p, '#63cfe8', 'rgba(20,28,38,.7)');
    // Bàn phím số
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) {
      const bx = 22 + i * 26, by = -12 + r * 20;
      fillRR(c, bx - 10, by - 7, 20, 14, 5, r === 3 && i === 1 && p > 0.03 ? '#7ef2c0' : 'rgba(30,42,58,.18)', 'rgba(30,42,58,.25)', 1.1);
    }
    txt(c, 'DESKCALL', 62, 68, { size: 8.5, weight: 900, color: 'rgba(30,42,58,.5)' });
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function gps(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Gá đỡ phía sau
    fillRR(c, -22, 72, 44, 10, 5, '#1c232e');
    sh(c, 20, 9, () => fillRR(c, -116, -78, 232, 156, 26, grad(c, -116, -78, 116, 78, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.3)]]), OUT, 2.6));
    // Màn hình bản đồ
    fillRR(c, -94, -56, 188, 86, 10, '#0b141d', 'rgba(255,255,255,.16)', 1.5);
    glass(c, -92, -54, 184, 82, 9, p, '#14364a', '#1e5a63');
    if (p > 0.03) {
      // Đường đi & mũi tên định vị
      c.save();
      c.strokeStyle = 'rgba(255,255,255,.42)';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-80, 16);
      c.quadraticCurveTo(-40, -2, -10, -28);
      c.stroke();
      c.strokeStyle = '#7ef2c0';
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(-76, 12);
      c.quadraticCurveTo(-40, -4, -12, -28);
      c.stroke();
      c.restore();
      poly(c, [[-8, -36], [2, -20], [-10, -24]], '#ffd166', 'rgba(40,30,10,.5)', 1.2);
      circle(c, 40, 4, 5, '#ff8a6b');
      txt(c, '12 km', 28, 20, { size: 8, weight: 900, color: 'rgba(255,255,255,.72)' });
      txt(c, '← 200m', -76, -36, { size: 8, weight: 800, color: '#ffe6ad' });
    }
    // Nút chức năng hai bên
    fillRR(c, -96, 38, 52, 20, 10, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.16)', 1.2);
    txt(c, 'MAP', -70, 49, { size: 7.5, weight: 900, color: 'rgba(255,255,255,.55)' });
    led(c, -30, 48, 3, p, '#63cfe8', 'rgba(12,20,28,.8)');
    fillRR(c, 44, 38, 52, 20, 10, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.16)', 1.2);
    txt(c, 'TRIP', 70, 49, { size: 7.5, weight: 900, color: 'rgba(255,255,255,.55)' });
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  /* ============================================================
     LV.11 — KÍNH THÔNG MINH · CHUÔNG CỬA · MÁY SẤY TÓC · BÀN CHẢI ĐIỆN · MÁY CẠO RÂU
     ============================================================ */

  function smartGlasses(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Càng kính hai bên
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = OUT;
    c.lineWidth = 17;
    c.beginPath(); c.moveTo(-104, -22); c.lineTo(-128, -8); c.stroke();
    c.beginPath(); c.moveTo(94, -22); c.lineTo(128, -8); c.stroke();
    c.strokeStyle = grad(c, -128, -20, -94, 0, [[0, dk(body, 0.25)], [1, lt(body, 0.1)]]);
    c.lineWidth = 11;
    c.beginPath(); c.moveTo(-104, -22); c.lineTo(-128, -8); c.stroke();
    c.strokeStyle = grad(c, 94, -20, 128, 0, [[0, lt(body, 0.12)], [1, dk(body, 0.28)]]);
    c.lineWidth = 13;
    c.beginPath(); c.moveTo(94, -22); c.lineTo(128, -8); c.stroke();
    c.restore();
    // Gọng kính
    fillRR(c, -16, -22, 32, 10, 5, dk(body, 0.1), OUT, 1.8);
    // Hai tròng kính
    [[-104, 86], [6, 86]].forEach((l, i) => {
      sh(c, 14, 7, () => {
        fillRR(c, l[0], -42, l[1], 68, 22, grad(c, l[0], -42, l[0] + l[1], 26, [[0, '#1d2a3c'], [0.55, '#27425a'], [1, '#12202e']]), OUT, 2.5);
      });
      fillRR(c, l[0] + 8, -34, l[1] - 16, 50, 16, grad(c, l[0] + 8, -34, l[0] + l[1] - 8, 16, [[0, p > 0.03 ? 'rgba(126,242,192,.28)' : 'rgba(120,150,180,.12)'], [0.6, 'rgba(30,60,90,.2)'], [1, 'rgba(8,14,22,.4)']]), 'rgba(255,255,255,.16)', 1.2);
      c.save();
      c.fillStyle = 'rgba(255,255,255,.16)';
      c.beginPath();
      c.moveTo(l[0] + 16, -30); c.lineTo(l[0] + 32, -30); c.lineTo(l[0] + 14, 8); c.lineTo(l[0] + 4, 8);
      c.closePath();
      c.fill();
      c.restore();
      if (i === 1) {
        // Màn hình siêu nhỏ góc phải
        c.save();
        c.globalAlpha = p > 0.03 ? 0.85 : 0.2;
        fillRR(c, l[0] + 48, -28, 24, 12, 4, 'rgba(126,242,192,.7)');
        txt(c, '09:41', l[0] + 60, -21, { size: 6.5, weight: 900, color: '#0a1a16' });
        c.restore();
      }
    });
    // Cụm camera trên càng phải
    circle(c, 112, -14, 6, '#0c141e', 'rgba(126,242,192,.65)', 1.4);
    circle(c, 110.5, -15.5, 2.2, 'rgba(160,235,255,.8)');
    led(c, 104, -14, 2.2, p, '#7ef2c0', 'rgba(12,20,28,.7)');
    // Cảm biến/đệm mũi
    fillRR(c, -38, -34, 10, 12, 4, 'rgba(20,28,38,.8)', 'rgba(255,255,255,.16)', 1);
    fillRR(c, 28, -34, 10, 12, 4, 'rgba(20,28,38,.8)', 'rgba(255,255,255,.16)', 1);
    miniPower(c, g.power.x, g.power.y, p, g.accent);
  }

  function doorbell(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    sh(c, 20, 9, () => fillRR(c, -70, -108, 140, 216, 44, grad(c, -70, -108, 70, 108, [[0, lt(body, 0.24)], [0.55, body], [1, dk(body, 0.34)]]), OUT, 2.6));
    fillRR(c, -58, -96, 116, 192, 34, 'rgba(255,255,255,.05)', 'rgba(255,255,255,.11)', 1.2);
    // Camera trên
    circle(c, 0, -64, 36, grad(c, -36, -100, 36, -28, [[0, '#46536a'], [1, '#151b25']]), OUT, 2.4);
    circle(c, 0, -64, 27, '#0a1018', 'rgba(255,255,255,.24)', 2);
    circle(c, 0, -64, 18, rad(c, -6, -70, 2, 20, [[0, '#8fd8ff'], [0.5, '#25537a'], [1, '#0a1420']]), 'rgba(126,242,192,.55)', 1.5);
    circle(c, -6, -70, 4.5, 'rgba(255,255,255,.6)');
    // Đèn vòng & cảm biến chuyển động
    led(c, -42, -34, 2.6, p, '#7ef2c0', 'rgba(20,28,38,.8)');
    [[-18, -24], [18, -24], [0, -16]].forEach((d) => circle(c, d[0], d[1], 2.6, 'rgba(20,26,36,.8)', 'rgba(255,255,255,.2)', 0.8));
    // Nút chuông lớn
    const ringGlow = p > 0.03 ? 0.7 : 0.25;
    c.save();
    c.shadowColor = '#63cfe8';
    c.shadowBlur = p > 0.03 ? 16 : 4;
    circle(c, 0, 36, 32, grad(c, -32, 4, 32, 68, [[0, '#2d3b4e'], [1, '#141c28']]), `rgba(99,207,232,${ringGlow})`, 2.6);
    c.restore();
    circle(c, 0, 36, 22, grad(c, 0, 14, 0, 58, [[0, p > 0.03 ? '#a9f0ff' : '#5d7690'], [1, p > 0.03 ? '#3b9ec4' : '#2c3d50']]), 'rgba(255,255,255,.28)', 1.6);
    c.save();
    c.strokeStyle = 'rgba(10,22,34,.68)';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 38, 8, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    c.beginPath();
    c.moveTo(-10, 38); c.quadraticCurveTo(-8, 26, 0, 24); c.quadraticCurveTo(10, 26, 10, 38);
    c.stroke();
    circle(c, 0, 44, 2.6, 'rgba(10,22,34,.68)');
    c.restore();
    grille(c, -22, 70, 44, 12, 6, 2, 'rgba(255,255,255,.14)', 1.7);
    txt(c, 'DOORVIEW', 0, -100, { size: 0.1, weight: 900, color: 'rgba(0,0,0,0)' });
    miniPower(c, g.power.x, g.power.y, p, '#63cfe8');
  }

  function hairDryer(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Tay cầm
    sh(c, 16, 8, () => fillRR(c, -48, 0, 62, 98, 24, grad(c, -48, 0, 14, 98, [[0, lt(body, 0.16)], [0.55, dk(body, 0.1)], [1, dk(body, 0.32)]]), OUT, 2.5));
    fillRR(c, -38, 52, 42, 7, 3.5, 'rgba(255,255,255,.16)');
    // Thân máy thổi
    sh(c, 20, 9, () => {
      fillRR(c, -72, -72, 152, 82, 38, grad(c, -72, -72, 80, 10, [[0, lt(body, 0.28)], [0.5, body], [1, dk(body, 0.28)]]), OUT, 2.6);
    });
    // Đầu thổi gió
    poly(c, [[68, -58], [104, -50], [104, -14], [68, -4]], grad(c, 68, -58, 104, -4, [[0, lt(body, 0.22)], [1, dk(body, 0.3)]]), OUT, 2.4);
    ellipse(c, 102, -32, 6, 19, '#131a24', 'rgba(255,255,255,.2)', 1.6);
    // Lưới hút gió phía sau
    ellipse(c, -58, -32, 12, 30, '#151c26', 'rgba(255,255,255,.18)', 1.6);
    for (let i = 0; i < 4; i++) line(c, -66, -50 + i * 11, -50, -46 + i * 11, 'rgba(255,255,255,.16)', 2, 'round');
    // Dải nhấn & nhãn
    fillRR(c, -46, -58, 76, 8, 4, 'rgba(255,255,255,.2)');
    txt(c, 'AIRSTYLE', 6, -16, { size: 9, weight: 900, color: 'rgba(255,255,255,.65)' });
    circle(c, -26, 32, 6, 'rgba(255,255,255,.16)', 'rgba(255,255,255,.24)', 1.2);
    circle(c, -26, 48, 6, 'rgba(255,255,255,.16)', 'rgba(255,255,255,.24)', 1.2);
    led(c, -36, 86, 3.2, p, '#fff0c2', 'rgba(20,26,36,.65)');
    miniPower(c, g.power.x, g.power.y, p, '#fff0c2');
  }

  function toothbrush(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Đầu bàn chải
    sh(c, 10, 5, () => fillRR(c, -16, -122, 32, 62, 14, grad(c, -16, -122, 16, -60, [[0, '#ffffff'], [0.6, lt(body, 0.35)], [1, body]]), OUT, 2.2));
    for (let i = 0; i < 5; i++) {
      fillRR(c, -11, -116 + i * 7, 8, 4, 2, i % 2 ? '#7ef2c0' : '#ffffff');
      fillRR(c, 3, -116 + i * 7, 8, 4, 2, i % 2 ? '#ffffff' : '#7ef2c0');
    }
    // Cổ nối kim loại
    fillRR(c, -10, -64, 20, 12, 4, grad(c, -10, -64, 10, -52, [[0, '#f2f6fa'], [1, '#8794a3']]), 'rgba(30,42,58,.4)', 1.4);
    // Thân máy
    sh(c, 18, 9, () => fillRR(c, -40, -56, 80, 168, 34, grad(c, -40, -56, 40, 112, [[0, lt(body, 0.3)], [0.5, body], [1, dk(body, 0.28)]]), OUT, 2.5));
    fillRR(c, -30, -46, 60, 22, 10, 'rgba(255,255,255,.22)');
    glass(c, -24, -22, 48, 34, 10, p, '#0c2030', '#154658');
    txt(c, p > 0.03 ? 'CLEAN' : '--', 0, -2, { size: 7.5, weight: 900, color: p > 0.03 ? '#9ff5ff' : '#3e5366' });
    // Nút nguồn / chế độ
    circle(c, 0, 28, 11, grad(c, -11, 17, 11, 39, [[0, '#f4f8fc'], [1, '#93a1b1']]), 'rgba(20,30,44,.4)', 1.5);
    c.save();
    c.strokeStyle = 'rgba(20,32,46,.6)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(0, 29, 4.5, -Math.PI * 0.35, Math.PI * 1.3); c.stroke();
    c.beginPath(); c.moveTo(0, 24.5); c.lineTo(0, 29); c.stroke();
    c.restore();
    for (let i = 0; i < 3; i++) led(c, -16 + i * 16, 56, 2.8, p, i === 0 ? '#7ef2c0' : '#63cfe8', 'rgba(12,22,32,.55)');
    // Vân chống trượt
    for (let i = 0; i < 3; i++) fillRR(c, -26, 68 + i * 7, 52, 2.5, 1.2, 'rgba(10,20,30,.22)');
    // Đế sạc tròn dưới
    c.save();
    c.beginPath();
    c.ellipse(0, 106, 20, 8, 0, 0, Math.PI * 2);
    c.fillStyle = dk(body, 0.2);
    c.fill();
    c.restore();
    miniPower(c, g.power.x, g.power.y, p, '#fff0c2');
  }

  function shaver(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Cụm 3 đầu cạo
    [[-38, -78, 24], [0, -86, 26], [38, -78, 24]].forEach((h, i) => {
      sh(c, 10, 5, () => {
        circle(c, h[0], h[1], h[2], grad(c, h[0] - h[2], h[1] - h[2], h[0] + h[2], h[1] + h[2], [[0, '#8795a8'], [0.5, '#4a5567'], [1, '#1d2530']]), OUT, 2.2);
      });
      circle(c, h[0], h[1], h[2] - 7, '#131b25', 'rgba(255,255,255,.16)', 1.4);
      for (let k = 0; k < 3; k++) {
        c.save();
        c.translate(h[0], h[1]);
        c.rotate(k * Math.PI / 3 + i);
        c.strokeStyle = 'rgba(255,255,255,.24)';
        c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(-(h[2] - 10), 0); c.lineTo(h[2] - 10, 0); c.stroke();
        c.restore();
      }
      if (i === 1 && p > 0.03) { c.save(); c.shadowColor = '#7ef2c0'; c.shadowBlur = 8; circle(c, h[0], h[1], 4, '#7ef2c0'); c.restore(); }
    });
    // Cổ nối
    fillRR(c, -34, -58, 68, 16, 8, grad(c, -34, -58, 34, -42, [[0, '#424d5e'], [1, '#1a212b']]), OUT, 2);
    // Thân máy
    sh(c, 20, 9, () => fillRR(c, -58, -48, 116, 146, 42, grad(c, -58, -48, 58, 98, [[0, lt(body, 0.28)], [0.5, body], [1, dk(body, 0.34)]]), OUT, 2.6));
    fillRR(c, -46, -38, 92, 30, 14, 'rgba(255,255,255,.13)');
    // Vùng tay cầm & vân chống trượt
    fillRR(c, -44, 30, 88, 50, 22, 'rgba(0,0,0,.14)', 'rgba(255,255,255,.1)', 1.2);
    for (let i = 0; i < 4; i++) line(c, -30, 42 + i * 8, 30, 42 + i * 8, 'rgba(255,255,255,.12)', 2, 'round');
    // Đèn pin & logo
    led(c, 0, 8, 3.4, p, '#7ef2c0', 'rgba(12,20,30,.6)');
    txt(c, 'SMOOTHCUT', 0, -20, { size: 8, weight: 900, color: 'rgba(255,255,255,.52)' });
    fillRR(c, -16, 84, 32, 9, 4.5, 'rgba(10,16,24,.5)', 'rgba(255,255,255,.16)', 1.1);
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  /* ============================================================
     LV.12 — HUYẾT ÁP · MASSAGE · CÂN ĐIỆN TỬ · POS · HỦY TÀI LIỆU · MÁY IN 3D
     ============================================================ */

  function bloodPressure(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Vòng bít quấn tay bên phải
    sh(c, 14, 7, () => fillRR(c, 82, -44, 30, 92, 14, grad(c, 82, -44, 112, 48, [[0, '#3d4758'], [1, '#1a202a']]), OUT, 2.4));
    for (let i = 0; i < 5; i++) line(c, 88, -30 + i * 15, 106, -26 + i * 15, 'rgba(255,255,255,.14)', 2, 'round');
    sh(c, 20, 9, () => fillRR(c, -112, -78, 204, 156, 30, grad(c, -112, -78, 92, 78, [[0, lt(body, 0.24)], [0.55, body], [1, dk(body, 0.22)]]), OUT, 2.6));
    // Màn hình lớn
    fillRR(c, -94, -64, 118, 72, 12, '#0b1520', 'rgba(255,255,255,.16)', 1.5);
    glass(c, -90, -60, 110, 64, 9, p, '#123346', '#1a5862');
    if (p > 0.03) {
      txt(c, '120/80', -70, -34, { size: 15, weight: 900, color: '#f4fffb', align: 'left' });
      txt(c, 'PULSE 72', -70, -14, { size: 8, weight: 800, color: 'rgba(230,255,248,.7)', align: 'left' });
      c.save();
      c.strokeStyle = '#ff8a6b';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-26, -28); c.lineTo(-18, -28); c.lineTo(-12, -38); c.lineTo(-5, -16); c.lineTo(2, -28); c.lineTo(12, -28);
      c.stroke();
      c.restore();
    } else {
      txt(c, '--/--', -34, -22, { size: 15, weight: 900, color: '#3e5366' });
    }
    // Các nút bấm
    [[-64, 34, '#e0584a'], [-14, 34, '#ffd166'], [68, -40, '#63cfe8']].forEach((b) => {
      circle(c, b[0], b[1], 14, 'rgba(16,24,34,.72)', 'rgba(255,255,255,.2)', 1.5);
      circle(c, b[0], b[1], 8, p > 0.03 ? b[2] : 'rgba(120,140,160,.28)');
    });
    txt(c, 'START', -64, 56, { size: 7, weight: 900, color: 'rgba(30,42,58,.55)' });
    txt(c, 'MEM', -14, 56, { size: 7, weight: 900, color: 'rgba(30,42,58,.55)' });
    // Dây đo
    c.save();
    c.strokeStyle = '#3b4656';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(44, 48);
    c.quadraticCurveTo(64, 68, 88, 46);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.16)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(44, 47);
    c.quadraticCurveTo(64, 66, 88, 44);
    c.stroke();
    c.restore();
    txt(c, 'CAREPULSE', 52, 60, { size: 8, weight: 900, color: 'rgba(30,42,58,.45)' });
    miniPower(c, g.power.x, g.power.y, p, '#e0584a');
  }

  function massager(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Đầu massage tròn bên phải
    sh(c, 16, 8, () => circle(c, 100, -52, 26, grad(c, 74, -78, 126, -26, [[0, lt(body, 0.3)], [1, dk(body, 0.35)]]), OUT, 2.6));
    circle(c, 100, -52, 18, '#1a222d', 'rgba(255,255,255,.18)', 1.6);
    circle(c, 100, -52, 10, p > 0.03 ? 'rgba(255,209,102,.72)' : 'rgba(120,140,160,.26)');
    // Báng súng
    sh(c, 20, 9, () => fillRR(c, -96, -84, 186, 68, 33, grad(c, -96, -84, 90, -16, [[0, lt(body, 0.24)], [0.5, body], [1, dk(body, 0.32)]]), OUT, 2.6));
    fillRR(c, -82, -74, 150, 10, 5, 'rgba(255,255,255,.16)');
    // Thông gió
    grille(c, -76, -52, 54, 24, 6, 2, 'rgba(10,14,22,.4)', 2);
    txt(c, 'RELAXGUN', -28, -34, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.55)' });
    // Tay cầm
    sh(c, 18, 9, () => fillRR(c, -12, -22, 80, 120, 30, grad(c, -12, -22, 68, 98, [[0, lt(body, 0.18)], [0.5, dk(body, 0.06)], [1, dk(body, 0.34)]]), OUT, 2.6));
    fillRR(c, 8, 30, 42, 46, 18, 'rgba(0,0,0,.18)', 'rgba(255,255,255,.1)', 1.2);
    for (let i = 0; i < 4; i++) line(c, 16, 42 + i * 8, 42, 42 + i * 8, 'rgba(255,255,255,.12)', 2, 'round');
    // Cò điều khiển
    fillRR(c, -8, 8, 16, 26, 7, grad(c, -8, 8, 8, 34, [[0, '#ffd166'], [1, '#c98a2a']]), 'rgba(40,30,10,.4)', 1.4);
    // Đèn pin & đế pin
    led(c, 24, 88, 3.4, p, '#ffd166', 'rgba(12,20,30,.6)');
    fillRR(c, -2, 86, 58, 12, 6, 'rgba(10,16,24,.45)', 'rgba(255,255,255,.12)', 1.1);
    for (let i = 0; i < 3; i++) circle(c, 12 + i * 13, 92, 2.6, p > 0.03 && i < 2 ? '#7ef2c0' : 'rgba(255,255,255,.18)');
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function smartScale(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    ellipse(c, 0, 86, 100, 10, 'rgba(16,12,8,.2)');
    sh(c, 20, 9, () => fillRR(c, -112, -88, 224, 176, 34, grad(c, -112, -88, 112, 88, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.3)]]), OUT, 2.6));
    fillRR(c, -104, -80, 208, 160, 30, grad(c, -104, -80, 104, 80, [[0, 'rgba(255,255,255,.08)'], [1, 'rgba(255,255,255,.02)']]), 'rgba(255,255,255,.16)', 1.5);
    // Điện cực kim loại 4 góc
    [[-62, -44], [62, -44], [-62, 40], [62, 40]].forEach((e) => {
      c.save();
      c.beginPath();
      c.ellipse(e[0], e[1], 28, 18, 0, 0, Math.PI * 2);
      c.fillStyle = grad(c, e[0] - 28, e[1] - 18, e[0] + 28, e[1] + 18, [[0, 'rgba(180,225,245,.24)'], [1, 'rgba(120,170,200,.08)']]);
      c.fill();
      c.strokeStyle = 'rgba(126,242,192,.32)';
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    });
    // Màn hình
    fillRR(c, -42, -36, 84, 30, 10, grad(c, -42, -36, 42, -6, [[0, '#0a151e'], [1, '#16303f']]), 'rgba(255,255,255,.16)', 1.4);
    txt(c, p > 0.03 ? '62.4 kg' : '--.- kg', 0, -19, { size: 12, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#3e5366' });
    if (p > 0.03) {
      txt(c, 'BMI 21.4', 0, 22, { size: 9, weight: 800, color: 'rgba(126,242,192,.7)' });
      c.save();
      c.strokeStyle = 'rgba(126,242,192,.5)';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-30, 46); c.lineTo(-18, 46); c.lineTo(-10, 36); c.lineTo(-2, 52); c.lineTo(6, 46); c.lineTo(18, 46);
      c.stroke();
      c.restore();
    }
    txt(c, 'BODYSCALE', -88, 70, { size: 8, weight: 900, color: 'rgba(255,255,255,.42)' });
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  function cashRegister(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Tờ hóa đơn in ra phía trên
    sh(c, 8, 4, () => {
      fillRR(c, 26, -112, 58, 40, 4, grad(c, 26, -112, 84, -72, [[0, '#ffffff'], [1, '#e6edf4']]), 'rgba(30,40,54,.35)', 1.3);
    });
    for (let i = 0; i < 3; i++) fillRR(c, 34, -104 + i * 7, 38 - i * 8, 2.4, 1.2, 'rgba(60,80,100,.35)');
    txt(c, 'POS', 54, -78, { size: 7, weight: 900, color: 'rgba(40,60,80,.5)' });
    sh(c, 20, 9, () => fillRR(c, -108, -94, 216, 188, 26, grad(c, -108, -94, 108, 94, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.32)]]), OUT, 2.6));
    // Màn hình cảm ứng
    fillRR(c, -84, -82, 168, 110, 16, '#0b131c', 'rgba(255,255,255,.18)', 1.6);
    glass(c, -80, -78, 160, 102, 12, p, '#12354d', '#1d5c6b');
    if (p > 0.03) {
      txt(c, 'POS MATE', -68, -60, { size: 9, weight: 900, color: 'rgba(235,250,255,.8)', align: 'left' });
      // Lưới món hàng
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
        fillRR(c, -70 + i * 35, -44 + r * 32, 29, 24, 6, r === 0 && i === 1 ? 'rgba(255,209,102,.38)' : 'rgba(255,255,255,.1)', 'rgba(255,255,255,.16)', 1);
      }
      txt(c, 'TỔNG 185K', -68, 14, { size: 9.5, weight: 900, color: '#ffe6ad', align: 'left' });
    }
    // Khe quẹt thẻ + tem
    fillRR(c, -96, 44, 72, 16, 7, 'rgba(10,16,24,.62)', 'rgba(255,255,255,.16)', 1.2);
    fillRR(c, -88, 49, 42, 5, 2.5, 'rgba(255,209,102,.5)');
    txt(c, 'POS MATE', -96, 76, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.5)' });
    for (let i = 0; i < 3; i++) circle(c, 12 + i * 15, 56, 6, i === 0 ? 'rgba(126,242,192,.5)' : 'rgba(255,255,255,.15)', 'rgba(255,255,255,.16)', 1);
    miniPower(c, g.power.x, g.power.y, p, '#ffd166');
  }

  function paperShredder(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Tờ giấy đang cắn
    fillRR(c, -6, -116, 46, 34, 3, grad(c, -6, -116, 40, -82, [[0, '#ffffff'], [1, '#e8eef4']]), 'rgba(30,40,54,.35)', 1.2);
    for (let i = 0; i < 3; i++) fillRR(c, 0, -110 + i * 7, 30 - i * 6, 2.4, 1.2, 'rgba(60,80,100,.35)');
    // Thùng chứa
    sh(c, 20, 9, () => fillRR(c, -92, -96, 184, 192, 24, grad(c, -92, -96, 92, 96, [[0, lt(body, 0.16)], [0.55, body], [1, dk(body, 0.32)]]), OUT, 2.6));
    // Cửa sổ xem giấy vụn
    fillRR(c, -66, -30, 132, 78, 14, grad(c, -66, -30, 66, 48, [[0, 'rgba(6,10,16,.62)'], [1, 'rgba(22,32,46,.62)']]), 'rgba(255,255,255,.16)', 1.5);
    c.save();
    c.beginPath();
    c.rect(-60, -24, 120, 66);
    c.clip();
    for (let i = 0; i < 16; i++) {
      fillRR(c, -58 + i * 7.6, 2 + (i % 3) * 4, 4.5, 40, 2, i % 2 ? 'rgba(240,246,252,.7)' : 'rgba(201,216,232,.55)');
    }
    c.restore();
    // Đầu hủy + khe cắn giấy
    sh(c, 14, 7, () => fillRR(c, -104, -100, 208, 44, 16, grad(c, -104, -100, 104, -56, [[0, lt(body, 0.3)], [1, dk(body, 0.16)]]), OUT, 2.4));
    fillRR(c, -12, -92, 58, 9, 4.5, '#0a1018', 'rgba(255,255,255,.2)', 1.2);
    for (let i = 0; i < 3; i++) led(c, -82 + i * 13, -80, 3, p, i === 2 ? '#ff8a6b' : '#7ef2c0', 'rgba(12,20,28,.75)');
    txt(c, 'AUTO', -40, -74, { size: 7, weight: 900, color: 'rgba(255,255,255,.5)' });
    txt(c, 'SHREDSAFE', -64, 68, { size: 8.5, weight: 900, color: 'rgba(255,255,255,.48)' });
    fillRR(c, -76, 78, 152, 8, 4, 'rgba(0,0,0,.2)');
    miniPower(c, g.power.x, g.power.y, p, '#ff8a6b');
  }

  function printer3d(c, power, paint, g) {
    const body = bodyOf(paint, g), p = power === undefined ? 0.8 : power;
    // Cuộn nhựa in (spool) trên đỉnh
    sh(c, 12, 6, () => {
      fillRR(c, -76, -112, 70, 28, 9, grad(c, -76, -112, -6, -84, [[0, lt(body, 0.25)], [1, dk(body, 0.28)]]), OUT, 2.2);
    });
    circle(c, -64, -98, 10, '#131a24', 'rgba(126,242,192,.5)', 1.5);
    circle(c, -64, -98, 4, '#2b3748');
    fillRR(c, -40, -104, 26, 12, 5, 'rgba(126,242,192,.4)', 'rgba(255,255,255,.2)', 1);
    // Khung máy in 3D
    sh(c, 20, 9, () => fillRR(c, -116, -96, 232, 208, 20, grad(c, -116, -96, 116, 112, [[0, lt(body, 0.2)], [0.55, body], [1, dk(body, 0.32)]]), OUT, 2.6));
    // Buồng in
    fillRR(c, -90, -84, 180, 150, 14, grad(c, -90, -84, 90, 66, [[0, '#0c141e'], [1, '#142232']]), 'rgba(255,255,255,.16)', 1.6);
    // Trục X + đầu đùn
    fillRR(c, -90, -46, 180, 8, 4, grad(c, -90, -46, 90, -38, [[0, '#9aa7b8'], [1, '#5d6a7b']]), 'rgba(20,28,40,.5)', 1);
    fillRR(c, -18, -58, 36, 28, 7, grad(c, -18, -58, 18, -30, [[0, lt(body, 0.25)], [1, dk(body, 0.2)]]), 'rgba(255,255,255,.2)', 1.6);
    poly(c, [[-7, -30], [7, -30], [0, -16]], '#d9a441', 'rgba(40,28,8,.5)', 1.3);
    circle(c, 0, -48, 4.5, p > 0.03 ? '#ffd166' : '#3d4c60');
    // Vật phẩm đang in
    if (p > 0.03) {
      fillRR(c, -22, 24, 44, 32, 8, grad(c, -22, 24, 22, 56, [[0, 'rgba(126,242,192,.8)'], [1, 'rgba(70,170,150,.75)']]), 'rgba(255,255,255,.28)', 1.2);
      fillRR(c, -14, 14, 28, 12, 6, 'rgba(126,242,192,.65)');
    }
    // Bàn in
    fillRR(c, -72, 54, 144, 8, 4, grad(c, -72, 54, 72, 62, [[0, '#4a586c'], [1, '#232d3c']]), 'rgba(255,255,255,.16)', 1.2);
    for (let i = 0; i < 6; i++) line(c, -58 + i * 22, 99, -58 + i * 22, 72, 'rgba(255,255,255,.1)', 3, 'round');
    // Bảng điều khiển dưới
    fillRR(c, -70, 72, 140, 30, 12, 'rgba(8,14,22,.55)', 'rgba(255,255,255,.14)', 1.3);
    txt(c, p > 0.03 ? '210°C · 60°C' : 'IDLE', -44, 91, { size: 8, weight: 900, color: p > 0.03 ? '#8ff5d0' : '#3e5366' });
    for (let i = 0; i < 3; i++) circle(c, 24 + i * 12, 87, 4, i === 0 && p > 0.03 ? '#7ef2c0' : 'rgba(255,255,255,.16)');
    miniPower(c, g.power.x, g.power.y, p, '#7ef2c0');
  }

  const DRAWERS = {
    power_bank: powerBank, charger, wireless_charger: wirelessCharger, headphones,
    fitness_band: fitnessBand, smart_plug: smartPlug, smart_lamp: smartLamp, smart_speaker: smartSpeaker,
    monitor, printer, router, webcam, usb_hub: usbHub,
    desktop, projector, dv_camera: dvCamera, dashcam,
    tv, soundbar, photo_frame: photoFrame, portable_ssd: portableSsd,
    air_purifier: airPurifier, smart_lock: smartLock, ip_camera: ipCamera, refrigerator, rice_cooker: riceCooker,
    washing_machine: washingMachine, microwave, robot_vacuum: robotVacuum, air_fryer: airFryer,
    kettle, blender, smart_fan: smartFan, air_conditioner: airConditioner, vacuum_stick: vacuumStick,
    graphics_tablet: graphicsTablet, walkie_talkie: walkieTalkie, dect_phone: dectPhone, gps,
    smart_glasses: smartGlasses, doorbell, hair_dryer: hairDryer, toothbrush, shaver,
    blood_pressure: bloodPressure, massager, smart_scale: smartScale, cash_register: cashRegister,
    paper_shredder: paperShredder, '3d_printer': printer3d
  };

  function has(type) { return Object.prototype.hasOwnProperty.call(DRAWERS, type); }
  function draw(c, type, power, paint) {
    const fn = DRAWERS[type];
    if (!fn) return;
    fn(c, power, paint, GADGETS[type]);
  }

  TB.ArtExtra = { DRAWERS, has, draw };
})();
