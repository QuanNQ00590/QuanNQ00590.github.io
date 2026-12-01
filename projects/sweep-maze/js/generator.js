'use strict';

// Generator V3: dense variable-size maps built on the proven V2 solution-first core.
// The generator keeps exact solving/full recoverability, but grows the route into
// compact room-like silhouettes instead of sparse branch networks.

// ---------- deterministic random ----------
function hashString(str) {
  let h=2166136261>>>0;
  for (let i=0;i<str.length;i++) {
    h^=str.charCodeAt(i);
    h=Math.imul(h,16777619);
  }
  return h>>>0;
}

function mulberry32(seed) {
  let a=seed>>>0;
  return function() {
    a|=0;
    a=(a+0x6D2B79F5)|0;
    let t=Math.imul(a^(a>>>15),1|a);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}

function levelSeed(difficulty,level,attempt=0) {
  return (DIFFICULTY[difficulty].seed ^ hashString(`v3:${difficulty}:${level}:${attempt}`))>>>0;
}

function randInt(rng,min,max) {
  return min+Math.floor(rng()*(max-min+1));
}

function pick(rng,arr) {
  return arr[Math.floor(rng()*arr.length)];
}

function clamp(v,a,b) { return Math.max(a,Math.min(b,v)); }

// ---------- progression ----------
function getDifficultyParams(difficulty,level) {
  const lv=Math.max(1,level|0);
  const pressure=Math.min(1,(lv-1)/65);
  let widthRange,heightRange,floorRange,moveRange,obstacleRange;

  if (difficulty==='easy') {
    if (lv<=5) {
      widthRange=[4,6]; heightRange=[4,7]; floorRange=[12,20]; moveRange=[4,8]; obstacleRange=[0,2];
    } else if (lv<=15) {
      widthRange=[5,7]; heightRange=[5,8]; floorRange=[17,28]; moveRange=[5,10]; obstacleRange=[1,3];
    } else if (lv<=35) {
      widthRange=[5,8]; heightRange=[6,9]; floorRange=[21,34]; moveRange=[6,12]; obstacleRange=[1,4];
    } else {
      widthRange=[6,9]; heightRange=[6,10]; floorRange=[24,39]; moveRange=[7,14]; obstacleRange=[2,5];
    }
  } else if (difficulty==='medium') {
    if (lv<=8) {
      widthRange=[6,8]; heightRange=[6,9]; floorRange=[23,36]; moveRange=[7,13]; obstacleRange=[1,4];
    } else if (lv<=25) {
      widthRange=[7,9]; heightRange=[7,10]; floorRange=[28,43]; moveRange=[8,16]; obstacleRange=[2,5];
    } else {
      widthRange=[7,10]; heightRange=[8,11]; floorRange=[32,49]; moveRange=[10,18]; obstacleRange=[2,6];
    }
  } else {
    if (lv<=8) {
      widthRange=[7,9]; heightRange=[7,10]; floorRange=[30,44]; moveRange=[9,16]; obstacleRange=[2,5];
    } else if (lv<=25) {
      widthRange=[8,10]; heightRange=[8,11]; floorRange=[36,52]; moveRange=[11,19]; obstacleRange=[3,6];
    } else {
      widthRange=[8,11]; heightRange=[9,12]; floorRange=[40,58]; moveRange=[13,22]; obstacleRange=[3,7];
    }
  }

  // Difficulty rises smoothly without forcing every next board to be physically larger.
  const minSolutionMoves=moveRange[0]+Math.floor(pressure*(difficulty==='hard'?3:2));
  const maxSolutionMoves=moveRange[1]+Math.floor(pressure*(difficulty==='hard'?4:3));
  const minTurns=Math.max(2,Math.floor(minSolutionMoves*(difficulty==='easy'?.52:difficulty==='medium'?.60:.66)));
  const minChoicePoints=difficulty==='easy' ? (lv>30?1:0) : difficulty==='medium' ? (lv>10?1:0) : 1;
  const minLegalPerMove=difficulty==='easy' ? 1.30+pressure*.12 : difficulty==='medium' ? 1.48+pressure*.16 : 1.62+pressure*.20;

  return {
    widthRange,heightRange,floorRange,obstacleRange,
    minSolutionMoves,maxSolutionMoves,minTurns,minChoicePoints,minLegalPerMove,
    minBulk:difficulty==='easy'?.72:(difficulty==='medium'?.68:.64),
    minBoxFill:difficulty==='easy'?.62:(difficulty==='medium'?.57:.52),
    pressure,
    stateLimit:difficulty==='easy'?260000:(difficulty==='medium'?390000:600000),
    safeStateLimit:difficulty==='easy'?110000:(difficulty==='medium'?180000:280000),
    attemptLimit:difficulty==='easy'?1000:(difficulty==='medium'?1400:1900)
  };
}

function chooseDimensions(params,rng) {
  let w=randInt(rng,params.widthRange[0],params.widthRange[1]);
  let h=randInt(rng,params.heightRange[0],params.heightRange[1]);
  // Deliberately encourage portrait/wide variation instead of constant squares.
  if (rng()<.38 && w===h) {
    if (rng()<.5 && h<params.heightRange[1]) h++;
    else if (w<params.widthRange[1]) w++;
  }
  return {w,h};
}

function setupMapDimensions(w,h) {
  mapWidth=w; mapHeight=h;
  innerSize=Math.max(w,h);
  gridCount=innerSize+2;
  tileSize=canvas.width/gridCount;
}

function newVoidBoard(w,h) {
  setupMapDimensions(w,h);
  return Array.from({length:gridCount},()=>Array(gridCount).fill(CELL_VOID));
}

function countFloors(board) {
  let n=0;
  for (let r=1;r<=mapHeight;r++) for (let c=1;c<=mapWidth;c++) if (isPaintableValue(board[r]?.[c])) n++;
  return n;
}

function getFloorCells(board) {
  const cells=[];
  for (let r=1;r<=mapHeight;r++) for (let c=1;c<=mapWidth;c++) if (isPaintableValue(board[r]?.[c])) cells.push({x:c,y:r});
  return cells;
}

function countFloorNeighbors(board,x,y) {
  let n=0;
  for (const d of DIRS) if (isPaintableValue(board[y+d.dy]?.[x+d.dx])) n++;
  return n;
}

function floorConnectivity(board,sx,sy) {
  if (!isPaintableValue(board[sy]?.[sx])) return false;
  const q=[{x:sx,y:sy}], seen=new Set([keyOf(sx,sy)]);
  let head=0;
  while (head<q.length) {
    const p=q[head++];
    for (const d of DIRS) {
      const x=p.x+d.dx,y=p.y+d.dy,k=keyOf(x,y);
      if (isPaintableValue(board[y]?.[x]) && !seen.has(k)) { seen.add(k); q.push({x,y}); }
    }
  }
  return seen.size===countFloors(board);
}

function shapeQuality(board) {
  const cells=getFloorCells(board);
  if (!cells.length) return {bulk:0,boxFill:0,thinEnds:99,twoByTwo:0};
  let minX=99,maxX=0,minY=99,maxY=0,bulkCount=0,thinEnds=0,twoByTwo=0;
  for (const p of cells) {
    minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
    const n=countFloorNeighbors(board,p.x,p.y);
    if (n>=2) bulkCount++;
    if (n<=1) thinEnds++;
    if (isPaintableValue(board[p.y]?.[p.x+1]) && isPaintableValue(board[p.y+1]?.[p.x]) && isPaintableValue(board[p.y+1]?.[p.x+1])) twoByTwo++;
  }
  const boxArea=(maxX-minX+1)*(maxY-minY+1);
  return {bulk:bulkCount/cells.length,boxFill:cells.length/boxArea,thinEnds,twoByTwo};
}

// ---------- skeleton construction ----------
function chooseStart(rng,w,h) {
  // Strong edge/corner bias like the reference maps.
  const edge=randInt(rng,0,3);
  if (edge===0) return {x:randInt(rng,1,w),y:1};
  if (edge===1) return {x:randInt(rng,1,w),y:h};
  if (edge===2) return {x:1,y:randInt(rng,1,h)};
  return {x:w,y:randInt(rng,1,h)};
}

function buildRouteSkeleton(board,rng,params,targetSkeleton) {
  const start=chooseStart(rng,mapWidth,mapHeight);
  let x=start.x,y=start.y;
  board[y][x]=CELL_FLOOR;
  const lockedStops=new Set();
  const route=[];
  let floorCount=1,lastDir=null;
  const maxMoves=params.maxSolutionMoves+10;

  while (route.length<maxMoves && floorCount<targetSkeleton) {
    const candidates=[];
    for (const d of DIRS) {
      if (opposite(lastDir,d)) continue;
      for (let dist=1;dist<=Math.max(mapWidth,mapHeight);dist++) {
        const ex=x+d.dx*dist,ey=y+d.dy*dist;
        if (!inside(ex,ey)) break;
        let blocked=false,newTiles=0,crossOld=0;
        for (let s=1;s<=dist;s++) {
          const px=x+d.dx*s,py=y+d.dy*s;
          if (lockedStops.has(keyOf(px,py)) || board[py][px]===CELL_WALL || board[py][px]===CELL_BLOCKER) { blocked=true; break; }
          if (board[py][px]===CELL_VOID) newTiles++; else if (isPaintableValue(board[py][px])) crossOld++;
        }
        if (blocked) break;
        if (newTiles===0) continue;

        const stopX=ex+d.dx,stopY=ey+d.dy;
        const boundary=!inside(stopX,stopY);
        if (!boundary && isPaintableValue(board[stopY][stopX])) continue;
        if (!boundary && (board[stopY][stopX]===CELL_WALL || board[stopY][stopX]===CELL_BLOCKER) && !lockedStops.has(keyOf(stopX,stopY))) continue;

        const turnBonus=lastDir && (lastDir.dx!==d.dx || lastDir.dy!==d.dy) ? 5.5 : 0;
        const lengthBonus=Math.min(dist,5)*1.8;
        const oldBonus=crossOld*(difficultyWeight(params)*1.5);
        const centerPenalty=Math.abs(ex-(mapWidth+1)/2)+Math.abs(ey-(mapHeight+1)/2);
        const score=newTiles*10+turnBonus+lengthBonus+oldBonus-centerPenalty*.08+rng()*5;
        candidates.push({d,dist,ex,ey,stopX,stopY,boundary,score,newTiles});
      }
    }
    if (!candidates.length) break;
    candidates.sort((a,b)=>b.score-a.score);
    const pool=Math.min(candidates.length,6);
    const pickMove=candidates[Math.floor(rng()*pool)];

    const sx=x,sy=y;
    for (let s=1;s<=pickMove.dist;s++) {
      const px=x+pickMove.d.dx*s,py=y+pickMove.d.dy*s;
      if (board[py][px]===CELL_VOID) { board[py][px]=CELL_FLOOR; floorCount++; }
    }
    if (!pickMove.boundary) {
      board[pickMove.stopY][pickMove.stopX]=CELL_BLOCKER;
      lockedStops.add(keyOf(pickMove.stopX,pickMove.stopY));
    }
    x=pickMove.ex;y=pickMove.ey;
    route.push({dir:pickMove.d,startX:sx,startY:sy,endX:x,endY:y});
    lastDir=pickMove.d;
  }
  return {sx:start.x,sy:start.y,route,lockedStops,floorCount};
}

function difficultyWeight(params) {
  return 0.4+params.pressure*.6;
}

// ---------- structured silhouette expansion ----------
function rectangleCandidatesAroundFloor(board,rng) {
  const floor=getFloorCells(board);
  const shapes=[];
  const templates=[[2,2],[2,3],[3,2],[1,2],[2,1],[1,3],[3,1]];
  const tries=Math.min(80,floor.length*5);
  for (let i=0;i<tries;i++) {
    const anchor=pick(rng,floor);
    const [rw,rh]=pick(rng,templates);
    const ox=randInt(rng,-rw+1,0),oy=randInt(rng,-rh+1,0);
    const x0=anchor.x+ox,y0=anchor.y+oy;
    const cells=[];
    let adds=0,bad=false;
    for (let yy=0;yy<rh;yy++) for (let xx=0;xx<rw;xx++) {
      const x=x0+xx,y=y0+yy;
      if (!inside(x,y)) { bad=true; continue; }
      const v=board[y][x];
      if (v===CELL_WALL || v===CELL_BLOCKER) { bad=true; continue; }
      cells.push({x,y});
      if (v===CELL_VOID) adds++;
    }
    if (!bad && adds>0) shapes.push({cells,adds,score:adds*4+rng()*3});
  }
  shapes.sort((a,b)=>b.score-a.score);
  return shapes;
}

function expandSilhouette(board,rng,targetFloor,lockedStops) {
  let floors=countFloors(board);
  let rounds=0;
  while (floors<targetFloor && rounds++<18) {
    const candidates=rectangleCandidatesAroundFloor(board,rng);
    if (!candidates.length) break;
    let placed=false;
    const pool=Math.min(8,candidates.length);
    for (let i=0;i<pool;i++) {
      const shape=candidates[Math.floor(rng()*pool)];
      const maxAdd=Math.max(1,targetFloor-floors);
      if (shape.adds>maxAdd+2) continue;
      let conflict=false;
      for (const p of shape.cells) if (lockedStops.has(keyOf(p.x,p.y))) conflict=true;
      if (conflict) continue;
      for (const p of shape.cells) if (board[p.y][p.x]===CELL_VOID) board[p.y][p.x]=CELL_FLOOR;
      floors=countFloors(board);
      placed=true;
      break;
    }
    if (!placed) break;
  }
  return floors;
}


// Fill around the guaranteed route to create broad, room-like masses instead of
// thin branches. Only VOID cells are added; locked stopping walls are preserved.
function densifySilhouette(board,rng,targetFloor,lockedStops) {
  let floors=countFloors(board);
  let rounds=0;
  while (floors<targetFloor && rounds++<30) {
    const candidates=[];
    for (let y=1;y<=mapHeight;y++) {
      for (let x=1;x<=mapWidth;x++) {
        if (board[y][x]!==CELL_VOID || lockedStops.has(keyOf(x,y))) continue;
        let orth=0,diag=0;
        for (const d of DIRS) if (isPaintableValue(board[y+d.dy]?.[x+d.dx])) orth++;
        for (const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]) if (isPaintableValue(board[y+dy]?.[x+dx])) diag++;
        if (orth===0) continue;
        // Prefer gaps and cells beside large floor regions; isolated tendrils score poorly.
        const score=orth*8+diag*2+(orth>=2?8:0)+rng()*4;
        candidates.push({x,y,score,orth});
      }
    }
    if (!candidates.length) break;
    candidates.sort((a,b)=>b.score-a.score);
    let added=0;
    const batch=Math.min(targetFloor-floors,Math.max(1,Math.ceil((targetFloor-floors)*.28)));
    for (const c of candidates) {
      if (added>=batch) break;
      // One-neighbour additions are allowed only late in a batch and with strong diagonal support.
      if (c.orth<2 && c.score<12) continue;
      board[c.y][c.x]=CELL_FLOOR;
      floors++;added++;
      if (floors>=targetFloor) break;
    }
    if (!added) {
      const c=candidates[0];
      board[c.y][c.x]=CELL_FLOOR;floors++;
    }
  }
  return floors;
}

// Turn exposed locked stopping cells into clean short bars/blocks by extending only into VOID.
function growStructuredObstacles(board,rng,lockedStops,params) {
  const stops=[...lockedStops].map(k=>{const [x,y]=k.split(',').map(Number);return {x,y};});
  if (!stops.length) return;
  const target=randInt(rng,params.obstacleRange[0],params.obstacleRange[1]);
  let grown=0;
  for (let i=0;i<stops.length && grown<target;i++) {
    const s=stops[Math.floor(rng()*stops.length)];
    const axis=rng()<.5 ? 'h':'v';
    const len=rng()<.75?2:3;
    const dir=rng()<.5?-1:1;
    for (let j=1;j<len;j++) {
      const x=s.x+(axis==='h'?j*dir:0),y=s.y+(axis==='v'?j*dir:0);
      if (!inside(x,y) || board[y][x]!==CELL_VOID) break;
      board[y][x]=CELL_WALL;
    }
    grown++;
  }
}

