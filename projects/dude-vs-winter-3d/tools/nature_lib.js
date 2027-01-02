/* Shared helpers for converting the D:\Game RPG\assets glTF packs into compact game-ready GLBs. */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const COMP_BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

function loadPack(packDir) {
  const files = fs.readdirSync(packDir);
  const gltfName = files.find((f) => f.endsWith('.gltf'));
  const gltfPath = path.join(packDir, gltfName);
  const j = JSON.parse(fs.readFileSync(gltfPath, 'utf8'));
  return { j, gltfPath, packDir, gltfName };
}

function bvData(pack, bvIndex) {
  const { j, packDir } = pack;
  const bv = j.bufferViews[bvIndex];
  const buf = j.buffers[bv.buffer];
  let data;
  if (buf.uri && buf.uri.startsWith('data:')) {
    data = Buffer.from(buf.uri.slice(buf.uri.indexOf(',') + 1), 'base64');
  } else {
    data = fs.readFileSync(path.resolve(packDir, decodeURIComponent(buf.uri)));
  }
  const off = bv.byteOffset || 0;
  return data.subarray(off, off + bv.byteLength);
}

function accLayout(pack, accIndex) {
  const { j } = pack;
  const acc = j.accessors[accIndex];
  const comps = TYPE_COMPS[acc.type];
  const cs = COMP_BYTES[acc.componentType];
  const bv = j.bufferViews[acc.bufferView];
  const stride = bv.byteStride || comps * cs;
  return { acc, comps, cs, stride, elemSize: comps * cs };
}

/* Read an accessor into a typed array. Returns null-safe { arr, ... } info. */
function readAccessor(pack, accIndex) {
  const { j } = pack;
  const { acc, comps, cs, stride, elemSize } = accLayout(pack, accIndex);
  const data = bvData(pack, acc.bufferView);
  const base = acc.byteOffset || 0;
  const n = acc.count * comps;
  let out;
  const contiguous = stride === elemSize;
  const view = new DataView(data.buffer, data.byteOffset + base, data.byteLength - base);
  const get = (byteOff) => {
    switch (acc.componentType) {
      case 5120: return view.getInt8(byteOff);
      case 5121: return view.getUint8(byteOff);
      case 5122: return view.getInt16(byteOff, true);
      case 5123: return view.getUint16(byteOff, true);
      case 5125: return view.getUint32(byteOff, true);
      default: return view.getFloat32(byteOff, true);
    }
  };
  const T = acc.componentType === 5126 ? Float32Array : acc.componentType === 5125 ? Uint32Array : acc.componentType === 5123 ? Uint16Array : acc.componentType === 5121 ? Uint8Array : acc.componentType === 5122 ? Int16Array : acc.componentType === 5120 ? Int8Array : Float32Array;
  out = new T(n);
  if (contiguous && acc.componentType !== 5120 && acc.componentType !== 5122) {
    // fast path: typed array view
    const ab = data.buffer.slice(data.byteOffset + base, data.byteOffset + base + n * cs);
    out = new T(ab);
  } else {
    for (let i = 0; i < acc.count; i++) {
      for (let c = 0; c < comps; c++) out[i * comps + c] = get(i * stride + c * cs);
    }
  }
  return { arr: out, count: acc.count, comps, componentType: acc.componentType, type: acc.type, normalized: !!acc.normalized, min: acc.min, max: acc.max };
}

