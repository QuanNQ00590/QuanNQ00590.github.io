/* Converts the Poly Art animal packs in D:\Game RPG\assets into compact, animated GLBs in assets/nature/.
   - merges the strip + triangle primitives into one triangle list with fixed winding
   - drops tangents, re-encodes joints as ubyte, strips root-motion channels
   - renames clips to canonical gameplay names (idle, walk, run, attack, ...)
   - auto-rigs static family variants by nearest-vertex weight transfer from the skinned hero mesh */
'use strict';
const fs = require('fs');
const path = require('path');
const { loadPack, readAccessor, GLB } = require('./nature_lib');

const SRC = 'D:/Game RPG/assets';
const OUT = process.env.NATURE_OUT || path.resolve(__dirname, '..', 'assets', 'nature');

/* ---- 4x4 matrix helpers (column-major arrays) ---- */
function mul4(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function trsMatrix(n) {
  if (n.matrix) return n.matrix.slice();
  const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
  const x = q[0], y = q[1], z = q[2], w = q[3]; const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  return [(1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0,
    t[0], t[1], t[2], 1];
}
function inv4(m) {
  // general 4x4 inverse via cofactors (column-major)
  const a = m; const o = new Array(16);
  const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7], a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!det) return null; det = 1.0 / det;
  o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return o;
}

const CLIPS = {
  wolf: { idle: 'idle_1', walk: 'Walk_F_IP', run: 'Run_F_IP', attack: 'Attack_Bite', howl: 'Idle_Howl', growl: 'Idle_Agr_loop' },
  bear: { idle: 'Idle_1', walk: 'Walk_F_IP', run: 'Run_F_IP', attack: 'Attack_F' },
  boar: { idle: 'Idle_1', walk: 'Walk_F_IP', run: 'Run_F_IP', attack: 'Attack_F', growl: 'Idle_Grunt' },
  deer: { idle: 'Idle_1', walk: 'Walk_F_RM', run: 'Run_F_RM', attack: 'Attack_F', eat: 'Eat_loop_2' },
  fox: { idle: 'Idle_1', walk: 'Walk_F_IP', run: 'Run_F_IP', attack: 'Attack_F', growl: 'Idle_Agr_loop' },
  rabbit: { idle: 'Idle_1', walk: 'Walk_F_IP', run: 'Run_F_IP', attack: 'Attack_1_loop', fear: 'Fear_loop' }
};
// per-clip error tolerances: [rotation radians, translation meters, scale]
const TOL = { idle: [0.03, 0.008, 0.02], walk: [0.035, 0.009, 0.02], run: [0.05, 0.012, 0.03], attack: [0.04, 0.01, 0.02], howl: [0.035, 0.008, 0.02], growl: [0.04, 0.01, 0.02], eat: [0.04, 0.01, 0.02], fear: [0.04, 0.01, 0.02] };

/* Ramer-Douglas-Peucker key reduction on a single animation channel (LINEAR interpolation). */
function simplifyChannel(times, values, comps, path, epsRot, epsPos, epsScale) {
  const n = times.length;
  if (n <= 2) return times;
  const eps = path === 'rotation' ? epsRot : path === 'translation' ? epsPos : epsScale;
  const keep = new Uint8Array(n); keep[0] = 1; keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b - a < 2) continue;
    const ta = times[a], tb = times[b], span = (tb - ta) || 1;
    let worst = -1, wi = -1;
    if (path === 'rotation') {
      const ax = values[a * 4], ay = values[a * 4 + 1], az = values[a * 4 + 2], aw = values[a * 4 + 3];
      let bx = values[b * 4], by = values[b * 4 + 1], bz = values[b * 4 + 2], bw = values[b * 4 + 3];
      if (ax * bx + ay * by + az * bz + aw * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; }
      for (let i = a + 1; i < b; i++) {
        const t = (times[i] - ta) / span;
        let ix = ax + (bx - ax) * t, iy = ay + (by - ay) * t, iz = az + (bz - az) * t, iw = aw + (bw - aw) * t;
        const il = Math.hypot(ix, iy, iz, iw) || 1; ix /= il; iy /= il; iz /= il; iw /= il;
        let d = Math.abs(ix * values[i * 4] + iy * values[i * 4 + 1] + iz * values[i * 4 + 2] + iw * values[i * 4 + 3]);
        if (d > 1) d = 1;
        const ang = 2 * Math.acos(d); if (ang > worst) { worst = ang; wi = i; }
      }
    } else {
      for (let i = a + 1; i < b; i++) {
        const t = (times[i] - ta) / span; let err = 0;
        for (let c = 0; c < comps; c++) { const iv = values[a * comps + c] + (values[b * comps + c] - values[a * comps + c]) * t; const d = Math.abs(iv - values[i * comps + c]); if (d > err) err = d; }
        if (err > worst) { worst = err; wi = i; }
      }
    }
    if (worst > eps) { keep[wi] = 1; stack.push([a, wi], [wi, b]); }
  }
  const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(times[i]);
  return out;
}