function cleanInvisibleWalls(board,lockedStops) {
  // Keep only walls that border floor or are required locked stops. Others become VOID.
  for (let r=1;r<=mapHeight;r++) for (let c=1;c<=mapWidth;c++) {
    if (board[r][c]!==CELL_WALL) continue;
    const required=lockedStops.has(keyOf(c,r));
    let adjacentFloor=false;
    for (const d of DIRS) if (isPaintableValue(board[r+d.dy]?.[c+d.dx])) adjacentFloor=true;
    if (!required && !adjacentFloor) board[r][c]=CELL_VOID;
  }
}

function verifyConstructionCoverage(board,sx,sy,route) {
  const crossed=new Set([keyOf(sx,sy)]);
  let x=sx,y=sy;
  for (const m of route) {
    const sim=simulateSlide(board,x,y,m.dir.dx,m.dir.dy);
    if (!sim.steps) return false;
    let cx=x,cy=y;
    while (cx!==sim.x || cy!==sim.y) {
      cx+=m.dir.dx;cy+=m.dir.dy;
      if (isPaintableValue(board[cy]?.[cx])) crossed.add(keyOf(cx,cy));
    }
    x=sim.x;y=sim.y;
  }
  // Skeleton route need not cover expansions; exact solver handles final coverage.
  return crossed.size>=Math.min(6,countFloors(board));
}

function levelQualityScore(params,solution,quality,shape,traversal,floorCount) {
  const avgLegal=quality.totalLegal/Math.max(1,solution.length);
  return solution.length*3.2 + quality.turns*1.4 + quality.choicePoints*2.2 + quality.revisits*1.8 +
    avgLegal*2 + shape.bulk*5 + shape.twoByTwo*.18 + Math.min(8,traversal.stopCount*.25) + floorCount*.12;
}

function acceptsQuality(params,solution,quality,shape,traversal,floorCount) {
  if (solution.length<params.minSolutionMoves || solution.length>params.maxSolutionMoves) return false;
  if (quality.turns<params.minTurns) return false;
  if (quality.choicePoints<params.minChoicePoints) return false;
  if (quality.totalLegal<solution.length*params.minLegalPerMove) return false;
  // Avoid spaghetti maps; require some room-like bulk on medium/larger maps.
  if (shape.bulk<params.minBulk) return false;
  if (floorCount>16 && shape.twoByTwo<1) return false;
  if (!traversal.ok) return false;
  return true;
}

// ---------- main V3 generator ----------
function buildGuaranteedBoard(difficulty,level) {
  const params=getDifficultyParams(difficulty,level);
  palette=PALETTES[(level+(difficulty==='medium'?1:difficulty==='hard'?2:0)-1)%PALETTES.length];

  for (let attempt=0;attempt<params.attemptLimit;attempt++) {
    const rng=mulberry32(levelSeed(difficulty,level,attempt));
    const dims=chooseDimensions(params,rng);
    const board=newVoidBoard(dims.w,dims.h);

    const maxArea=dims.w*dims.h;
    const targetFloor=clamp(randInt(rng,params.floorRange[0],params.floorRange[1]),8,maxArea-1);
    const skeletonTarget=Math.max(7,Math.floor(targetFloor*(difficulty==='easy'?.48:difficulty==='medium'?.43:.40)));
    const skeleton=buildRouteSkeleton(board,rng,params,skeletonTarget);
    if (skeleton.floorCount<Math.min(skeletonTarget,7) || skeleton.route.length<3) continue;

    expandSilhouette(board,rng,Math.floor(targetFloor*.72),skeleton.lockedStops);
    densifySilhouette(board,rng,targetFloor,skeleton.lockedStops);
    growStructuredObstacles(board,rng,skeleton.lockedStops,params);
    cleanInvisibleWalls(board,skeleton.lockedStops);

    const floorCount=countFloors(board);
    if (floorCount<Math.max(8,params.floorRange[0]-3)) continue;
    if (!floorConnectivity(board,skeleton.sx,skeleton.sy)) continue;
    if (!verifyConstructionCoverage(board,skeleton.sx,skeleton.sy,skeleton.route)) continue;

    const shape=shapeQuality(board);
    if (shape.boxFill<params.minBoxFill || shape.bulk<params.minBulk || shape.thinEnds>Math.max(3,Math.floor(floorCount*.12))) continue;

    const traversal=validateEveryTileTraversable(board,skeleton.sx,skeleton.sy);
    if (!traversal.ok) continue;

    const {bitIndex,count}=buildBitIndex(board);
    const startBit=bitIndex.get(keyOf(skeleton.sx,skeleton.sy));
    if (startBit===undefined || count!==floorCount) continue;
    const startMask=1n<<BigInt(startBit);

    const exact=solveState(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,params.stateLimit);
    if (!exact) continue;
    const quality=measureSolutionQuality(board,skeleton.sx,skeleton.sy,exact,bitIndex);
    if (!acceptsQuality(params,exact,quality,shape,traversal,floorCount)) continue;

    const safety=validateFullyRecoverableBoard(board,skeleton.sx,skeleton.sy,bitIndex,count,startMask,params.safeStateLimit);
    if (!safety.ok) continue;

    const score=levelQualityScore(params,exact,quality,shape,traversal,floorCount);
    return {
      board,sx:skeleton.sx,sy:skeleton.sy,floorCount,solution:exact,params,
      mapWidth,mapHeight,qualityScore:score,safeStateCount:safety.stateCount,
      diagnostics:{shape,traversal,quality}
    };
  }

  console.warn('Generator V3 fallback used for',difficulty,level);
  return buildV3Fallback(params,difficulty,level);
}

// Deterministic safe fallback based on the original solution-first skeleton.
function buildV3Fallback(params,difficulty,level) {
  const rng=mulberry32(levelSeed(difficulty,level,99999));
  const dims=chooseDimensions(params,rng);
  const board=newVoidBoard(dims.w,dims.h);
  const target=Math.min(Math.max(9,params.floorRange[0]),Math.max(9,dims.w*dims.h-2));
  const sk=buildRouteSkeleton(board,rng,params,target);
  cleanInvisibleWalls(board,sk.lockedStops);

  const traversal=validateEveryTileTraversable(board,sk.sx,sk.sy);
  const bi=buildBitIndex(board);
  const startIdx=bi.bitIndex.get(keyOf(sk.sx,sk.sy));
  const mask=startIdx===undefined?0n:1n<<BigInt(startIdx);
  let solution=startIdx===undefined?null:solveState(board,sk.sx,sk.sy,mask,bi.bitIndex,bi.count,500000);
  let safety=solution?validateFullyRecoverableBoard(board,sk.sx,sk.sy,bi.bitIndex,bi.count,mask,Math.max(params.safeStateLimit,180000)):{ok:false};

  if (solution && safety.ok && traversal.ok) return {board,sx:sk.sx,sy:sk.sy,floorCount:bi.count,solution,params,mapWidth,mapHeight};

  // Last-resort small perimeter loop: conservative and fully deterministic.
  const w=Math.max(4,Math.min(dims.w,6)),h=Math.max(4,Math.min(dims.h,7));
  const ring=newVoidBoard(w,h);
  for (let x=1;x<=w;x++) { ring[1][x]=CELL_FLOOR; ring[h][x]=CELL_FLOOR; }
  for (let y=1;y<=h;y++) { ring[y][1]=CELL_FLOOR; ring[y][w]=CELL_FLOOR; }
  const sx=1,sy=h;
  const b=buildBitIndex(ring),sm=1n<<BigInt(b.bitIndex.get(keyOf(sx,sy)));
  solution=solveState(ring,sx,sy,sm,b.bitIndex,b.count,120000)||[];
  return {board:ring,sx,sy,floorCount:b.count,solution,params,mapWidth,mapHeight};
}


// ============================================================================
// Generator V4
// Dense designed-looking maps + progression + archetype variety.
// These declarations intentionally override the V3 versions above.
// ============================================================================

let generatorContext={difficulty:'easy',level:1,archetype:'room'};

function getDifficultyParams(difficulty,level) {
  const lv=Math.max(1,level|0);
  const tier=Math.min(7,Math.floor((lv-1)/10));
  const within=((lv-1)%10)/9;
  const pressure=Math.min(1,(lv-1)/70);

  let widthRange,heightRange,floorRange,moveRange,obstacleRange,maxAspect;
  if (difficulty==='easy') {
    widthRange=[4+Math.min(2,Math.floor(tier/2)), 6+Math.min(3,Math.ceil(tier/2))];
    heightRange=[4+Math.min(2,Math.floor(tier/2)), 7+Math.min(3,Math.ceil(tier/2))];
    floorRange=[12+tier*2, 22+tier*3];
    moveRange=[4+Math.floor(tier*.8), 8+tier];
    obstacleRange=tier===0?[0,1]:[1,Math.min(4,1+Math.ceil(tier/2))];
    maxAspect=1.62;
  } else if (difficulty==='medium') {
    widthRange=[6+Math.min(2,Math.floor(tier/3)),8+Math.min(3,Math.ceil(tier/2))];
    heightRange=[6+Math.min(2,Math.floor(tier/3)),9+Math.min(3,Math.ceil(tier/2))];
    floorRange=[23+tier*2,37+tier*3];
    moveRange=[7+tier,13+tier*2];
    obstacleRange=[1+Math.floor(tier/3),Math.min(6,3+Math.ceil(tier/2))];
    maxAspect=1.72;
  } else {
    widthRange=[7+Math.min(2,Math.floor(tier/3)),9+Math.min(3,Math.ceil(tier/2))];
    heightRange=[7+Math.min(2,Math.floor(tier/3)),10+Math.min(3,Math.ceil(tier/2))];
    floorRange=[30+tier*2,44+tier*3];
    moveRange=[10+tier,16+tier*2];
    obstacleRange=[2+Math.floor(tier/3),Math.min(7,4+Math.ceil(tier/2))];
    maxAspect=1.78;
  }

  // Keep ranges practical for the exact solver while allowing late levels to grow.
  widthRange[1]=Math.min(widthRange[1],11);
  heightRange[1]=Math.min(heightRange[1],12);
  floorRange[1]=Math.min(floorRange[1],difficulty==='hard'?64:(difficulty==='medium'?56:46));

  const minSolutionMoves=moveRange[0]+Math.floor(within*(difficulty==='hard'?2:1));
  const maxSolutionMoves=moveRange[1]+Math.floor(within*(difficulty==='hard'?2:1));

  const minTurns=Math.max(2,Math.floor(minSolutionMoves*(difficulty==='easy'?.50:difficulty==='medium'?.58:.64)));
  const minChoicePoints=difficulty==='easy' ? (lv>=18?1:0) : difficulty==='medium' ? (lv>=7?1:0) : 1;
  const minLegalPerMove=difficulty==='easy' ? 1.28+pressure*.12 : difficulty==='medium' ? 1.46+pressure*.16 : 1.58+pressure*.18;

  const baseScore=difficulty==='easy'?24:(difficulty==='medium'?42:58);
  const growth=difficulty==='easy'?1.2:(difficulty==='medium'?1.55:1.9);

  return {
    widthRange,heightRange,floorRange,obstacleRange,maxAspect,
    minSolutionMoves,maxSolutionMoves,minTurns,minChoicePoints,minLegalPerMove,
    minBulk:difficulty==='easy'?.72:(difficulty==='medium'?.70:.68),
    minBoxFill:difficulty==='easy'?.58:(difficulty==='medium'?.55:.52),
    pressure,tier,
    targetScoreMin:baseScore+Math.min(lv,60)*growth*.42,
    targetScoreMax:baseScore+44+Math.min(lv,60)*growth,
    stateLimit:difficulty==='easy'?300000:(difficulty==='medium'?460000:680000),
    safeStateLimit:difficulty==='easy'?125000:(difficulty==='medium'?210000:320000),
    attemptLimit:difficulty==='easy'?1200:(difficulty==='medium'?1650:2200)
  };
}

function selectArchetype(difficulty,level,rng) {
  const easy=['room','step','u','corner-cut','wide-room'];
  const medium=['step','u','courtyard','split','corner-cut','wide-room'];
  const hard=['courtyard','split','u','step','double-notch','wide-room'];
  const list=difficulty==='easy'?easy:(difficulty==='medium'?medium:hard);
  // Level number participates directly so consecutive deterministic levels tend
  // to rotate through different visual families instead of repeating one shape.
  const base=(level + (difficulty==='medium'?2:difficulty==='hard'?4:0))%list.length;
  return list[(base+(rng()<.22?1:0))%list.length];
}

function chooseDimensions(params,rng) {
  for (let tries=0;tries<30;tries++) {
    let w=randInt(rng,params.widthRange[0],params.widthRange[1]);
    let h=randInt(rng,params.heightRange[0],params.heightRange[1]);

    const type=generatorContext.archetype;
    if (type==='wide-room' && w<h && w<params.widthRange[1]) [w,h]=[Math.min(h,params.widthRange[1]),Math.max(w,params.heightRange[0])];
    if ((type==='u'||type==='step') && rng()<.55 && h===w && h<params.heightRange[1]) h++;

    const ratio=Math.max(w/h,h/w);
    if (ratio<=params.maxAspect) return {w,h};
  }
  const w=params.widthRange[0],h=params.heightRange[0];
  return {w,h};
}

function chooseStart(rng,w,h) {
  // Rotate preferred edges with level number, while still adding a little seeded
  // variation. Avoid central starts and avoid repeatedly starting from one corner.
  const offset=generatorContext.difficulty==='easy'?0:(generatorContext.difficulty==='medium'?1:2);
  let edge=(generatorContext.level+offset)%4;
  if (rng()<.28) edge=(edge+(rng()<.5?1:3))%4;
  const insetX=w>=7 && rng()<.65?randInt(rng,2,w-1):randInt(rng,1,w);
  const insetY=h>=7 && rng()<.65?randInt(rng,2,h-1):randInt(rng,1,h);
  if (edge===0) return {x:insetX,y:1};
  if (edge===1) return {x:insetX,y:h};
  if (edge===2) return {x:1,y:insetY};
  return {x:w,y:insetY};
}

function tentativeVoidCut(board,cells,sx,sy,minFloors) {
  const changed=[];
  for (const p of cells) {
    if (!inside(p.x,p.y) || (p.x===sx&&p.y===sy)) continue;
    if (board[p.y][p.x]===CELL_FLOOR) {
      changed.push({x:p.x,y:p.y,v:board[p.y][p.x]});
      board[p.y][p.x]=CELL_VOID;
    }
  }
  if (!changed.length) return false;
  const floors=countFloors(board);
  const ok=floors>=minFloors && floorConnectivity(board,sx,sy);
  if (!ok) for (const p of changed) board[p.y][p.x]=p.v;
  return ok;
}

