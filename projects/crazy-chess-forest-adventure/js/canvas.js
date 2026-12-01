// Crazy Chess — Canvas renderer with particle system, animations, dust.

(function (global) {
  "use strict";

  const CC = global.CrazyChess;
  const BOARD_SIZE = CC.BOARD_SIZE;
  const PIECE_DEFS = CC.PIECE_DEFS;
  const POWERUP_DEFS = CC.POWERUP_DEFS;
  const engine = CC.engine;

  // Animation timing (ms)
  const MOVE_DURATION = 450;
  const ATTACK_LUNGE = 280;
  const RANGED_TRAVEL = 500;
  const KILL_HOLD = 2600;
  const SHAKE_DURATION = 600;

  function GameCanvas(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.callbacks = callbacks || {};
    this.particles = [];
    this.texts = [];
    this.shake = { intensity: 0, until: 0 };
    this.flash = { color: "#fff", alpha: 0 };
    this.animProgress = { id: null, start: 0, phase: "" };
    this.lastAnimId = null;
    this.killFired = null;
    this.winnerPulse = null;
    this.size = { w: 640, h: 640, cell: 80 };
    this.pointer = null;
    this.state = null;
    this.interactive = false;
    this.raf = null;
    this._finishAnim = this._finishAnim.bind(this);
    this._render = this._render.bind(this);
  }

  GameCanvas.prototype.setState = function (state) {
    this.state = state;
    const anim = state.pendingAnimation;
    if (anim && anim.id !== this.lastAnimId) {
      this.lastAnimId = anim.id;
      this.animProgress = { id: anim.id, start: performance.now(), phase: "running" };
      this.killFired = null;
      if (anim.type === "ranged") {
        const cell = this.size.cell;
        const fx = anim.from.col * cell + cell / 2;
        const fy = anim.from.row * cell + cell / 2;
        const tx = anim.to.col * cell + cell / 2;
        const ty = anim.to.row * cell + cell / 2;
        const steps = 14;
        for (let i = 0; i < steps; i++) {
          const t = i / steps;
          this.particles.push({ x: fx + (tx - fx) * t, y: fy + (ty - fy) * t, vx: 0, vy: 0, life: 0, maxLife: 300 + t * 200, size: 6, color: "#fde68a", kind: "spark" });
        }
      }
    }
  };

  GameCanvas.prototype.setInteractive = function (v) { this.interactive = v; };

  GameCanvas.prototype.resize = function () {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, rect.width);
    const h = w;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.size = { w: w, h: h, cell: w / BOARD_SIZE };
  };

  // ---------- particles ----------
  GameCanvas.prototype.spawnDust = function (row, col, intensity) {
    intensity = intensity || 1;
    const cell = this.size.cell;
    const cx = col * cell + cell / 2;
    const cy = row * cell + cell / 2;
    const theme = CC.getTheme();
    const count = Math.floor(50 * intensity);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 5 * intensity;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * cell * 0.5, y: cy + (Math.random() - 0.5) * cell * 0.5,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2,
        life: 0, maxLife: 800 + Math.random() * 1200, size: 4 + Math.random() * 10 * intensity,
        color: theme.dust[Math.floor(Math.random() * theme.dust.length)], gravity: 0.12, kind: "dust",
      });
    }
    for (let i = 0; i < Math.floor(15 * intensity); i++) {
      const angle = Math.random() * Math.PI * 2;
      this.particles.push({
        x: cx, y: cy, vx: Math.cos(angle) * (0.5 + Math.random()), vy: Math.sin(angle) * (0.5 + Math.random()) - 1,
        life: 0, maxLife: 1400 + Math.random() * 800, size: 14 + Math.random() * 18,
        color: "rgba(120,100,80,0.5)", gravity: -0.02, kind: "smoke",
      });
    }
    for (let i = 0; i < Math.floor(20 * intensity); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 6;
      this.particles.push({
        x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 0, maxLife: 400 + Math.random() * 500, size: 2 + Math.random() * 3,
        color: Math.random() > 0.5 ? "#fbbf24" : "#f97316", gravity: 0.2, kind: "spark",
      });
    }
    for (let i = 0; i < Math.floor(8 * intensity); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      this.particles.push({
        x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 3,
        life: 0, maxLife: 900 + Math.random() * 600, size: 6 + Math.random() * 8,
        color: Math.random() > 0.5 ? theme.white : theme.black, gravity: 0.18, kind: "fragment",
        rotation: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
      });
    }
  };

  GameCanvas.prototype.spawnFloatingText = function (row, col, text, color, size) {
    const cell = this.size.cell;
    this.texts.push({ x: col * cell + cell / 2, y: row * cell + cell / 2, text: text, life: 0, color: color, vy: -0.7, size: size || 22 });
  };

  GameCanvas.prototype.triggerShake = function (intensity) {
    this.shake = { intensity: intensity, until: performance.now() + SHAKE_DURATION };
  };

  GameCanvas.prototype.triggerFlash = function (color, alpha) {
    this.flash = { color: color, alpha: alpha };
  };

  // ---------- drawing ----------
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function shade(hex, amt) {
    const m = hex.replace("#", "");
    if (m.length !== 6) return hex;
    let r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), b = parseInt(m.slice(4, 6), 16);
    r = Math.max(0, Math.min(255, r + amt)); g = Math.max(0, Math.min(255, g + amt)); b = Math.max(0, Math.min(255, b + amt));
    return "#" + r.toString(16).padStart(2, "0") + g.toString(16).padStart(2, "0") + b.toString(16).padStart(2, "0");
  }

  GameCanvas.prototype._drawPiece = function (piece, x, y, cell, opts) {
    opts = opts || {};
    const alpha = opts.alpha != null ? opts.alpha : 1;
    const scale = opts.scale != null ? opts.scale : 1;
    const def = PIECE_DEFS[piece.type];
    const theme = CC.getTheme();
    const isWhite = piece.side === "white";
    const color = isWhite ? theme.white : theme.black;
    const glow = isWhite ? theme.whiteGlow : theme.blackGlow;
    const r = cell * 0.36 * scale;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.8);
    grad.addColorStop(0, glow + "aa"); grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, Math.PI * 2); ctx.fill();
    const bodyGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
    bodyGrad.addColorStop(0, glow); bodyGrad.addColorStop(0.5, color); bodyGrad.addColorStop(1, shade(color, -40));
    ctx.fillStyle = bodyGrad; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(2, cell * 0.03); ctx.strokeStyle = shade(color, -60); ctx.stroke();
    ctx.font = Math.floor(cell * 0.5 * scale) + "px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(def.emoji, x, y + cell * 0.02);
    const effects = piece.statusEffects.map(function (e) { return e.type; });
    if (effects.indexOf("shield") !== -1) {
      ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = Math.max(2, cell * 0.025);
      ctx.beginPath(); ctx.arc(x, y, r + cell * 0.05, 0, Math.PI * 2); ctx.stroke();
    }
    if (effects.indexOf("rage") !== -1) {
      ctx.strokeStyle = "#f97316"; ctx.lineWidth = Math.max(2, cell * 0.02); ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(x, y, r + cell * 0.1, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    const hpPct = piece.hp / piece.maxHp;
    const barW = r * 1.6, barH = Math.max(3, cell * 0.05);
    const bx = x - barW / 2, by = y + r + cell * 0.06;
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#facc15" : "#ef4444";
    ctx.fillRect(bx, by, barW * hpPct, barH);
    ctx.restore();
  };

  GameCanvas.prototype._finishAnim = function () {
    this.animProgress = { id: null, start: 0, phase: "done" };
    this.lastAnimId = null;
    this.killFired = null;
    const wasKill = !!(this.state && this.state.pendingAnimation && this.state.pendingAnimation.willKill);
    if (this.callbacks.onAnimationComplete) this.callbacks.onAnimationComplete();
    if (wasKill) {
      const self = this;
      setTimeout(function () { if (self.callbacks.onKillAnimationEnd) self.callbacks.onKillAnimationEnd(); }, 100);
    }
  };

  GameCanvas.prototype._render = function () {
    const ctx = this.ctx;
    if (!ctx) { this.raf = requestAnimationFrame(this._render); return; }
    const theme = CC.getTheme();
    const s = this.state;
    const w = this.size.w, h = this.size.h, cell = this.size.cell;
    const now = performance.now();

    let sx = 0, sy = 0;
    if (this.shake.intensity > 0 && now < this.shake.until) {
      const remain = (this.shake.until - now) / SHAKE_DURATION;
      const mag = this.shake.intensity * remain;
      sx = (Math.random() - 0.5) * mag; sy = (Math.random() - 0.5) * mag;
    } else { this.shake.intensity = 0; }

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(sx, sy);

    // bg
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#0c0a09"); bg.addColorStop(1, "#1c1917");
    ctx.fillStyle = bg; ctx.fillRect(-20, -20, w + 40, h + 40);

    // tiles
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const x = c * cell, y = r * cell;
        ctx.fillStyle = (r + c) % 2 === 0 ? theme.boardLight : theme.boardDark;
        ctx.fillRect(x, y, cell, cell);
        ctx.strokeStyle = "rgba(245,158,11,0.08)"; ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      }
    }

    // hover
    if (this.pointer && this.interactive && s && s.phase === "selecting") {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(this.pointer.col * cell, this.pointer.row * cell, cell, cell);
    }

    // selection + valid moves
    if (s && s.selectedId) {
      const sel = s.pieces.find(function (p) { return p.id === s.selectedId; });
      if (sel) {
        ctx.save();
        ctx.strokeStyle = theme.selected; ctx.lineWidth = Math.max(3, cell * 0.05);
        ctx.shadowColor = theme.selected; ctx.shadowBlur = 20;
        ctx.strokeRect(sel.col * cell + 2, sel.row * cell + 2, cell - 4, cell - 4);
        ctx.restore();
        s.validMoves.forEach(function (m) {
          const cx = m.to.col * cell + cell / 2, cy = m.to.row * cell + cell / 2;
          const isAttack = m.kind === "attack" || m.kind === "ranged";
          const color = isAttack ? theme.validAttack : theme.validMove;
          const pulse = 0.7 + Math.sin(now / 200) * 0.3;
          ctx.save(); ctx.globalAlpha = pulse; ctx.fillStyle = color;
          if (isAttack) {
            ctx.lineWidth = Math.max(3, cell * 0.05); ctx.strokeStyle = color;
            ctx.beginPath(); ctx.arc(cx, cy, cell * 0.42, 0, Math.PI * 2); ctx.stroke();
          } else {
            ctx.beginPath(); ctx.arc(cx, cy, cell * 0.18, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        });
      }
    }

    // power-ups
    if (s) {
      s.powerUps.forEach(function (pu) {
        const cx = pu.col * cell + cell / 2, cy = pu.row * cell + cell / 2;
        const def = POWERUP_DEFS[pu.type];
        const pulse = 0.85 + Math.sin(now / 250) * 0.15;
        ctx.save(); ctx.globalAlpha = pulse;
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.45);
        grad.addColorStop(0, def.color + "cc"); grad.addColorStop(1, "transparent");
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, cell * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.font = Math.floor(cell * 0.5) + "px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(def.emoji, cx, cy);
        ctx.restore();
      });
    }

    // pieces
    const anim = s ? s.pendingAnimation : null;
    const animPiece = anim ? (s.pieces.find(function (p) { return p.id === anim.pieceId; }) || null) : null;
    const animTarget = anim && anim.targetId ? (s.pieces.find(function (p) { return p.id === anim.targetId; }) || null) : null;
    if (s) {
      const self = this;
      // winner-pulse: the piece that just made a kill gets a brief highlight
      const pulseId = (this.winnerPulse && now < this.winnerPulse.until) ? this.winnerPulse.id : null;
      const pulseScale = pulseId ? 1 + 0.12 * Math.sin((now - this.winnerPulse.start) / 60) : 1;
      s.pieces.forEach(function (p) {
        if (animPiece && p.id === animPiece.id) return;
        if (animTarget && p.id === animTarget.id && anim.willKill) return;
        const scale = (p.id === pulseId) ? pulseScale : 1;
        self._drawPiece(p, p.col * cell + cell / 2, p.row * cell + cell / 2, cell, { scale: scale });
        if (p.id === pulseId) {
          // extra glow ring
          ctx.save();
          ctx.strokeStyle = "#fde68a";
          ctx.lineWidth = Math.max(2, cell * 0.04);
          ctx.globalAlpha = 0.7 * Math.max(0, 1 - (now - self.winnerPulse.start) / 900);
          ctx.beginPath(); ctx.arc(p.col * cell + cell / 2, p.row * cell + cell / 2, cell * 0.45, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      });
    }

    // animation
    if (anim && animPiece) {
      const elapsed = now - this.animProgress.start;
      const fromX = anim.from.col * cell + cell / 2, fromY = anim.from.row * cell + cell / 2;
      const toX = anim.to.col * cell + cell / 2, toY = anim.to.row * cell + cell / 2;

      if (anim.type === "move") {
        const t = Math.min(1, elapsed / MOVE_DURATION);
        const e = easeOutCubic(t);
        this._drawPiece(animPiece, fromX + (toX - fromX) * e, fromY + (toY - fromY) * e, cell);
        if (t >= 1) this._finishAnim();
      } else if (anim.type === "attack") {
        const lungeT = Math.min(1, elapsed / ATTACK_LUNGE);
        const e = easeOutCubic(lungeT);
        const lungeAmt = 0.45;
        const x = fromX + (toX - fromX) * lungeAmt * e, y = fromY + (toY - fromY) * lungeAmt * e;
        if (animTarget && !(anim.willKill && elapsed > ATTACK_LUNGE * 0.9)) this._drawPiece(animTarget, toX, toY, cell);
        this._drawPiece(animPiece, x, y, cell);
        if (anim.willKill && elapsed > ATTACK_LUNGE * 0.9 && this.killFired !== anim.id) {
          this.killFired = anim.id;
          this.spawnDust(anim.to.row, anim.to.col, 1.3);
          this.triggerShake(14); this.triggerFlash("#ef4444", 0.35);
          this.spawnFloatingText(anim.to.row, anim.to.col, "-" + anim.damage, "#fca5a5", 26);
          this.winnerPulse = { id: animPiece.id, start: now, until: now + 900 };
          if (this.callbacks.onKillAnimationStart && animTarget) {
            this.callbacks.onKillAnimationStart({ attacker: animPiece, victim: animTarget, damage: anim.damage || 0, wasRanged: false });
          }
        } else if (!anim.willKill && elapsed > ATTACK_LUNGE * 0.9 && this.killFired !== anim.id) {
          this.killFired = anim.id;
          this.triggerShake(6);
          this.spawnFloatingText(anim.to.row, anim.to.col, "-" + anim.damage, "#fca5a5", 22);
          if (animTarget) this.spawnDust(anim.to.row, anim.to.col, 0.4);
        }
        if (elapsed > (anim.willKill ? KILL_HOLD : ATTACK_LUNGE + 250)) this._finishAnim();
      } else if (anim.type === "ranged") {
        this._drawPiece(animPiece, fromX, fromY, cell);
        if (animTarget && !(anim.willKill && elapsed > RANGED_TRAVEL)) this._drawPiece(animTarget, toX, toY, cell);
        if (elapsed > RANGED_TRAVEL && this.killFired !== anim.id) {
          this.killFired = anim.id;
          if (anim.willKill) {
            this.spawnDust(anim.to.row, anim.to.col, 1.2);
            this.triggerShake(12); this.triggerFlash("#ef4444", 0.3);
            this.spawnFloatingText(anim.to.row, anim.to.col, "-" + anim.damage, "#fca5a5", 26);
            this.winnerPulse = { id: animPiece.id, start: now, until: now + 900 };
            if (this.callbacks.onKillAnimationStart && animTarget) {
              this.callbacks.onKillAnimationStart({ attacker: animPiece, victim: animTarget, damage: anim.damage || 0, wasRanged: true });
            }
          } else {
            this.triggerShake(5);
            this.spawnFloatingText(anim.to.row, anim.to.col, "-" + anim.damage, "#fca5a5", 22);
            this.spawnDust(anim.to.row, anim.to.col, 0.4);
          }
        }
        if (elapsed > (anim.willKill ? RANGED_TRAVEL + KILL_HOLD : RANGED_TRAVEL + 250)) this._finishAnim();
      }
    }

    // particles
    const parts = this.particles;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += 16;
      if (p.life > p.maxLife) { parts.splice(i, 1); continue; }
      p.x += p.vx; p.y += p.vy;
      if (p.gravity) p.vy += p.gravity;
      if (p.vr) p.rotation = (p.rotation || 0) + p.vr;
      const t = p.life / p.maxLife;
      const alpha = 1 - t;
      ctx.save(); ctx.globalAlpha = Math.max(0, alpha);
      if (p.kind === "smoke") {
        ctx.globalAlpha = Math.max(0, alpha * 0.6); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + t), 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === "fragment") {
        ctx.translate(p.x, p.y); ctx.rotate(p.rotation || 0);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // floating texts
    const texts = this.texts;
    for (let i = texts.length - 1; i >= 0; i--) {
      const tt = texts[i];
      tt.life += 16;
      if (tt.life > 1200) { texts.splice(i, 1); continue; }
      tt.y += tt.vy;
      const alpha = 1 - tt.life / 1200;
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.font = "bold " + tt.size + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,0.8)"; ctx.strokeText(tt.text, tt.x, tt.y);
      ctx.fillStyle = tt.color; ctx.fillText(tt.text, tt.x, tt.y);
      ctx.restore();
    }

    // flash
    if (this.flash.alpha > 0) {
      ctx.save(); ctx.globalAlpha = this.flash.alpha; ctx.fillStyle = this.flash.color;
      ctx.fillRect(-20, -20, w + 40, h + 40); ctx.restore();
      this.flash.alpha *= 0.85; if (this.flash.alpha < 0.02) this.flash.alpha = 0;
    }

    ctx.restore();
    this.raf = requestAnimationFrame(this._render);
  };

  GameCanvas.prototype.start = function () {
    this.resize();
    const self = this;
    this.ro = new ResizeObserver(function () { self.resize(); });
    this.ro.observe(this.canvas);
    this.raf = requestAnimationFrame(this._render);
  };

  GameCanvas.prototype.stop = function () {
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.ro) this.ro.disconnect();
  };

  // click handler — given clientX/Y, returns {row, col} or null
  GameCanvas.prototype.cellFromPoint = function (clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left, y = clientY - rect.top;
    const cell = this.size.cell;
    const col = Math.floor(x / cell), row = Math.floor(y / cell);
    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return null;
    return { row: row, col: col };
  };

  GameCanvas.prototype.setPointer = function (clientX, clientY) {
    const c = this.cellFromPoint(clientX, clientY);
    this.pointer = c;
  };

  GameCanvas.prototype.clearPointer = function () { this.pointer = null; };

  global.CrazyChess.GameCanvas = GameCanvas;
})(window);
