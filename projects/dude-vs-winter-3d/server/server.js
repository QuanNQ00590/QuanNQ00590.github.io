#!/usr/bin/env node
/* Winter Survival 3D — Frostwilds · zero-dependency local server + shared leaderboard
 * Usage:  node server/server.js [port]
 * Serves the game from the project root and exposes GET/POST /api/leaderboard.
 * Scores are stored in server/leaderboard.json (created on first POST). */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.argv[2] || process.env.PORT || 8780);
const STORE = path.join(__dirname, 'leaderboard.json');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.ttf': 'font/ttf', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.md': 'text/markdown; charset=utf-8', '.ico': 'image/x-icon'
};
const DIFFS = ['cozy', 'standard', 'frostbound'];
const MODES = ['full', 'expedition', 'daily'];
const MAX_ENTRIES = 500;

function loadBoard() {
  try { const d = JSON.parse(fs.readFileSync(STORE, 'utf8')); if (d && Array.isArray(d.entries)) return d; } catch (e) { }
  return { v: 1, entries: [] };
}
function saveBoard(b) { try { fs.writeFileSync(STORE, JSON.stringify(b)); } catch (e) { console.error('leaderboard save failed', e.message); } }
function cleanName(v) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
  return s || 'Survivor';
}
function validEntry(p) {
  if (!p || typeof p !== 'object') return null;
  const day = Math.round(Number(p.day)); const clock = Math.round(Number(p.clock));
  if (!isFinite(day) || day < 1 || day > 9999) return null;
  if (!isFinite(clock) || clock < 0 || clock > 1e8) return null;
  const difficulty = DIFFS.indexOf(p.difficulty) >= 0 ? p.difficulty : 'standard';
  const mode = MODES.indexOf(p.mode) >= 0 ? p.mode : 'full';
  const date = typeof p.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : null;
  return { name: cleanName(p.name), day, clock, difficulty, mode, date, at: Date.now() };
}
function rankEntries(entries, mode, date) {
  let list = entries.slice();
  if (mode && MODES.indexOf(mode) >= 0) list = list.filter(e => e.mode === mode);
  if (mode === 'daily' && date) list = list.filter(e => e.date === date);
  list.sort((a, b) => (b.day - a.day) || (a.clock - b.clock) || (a.at - b.at));
  return list;
}
function topList(entries, n) {
  return entries.slice(0, n).map(e => ({ name: e.name, day: e.day, clock: e.clock, difficulty: e.difficulty, mode: e.mode, date: e.date }));
}
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  res.end(body);
}
function readBody(req, cb) {
  const chunks = []; let size = 0;
  req.on('data', c => { size += c.length; if (size > 8192) { req.destroy(); return; } chunks.push(c); });
  req.on('end', () => cb(Buffer.concat(chunks).toString('utf8')));
}

const server = http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch (e) { res.writeHead(400); res.end('bad request'); return; }
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/api/leaderboard') {
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' }); res.end(); return; }
    if (req.method === 'GET') {
      const board = loadBoard();
      const mode = url.searchParams.get('mode') || '';
      const date = url.searchParams.get('date') || '';
      const ranked = rankEntries(board.entries, mode, date);
      const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit')) || 10));
      json(res, 200, { ok: true, total: ranked.length, top: topList(ranked, limit) });
      return;
    }
    if (req.method === 'POST') {
      readBody(req, txt => {
        let p; try { p = JSON.parse(txt); } catch (e) { json(res, 400, { ok: false, error: 'bad json' }); return; }
        const entry = validEntry(p);
        if (!entry) { json(res, 400, { ok: false, error: 'invalid score' }); return; }
        const board = loadBoard();
        // anti-spam: drop the same name's weaker or duplicate runs for the same day+clock window
        board.entries = board.entries.filter(e => !(e.name === entry.name && e.day === entry.day && Math.abs(e.clock - entry.clock) < 45));
        board.entries.push(entry);
        if (board.entries.length > MAX_ENTRIES) board.entries = rankEntries(board.entries).slice(0, MAX_ENTRIES);
        saveBoard(board);
        const ranked = rankEntries(board.entries, entry.mode, entry.mode === 'daily' ? entry.date : '');
        const idx = ranked.findIndex(e => e.name === entry.name && e.day === entry.day && e.clock === entry.clock && e.at === entry.at);
        json(res, 200, { ok: true, rank: idx >= 0 ? idx + 1 : null, total: ranked.length, top: topList(ranked, 10) });
      });
      return;
    }
    res.writeHead(405, { Allow: 'GET, POST, OPTIONS' }); res.end(); return;
  }

  // static files
  let rel = pathname === '/' ? '/index.html' : pathname;
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('forbidden'); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); return; }
    const ext = path.extname(file).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    if (ext === '.html') {
      fs.readFile(file, 'utf8', (e2, html) => {
        if (e2) { res.writeHead(500); res.end('error'); return; }
        if (path.basename(file) === 'index.html' && html.indexOf('name="dvw-leaderboard"') < 0) {
          html = html.replace('</head>', '<meta name="dvw-leaderboard" content="/api/leaderboard">\n</head>');
        }
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(html);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Content-Length': st.size });
    fs.createReadStream(file).pipe(res);
  });
});

if (require.main === module) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log('Winter Survival 3D — Frostwilds running at http://127.0.0.1:' + PORT + '/');
    console.log('Leaderboard API: http://127.0.0.1:' + PORT + '/api/leaderboard');
  });
}
module.exports = { server, validEntry, rankEntries };