function applyArchetypeCuts(board,rng,archetype,sx,sy,minFloors) {
  const cuts=[];
  const w=mapWidth,h=mapHeight;
  function rect(x0,y0,rw,rh) {
    const a=[];
    for (let y=y0;y<y0+rh;y++) for (let x=x0;x<x0+rw;x++) a.push({x,y});
    return a;
  }

  if (archetype==='u') {
    const rw=Math.max(1,Math.min(w-2,randInt(rng,1,Math.max(1,Math.floor(w*.38)))));
    const rh=Math.max(2,Math.min(h-2,randInt(rng,2,Math.max(2,Math.floor(h*.46)))));
    const x0=randInt(rng,2,Math.max(2,w-rw));
    cuts.push(rect(x0,1,rw,rh));
  } else if (archetype==='step') {
    const left=rng()<.5;
    const top=rng()<.5;
    const layers=Math.min(3,Math.max(2,Math.floor(Math.min(w,h)/3)));
    for (let i=0;i<layers;i++) {
      const rw=Math.max(1,layers-i);
      const rh=1;
      cuts.push(rect(left?1:w-rw+1, top?1+i:h-i, rw,rh));
    }
  } else if (archetype==='corner-cut') {
    const corner=randInt(rng,0,3);
    const rw=Math.max(1,Math.floor(w*.26));
    const rh=Math.max(1,Math.floor(h*.28));
    cuts.push(rect(corner%2===0?1:w-rw+1,corner<2?1:h-rh+1,rw,rh));
  } else if (archetype==='double-notch') {
    const rw=Math.max(1,Math.floor(w*.20)),rh=Math.max(2,Math.floor(h*.25));
    cuts.push(rect(1,randInt(rng,2,Math.max(2,h-rh)),rw,rh));
    cuts.push(rect(w-rw+1,randInt(rng,2,Math.max(2,h-rh)),rw,rh));
  } else if (archetype==='courtyard') {
    if (w>=7&&h>=7) {
      const rw=randInt(rng,1,Math.max(1,Math.min(2,w-4)));
      const rh=randInt(rng,1,Math.max(1,Math.min(3,h-4)));
      cuts.push(rect(randInt(rng,3,w-rw-1),randInt(rng,3,h-rh-1),rw,rh));
    }
    if (rng()<.65) {
      const rw=Math.max(1,Math.floor(w*.20));
      cuts.push(rect(rng()<.5?1:w-rw+1,randInt(rng,2,Math.max(2,h-2)),rw,1));
    }
  } else if (archetype==='split') {
    const side=rng()<.5;
    const rw=Math.max(1,Math.floor(w*.18)),rh=Math.max(2,Math.floor(h*.30));
    cuts.push(rect(side?1:w-rw+1,randInt(rng,2,Math.max(2,h-rh)),rw,rh));
  } else if (archetype==='wide-room') {
    // Keep the silhouette mostly full, but trim one or two corners so it does
    // not read as a perfect rectangle.
    const rw=Math.max(1,Math.floor(w*.18)),rh=Math.max(1,Math.floor(h*.18));
    cuts.push(rect(1,1,rw,rh));
    if (rng()<.55) cuts.push(rect(w-rw+1,h-rh+1,rw,rh));
  } else if (archetype==='room' && generatorContext.level>4) {
    const rw=Math.max(1,Math.floor(w*.16)),rh=Math.max(1,Math.floor(h*.18));
    cuts.push(rect(rng()<.5?1:w-rw+1,rng()<.5?1:h-rh+1,rw,rh));
  }

  for (const c of cuts) tentativeVoidCut(board,c,sx,sy,minFloors);
}

function placeInteriorObstaclePrimitives(board,rng,params,sx,sy) {
  const target=randInt(rng,params.obstacleRange[0],params.obstacleRange[1]);
  if (!target) return 0;

  const primitives=[
    [[0,0]],
    [[0,0],[1,0]],
    [[0,0],[0,1]],
    [[0,0],[1,0],[2,0]],
    [[0,0],[0,1],[0,2]],
    [[0,0],[1,0],[0,1]]
  ];
  let placed=0;

  for (let attempt=0;attempt<target*28 && placed<target;attempt++) {
    let shape=pick(rng,primitives);
    // Easy uses fewer large obstacles in its first levels.
    if (generatorContext.difficulty==='easy' && generatorContext.level<12 && shape.length>2) continue;

    const maxDx=Math.max(...shape.map(p=>p[0]));
    const maxDy=Math.max(...shape.map(p=>p[1]));
    if (mapWidth-maxDx<3 || mapHeight-maxDy<3) continue;
    const x0=randInt(rng,2,mapWidth-maxDx-1);
    const y0=randInt(rng,2,mapHeight-maxDy-1);
    const cells=shape.map(([dx,dy])=>({x:x0+dx,y:y0+dy}));

    if (cells.some(p=>(p.x===sx&&p.y===sy)||board[p.y][p.x]!==CELL_FLOOR)) continue;

    const backup=cells.map(p=>board[p.y][p.x]);
    for (const p of cells) board[p.y][p.x]=CELL_WALL;

    const floors=countFloors(board);
    const q=shapeQuality(board);
    if (floors<params.floorRange[0]-4 || !floorConnectivity(board,sx,sy) || q.bulk<params.minBulk-.08) {
      for (let i=0;i<cells.length;i++) board[cells[i].y][cells[i].x]=backup[i];
      continue;
    }
    placed++;
  }
  return placed;
}

