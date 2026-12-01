'use strict';

// Player movement, feedback, canvas rendering, input, and main loop.
// ---------- Gameplay ----------
function createSplash(x,y) {
  for (let i=0;i<5;i++) {
    particles.push({
      x:x+tileSize/2,y:y+tileSize/2,
      vx:(Math.random()-.5)*6,vy:(Math.random()-.5)*6,
      size:Math.random()*4+2,alpha:1
    });
  }
}


// ---------- V25 lightweight procedural audio ----------
// No external audio assets are required. Audio is unlocked on the first player
// interaction and then reused for tiny, low-latency movement feedback.
const CP_AUDIO = {
  ctx:null,
  master:null,
  unlocked:false,
  platformMuted:false
};

function cpSetPlatformMuted(muted){
  CP_AUDIO.platformMuted=!!muted;
  if(CP_AUDIO.master && CP_AUDIO.ctx){
    const now=CP_AUDIO.ctx.currentTime;
    CP_AUDIO.master.gain.cancelScheduledValues(now);
    CP_AUDIO.master.gain.setTargetAtTime(CP_AUDIO.platformMuted?0:0.82,now,0.015);
  }
}
window.cpSetPlatformMuted=cpSetPlatformMuted;

function cpEnsureAudio(){
  if(CP_AUDIO.ctx) {
    if(CP_AUDIO.ctx.state==='suspended') CP_AUDIO.ctx.resume().catch(()=>{});
    CP_AUDIO.unlocked=true;
    return CP_AUDIO.ctx;
  }
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx) return null;
    const ctx=new AudioCtx();
    const master=ctx.createGain();
    master.gain.value=CP_AUDIO.platformMuted?0:0.82;
    master.connect(ctx.destination);
    CP_AUDIO.ctx=ctx;
    CP_AUDIO.master=master;
    CP_AUDIO.unlocked=true;
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
    return ctx;
  }catch(_e){
    return null;
  }
}

function cpTone(freq,duration,volume,type='sine',when=0,slideTo=null){
  const ctx=cpEnsureAudio();
  if(!ctx||!CP_AUDIO.master) return;

  const t=ctx.currentTime+when;
  const osc=ctx.createOscillator();
  const gain=ctx.createGain();
  osc.type=type;
  osc.frequency.setValueAtTime(freq,t);
  if(slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40,slideTo),t+duration);

  gain.gain.setValueAtTime(0.0001,t);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002,volume),t+0.007);
  gain.gain.exponentialRampToValueAtTime(0.0001,t+duration);

  osc.connect(gain);
  gain.connect(CP_AUDIO.master);
  osc.start(t);
  osc.stop(t+duration+0.015);
}

function cpPlayTileSound(newPaint){
  // Louder V26 tactile note. New paint receives a brighter upper harmonic.
  const pattern=[0,20,-9,13,-5,24,-12,9];
  const shift=pattern[moveSoundStep++%pattern.length];
  const base=newPaint?525:455;

  cpTone(
    base+shift,
    newPaint?0.060:0.050,
    newPaint?0.175:0.120,
    'sine',
    0,
    (base+shift)*0.90
  );

  if(newPaint){
    cpTone(
      845+shift*0.55,
      0.038,
      0.070,
      'triangle',
      0.003,
      775+shift*0.42
    );
  }
}

function cpPlayStopSound(){
  cpTone(325,0.080,0.150,'sine',0,250);
  cpTone(545,0.060,0.070,'triangle',0.008,470);
}

function cpPlayCompleteSound(){
  // V29: stronger premium completion chime.
  cpTone(523.25,0.125,0.205,'sine',0.000,600);
  cpTone(659.25,0.150,0.195,'sine',0.055,760);
  cpTone(783.99,0.205,0.215,'triangle',0.120,960);
  cpTone(1046.50,0.145,0.085,'sine',0.205,1210);
}

// Final gameplay safety net. Even though accepted boards are validated as fully
// recoverable, we simulate the requested swipe first and confirm its resulting
// exact painted state still has a solution. This prevents a player from ever
// entering a dead state if a future larger board exceeds generation limits.
function isMoveSafe(dx,dy) {
  const {bitIndex,count}=buildBitIndex(grid);
  const mask=maskFromBoard(grid,bitIndex);
  const sim=simulateSlide(grid,player.x,player.y,dx,dy,mask,bitIndex);
  if (!sim.steps) return {legal:false,safe:false};

  // FINAL generator guarantee:
  // every stopping position is in one strongly-connected movement graph and
  // every floor tile belongs to at least one legal slide. Painting does not
  // alter collision, therefore every legal move remains recoverable.
  if (levelGenerationInfo?.structuralGuarantee) {
    return {legal:true,safe:true};
  }

  // Defensive exact check for legacy/fallback maps only.
  const allMask=(1n<<BigInt(count))-1n;
  if (sim.mask===allMask) return {legal:true,safe:true};
  const params=getDifficultyParams(currentDifficulty,currentLevel);
  const path=solveState(grid,sim.x,sim.y,sim.mask,bitIndex,count,Math.floor(params.stateLimit*1.2));
  return {legal:true,safe:!!path};
}