const SPECS = [
  // out, pack, species, mesh (index in pack), rigFrom (skinned hero mesh in the pack), mapPos.fit = scale+center match
  { out: 'wolf', pack: 'low-poly-wolf-family', species: 'wolf', mesh: 0 },
  { out: 'wolf_white', pack: 'low-poly-wolf-family', species: 'wolf', mesh: 5, rigFrom: 0 },
  { out: 'wolf_black', pack: 'low-poly-wolf-family', species: 'wolf', mesh: 2, rigFrom: 0 },
  { out: 'bear', pack: 'low-poly-bear', species: 'bear', mesh: 4, rigFrom: 0 },
  { out: 'bear_dark', pack: 'low-poly-bear', species: 'bear', mesh: 7, rigFrom: 0 },
  { out: 'bear_hero', pack: 'low-poly-bear', species: 'bear', mesh: 0 },
  { out: 'boar', pack: 'low-poly-boar-family', species: 'boar', mesh: 4, rigFrom: 0 },
  { out: 'boar_red', pack: 'low-poly-boar-family', species: 'boar', mesh: 8, rigFrom: 0 },
  { out: 'deer_frost', pack: 'low-poly-deer-family', species: 'deer', mesh: 38 },
  { out: 'deer_stag', pack: 'low-poly-deer-family', species: 'deer', mesh: 0, rigFrom: 38 },
  { out: 'deer_stag_alt', pack: 'low-poly-deer-family', species: 'deer', mesh: 1, rigFrom: 38 },
  { out: 'deer_doe', pack: 'low-poly-deer-family', species: 'deer', mesh: 12, rigFrom: 38 },
  { out: 'deer_calf', pack: 'low-poly-deer-family', species: 'deer', mesh: 25, rigFrom: 38, mapPos: { fit: true } },
  { out: 'fox', pack: 'low-poly-foxes-pack', species: 'fox', mesh: 0 },
  { out: 'fox_arctic', pack: 'low-poly-foxes-pack', species: 'fox', mesh: 2, rigFrom: 0 },
  { out: 'fox_ember', pack: 'low-poly-foxes-pack', species: 'fox', mesh: 3, rigFrom: 0 },
  { out: 'rabbit', pack: 'low-poly-rabbits-pack', species: 'rabbit', mesh: 0 },
  { out: 'rabbit_arctic', pack: 'low-poly-rabbits-pack', species: 'rabbit', mesh: 7, rigFrom: 0 },
  { out: 'rabbit_brown', pack: 'low-poly-rabbits-pack', species: 'rabbit', mesh: 5, rigFrom: 0 }
];

function findNodeForMesh(pack, meshIndex) {
  const { j } = pack;
  // prefer a skinned node, then any node using the mesh
  let found = j.nodes.findIndex((n) => n.mesh === meshIndex && n.skin != null);
  if (found < 0) found = j.nodes.findIndex((n) => n.mesh === meshIndex);
  return found;
}