function analyzeMapStructure(board) {
  let minX=99,maxX=0,minY=99,maxY=0,wallCells=0;
  const wallSet=new Set();
  for (let y=1;y<=mapHeight;y++) for (let x=1;x<=mapWidth;x++) {
    if (v17IsVisualOccupied(board[y][x])) {
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
    if (board[y][x]===CELL_WALL) { wallCells++;wallSet.add(keyOf(x,y)); }
  }
  const cols=Math.max(1,maxX-minX+1),rows=Math.max(1,maxY-minY+1);
  const aspect=Math.max(cols/rows,rows/cols);

  let singletonWalls=0,wallComponents=0,largestWall=0;
  const seen=new Set();
  for (const k of wallSet) {
    if (seen.has(k)) continue;
    wallComponents++;
    const [sx,sy]=k.split(',').map(Number);
    const q=[{x:sx,y:sy}];seen.add(k);let head=0,size=0;
    while (head<q.length) {
      const p=q[head++];size++;
      for (const d of DIRS) {
        const nk=keyOf(p.x+d.dx,p.y+d.dy);
        if (wallSet.has(nk)&&!seen.has(nk)) {seen.add(nk);q.push({x:p.x+d.dx,y:p.y+d.dy});}
      }
    }
    largestWall=Math.max(largestWall,size);
    if (size===1) singletonWalls++;
  }
  return {cols,rows,aspect,wallCells,wallComponents,largestWall,singletonWalls};
}

function v4DifficultyScore(params,solution,quality,shape,structure,traversal,floorCount) {
  const avgLegal=quality.totalLegal/Math.max(1,solution.length);
  return solution.length*3.0 +
    quality.turns*1.45 +
    quality.choicePoints*2.3 +
    quality.revisits*1.7 +
    avgLegal*2.3 +
    floorCount*.24 +
    structure.wallCells*.38 +
    Math.min(8,traversal.stopCount*.20) +
    (1-Math.min(1,shape.boxFill))*8;
}

function acceptsV4Quality(params,solution,quality,shape,structure,traversal,floorCount,archetype) {
  if (solution.length<params.minSolutionMoves || solution.length>params.maxSolutionMoves) return false;
  if (quality.turns<params.minTurns) return false;
  if (quality.choicePoints<params.minChoicePoints) return false;
  if (quality.totalLegal<solution.length*params.minLegalPerMove) return false;
  if (shape.bulk<params.minBulk) return false;
  if (shape.boxFill<params.minBoxFill) return false;
  if (structure.aspect>params.maxAspect) return false;
  if (!traversal.ok) return false;

  // Reject visually weak maps after the tutorial band.
  if (generatorContext.level>5 && shape.boxFill>.975 && structure.wallCells<2 && archetype!=='room') return false;
  if (floorCount>18 && shape.twoByTwo<2) return false;
  if (shape.thinEnds>Math.max(2,Math.floor(floorCount*.09))) return false;

  // Avoid a field of unrelated one-cell blocks. A single isolated stopper is
  // fine, but later difficulties should mostly use bars / grouped structures.
  const singletonLimit=generatorContext.difficulty==='easy'?2:1;
  if (structure.singletonWalls>singletonLimit && structure.wallCells>=3) return false;

  const score=v4DifficultyScore(params,solution,quality,shape,structure,traversal,floorCount);
  if (score<params.targetScoreMin*.72 || score>params.targetScoreMax*1.35) return false;
  return true;
}

function cloneGeneratedLevel(g) {
  setupMapDimensions(g.mapWidth,g.mapHeight);
  return {
    ...g,
    board:g.board.map(r=>[...r]),
    solution:g.solution?g.solution.map(m=>({...m,dir:{...m.dir}})):g.solution
  };
}

function buildGuaranteedBoard(difficulty,level) {
  const cacheKey=`v4:${difficulty}:${level}`;
  const cached=generatedLevelCache.get(cacheKey);
  if (cached) return cloneGeneratedLevel(cached);

  const params=getDifficultyParams(difficulty,level);
  palette=PALETTES[(level+(difficulty==='medium'?1:difficulty==='hard'?2:0)-1)%PALETTES.length];

  for (let attempt=0;attempt<params.attemptLimit;attempt++) {
    const rng=mulberry32(levelSeed(difficulty,level,attempt)^0x4A17B39D);
    const archetype=selectArchetype(difficulty,level,rng);
    generatorContext={difficulty,level,archetype};

    const dims=chooseDimensions(params,rng);
    const board=newVoidBoard(dims.w,dims.h);
    const area=dims.w*dims.h;

    // Large connected floor masses are the default. Difficulty comes from the
    // stopping geometry and solution complexity, not from making skinny paths.
    const densityBase=difficulty==='easy'?.68:(difficulty==='medium'?.70:.72);
    const density=densityBase+params.pressure*.06+(rng()-.5)*.10;
    const floorTarget=clamp(
      Math.round(area*density),
      Math.max(9,params.floorRange[0]),
      Math.min(params.floorRange[1],area-1)
    );

    const skeletonTarget=Math.max(7,Math.floor(floorTarget*(difficulty==='easy'?.43:difficulty==='medium'?.39:.36)));
    const skeleton=buildRouteSkeleton(board,rng,params,skeletonTarget);
    if (skeleton.floorCount<Math.min(7,skeletonTarget) || skeleton.route.length<3) continue;

    expandSilhouette(board,rng,Math.floor(floorTarget*.78),skeleton.lockedStops);
    densifySilhouette(board,rng,floorTarget,skeleton.lockedStops);

    applyArchetypeCuts(board,rng,archetype,skeleton.sx,skeleton.sy,Math.max(9,params.floorRange[0]-4));
    growStructuredObstacles(board,rng,skeleton.lockedStops,params);
    placeInteriorObstaclePrimitives(board,rng,params,skeleton.sx,skeleton.sy);
    cleanInvisibleWalls(board,skeleton.lockedStops);

    const floorCount=countFloors(board);
    if (floorCount<Math.max(9,params.floorRange[0]-4)) continue;
    if (!floorConnectivity(board,skeleton.sx,skeleton.sy)) continue;

    const shape=shapeQuality(board);
    const structure=analyzeMapStructure(board);
    if (structure.aspect>params.maxAspect || shape.bulk<params.minBulk-.04 || shape.boxFill<params.minBoxFill) continue;

    const traversal=validateEveryTileTraversable(board,skeleton.sx,skeleton.sy);
    if (!traversal.ok) continue;

    const {bitIndex,count}=buildBitIndex(board);
    const startBit=bitIndex.get(keyOf(skeleton.sx,skeleton.sy));
    if (startBit===undefined || count!==floorCount) continue;
    const startMask=1n<<BigInt(startBit);

    const exact=solveState(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,params.stateLimit);
    if (!exact) continue;
    const quality=measureSolutionQuality(board,skeleton.sx,skeleton.sy,exact,bitIndex);
    if (!acceptsV4Quality(params,exact,quality,shape,structure,traversal,floorCount,archetype)) continue;

    const safety=validateFullyRecoverableBoard(
      board,skeleton.sx,skeleton.sy,bitIndex,count,startMask,params.safeStateLimit
    );
    if (!safety.ok) continue;

    const score=v4DifficultyScore(params,exact,quality,shape,structure,traversal,floorCount);
    const result={
      board,sx:skeleton.sx,sy:skeleton.sy,floorCount,solution:exact,params,
      mapWidth,mapHeight,qualityScore:score,safeStateCount:safety.stateCount,
      diagnostics:{shape,structure,traversal,quality,archetype},
      archetype
    };
    generatedLevelCache.set(cacheKey,cloneGeneratedLevel(result));
    return cloneGeneratedLevel(result);
  }

  console.warn('Generator V4 fallback used for',difficulty,level);
  const fallback=buildV3Fallback(params,difficulty,level);
  fallback.archetype='fallback';
  return fallback;
}


// ============================================================================
// FINAL GENERATOR
// This is the frozen gameplay-generation architecture.
// The goal is not to copy another game's hidden source, but to reproduce the
// visible design principles from the supplied screenshots:
//   - variable width/height
//   - small early maps, large later maps
//   - broad connected floor masses
//   - clean edge notches / chambers
//   - long horizontal and vertical obstacle structures
//   - large rectangular / L-shaped internal structures
//   - no skinny random "spider" maps
//   - all floor traversable
//   - recovery possible from every reachable stopping position
// ============================================================================

let finalGeneratorContext={difficulty:'easy',level:1,stage:0,archetype:'compact'};

function getFinalStage(level) {
  if (level<=5) return 0;
  if (level<=15) return 1;
  if (level<=30) return 2;
  if (level<=50) return 3;
  if (level<=100) return 4;
  return 5;
}

function finalRangeFor(difficulty,level) {
  const stage=getFinalStage(level);
  const tables={
    easy:[
      {w:[4,6],h:[4,7],f:[10,20],m:[4,8],o:[0,1]},
      {w:[5,7],h:[5,8],f:[16,28],m:[5,10],o:[0,2]},
      {w:[6,8],h:[6,9],f:[21,35],m:[6,12],o:[1,3]},
      {w:[7,9],h:[7,10],f:[27,42],m:[7,14],o:[1,4]},
      {w:[8,10],h:[8,11],f:[33,50],m:[9,17],o:[2,5]},
      {w:[8,11],h:[8,12],f:[37,56],m:[10,19],o:[2,6]}
    ],
    medium:[
      {w:[6,8],h:[6,9],f:[20,33],m:[7,12],o:[1,3]},
      {w:[6,9],h:[7,10],f:[24,38],m:[8,14],o:[1,4]},
      {w:[7,9],h:[7,10],f:[29,44],m:[9,16],o:[2,5]},
      {w:[8,10],h:[8,11],f:[34,50],m:[11,18],o:[2,6]},
      {w:[8,11],h:[8,12],f:[39,57],m:[12,21],o:[3,7]},
      {w:[9,11],h:[9,12],f:[43,62],m:[14,23],o:[3,7]}
    ],
    hard:[
      {w:[7,9],h:[7,10],f:[27,40],m:[10,16],o:[2,4]},
      {w:[7,10],h:[8,11],f:[31,45],m:[11,18],o:[2,5]},
      {w:[8,10],h:[8,11],f:[35,50],m:[13,20],o:[3,6]},
      {w:[8,11],h:[8,12],f:[39,55],m:[14,22],o:[3,7]},
      {w:[9,11],h:[9,12],f:[43,61],m:[16,25],o:[4,8]},
      {w:[9,12],h:[9,12],f:[47,66],m:[17,27],o:[4,8]}
    ]
  };
  return {...tables[difficulty][stage],stage};
}

function getDifficultyParams(difficulty,level) {
  const lv=Math.max(1,level|0);
  const r=finalRangeFor(difficulty,lv);
  const stage=r.stage;
  const stageStart=[1,6,16,31,51,101][stage];
  const stageEnd=[5,15,30,50,100,160][stage];
  const t=Math.max(0,Math.min(1,(lv-stageStart)/Math.max(1,stageEnd-stageStart)));
  const mode=difficulty==='easy'?0:(difficulty==='medium'?1:2);

  return {
    widthRange:r.w,heightRange:r.h,floorRange:r.f,obstacleRange:r.o,
    minSolutionMoves:r.m[0]+Math.floor(t*(mode===2?2:1)),
    maxSolutionMoves:r.m[1]+Math.floor(t*(mode===2?2:1)),
    minTurns:Math.max(2,Math.floor(r.m[0]*(difficulty==='easy'?.46:difficulty==='medium'?.54:.60))),
    minChoicePoints:difficulty==='easy' ? (stage>=3?1:0) : difficulty==='medium' ? (stage>=1?1:0) : 1,
    minLegalPerMove:difficulty==='easy'?1.22:(difficulty==='medium'?1.34:1.44),
    maxAspect:difficulty==='easy'?1.58:(difficulty==='medium'?1.68:1.74),
    minBulk:difficulty==='easy'?.72:(difficulty==='medium'?.69:.66),
    minBoxFill:difficulty==='easy'?.55:(difficulty==='medium'?.50:.46),
    pressure:Math.min(1,(lv-1)/100),
    stage,
    stateLimit:difficulty==='easy'?320000:(difficulty==='medium'?520000:780000),
    safeStateLimit:difficulty==='easy'?150000:(difficulty==='medium'?230000:340000),
    attemptLimit:difficulty==='easy'?1600:(difficulty==='medium'?2200:3000)
  };
}

function finalArchetype(difficulty,level,rng) {
  const stage=getFinalStage(level);
  let list;
  if (stage===0) list=['compact','step','small-u','room'];
  else if (stage===1) list=['step','u','corner-notches','side-chamber','room'];
  else if (stage===2) list=['u','courtyard','side-chamber','double-notch','split-room','step'];
  else if (stage===3) list=['courtyard','split-room','long-bar','double-notch','large-u','side-chamber'];
  else list=['long-bars','courtyard','large-u','split-room','double-notch','chambers','offset-holes','large-room'];
  const modeOffset=difficulty==='easy'?0:(difficulty==='medium'?2:4);
  return list[(level+modeOffset+Math.floor(rng()*2))%list.length];
}

function chooseDimensions(params,rng) {
  for (let i=0;i<40;i++) {
    let w=randInt(rng,params.widthRange[0],params.widthRange[1]);
    let h=randInt(rng,params.heightRange[0],params.heightRange[1]);

    // The reference examples often vary between portrait-ish, square and wide
    // boards, but avoid extreme corridor aspect ratios.
    if (finalGeneratorContext.archetype.includes('bar') && rng()<.45) {
      if (rng()<.5) w=Math.min(params.widthRange[1],Math.max(w,h-1));
      else h=Math.min(params.heightRange[1],Math.max(h,w));
    }

    if (Math.max(w/h,h/w)<=params.maxAspect) return {w,h};
  }
  return {w:params.widthRange[0],h:params.heightRange[0]};
}

function chooseStart(rng,w,h) {
  // Edge/corner weighted, rotating by level so consecutive levels do not keep
  // starting from the same side.
  const base=(finalGeneratorContext.level+(finalGeneratorContext.difficulty==='medium'?1:finalGeneratorContext.difficulty==='hard'?2:0))%4;
  const edge=rng()<.72?base:randInt(rng,0,3);

  function edgeCoord(max) {
    if (rng()<.58) return rng()<.5?1:max;
    return randInt(rng,1,max);
  }

  if (edge===0) return {x:edgeCoord(w),y:1};
  if (edge===1) return {x:edgeCoord(w),y:h};
  if (edge===2) return {x:1,y:edgeCoord(h)};
  return {x:w,y:edgeCoord(h)};
}

function finalCellsRect(x0,y0,w,h) {
  const cells=[];
  for (let y=y0;y<y0+h;y++) for (let x=x0;x<x0+w;x++) cells.push({x,y});
  return cells;
}

function canModifyCells(cells,sx,sy,lockedStops) {
  for (const p of cells) {
    if (!inside(p.x,p.y)) return false;
    if (p.x===sx&&p.y===sy) return false;
    if (lockedStops && lockedStops.has(keyOf(p.x,p.y))) return false;
  }
  return true;
}

function tryCarveVoid(board,cells,sx,sy,lockedStops,minFloors) {
  if (!canModifyCells(cells,sx,sy,lockedStops)) return false;
  const changed=[];
  for (const p of cells) {
    if (board[p.y][p.x]===CELL_FLOOR) {
      changed.push(p);
      board[p.y][p.x]=CELL_VOID;
    }
  }
  if (!changed.length) return false;

  if (countFloors(board)<minFloors || !floorConnectivity(board,sx,sy)) {
    for (const p of changed) board[p.y][p.x]=CELL_FLOOR;
    return false;
  }
  return true;
}

function applyReferenceSilhouette(board,rng,params,sx,sy,lockedStops) {
  const stage=params.stage;
  const w=mapWidth,h=mapHeight;
  const minFloors=Math.max(8,params.floorRange[0]-5);
  const archetype=finalGeneratorContext.archetype;

  // Clean stepped / notched outer silhouettes.
  const edgeCuts=stage===0?randInt(rng,0,1):stage<=2?randInt(rng,1,2):randInt(rng,1,3);
  for (let i=0;i<edgeCuts;i++) {
    const side=(i+levelHashSide(rng))%4;
    const depth=stage>=4 && rng()<.28?2:1;
    const span=Math.min(
      side<2?w:h,
      randInt(rng,1,stage>=3?Math.min(4,side<2?w:h):Math.min(3,side<2?w:h))
    );
    let cells=[];
    if (side===0) cells=finalCellsRect(randInt(rng,1,Math.max(1,w-span+1)),1,span,depth);
    if (side===1) cells=finalCellsRect(randInt(rng,1,Math.max(1,w-span+1)),h-depth+1,span,depth);
    if (side===2) cells=finalCellsRect(1,randInt(rng,1,Math.max(1,h-span+1)),depth,span);
    if (side===3) cells=finalCellsRect(w-depth+1,randInt(rng,1,Math.max(1,h-span+1)),depth,span);
    tryCarveVoid(board,cells,sx,sy,lockedStops,minFloors);
  }

  // Strong archetype-specific cuts, similar to the large clean openings seen in
  // the supplied reference screenshots.
  if ((archetype==='u'||archetype==='large-u'||archetype==='small-u') && w>=5&&h>=5) {
    const wide=archetype==='large-u';
    const rw=Math.min(w-2,Math.max(1,Math.floor(w*(wide?.42:.30))));
    const rh=Math.min(h-2,Math.max(2,Math.floor(h*(wide?.45:.34))));
    const fromTop=rng()<.5;
    const x0=randInt(rng,2,Math.max(2,w-rw));
    tryCarveVoid(board,finalCellsRect(x0,fromTop?1:h-rh+1,rw,rh),sx,sy,lockedStops,minFloors);
  }

  if ((archetype==='courtyard'||archetype==='offset-holes'||archetype==='chambers') && w>=7&&h>=7) {
    const holes=archetype==='offset-holes'?2:1;
    for (let i=0;i<holes;i++) {
      const rw=randInt(rng,1,Math.min(stage>=4?3:2,w-4));
      const rh=randInt(rng,1,Math.min(stage>=4?3:2,h-4));
      const x0=randInt(rng,2,Math.max(2,w-rw));
      const y0=randInt(rng,2,Math.max(2,h-rh));
      tryCarveVoid(board,finalCellsRect(x0,y0,rw,rh),sx,sy,lockedStops,minFloors);
    }
  }

  if ((archetype==='split-room'||archetype==='side-chamber'||archetype==='double-notch') && stage>=1) {
    const sideA=rng()<.5?2:3;
    const depth=stage>=4?randInt(rng,1,2):1;
    const span=randInt(rng,2,Math.max(2,Math.min(h-2,stage>=3?4:3)));
    const y0=randInt(rng,2,Math.max(2,h-span));
    const cells=sideA===2?finalCellsRect(1,y0,depth,span):finalCellsRect(w-depth+1,y0,depth,span);
    tryCarveVoid(board,cells,sx,sy,lockedStops,minFloors);

    if (archetype==='double-notch') {
      const sideB=sideA===2?3:2;
      const span2=randInt(rng,1,Math.max(1,Math.min(h-2,3)));
      const y1=randInt(rng,2,Math.max(2,h-span2));
      const cells2=sideB===2?finalCellsRect(1,y1,1,span2):finalCellsRect(w,y1,1,span2);
      tryCarveVoid(board,cells2,sx,sy,lockedStops,minFloors);
    }
  }
}

function levelHashSide(rng) {
  return Math.floor(rng()*4);
}

function tryPlaceWallPrimitive(board,cells,sx,sy,lockedStops,minFloors) {
  if (!canModifyCells(cells,sx,sy,lockedStops)) return false;
  if (cells.some(p=>board[p.y][p.x]!==CELL_FLOOR)) return false;

  for (const p of cells) board[p.y][p.x]=CELL_WALL;
  const ok=countFloors(board)>=minFloors && floorConnectivity(board,sx,sy);
  if (!ok) {
    for (const p of cells) board[p.y][p.x]=CELL_FLOOR;
    return false;
  }
  return true;
}

function referenceWallShapes(stage,rng) {
  const basic=[
    [[0,0]],
    [[0,0],[1,0]],
    [[0,0],[0,1]]
  ];
  if (stage>=1) basic.push(
    [[0,0],[1,0],[2,0]],
    [[0,0],[0,1],[0,2]],
    [[0,0],[1,0],[0,1]]
  );
  if (stage>=2) basic.push(
    [[0,0],[1,0],[2,0],[3,0]],
    [[0,0],[0,1],[0,2],[0,3]],
    [[0,0],[1,0],[0,1],[1,1]],
    [[0,0],[1,0],[2,0],[0,1]]
  );
  if (stage>=3) basic.push(
    [[0,0],[1,0],[2,0],[3,0],[4,0]],
    [[0,0],[0,1],[0,2],[0,3],[0,4]],
    [[0,0],[1,0],[2,0],[0,1],[0,2]]
  );
  return basic;
}

function placeReferenceStructures(board,rng,params,sx,sy,lockedStops) {
  const stage=params.stage;
  const target=randInt(rng,params.obstacleRange[0],params.obstacleRange[1]);
  const minFloors=Math.max(8,params.floorRange[0]-6);
  let placed=0;

  // First visually extend some construction stopping walls into cleaner bars.
  const seeds=[...lockedStops].map(k=>{
    const [x,y]=k.split(',').map(Number); return {x,y};
  });
  for (const s of seeds) {
    if (placed>=Math.max(1,Math.floor(target*.45))) break;
    if (board[s.y]?.[s.x]!==CELL_WALL) continue;

    const horizontal=rng()<.5;
    const maxLen=stage>=4?5:stage>=2?4:3;
    const len=randInt(rng,2,maxLen);
    const dir=rng()<.5?-1:1;
    let grew=0;
    for (let i=1;i<len;i++) {
      const x=s.x+(horizontal?i*dir:0),y=s.y+(horizontal?0:i*dir);
      if (!inside(x,y)) break;
      if (board[y][x]===CELL_VOID) {
        board[y][x]=CELL_WALL; grew++;
      } else break;
    }
    if (grew) placed++;
  }

  const shapes=referenceWallShapes(stage,rng);
  const attempts=Math.max(20,target*45);
  for (let a=0;a<attempts && placed<target;a++) {
    let shape=pick(rng,shapes);

    // Late maps strongly prefer bars / rectangles / L structures over single blocks.
    if (stage>=3 && shape.length===1 && rng()<.88) continue;
    if (stage>=4 && shape.length<3 && rng()<.65) continue;

    const maxDx=Math.max(...shape.map(p=>p[0]));
    const maxDy=Math.max(...shape.map(p=>p[1]));
    if (mapWidth-maxDx<3 || mapHeight-maxDy<3) continue;

    const x0=randInt(rng,2,mapWidth-maxDx-1);
    const y0=randInt(rng,2,mapHeight-maxDy-1);
    const cells=shape.map(([dx,dy])=>({x:x0+dx,y:y0+dy}));

    if (tryPlaceWallPrimitive(board,cells,sx,sy,lockedStops,minFloors)) placed++;
  }

  return placed;
}

function smoothFinalSilhouette(board,sx,sy,lockedStops,minFloors) {
  // Remove only obvious one-cell dangling floor spikes. The reference maps use
  // stepped edges, but generally not random single-tile tendrils.
  let changed=true,passes=0;
  while (changed && passes++<2) {
    changed=false;
    const candidates=[];
    for (let y=1;y<=mapHeight;y++) for (let x=1;x<=mapWidth;x++) {
      if (board[y][x]!==CELL_FLOOR) continue;
      if (x===sx&&y===sy) continue;
      if (lockedStops.has(keyOf(x,y))) continue;
      if (countFloorNeighbors(board,x,y)<=1) candidates.push({x,y});
    }

    for (const p of candidates) {
      board[p.y][p.x]=CELL_VOID;
      if (countFloors(board)>=minFloors && floorConnectivity(board,sx,sy)) changed=true;
      else board[p.y][p.x]=CELL_FLOOR;
    }
  }
}

function finalReferenceMetrics(board) {
  const structure=analyzeMapStructure(board);
  const shape=shapeQuality(board);
  let longRows=0,longCols=0,holes=0;

  for (let y=1;y<=mapHeight;y++) {
    let run=0,best=0;
    for (let x=1;x<=mapWidth;x++) {
      if (board[y][x]===CELL_WALL) { run++;best=Math.max(best,run); }
      else run=0;
    }
    if (best>=3) longRows++;
  }
  for (let x=1;x<=mapWidth;x++) {
    let run=0,best=0;
    for (let y=1;y<=mapHeight;y++) {
      if (board[y][x]===CELL_WALL) { run++;best=Math.max(best,run); }
      else run=0;
    }
    if (best>=3) longCols++;
  }

  // Count VOID cells enclosed on all four cardinal sides by non-VOID somewhere
  // along those directions. This is only a rough "internal opening" metric.
  for (let y=2;y<mapHeight;y++) for (let x=2;x<mapWidth;x++) {
    if (board[y][x]!==CELL_VOID) continue;
    let l=false,r=false,u=false,d=false;
    for (let xx=x-1;xx>=1;xx--) if (board[y][xx]!==CELL_VOID) {l=true;break;}
    for (let xx=x+1;xx<=mapWidth;xx++) if (board[y][xx]!==CELL_VOID) {r=true;break;}
    for (let yy=y-1;yy>=1;yy--) if (board[yy][x]!==CELL_VOID) {u=true;break;}
    for (let yy=y+1;yy<=mapHeight;yy++) if (board[yy][x]!==CELL_VOID) {d=true;break;}
    if (l&&r&&u&&d) holes++;
  }

  return {...structure,...shape,longRows,longCols,holes};
}

function finalDifficultyScore(params,path,quality,metrics,graphCheck,floorCount) {
  const avgLegal=quality.totalLegal/Math.max(1,path.length);
  const macro=metrics.longRows*2.0+metrics.longCols*2.0+Math.min(metrics.holes,6)*.7;
  return path.length*2.7 +
    quality.turns*1.35 +
    quality.choicePoints*2.1 +
    quality.revisits*1.5 +
    avgLegal*2.0 +
    floorCount*.20 +
    Math.min(12,graphCheck.stopCount*.18) +
    macro;
}

function acceptsFinalReferenceMap(params,path,quality,metrics,graphCheck,floorCount) {
  if (!graphCheck.ok) return false;
  if (metrics.aspect>params.maxAspect) return false;
  if (metrics.bulk<params.minBulk) return false;
  if (metrics.boxFill<params.minBoxFill) return false;
  if (metrics.thinEnds>Math.max(2,Math.floor(floorCount*.075))) return false;
  if (floorCount<params.floorRange[0]-5 || floorCount>params.floorRange[1]+4) return false;

  // Difficulty is allowed a wider solution band on big structural levels because
  // guaranteed routes can be longer than the true shortest path.
  if (path.length<params.minSolutionMoves) return false;
  if (quality.turns<params.minTurns) return false;
  if (quality.choicePoints<params.minChoicePoints) return false;

  // Later levels must actually use the reference-style structural vocabulary.
  if (params.stage>=3 && metrics.wallCells>=3 && metrics.largestWall<2) return false;
  if (params.stage>=4 && floorCount>=38) {
    if (metrics.wallCells<3 && metrics.holes<1) return false;
  }

  return true;
}

function buildGuaranteedBoard(difficulty,level) {
  const cacheKey=`final:${difficulty}:${level}`;
  const cached=generatedLevelCache.get(cacheKey);
  if (cached) return cloneGeneratedLevel(cached);

  const params=getDifficultyParams(difficulty,level);
  palette=PALETTES[(level+(difficulty==='medium'?1:difficulty==='hard'?2:0)-1)%PALETTES.length];

  for (let attempt=0;attempt<params.attemptLimit;attempt++) {
    const rng=mulberry32((DIFFICULTY[difficulty].seed ^ hashString(`FINAL:${difficulty}:${level}:${attempt}`))>>>0);
    const archetype=finalArchetype(difficulty,level,rng);
    finalGeneratorContext={difficulty,level,stage:params.stage,archetype};
    generatorContext={difficulty,level,archetype};

    const dims=chooseDimensions(params,rng);
    const board=newVoidBoard(dims.w,dims.h);
    const area=dims.w*dims.h;

    // Dense floor target rises by stage, but remains varied from level to level.
    const targetLow=Math.max(8,params.floorRange[0]-2);
    const targetHigh=Math.min(params.floorRange[1],area-1);
    const floorTarget=randInt(rng,targetLow,Math.max(targetLow,targetHigh));

    // Solution-first skeleton still gives useful stopping geometry. Then it is
    // expanded into large room-like masses before reference-style carving.
    const skeletonFraction=params.stage<=1?.42:params.stage<=3?.35:.29;
    const skeletonTarget=Math.max(7,Math.floor(floorTarget*skeletonFraction));
    const skeleton=buildRouteSkeleton(board,rng,params,skeletonTarget);
    if (skeleton.floorCount<Math.min(7,skeletonTarget) || skeleton.route.length<3) continue;

    expandSilhouette(board,rng,Math.floor(floorTarget*.82),skeleton.lockedStops);
    densifySilhouette(board,rng,floorTarget,skeleton.lockedStops);

    applyReferenceSilhouette(board,rng,params,skeleton.sx,skeleton.sy,skeleton.lockedStops);
    placeReferenceStructures(board,rng,params,skeleton.sx,skeleton.sy,skeleton.lockedStops);
    cleanInvisibleWalls(board,skeleton.lockedStops);
    smoothFinalSilhouette(board,skeleton.sx,skeleton.sy,skeleton.lockedStops,Math.max(8,params.floorRange[0]-5));

    const floorCount=countFloors(board);
    if (floorCount<Math.max(8,params.floorRange[0]-5)) continue;
    if (!floorConnectivity(board,skeleton.sx,skeleton.sy)) continue;

    const metrics=finalReferenceMetrics(board);
    if (metrics.aspect>params.maxAspect || metrics.bulk<params.minBulk-.03 || metrics.boxFill<params.minBoxFill) continue;

    const {bitIndex,count}=buildBitIndex(board);
    const startBit=bitIndex.get(keyOf(skeleton.sx,skeleton.sy));
    if (startBit===undefined || count!==floorCount) continue;
    const startMask=1n<<BigInt(startBit);

    // Strong graph check is the scalable final safety guarantee.
    const graphCheck=validateStrongStoppingCoverage(board,skeleton.sx,skeleton.sy,bitIndex,count);
    if (!graphCheck.ok) continue;

    // Prefer the true shortest exact solution while state size is practical.
    // On very large boards, a guaranteed coverage route is enough for validation
    // and hints; safety is already proven by the stopping graph.
    let path=null;
    if (floorCount<=52) {
      path=solveState(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,params.stateLimit);
    }
    if (!path) {
      path=findGuaranteedCoveragePath(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,650);
    }
    if (!path || !path.length) continue;

    const quality=measureSolutionQuality(board,skeleton.sx,skeleton.sy,path,bitIndex);
    if (!acceptsFinalReferenceMap(params,path,quality,metrics,graphCheck,floorCount)) continue;

    // Cross-check the original exact full-recoverability validator on moderate
    // boards. Larger boards rely on the stronger scalable graph theorem above.
    let exactSafety=null;
    if (floorCount<=44) {
      exactSafety=validateFullyRecoverableBoard(
        board,skeleton.sx,skeleton.sy,bitIndex,count,startMask,params.safeStateLimit
      );
      if (!exactSafety.ok) continue;
    }

    const score=finalDifficultyScore(params,path,quality,metrics,graphCheck,floorCount);
    const result={
      board,sx:skeleton.sx,sy:skeleton.sy,floorCount,solution:path,params,
      mapWidth,mapHeight,qualityScore:score,
      safeStateCount:exactSafety?.stateCount||0,
      archetype,
      diagnostics:{
        structuralGuarantee:true,
        guaranteeReason:'strongly-connected-stopping-graph + every floor tile crossed',
        metrics,quality,
        stopCount:graphCheck.stopCount,
        archetype,stage:params.stage
      }
    };

    generatedLevelCache.set(cacheKey,cloneGeneratedLevel(result));
    return cloneGeneratedLevel(result);
  }

  // Keep a robust escape hatch, but mark it so runtime safety falls back to the
  // exact solver if an exceptionally unlucky seed ever reaches this branch.
  console.warn('FINAL generator fallback used for',difficulty,level);
  const fallback=buildV3Fallback(params,difficulty,level);
  fallback.archetype='fallback';
  fallback.diagnostics={...(fallback.diagnostics||{}),structuralGuarantee:false,archetype:'fallback'};
  return fallback;
}


// ============================================================================
// FROZEN FINAL GENERATOR
// ============================================================================

function frozenStage(level) {
  if (level<=5) return 0;
  if (level<=15) return 1;
  if (level<=30) return 2;
  if (level<=50) return 3;
  if (level<=100) return 4;
  return 5;
}

function frozenDifficultyParams(difficulty,level) {
  const s=frozenStage(level);
  const tables={
    easy:[
      {w:[5,6],h:[5,7],f:[14,22],m:[4,8],o:[0,1]},
      {w:[5,7],h:[6,8],f:[18,28],m:[5,10],o:[0,2]},
      {w:[6,8],h:[6,9],f:[22,34],m:[6,12],o:[1,3]},
      {w:[7,9],h:[7,10],f:[26,38],m:[7,14],o:[1,4]},
      {w:[7,10],h:[8,11],f:[30,44],m:[8,16],o:[1,5]},
      {w:[8,10],h:[8,11],f:[32,48],m:[9,18],o:[2,5]}
    ],
    medium:[
      {w:[7,8],h:[7,9],f:[28,40],m:[7,12],o:[1,3]},
      {w:[7,9],h:[7,10],f:[32,44],m:[8,14],o:[1,4]},
      {w:[8,9],h:[8,10],f:[36,50],m:[9,16],o:[2,5]},
      {w:[8,10],h:[8,11],f:[40,56],m:[10,18],o:[2,6]},
      {w:[9,11],h:[9,12],f:[48,68],m:[12,21],o:[3,7]},
      {w:[9,11],h:[9,12],f:[52,74],m:[13,23],o:[3,8]}
    ],
    hard:[
      {w:[8,9],h:[8,10],f:[35,50],m:[10,16],o:[2,4]},
      {w:[8,10],h:[8,11],f:[40,55],m:[11,18],o:[2,5]},
      {w:[8,10],h:[9,11],f:[45,62],m:[12,20],o:[3,6]},
      {w:[9,11],h:[9,12],f:[50,68],m:[14,22],o:[3,7]},
      {w:[10,12],h:[10,13],f:[60,88],m:[16,26],o:[4,8]},
      {w:[10,13],h:[10,14],f:[70,105],m:[18,30],o:[4,9]}
    ]
  };
  const t=tables[difficulty][s];
  return {
    widthRange:t.w,heightRange:t.h,floorRange:t.f,
    minSolutionMoves:t.m[0],maxSolutionMoves:t.m[1],
    obstacleRange:t.o,stage:s,
    maxAspect:difficulty==='easy'?1.50:(difficulty==='medium'?1.60:1.68),
    minBulk:difficulty==='easy'?.73:(difficulty==='medium'?.70:.67),
    minBoxFill:difficulty==='easy'?.58:(difficulty==='medium'?.54:.50),
    minTurns:Math.max(2,Math.floor(t.m[0]*(difficulty==='easy'?.48:difficulty==='medium'?.56:.62))),
    minChoicePoints:difficulty==='easy'?(s>=3?1:0):(difficulty==='medium'?(s>=1?1:0):1),
    minLegalPerMove:difficulty==='easy'?1.20:(difficulty==='medium'?1.32:1.42),
    stateLimit:difficulty==='easy'?360000:(difficulty==='medium'?620000:900000),
    safeStateLimit:difficulty==='easy'?170000:(difficulty==='medium'?260000:380000),
    attemptLimit:difficulty==='easy'?2000:(difficulty==='medium'?2800:3800)
  };
}

function getDifficultyParams(difficulty,level) {
  return frozenDifficultyParams(difficulty,level);
}

function frozenArchetypes(difficulty,stage) {
  if (difficulty==='easy') {
    if (stage===0) return ['compact-step','simple-u','clean-room','corner-cut'];
    if (stage<=2) return ['simple-u','wide-step','corner-cut','small-courtyard','side-notch'];
    return ['wide-u','clean-courtyard','side-chamber','split-room','long-bar-light'];
  }
  if (difficulty==='medium') {
    if (stage<=1) return ['wide-step','u-room','side-chamber','clean-courtyard','split-room'];
    if (stage<=3) return ['large-u','courtyard','double-notch','long-bar','split-room','offset-hole'];
    return ['large-u','courtyard','long-bars','double-notch','offset-holes','large-room'];
  }
  if (stage<=1) return ['large-u','courtyard','split-room','long-bar','double-notch'];
  if (stage<=3) return ['large-u','courtyard','long-bars','offset-hole','double-notch','chambers'];
  return ['large-u','courtyard','long-bars','double-notch','offset-holes','chambers','multi-bar','large-room'];
}

function frozenArchetype(difficulty,level,rng) {
  const list=frozenArchetypes(difficulty,frozenStage(level));
  const base=(level+(difficulty==='medium'?2:difficulty==='hard'?4:0))%list.length;
  return list[(base+(rng()<.20?1:0))%list.length];
}

function chooseDimensions(params,rng) {
  for (let i=0;i<50;i++) {
    const w=randInt(rng,params.widthRange[0],params.widthRange[1]);
    const h=randInt(rng,params.heightRange[0],params.heightRange[1]);
    if (Math.max(w/h,h/w)<=params.maxAspect) return {w,h};
  }
  return {w:params.widthRange[0],h:params.heightRange[0]};
}

function frozenRect(x0,y0,w,h) {
  const cells=[];
  for (let y=y0;y<y0+h;y++) for (let x=x0;x<x0+w;x++) cells.push({x,y});
  return cells;
}

function frozenOuterCuts(board,rng,params,sx,sy,lockedStops,archetype) {
  const w=mapWidth,h=mapHeight,minFloors=Math.max(10,params.floorRange[0]-7);
  const cuts=[];

  if (archetype.includes('u')) {
    const rw=Math.max(1,Math.min(w-2,Math.floor(w*(params.stage>=3?.38:.30))));
    const rh=Math.max(2,Math.min(h-2,Math.floor(h*(params.stage>=3?.40:.30))));
    cuts.push(frozenRect(randInt(rng,2,Math.max(2,w-rw)),rng()<.5?1:h-rh+1,rw,rh));
  }

  if (archetype.includes('corner-cut')||archetype==='wide-step'||archetype==='compact-step') {
    const corner=randInt(rng,0,3);
    const rw=Math.max(1,Math.floor(w*(params.stage>=2?.22:.18)));
    const rh=Math.max(1,Math.floor(h*(params.stage>=2?.22:.18)));
    cuts.push(frozenRect(corner%2===0?1:w-rw+1,corner<2?1:h-rh+1,rw,rh));
  }

  if (archetype.includes('double-notch')) {
    const span=Math.max(2,Math.floor(h*.22));
    cuts.push(frozenRect(1,randInt(rng,2,Math.max(2,h-span)),1,span));
    cuts.push(frozenRect(w,randInt(rng,2,Math.max(2,h-span)),1,span));
  }

  if (archetype.includes('side-chamber')||archetype.includes('split-room')) {
    const side=rng()<.5?1:w;
    const span=Math.max(2,Math.floor(h*.28));
    cuts.push(frozenRect(side===1?1:w,randInt(rng,2,Math.max(2,h-span)),1,span));
    if (archetype.includes('split-room')&&params.stage>=2) {
      const span2=Math.max(2,Math.floor(w*.28));
      cuts.push(frozenRect(randInt(rng,2,Math.max(2,w-span2)),rng()<.5?1:h,span2,1));
    }
  }

  if (archetype.includes('courtyard')||archetype.includes('offset-hole')) {
    const holes=archetype.includes('offset-holes')?2:1;
    for (let i=0;i<holes;i++) {
      if (w<7||h<7) continue;
      const rw=randInt(rng,1,Math.min(params.stage>=4?3:2,w-4));
      const rh=randInt(rng,1,Math.min(params.stage>=4?3:2,h-4));
      cuts.push(frozenRect(randInt(rng,2,w-rw),randInt(rng,2,h-rh),rw,rh));
    }
  }

  const extra=params.stage===0?0:params.stage<=2?1:params.stage<=4?2:3;
  for (let i=0;i<extra;i++) {
    const side=randInt(rng,0,3);
    const span=randInt(rng,1,Math.min(params.stage>=4?4:3,side<2?w:h));
    const depth=(params.stage>=4&&rng()<.28)?2:1;
    let c=[];
    if (side===0) c=frozenRect(randInt(rng,1,Math.max(1,w-span+1)),1,span,depth);
    if (side===1) c=frozenRect(randInt(rng,1,Math.max(1,w-span+1)),h-depth+1,span,depth);
    if (side===2) c=frozenRect(1,randInt(rng,1,Math.max(1,h-span+1)),depth,span);
    if (side===3) c=frozenRect(w-depth+1,randInt(rng,1,Math.max(1,h-span+1)),depth,span);
    cuts.push(c);
  }

  for (const cells of cuts) tryCarveVoid(board,cells,sx,sy,lockedStops,minFloors);
}

function frozenWallPool(stage,difficulty) {
  const p=[[[0,0],[1,0]],[[0,0],[0,1]]];
  if (stage>=1) p.push(
    [[0,0],[1,0],[2,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1]]
  );
  if (stage>=2) p.push(
    [[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[0,2],[0,3]],
    [[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[0,1]]
  );
  if (stage>=3) p.push(
    [[0,0],[1,0],[2,0],[3,0],[4,0]],[[0,0],[0,1],[0,2],[0,3],[0,4]],
    [[0,0],[1,0],[2,0],[3,0],[0,1]],[[0,0],[1,0],[0,1],[0,2]]
  );
  if (stage>=4) p.push(
    [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0]],[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5]],
    [[0,0],[1,0],[2,0],[0,1],[0,2],[0,3]],[[0,0],[1,0],[2,0],[1,1]]
  );
  return difficulty==='easy'?p.filter(s=>s.length<=4):p;
}

function wallTouchesOuterVoidTooMuch(board,cells) {
  for (const p of cells) {
    let exposed=0;
    for (const d of DIRS) {
      const nx=p.x+d.dx,ny=p.y+d.dy;
      if (!inside(nx,ny)||board[ny][nx]===CELL_VOID) exposed++;
    }
    if (exposed>=2) return true;
  }
  return false;
}


function v5TryWallGroup(board,cells,sx,sy,lockedStops,minFloors) {
  if (!cells.length||!canModifyCells(cells,sx,sy,lockedStops)) return false;
  if (cells.some(p=>board[p.y]?.[p.x]!==CELL_FLOOR)) return false;
  for (const p of cells) board[p.y][p.x]=CELL_WALL;
  if (wallTouchesOuterVoidTooMuch(board,cells)||countFloors(board)<minFloors||!floorConnectivity(board,sx,sy)) {
    for (const p of cells) board[p.y][p.x]=CELL_FLOOR;
    return false;
  }
  return true;
}

function v5LineCells(x,y,len,horizontal=true) {
  const cells=[];
  for (let i=0;i<len;i++) cells.push({x:x+(horizontal?i:0),y:y+(horizontal?0:i)});
  return cells;
}

function v5LCells(x,y,a,b,orientation=0) {
  const set=new Map();
  function add(px,py){set.set(`${px},${py}`,{x:px,y:py})}
  for(let i=0;i<a;i++){
    if(orientation===0)add(x+i,y);
    if(orientation===1)add(x,y+i);
    if(orientation===2)add(x-i,y);
    if(orientation===3)add(x,y-i);
  }
  for(let j=0;j<b;j++){
    if(orientation===0)add(x,y+j);
    if(orientation===1)add(x-j,y);
    if(orientation===2)add(x,y-j);
    if(orientation===3)add(x+j,y);
  }
  return [...set.values()];
}

function placeV5StructuredWalls(board,rng,params,sx,sy,lockedStops) {
  // V18 invariant: every VISIBLE obstacle is a clean rectangle/bar only.
  // Route-stopping geometry is CELL_BLOCKER and never enters this function.
  const difficulty=finalGeneratorContext.difficulty;
  const stage=params.stage;
  const minFloors=Math.max(10,params.floorRange[0]-8);
  const wanted=randInt(rng,params.obstacleRange[0],params.obstacleRange[1]);
  if (!wanted) return 0;

  const maxGroups=difficulty==='easy'?Math.min(wanted,2):Math.min(wanted,4);
  let placed=0;

  function perimeterIsFloor(cells){
    const set=new Set(cells.map(p=>keyOf(p.x,p.y)));
    for(const p of cells){
      for(const d of DIRS){
        const nx=p.x+d.dx,ny=p.y+d.dy;
        if(set.has(keyOf(nx,ny))) continue;
        // Visible walls must be fully embedded in actual playable floor.
        // They may never touch exterior void or invisible blockers.
        if(!inside(nx,ny) || !isPaintableValue(board[ny]?.[nx])) return false;
      }
    }
    return true;
  }

  function attemptRect(x0,y0,w,h){
    if(placed>=maxGroups) return false;
    const cells=frozenRect(x0,y0,w,h);
    if(!cells.length || !canModifyCells(cells,sx,sy,lockedStops)) return false;
    if(cells.some(p=>board[p.y]?.[p.x]!==CELL_FLOOR)) return false;
    if(!perimeterIsFloor(cells)) return false;
    for(const p of cells) board[p.y][p.x]=CELL_WALL;
    const ok=countFloors(board)>=minFloors && floorConnectivity(board,sx,sy);
    if(!ok){ for(const p of cells) board[p.y][p.x]=CELL_FLOOR; return false; }
    placed++; return true;
  }

  // Deterministic clean primitives only: 1xN, Nx1, or compact rectangles.
  const attempts=Math.max(80,maxGroups*80);
  for(let a=0;a<attempts && placed<maxGroups;a++){
    const kind=rng();
    let w=1,h=1;
    if(kind<0.42){
      w=randInt(rng,2,Math.max(2,Math.min(mapWidth-4,stage>=3?5:4))); h=1;
    }else if(kind<0.84){
      w=1; h=randInt(rng,2,Math.max(2,Math.min(mapHeight-4,stage>=3?5:4)));
    }else{
      w=randInt(rng,2,Math.max(2,Math.min(mapWidth-4,stage>=3?3:2)));
      h=randInt(rng,2,Math.max(2,Math.min(mapHeight-4,2)));
    }
    if(mapWidth-w<2 || mapHeight-h<2) continue;
    const x0=randInt(rng,2,mapWidth-w);
    const y0=randInt(rng,2,mapHeight-h);
    attemptRect(x0,y0,w,h);
  }
  return placed;
}
function placeFrozenInternalWalls(board,rng,params,sx,sy,lockedStops) {
  const target=randInt(rng,params.obstacleRange[0],params.obstacleRange[1]);
  if (!target) return 0;
  const shapes=frozenWallPool(params.stage,finalGeneratorContext.difficulty);
  const minFloors=Math.max(10,params.floorRange[0]-8);
  let placed=0;

  for (let a=0;a<target*70+40&&placed<target;a++) {
    let shape=pick(rng,shapes);
    if (params.stage>=3&&shape.length<3&&rng()<.75) continue;
    if (params.stage>=4&&shape.length<4&&rng()<.55) continue;

    const maxDx=Math.max(...shape.map(p=>p[0])),maxDy=Math.max(...shape.map(p=>p[1]));
    if (mapWidth-maxDx<3||mapHeight-maxDy<3) continue;
    const x0=randInt(rng,2,mapWidth-maxDx-1),y0=randInt(rng,2,mapHeight-maxDy-1);
    const cells=shape.map(([dx,dy])=>({x:x0+dx,y:y0+dy}));
    if (!canModifyCells(cells,sx,sy,lockedStops)) continue;
    if (cells.some(p=>board[p.y][p.x]!==CELL_FLOOR)) continue;

    for (const p of cells) board[p.y][p.x]=CELL_WALL;
    if (wallTouchesOuterVoidTooMuch(board,cells)||countFloors(board)<minFloors||!floorConnectivity(board,sx,sy)) {
      for (const p of cells) board[p.y][p.x]=CELL_FLOOR;
      continue;
    }
    placed++;
  }
  return placed;
}

function removeProtrudingWalls(board) {
  let changed=true,passes=0;
  while (changed&&passes++<3) {
    changed=false;
    for (let y=1;y<=mapHeight;y++) for (let x=1;x<=mapWidth;x++) {
      if (board[y][x]!==CELL_WALL) continue;
      let voidSides=0,floorSides=0;
      for (const d of DIRS) {
        const nx=x+d.dx,ny=y+d.dy;
        if (!inside(nx,ny)||board[ny][nx]===CELL_VOID) voidSides++;
        else if (isPaintableValue(board[ny][nx])) floorSides++;
      }
      if (voidSides>=2) {
        board[y][x]=floorSides>=2?CELL_FLOOR:CELL_VOID;
        changed=true;
      }
    }
  }
}

function frozenStartQuality(board,sx,sy) {
  let floorNeighbors=0,voidNeighbors=0;
  for (const d of DIRS) {
    const nx=sx+d.dx,ny=sy+d.dy;
    if (!inside(nx,ny)||board[ny][nx]===CELL_VOID) voidNeighbors++;
    else if (isPaintableValue(board[ny][nx])) floorNeighbors++;
  }
  return floorNeighbors>=1&&floorNeighbors<=3&&voidNeighbors>=1;
}

function frozenSignature(board,archetype,sx,sy) {
  const m=finalReferenceMetrics(board);
  return {
    archetype,w:mapWidth,h:mapHeight,floor:countFloors(board),wall:m.wallCells,
    holes:m.holes,long:m.longRows+m.longCols,
    startEdge:(sy===1?'T':sy===mapHeight?'B':sx===1?'L':sx===mapWidth?'R':'I')
  };
}

function frozenTooSimilar(a,b) {
  if (!a||!b) return false;
  let s=0;
  if (a.archetype===b.archetype) s+=3;
  if (a.w===b.w&&a.h===b.h) s+=2;
  if (Math.abs(a.floor-b.floor)<=3) s++;
  if (Math.abs(a.wall-b.wall)<=1) s++;
  if (a.startEdge===b.startEdge) s++;
  if (Math.abs(a.holes-b.holes)<=1) s++;
  if (Math.abs(a.long-b.long)<=1) s++;
  return s>=8;
}

function acceptsFrozenMap(params,path,quality,m,graph,floorCount,sig,prevSig) {
  if (!graph.ok||m.aspect>params.maxAspect||m.bulk<params.minBulk||m.boxFill<params.minBoxFill) return false;
  if (m.thinEnds>Math.max(2,Math.floor(floorCount*.06))) return false;
  if (path.length<params.minSolutionMoves||quality.turns<params.minTurns||quality.choicePoints<params.minChoicePoints) return false;
  if (frozenTooSimilar(sig,prevSig)) return false;

  if (finalGeneratorContext.difficulty==='easy') {
    if (params.stage<=1&&m.wallCells>5) return false;
  } else if (finalGeneratorContext.difficulty==='medium') {
    if (params.stage>=3&&floorCount>=40&&m.wallCells<2&&m.holes<1) return false;
  } else {
    if (params.stage>=2&&floorCount>=45&&m.wallCells<3&&m.holes<1) return false;
    if (params.stage>=4&&floorCount>=58&&m.longRows+m.longCols<1&&m.holes<1) return false;
  }
  return true;
}

function buildGuaranteedBoard(difficulty,level) {
  const cacheKey=`frozen:${difficulty}:${level}`;
  const cached=generatedLevelCache.get(cacheKey);
  if (cached) return cloneGeneratedLevel(cached);

  const params=getDifficultyParams(difficulty,level);
  palette=PALETTES[(level+(difficulty==='medium'?1:difficulty==='hard'?2:0)-1)%PALETTES.length];
  const prevSig=level>1?recentLevelSignatures.get(`${difficulty}:${level-1}`)||null:null;

  for (let attempt=0;attempt<params.attemptLimit;attempt++) {
    const rng=mulberry32((DIFFICULTY[difficulty].seed^hashString(`FROZEN:${difficulty}:${level}:${attempt}`))>>>0);
    const archetype=frozenArchetype(difficulty,level,rng);
    finalGeneratorContext={difficulty,level,stage:params.stage,archetype};
    generatorContext={difficulty,level,archetype};

    const dims=chooseDimensions(params,rng);
    const board=newVoidBoard(dims.w,dims.h);
    const area=dims.w*dims.h;
    const low=Math.max(10,params.floorRange[0]-2),high=Math.min(params.floorRange[1],area-1);
    const floorTarget=randInt(rng,low,Math.max(low,high));

    const skeletonFraction=params.stage<=1?.38:params.stage<=3?.30:.24;
    const skeletonTarget=Math.max(7,Math.floor(floorTarget*skeletonFraction));
    const skeleton=buildRouteSkeleton(board,rng,params,skeletonTarget);
    if (skeleton.floorCount<Math.min(7,skeletonTarget)||skeleton.route.length<3) continue;

    expandSilhouette(board,rng,Math.floor(floorTarget*.88),skeleton.lockedStops);
    densifySilhouette(board,rng,floorTarget,skeleton.lockedStops);

    frozenOuterCuts(board,rng,params,skeleton.sx,skeleton.sy,skeleton.lockedStops,archetype);
    removeProtrudingWalls(board);
    cleanInvisibleWalls(board,skeleton.lockedStops);
    placeFrozenInternalWalls(board,rng,params,skeleton.sx,skeleton.sy,skeleton.lockedStops);
    removeProtrudingWalls(board);
    smoothFinalSilhouette(board,skeleton.sx,skeleton.sy,skeleton.lockedStops,Math.max(10,params.floorRange[0]-7));
    // Smoothing can expose a previously internal wall, so run the cleanup once
    // more after silhouette smoothing. This is the final anti-protrusion gate.
    removeProtrudingWalls(board);

    const floorCount=countFloors(board);
    if (floorCount<Math.max(10,params.floorRange[0]-7)||!floorConnectivity(board,skeleton.sx,skeleton.sy)) continue;
    if (!frozenStartQuality(board,skeleton.sx,skeleton.sy)) continue;

    const metrics=finalReferenceMetrics(board);
    if (metrics.aspect>params.maxAspect||metrics.bulk<params.minBulk-.03||metrics.boxFill<params.minBoxFill) continue;

    const {bitIndex,count}=buildBitIndex(board);
    const startBit=bitIndex.get(keyOf(skeleton.sx,skeleton.sy));
    if (startBit===undefined||count!==floorCount) continue;
    const startMask=1n<<BigInt(startBit);

    const graph=validateStrongStoppingCoverage(board,skeleton.sx,skeleton.sy,bitIndex,count);
    if (!graph.ok) continue;

    let path=null;
    if (floorCount<=54) path=solveState(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,params.stateLimit);
    if (!path) path=findGuaranteedCoveragePath(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,1200);
    if (!path||!path.length) continue;

    const quality=measureSolutionQuality(board,skeleton.sx,skeleton.sy,path,bitIndex);
    const sig=frozenSignature(board,archetype,skeleton.sx,skeleton.sy);
    if (!acceptsFrozenMap(params,path,quality,metrics,graph,floorCount,sig,prevSig)) continue;

    let exactSafety=null;
    if (floorCount<=46) {
      exactSafety=validateFullyRecoverableBoard(board,skeleton.sx,skeleton.sy,bitIndex,count,startMask,params.safeStateLimit);
      if (!exactSafety.ok) continue;
    }

    const result={
      board,sx:skeleton.sx,sy:skeleton.sy,floorCount,solution:path,params,
      mapWidth,mapHeight,archetype,
      qualityScore:finalDifficultyScore(params,path,quality,metrics,graph,floorCount),
      safeStateCount:exactSafety?.stateCount||0,
      diagnostics:{
        structuralGuarantee:true,
        guaranteeReason:'strongly-connected-stopping-graph + every floor tile crossed',
        metrics,quality,stopCount:graph.stopCount,archetype,stage:params.stage,signature:sig
      }
    };

    recentLevelSignatures.set(`${difficulty}:${level}`,sig);
    generatedLevelCache.set(cacheKey,cloneGeneratedLevel(result));
    return cloneGeneratedLevel(result);
  }

  console.warn('FROZEN generator fallback used for',difficulty,level);
  const fallback=buildV3Fallback(params,difficulty,level);
  fallback.archetype='fallback';
  fallback.diagnostics={...(fallback.diagnostics||{}),structuralGuarantee:false,archetype:'fallback'};
  return fallback;
}

// ============================================================================
// GENERATOR QUALITY V2
// Visual-architecture selector layered on top of the frozen solvability system.
// It does not weaken any solver/recoverability checks; it simply ranks valid
// candidates and prefers the most deliberate-looking puzzle architecture.
// ============================================================================

function qualityV2FloorRange(difficulty,stage) {
  const ranges={
    easy:[[16,23],[19,29],[23,35],[28,40],[32,46],[35,50]],
    medium:[[29,41],[33,46],[38,52],[43,59],[51,71],[56,78]],
    hard:[[36,51],[41,57],[47,64],[53,72],[63,91],[72,108]]
  };
  return ranges[difficulty][stage];
}

function getDifficultyParams(difficulty,level) {
  const base=frozenDifficultyParams(difficulty,level);
  const f=qualityV2FloorRange(difficulty,base.stage);
  return {
    ...base,
    floorRange:f,
    // More attempts are allowed because V2 intentionally compares several
    // valid candidates instead of taking the first one.
    attemptLimit: difficulty==='easy'?2300:(difficulty==='medium'?3200:4300)
  };
}

function qualityV2WallGroups(board) {
  const seen=new Set();
  const groups=[];
  let isolated=0;
  for (let y=1;y<=mapHeight;y++) for (let x=1;x<=mapWidth;x++) {
    if (board[y][x]!==CELL_WALL || seen.has(keyOf(x,y))) continue;
    const q=[{x,y}]; seen.add(keyOf(x,y));
    let n=0,minX=x,maxX=x,minY=y,maxY=y;
    while(q.length) {
      const p=q.shift(); n++;
      minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);
      minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
      for (const d of DIRS) {
        const nx=p.x+d.dx,ny=p.y+d.dy,k=keyOf(nx,ny);
        if (inside(nx,ny)&&board[ny][nx]===CELL_WALL&&!seen.has(k)) {
          seen.add(k);q.push({x:nx,y:ny});
        }
      }
    }
    if (n===1) isolated++;
    groups.push({size:n,w:maxX-minX+1,h:maxY-minY+1});
  }
  return {groups,isolated};
}