/* Minimal glTF/GLB builder that packs bufferViews/accessors and reuses identical data. */
class GLB {
  constructor() {
    this.j = {
      asset: { version: '2.0', generator: 'Dude vs Winter nature pipeline' },
      scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: []
    };
    this.chunks = [];
    this.len = 0;
    this.accCache = new Map();
  }
  addView(buf, target) {
    const pad = (4 - (this.len % 4)) % 4;
    if (pad) { this.chunks.push(Buffer.alloc(pad)); this.len += pad; }
    const offset = this.len;
    const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength);
    this.chunks.push(b); this.len += b.length;
    const bv = { buffer: 0, byteOffset: offset, byteLength: b.length };
    if (target) bv.target = target;
    this.j.bufferViews.push(bv);
    return this.j.bufferViews.length - 1;
  }
  addAccessor(arr, type, componentType, opts) {
    opts = opts || {};
    const raw = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    let min = opts.min, max = opts.max;
    const comps = TYPE_COMPS[type];
    if ((min == null || max == null) && (opts.bounds || componentType === 5126)) {
      min = new Array(comps).fill(Infinity); max = new Array(comps).fill(-Infinity);
      for (let i = 0; i < arr.length; i++) { const c = i % comps; const v = arr[i]; if (v < min[c]) min[c] = v; if (v > max[c]) max[c] = v; }
    }
    const bv = this.addView(raw, opts.target || 0);
    const acc = { bufferView: bv, componentType, count: arr.length / comps, type };
    if (opts.normalized) acc.normalized = true;
    if (opts.bounds && min) { acc.min = min.map((v) => +v); acc.max = max.map((v) => +v); }
    this.j.accessors.push(acc);
    return this.j.accessors.length - 1;
  }
  addAnimationTimes(times) { // shared accessor cache for common time arrays
    const key = 't:' + times.length + ':' + Array.from(times.slice(0, 3)).join(',') + ':' + times[times.length - 1];
    if (this.accCache.has(key)) return this.accCache.get(key);
    const idx = this.addAccessor(times, 'SCALAR', 5126, { min: [Math.min(...times)], max: [Math.max(...times)] });
    this.accCache.set(key, idx);
    return idx;
  }
  addImagePNG(pngPath) {
    const data = fs.readFileSync(pngPath);
    this.j.images = this.j.images || []; this.j.textures = this.j.textures || []; this.j.samplers = this.j.samplers || [];
    const bv = this.addView(data);
    this.j.images.push({ bufferView: bv, mimeType: 'image/png', name: path.basename(pngPath) });
    this.j.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 });
    this.j.textures.push({ sampler: this.j.samplers.length - 1, source: this.j.images.length - 1 });
    return this.j.textures.length - 1;
  }
  toGLB() {
    let bin = Buffer.concat(this.chunks);
    const binPad = (4 - (bin.length % 4)) % 4;
    if (binPad) bin = Buffer.concat([bin, Buffer.alloc(binPad)]);
    const json = Object.assign({}, this.j, { buffers: [{ byteLength: bin.length }] });
    const jsonStr = JSON.stringify(json);
    let jsonBuf = Buffer.from(jsonStr, 'utf8');
    const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
    if (jsonPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
    const total = 12 + 8 + jsonBuf.length + 8 + bin.length;
    const out = Buffer.alloc(total);
    let o = 0;
    out.writeUInt32LE(0x46546C67, o); o += 4; out.writeUInt32LE(2, o); o += 4; out.writeUInt32LE(total, o); o += 4;
    out.writeUInt32LE(jsonBuf.length, o); o += 4; out.writeUInt32LE(0x4E4F534A, o); o += 4; jsonBuf.copy(out, o); o += jsonBuf.length;
    out.writeUInt32LE(bin.length, o); o += 4; out.writeUInt32LE(0x004E4942, o); o += 4; bin.copy(out, o); o += bin.length;
    return out;
  }
  write(file) { fs.mkdirSync(path.dirname(file), { recursive: true }); const b = this.toGLB(); fs.writeFileSync(file, b); return b.length; }
}

function hashBuf(h, b) {
  // FNV-1a 64-ish over buffer
  let x = 0x811c9dc5, y = 0x01000193;
  for (let i = 0; i < b.length; i++) { x ^= b[i]; x = Math.imul(x, 0x01000193) >>> 0; y = (y + b[i] * (i & 255)) >>> 0; }
  return x.toString(16) + '-' + y.toString(16) + '-' + b.length;
}

/* Minimal PNG decoder (8-bit RGB/RGBA/gray, non-interlaced) for sampling palette textures. */
function decodePNG(file) {
  const b = fs.readFileSync(file); let p = 8; let W = 0, H = 0, ct = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p); const type = b.toString('latin1', p + 4, p + 8); const data = b.subarray(p + 8, p + 8 + len); p += 12 + len;
    if (type === 'IHDR') { W = data.readUInt32BE(0); H = data.readUInt32BE(4); ct = data[9]; }
    else if (type === 'IDAT') idat.push(data); else if (type === 'IEND') break;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)); const ch = ct === 6 ? 4 : ct === 2 ? 3 : ct === 0 ? 1 : ct === 4 ? 2 : 0; if (!ch) throw new Error('unsupported png color type ' + ct);
  const stride = W * ch; const out = Buffer.alloc(W * H * ch); let prev = Buffer.alloc(stride);
  for (let y = 0; y < H; y++) {
    const f = raw[y * (stride + 1)]; const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)); const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch] : 0, bb = prev[x], c = x >= ch ? prev[x - ch] : 0; let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += bb; else if (f === 3) v += (a + bb) >> 1; else if (f === 4) { const pa = Math.abs(bb - c), pb = Math.abs(a - c), pc = Math.abs(a + bb - 2 * c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? bb : c); }
      cur[x] = v & 255;
    }
    prev = cur;
  }
  return { w: W, h: H, ch, data: out };
}

module.exports = { loadPack, bvData, accLayout, readAccessor, GLB, COMP_BYTES, TYPE_COMPS, decodePNG };
