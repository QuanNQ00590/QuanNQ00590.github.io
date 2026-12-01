'use strict';

// Core puzzle solver and full-recoverability validation.
// Generator V2 supports FLOOR / WALL / PAINTED / VOID cells.
const keyOf = (x,y) => `${x},${y}`;
const inside = (x,y) => x>=1 && y>=1 && x<=mapWidth && y<=mapHeight;
const opposite = (a,b) => a && b && a.dx===-b.dx && a.dy===-b.dy;

function isBlockedValue(v) {
  return v===CELL_WALL || v===CELL_BLOCKER || v===CELL_VOID || v===undefined;
}

function isPaintableValue(v) {
  return v===CELL_FLOOR || v===CELL_PAINTED;
}

function popcountBigInt(n) {
  let c=0;
  while (n) { n &= n-1n; c++; }
  return c;
}

function buildBitIndex(board) {
  const bitIndex = new Map();
  let idx=0;
  for (let r=1;r<=mapHeight;r++) {
    for (let c=1;c<=mapWidth;c++) {
      if (isPaintableValue(board[r]?.[c])) bitIndex.set(keyOf(c,r), idx++);
    }
  }
  return {bitIndex,count:idx};
}

function maskFromBoard(board,bitIndex) {
  let mask=0n;
  for (let r=1;r<=mapHeight;r++) {
    for (let c=1;c<=mapWidth;c++) {
      if (board[r]?.[c]===CELL_PAINTED) {
        const idx=bitIndex.get(keyOf(c,r));
        if (idx!==undefined) mask |= 1n << BigInt(idx);
      }
    }
  }
  return mask;
}

function simulateSlide(board,x,y,dx,dy,mask=null,bitIndex=null) {
  let cx=x,cy=y,steps=0,outMask=mask;
  while (!isBlockedValue(board[cy+dy]?.[cx+dx])) {
    cx+=dx; cy+=dy; steps++;
    if (outMask!==null && bitIndex) {
      const idx=bitIndex.get(keyOf(cx,cy));
      if (idx!==undefined) outMask |= 1n << BigInt(idx);
    }
  }
  return {x:cx,y:cy,steps,mask:outMask};
}

// Exact solver. State = ball position + exact set of painted tiles.
function solveState(board,startX,startY,startMask,bitIndex,bitCount,maxStates=260000) {
  const allMask=(1n<<BigInt(bitCount))-1n;
  if (startMask===allMask) return [];

  const states=[{x:startX,y:startY,mask:startMask,parent:-1,move:null}];
  const visited=new Set([`${startX},${startY}|${startMask.toString(36)}`]);
  let head=0;

  while (head<states.length && visited.size<maxStates) {
    const currIndex=head++;
    const curr=states[currIndex];
    const choices=[];

    for (const d of DIRS) {
      const sim=simulateSlide(board,curr.x,curr.y,d.dx,d.dy,curr.mask,bitIndex);
      if (!sim.steps) continue;
      const gained=popcountBigInt(sim.mask ^ curr.mask);
      choices.push({d,sim,gained});
    }
    choices.sort((a,b)=>b.gained-a.gained);

    for (const {d,sim} of choices) {
      const stateKey=`${sim.x},${sim.y}|${sim.mask.toString(36)}`;
      if (visited.has(stateKey)) continue;
      visited.add(stateKey);

      const newIndex=states.length;
      states.push({
        x:sim.x,y:sim.y,mask:sim.mask,parent:currIndex,
        move:{dir:d,startX:curr.x,startY:curr.y,endX:sim.x,endY:sim.y}
      });

      if (sim.mask===allMask) {
        const path=[];
        let i=newIndex;
        while (i>=0 && states[i].move) {
          path.push(states[i].move);
          i=states[i].parent;
        }
        path.reverse();
        return path;
      }
    }
  }
  return null;
}

function measureSolutionQuality(board,sx,sy,path,bitIndex) {
  let x=sx,y=sy;
  let choicePoints=0,totalLegal=0,turns=0,revisits=0,newTiles=0;
  let lastDir=null;
  let paintedMask=0n;
  const startIdx=bitIndex.get(keyOf(sx,sy));
  if (startIdx!==undefined) paintedMask |= 1n<<BigInt(startIdx);

  for (const step of path) {
    let legal=0;
    for (const d of DIRS) {
      if (simulateSlide(board,x,y,d.dx,d.dy).steps>0) legal++;
    }
    totalLegal+=legal;
    if (legal>=3) choicePoints++;
    if (lastDir && (lastDir.dx!==step.dir.dx || lastDir.dy!==step.dir.dy)) turns++;

    const sim=simulateSlide(board,x,y,step.dir.dx,step.dir.dy,paintedMask,bitIndex);
    const gained=popcountBigInt(sim.mask ^ paintedMask);
    newTiles+=gained;
    if (gained===0) revisits++;
    paintedMask=sim.mask;
    x=sim.x;y=sim.y;lastDir=step.dir;
  }
  return {choicePoints,totalLegal,turns,revisits,newTiles};
}