function qualityV2EdgeRoughness(board) {
  // Count rapid in/out transitions along scan lines. Clean reference-like maps
  // can step, but should not look noisy or saw-toothed.
  let transitions=0;
  for (let y=1;y<=mapHeight;y++) {
    let prev=false;
    for (let x=1;x<=mapWidth;x++) {
      const now=board[y][x]!==CELL_VOID;
      if (x>1&&now!==prev) transitions++;
      prev=now;
    }
  }
  for (let x=1;x<=mapWidth;x++) {
    let prev=false;
    for (let y=1;y<=mapHeight;y++) {
      const now=board[y][x]!==CELL_VOID;
      if (y>1&&now!==prev) transitions++;
      prev=now;
    }
  }
  return transitions;
}

function qualityV2OpenFloorRatio(board) {
  let floor=0,open=0;
  for (let y=1;y<=mapHeight;y++) for (let x=1;x<=mapWidth;x++) {
    if (!isPaintableValue(board[y][x])) continue;
    floor++;
    let n=0;
    for (const d of DIRS) if (isPaintableValue(board[y+d.dy]?.[x+d.dx])) n++;
    if (n>=3) open++;
  }
  return floor?open/floor:0;
}

function qualityV2ArchitectureScore(board,metrics,quality,floorCount,archetype,difficulty,stage) {
  const wg=qualityV2WallGroups(board);
  const rough=qualityV2EdgeRoughness(board);
  const openRatio=qualityV2OpenFloorRatio(board);
  const bbox=metrics.bounds || null;

  let score=0;
  score += floorCount*.28;
  score += metrics.bulk*15;
  score += metrics.boxFill*13;
  score += Math.min(6,metrics.longRows+metrics.longCols)*3.3;
  score += Math.min(8,metrics.holes)*1.35;
  score += Math.min(8,quality.choicePoints)*1.4;
  score += Math.min(16,quality.turns)*.72;
  score += openRatio*9;

  // Prefer a few substantial wall structures over scattered tiny pieces.
  for (const g of wg.groups) {
    if (g.size>=5) score+=4.0;
    else if (g.size>=3) score+=2.3;
    else if (g.size===2) score+=.7;
  }
  score -= wg.isolated*5.0;
  score -= metrics.thinEnds*3.8;
  score -= rough*.24;

  // Difficulty-specific visual language.
  if (difficulty==='easy') {
    score += openRatio*7;
    score -= Math.max(0,(metrics.longRows+metrics.longCols)-2)*1.8;
    score -= Math.max(0,wg.groups.length-2)*1.5;
  } else if (difficulty==='medium') {
    score += Math.min(4,metrics.longRows+metrics.longCols)*2.2;
    score += Math.min(4,metrics.holes)*1.1;
  } else {
    score += Math.min(6,metrics.longRows+metrics.longCols)*3.0;
    score += Math.min(7,metrics.holes)*1.45;
    score += Math.min(5,wg.groups.filter(g=>g.size>=3).length)*1.8;
  }

  if (archetype.includes('courtyard') && metrics.holes>0) score+=4;
  if (archetype.includes('long-bar') && (metrics.longRows+metrics.longCols)>0) score+=4;
  if (archetype.includes('offset-hole') && metrics.holes>0) score+=3;
  if (archetype.includes('u') && metrics.boxFill<.90) score+=2;

  return {score,wallGroups:wg.groups.length,isolatedWalls:wg.isolated,roughness:rough,openRatio};
}