function move(dx,dy) {
  cpEnsureAudio();
  if (gdAdPaused || player.isMoving || levelTransitioning) return;
  if (isBlockedValue(grid[player.y+dy]?.[player.x+dx])) return;

  const safety=isMoveSafe(dx,dy);
  if (!safety.legal) return;
  if (!safety.safe) {
    deadEnd=false;
    if (guidedHintMode && activeHint) {
      // V27 hint is visual-only: keep the screen clean and let the chevrons guide.
      setStatus('');
    } else {
      setStatus('THAT WAY GETS STUCK • TRY ANOTHER DIRECTION','bad');
    }
    updateUI();
    return;
  }

  history.push(makeSnapshot());
  deadEnd=false;
  player.previousHint=guidedHintMode && activeHint ? {...activeHint} : null;
  if (!guidedHintMode) setStatus('');
  player.vx=dx;player.vy=dy;player.isMoving=true;
  moveEasePhase=0;
  moveSoundStep=0;
  updateUI();
}

function checkAfterMove() {
  if (paintedTiles>=totalFloorTiles) return;

  // Accepted FINAL-generator boards already pass recoverability, and every move is still
  // checked before it starts. Do not solve the same state a second time unless
  // the player is actively following hints.
  deadEnd=false;
  if (guidedHintMode) {
    refreshHintAfterPlayerMove(player.previousHint||null);
    player.previousHint=null;
  } else {
    setStatus('');
    updateUI();
  }
}


function spawnBallTrailParticle(){
  const centerX=player.px+tileSize/2;
  const centerY=player.py+tileSize/2;

  // Emit slightly behind movement direction.
  const backX=-player.vx*tileSize*0.19;
  const backY=-player.vy*tileSize*0.19;

  ballTrailParticles.push({
    x:centerX+backX+(Math.random()-.5)*tileSize*.10,
    y:centerY+backY+(Math.random()-.5)*tileSize*.10,
    vx:(Math.random()-.5)*0.35 - player.vx*0.16,
    vy:(Math.random()-.5)*0.35 - player.vy*0.16,
    life:1,
    size:1.8+Math.random()*2.0
  });

  // Keep this deliberately subtle.
  if(ballTrailParticles.length>7){
    ballTrailParticles.splice(0,ballTrailParticles.length-7);
  }
}

function update(dt) {
  arrowAnimOffset=(arrowAnimOffset+.012*dt)%(Math.PI*2);

  if (player.isMoving) {
    ballTrailAccumulator+=dt;
    if(ballTrailAccumulator>=46){
      ballTrailAccumulator=0;
      spawnBallTrailParticle();
    }

    moveEasePhase=Math.min(1,moveEasePhase+.010*dt);
    const eased=.72+.28*Math.sin(moveEasePhase*Math.PI*.5);
    const speed=.0275*dt*eased;
    player.px+=player.vx*speed*tileSize;
    player.py+=player.vy*speed*tileSize;

    const targetPx=(player.x+player.vx)*tileSize;
    const targetPy=(player.y+player.vy)*tileSize;
    const reachedX=(player.vx>0&&player.px>=targetPx)||(player.vx<0&&player.px<=targetPx);
    const reachedY=(player.vy>0&&player.py>=targetPy)||(player.vy<0&&player.py<=targetPy);

    if (reachedX||reachedY) {
      player.x+=player.vx;player.y+=player.vy;
      player.px=player.x*tileSize;player.py=player.y*tileSize;

      const newlyPainted=grid[player.y][player.x]===CELL_FLOOR;
      if (newlyPainted) {
        grid[player.y][player.x]=CELL_PAINTED;
        paintedTiles++;
        paintFlashTimes.set(`${player.x},${player.y}`,performance.now());
        createSplash(player.px,player.py);
        updateUI();
      }

      cpPlayTileSound(newlyPainted);

      if (isBlockedValue(grid[player.y+player.vy]?.[player.x+player.vx])) {
        player.vx=0;player.vy=0;player.isMoving=false;
        ballTrailAccumulator=0;
        cpPlayStopSound();
        updateUI();

        if (paintedTiles>=totalFloorTiles) {
          completeLevel();
        } else {
          setTimeout(checkAfterMove,0);
        }
      }
    }
  }

  for(let i=ballTrailParticles.length-1;i>=0;i--){
    const p=ballTrailParticles[i];
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    p.life-=dt/210;
    if(p.life<=0) ballTrailParticles.splice(i,1);
  }

  for (let i=particles.length-1;i>=0;i--) {
    const p=particles[i];
    p.x+=p.vx;p.y+=p.vy;p.alpha-=.05;
    if (p.alpha<=0) particles.splice(i,1);
  }
}

// ---------- Rendering ----------
// V15 REAL 3D PIPELINE
// The gameplay grid remains 2D, but the presentation is now true WebGL geometry.
// Structural invariants:
// 1) one exact world-space tile = 1 x 1 unit;
// 2) every visible wall has exactly one global height;
// 3) stopper cells can collide without becoming visible geometry;
// 4) connected wall cells share one coplanar top surface and internal faces never exist;
// 5) floor grid lines exist only on paintable floor tiles.

