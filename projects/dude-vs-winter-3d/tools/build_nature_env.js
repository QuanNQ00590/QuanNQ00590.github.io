/* Extracts individual snow-biome props (peaks, snow hills, rocks, pines, yule trees, icicles, festival props)
   from D:\Game RPG\assets\low-polygon-snow-hills-snow-mountain-icicles into compact standalone GLBs in assets/nature/.
   Pipeline: bake world transform -> triangulate -> bake palette colours into linear vertex colours -> quadric simplification
   with meshoptimizer (attribute-aware) -> single mesh with POSITION + COLOR_0 rendered by one shared flat-shaded material.
   Requires the `meshoptimizer` npm package (run `npm i` inside tools/ first). */
'use strict';
const fs = require('fs');
const path = require('path');
const { loadPack, readAccessor, GLB, decodePNG } = require('./nature_lib');
let MeshoptSimplifier;
try { ({ MeshoptSimplifier } = require('meshoptimizer')); } catch (e) { ({ MeshoptSimplifier } = require('C:/Users/admin/AppData/Local/Temp/opencode/mtools/node_modules/meshoptimizer')); }

const SRC = 'D:/Game RPG/assets/low-polygon-snow-hills-snow-mountain-icicles';
const OUT = process.env.NATURE_OUT || path.resolve(__dirname, '..', 'assets', 'nature');

// [name, node, target tri fraction, target error]
const ENV_SPECS = [
  // mountain peaks
  ['peak_1', 1226, 0.20, 0.012], ['peak_2', 1242, 0.20, 0.012], ['peak_3', 1236, 0.18, 0.014], ['peak_4', 1252, 0.18, 0.014], ['peak_5', 1234, 0.18, 0.014], ['peak_6', 1230, 0.18, 0.014], ['peak_7', 1206, 0.18, 0.014], ['peak_8', 1246, 0.18, 0.014],
  // big snow caldera hills
  ['crater_1', 1604, 0.14, 0.016], ['crater_2', 1606, 0.14, 0.016], ['crater_3', 1602, 0.14, 0.016], ['crater_4', 1598, 0.15, 0.016], ['crater_5', 1596, 0.16, 0.016],
  // snowy boulders
  ['rock_1', 1370, 0.18, 0.016], ['rock_2', 1394, 0.15, 0.016], ['rock_3', 1374, 0.18, 0.016], ['rock_4', 1392, 0.16, 0.016], ['rock_5', 156, 0.20, 0.016], ['rock_6', 1376, 0.20, 0.016],
  ['rock_7', 1368, 0.24, 0.016], ['rock_8', 1388, 0.20, 0.016], ['rock_9', 28, 0.20, 0.016], ['rock_10', 1366, 0.24, 0.016], ['rock_11', 160, 0.22, 0.016], ['rock_12', 1364, 0.24, 0.016],
  ['rock_s1', 1378, 0.18, 0.016], ['rock_s2', 1390, 0.22, 0.016], ['rock_s3', 1362, 0.22, 0.016], ['rock_s4', 162, 0.24, 0.016], ['rock_s5', 1384, 0.22, 0.016], ['rock_s6', 1386, 0.24, 0.016],
  // snowy pines
  ['pine_1', 102, 0.20, 0.010], ['pine_2', 106, 0.20, 0.010], ['pine_3', 108, 0.20, 0.010], ['pine_4', 90, 0.20, 0.010], ['pine_5', 94, 0.20, 0.010], ['pine_6', 92, 0.20, 0.010], ['pine_7', 98, 0.22, 0.010], ['pine_8', 88, 0.22, 0.010],
  // wide snow-canopy trees
  ['snowtree_1', 104, 0.22, 0.010], ['snowtree_2', 86, 0.20, 0.010], ['snowtree_3', 100, 0.22, 0.010],
  // bare frozen trees
  ['deadtree_1', 26, 0.24, 0.010], ['deadtree_2', 948, 0.28, 0.010],
  // decorated yule (holiday) trees
  ['yule_1', 1172, 0.20, 0.008], ['yule_2', 1174, 0.20, 0.008], ['yule_3', 1176, 0.20, 0.008], ['yule_4', 1208, 0.20, 0.008], ['yule_5', 1210, 0.20, 0.008], ['yule_6', 1212, 0.20, 0.008],
  // icicle strips
  ['icicle_1', 662, 0.30, 0.012], ['icicle_2', 728, 0.30, 0.012], ['icicle_3', 750, 0.30, 0.012], ['icicle_4', 1612, 0.30, 0.012], ['icicle_5', 706, 0.30, 0.012], ['icicle_6', 1614, 0.30, 0.012],
  // icy crystal boulders
  ['ice_1', 222, 0.24, 0.012], ['ice_2', 122, 0.24, 0.012], ['ice_3', 200, 0.28, 0.012],
  // ice spikes / shards
  ['spike_1', 508, 0.30, 0.016], ['spike_2', 1154, 0.30, 0.016],
  // snow slabs & mounds
  ['slab_1', 1576, 0.28, 0.016], ['slab_2', 1578, 0.30, 0.016], ['slab_3', 1582, 0.26, 0.016], ['slab_4', 1516, 0.28, 0.016],
  // holiday camp props
  ['igloo', 398, 0.42, 0.012], ['sled', 376, 0.28, 0.010], ['sleigh_1', 1204, 0.24, 0.008], ['sleigh_2', 1218, 0.26, 0.008],
  ['snowman_1', 1202, 0.24, 0.008], ['snowman_2', 1216, 0.28, 0.008], ['santa_1', 1260, 0.26, 0.008], ['santa_2', 1258, 0.28, 0.008],
  ['gift_1', 1220, 0.36, 0.010], ['gift_2', 84, 0.34, 0.010], ['gift_3', 194, 0.30, 0.010], ['gift_4', 196, 0.34, 0.010], ['gift_5', 82, 0.32, 0.010], ['gift_6', 192, 0.34, 0.010], ['candycane', 186, 0.32, 0.010]
];