// Movement-only reachability check: every paintable tile must be crossed by at least
// one slide from some reachable stopping position. This catches decorative/unusable floor.
function validateEveryTileTraversable(board,sx,sy) {
  const stopQueue=[{x:sx,y:sy}];
  const seenStops=new Set([keyOf(sx,sy)]);
  const crossed=new Set([keyOf(sx,sy)]);
  let head=0;

  while (head<stopQueue.length) {
    const curr=stopQueue[head++];
    for (const d of DIRS) {
      let x=curr.x,y=curr.y,steps=0;
      while (!isBlockedValue(board[y+d.dy]?.[x+d.dx])) {
        x+=d.dx;y+=d.dy;steps++;
        crossed.add(keyOf(x,y));
      }
      if (!steps) continue;
      const k=keyOf(x,y);
      if (!seenStops.has(k)) {
        seenStops.add(k);
        stopQueue.push({x,y});
      }
    }
  }

  let floorCount=0;
  for (let r=1;r<=mapHeight;r++) {
    for (let c=1;c<=mapWidth;c++) {
      if (isPaintableValue(board[r]?.[c])) {
        floorCount++;
        if (!crossed.has(keyOf(c,r))) return {ok:false,floorCount,crossedCount:crossed.size,stopCount:seenStops.size};
      }
    }
  }
  return {ok:true,floorCount,crossedCount:crossed.size,stopCount:seenStops.size};
}

// Strong safety validator: every reachable exact painted state must still be able
// to reach complete coverage.
function validateFullyRecoverableBoard(board,sx,sy,bitIndex,bitCount,startMask,maxStates=90000) {
  const allMask=(1n<<BigInt(bitCount))-1n;
  const states=[{x:sx,y:sy,mask:startMask}];
  const reverse=[[]];
  const indexByKey=new Map([[`${sx},${sy}|${startMask.toString(36)}`,0]]);
  let head=0;

  while (head<states.length) {
    if (states.length>maxStates) return {ok:false,reason:'state-limit',stateCount:states.length};
    const i=head++;
    const curr=states[i];

    for (const d of DIRS) {
      const sim=simulateSlide(board,curr.x,curr.y,d.dx,d.dy,curr.mask,bitIndex);
      if (!sim.steps) continue;
      const k=`${sim.x},${sim.y}|${sim.mask.toString(36)}`;
      let j=indexByKey.get(k);
      if (j===undefined) {
        j=states.length;
        indexByKey.set(k,j);
        states.push({x:sim.x,y:sim.y,mask:sim.mask});
        reverse.push([]);
      }
      reverse[j].push(i);
    }
  }

  const winning=new Uint8Array(states.length);
  const queue=[];
  for (let i=0;i<states.length;i++) {
    if (states[i].mask===allMask) { winning[i]=1; queue.push(i); }
  }
  if (!queue.length) return {ok:false,reason:'no-complete-state',stateCount:states.length};

  let qh=0;
  while (qh<queue.length) {
    const child=queue[qh++];
    for (const parent of reverse[child]) {
      if (!winning[parent]) { winning[parent]=1; queue.push(parent); }
    }
  }
  for (let i=0;i<winning.length;i++) {
    if (!winning[i]) return {ok:false,reason:'reachable-dead-state',stateCount:states.length};
  }
  return {ok:true,stateCount:states.length};
}


// ============================================================================
// FINAL GENERATOR SUPPORT
// Structural guarantee for large procedural maps.
// Painting is monotonic and never changes collision. Therefore, if:
//   1) every reachable stopping position belongs to one strongly-connected
//      stopping graph, and
//   2) every floor tile is crossed by at least one graph edge,
// then from ANY reachable stopping position the player can navigate to the
// source of every required slide and eventually paint every remaining tile.
// This gives the final generator a scalable "always recoverable" guarantee.
// ============================================================================