function buildVertexStream(pack, meshIndex, meshNodeIndex) {
  const { j } = pack;
  const mesh = j.meshes[meshIndex];
  if (mesh.primitives.length !== 2) throw new Error('expected 2 primitives on ' + mesh.name + ' got ' + mesh.primitives.length);
  const p0 = mesh.primitives[0], p1 = mesh.primitives[1];
  const pos = readAccessor(pack, p0.attributes.POSITION);
  const nrm = readAccessor(pack, p0.attributes.NORMAL);
  const uv = readAccessor(pack, p0.attributes.TEXCOORD_0);
  const joints = p0.attributes.JOINTS_0 != null ? readAccessor(pack, p0.attributes.JOINTS_0) : null;
  const weights = p0.attributes.WEIGHTS_0 != null ? readAccessor(pack, p0.attributes.WEIGHTS_0) : null;
  const verts = pos.count;
  const idx = [];
  // strip (prim 0)
  const i0 = readAccessor(pack, p0.indices).arr;
  for (let t = 0; t + 2 < i0.length; t++) {
    if (t & 1) idx.push(i0[t + 1], i0[t], i0[t + 2]); else idx.push(i0[t], i0[t + 1], i0[t + 2]);
  }
  // leftover triangles (prim 1)
  const i1 = readAccessor(pack, p1.indices).arr;
  for (let t = 0; t + 2 < i1.length; t += 3) idx.push(i1[t], i1[t + 1], i1[t + 2]);
  return { mesh, materialIndex: p0.material, pos: pos.arr, nrm: nrm.arr, uv: uv.arr, joints: joints ? joints.arr : null, weights: weights ? weights.arr : null, verts, idx, meshNodeIndex };
}

function fixWinding(idx, pos, nrm) {
  let flipped = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const nx = nrm[a] + nrm[b] + nrm[c], ny = nrm[a + 1] + nrm[b + 1] + nrm[c + 1], nz = nrm[a + 2] + nrm[b + 2] + nrm[c + 2];
    if (fx * nx + fy * ny + fz * nz < 0) { const tmp = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = tmp; flipped++; }
  }
  return flipped;
}

function transferWeights(target, source, mapPos) {
  // align bounding-box centers (deer hero mesh is authored around z=+4.26 while variants sit near the origin)
  const box = (pos, verts) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let v = 0; v < verts; v++) for (let k = 0; k < 3; k++) { const x = pos[v * 3 + k]; if (x < mn[k]) mn[k] = x; if (x > mx[k]) mx[k] = x; } return { mn, mx, c: mn.map((v, k) => (v + mx[k]) / 2), s: mn.map((v, k) => Math.max(1e-6, mx[k] - v)) }; };
  const sb = box(source.pos, source.verts), tb = box(target.pos, target.verts);
  const fit = mapPos && mapPos.fit;
  // spatial hash over source vertices
  const cell = 0.09; const grid = new Map();
  const sp = source.pos;
  for (let v = 0; v < source.verts; v++) {
    const k = Math.floor(sp[v * 3] / cell) + ',' + Math.floor(sp[v * 3 + 1] / cell) + ',' + Math.floor(sp[v * 3 + 2] / cell);
    let list = grid.get(k); if (!list) { list = []; grid.set(k, list); } list.push(v);
  }
  const jointOut = new Uint8Array(target.verts * 4), weightOut = new Float32Array(target.verts * 4);
  let maxD = 0, sumD = 0;
  const tp = target.pos;
  for (let v = 0; v < target.verts; v++) {
    let qx = tp[v * 3], qy = tp[v * 3 + 1], qz = tp[v * 3 + 2];
    if (fit) {
      qx = sb.c[0] + (qx - tb.c[0]) * (sb.s[0] / tb.s[0]); qy = sb.c[1] + (qy - tb.c[1]) * (sb.s[1] / tb.s[1]); qz = sb.c[2] + (qz - tb.c[2]) * (sb.s[2] / tb.s[2]);
    } else {
      qx = sb.c[0] + (qx - tb.c[0]); qy = sb.c[1] + (qy - tb.c[1]); qz = sb.c[2] + (qz - tb.c[2]);
    }
    const cx = Math.floor(qx / cell), cy = Math.floor(qy / cell), cz = Math.floor(qz / cell);
    let best = -1, bd = Infinity;
    for (let r = 1; r <= 8 && best < 0; r++) {
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) !== r) continue;
        const list = grid.get((cx + dx) + ',' + (cy + dy) + ',' + (cz + dz)); if (!list) continue;
        for (const s of list) {
          const ddx = sp[s * 3] - qx, ddy = sp[s * 3 + 1] - qy, ddz = sp[s * 3 + 2] - qz; const d = ddx * ddx + ddy * ddy + ddz * ddz;
          if (d < bd) { bd = d; best = s; }
        }
      }
    }
    if (best < 0) throw new Error('no source vertex near target vertex ' + v);
    const d = Math.sqrt(bd); if (d > maxD) maxD = d; sumD += d;
    let wsum = 0;
    for (let c = 0; c < 4; c++) { const w = Math.max(0, source.weights[best * 4 + c]); weightOut[v * 4 + c] = w; wsum += w; jointOut[v * 4 + c] = source.joints[best * 4 + c]; }
    if (wsum > 0) for (let c = 0; c < 4; c++) weightOut[v * 4 + c] /= wsum; else { weightOut[v * 4] = 1; jointOut[v * 4] = 0; }
  }
  target.joints = jointOut; target.weights = weightOut;
  target.transferStats = { maxD: +maxD.toFixed(4), avgD: +(sumD / target.verts).toFixed(4) };
}