function qualityV2ProtrudingWallCount(board) {
  let bad=0;
  for (let y=1;y<=mapHeight;y++) for (let x=1;x<=mapWidth;x++) {
    if (board[y][x]!==CELL_WALL) continue;
    let exposed=0;
    for (const d of DIRS) {
      const nx=x+d.dx,ny=y+d.dy;
      if (!inside(nx,ny)||board[ny][nx]===CELL_VOID) exposed++;
    }
    if (exposed>=2) bad++;
  }
  return bad;
}

function qualityV2Accepts(params,path,quality,m,graph,floorCount,sig,prevSig,board,archetype) {
  if (!acceptsFrozenMap(params,path,quality,m,graph,floorCount,sig,prevSig)) return false;
  if (qualityV2ProtrudingWallCount(board)>0) return false;

  const difficulty=finalGeneratorContext.difficulty;
  const stage=params.stage;
  const wg=qualityV2WallGroups(board);
  const rough=qualityV2EdgeRoughness(board);
  const minFloor=Math.max(10,params.floorRange[0]-3);

  if (floorCount<minFloor) return false;
  if (wg.isolated > 1) return false;

  // Late boards should use broad surfaces, not thin branches.
  if (stage>=3 && m.bulk < (difficulty==='easy'?.74:difficulty==='medium'?.71:.68)) return false;
  if (stage>=4 && rough > Math.max(38,Math.floor((mapWidth+mapHeight)*2.25))) return false;

  if (difficulty==='easy') {
    if (stage<=1 && wg.groups.length>2) return false;
    if (stage<=2 && m.holes>5) return false;
  } else if (difficulty==='medium') {
    if (stage>=2 && floorCount>=38 && (m.longRows+m.longCols===0) && m.holes===0 && wg.groups.length<1) return false;
  } else {
    if (stage>=2 && floorCount>=46 && (m.longRows+m.longCols===0) && m.holes===0) return false;
    if (stage>=4 && wg.groups.filter(g=>g.size>=3).length===0 && m.holes<1) return false;
  }

  return true;
}