function buildStoppingGraph(board,startX,startY,bitIndex=null) {
  const nodes=[];
  const indexByKey=new Map();
  const queue=[];

  function addNode(x,y) {
    const k=keyOf(x,y);
    if (indexByKey.has(k)) return indexByKey.get(k);
    const i=nodes.length;
    indexByKey.set(k,i);
    nodes.push({x,y,edges:[]});
    queue.push(i);
    return i;
  }

  addNode(startX,startY);
  let head=0;
  while (head<queue.length) {
    const i=queue[head++];
    const n=nodes[i];

    for (const d of DIRS) {
      let x=n.x,y=n.y,steps=0,edgeMask=0n;
      while (!isBlockedValue(board[y+d.dy]?.[x+d.dx])) {
        x+=d.dx;y+=d.dy;steps++;
        if (bitIndex) {
          const bi=bitIndex.get(keyOf(x,y));
          if (bi!==undefined) edgeMask |= 1n<<BigInt(bi);
        }
      }
      if (!steps) continue;
      const to=addNode(x,y);
      nodes[i].edges.push({
        to,dir:d,mask:edgeMask,
        move:{dir:d,startX:n.x,startY:n.y,endX:x,endY:y}
      });
    }
  }

  return {nodes,indexByKey,startIndex:0};
}

function validateStrongStoppingCoverage(board,sx,sy,bitIndex,bitCount) {
  const graph=buildStoppingGraph(board,sx,sy,bitIndex);
  if (!graph.nodes.length) return {ok:false,reason:'no-stops',graph};

  // Forward coverage is implicit because buildStoppingGraph discovers every node
  // reachable from the start. Reverse reachability to the start proves strong
  // connectivity of that reachable component.
  const reverse=Array.from({length:graph.nodes.length},()=>[]);
  let crossedMask=0n;
  const startBit=bitIndex.get(keyOf(sx,sy));
  if (startBit!==undefined) crossedMask |= 1n<<BigInt(startBit);

  for (let i=0;i<graph.nodes.length;i++) {
    for (const e of graph.nodes[i].edges) {
      reverse[e.to].push(i);
      crossedMask |= e.mask;
    }
  }

  const seen=new Uint8Array(graph.nodes.length);
  const q=[graph.startIndex];
  seen[graph.startIndex]=1;
  let head=0;
  while (head<q.length) {
    const i=q[head++];
    for (const p of reverse[i]) {
      if (!seen[p]) { seen[p]=1;q.push(p); }
    }
  }
  for (let i=0;i<seen.length;i++) {
    if (!seen[i]) return {ok:false,reason:'not-strongly-connected',graph};
  }

  const allMask=(1n<<BigInt(bitCount))-1n;
  if (crossedMask!==allMask) {
    return {ok:false,reason:'untraversed-floor',graph,crossedMask};
  }

  return {
    ok:true,reason:'strong-stopping-coverage',
    graph,stopCount:graph.nodes.length,crossedMask
  };
}

// Guaranteed coverage route from any reachable stopping position.
// It is used as a fallback for hints on large maps where an exact shortest-path
// search would be unnecessarily expensive.
function findGuaranteedCoveragePath(board,startX,startY,startMask,bitIndex,bitCount,maxMoves=800) {
  const graph=buildStoppingGraph(board,startX,startY,bitIndex);
  const allMask=(1n<<BigInt(bitCount))-1n;
  let mask=startMask;
  if (mask===allMask) return [];

  let current=graph.startIndex;
  const result=[];

  while (mask!==allMask && result.length<maxMoves) {
    const prevNode=new Int32Array(graph.nodes.length);
    const prevEdge=new Int32Array(graph.nodes.length);
    prevNode.fill(-1); prevEdge.fill(-1);

    const q=[current];
    const seen=new Uint8Array(graph.nodes.length);
    seen[current]=1;
    let head=0,foundNode=-1,foundEdge=-1;

    while (head<q.length && foundNode<0) {
      const i=q[head++];
      const edges=graph.nodes[i].edges;

      // Prefer an edge that paints the most new cells.
      let best=-1,bestGain=0;
      for (let ei=0;ei<edges.length;ei++) {
        const gain=popcountBigInt(edges[ei].mask & (allMask ^ mask));
        if (gain>bestGain) { bestGain=gain; best=ei; }
      }
      if (bestGain>0) {
        foundNode=i;foundEdge=best;
        break;
      }

      for (let ei=0;ei<edges.length;ei++) {
        const to=edges[ei].to;
        if (!seen[to]) {
          seen[to]=1;
          prevNode[to]=i;
          prevEdge[to]=ei;
          q.push(to);
        }
      }
    }

    if (foundNode<0) return null;

    const transit=[];
    let n=foundNode;
    while (n!==current) {
      const p=prevNode[n],ei=prevEdge[n];
      if (p<0 || ei<0) return null;
      transit.push(graph.nodes[p].edges[ei]);
      n=p;
    }
    transit.reverse();

    for (const e of transit) {
      result.push(e.move);
      mask |= e.mask;
      current=e.to;
      if (result.length>=maxMoves) break;
    }
    if (result.length>=maxMoves) break;

    const paintEdge=graph.nodes[foundNode].edges[foundEdge];
    result.push(paintEdge.move);
    mask |= paintEdge.mask;
    current=paintEdge.to;
  }

  return mask===allMask ? result : null;
}
