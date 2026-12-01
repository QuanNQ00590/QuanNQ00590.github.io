(function () {
  "use strict";
  var GOLD = ["#fff4b0", "#ffd55b", "#ffad32", "#ff72d1", "#72efff", "#bd85ff"];

  function ParticleField() {
    this.items = [];
    this.pool = [];
    this.drawGroups = Object.create(null);
    this.drawColors = [];
    this.mode = "menu";
    this.time = 0;
  }
  ParticleField.prototype.take = function () { return this.pool.pop() || {}; };
  ParticleField.prototype.release = function (p) {
    if (this.pool.length < PTT.CONFIG.PARTICLES.poolSize) this.pool.push(p);
  };
  ParticleField.prototype.setMode = function (mode) {
    this.mode = mode;
    var target = mode === "gameplay" ? PTT.CONFIG.PARTICLES.ambientGameplay : PTT.CONFIG.PARTICLES.ambientMenu;
    var ambientCount=0;
    for(var i=0;i<this.items.length;i+=1)if(this.items[i].ambient)ambientCount+=1;
    while (ambientCount < target) { this.spawnAmbient(true);ambientCount+=1; }
  };
  ParticleField.prototype.spawnAmbient = function (initial) {
    var p = this.take(), glint = Math.random() < 0.22;
    p.ambient = true;
    p.kind = glint ? "glint" : (Math.random() < 0.28 ? "fleck" : "mote");
    p.x = Math.random() * 1280;
    p.y = initial ? Math.random() * 720 : 740;
    p.vx = (Math.random() - .5) * 5;
    p.vy = -(5 + Math.random() * 13);
    p.size = glint ? 2.8 + Math.random() * 5.4 : 1.2 + Math.random() * 4.5;
    p.alpha = .18 + Math.random() * .56;
    p.phase = Math.random() * Math.PI * 2;
    p.twinkle = .7 + Math.random() * 2.4;
    p.color = GOLD[(Math.random() * GOLD.length) | 0];
    p.life = Infinity;
    this.items.push(p);
  };
  ParticleField.prototype.burst = function (x, y, color, count, style) {
    for (var i = 0; i < count; i += 1) {
      var p = this.take(), angle = Math.random() * Math.PI * 2, speed = 45 + Math.random() * 180;
      p.ambient = false;
      p.kind = style === "confetti" ? (Math.random() < .42 ? "glint" : "confetti") : (Math.random() < .3 ? "glint" : "fleck");
      p.x = x + (Math.random() - .5) * 18;
      p.y = y + (Math.random() - .5) * 18;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - (style === "confetti" ? 80 : 15);
      p.gravity = style === "confetti" ? 145 : 55;
      p.size = 2.5 + Math.random() * (style === "confetti" ? 8 : 5);
      p.alpha = .75 + Math.random() * .25;
      p.phase = Math.random() * Math.PI * 2;
      p.twinkle = 4 + Math.random() * 5;
      p.color = color || GOLD[i % GOLD.length];
      p.life = .65 + Math.random() * (style === "confetti" ? 1.8 : .7);
      p.maxLife = p.life;
      p.spin = (Math.random() - .5) * 9;
      this.items.push(p);
    }
  };
  ParticleField.prototype.celebrate = function () {
    for (var i = 0; i < 5; i += 1) this.burst(470 + i * 92, 285 + (i % 2) * 70, GOLD[i], 30, "confetti");
  };
  ParticleField.prototype.gameOver = function () {
    this.burst(680, 280, "#a56af4", PTT.CONFIG.PARTICLES.gameOverBurst, "confetti");
  };
  ParticleField.prototype.update = function (dt) {
    this.time += dt;
    var target = this.mode === "gameplay" ? PTT.CONFIG.PARTICLES.ambientGameplay : PTT.CONFIG.PARTICLES.ambientMenu;
    var ambientCount = 0;
    for (var i = this.items.length - 1; i >= 0; i -= 1) {
      var p = this.items[i];
      if (p.ambient) {
        ambientCount += 1;
        p.x += p.vx * dt + Math.sin(this.time * .55 + p.phase) * 2.2 * dt;
        p.y += p.vy * dt;
        if (p.y < -20) { p.y = 740; p.x = Math.random() * 1280; }
      } else {
        p.life -= dt;
        p.vy += (p.gravity || 0) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.phase += (p.spin || 0) * dt;
        if (p.life <= 0) {
          var last=this.items.pop();
          if(i<this.items.length)this.items[i]=last;
          this.release(p);
        }
      }
    }
    while (ambientCount < target) { this.spawnAmbient(false); ambientCount += 1; }
  };
  ParticleField.prototype.drawLightRays = function (ctx, strength) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    var sweep = ((this.time * 24) % 1700) - 300;
    var grad = ctx.createLinearGradient(sweep - 180, 0, sweep + 250, 720);
    grad.addColorStop(0, "rgba(255,230,150,0)");
    grad.addColorStop(.5, "rgba(255,235,174," + (strength || .08) + ")");
    grad.addColorStop(1, "rgba(255,220,130,0)");
    ctx.fillStyle = grad;
    ctx.transform(1, 0, -.28, 1, 0, 0);
    ctx.fillRect(-250, 0, 1850, 720);
    ctx.restore();
  };
  ParticleField.prototype.draw = function (ctx, gameplay, burstsOnly) {
    if (!burstsOnly) this.drawLightRays(ctx, gameplay ? .045 : .085);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Reuse color/kind buckets so fill styles and canvas transforms are changed
    // in batches instead of for every individual particle.
    for(var colorIndex=0;colorIndex<this.drawColors.length;colorIndex+=1){
      var oldGroup=this.drawGroups[this.drawColors[colorIndex]];
      oldGroup.mote.length=0;oldGroup.glint.length=0;oldGroup.fleck.length=0;oldGroup.confetti.length=0;
    }
    for (var i = 0; i < this.items.length; i += 1) {
      var p = this.items[i];
      if (burstsOnly && p.ambient) continue;
      if(p.x < -24 || p.x > 1304 || p.y < -24 || p.y > 744)continue;
      var fade = p.ambient ? 1 : Math.max(0, p.life / p.maxLife);
      var pulse = .58 + .42 * Math.sin(this.time * p.twinkle + p.phase);
      var alpha = p.alpha * fade * (p.kind === "glint" ? (.55 + pulse) : 1);
      if (gameplay && p.ambient && p.x > 420 && p.x < 1080 && p.y > 95 && p.y < 510) alpha *= .32;
      p.drawAlpha=Math.min(1,alpha);
      var group=this.drawGroups[p.color];
      if(!group){group=this.drawGroups[p.color]={mote:[],glint:[],fleck:[],confetti:[]};this.drawColors.push(p.color);}
      group[p.kind].push(p);
    }

    for(var groupIndex=0;groupIndex<this.drawColors.length;groupIndex+=1){
      var color=this.drawColors[groupIndex],drawGroup=this.drawGroups[color];
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=color;
      for(var moteIndex=0;moteIndex<drawGroup.mote.length;moteIndex+=1){
        var mote=drawGroup.mote[moteIndex];ctx.globalAlpha=mote.drawAlpha;
        ctx.beginPath();ctx.arc(mote.x,mote.y,mote.size,0,Math.PI*2);ctx.fill();
      }
      for(var glintIndex=0;glintIndex<drawGroup.glint.length;glintIndex+=1){
        var glint=drawGroup.glint[glintIndex],gc=Math.cos(glint.phase),gs=Math.sin(glint.phase);ctx.globalAlpha=glint.drawAlpha;
        ctx.setTransform(gc,gs,-gs,gc,glint.x,glint.y);
        ctx.fillRect(-glint.size*2.1,-.75,glint.size*4.2,1.5);ctx.fillRect(-.75,-glint.size*2.1,1.5,glint.size*4.2);
        ctx.beginPath();ctx.arc(0,0,glint.size*.72,0,Math.PI*2);ctx.fill();
      }
      for(var fleckIndex=0;fleckIndex<drawGroup.fleck.length;fleckIndex+=1){
        var fleck=drawGroup.fleck[fleckIndex],fc=Math.cos(fleck.phase),fs=Math.sin(fleck.phase);ctx.globalAlpha=fleck.drawAlpha;
        ctx.setTransform(fc,fs,-fs,fc,fleck.x,fleck.y);ctx.fillRect(-fleck.size/2,-fleck.size/2,fleck.size,fleck.size);
      }
      for(var confettiIndex=0;confettiIndex<drawGroup.confetti.length;confettiIndex+=1){
        var confetti=drawGroup.confetti[confettiIndex],cc=Math.cos(confetti.phase),cs=Math.sin(confetti.phase);ctx.globalAlpha=confetti.drawAlpha;
        ctx.setTransform(cc,cs,-cs,cc,confetti.x,confetti.y);ctx.fillRect(-confetti.size/2,-confetti.size*.85,confetti.size,confetti.size*1.7);
      }
    }
    ctx.restore();
  };
  PTT.ParticleField = ParticleField;
}());