function buildGuaranteedBoard(difficulty,level) {
  const cacheKey=`qualityV2:${difficulty}:${level}`;
  const cached=generatedLevelCache.get(cacheKey);
  if (cached) return cloneGeneratedLevel(cached);

  const params=getDifficultyParams(difficulty,level);
  palette=PALETTES[(level+(difficulty==='medium'?1:difficulty==='hard'?2:0)-1)%PALETTES.length];
  const prevSig=level>1?recentLevelSignatures.get(`${difficulty}:${level-1}`)||null:null;

  let best=null;
  let acceptedCount=0;
  const targetCandidates=difficulty==='easy'?4:(difficulty==='medium'?5:6);

  for (let attempt=0;attempt<params.attemptLimit;attempt++) {
    const rng=mulberry32((DIFFICULTY[difficulty].seed^hashString(`QUALITYV2:${difficulty}:${level}:${attempt}`))>>>0);
    const archetype=frozenArchetype(difficulty,level,rng);
    finalGeneratorContext={difficulty,level,stage:params.stage,archetype};
    generatorContext={difficulty,level,archetype};

    const dims=chooseDimensions(params,rng);
    const board=newVoidBoard(dims.w,dims.h);
    const area=dims.w*dims.h;
    const low=Math.max(10,params.floorRange[0]-1);
    const high=Math.min(params.floorRange[1],area-1);
    const floorTarget=randInt(rng,low,Math.max(low,high));

    const skeletonFraction=params.stage<=1?.36:params.stage<=3?.28:.22;
    const skeletonTarget=Math.max(7,Math.floor(floorTarget*skeletonFraction));
    const skeleton=buildRouteSkeleton(board,rng,params,skeletonTarget);
    if (skeleton.floorCount<Math.min(7,skeletonTarget)||skeleton.route.length<3) continue;

    // V2 deliberately densifies more strongly so maps read as large puzzle
    // platforms with designed cut-outs instead of thin procedural branches.
    expandSilhouette(board,rng,Math.floor(floorTarget*.93),skeleton.lockedStops);
    densifySilhouette(board,rng,floorTarget,skeleton.lockedStops);

    frozenOuterCuts(board,rng,params,skeleton.sx,skeleton.sy,skeleton.lockedStops,archetype);
    removeProtrudingWalls(board);
    cleanInvisibleWalls(board,skeleton.lockedStops);
    placeFrozenInternalWalls(board,rng,params,skeleton.sx,skeleton.sy,skeleton.lockedStops);
    removeProtrudingWalls(board);
    smoothFinalSilhouette(board,skeleton.sx,skeleton.sy,skeleton.lockedStops,Math.max(10,params.floorRange[0]-4));
    removeProtrudingWalls(board);

    const floorCount=countFloors(board);
    if (floorCount<Math.max(10,params.floorRange[0]-4)||!floorConnectivity(board,skeleton.sx,skeleton.sy)) continue;
    if (!frozenStartQuality(board,skeleton.sx,skeleton.sy)) continue;

    const metrics=finalReferenceMetrics(board);
    if (metrics.aspect>params.maxAspect||metrics.bulk<params.minBulk-.02||metrics.boxFill<params.minBoxFill) continue;

    const {bitIndex,count}=buildBitIndex(board);
    const startBit=bitIndex.get(keyOf(skeleton.sx,skeleton.sy));
    if (startBit===undefined||count!==floorCount) continue;
    const startMask=1n<<BigInt(startBit);

    const graph=validateStrongStoppingCoverage(board,skeleton.sx,skeleton.sy,bitIndex,count);
    if (!graph.ok) continue;

    let path=null;
    if (floorCount<=54) path=solveState(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,params.stateLimit);
    if (!path) path=findGuaranteedCoveragePath(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,1400);
    if (!path||!path.length) continue;

    const quality=measureSolutionQuality(board,skeleton.sx,skeleton.sy,path,bitIndex);
    const sig=frozenSignature(board,archetype,skeleton.sx,skeleton.sy);
    if (!qualityV2Accepts(params,path,quality,metrics,graph,floorCount,sig,prevSig,board,archetype)) continue;

    let exactSafety=null;
    if (floorCount<=46) {
      exactSafety=validateFullyRecoverableBoard(board,skeleton.sx,skeleton.sy,bitIndex,count,startMask,params.safeStateLimit);
      if (!exactSafety.ok) continue;
    }

    const design=qualityV2ArchitectureScore(board,metrics,quality,floorCount,archetype,difficulty,params.stage);
    const gameplayScore=finalDifficultyScore(params,path,quality,metrics,graph,floorCount);
    const combined=design.score + gameplayScore*.32;

    const result={
      board,sx:skeleton.sx,sy:skeleton.sy,floorCount,solution:path,params,
      mapWidth,mapHeight,archetype,
      qualityScore:gameplayScore,
      designScore:design.score,
      safeStateCount:exactSafety?.stateCount||0,
      diagnostics:{
        structuralGuarantee:true,
        guaranteeReason:'strongly-connected-stopping-graph + every floor tile crossed',
        metrics,quality,stopCount:graph.stopCount,archetype,stage:params.stage,signature:sig,
        design
      }
    };

    acceptedCount++;
    if (!best || combined>best.combined) best={combined,result,sig};

    if (acceptedCount>=targetCandidates) break;
  }

  if (best) {
    recentLevelSignatures.set(`${difficulty}:${level}`,best.sig);
    generatedLevelCache.set(cacheKey,cloneGeneratedLevel(best.result));
    return cloneGeneratedLevel(best.result);
  }

  // Preserve the previous frozen generator as the fallback path if V2's stricter
  // visual-quality filters cannot find enough candidates.
  console.warn('QUALITY V2 fallback used for',difficulty,level);
  const fallback=buildV3Fallback(params,difficulty,level);
  fallback.archetype='fallback';
  fallback.diagnostics={...(fallback.diagnostics||{}),structuralGuarantee:false,archetype:'fallback'};
  return fallback;
}


// ============================================================================
// V17 PERMANENT VISUAL / DATA-MODEL VALIDATION
// Visible obstacle cells and collision-only stopping cells are now distinct.
// The renderer never guesses: CELL_WALL is visible, CELL_BLOCKER is invisible.
// ============================================================================

function v17IsVisualOccupied(v) {
  return v===CELL_FLOOR || v===CELL_PAINTED || v===CELL_WALL;
}

function v17WallComponents(board) {
  const seen=new Set(), comps=[];
  for(let y=1;y<=mapHeight;y++) for(let x=1;x<=mapWidth;x++) {
    if(board[y]?.[x]!==CELL_WALL || seen.has(keyOf(x,y))) continue;
    const q=[{x,y}], cells=[]; seen.add(keyOf(x,y));
    let minX=x,maxX=x,minY=y,maxY=y, floorContacts=0, exteriorEdges=0;
    while(q.length){
      const p=q.shift(); cells.push(p);
      minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
      for(const d of DIRS){
        const nx=p.x+d.dx, ny=p.y+d.dy;
        const v=board[ny]?.[nx];
        if(isPaintableValue(v)) floorContacts++;
        if(!inside(nx,ny) || v===CELL_VOID || v===undefined) exteriorEdges++;
        const k=keyOf(nx,ny);
        if(inside(nx,ny) && v===CELL_WALL && !seen.has(k)) { seen.add(k); q.push({x:nx,y:ny}); }
      }
    }
    comps.push({cells,size:cells.length,w:maxX-minX+1,h:maxY-minY+1,floorContacts,exteriorEdges});
  }
  return comps;
}

function validateV17VisualModel(board,sx,sy) {
  // V18 strict semantic/visual invariants.
  for(let y=1;y<=mapHeight;y++) for(let x=1;x<=mapWidth;x++) {
    const v=board[y]?.[x];
    if(v!==CELL_FLOOR && v!==CELL_PAINTED && v!==CELL_WALL && v!==CELL_VOID && v!==CELL_BLOCKER) {
      return {ok:false,reason:'unknown-cell',x,y,value:v};
    }
  }
  if(!isPaintableValue(board[sy]?.[sx])) return {ok:false,reason:'invalid-start'};

  let blockerCount=0;
  for(let y=1;y<=mapHeight;y++) for(let x=1;x<=mapWidth;x++) {
    if(board[y]?.[x]!==CELL_BLOCKER) continue;
    blockerCount++;
    let floorN=0;
    for(const d of DIRS) if(isPaintableValue(board[y+d.dy]?.[x+d.dx])) floorN++;
    if(floorN===0) return {ok:false,reason:'orphan-blocker',x,y};
  }

  const comps=v17WallComponents(board);
  for(const c of comps) {
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    const set=new Set();
    for(const p of c.cells){
      minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
      set.add(keyOf(p.x,p.y));
    }
    const w=maxX-minX+1,h=maxY-minY+1;
    // Every visible wall region must be a mathematically filled rectangle/bar.
    if(c.size!==w*h) return {ok:false,reason:'non-rectangular-visible-wall',size:c.size,w,h};
    // No single cubes. Reference-like walls are bars/rectangles.
    if(c.size<2) return {ok:false,reason:'single-visible-wall'};
    // Every exposed perimeter edge must meet actual playable floor. A visible
    // obstacle can never bridge exterior space or sit beside a hidden blocker.
    for(const p of c.cells){
      for(const d of DIRS){
        const nx=p.x+d.dx,ny=p.y+d.dy;
        if(set.has(keyOf(nx,ny))) continue;
        if(!inside(nx,ny) || !isPaintableValue(board[ny]?.[nx])) {
          return {ok:false,reason:'visible-wall-not-embedded',x:p.x,y:p.y,nx,ny,value:board[ny]?.[nx]};
        }
      }
    }
  }

  if(!floorConnectivity(board,sx,sy)) return {ok:false,reason:'disconnected-floor'};
  const traversal=validateEveryTileTraversable(board,sx,sy);
  if(!traversal.ok) return {ok:false,reason:'untraversable-floor'};

  return {ok:true,wallComponents:comps.length,blockerCount};
}
// ============================================================================
// GENERATOR POLISHED V4
// Stronger visual-language layer. The movement rules and all recoverability
// checks remain unchanged; V3 only rejects procedural-looking silhouettes and
// ranks clean, compact, deliberately structured candidates much more strongly.
// ============================================================================

function qualityV3LineSegments(board, axis, index) {
  const max = axis==='row' ? mapWidth : mapHeight;
  let segments=0, insideRun=false, occupied=0;
  for (let i=1;i<=max;i++) {
    const x=axis==='row'?i:index;
    const y=axis==='row'?index:i;
    const on=v17IsVisualOccupied(board[y]?.[x]);
    if (on) occupied++;
    if (on&&!insideRun) { segments++; insideRun=true; }
    if (!on) insideRun=false;
  }
  return {segments,occupied};
}

function qualityV3SilhouetteStats(board) {
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,area=0,perimeter=0;
  const cells=[];
  for (let y=1;y<=mapHeight;y++) for (let x=1;x<=mapWidth;x++) {
    if (!v17IsVisualOccupied(board[y]?.[x])) continue;
    area++; cells.push({x,y});
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    for (const d of DIRS) {
      const nx=x+d.dx,ny=y+d.dy;
      if (!inside(nx,ny)||!v17IsVisualOccupied(board[ny]?.[nx])) perimeter++;
    }
  }
  if (!area) return {area:0,fill:0,perimeter:999,rowSplit:99,colSplit:99,thinLines:99,edgeJumps:99,neckLines:99};

  const bw=maxX-minX+1,bh=maxY-minY+1;
  const fill=area/(bw*bh);
  let rowSplit=0,colSplit=0,thinLines=0,edgeJumps=0,neckLines=0;
  let prevLeft=null,prevRight=null;
  const widths=[];

  for (let y=minY;y<=maxY;y++) {
    const info=qualityV3LineSegments(board,'row',y);
    if (info.segments>1) rowSplit+=info.segments-1;
    if (info.occupied>0&&info.occupied<=2) thinLines++;
    widths.push(info.occupied);
    let left=Infinity,right=-Infinity;
    for (let x=minX;x<=maxX;x++) if (v17IsVisualOccupied(board[y]?.[x])) {left=Math.min(left,x);right=Math.max(right,x);}
    if (Number.isFinite(left)&&prevLeft!==null) {
      if (Math.abs(left-prevLeft)>2) edgeJumps++;
      if (Math.abs(right-prevRight)>2) edgeJumps++;
    }
    if (Number.isFinite(left)) {prevLeft=left;prevRight=right;}
  }
  for (let x=minX;x<=maxX;x++) {
    const info=qualityV3LineSegments(board,'col',x);
    if (info.segments>1) colSplit+=info.segments-1;
    if (info.occupied>0&&info.occupied<=2) thinLines++;
  }
  for (let i=1;i<widths.length-1;i++) {
    if (widths[i]>0 && widths[i]<=2 && widths[i-1]>=widths[i]+3 && widths[i+1]>=widths[i]+3) neckLines++;
  }

  let tips=0;
  for (const p of cells) {
    let n=0;
    for (const d of DIRS) {
      const nx=p.x+d.dx,ny=p.y+d.dy;
      if (inside(nx,ny)&&v17IsVisualOccupied(board[ny]?.[nx])) n++;
    }
    if (n<=1) tips++;
  }
  return {area,fill,perimeter,rowSplit,colSplit,thinLines,edgeJumps,neckLines,tips,bw,bh};
}