function exportAnimal(spec) {
  const pack = loadPack(path.join(SRC, spec.pack));
  const { j, packDir } = pack;
  const g = new GLB();
  const meshNodeIndex = findNodeForMesh(pack, spec.mesh);
  if (meshNodeIndex < 0) throw new Error('mesh node not found for ' + spec.out);
  const target = buildVertexStream(pack, spec.mesh, meshNodeIndex);

  // ---- skeleton
  const skinSrc = j.skins[0];
  const armIdx = j.nodes.findIndex((n) => /^Arm_/.test(n.name || ''));
  if (armIdx < 0) throw new Error('armature missing');
  const nodeMap = new Map(); // src node index -> new node index
  function copyTree(srcIdx) {
    const sn = j.nodes[srcIdx]; const nn = { name: sn.name || ('n' + srcIdx) };
    if (sn.translation) nn.translation = sn.translation.slice();
    if (sn.rotation) nn.rotation = sn.rotation.slice();
    if (sn.scale) nn.scale = sn.scale.slice();
    if (sn.matrix) nn.matrix = sn.matrix.slice();
    const ni = g.j.nodes.length; g.j.nodes.push(nn); nodeMap.set(srcIdx, ni);
    if (sn.children) nn.children = sn.children.map(copyTree);
    return ni;
  }
  const newArm = copyTree(armIdx);
  // joints must exist in nodeMap (they are inside the armature subtree)
  const jointSrcToNew = skinSrc.joints.map((s) => { if (!nodeMap.has(s)) throw new Error('joint outside armature: ' + j.nodes[s].name); return nodeMap.get(s); });
  const newJointBySrc = new Map(skinSrc.joints.map((s, i) => [s, i]));
  // Keep the author's original inverse bind matrices: the Sketchfab rest pose differs from the bind pose, and the
  // animation clips are authored relative to that rest pose. We normalise the skinned rest-pose bounds afterwards.
  const ibm = readAccessor(pack, skinSrc.inverseBindMatrices);
  const ibmData = ibm.arr;
  const ibmAcc = g.addAccessor(ibmData, 'MAT4', 5126);
  const skin = { joints: jointSrcToNew, inverseBindMatrices: ibmAcc };

  // ---- weights for static variants
  if (!target.joints) {
    if (spec.rigFrom == null) throw new Error('mesh has no skin data and no rigFrom for ' + spec.out);
    const src = buildVertexStream(pack, spec.rigFrom, findNodeForMesh(pack, spec.rigFrom));
    if (!src.joints) throw new Error('rigFrom mesh is not skinned');
    // static family meshes are authored at the origin while the skinned hero lives in the armature's offset space (deer +z 4.26)
    const armT = (j.nodes[armIdx].translation || [0, 0, 0]);
    if (armT[0] || armT[1] || armT[2]) { for (let i = 0; i < target.verts; i++) { target.pos[i * 3] += armT[0]; target.pos[i * 3 + 1] += armT[1]; target.pos[i * 3 + 2] += armT[2]; } }
    transferWeights(target, src, spec.mapPos);
  }
  const flipped = fixWinding(target.idx, target.pos, target.nrm);
  // Normalise the skinned rest pose: measure where the vertices actually land (restWorld * inverseBind * v) and move the
  // armature root so every animal stands centred on the origin with its feet on y=0.
  {
    const restWorld = new Array(g.j.nodes.length).fill(null);
    (function walk(ni, pm) {
      const nn = g.j.nodes[ni]; const m = mul4(pm, trsMatrix(nn));
      restWorld[ni] = m; (nn.children || []).forEach((c) => walk(c, m));
    })(newArm, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const jointMats = skinSrc.joints.map((s, k) => { const w = restWorld[nodeMap.get(s)]; const ib = Array.from(ibmData.subarray(k * 16, k * 16 + 16)); return mul4(w, ib); });
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, mnz = Infinity, mxz = -Infinity;
    for (let v = 0; v < target.verts; v++) {
      const x = target.pos[v * 3], y = target.pos[v * 3 + 1], z = target.pos[v * 3 + 2]; let px = 0, py = 0, pz = 0, ws = 0;
      for (let c = 0; c < 4; c++) { const w = target.weights[v * 4 + c]; if (w <= 0) continue; const M = jointMats[target.joints[v * 4 + c]]; px += w * (M[0] * x + M[4] * y + M[8] * z + M[12]); py += w * (M[1] * x + M[5] * y + M[9] * z + M[13]); pz += w * (M[2] * x + M[6] * y + M[10] * z + M[14]); ws += w; }
      if (ws > 0) { px /= ws; py /= ws; pz /= ws; } if (px < mnx) mnx = px; if (px > mxx) mxx = px; if (py < mny) mny = py; if (py > mxy) mxy = py; if (pz < mnz) mnz = pz; if (pz > mxz) mxz = pz;
    }
    const T = [-(mnx + mxx) / 2, -mny, -(mnz + mxz) / 2]; const armNode = g.j.nodes[newArm]; const t0 = armNode.translation || [0, 0, 0];
    armNode.translation = [t0[0] + T[0], t0[1] + T[1], t0[2] + T[2]];
    target.restBox = { w: +(mxx - mnx).toFixed(3), h: +(mxy - mny).toFixed(3), l: +(mxz - mnz).toFixed(3), cx: +((mnx + mxx) / 2).toFixed(3), cz: +((mnz + mxz) / 2).toFixed(3) };
  }
  // recompute normals? keep source normals (smooth & reliable)

  // ---- material + texture
  const srcMat = j.materials[target.materialIndex] || {};
  const pbr = srcMat.pbrMetallicRoughness || {};
  const texDef = pbr.baseColorTexture;
  const imgIdx = j.textures[texDef.index].source;
  const imgUri = j.images[imgIdx].uri;
  const texIdx = g.addImagePNG(path.resolve(packDir, decodeURIComponent(imgUri)));
  const material = {
    name: (srcMat.name || spec.out), doubleSided: false,
    pbrMetallicRoughness: Object.assign({ baseColorTexture: { index: texIdx } }, pbr.baseColorFactor ? { baseColorFactor: pbr.baseColorFactor.slice() } : {})
  };
  g.j.materials.push(material);

  // ---- mesh
  const vcount = target.verts;
  const posAcc = g.addAccessor(target.pos, 'VEC3', 5126, { bounds: true, target: 34962 });
  // normals quantized to normalized signed bytes (4 bytes / vertex instead of 12)
  const qn = new Int8Array(vcount * 3);
  for (let i = 0; i < vcount; i++) {
    const nx = target.nrm[i * 3], ny = target.nrm[i * 3 + 1], nz = target.nrm[i * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1;
    qn[i * 3] = Math.max(-127, Math.min(127, Math.round(nx / l * 127))); qn[i * 3 + 1] = Math.max(-127, Math.min(127, Math.round(ny / l * 127))); qn[i * 3 + 2] = Math.max(-127, Math.min(127, Math.round(nz / l * 127)));
  }
  const nrmAcc = g.addAccessor(qn, 'VEC3', 5120, { normalized: true, target: 34962 });
  const uvAcc = g.addAccessor(target.uv, 'VEC2', 5126, { target: 34962 });
  const jntAcc = (function () { const j8 = new Uint8Array(vcount * 4); for (let i = 0; i < j8.length; i++) j8[i] = target.joints[i]; return g.addAccessor(j8, 'VEC4', 5121, { target: 34962 }); })();
  // weights quantized to normalized unsigned bytes summing to 255
  const qw = new Uint8Array(vcount * 4);
  for (let i = 0; i < vcount; i++) {
    const w0 = target.weights[i * 4], w1 = target.weights[i * 4 + 1], w2 = target.weights[i * 4 + 2], w3 = target.weights[i * 4 + 3]; const s = (w0 + w1 + w2 + w3) || 1;
    const a = Math.round(w0 / s * 255), b = Math.round(w1 / s * 255), c = Math.round(w2 / s * 255);
    qw[i * 4] = Math.min(255, a); qw[i * 4 + 1] = Math.min(255, b); qw[i * 4 + 2] = Math.min(255, c); qw[i * 4 + 3] = Math.max(0, 255 - Math.min(255, a) - Math.min(255, b) - Math.min(255, c));
  }
  const wgtAcc = g.addAccessor(qw, 'VEC4', 5121, { normalized: true, target: 34962 });
  const idxType = vcount <= 65535 ? Uint16Array : Uint32Array;
  const idxArr = new idxType(target.idx);
  const idxAcc = g.addAccessor(idxArr, 'SCALAR', vcount <= 65535 ? 5123 : 5125, { target: 34963 });
  g.j.meshes.push({ name: spec.out, primitives: [{ attributes: { POSITION: posAcc, NORMAL: nrmAcc, TEXCOORD_0: uvAcc, JOINTS_0: jntAcc, WEIGHTS_0: wgtAcc }, indices: idxAcc, material: 0, mode: 4 }] });
  const meshOutNode = g.j.nodes.length; g.j.nodes.push({ name: spec.out + '_mesh', mesh: 0, skin: 0 });
  g.j.skins = [skin];
  g.j.scenes[0].nodes = [meshOutNode, newArm];

  // ---- animations
  const clipMap = CLIPS[spec.species];
  const outAnims = [];
  const accDedupe = new Map();
  const timesSeen = new Set();
  function addAccDedup(arr, type, compType, extra) {
    // dedupe by content hash for pure float arrays (times & outputs)
    let h = 0; const u8 = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); for (let i = 0; i < u8.length; i += 1) h = (Math.imul(h, 31) + u8[i]) >>> 0;
    const key = type + ':' + compType + ':' + arr.length + ':' + h;
    if (accDedupe.has(key)) return accDedupe.get(key);
    const idx = g.addAccessor(arr, type, compType, extra);
    accDedupe.set(key, idx); return idx;
  }
  for (const [outName, srcName] of Object.entries(clipMap)) {
    const src = (j.animations || []).find((a) => a.name === srcName);
    if (!src) { console.warn('  ! clip missing', spec.pack, srcName); continue; }
    const channels = [], samplers = [];
    let dur = 0, dropped = 0, rootMotion = 0;
    for (const ch of src.channels) {
      const srcNode = ch.target.node; const pathName = ch.target.path;
      if (pathName === 'weights') continue;
      if (!nodeMap.has(srcNode)) { rootMotion++; continue; } // non-joint (armature root) -> drop root motion
      const isJoint = newJointBySrc.has(srcNode);
      if (!isJoint) { rootMotion++; continue; }
      const smp = src.samplers[ch.sampler];
      const tin = readAccessor(pack, smp.input), tout = readAccessor(pack, smp.output);
      dur = Math.max(dur, tin.arr[tin.arr.length - 1]);
      // drop constant scale == 1
      if (pathName === 'scale') {
        let constant = true; for (let i = 1; i < tout.arr.length; i++) if (Math.abs(tout.arr[i] - tout.arr[0]) > 1e-4) { constant = false; break; }
        const node = j.nodes[srcNode]; const base = node.scale || [1, 1, 1];
        if (constant && Math.abs(tout.arr[0] - 1) < 1e-4 && Math.abs(tout.arr[1] - 1) < 1e-4 && Math.abs(tout.arr[2] - 1) < 1e-4) { dropped++; continue; }
      }
      let times = tin.arr, values = tout.arr, interp = smp.interpolation || 'LINEAR';
      let fullTimes = times, fullValues = values, keptTimes = times;
      const tol = TOL[outName] || [0.04, 0.01, 0.02];
      if (interp === 'LINEAR' && times.length > 2) {
        keptTimes = simplifyChannel(times, values, tout.comps, pathName, tol[0], tol[1], tol[2]);
        if (keptTimes.length < times.length) {
          const nt = new Float32Array(keptTimes.length), nv = new Float32Array(keptTimes.length * tout.comps);
          let w = 0;
          for (let i = 0; i < times.length; i++) if (times[i] === keptTimes[w]) { nt[w] = times[i]; for (let c = 0; c < tout.comps; c++) nv[w * tout.comps + c] = values[i * tout.comps + c]; w++; if (w >= keptTimes.length) break; }
          times = nt; values = nv;
        }
      }
      const inAccIdx = addAccDedup(times, 'SCALAR', 5126, { min: [times[0]], max: [times[times.length - 1]] });
      const outType = tout.comps === 4 ? 'VEC4' : tout.comps === 3 ? 'VEC3' : 'SCALAR';
      const outAcc = addAccDedup(values, outType, 5126, null);
      samplers.push({ input: inAccIdx, output: outAcc, interpolation: interp });
      channels.push({ sampler: samplers.length - 1, target: { node: nodeMap.get(srcNode), path: pathName } });
    }
    outAnims.push({ name: outName, channels, samplers });
    if (process.env.VERBOSE) console.log('  clip', outName, '<-', srcName, 'dur', dur.toFixed(2), 'ch', channels.length, 'droppedScale', dropped, 'rootMotion', rootMotion);
  }
  g.j.animations = outAnims;
  const bytes = g.write(path.join(OUT, spec.out + '.glb'));
  console.log(spec.out.padEnd(16), 'bytes', String(bytes).padStart(7), 'verts', String(vcount).padStart(5), 'tris', String(target.idx.length / 3).padStart(5), 'clips', outAnims.length, target.transferStats ? 'rig(maxD ' + target.transferStats.maxD + ' avgD ' + target.transferStats.avgD + ')' : '', target.restBox ? 'rest ' + JSON.stringify(target.restBox) : '', flipped ? 'flipped ' + flipped : '');
  return { out: spec.out, bytes, verts: vcount, tris: target.idx.length / 3, clips: outAnims.map((a) => a.name) };
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv.slice(2);
  const manifest = [];
  for (const spec of SPECS) {
    if (only.length && !only.includes(spec.out)) continue;
    try { manifest.push(Object.assign({ species: spec.species, mesh: spec.mesh }, exportAnimal(spec))); }
    catch (e) { console.error('FAILED', spec.out, e.message); }
  }
  console.log('done', manifest.length);
}
if (require.main === module) main();
module.exports = { exportAnimal, SPECS, CLIPS };