function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function compose(n) {
  if (n.matrix) return n.matrix.slice();
  const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
  const x = q[0], y = q[1], z = q[2], w = q[3]; const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  return [(1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0,
    t[0], t[1], t[2], 1];
}

function buildEnv(pack, pal, spec, parentMap) {
  const [name, nodeIdx, ratio, tol] = spec;
  const { j } = pack;
  const node = j.nodes[nodeIdx];
  if (!node || node.mesh == null) throw new Error('node ' + nodeIdx + ' has no mesh');
  const mesh = j.meshes[node.mesh];
  if (mesh.primitives.length !== 1) throw new Error('expected single primitive on ' + name);
  const p = mesh.primitives[0];
  if (p.mode !== 5 && p.mode !== 4) throw new Error('unexpected mode ' + p.mode);
  let wm = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; const chain = []; for (let c = nodeIdx; c >= 0; c = parentMap[c]) chain.push(c); chain.reverse(); for (const c of chain) wm = mul(wm, compose(j.nodes[c]));
  const pos = readAccessor(pack, p.attributes.POSITION), nrm = readAccessor(pack, p.attributes.NORMAL), uv = readAccessor(pack, p.attributes.TEXCOORD_0);
  const vcount = pos.count;
  const wp = new Float32Array(vcount * 3), wn = new Float32Array(vcount * 3);
  const A = wm[0], B = wm[4], C = wm[8], D = wm[1], E = wm[5], F = wm[9], G = wm[2], H = wm[6], K = wm[10];
  for (let i = 0; i < vcount; i++) {
    const x = pos.arr[i * 3], y = pos.arr[i * 3 + 1], z = pos.arr[i * 3 + 2];
    wp[i * 3] = A * x + B * y + C * z + wm[12]; wp[i * 3 + 1] = D * x + E * y + F * z + wm[13]; wp[i * 3 + 2] = G * x + H * y + K * z + wm[14];
    const nx = nrm.arr[i * 3], ny = nrm.arr[i * 3 + 1], nz = nrm.arr[i * 3 + 2];
    // M^-T * n = nx*(c1 x c2) + ny*(c2 x c0) + nz*(c0 x c1)  (columns c0,c1,c2 of the world matrix)
    const tX = nx * (E * K - F * H) + ny * (F * G - D * K) + nz * (D * H - E * G);
    const tY = nx * (C * H - B * K) + ny * (A * K - C * G) + nz * (B * G - A * H);
    const tZ = nx * (B * F - C * E) + ny * (C * D - A * F) + nz * (A * E - B * D);
    const tl = Math.hypot(tX, tY, tZ) || 1; wn[i * 3] = tX / tl; wn[i * 3 + 1] = tY / tl; wn[i * 3 + 2] = tZ / tl;
  }
  // normalize: bottom centre at origin
  let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, mnz = Infinity, mxz = -Infinity;
  for (let i = 0; i < vcount; i++) { const x = wp[i * 3], y = wp[i * 3 + 1], z = wp[i * 3 + 2]; if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; if (z < mnz) mnz = z; if (z > mxz) mxz = z; }
  const ox = (mnx + mxx) / 2, oy = mny, oz = (mnz + mxz) / 2;
  for (let i = 0; i < vcount; i++) { wp[i * 3] -= ox; wp[i * 3 + 1] -= oy; wp[i * 3 + 2] -= oz; }
  const W = mxx - mnx, Hh = mxy - mny, Dp = mxz - mnz;
  // triangulate
  const srcIdx = readAccessor(pack, p.indices).arr; const tris = [];
  if (p.mode === 5) { for (let t = 0; t + 2 < srcIdx.length; t++) { if (t & 1) tris.push(srcIdx[t + 1], srcIdx[t], srcIdx[t + 2]); else tris.push(srcIdx[t], srcIdx[t + 1], srcIdx[t + 2]); } }
  else { for (let t = 0; t + 2 < srcIdx.length; t += 3) tris.push(srcIdx[t], srcIdx[t + 1], srcIdx[t + 2]); }
  const T0 = tris.length / 3;
  const uvd = uv.arr;
  const samplePal = (u, v) => {
    const fu = u - Math.floor(u), fv = v - Math.floor(v);
    const px = Math.min(pal.w - 1, Math.floor(fu * pal.w)), py = Math.min(pal.h - 1, Math.floor(fv * pal.h)); // glTF UV origin = top-left
    const ti = (py * pal.w + px) * pal.ch; const s = (x) => { const l = x / 255; return l <= 0.04045 ? l / 12.92 : Math.pow((l + 0.055) / 1.055, 2.4); };
    return [s(pal.data[ti]), s(pal.data[ti + 1]), s(pal.data[ti + 2])];
  };
  // expand to per-corner vertices with baked colour, winding fixed
  const exPos = new Float32Array(T0 * 9), exAttr = new Float32Array(T0 * 9), exIdx = new Uint32Array(T0 * 3);
  let live = 0;
  for (let t = 0; t < T0; t++) {
    let i0 = tris[t * 3], i1 = tris[t * 3 + 1], i2 = tris[t * 3 + 2];
    const ax = wp[i0 * 3], ay = wp[i0 * 3 + 1], az = wp[i0 * 3 + 2], bx = wp[i1 * 3], by = wp[i1 * 3 + 1], bz = wp[i1 * 3 + 2], cx = wp[i2 * 3], cy = wp[i2 * 3 + 1], cz = wp[i2 * 3 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * fx + fy * fy + fz * fz < 1e-14) continue;
    const nx = wn[i0 * 3] + wn[i1 * 3] + wn[i2 * 3], ny = wn[i0 * 3 + 1] + wn[i1 * 3 + 1] + wn[i2 * 3 + 1], nz = wn[i0 * 3 + 2] + wn[i1 * 3 + 2] + wn[i2 * 3 + 2];
    if (fx * nx + fy * ny + fz * nz < 0) { const tmp = i1; i1 = i2; i2 = tmp; }
    const u = (uvd[i0 * 2] + uvd[i1 * 2] + uvd[i2 * 2]) / 3, v = (uvd[i0 * 2 + 1] + uvd[i1 * 2 + 1] + uvd[i2 * 2 + 1]) / 3;
    const col = samplePal(u, v); const sa = [Math.sqrt(col[0]), Math.sqrt(col[1]), Math.sqrt(col[2])];
    const base = live * 9;
    [i0, i1, i2].forEach((vi, c) => { exPos[base + c * 3] = wp[vi * 3]; exPos[base + c * 3 + 1] = wp[vi * 3 + 1]; exPos[base + c * 3 + 2] = wp[vi * 3 + 2]; exAttr[base + c * 3] = sa[0]; exAttr[base + c * 3 + 1] = sa[1]; exAttr[base + c * 3 + 2] = sa[2]; exIdx[live * 3 + c] = live * 3 + c; });
    live++;
  }
  const P = exPos.subarray(0, live * 9), Cc = exAttr.subarray(0, live * 9);
  // weld corners that share position + baked colour so the simplifier sees a connected indexed mesh (colour borders stay as seams)
  const weld = new Map(), wPos = [], wAttr = [], wIdx = new Uint32Array(live * 3);
  for (let c = 0; c < live * 3; c++) {
    const key = Math.round(P[c * 3] * 2000) + ',' + Math.round(P[c * 3 + 1] * 2000) + ',' + Math.round(P[c * 3 + 2] * 2000) + '|' + Math.round(Cc[c * 3] * 60) + ',' + Math.round(Cc[c * 3 + 1] * 60) + ',' + Math.round(Cc[c * 3 + 2] * 60);
    let wi = weld.get(key);
    if (wi === undefined) { wi = weld.size; weld.set(key, wi); wPos.push(P[c * 3], P[c * 3 + 1], P[c * 3 + 2]); wAttr.push(Cc[c * 3], Cc[c * 3 + 1], Cc[c * 3 + 2]); }
    wIdx[c] = wi;
  }
  const WPos = new Float32Array(wPos), WAttr = new Float32Array(wAttr);
  // attribute-aware quadric simplification (attr = perceptual sqrt(linear colour), weight 0.55)
  const targetCount = Math.max(36, Math.round(live * ratio)) * 3;
  let sIdx, err = 0;
  if (process.env.RAW && process.env.RAW.split(',').includes(name)) { sIdx = wIdx.slice(); }
  else { [sIdx, err] = MeshoptSimplifier.simplifyWithAttributes(wIdx, WPos, 3, WAttr, 3, [0.55, 0.55, 0.55], null, targetCount, tol, []); }
  // compact used vertices
  const used = new Int32Array(weld.size).fill(-1); const oPos = [], oCol = []; const outIdx = new Uint32Array(sIdx.length);
  for (let i = 0; i < sIdx.length; i++) { const v = sIdx[i]; let nv = used[v]; if (nv < 0) { nv = used[v] = oPos.length / 3; oPos.push(WPos[v * 3], WPos[v * 3 + 1], WPos[v * 3 + 2]); oCol.push(WAttr[v * 3] * WAttr[v * 3], WAttr[v * 3 + 1] * WAttr[v * 3 + 1], WAttr[v * 3 + 2] * WAttr[v * 3 + 2]); } outIdx[i] = nv; }
  const nTris = outIdx.length / 3, nV = oPos.length / 3;
  if (!nTris) throw new Error('simplifier removed everything for ' + name);
  // ---- write GLB
  const glb = new GLB();
  const posArr = new Float32Array(oPos);
  const posAcc = glb.addAccessor(posArr, 'VEC3', 5126, { bounds: true, target: 34962 });
  const colArr = new Uint16Array(nV * 4);
  for (let i = 0; i < nV; i++) { colArr[i * 4] = Math.round(Math.max(0, Math.min(1, oCol[i * 3])) * 65535); colArr[i * 4 + 1] = Math.round(Math.max(0, Math.min(1, oCol[i * 3 + 1])) * 65535); colArr[i * 4 + 2] = Math.round(Math.max(0, Math.min(1, oCol[i * 3 + 2])) * 65535); colArr[i * 4 + 3] = 65535; }
  const colAcc = glb.addAccessor(colArr, 'VEC4', 5123, { normalized: true, target: 34962 });
  const idxSmall = nV <= 65535 ? new Uint16Array(outIdx) : outIdx;
  const idxAcc = glb.addAccessor(idxSmall, 'SCALAR', nV <= 65535 ? 5123 : 5125, { target: 34963 });
  glb.j.materials.push({ name: 'SnowVertexColor', pbrMetallicRoughness: { baseColorFactor: [0.8, 0.8, 0.8, 1], metallicFactor: 0, roughnessFactor: 0.9 } });
  glb.j.meshes.push({ name, primitives: [{ attributes: { POSITION: posAcc, COLOR_0: colAcc }, indices: idxAcc, material: 0, mode: 4 }] });
  glb.j.nodes.push({ name, mesh: 0 });
  glb.j.scenes[0].nodes = [0];
  const bytes = glb.write(path.join(OUT, name + '.glb'));
  return { name, node: nodeIdx, bytes, verts: nV, tris: nTris, rawTris: T0, w: +W.toFixed(2), h: +Hh.toFixed(2), d: +Dp.toFixed(2), err: +err.toFixed(4) };
}

async function main() {
  await MeshoptSimplifier.ready;
  MeshoptSimplifier.useExperimentalFeatures = true;
  fs.mkdirSync(OUT, { recursive: true });
  const pack = loadPack(SRC);
  const pal = decodePNG(path.join(SRC, 'textures', 'PP_Color_Palette.png'));
  const { j } = pack; const parentMap = new Array(j.nodes.length).fill(-1); j.nodes.forEach((n, i) => (n.children || []).forEach((c) => { parentMap[c] = i; }));
  const manifest = [];
  for (const spec of ENV_SPECS) {
    try { manifest.push(buildEnv(pack, pal, spec, parentMap)); }
    catch (e) { console.error('FAILED', spec[0], spec[1], e.message, e.stack ? e.stack.split('\n')[1] : ''); }
  }
  fs.writeFileSync(path.join(__dirname, 'nature_env_manifest.json'), JSON.stringify(manifest, null, 1));
  console.log('pieces', manifest.length, 'total KB', Math.round(manifest.reduce((a, m) => a + m.bytes, 0) / 1024), 'tris', manifest.reduce((a, m) => a + m.rawTris, 0), '->', manifest.reduce((a, m) => a + m.tris, 0));
  for (const m of manifest) console.log(m.name.padEnd(13), 'node', String(m.node).padStart(4), 'KB', String(Math.round(m.bytes / 1024)).padStart(3), 'verts', String(m.verts).padStart(4), 'tris', String(m.tris).padStart(4), '(raw ' + m.rawTris + ')', 'err', m.err, 'size', (m.w + ' x ' + m.h + ' x ' + m.d));
}
if (require.main === module) main();
module.exports = { ENV_SPECS };