function qualityV3ObstacleStats(board) {
  const wg=qualityV2WallGroups(board);
  let substantial=0,longGroups=0,wallCells=0;
  for (const g of wg.groups) {
    wallCells+=g.size;
    if (g.size>=3) substantial++;
    if ((g.w>=3&&g.h===1)||(g.h>=3&&g.w===1)) longGroups++;
  }
  return {...wg,substantial,longGroups,wallCells};
}


function qualityV3WallVisualStats(board) {
  const seen=new Set();
  let tinyBorderGroups=0,tinyGroups=0,borderGroups=0,oneCellSpikes=0,awkwardGroups=0;
  for(let y=1;y<=mapHeight;y++)for(let x=1;x<=mapWidth;x++){
    if(board[y][x]!==CELL_WALL||seen.has(keyOf(x,y))) continue;
    const q=[{x,y}];seen.add(keyOf(x,y));
    let n=0,minX=x,maxX=x,minY=y,maxY=y,touchesBorder=false,endCells=0;
    while(q.length){
      const p=q.shift();n++;minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
      if(p.x===1||p.x===mapWidth||p.y===1||p.y===mapHeight) touchesBorder=true;
      let wallN=0;
      for(const d of DIRS){
        const nx=p.x+d.dx,ny=p.y+d.dy,k=keyOf(nx,ny);
        if(inside(nx,ny)&&board[ny][nx]===CELL_WALL){
          wallN++;
          if(!seen.has(k)){seen.add(k);q.push({x:nx,y:ny})}
        }
      }
      if(wallN<=1) endCells++;
    }
    const w=maxX-minX+1,h=maxY-minY+1;
    if(n<=2) tinyGroups++;
    if(touchesBorder) borderGroups++;
    if(touchesBorder&&n<=2) tinyBorderGroups++;
    if(n>=3&&endCells>=3) oneCellSpikes++;
    const boxFill=n/(w*h);
    if(n>=3&&w>1&&h>1&&boxFill<.45) awkwardGroups++;
  }
  return {tinyBorderGroups,tinyGroups,borderGroups,oneCellSpikes,awkwardGroups};
}

function qualityV3Accepts(params,path,quality,m,graph,floorCount,sig,prevSig,board,archetype) {
  if (!qualityV2Accepts(params,path,quality,m,graph,floorCount,sig,prevSig,board,archetype)) return false;
  const difficulty=finalGeneratorContext.difficulty;
  const stage=params.stage;
  const s=qualityV3SilhouetteStats(board);
  const o=qualityV3ObstacleStats(board);
  const vw=qualityV3WallVisualStats(board);

  // Compact, readable silhouettes: generous stepped shapes are welcome, but
  // spaghetti arms, dumbbells and noisy scan-line splits are not.
  const minFill=difficulty==='easy' ? .76 : difficulty==='medium' ? .70 : .66;
  if (s.fill<minFill) return false;
  if (s.tips>0) return false;
  if (s.neckLines>0) return false;
  if (s.edgeJumps>(stage>=4?2:1)) return false;
  if (s.rowSplit+s.colSplit>(difficulty==='hard'&&stage>=3?5:3)) return false;
  if (s.thinLines>(difficulty==='easy'?1:2)) return false;
  if (s.perimeter/s.area>(difficulty==='easy'?1.30:difficulty==='medium'?1.18:1.10)) return false;

  // Obstacles should read as intentional structures rather than dropped pixels.
  if (o.isolated>0) return false;
  if (vw.tinyBorderGroups>0) return false;
  if (vw.oneCellSpikes>0) return false;
  if (vw.awkwardGroups>(difficulty==='hard'?1:0)) return false;
  if (o.groups.length > (difficulty==='easy' ? 2 : difficulty==='medium' ? 4 : 5)) return false;
  if (o.wallCells>0 && o.substantial===0 && difficulty!=='easy') return false;
  if (difficulty==='easy') {
    if (stage<=1 && o.groups.length>1) return false;
    if (stage>=2 && o.groups.length>2) return false;
  } else if (difficulty==='medium') {
    if (stage>=2 && floorCount>=40 && o.substantial<1 && m.holes<1) return false;
  } else {
    if (stage>=1 && floorCount>=42 && o.substantial<1 && m.holes<1) return false;
    if (stage>=3 && floorCount>=52 && o.substantial<2 && m.holes<1) return false;
  }
  return true;
}

function qualityV3ArchitectureScore(board,metrics,quality,floorCount,archetype,difficulty,stage) {
  const base=qualityV2ArchitectureScore(board,metrics,quality,floorCount,archetype,difficulty,stage);
  const s=qualityV3SilhouetteStats(board);
  const o=qualityV3ObstacleStats(board);
  const vw=qualityV3WallVisualStats(board);
  let score=base.score;

  score += s.fill*42;
  score -= (s.perimeter/Math.max(1,s.area))*23;
  score -= s.rowSplit*6.0;
  score -= s.colSplit*6.0;
  score -= s.thinLines*7.0;
  score -= s.edgeJumps*8.0;
  score -= s.tips*12.0;
  score += o.substantial*5.5;
  score += o.longGroups*4.5;
  score -= vw.tinyBorderGroups*12;
  score -= vw.oneCellSpikes*10;
  score -= vw.awkwardGroups*7;
  score -= Math.max(0, vw.tinyGroups-1)*2.5;

  // Reward the visual grammar seen in good handcrafted slide puzzles: one
  // strong body, a few meaningful bars/chambers, and ample readable floor.
  if (metrics.bulk>=.78) score+=5;
  if (metrics.boxFill>=.72) score+=4;
  if (difficulty==='easy' && o.groups.length<=1) score+=4;
  if (difficulty==='medium' && o.substantial>=1) score+=4;
  if (difficulty==='hard' && o.substantial>=2) score+=5;
  if ((metrics.longRows+metrics.longCols)>=1) score+=4;
  if (o.groups.length>=1 && o.groups.length<=3) score+=3;
  if (s.fill>=.80) score+=4;

  return {...base,score,silhouette:s,obstacles:o};
}

function qualityV3CandidateTarget(difficulty,stage) {
  if (difficulty==='easy') return stage<=1?3:4;
  if (difficulty==='medium') return stage<=1?4:5;
  return stage<=1?4:5;
}

function buildGuaranteedBoard(difficulty,level) {
  const cacheKey=`v18:${difficulty}:${level}`;
  const cached=generatedLevelCache.get(cacheKey);
  if (cached) return cloneGeneratedLevel(cached);

  const params=getDifficultyParams(difficulty,level);
  palette=PALETTES[(level+(difficulty==='medium'?1:difficulty==='hard'?2:0)-1)%PALETTES.length];
  const prevSig=level>1?recentLevelSignatures.get(`${difficulty}:${level-1}`)||null:null;

  let best=null,acceptedCount=0;
  const finalists=[];
  const targetCandidates=qualityV3CandidateTarget(difficulty,params.stage);
  const attemptLimit=difficulty==='easy'?650:(difficulty==='medium'?900:1200);

  for (let attempt=0;attempt<attemptLimit;attempt++) {
    const rng=mulberry32((DIFFICULTY[difficulty].seed^hashString(`V18:${difficulty}:${level}:${attempt}`))>>>0);
    const archetype=frozenArchetype(difficulty,level,rng);
    finalGeneratorContext={difficulty,level,stage:params.stage,archetype};
    generatorContext={difficulty,level,archetype};

    const dims=chooseDimensions(params,rng);
    const board=newVoidBoard(dims.w,dims.h);
    const area=dims.w*dims.h;
    const low=Math.max(10,params.floorRange[0]);
    const high=Math.min(params.floorRange[1],area-1);
    const lo=Math.min(low,high), hi=Math.max(low,high);
    const bias=difficulty==='easy' ? .58 : difficulty==='medium' ? .70 : .78;
    const t=Math.pow(rng(), 1.0 + bias);
    const floorTarget=Math.round(lo + (hi-lo)*(1-(1-t)*(1-bias*.45)));

    // Start from a route skeleton, then deliberately over-densify. This keeps
    // the proven movement construction while making the visible board read as
    // one broad platform rather than as the skeleton itself.
    const skeletonFraction=params.stage<=1?.30:params.stage<=3?.23:.19;
    const skeletonTarget=Math.max(7,Math.floor(floorTarget*skeletonFraction));
    const skeleton=buildRouteSkeleton(board,rng,params,skeletonTarget);
    if (skeleton.floorCount<Math.min(7,skeletonTarget)||skeleton.route.length<3) continue;

    expandSilhouette(board,rng,Math.floor(floorTarget*.98),skeleton.lockedStops);
    densifySilhouette(board,rng,Math.min(area-1,Math.max(floorTarget,Math.floor(floorTarget*1.04))),skeleton.lockedStops);

    // Fewer outer cuts than V2. Keep notches purposeful and let the internal
    // obstacle system carry most of the visual complexity.
    const originalStage=params.stage;
    const cutParams={...params,stage:Math.max(0,params.stage-2)};
    frozenOuterCuts(board,rng,cutParams,skeleton.sx,skeleton.sy,skeleton.lockedStops,archetype);
    removeProtrudingWalls(board);
    cleanInvisibleWalls(board,skeleton.lockedStops);
    placeV5StructuredWalls(board,rng,params,skeleton.sx,skeleton.sy,skeleton.lockedStops);
    smoothFinalSilhouette(board,skeleton.sx,skeleton.sy,skeleton.lockedStops,Math.max(10,params.floorRange[0]-2));

    const floorCount=countFloors(board);
    if (floorCount<Math.max(10,params.floorRange[0]-2)||!floorConnectivity(board,skeleton.sx,skeleton.sy)) continue;
    if (!frozenStartQuality(board,skeleton.sx,skeleton.sy)) continue;

    const metrics=finalReferenceMetrics(board);
    if (metrics.aspect>params.maxAspect||metrics.bulk<params.minBulk||metrics.boxFill<params.minBoxFill) continue;

    const {bitIndex,count}=buildBitIndex(board);
    const startBit=bitIndex.get(keyOf(skeleton.sx,skeleton.sy));
    if (startBit===undefined||count!==floorCount) continue;
    const startMask=1n<<BigInt(startBit);

    const graph=validateStrongStoppingCoverage(board,skeleton.sx,skeleton.sy,bitIndex,count);
    if (!graph.ok) continue;

    let path=null;
    if (floorCount<=54) path=solveState(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,params.stateLimit);
    if (!path) path=findGuaranteedCoveragePath(board,skeleton.sx,skeleton.sy,startMask,bitIndex,count,1600);
    if (!path||!path.length) continue;

    const quality=measureSolutionQuality(board,skeleton.sx,skeleton.sy,path,bitIndex);
    const sig=frozenSignature(board,archetype,skeleton.sx,skeleton.sy);
    const v17Visual=validateV17VisualModel(board,skeleton.sx,skeleton.sy);
    if (!v17Visual.ok) continue;
    if (!qualityV3Accepts(params,path,quality,metrics,graph,floorCount,sig,prevSig,board,archetype)) continue;

    const design=qualityV3ArchitectureScore(board,metrics,quality,floorCount,archetype,difficulty,params.stage);
    const gameplayScore=finalDifficultyScore(params,path,quality,metrics,graph,floorCount);
    const combined=design.score + gameplayScore*.28;
    const result={
      board,sx:skeleton.sx,sy:skeleton.sy,floorCount,solution:path,params,
      mapWidth,mapHeight,archetype,qualityScore:gameplayScore,designScore:design.score,
      safeStateCount:0,
      diagnostics:{
        structuralGuarantee:true,
        guaranteeReason:'strongly-connected-stopping-graph + every floor tile crossed',
        metrics,quality,stopCount:graph.stopCount,archetype,stage:params.stage,signature:sig,
        design,generatorVersion:'v18-audited-rect-walls',v17Visual
      }
    };

    acceptedCount++;
    finalists.push({combined,result,sig,bitIndex,count,startMask});
    finalists.sort((a,b)=>b.combined-a.combined);
    if (finalists.length>5) finalists.length=5;
    if (acceptedCount>=targetCandidates) break;
  }

  if (finalists.length) {
    for (const candidate of finalists) {
      const r=candidate.result;
      if (r.floorCount<=46) {
        const safety=validateFullyRecoverableBoard(
          r.board,r.sx,r.sy,candidate.bitIndex,candidate.count,candidate.startMask,
          Math.min(params.safeStateLimit,220000)
        );
        if (!safety.ok) continue;
        r.safeStateCount=safety.stateCount;
      }
      best=candidate;
      break;
    }
  }

  if (best) {
    recentLevelSignatures.set(`${difficulty}:${level}`,best.sig);
    generatedLevelCache.set(cacheKey,cloneGeneratedLevel(best.result));
    return cloneGeneratedLevel(best.result);
  }

  // If V3 is too strict for an unusual seed, fall back to the already-safe V2
  // generator rather than ever returning an unvalidated map.
  console.warn('V17 fallback to QUALITY V2 for',difficulty,level);
  const oldKey=`qualityV2:${difficulty}:${level}`;
  const cachedV2=generatedLevelCache.get(oldKey);
  if (cachedV2) return cloneGeneratedLevel(cachedV2);

  // Inline V2 fallback through the frozen V3 fallback path keeps safety first.
  const fallback=buildV3Fallback(params,difficulty,level);
  fallback.archetype='fallback';
  let fallbackVisual=validateV17VisualModel(fallback.board,fallback.sx,fallback.sy);
  if (!fallbackVisual.ok) {
    // Guaranteed visual-safe fallback: WALL and BLOCKER have identical collision
    // semantics, so converting every visible wall to an invisible blocker cannot
    // change any slide, solution, or recoverability property. It only removes
    // ambiguous geometry from presentation.
    for (let y=1;y<=fallback.mapHeight;y++) for (let x=1;x<=fallback.mapWidth;x++) {
      if (fallback.board[y]?.[x]===CELL_WALL) fallback.board[y][x]=CELL_BLOCKER;
    }
    // A blocker with no adjacent floor can never affect a legal move; remove it
    // as stale construction data so the semantic model stays clean.
    for (let y=1;y<=fallback.mapHeight;y++) for (let x=1;x<=fallback.mapWidth;x++) {
      if (fallback.board[y]?.[x]!==CELL_BLOCKER) continue;
      let floorN=0;
      for (const d of DIRS) if (isPaintableValue(fallback.board[y+d.dy]?.[x+d.dx])) floorN++;
      if (floorN===0) fallback.board[y][x]=CELL_VOID;
    }
    fallbackVisual=validateV17VisualModel(fallback.board,fallback.sx,fallback.sy);
  }
  fallback.diagnostics={...(fallback.diagnostics||{}),structuralGuarantee:false,archetype:'fallback',generatorVersion:'v18-safe-fallback',v17Visual:fallbackVisual};
  return fallback;
}


// V18 deterministic stress test. It validates generated levels without rendering.
window.runV18StressTest = function(maxLevel=100){
  const report={ok:true,maxLevel,checked:0,failures:[]};
  const diffs=['easy','medium','hard'];
  for(const difficulty of diffs){
    for(let level=1;level<=maxLevel;level++){
      try{
        const g=buildGuaranteedBoard(difficulty,level);
        const oldW=mapWidth,oldH=mapHeight;
        // buildGuaranteedBoard leaves mapWidth/mapHeight at the generated dimensions.
        const v=validateV17VisualModel(g.board,g.sx,g.sy);
        if(!v.ok){ report.ok=false;report.failures.push({difficulty,level,validation:v}); }
        report.checked++;
        if(report.failures.length>=20) return report;
      }catch(err){
        report.ok=false;report.failures.push({difficulty,level,error:String(err&&err.stack||err)});return report;
      }
    }
  }
  return report;
};