const R3D = {
  floorHeight: 0.20,
  wallHeight: 0.52,
  wallBase: 0.0,
  ballRadius: 0.36,
  gridLift: 0.006,
  contactLift: 0.008,
  bg:[0,0,0,0],
  ready:false,
  program:null,
  buffers:{},
  lastVP:null,
  viewportW:760,
  viewportH:760,
  visibleWalls:new Set(),
  wallRegions:[],
  bounds:null
};

function r3dHex(hex){
  const c=hex.replace('#','');
  const n=parseInt(c.length===3?c.split('').map(v=>v+v).join(''):c,16);
  return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255,1];
}

function r3dMixColor(a,b,t){
  return [
    a[0]+(b[0]-a[0])*t,
    a[1]+(b[1]-a[1])*t,
    a[2]+(b[2]-a[2])*t,
    a[3]+(b[3]-a[3])*t
  ];
}
function r3dLightenColor(c,t){return r3dMixColor(c,[1,1,1,c[3]],t)}
function r3dDarkenColor(c,t){return r3dMixColor(c,[0,0,0,c[3]],t)}
function r3dPainted(x,y){return grid[y]?.[x]===CELL_PAINTED}
function r3dUnpainted(x,y){return grid[y]?.[x]===CELL_FLOOR}
function r3dKey(x,y){return `${x},${y}`}
function r3dPlayable(x,y){const v=grid[y]?.[x];return v===CELL_FLOOR||v===CELL_PAINTED}
function r3dRawWall(x,y){return grid[y]?.[x]===CELL_WALL}
function r3dBlocker(x,y){return grid[y]?.[x]===CELL_BLOCKER}

// V17: renderer no longer infers or guesses visible walls. The generator has
// already classified every collision-only stopper as CELL_BLOCKER. Therefore
// CELL_WALL is always visible geometry and CELL_BLOCKER is never rendered.
function r3dBuildVisibleWalls(){
  const visible=new Set(),regions=[],seen=new Set();
  for(let y=1;y<=mapHeight;y++)for(let x=1;x<=mapWidth;x++){
    if(!r3dRawWall(x,y))continue;
    visible.add(r3dKey(x,y));
    const k=r3dKey(x,y);
    if(seen.has(k))continue;
    const q=[{x,y}],cells=[];seen.add(k);
    while(q.length){
      const p=q.shift();cells.push(p);
      for(const d of DIRS){
        const nx=p.x+d.dx,ny=p.y+d.dy,nk=r3dKey(nx,ny);
        if(nx>=1&&nx<=mapWidth&&ny>=1&&ny<=mapHeight&&r3dRawWall(nx,ny)&&!seen.has(nk)){
          seen.add(nk);q.push({x:nx,y:ny});
        }
      }
    }
    regions.push(cells);
  }
  R3D.visibleWalls=visible;R3D.wallRegions=regions;
}
function r3dWall(x,y){return grid[y]?.[x]===CELL_WALL}
function r3dFootprint(x,y){return r3dPlayable(x,y)||r3dWall(x,y)}

function r3dBuildBounds(){
  r3dBuildVisibleWalls();
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(let y=1;y<=mapHeight;y++)for(let x=1;x<=mapWidth;x++){
    if(!r3dFootprint(x,y))continue;
    minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  }
  if(!Number.isFinite(minX)){minX=1;minY=1;maxX=mapWidth;maxY=mapHeight}
  R3D.bounds={minX,minY,maxX,maxY};return R3D.bounds;
}

