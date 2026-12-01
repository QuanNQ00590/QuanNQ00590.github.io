// Спрайты машин. Три необязательных файла в assets/:
//   hero.png   — 1 машина (красная с мозгом), вид строго сверху, носом вправо
//   cars.png   — лист 3x2: шесть легковушек, пропорция 2:1
//   trucks.png — лист 1x3: три длинных, пропорция 3:1
// Чего нет — то рисуется кодом. Однотонный фон вырезается автоматически.
const Sprites = (() => {
  // webp: те же картинки весят 350 КБ вместо 5 МБ. Оригиналы лежат в assets/original.
  const SOURCES = [
    { key: 'hero', src: 'assets/hero.webp', cols: 1, rows: 1 },
    { key: 'short', src: 'assets/cars.webp', cols: 3, rows: 2 },
    // такси, полиция, скорая, пикап, кабриолет, фургон: цвет тут часть опознавания,
    // поэтому перекраску им не делаем - розовое такси и зелёная полиция выглядят дико
    { key: 'short', src: 'assets/cars2.webp', cols: 3, rows: 2, tint: false },
    { key: 'long', src: 'assets/trucks.webp', cols: 1, rows: 3 },
  ];
  const state = { hero: null, short: [], long: [] };

  // Однотонный фон (зелёный экран / маджента) делаем прозрачным.
  function dropBackground(data) {
    const px = data.data;
    if (px[3] === 0) return;                       // уже прозрачный
    const br = px[0], bg = px[1], bb = px[2];
    const near = (a, b) => Math.abs(a - b) < 60;
    for (let i = 0; i < px.length; i += 4) {
      if (near(px[i], br) && near(px[i + 1], bg) && near(px[i + 2], bb)) px[i + 3] = 0;
    }
  }

  // Обрезаем прозрачные поля, иначе машина не заполнит клетку.
  function trim(src) {
    const w = src.width, h = src.height;
    const d = src.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 24) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 <= x0 || y1 <= y0) return null;
    const out = document.createElement('canvas');
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return { canvas: out, w: out.width, h: out.height };
  }

  // Из шести машин делаем два десятка: крутим оттенок и оставляем только те
  // варианты, которые не уехали в красный - красная машина в игре одна, героя
  // ни с кем путать нельзя.
  // Мелкие сдвиги давали грязь (жёлтая уезжала в коричневую), поэтому берём
  // только крупные шаги в чистые зоны и подтягиваем насыщенность - иначе
  // варианты выглядят выцветшими рядом с оригиналами.
  const HUE_SHIFTS = [95, 150, 205, 260];
  const TINT_FILTER = (deg) => 'hue-rotate(' + deg + 'deg) saturate(1.18)';

  function meanHue(canvas) {
    const c = canvas.getContext('2d');
    const d = c.getImageData(0, 0, canvas.width, canvas.height).data;
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), df = mx - mn;
      if (df < 0.22 || mx < 0.25) continue;          // серое и тёмное оттенка не имеет
      let h;
      if (mx === r) h = ((g - b) / df + 6) % 6;
      else if (mx === g) h = (b - r) / df + 2;
      else h = (r - g) / df + 4;
      h *= 60;
      sx += Math.cos(h * Math.PI / 180); sy += Math.sin(h * Math.PI / 180);
      n++;
    }
    if (!n) return null;
    return (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
  }

  const isRedish = (h) => h === null ? false : (h < 22 || h > 338);

  function variants(tile) {
    const out = [tile];
    if (isRedish(meanHue(tile.canvas))) return out;   // сам уже красный - не размножаем
    for (const deg of HUE_SHIFTS) {
      const cv2 = document.createElement('canvas');
      cv2.width = tile.w; cv2.height = tile.h;
      const cx = cv2.getContext('2d');
      cx.filter = TINT_FILTER(deg);
      cx.drawImage(tile.canvas, 0, 0);
      cx.filter = 'none';
      if (isRedish(meanHue(cv2))) continue;           // стал красным - выбрасываем
      out.push({ canvas: cv2, w: tile.w, h: tile.h });
    }
    return out;
  }

  function slice(img, cols, rows, tint) {
    const cw = Math.floor(img.width / cols), ch = Math.floor(img.height / rows);
    const groups = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = document.createElement('canvas');
        cell.width = cw; cell.height = ch;
        const cx = cell.getContext('2d');
        cx.drawImage(img, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
        const data = cx.getImageData(0, 0, cw, ch);
        dropBackground(data);
        cx.putImageData(data, 0, 0);
        const t = trim(cell);
        if (t) groups.push(tint === false ? [t] : variants(t));
      }
    }
    // укладываем слоями: сперва все оригиналы, потом все первые перекраски и так далее.
    // Иначе в наборе подряд идут варианты ОДНОЙ машины и на поле выпадает пять зелёных.
    const tiles = [];
    const deepest = groups.reduce((m, g) => Math.max(m, g.length), 0);
    for (let layer = 0; layer < deepest; layer++) {
      for (const g of groups) if (g[layer]) tiles.push(g[layer]);
    }
    return tiles;
  }

  function loadOne(spec) {
    return new Promise((done) => {
      const img = new Image();
      img.onload = () => {
        try {
          const tiles = slice(img, spec.cols, spec.rows, spec.tint);
          if (spec.key === 'hero') state.hero = tiles[0] || null;
          else {
            tiles.forEach((x) => { x.sheet = spec.src; });        // из какого листа пришёл
            state[spec.key] = state[spec.key].concat(tiles);      // листов может быть несколько
          }
        } catch (e) { /* битый файл — просто не используем */ }
        done();
      };
      img.onerror = () => done();               // файла нет — это нормально
      img.src = spec.src;
    });
  }

  // Листы кладём по кругу: сначала по одному спрайту из каждого, потом по второму
  // и так далее. Без этого второй лист оседает в хвосте массива, и такси с полицией
  // на поле практически не выпадают.
  function interleave(list) {
    const bySheet = new Map();
    for (const x of list) {
      const k = x.sheet || '';
      if (!bySheet.has(k)) bySheet.set(k, []);
      bySheet.get(k).push(x);
    }
    const queues = [...bySheet.values()];
    const out = [];
    for (let i = 0; out.length < list.length; i++) {
      for (const q of queues) if (q[i]) out.push(q[i]);
    }
    return out;
  }

  // onStep(готово, всего) - чтобы заставка могла показать честную полоску загрузки
  const load = (onDone, onStep) => {
    let done = 0;
    const total = SOURCES.length;
    if (onStep) onStep(0, total);
    return Promise.all(SOURCES.map((s) => loadOne(s).then(() => {
      done++; if (onStep) onStep(done, total);
    }))).then(() => {
      state.short = interleave(state.short);
      state.long = interleave(state.long);
      onDone(status());
    });
  };

  // Тот же путь загрузки, но из произвольных источников — для проверки пайплайна.
  const loadFrom = (specs, onDone) =>
    Promise.all(specs.map(loadOne)).then(() => onDone(status()));

  const status = () => ({
    hero: !!state.hero, short: state.short.length, long: state.long.length,
    any: !!state.hero || state.short.length > 0 || state.long.length > 0,
  });

  // Спрайт для машины: 0 — герой, длинные берут trucks, остальные — cars.
  // seed - номер уровня: без него на каждом уровне выпадал один и тот же набор
  // машин в одном и том же порядке, и парковка выглядела одинаково.
  const mix = (index, seed, mod) => {
    let h = (index + 1) * 2654435761 + (seed + 1) * 40503;
    h ^= h >>> 13; h = (h * 1274126177) >>> 0;
    return h % mod;
  };

  function pick(index, len, seed) {
    if (index === 0) return state.hero || state.short[0] || null;
    const s = seed || 0;
    const from = (list) => {
      const start = mix(0, s, list.length);          // уровень задаёт точку входа
      return list[(start + index) % list.length];    // соседние индексы = разные машины
    };
    if (len === 3 && state.long.length) return from(state.long);
    if (state.short.length) return from(state.short);
    return null;
  }

  return { load, loadFrom, pick, status, get tiles() { return state; } };
})();
