(function () {
  "use strict";
  var C = PTT.CONFIG;

  function rectHit(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOut(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function cellKey(x, y) { return x + "," + y; }
  function formatTime(seconds) {
    var whole = Math.max(0, Math.floor(seconds + .0001));
    return String(Math.floor(whole / 60)).padStart(2, "0") + ":" + String(whole % 60).padStart(2, "0");
  }
  function font(size, weight) { return (weight || 700) + " " + size + "px 'Roboto Local', Arial, sans-serif"; }
  function roundedRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function Game(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.ctx.imageSmoothingEnabled = true;
    this.dragCanvas = document.getElementById("drag-layer");
    this.dragContext = this.dragCanvas.getContext("2d");
    this.dragContext.imageSmoothingEnabled = true;
    this.loader = new PTT.AssetLoader();
    this.save = PTT.Storage.load();
    this.audio = new PTT.AudioManager(this.save.muted);
    this.ads = new PTT.AdAdapter();
    this.particles = new PTT.ParticleField();
    this.screen = "loading";
    this.progress = 0;
    this.ready = false;
    this.fade = 0;
    this.page = this.save.lastPage;
    this.levelState = null;
    this.drag = null;
    this.candidateGlowCache = Object.create(null);
    this.shakeLevel = 0;
    this.shakeTime = 0;
    this.adActive = false;
    this.adStatus = "";
    this.adStartedAt = 0;
    this.hoverButton = null;
    this.pressedButton = null;
    this.pendingButtonAction = null;
    this.buttonActionAt = 0;
    this.isPortrait = false;
    this.lastTime = performance.now();
    var self=this;
    this.ads.setLifecycle(function(){
      self.adActive=true;self.adStartedAt=performance.now();self.audio.beginAdMute();
    },function(){
      self.adActive=false;self.audio.endAdMute();self.lastTime=performance.now();
    });
    this.bindEvents();
    this.particles.setMode("menu");
    this.beginLoad();
    requestAnimationFrame(this.loop.bind(this));
  }

  Game.prototype.beginLoad = function () {
    var self = this;
    var assets=this.loader.load(function (p) { self.progress = p; }).then(function () {
      self.progress = 1;
      return true;
    });
    var preroll=this.ads.startPreroll(C.AD_TIMEOUT_MS);
    Promise.all([assets,preroll]).then(function () {
      self.ready = true;
      if (self.screen === "loading") self.setScreen("title");
    }).catch(function (err) {
      self.loadError = err.message;
    });
  };

  Game.prototype.bindEvents = function () {
    var self = this;
    this.canvas.addEventListener("pointerdown", function (e) { self.onPointerDown(e); });
    this.canvas.addEventListener("pointermove", function (e) { self.onPointerMove(e); });
    this.canvas.addEventListener("pointerup", function (e) { self.onPointerUp(e); });
    this.canvas.addEventListener("pointercancel", function (e) { self.onPointerUp(e, true); });
    this.canvas.addEventListener("pointerleave", function () { self.hoverButton = null; });
    this.canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    document.addEventListener("visibilitychange", function () {
      self.lastTime = performance.now();
      if (document.hidden) self.audio.pauseMusic(); else self.audio.resumeMusic();
    });
    window.addEventListener("resize", function () { self.lastTime = performance.now(); });
  };

  Game.prototype.point = function (event) {
    var r = this.canvas.getBoundingClientRect();
    return { x: (event.clientX - r.left) * C.WIDTH / r.width, y: (event.clientY - r.top) * C.HEIGHT / r.height };
  };

  Game.prototype.setScreen = function (screen) {
    this.screen = screen;
    if(this.canvas.style)this.canvas.style.cursor="default";
    this.clearDragLayer();
    this.fade = 1;
    if (screen === "gameplay") { this.particles.setMode("gameplay"); this.audio.playMusic("gameplayMusic"); }
    else { this.particles.setMode("menu"); if (screen === "title" || screen === "select") this.audio.playMusic("menuMusic"); }
  };

  Game.prototype.toggleAudio = function () {
    if (this.save.muted) {
      this.save.muted = false; this.audio.setMuted(false); this.audio.play("toggle", .75);
    } else {
      this.audio.play("toggle", .75); this.save.muted = true; this.audio.setMuted(true);
    }
    PTT.Storage.save(this.save);
  };

  Game.prototype.playButton = function () { this.audio.play("button", C.AUDIO.ui); };

  Game.prototype.pageForProgress = function () {
    var unlocked=Math.max(1,Math.min(C.TOTAL_LEVELS,this.save.highestUnlocked||1));
    return unlocked>=C.TOTAL_LEVELS?1:Math.floor((unlocked-1)/C.LEVELS_PER_PAGE)+1;
  };

  Game.prototype.pressButton = function (id, action) {
    if (this.pendingButtonAction) return;
    this.pressedButton = id;
    this.pendingButtonAction = action;
    this.buttonActionAt = performance.now() + 115;
  };

  Game.prototype.buttonAt = function (p) {
    if (this.screen === "title") {
      if (rectHit(p,{x:564.8,y:430,w:336,h:111.1})) return "title-start";
      if (rectHit(p,{x:1185.6,y:18.6,w:70.3,h:68.6})) return "title-audio";
    } else if (this.screen === "select") {
      if (rectHit(p,{x:29.5,y:18.6,w:69.8,h:71})) return "select-back";
      if (rectHit(p,{x:1185.6,y:18.6,w:70.3,h:68.6})) return "select-audio";
      if (this.page>1&&rectHit(p,{x:483.4,y:612.2,w:82.1,h:81.2})) return "page-prev";
      if (this.page<3&&rectHit(p,{x:845.9,y:612.2,w:82.1,h:82})) return "page-next";
      var xs=[425.9,545.36,664.82,784.28,903.74,1023.2],ys=[107.9,207,306.1,405.2,504.3];
      for(var r=0;r<5;r+=1)for(var c=0;c<6;c+=1)if(rectHit(p,{x:xs[c],y:ys[r],w:96.4,h:91.1}))return "level-"+((this.page-1)*30+r*6+c+1);
    } else if (this.screen === "gameplay") {
      if(rectHit(p,{x:12.5,y:12.6,w:69.8,h:71}))return "game-back";
      if(rectHit(p,{x:1102.7,y:12.6,w:69.9,h:68.6}))return "game-restart";
      if(rectHit(p,{x:1191.6,y:12.6,w:70.3,h:68.6}))return "game-audio";
      if(rectHit(p,{x:1094.3,y:242,w:103.7,h:83.6}))return "game-hint";
    } else if (this.screen === "complete") {
      if(rectHit(p,{x:503.7,y:478.4,w:74.2,h:72.9}))return "complete-home";
      if(rectHit(p,{x:586.6,y:478.4,w:200.1,h:70.8}))return "complete-next";
      if(rectHit(p,{x:795.7,y:476.9,w:72.9,h:72.4}))return "complete-restart";
    } else if (this.screen === "gameover") {
      if(rectHit(p,{x:515.1,y:478.7,w:166.2,h:73}))return "over-home";
      if(rectHit(p,{x:695.8,y:478.7,w:168.2,h:69.8}))return "over-retry";
    }
    return null;
  };

  Game.prototype.onPointerDown = function (event) {
    event.preventDefault();
    if (this.isPortrait || this.fade > .82 || this.pendingButtonAction) return;
    this.audio.unlock();
    var p = this.point(event);
    if (this.screen === "title") {
      if (rectHit(p, {x:564.8,y:430,w:336,h:111.1})) { var self=this;this.playButton();this.pressButton("title-start",function(){self.page=self.pageForProgress();self.setScreen("select");}); }
      else if (rectHit(p, {x:1185.6,y:18.6,w:70.3,h:68.6})) { var selfAudio=this;this.pressButton("title-audio",function(){selfAudio.toggleAudio();}); }
      return;
    }
    if (this.screen === "select") { this.handleSelectPointer(p); return; }
    if (this.screen === "gameplay") { this.handleGameplayPointer(p,event.pointerId,event.clientX,event.clientY); return; }
    if (this.screen === "complete") { this.handleCompletePointer(p); return; }
    if (this.screen === "gameover") { this.handleGameOverPointer(p); }
  };

  Game.prototype.handleSelectPointer = function (p) {
    var self=this;
    if (rectHit(p, {x:29.5,y:18.6,w:69.8,h:71})) { this.playButton();this.pressButton("select-back",function(){self.setScreen("title");});return; }
    if (rectHit(p, {x:1185.6,y:18.6,w:70.3,h:68.6})) { this.pressButton("select-audio",function(){self.toggleAudio();});return; }
    if (rectHit(p, {x:483.4,y:612.2,w:82.1,h:81.2})) {
      if (this.page > 1) { this.pressButton("page-prev",function(){self.page-=1;self.save.lastPage=self.page;PTT.Storage.save(self.save);self.audio.play("page");}); }
      return;
    }
    if (rectHit(p, {x:845.9,y:612.2,w:82.1,h:82})) {
      if (this.page < 3) { this.pressButton("page-next",function(){self.page+=1;self.save.lastPage=self.page;PTT.Storage.save(self.save);self.audio.play("page");}); }
      return;
    }
    var xs = [425.9,545.36,664.82,784.28,903.74,1023.2];
    var ys = [107.9,207,306.1,405.2,504.3];
    for (var row = 0; row < 5; row += 1) for (var col = 0; col < 6; col += 1) {
      var local = row * 6 + col, levelNumber = (this.page - 1) * 30 + local + 1;
      if (!rectHit(p, {x:xs[col],y:ys[row],w:96.4,h:91.1})) continue;
      var completed = this.save.completed.indexOf(levelNumber) >= 0;
      var unlocked = levelNumber <= this.save.highestUnlocked;
      var chosenLevel=levelNumber;
      if (completed || unlocked) { this.audio.play("levelSelect");this.pressButton("level-"+chosenLevel,function(){self.startLevel(chosenLevel);}); }
      else { this.playButton();this.pressButton("level-"+chosenLevel,function(){self.shakeLevel=chosenLevel;self.shakeTime=.32;}); }
      return;
    }
  };

  Game.prototype.packTray = function (pieces,levelNumber) {
    var layout=PTT.TRAY_LAYOUTS[levelNumber];
    if(!layout||layout.length!==pieces.length)throw new Error("Missing authored tray layout for Level "+levelNumber);
    pieces.forEach(function(piece,index){piece.trayX=layout[index][0];piece.trayY=layout[index][1];piece.x=piece.trayX;piece.y=piece.trayY;});
  };

  Game.prototype.startLevel = function (number) {
    var source = PTT.LEVELS[number - 1], self = this;
    var originX = Math.max(C.MIN_BLOCK_X, C.MIN_BLOCK_X + (635 - source.width * C.CELL_W) / 2) - 15;
    var originY = 178 + Math.max(0, (325 - source.height * C.CELL_H) / 2);
    var pieces = source.pieces.map(function (p) {
      var maxX = Math.max.apply(null, p.cells.map(function (c) { return c.x; }));
      var maxY = Math.max.apply(null, p.cells.map(function (c) { return c.y; }));
      return {
        id:p.id, color:p.color, cells:p.cells.map(function(c){return{x:c.x,y:c.y};}),
        targetAnchor:{x:p.targetAnchor.x,y:p.targetAnchor.y}, targetCells:p.targetCells,
        boxW:(maxX + 1) * C.CELL_W, boxH:(maxY + 1) * C.CELL_H,
        x:0,y:0,trayX:0,trayY:0,placed:false,anim:null,scale:1
      };
    });
    this.packTray(pieces,number);
    this.levelState = {
      source:source, number:number, originX:originX, originY:originY, pieces:pieces,
      occupied:{}, score:0, displayScore:0, hints:this.save.hints,
      remaining:source.duration, elapsed:0, intro:0, tutorial:source.tutorial ? 2.2 : 0,
      warningPlayed:false, lastTick:11, resultDelay:0, resultScore:0, resultDisplay:0,
      resultElapsed:0, hintPiece:null, hintTime:0
    };
    this.drag = null;
    if(this.canvas.style)this.canvas.style.cursor="default";
    this.page = Math.floor((number - 1) / 30) + 1;
    this.save.lastPage = this.page; PTT.Storage.save(this.save);
    this.setScreen("gameplay");
    setTimeout(function () { if (self.screen === "gameplay") self.audio.playMusic("gameplayMusic"); }, 0);
  };

  Game.prototype.hasBlockingAnimation = function () {
    var s = this.levelState;
    return !s || s.pieces.some(function (piece) { return !!piece.anim; });
  };

  Game.prototype.handleGameplayPointer = function (p,pointerId,clientX,clientY) {
    var s = this.levelState;
    if (!s || this.adActive) return;
    var self=this,currentLevel=s.number;
    if (rectHit(p, {x:12.5,y:12.6,w:69.8,h:71})) { this.playButton();this.pressButton("game-back",function(){self.drag=null;self.setScreen("select");});return; }
    if (rectHit(p, {x:1102.7,y:12.6,w:69.9,h:68.6})) { this.playButton();this.pressButton("game-restart",function(){self.startLevel(currentLevel);});return; }
    if (rectHit(p, {x:1191.6,y:12.6,w:70.3,h:68.6})) { this.pressButton("game-audio",function(){self.toggleAudio();});return; }
    if (s.intro > 0 || this.hasBlockingAnimation()) return;
    if (s.tutorial > 0) s.tutorial = 0;
    if (rectHit(p, {x:1094.3,y:242,w:103.7,h:83.6})) { this.pressButton("game-hint",function(){self.useHint();});return; }
    if (this.drag) return;
    for (var i = s.pieces.length - 1; i >= 0; i -= 1) {
      var piece = s.pieces[i];
      var grabbedCell=piece.placed?null:this.cellAtPiece(p,piece);
      if (!grabbedCell) continue;
      var attachX=grabbedCell.x*C.CELL_W+C.CELL_W/2,attachY=grabbedCell.y*C.CELL_H+C.CELL_H/2;
      var inputRect=this.canvas.getBoundingClientRect();
      this.drag = {pointerId:pointerId,piece:piece,offsetX:attachX,offsetY:attachY,pointerX:p.x,pointerY:p.y,startClientX:clientX,startClientY:clientY,inputLeft:inputRect.left,inputTop:inputRect.top,inputScaleX:C.WIDTH/inputRect.width,inputScaleY:C.HEIGHT/inputRect.height,candidate:null,valid:false};
      piece.x=p.x-attachX;piece.y=p.y-attachY;piece.scale=1;
      if(this.canvas.style)this.canvas.style.cursor="grabbing";
      this.audio.play("pickup");
      try { this.canvas.setPointerCapture(pointerId); } catch (err) {}
      this.drawDragLayer();
      return;
    }
  };

  Game.prototype.pointInPiece = function (p, piece) {
    return !!this.cellAtPiece(p,piece);
  };

  Game.prototype.cellAtPiece = function (p,piece) {
    for(var i=0;i<piece.cells.length;i+=1){var c=piece.cells[i];if(rectHit(p,{x:piece.x+c.x*C.CELL_W,y:piece.y+c.y*C.CELL_H,w:C.CELL_W,h:C.CELL_H}))return c;}
    return null;
  };

  Game.prototype.onPointerMove = function (event) {
    var inputEvent=event;
    if(event.getCoalescedEvents){var samples=event.getCoalescedEvents();if(samples&&samples.length)inputEvent=samples[samples.length-1];}
    if (!this.drag) { this.hoverButton=this.buttonAt(this.point(inputEvent)); return; }
    if (event.pointerId !== this.drag.pointerId || this.screen !== "gameplay") return;
    event.preventDefault();
    this.hoverButton=null;
    var d = this.drag, s = this.levelState;
    var p = {x:(inputEvent.clientX-d.inputLeft)*d.inputScaleX,y:(inputEvent.clientY-d.inputTop)*d.inputScaleY};
    d.pointerX=p.x;d.pointerY=p.y;d.piece.x=p.x-d.offsetX;d.piece.y=p.y-d.offsetY;
    var ax = Math.round((d.piece.x - s.originX) / C.CELL_W);
    var ay = Math.round((d.piece.y - s.originY) / C.CELL_H);
    var marginX=C.CELL_W*C.CANDIDATE_MARGIN_CELLS,marginY=C.CELL_H*C.CANDIDATE_MARGIN_CELLS;
    var near = d.piece.x + d.piece.boxW > s.originX - marginX && d.piece.x < s.originX + s.source.width*C.CELL_W + marginX &&
      d.piece.y + d.piece.boxH > s.originY - marginY && d.piece.y < s.originY + s.source.height*C.CELL_H + marginY;
    d.candidate = near ? {x:ax,y:ay} : null;
    d.valid = !!d.candidate && ax === d.piece.targetAnchor.x && ay === d.piece.targetAnchor.y &&
      d.piece.targetCells.every(function (c) { return !s.occupied[cellKey(c.x,c.y)]; });
    this.positionDragLayer(inputEvent.clientX,inputEvent.clientY);
  };

  Game.prototype.onPointerUp = function (event, cancelled) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    event.preventDefault();
    var d = this.drag, piece = d.piece, s = this.levelState;
    this.drag = null; piece.scale = 1;
    if(this.canvas.style)this.canvas.style.cursor="default";
    this.clearDragLayer();
    try { this.canvas.releasePointerCapture(event.pointerId); } catch (err) {}
    if (!cancelled && d.valid && this.screen === "gameplay" && s.remaining > 0) {
      piece.anim = {type:"snap",fromX:piece.x,fromY:piece.y,toX:s.originX+piece.targetAnchor.x*C.CELL_W,toY:s.originY+piece.targetAnchor.y*C.CELL_H,t:0,duration:C.VALID_SNAP_MS/1000};
    } else if (!piece.placed) {
      this.audio.play("incorrect");
      piece.anim = {type:"return",fromX:piece.x,fromY:piece.y,toX:piece.trayX,toY:piece.trayY,t:0,duration:C.INVALID_RETURN_MS/1000};
    }
  };

  Game.prototype.commitPiece = function (piece) {
    var s = this.levelState;
    if (piece.placed || this.screen !== "gameplay") return;
    piece.placed = true; piece.anim = null;
    piece.x = s.originX + piece.targetAnchor.x*C.CELL_W;
    piece.y = s.originY + piece.targetAnchor.y*C.CELL_H;
    piece.targetCells.forEach(function (c) { s.occupied[cellKey(c.x,c.y)] = piece.color; });
    s.score += piece.cells.length * C.SCORE_PER_CELL;
    this.audio.play("correct",C.AUDIO.placement);
    var cx = piece.x + piece.boxW/2, cy = piece.y + piece.boxH/2;
    this.particles.burst(cx, cy, C.COLORS[piece.color], C.PARTICLES.placementBurst, "placement");
    if (s.pieces.every(function (p) { return p.placed; })) this.completeLevel();
  };

  Game.prototype.completeLevel = function () {
    var s = this.levelState;
    if (!s || this.screen !== "gameplay" || s.remaining <= 0) return;
    var bonus = Math.floor(s.remaining) * C.TIME_BONUS_PER_SECOND;
    s.resultScore = s.score + bonus; s.resultDisplay = s.score;
    s.resultElapsed = s.source.duration - s.remaining; s.resultDelay = .58;
    if (this.save.completed.indexOf(s.number) < 0) this.save.completed.push(s.number);
    this.save.highestUnlocked = Math.min(90, Math.max(this.save.highestUnlocked, s.number + 1));
    PTT.Storage.save(this.save);
    this.drag = null; this.screen = "complete"; this.fade = .35;
    this.audio.pauseMusic();this.particles.celebrate();
    var self=this;this.ads.showInterstitial().then(function(){if(self.screen==="complete")self.audio.play("complete",.9);});
  };

  Game.prototype.failLevel = function () {
    var s = this.levelState;
    if (!s || this.screen !== "gameplay") return;
    if (this.drag) { this.drag.piece.x = this.drag.piece.trayX; this.drag.piece.y = this.drag.piece.trayY; this.drag.piece.scale = 1; this.drag = null;this.clearDragLayer(); }
    if(this.canvas.style)this.canvas.style.cursor="default";
    s.remaining = 0; s.resultScore = s.score; s.resultDisplay = s.score; s.resultElapsed = s.source.duration; s.resultDelay = .38;
    this.screen = "gameover";this.fade=.35;this.audio.pauseMusic();this.particles.gameOver();
    var self=this;this.ads.showInterstitial().then(function(){if(self.screen==="gameover")self.audio.play("gameOver",.9);});
  };

  Game.prototype.useHint = function () {
    var s = this.levelState, self = this;
    if (!s || this.drag || this.hasBlockingAnimation() || this.adActive) return;
    var available = s.pieces.filter(function (p) { return !p.placed; });
    if (!available.length) return;
    if (s.hints > 0) {
      s.hints -= 1;
      this.save.hints=s.hints;PTT.Storage.save(this.save);
      var start = s.hintPiece ? (available.indexOf(s.hintPiece) + 1) % available.length : 0;
      s.hintPiece = available[start]; s.hintTime = C.HINT_DURATION_MS / 1000;
      this.audio.play("hint"); setTimeout(function () { self.audio.play("hintReveal"); }, 120);
      return;
    }
    this.ads.showRewarded(function (status) { self.adStatus = status; }).then(function (success) {
      if (success) {self.save.hints+=C.REWARDED_HINT_AMOUNT;s.hints=self.save.hints;PTT.Storage.save(self.save);}
    });
  };

  Game.prototype.handleCompletePointer = function (p) {
    var s = this.levelState;
    if (!s || s.resultDelay > 0) return;
    var self=this,current=s.number;
    if (rectHit(p,{x:503.7,y:478.4,w:74.2,h:72.9})) { this.playButton();this.pressButton("complete-home",function(){self.setScreen("select");}); }
    else if (rectHit(p,{x:586.6,y:478.4,w:200.1,h:70.8})) {
      this.playButton();this.pressButton("complete-next",function(){if(current>=90){self.page=3;self.setScreen("select");}else self.startLevel(current+1);});
    } else if (rectHit(p,{x:795.7,y:476.9,w:72.9,h:72.4})) { this.playButton();this.pressButton("complete-restart",function(){self.startLevel(current);}); }
  };

  Game.prototype.handleGameOverPointer = function (p) {
    var s = this.levelState;
    if (!s || s.resultDelay > 0) return;
    var self=this,current=s.number;
    if (rectHit(p,{x:515.1,y:478.7,w:166.2,h:73})) { this.playButton();this.pressButton("over-home",function(){self.setScreen("select");}); }
    else if (rectHit(p,{x:695.8,y:478.7,w:168.2,h:69.8})) { this.playButton();this.pressButton("over-retry",function(){self.startLevel(current);}); }
  };

  Game.prototype.update = function (rawDt, dt) {
    this.isPortrait = window.matchMedia && window.matchMedia("(orientation: portrait) and (max-width: 900px)").matches;
    this.fade = Math.max(0, this.fade - dt * 1000 / C.SCREEN_FADE_MS);
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.particles.update(dt);
    if(this.pendingButtonAction&&performance.now()>=this.buttonActionAt){
      var action=this.pendingButtonAction;this.pendingButtonAction=null;this.pressedButton=null;this.hoverButton=null;action();
    }
    var s = this.levelState;
    if (!s) return;
    if (s.displayScore < s.score) s.displayScore = Math.min(s.score, s.displayScore + Math.max(400, (s.score-s.displayScore)*7)*dt);
    if (s.hintTime > 0) s.hintTime = Math.max(0, s.hintTime - dt);
    if (s.intro > 0) s.intro = Math.max(0, s.intro - dt);
    else if (s.tutorial > 0 && this.screen === "gameplay") s.tutorial = Math.max(0, s.tutorial - dt);
    var self = this;
    s.pieces.forEach(function (piece) {
      if (!piece.anim) return;
      piece.anim.t += dt;
      var q = easeOut(piece.anim.t / piece.anim.duration);
      piece.x = piece.anim.fromX + (piece.anim.toX-piece.anim.fromX)*q;
      piece.y = piece.anim.fromY + (piece.anim.toY-piece.anim.fromY)*q;
      if (piece.anim.t >= piece.anim.duration) {
        if (piece.anim.type === "snap") self.commitPiece(piece);
        else { piece.x = piece.trayX; piece.y = piece.trayY; piece.anim = null; }
      }
    });
    if (this.screen === "gameplay" && s.intro <= 0 && s.tutorial <= 0 && !this.adActive && !this.isPortrait && !document.hidden) {
      s.remaining -= rawDt; s.elapsed += rawDt;
      var ceil = Math.ceil(s.remaining);
      if (s.remaining <= C.TIMER_WARNING_SECONDS && !s.warningPlayed) { s.warningPlayed = true; this.audio.play("warning", .9); }
      if (s.remaining <= C.TIMER_WARNING_SECONDS && ceil > 0 && ceil !== s.lastTick) { s.lastTick = ceil; this.audio.play("tick", .82); }
      if (s.remaining <= 0) this.failLevel();
    }
    if ((this.screen === "complete" || this.screen === "gameover") && s.resultDelay > 0) s.resultDelay = Math.max(0, s.resultDelay-dt);
    if (this.screen === "complete" && s.resultDelay <= 0 && s.resultDisplay < s.resultScore) {
      var before = Math.floor(s.resultDisplay / 100);
      s.resultDisplay = Math.min(s.resultScore, s.resultDisplay + Math.max(800,(s.resultScore-s.resultDisplay)*3.5)*dt);
      if (Math.floor(s.resultDisplay/100) !== before && Math.random() < .28) this.audio.play("score", .35);
    }
  };

  Game.prototype.image = function (key, x, y, w, h) {
    var img = this.loader.get(key); if (img) this.ctx.drawImage(img, x, y, w, h);
  };

  Game.prototype.drawText = function (text, x, y, size, color, align, outline, outlineWidth) {
    var ctx=this.ctx,value=String(text);ctx.save();ctx.font=font(size);ctx.textAlign=align||"left";ctx.textBaseline="alphabetic";
    var metrics=ctx.measureText(value),inkAscent=metrics.actualBoundingBoxAscent||size*.78,baseline=y+inkAscent;
    if(outline){ctx.lineJoin="round";ctx.strokeStyle=outline;ctx.lineWidth=outlineWidth||3;ctx.strokeText(value,x,baseline);}
    ctx.fillStyle=color;ctx.fillText(value,x,baseline);ctx.restore();
  };

  Game.prototype.drawCenteredText = function (text,cx,cy,size,color,outline,outlineWidth,weight) {
    var ctx=this.ctx,value=String(text);ctx.save();ctx.font=font(size,weight);ctx.textAlign="center";ctx.textBaseline="alphabetic";
    var metrics=ctx.measureText(value),ascent=metrics.actualBoundingBoxAscent||size*.78,descent=metrics.actualBoundingBoxDescent||size*.18;
    var baseline=cy+(ascent-descent)/2;
    if(outline){ctx.lineJoin="round";ctx.strokeStyle=outline;ctx.lineWidth=outlineWidth||3;ctx.strokeText(value,cx,baseline);}
    ctx.fillStyle=color;ctx.fillText(value,cx,baseline);ctx.restore();
  };

  Game.prototype.drawConfiguredText = function (text,style,align) {
    this.drawText(text,style.x,style.y,style.size,style.color,align||"left",style.outline,style.outlineWidth);
  };

  Game.prototype.buttonVisual = function (id,x,y,w,h,primary) {
    var hover=this.hoverButton===id,pressed=this.pressedButton===id,time=performance.now()/1000;
    var scale=pressed?.91:(hover?1.055:(primary?1+Math.sin(time*2.8+id.length)*.012:1));
    return {hover:hover,pressed:pressed,scale:scale,lift:pressed?2:(hover?-3:0),cx:x+w/2,cy:y+h/2};
  };

  Game.prototype.withButtonTransform = function (id,x,y,w,h,primary,draw) {
    var ctx=this.ctx,visual=this.buttonVisual(id,x,y,w,h,primary);
    ctx.save();ctx.translate(visual.cx,visual.cy+visual.lift);ctx.scale(visual.scale,visual.scale);ctx.translate(-visual.cx,-visual.cy);
    draw.call(this,visual);ctx.restore();
  };

  Game.prototype.drawButton = function (key,x,y,w,h,id,primary,alpha) {
    var ctx=this.ctx,self=this;
    this.withButtonTransform(id,x,y,w,h,primary,function(visual){
    ctx.globalAlpha=alpha==null?1:alpha;
    if(visual.hover||primary){ctx.shadowColor=visual.hover?"rgba(255,244,150,.95)":"rgba(255,201,83,.42)";ctx.shadowBlur=visual.hover?22:12;}
    self.image(key,x,y,w,h);ctx.shadowBlur=0;
    });
  };

  Game.prototype.drawLoading = function () {
    var ctx = this.ctx;
    ctx.fillStyle = "#2e183d"; ctx.fillRect(0,0,1280,720);
    this.image("loadingBg",0,0,1280,720);
    this.particles.draw(ctx,false);
    this.image("progressTray",446,514.2,474.7,66.7);
    var fill = this.loader.get("progressFill");
    if (fill) { ctx.save(); ctx.beginPath(); ctx.rect(458.4,526.8,451.7*this.progress,41.4); ctx.clip(); ctx.drawImage(fill,458.4,526.8,451.7,41.4); ctx.restore(); }
    if (this.loadError) this.drawText(this.loadError,640,675,16,"#fff","center","#5b174f",3);
  };

  Game.prototype.drawTitle = function () {
    this.image("titleBg",0,0,1280,720); this.particles.draw(this.ctx,false);
    this.drawButton("start",564.8,430,336,111.1,"title-start",true);
    this.drawButton(this.save.muted?"audioOff":"audioOn",1185.6,18.6,70.3,68.6,"title-audio",false);
  };

  Game.prototype.drawSelect = function () {
    var ctx=this.ctx; this.image("selectBg",0,0,1280,720); this.particles.draw(ctx,false);
    this.drawButton("back",29.5,18.6,69.8,71,"select-back",false);this.drawButton(this.save.muted?"audioOff":"audioOn",1185.6,18.6,70.3,68.6,"select-audio",false);
    var xs=[425.9,545.36,664.82,784.28,903.74,1023.2], ys=[107.9,207,306.1,405.2,504.3];
    for(var row=0;row<5;row+=1)for(var col=0;col<6;col+=1){
      var n=(this.page-1)*30+row*6+col+1,completed=this.save.completed.indexOf(n)>=0,unlocked=n<=this.save.highestUnlocked;
      var dx=this.shakeTime>0&&this.shakeLevel===n?Math.sin(this.shakeTime*95)*5:0;
      this.drawButton(completed?"levelComplete":(unlocked?"levelUnlocked":"levelLocked"),xs[col]+dx,ys[row],96.4,91.1,"level-"+n,false);
      if(completed||unlocked)this.withButtonTransform("level-"+n,xs[col]+dx,ys[row],96.4,91.1,false,function(){
        this.drawCenteredText(n,xs[col]+48.2+dx,ys[row]+45.55,32,"#fff","#34124b",3);
      });
    }
    this.drawButton("pagePrev",483.4,612.2,82.1,81.2,"page-prev",false,this.page===1?.4:1);
    this.image("pagePanel",599.6,610.1,212.3,88.6);
    this.drawCenteredText("PAGE",705.75,633.5,17,"#5e351d",null,null,900);
    this.drawCenteredText(this.page+" / 3",705.75,661,28,"#c82d66");
    this.drawButton("pageNext",845.9,612.2,82.1,82,"page-next",false,this.page===3?.4:1);
  };

  Game.prototype.drawCell = function (color, x, y, alpha) {
    var ctx=this.ctx;ctx.save();ctx.globalAlpha=alpha==null?1:alpha;
    this.image(color==null?"emptyCell":"block"+color,x,y,C.CELL_W,C.CELL_H);ctx.restore();
  };

  Game.prototype.drawPiece = function (piece, alpha) {
    var ctx=this.ctx,scale=piece.scale||1,cx=piece.x+piece.boxW/2,cy=piece.y+piece.boxH/2;
    ctx.save();ctx.globalAlpha=alpha==null?1:alpha;ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.translate(-cx,-cy);
    if(scale>1){ctx.shadowColor="rgba(88,28,112,.45)";ctx.shadowBlur=14;ctx.shadowOffsetY=7;}
    for(var i=0;i<piece.cells.length;i+=1)this.image("block"+piece.color,piece.x+piece.cells[i].x*C.CELL_W,piece.y+piece.cells[i].y*C.CELL_H,C.CELL_W,C.CELL_H);
    ctx.restore();
  };

  Game.prototype.clearDragLayer = function () {
    if(this.dragContext&&this.dragCanvas)this.dragContext.clearRect(0,0,this.dragCanvas.width,this.dragCanvas.height);
    if(this.dragCanvas&&this.dragCanvas.style){
      this.dragCanvas.style.transform="translate3d(0,0,0)";
      this.dragCanvas.style.visibility="hidden";
    }
  };

  Game.prototype.positionDragLayer = function (clientX,clientY) {
    if(!this.drag||!this.dragCanvas||!this.dragCanvas.style)return;
    var dx=clientX-this.drag.startClientX,dy=clientY-this.drag.startClientY;
    this.dragCanvas.style.transform="translate3d("+dx+"px,"+dy+"px,0)";
  };

  Game.prototype.drawDragLayer = function () {
    var ctx=this.dragContext,d=this.drag;if(!ctx)return;
    if(!d||this.screen!=="gameplay")return;
    var piece=d.piece,pad=24,layerW=Math.ceil(piece.boxW+pad*2),layerH=Math.ceil(piece.boxH+pad*2);
    var rect=this.canvas.getBoundingClientRect(),scaleX=rect.width/C.WIDTH,scaleY=rect.height/C.HEIGHT;
    if(this.dragCanvas.width!==layerW)this.dragCanvas.width=layerW;
    if(this.dragCanvas.height!==layerH)this.dragCanvas.height=layerH;
    ctx.clearRect(0,0,layerW,layerH);ctx.imageSmoothingEnabled=true;
    if(this.dragCanvas.style){
      this.dragCanvas.style.left=((piece.x-pad)*scaleX)+"px";
      this.dragCanvas.style.top=((piece.y-pad)*scaleY)+"px";
      this.dragCanvas.style.width=(layerW*scaleX)+"px";
      this.dragCanvas.style.height=(layerH*scaleY)+"px";
      this.dragCanvas.style.transform="translate3d(0,0,0)";
      this.dragCanvas.style.visibility="visible";
    }
    ctx.save();ctx.shadowColor="rgba(65,18,88,.48)";ctx.shadowBlur=14;ctx.shadowOffsetY=7;
    for(var i=0;i<piece.cells.length;i+=1){
      var cell=piece.cells[i],img=this.loader.get("block"+piece.color);
      if(img)ctx.drawImage(img,pad+cell.x*C.CELL_W,pad+cell.y*C.CELL_H,C.CELL_W,C.CELL_H);
    }
    ctx.restore();
  };

  Game.prototype.drawCandidate = function () {
    if(!this.drag||!this.drag.candidate)return;
    var ctx=this.ctx,s=this.levelState,piece=this.drag.piece,c=this.drag.candidate,pulse=.72+.2*Math.sin(performance.now()/95);
    var baseX=s.originX+c.x*C.CELL_W,baseY=s.originY+c.y*C.CELL_H;
    if(this.drag.valid){
      ctx.save();ctx.globalAlpha=.5;
      for(var i=0;i<piece.cells.length;i+=1){
        var cell=piece.cells[i];this.image("block"+piece.color,baseX+cell.x*C.CELL_W,baseY+cell.y*C.CELL_H,C.CELL_W,C.CELL_H);
      }
      ctx.restore();
    }
    var glow=this.getCandidateGlow(piece,this.drag.valid);
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=pulse;
    ctx.drawImage(glow.canvas,baseX-glow.pad,baseY-glow.pad);ctx.restore();
  };

  Game.prototype.getCandidateGlow = function (piece,valid) {
    var shape="";for(var i=0;i<piece.cells.length;i+=1)shape+=piece.cells[i].x+","+piece.cells[i].y+";";
    var key=piece.color+"|"+(valid?1:0)+"|"+shape,cached=this.candidateGlowCache[key];if(cached)return cached;
    var pad=28,canvas=document.createElement("canvas");
    canvas.width=Math.ceil(piece.boxW+pad*2);canvas.height=Math.ceil(piece.boxH+pad*2);
    var ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.shadowBlur=valid?22:16;ctx.shadowColor=valid?"#62ff95":"#ff416b";
    ctx.fillStyle=valid?"rgba(65,255,134,.56)":"rgba(255,44,92,.52)";ctx.strokeStyle=valid?"#d9ffe5":"#ffd1dc";ctx.lineWidth=2.5;
    for(i=0;i<piece.cells.length;i+=1){
      var cell=piece.cells[i],x=pad+cell.x*C.CELL_W,y=pad+cell.y*C.CELL_H;
      roundedRect(ctx,x+2,y+2,C.CELL_W-4,C.CELL_H-4,6);ctx.fill();ctx.stroke();
    }
    cached={canvas:canvas,pad:pad};this.candidateGlowCache[key]=cached;return cached;
  };

  Game.prototype.drawHint = function () {
    var s=this.levelState,p=s.hintPiece;if(!p||s.hintTime<=0||p.placed)return;
    var ctx=this.ctx,pulse=.62+.38*Math.sin(performance.now()/110);
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.shadowColor="#fff170";ctx.shadowBlur=24;ctx.globalAlpha=pulse;
    p.cells.forEach(function(c){var x=p.x+c.x*C.CELL_W,y=p.y+c.y*C.CELL_H;ctx.strokeStyle="#fff9c8";ctx.lineWidth=3.5;roundedRect(ctx,x+1,y+1,C.CELL_W-2,C.CELL_H-2,6);ctx.stroke();});
    p.targetCells.forEach(function(c){var x=s.originX+c.x*C.CELL_W,y=s.originY+c.y*C.CELL_H;ctx.strokeStyle="#fff4a6";ctx.lineWidth=4;roundedRect(ctx,x+1,y+1,C.CELL_W-2,C.CELL_H-2,6);ctx.stroke();});
    ctx.restore();
  };

  Game.prototype.drawTutorial = function () {
    var s=this.levelState;if(!s||s.tutorial<=0||!s.pieces.length)return;
    var p=s.pieces[0],t=performance.now()/700,fromX=p.trayX+p.boxW/2,fromY=p.trayY+p.boxH/2;
    var toX=s.originX+p.targetAnchor.x*C.CELL_W+p.boxW/2,toY=s.originY+p.targetAnchor.y*C.CELL_H+p.boxH/2,q=(Math.sin(t-Math.PI/2)+1)/2;
    var x=fromX+(toX-fromX)*q,y=fromY+(toY-fromY)*q,ctx=this.ctx;
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.strokeStyle="rgba(255,245,170,.9)";ctx.lineWidth=5;ctx.setLineDash([10,10]);
    ctx.beginPath();ctx.moveTo(fromX,fromY);ctx.lineTo(toX,toY);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle="rgba(255,255,255,.92)";ctx.shadowColor="#ffd85c";ctx.shadowBlur=20;ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.fill();ctx.restore();
  };

  Game.prototype.drawGameplay = function () {
    var s=this.levelState,ctx=this.ctx;if(!s)return;
    this.image("gameplayBg",0,0,1280,720);this.particles.draw(ctx,true);
    s.source.cells.forEach(function(c){var occupied=s.occupied[cellKey(c.x,c.y)];this.drawCell(occupied===undefined?null:occupied,s.originX+c.x*C.CELL_W,s.originY+c.y*C.CELL_H);},this);
    s.pieces.forEach(function(p){if(!p.placed&&(!this.drag||this.drag.piece!==p))this.drawPiece(p);},this);
    this.drawHint();this.drawCandidate();
    this.drawTutorial();
    this.drawButton("hint",1094.3,242,103.7,83.6,"game-hint",true);this.drawButton("back",12.5,12.6,69.8,71,"game-back",false);this.drawButton("restart",1102.7,12.6,69.9,68.6,"game-restart",false);
    this.drawButton(this.save.muted?"audioOff":"audioOn",1191.6,12.6,70.3,68.6,"game-audio",false);
    this.drawCenteredText("LEVEL "+s.number,C.TEXT.gameplayLevel.x,C.TEXT.gameplayLevel.y,C.TEXT.gameplayLevel.size,C.TEXT.gameplayLevel.color,C.TEXT.gameplayLevel.outline,C.TEXT.gameplayLevel.outlineWidth);
    this.drawConfiguredText(Math.floor(s.displayScore).toLocaleString("en-US"),C.TEXT.gameplayScore,"left");
    var pulse=s.remaining<=10?1+Math.sin(performance.now()/90)*.04:1;
    ctx.save();ctx.translate(C.TEXT.gameplayTime.x,C.TEXT.gameplayTime.y);ctx.scale(pulse,pulse);this.drawText(formatTime(s.remaining),0,0,C.TEXT.gameplayTime.size,C.TEXT.gameplayTime.color,"left");ctx.restore();
    this.withButtonTransform("game-hint",1094.3,242,103.7,83.6,true,function(){
      this.drawConfiguredText(s.hints>0?s.hints:"AD",s.hints>0?C.TEXT.hintNumber:C.TEXT.hintAd,"left");
    });
    if(s.intro>0){ctx.save();ctx.fillStyle="rgba(45,12,58,"+(s.intro*.25)+")";ctx.fillRect(0,0,1280,720);ctx.restore();}
  };

  Game.prototype.drawComplete = function () {
    var s=this.levelState,ctx=this.ctx;this.drawGameplay();ctx.save();ctx.fillStyle="rgba(10,4,18,.68)";ctx.fillRect(0,0,1280,720);ctx.restore();
    this.particles.draw(ctx,false,true);
    if(s.resultDelay>0)return;
    this.image("completePanel",287.6,124.9,704.7,470.1);
    this.drawButton("completeHome",503.7,478.4,74.2,72.9,"complete-home",false);this.drawButton("completeNext",586.6,478.4,200.1,70.8,"complete-next",true);this.drawButton("completeRestart",795.7,476.9,72.9,72.4,"complete-restart",false);
    this.drawConfiguredText(Math.floor(s.resultDisplay).toLocaleString("en-US"),C.TEXT.completeScore,"center");
    this.drawConfiguredText(formatTime(s.resultElapsed),C.TEXT.completeTime,"left");
  };

  Game.prototype.drawGameOver = function () {
    var s=this.levelState,ctx=this.ctx;this.drawGameplay();ctx.save();ctx.fillStyle="rgba(10,4,18,.7)";ctx.fillRect(0,0,1280,720);ctx.restore();
    this.particles.draw(ctx,false,true);
    if(s.resultDelay>0)return;
    this.image("overPanel",322.5,121.9,635,476.3);this.drawButton("overHome",515.1,478.7,166.2,73,"over-home",false);this.drawButton("overRetry",695.8,478.7,168.2,69.8,"over-retry",true);
    this.drawConfiguredText(Math.floor(s.resultScore).toLocaleString("en-US"),C.TEXT.overScore,"center");
    this.drawConfiguredText(formatTime(s.resultElapsed),C.TEXT.overTime,"left");
  };

  Game.prototype.drawAdOverlay = function () {
    if(!C.TEST_ADS||!this.adActive)return;var ctx=this.ctx,elapsed=(performance.now()-this.adStartedAt)/C.TEST_AD_DURATION_MS;
    ctx.save();ctx.fillStyle="rgba(12,5,20,.82)";ctx.fillRect(0,0,1280,720);
    roundedRect(ctx,420,230,440,235,26);ctx.fillStyle="#fff5e7";ctx.fill();ctx.lineWidth=6;ctx.strokeStyle="#8f36bd";ctx.stroke();
    this.drawText("TEST REWARDED AD",640,270,31,"#6b2092","center");
    this.drawText("Simulating a completed ad…",640,326,20,"#4c3156","center");
    roundedRect(ctx,485,380,310,26,13);ctx.fillStyle="#ead8ef";ctx.fill();roundedRect(ctx,485,380,310*clamp(elapsed,0,1),26,13);ctx.fillStyle="#f24fa2";ctx.fill();
    this.drawText("+1 HINT",640,422,20,"#a02478","center");ctx.restore();
  };

  Game.prototype.draw = function () {
    var ctx=this.ctx;ctx.clearRect(0,0,1280,720);
    if(this.screen==="loading")this.drawLoading();else if(this.screen==="title")this.drawTitle();else if(this.screen==="select")this.drawSelect();
    else if(this.screen==="gameplay")this.drawGameplay();else if(this.screen==="complete")this.drawComplete();else if(this.screen==="gameover")this.drawGameOver();
    this.drawAdOverlay();
    if(this.fade>0){ctx.save();ctx.globalAlpha=this.fade;ctx.fillStyle="#160b20";ctx.fillRect(0,0,1280,720);ctx.restore();}
  };

  Game.prototype.loop = function (now) {
    var raw=Math.max(0,(now-this.lastTime)/1000);this.lastTime=now;var dt=Math.min(.05,raw);
    this.update(raw,dt);this.draw();requestAnimationFrame(this.loop.bind(this));
  };

  window.addEventListener("DOMContentLoaded",function(){window.pixelTetrixTrails=new Game(document.getElementById("game"));});
}());