function r3dCompile(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'shader compile failed');
  return s;
}
function r3dInit(){
  if(R3D.ready)return;
  const vs=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNormal;
  uniform mat4 uMVP;
  uniform mat4 uModel;
  out vec3 vNormal;
  out vec3 vWorld;
  void main(){
    vec4 w=uModel*vec4(aPos,1.0);
    vWorld=w.xyz;
    vNormal=mat3(uModel)*aNormal;
    gl_Position=uMVP*vec4(aPos,1.0);
  }`;
  const fs=`#version 300 es
  precision highp float;
  in vec3 vNormal;
  in vec3 vWorld;
  uniform vec4 uColor;
  uniform vec3 uLightDir;
  uniform float uUnlit;
  out vec4 outColor;
  void main(){
    vec3 n=normalize(vNormal);
    float nd=max(dot(n,normalize(uLightDir)),0.0);
    float light=mix(1.0,0.70+0.38*nd,1.0-uUnlit);
    outColor=vec4(uColor.rgb*light,uColor.a);
  }`;
  const prog=gl.createProgram();
  gl.attachShader(prog,r3dCompile(gl.VERTEX_SHADER,vs));
  gl.attachShader(prog,r3dCompile(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog)||'program link failed');
  R3D.program=prog;
  R3D.u={mvp:gl.getUniformLocation(prog,'uMVP'),model:gl.getUniformLocation(prog,'uModel'),color:gl.getUniformLocation(prog,'uColor'),light:gl.getUniformLocation(prog,'uLightDir'),unlit:gl.getUniformLocation(prog,'uUnlit')};
  R3D.ready=true;
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
}

function m4Identity(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])}
function m4Mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){o[c*4+r]=a[0*4+r]*b[c*4+0]+a[1*4+r]*b[c*4+1]+a[2*4+r]*b[c*4+2]+a[3*4+r]*b[c*4+3]}return o}
function v3Norm(v){const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]}
function v3Cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function v3Sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function v3Dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function m4LookAt(eye,target,up){
  const z=v3Norm(v3Sub(eye,target)),x=v3Norm(v3Cross(up,z)),y=v3Cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-v3Dot(x,eye),-v3Dot(y,eye),-v3Dot(z,eye),1]);
}
function m4Ortho(l,r,b,t,n,f){const o=m4Identity();o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);return o}
function m4Translate(x,y,z){const o=m4Identity();o[12]=x;o[13]=y;o[14]=z;return o}
function m4Scale(x,y,z){const o=m4Identity();o[0]=x;o[5]=y;o[10]=z;return o}

function r3dMesh(vertices,normals){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  const nb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);return{vao,count:vertices.length/3};
}
function r3dQuad(a,b,c,d,n){return r3dMesh([...a,...b,...c,...a,...c,...d],[...n,...n,...n,...n,...n,...n])}
function r3dBoxMesh(){
  const v=[],n=[];const q=(a,b,c,d,no)=>{v.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)n.push(...no)};
  q([-0.5,0.5,-0.5],[0.5,0.5,-0.5],[0.5,0.5,0.5],[-0.5,0.5,0.5],[0,1,0]);
  q([-0.5,-0.5,0.5],[0.5,-0.5,0.5],[0.5,0.5,0.5],[-0.5,0.5,0.5],[0,0,1]);
  q([0.5,-0.5,-0.5],[0.5,0.5,-0.5],[0.5,0.5,0.5],[0.5,-0.5,0.5],[1,0,0]);
  q([-0.5,-0.5,-0.5],[-0.5,-0.5,0.5],[-0.5,0.5,0.5],[-0.5,0.5,-0.5],[-1,0,0]);
  q([-0.5,-0.5,-0.5],[0.5,-0.5,-0.5],[0.5,0.5,-0.5],[-0.5,0.5,-0.5],[0,0,-1]);
  return r3dMesh(v,n);
}
function r3dSphereMesh(lat=18,lon=24){
  const v=[],n=[];
  const p=(a,b)=>{const th=a*Math.PI/lat,ph=b*2*Math.PI/lon;return[Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)]};
  for(let a=0;a<lat;a++)for(let b=0;b<lon;b++){
    const p00=p(a,b),p10=p(a+1,b),p11=p(a+1,b+1),p01=p(a,b+1);
    for(const pt of [p00,p10,p11,p00,p11,p01]){v.push(...pt);n.push(...pt)}
  }
  return r3dMesh(v,n);
}
function r3dDiscMesh(seg=32){const v=[],n=[];for(let i=0;i<seg;i++){const a=i*2*Math.PI/seg,b=(i+1)*2*Math.PI/seg;v.push(0,0,0,Math.cos(a),0,Math.sin(a),Math.cos(b),0,Math.sin(b));for(let k=0;k<3;k++)n.push(0,1,0)}return r3dMesh(v,n)}
function r3dEnsureMeshes(){if(!R3D.meshes){R3D.meshes={box:r3dBoxMesh(),sphere:r3dSphereMesh(),disc:r3dDiscMesh()}}}

// ---------- fully adaptive viewport sizing ----------
// The board has no fixed display resolution. It always becomes the largest
// square that fits in the board-stage space left by the live UI.
const cpBoardStage=document.querySelector('.board-stage');
const cpCanvasStack=document.querySelector('.canvas-stack');
let cpLastBoardSize=0;

function cpFitBoardToViewport(){
  if(!cpBoardStage||!cpCanvasStack) return;

  const style=getComputedStyle(cpBoardStage);
  const padX=(parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0);
  const padY=(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0);
  const availableW=Math.max(1,cpBoardStage.clientWidth-padX);
  const availableH=Math.max(1,cpBoardStage.clientHeight-padY);
  const size=Math.max(1,Math.floor(Math.min(availableW,availableH)));

  if(size!==cpLastBoardSize){
    cpLastBoardSize=size;
    cpCanvasStack.style.width=size+'px';
    cpCanvasStack.style.height=size+'px';
  }
}

if(cpBoardStage&&cpCanvasStack){
  if(typeof ResizeObserver!=='undefined'){
    const cpBoardObserver=new ResizeObserver(cpFitBoardToViewport);
    cpBoardObserver.observe(cpBoardStage);
  }
  window.addEventListener('resize',cpFitBoardToViewport,{passive:true});
  window.addEventListener('orientationchange',()=>requestAnimationFrame(cpFitBoardToViewport),{passive:true});
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',cpFitBoardToViewport,{passive:true});
  }
  requestAnimationFrame(cpFitBoardToViewport);
}

function r3dResize(){
  cpFitBoardToViewport();
  const dpr=Math.min(2,window.devicePixelRatio||1);const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;fxCanvas.width=w;fxCanvas.height=h}
  R3D.viewportW=w;R3D.viewportH=h;gl.viewport(0,0,w,h);
}
function r3dCamera(){
  const b=r3dBuildBounds();
  const cx=(b.minX+b.maxX+1)/2,cz=(b.minY+b.maxY+1)/2;
  const cols=b.maxX-b.minX+1,rows=b.maxY-b.minY+1;
  const span=Math.max(cols,rows);

  // V24: fixed straight orthographic composition. The camera remains mostly
  // top-down like the reference; depth comes from clean side faces and shadows.
  const eye=[cx, span*2.38, cz+span*0.92];
  const target=[cx,0.04,cz+span*0.025];
  const view=m4LookAt(eye,target,[0,1,0]);

  const aspect=R3D.viewportW/R3D.viewportH;
  const half=Math.max(3.00,span*0.60+0.80);
  const halfX=aspect>=1?half*aspect:half;
  const halfY=aspect>=1?half:half/aspect;
  const proj=m4Ortho(-halfX,halfX,-halfY,halfY,0.1,100);
  const vp=m4Mul(proj,view);
  R3D.lastVP=vp;
  return vp;
}
function r3dDrawMesh(mesh,model,color,vp,unlit=0){
  gl.useProgram(R3D.program);gl.bindVertexArray(mesh.vao);
  const mvp=m4Mul(vp,model);gl.uniformMatrix4fv(R3D.u.mvp,false,mvp);gl.uniformMatrix4fv(R3D.u.model,false,model);gl.uniform4fv(R3D.u.color,color);gl.uniform3fv(R3D.u.light,new Float32Array([-0.55,0.90,0.45]));gl.uniform1f(R3D.u.unlit,unlit);gl.drawArrays(gl.TRIANGLES,0,mesh.count);gl.bindVertexArray(null);
}

function r3dDrawBoardShadow(vp){
  const shadow=[0.16,0.13,0.10,0.095];
  const y=-R3D.floorHeight-0.018;
  for(let gy=1;gy<=mapHeight;gy++)for(let gx=1;gx<=mapWidth;gx++){
    if(!r3dFootprint(gx,gy))continue;
    const model=m4Mul(
      m4Translate(gx+0.045,y,gy+0.070),
      m4Scale(1.045,0.012,1.060)
    );
    r3dDrawMesh(R3D.meshes.box,model,shadow,vp,1);
  }
}

function r3dDrawGround(vp){
  const floorTop=r3dHex('#526575');
  const slabSide=r3dHex('#6E706A');
  const paintTop=r3dLightenColor(r3dHex(palette.paint),0.025);

  // Physical base: consistent slab thickness on every board/wall footprint cell.
  for(let y=1;y<=mapHeight;y++)for(let x=1;x<=mapWidth;x++){
    if(!r3dFootprint(x,y))continue;
    const model=m4Mul(
      m4Translate(x+0.5,-R3D.floorHeight/2,y+0.5),
      m4Scale(1,R3D.floorHeight,1)
    );
    r3dDrawMesh(R3D.meshes.box,model,slabSide,vp,0.30);
  }

  // UNPAINTED tiles remain visibly tiled.
  for(let y=1;y<=mapHeight;y++)for(let x=1;x<=mapWidth;x++){
    if(!r3dUnpainted(x,y))continue;
    const model=m4Mul(
      m4Translate(x+0.5,0.006,y+0.5),
      m4Scale(0.992,0.012,0.992)
    );
    r3dDrawMesh(R3D.meshes.box,model,floorTop,vp,0.28);
  }

  // PAINTED tiles form a visually continuous surface. Internal seams remain hidden.
  // Newly painted cells get only a very short brightness pulse, then settle into
  // the same plain merged color as the rest of the painted region.
  const now=performance.now();
  for(let y=1;y<=mapHeight;y++)for(let x=1;x<=mapWidth;x++){
    if(!r3dPainted(x,y))continue;

    const key=`${x},${y}`;
    const started=paintFlashTimes.get(key);
    let c=paintTop;
    if(started!==undefined){
      const age=now-started;
      if(age<115){
        const t=age/115;
        const glow=(1-t)*0.13;
        c=r3dLightenColor(paintTop,glow);
      }else{
        paintFlashTimes.delete(key);
      }
    }

    // V28 completion sweep: a soft diagonal highlight travels across the fully painted board.
    if(completionStartedAt>0){
      const elapsed=performance.now()-completionStartedAt;
      if(elapsed>=0 && elapsed<=COMPLETION_SWEEP_MS){
        const progress=elapsed/COMPLETION_SWEEP_MS;
        const span=Math.max(1,mapWidth+mapHeight);
        const tilePhase=(x+y)/span;
        const sweepPos=-0.08+progress*1.28;
        const d=Math.abs(tilePhase-sweepPos);

        if(d<0.105){
          // Narrow bright center with a softer outer halo.
          const strength=(1-d/0.105);
          const eased=strength*strength*(3-2*strength);
          c=r3dLightenColor(c,0.12+0.34*eased);
        }
      }
    }

    const model=m4Mul(
      m4Translate(x+0.5,0.012,y+0.5),
      m4Scale(1.008,0.024,1.008)
    );
    r3dDrawMesh(R3D.meshes.box,model,c,vp,0.86);
  }

  // Subtle grid only on remaining UNPAINTED floor.
  // A boundary line is also kept where an unpainted area meets paint, but never
  // inside the painted region itself.
  const gridLine=[0.20,0.255,0.295,0.34];
  const boundaryLine=[0.18,0.21,0.23,0.16];
  const w=0.020;

  for(let y=1;y<=mapHeight;y++)for(let x=1;x<=mapWidth;x++){
    if(!r3dPlayable(x,y))continue;

    if(r3dPlayable(x+1,y)){
      const bothPainted=r3dPainted(x,y)&&r3dPainted(x+1,y);
      if(!bothPainted){
        const c=(r3dPainted(x,y)||r3dPainted(x+1,y))?boundaryLine:gridLine;
        r3dDrawMesh(
          R3D.meshes.box,
          m4Mul(m4Translate(x+1,0.031,y+0.5),m4Scale(w,0.009,0.94)),
          c,vp,1
        );
      }
    }

    if(r3dPlayable(x,y+1)){
      const bothPainted=r3dPainted(x,y)&&r3dPainted(x,y+1);
      if(!bothPainted){
        const c=(r3dPainted(x,y)||r3dPainted(x,y+1))?boundaryLine:gridLine;
        r3dDrawMesh(
          R3D.meshes.box,
          m4Mul(m4Translate(x+0.5,0.031,y+1),m4Scale(0.94,0.009,w)),
          c,vp,1
        );
      }
    }
  }

  // Reference-style top lip: only the FAR/UPPER exposed edges receive a
  // cream cap.  This is deliberately not a frame around the board.
  const lipTop=r3dHex('#E8E4D5');
  const lipSide=r3dHex('#77786F');
  for(let y=1;y<=mapHeight;y++)for(let x=1;x<=mapWidth;x++){
    if(!r3dFootprint(x,y))continue;

    // Far edge: a shallow cream top surface, like the reference game.
    if(!r3dFootprint(x,y-1)){
      const top=m4Mul(
        m4Translate(x+0.5,0.045,y+0.020),
        m4Scale(1.015,0.070,0.145)
      );
      r3dDrawMesh(R3D.meshes.box,top,lipTop,vp,0.78);
    }

    // Exposed vertical faces stay neutral/dark instead of becoming cream
    // rails. These slim faces make the board read as one raised slab.
    if(!r3dFootprint(x-1,y)){
      const side=m4Mul(
        m4Translate(x+0.018,-R3D.floorHeight*0.38,y+0.5),
        m4Scale(0.036,R3D.floorHeight*0.78,1.00)
      );
      r3dDrawMesh(R3D.meshes.box,side,lipSide,vp,0.42);
    }
    if(!r3dFootprint(x+1,y)){
      const side=m4Mul(
        m4Translate(x+0.982,-R3D.floorHeight*0.38,y+0.5),
        m4Scale(0.036,R3D.floorHeight*0.78,1.00)
      );
      r3dDrawMesh(R3D.meshes.box,side,lipSide,vp,0.40);
    }
    if(!r3dFootprint(x,y+1)){
      const side=m4Mul(
        m4Translate(x+0.5,-R3D.floorHeight*0.38,y+0.982),
        m4Scale(1.00,R3D.floorHeight*0.78,0.036)
      );
      r3dDrawMesh(R3D.meshes.box,side,lipSide,vp,0.38);
    }
  }
}

function r3dDrawWalls(vp){
  // Reference-style wall rendering.
  // IMPORTANT: playable cells no longer receive a cream perimeter frame.
  // The blue floor remains one continuous raised slab; cream geometry is
  // reserved for actual generated wall/obstacle cells.
  const creamTop=r3dHex('#EFEBDD');
  const creamBody=r3dHex('#D8D3C4');
  const creamFront=r3dHex('#77786F');
  const creamSide=r3dHex('#85867D');
  const creamHighlight=r3dHex('#F8F5EA');
  const contact=[0.10,0.10,0.09,0.16];

  // Slightly lower and cleaner than the old framed version so the obstacle
  // proportions match the compact toy-like depth in the reference.
  const wallH=0.46;
  const topCapH=0.065;

  const drawBox=(cx,cy,cz,sx,sy,sz,color,unlit=0.58)=>{
    r3dDrawMesh(
      R3D.meshes.box,
      m4Mul(m4Translate(cx,cy,cz),m4Scale(sx,sy,sz)),
      color,vp,unlit
    );
  };

  // Only real CELL_WALL regions are drawn here. Connected cells are merged
  // into a single clean block so long obstacles never show internal seams.
  for(const cells of R3D.wallRegions){
    if(!cells.length) continue;

    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const p of cells){
      minX=Math.min(minX,p.x); maxX=Math.max(maxX,p.x);
      minY=Math.min(minY,p.y); maxY=Math.max(maxY,p.y);
    }

    const w=maxX-minX+1;
    const h=maxY-minY+1;
    const cx=minX+w/2;
    const cz=minY+h/2;

    const southExposed=[...Array(w).keys()].some(i=>r3dPlayable(minX+i,maxY+1));
    const eastExposed=[...Array(h).keys()].some(i=>r3dPlayable(maxX+1,minY+i));
    const northExposed=[...Array(w).keys()].some(i=>r3dPlayable(minX+i,minY-1));
    const westExposed=[...Array(h).keys()].some(i=>r3dPlayable(minX-1,minY+i));

    // Soft floor contact only where a face is actually visible.
    if(southExposed){
      drawBox(cx,0.018,maxY+0.975,Math.max(.92,w-.06),0.012,0.065,contact,1);
    }
    if(eastExposed){
      drawBox(maxX+0.975,0.018,cz,0.065,0.012,Math.max(.92,h-.06),contact,1);
    }

    // Solid cream block body.
    drawBox(cx,wallH/2,cz,w,wallH,h,creamBody,0.43);

    // Visible vertical faces are neutral stone-grey, matching the reference's
    // understated depth instead of the old multi-layer cream border look.
    if(southExposed){
      drawBox(cx,wallH*0.47,maxY+0.975,Math.max(.96,w-.03),wallH*0.90,0.050,creamFront,0.47);
    }
    if(eastExposed){
      drawBox(maxX+0.975,wallH*0.47,cz,0.050,wallH*0.90,Math.max(.96,h-.03),creamFront,0.45);
    }
    if(westExposed){
      drawBox(minX+0.025,wallH*0.47,cz,0.050,wallH*0.90,Math.max(.96,h-.03),creamSide,0.50);
    }
    if(northExposed){
      drawBox(cx,wallH*0.47,minY+0.025,Math.max(.96,w-.03),wallH*0.90,0.050,creamSide,0.52);
    }

    // One uninterrupted cream top. No inset border and no stacked stripe.
    drawBox(cx,wallH+topCapH/2,cz,w,topCapH,h,creamTop,0.88);

    // Very restrained far-edge highlight for the same soft toy/plaster feel.
    if(northExposed){
      drawBox(cx,wallH+topCapH+0.007,minY+0.030,Math.max(.94,w-.06),0.012,0.045,creamHighlight,0.95);
    }
  }
}

function r3dDrawBall(vp){
  const gx=player.px/tileSize+0.5,gz=player.py/tileSize+0.5;

  // Soft compact contact shadow.
  r3dDrawMesh(
    R3D.meshes.disc,
    m4Mul(
      m4Translate(gx+0.020,0.032,gz+0.052),
      m4Scale(R3D.ballRadius*0.74,1,R3D.ballRadius*0.47)
    ),
    [0.065,0.080,0.095,0.24],vp,1
  );

  // Premium neutral grey body. Real 3D lighting gives the lower/right side
  // a darker metallic tone while the top-left stays bright.
  r3dDrawMesh(
    R3D.meshes.sphere,
    m4Mul(
      m4Translate(gx,R3D.ballRadius+0.036,gz),
      m4Scale(R3D.ballRadius,R3D.ballRadius,R3D.ballRadius)
    ),
    r3dHex(palette.ball||'#AEB5BE'),vp,0
  );

  // Soft large highlight.
  r3dDrawMesh(
    R3D.meshes.sphere,
    m4Mul(
      m4Translate(gx-R3D.ballRadius*0.24,R3D.ballRadius*1.56,gz-R3D.ballRadius*0.20),
      m4Scale(R3D.ballRadius*0.13,R3D.ballRadius*0.13,R3D.ballRadius*0.13)
    ),
    [1,1,1,0.76],vp,1
  );

  // Tiny secondary glint gives the ball the polished metallic look from the chosen concept.
  r3dDrawMesh(
    R3D.meshes.sphere,
    m4Mul(
      m4Translate(gx-R3D.ballRadius*0.08,R3D.ballRadius*1.38,gz-R3D.ballRadius*0.30),
      m4Scale(R3D.ballRadius*0.055,R3D.ballRadius*0.055,R3D.ballRadius*0.055)
    ),
    [1,1,1,0.48],vp,1
  );
}

function r3dProject(world,vp){
  const x=world[0],y=world[1],z=world[2];
  const cx=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],cy=vp[1]*x+vp[5]*y+vp[9]*z+vp[13],cw=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
  return {x:(cx/cw*0.5+0.5)*R3D.viewportW,y:(1-(cy/cw*0.5+0.5))*R3D.viewportH};
}
function r3dDrawOverlay(vp){
  fxCtx.clearRect(0,0,fxCanvas.width,fxCanvas.height);

  if(activeHint){
    const a=r3dProject(
      [activeHint.startX+0.5,0.13,activeHint.startY+0.5],
      vp
    );
    const b=r3dProject(
      [activeHint.endX+0.5,0.13,activeHint.endY+0.5],
      vp
    );

    const dx=b.x-a.x,dy=b.y-a.y;
    const len=Math.hypot(dx,dy)||1;
    const ux=dx/len,uy=dy/len;
    const px=-uy,py=ux;

    // Hint sits just in front of the ball and points toward the destination.
    // Three rounded chevrons pulse forward in sequence. No ring, line or text.
    const baseDist=Math.max(25,R3D.viewportW*0.022);
    const spacing=Math.max(15,R3D.viewportW*0.012);
    const chevronW=Math.max(13,R3D.viewportW*0.0105);
    const chevronH=Math.max(8,R3D.viewportW*0.0065);

    // 0..1 repeating travel phase.
    const phase=(arrowAnimOffset/(Math.PI*2))%1;

    fxCtx.save();
    fxCtx.lineCap='round';
    fxCtx.lineJoin='round';
    fxCtx.shadowColor='rgba(255,184,45,.38)';
    fxCtx.shadowBlur=Math.max(5,R3D.viewportW/220);

    for(let i=0;i<3;i++){
      const local=(phase+i*0.20)%1;
      const travel=local*spacing*0.52;
      const dist=baseDist+i*spacing+travel;

      const cx=a.x+ux*dist;
      const cy=a.y+uy*dist;

      // Fade in, stay strong, then softly fade away.
      const fadeIn=Math.min(1,local/0.16);
      const fadeOut=Math.min(1,(1-local)/0.32);
      const alpha=(0.28+0.72*Math.min(fadeIn,fadeOut))*(1-i*0.10);

      fxCtx.globalAlpha=alpha;
      fxCtx.strokeStyle='#FFB72C';
      fxCtx.lineWidth=Math.max(3,R3D.viewportW/330);

      // A V-shaped chevron whose point faces the movement direction.
      const tipX=cx+ux*chevronH;
      const tipY=cy+uy*chevronH;
      const backX=cx-ux*chevronH*0.48;
      const backY=cy-uy*chevronH*0.48;

      fxCtx.beginPath();
      fxCtx.moveTo(backX+px*chevronW,backY+py*chevronW);
      fxCtx.lineTo(tipX,tipY);
      fxCtx.lineTo(backX-px*chevronW,backY-py*chevronW);
      fxCtx.stroke();
    }

    fxCtx.restore();
    fxCtx.globalAlpha=1;
  }

  // Subtle golden movement trail behind the ball.
  for(const p of ballTrailParticles){
    const gx=p.x/tileSize,gz=p.y/tileSize;
    const q=r3dProject([gx,0.12,gz],vp);
    const a=Math.max(0,p.life);

    fxCtx.save();
    fxCtx.globalAlpha=a*0.38;
    fxCtx.shadowColor='rgba(255,188,55,.30)';
    fxCtx.shadowBlur=Math.max(3,R3D.viewportW/320);
    fxCtx.fillStyle='#FFC34A';
    fxCtx.beginPath();
    fxCtx.arc(
      q.x,q.y,
      Math.max(1.15,p.size*(R3D.viewportW/760)),
      0,Math.PI*2
    );
    fxCtx.fill();
    fxCtx.restore();
  }

  for(const p of particles){
    const gx=p.x/tileSize,gz=p.y/tileSize;
    const q=r3dProject([gx,0.14,gz],vp);
    fxCtx.globalAlpha=p.alpha*.6;
    fxCtx.fillStyle=palette.paint;
    fxCtx.beginPath();
    fxCtx.arc(q.x,q.y,Math.max(1.5,p.size*(R3D.viewportW/760)),0,Math.PI*2);
    fxCtx.fill();
  }
  fxCtx.globalAlpha=1;
}

function draw(){
  if(gameScreen.classList.contains('hidden')||!grid.length)return;
  r3dInit();r3dEnsureMeshes();r3dResize();
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const vp=r3dCamera();
  r3dDrawBoardShadow(vp);
  r3dDrawGround(vp);
  r3dDrawWalls(vp);
  r3dDrawBall(vp);
  r3dDrawOverlay(vp);
}

// ---------- Input ----------
window.addEventListener('pointerdown',cpEnsureAudio,{passive:true,once:true});
window.addEventListener('keydown',e=>{
  if (gameScreen.classList.contains('hidden')) return;
  const k=e.key.toLowerCase();
  if (['arrowup','arrowdown','arrowleft','arrowright'].includes(k)) e.preventDefault();
  if (k==='arrowup'||k==='w') move(0,-1);
  if (k==='arrowdown'||k==='s') move(0,1);
  if (k==='arrowleft'||k==='a') move(-1,0);
  if (k==='arrowright'||k==='d') move(1,0);
  if (k==='z') undoMove();
  if (k==='h') showHint();
  if (k==='escape') returnToMenu();
},{passive:false});

let touchStartX=0,touchStartY=0;
canvas.addEventListener('touchstart',e=>{
  touchStartX=e.touches[0].clientX;
  touchStartY=e.touches[0].clientY;
},{passive:true});
canvas.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-touchStartX;
  const dy=e.changedTouches[0].clientY-touchStartY;
  if (Math.abs(dx)>Math.abs(dy)) {
    if (Math.abs(dx)>18) move(dx>0?1:-1,0);
  } else if (Math.abs(dy)>18) {
    move(0,dy>0?1:-1);
  }
},{passive:true});

let lastTime=performance.now();
function gameLoop(now) {
  const dt=Math.min(40,now-lastTime);lastTime=now;
  if(!gdAdPaused) update(dt);
  draw();requestAnimationFrame(gameLoop);
}

initStorage();
requestAnimationFrame(gameLoop);
