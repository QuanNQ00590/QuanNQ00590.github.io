/* =========================================================================
 * STREAMER STUDIO TYCOON — data.js
 * Static game content. All names, characters and art are original.
 * Mechanics / curve shape adapted from the recovered configs of the study
 * (see reverse/out/EXTRACTION_REPORT.md) — no original assets or text reused.
 * ========================================================================= */
(function (root) {
  'use strict';

  const RARITY = {
    C: { key: 'C', label: 'Thường', color: '#94a3b8', glow: 'rgba(148,163,184,.55)', dupe: 10, rate: 62 },
    B: { key: 'B', label: 'Hiếm', color: '#38bdf8', glow: 'rgba(56,189,248,.6)', dupe: 15, rate: 27 },
    A: { key: 'A', label: 'Sử thi', color: '#c084fc', glow: 'rgba(192,132,252,.65)', dupe: 25, rate: 8.5 },
    S: { key: 'S', label: 'Huyền thoại', color: '#fbbf24', glow: 'rgba(251,191,36,.75)', dupe: 40, rate: 2.5 },
  };
  const RARITY_ORDER = ['C', 'B', 'A', 'S'];

  /* ---------- Streamers: 10 C · 7 B · 5 A · 2 S ---------- */
  const STREAMERS = [
    // ---- C ----
    { id: 'mochi', name: 'Mochi Ngọt', handle: 'mochi.ngot', niche: 'Chill & Just Chatting', rarity: 'C', base: 26, icon: '🍡',
      quote: 'Stream nhẹ nhàng, cười là chữa lành.',
      art: { bg1: '#ff9ec4', bg2: '#ff6f91', hair: '#ffd1e8', skin: '#ffe0c7', outfit: '#ffffff', accent: '#ff4f87', style: 2, acc: 'ribbon' } },
    { id: 'bap', name: 'Bắp Rang', handle: 'bap.rang', niche: 'Mukbang', rarity: 'C', base: 28, icon: '🍿',
      quote: 'Măm măm cùng fan mỗi tối!',
      art: { bg1: '#ffd36e', bg2: '#ff9f43', hair: '#6b4226', skin: '#f7c9a3', outfit: '#ff7043', accent: '#fff3c4', style: 0, acc: 'cap' } },
    { id: 'soc', name: 'Sóc Nhanh', handle: 'soc.speedrun', niche: 'Speedrun', rarity: 'C', base: 30, icon: '🐿️',
      quote: 'Thêm một giây là phá kỷ lục!',
      art: { bg1: '#ff9a5a', bg2: '#f2542d', hair: '#8b4513', skin: '#ffd9bd', outfit: '#2d3142', accent: '#ffb703', style: 5, acc: 'headphones' } },
    { id: 'miu', name: 'Miu Ngủ Nướng', handle: 'miu.cozy', niche: 'Cozy ASMR', rarity: 'C', base: 27, icon: '🐱',
      quote: 'Tai nghe êm, giọng nói nhỏ xíu.',
      art: { bg1: '#c4b5fd', bg2: '#8b7cf6', hair: '#efe7ff', skin: '#ffe0c7', outfit: '#ddd6fe', accent: '#7c3aed', style: 3, acc: 'cat' } },
    { id: 'carot', name: 'Cà Rốt Vẽ', handle: 'carot.art', niche: 'Digital Art', rarity: 'C', base: 29, icon: '🥕',
      quote: 'Vẽ xong mới ngủ nha.',
      art: { bg1: '#ffb199', bg2: '#ff6b6b', hair: '#ff8a3d', skin: '#f7c9a3', outfit: '#ffe8d6', accent: '#2ec4b6', style: 1, acc: 'glasses' } },
    { id: 'de', name: 'Dế Mèn', handle: 'de.men', niche: 'IRL Travel', rarity: 'C', base: 28, icon: '🦗',
      quote: 'Xách balo lên và đi cùng em!',
      art: { bg1: '#a7f3d0', bg2: '#34d399', hair: '#4a3728', skin: '#e8b08a', outfit: '#065f46', accent: '#bbf7d0', style: 4, acc: 'cap' } },
    { id: 'cun', name: 'Cún Con', handle: 'cun.chill', niche: 'Just Chatting', rarity: 'C', base: 25, icon: '🐶',
      quote: 'Tâm sự chuyện trời ơi đất hỡi.',
      art: { bg1: '#93c5fd', bg2: '#60a5fa', hair: '#5b4636', skin: '#ffd9bd', outfit: '#fef3c7', accent: '#2563eb', style: 4, acc: 'none' } },
    { id: 'tao', name: 'Táo Công Nghệ', handle: 'tao.tech', niche: 'Tech Review', rarity: 'C', base: 30, icon: '🍎',
      quote: 'Mổ máy, review đồ mới mỗi tuần.',
      art: { bg1: '#99f6e4', bg2: '#2dd4bf', hair: '#1f2937', skin: '#e8b08a', outfit: '#0f172a', accent: '#5eead4', style: 4, acc: 'glasses' } },
    { id: 'bo', name: 'Bơ ASMR', handle: 'bo.asmr', niche: 'ASMR', rarity: 'C', base: 28, icon: '🥑',
      quote: 'Tiếng gõ phím đưa bạn vào giấc ngủ.',
      art: { bg1: '#bbf7d0', bg2: '#86efac', hair: '#a3e635', skin: '#ffe0c7', outfit: '#fef9c3', accent: '#65a30d', style: 2, acc: 'headphones' } },
    { id: 'vit', name: 'Vịt Vàng', handle: 'vit.vui', niche: 'Comedy', rarity: 'C', base: 26, icon: '🐤',
      quote: 'Cười xỉu với mấy trò nhảm nhí.',
      art: { bg1: '#fde68a', bg2: '#fbbf24', hair: '#f59e0b', skin: '#ffd9bd', outfit: '#fef3c7', accent: '#f97316', style: 5, acc: 'none' } },
    // ---- B ----
    { id: 'sushi', name: 'Sushi Karaoke', handle: 'sushi.karaoke', niche: 'Singing', rarity: 'B', base: 62, icon: '🍣',
      quote: 'Hát live theo yêu cầu của fan.',
      art: { bg1: '#fda4af', bg2: '#fb7185', hair: '#3b2f4a', skin: '#ffe0c7', outfit: '#fff1f2', accent: '#e11d48', style: 1, acc: 'headphones' } },
    { id: 'kiwi', name: 'Kiwi Reaction', handle: 'kiwi.reacts', niche: 'Reaction', rarity: 'B', base: 58, icon: '🥝',
      quote: 'Cái gì cũng bất ngờ được!',
      art: { bg1: '#bef264', bg2: '#84cc16', hair: '#4d7c0f', skin: '#e8b08a', outfit: '#1a2e05', accent: '#d9f99d', style: 4, acc: 'headphones' } },
    { id: 'nam', name: 'Nấm Xây Nhà', handle: 'nam.builds', niche: 'Minecraft', rarity: 'B', base: 64, icon: '🍄',
      quote: 'Ngôi nhà đẹp nhất server sắp xong.',
      art: { bg1: '#fca5a5', bg2: '#ef4444', hair: '#7f1d1d', skin: '#ffd9bd', outfit: '#fee2e2', accent: '#fbbf24', style: 0, acc: 'cap' } },
    { id: 'pixel', name: 'Pixel', handle: 'pixel.indie', niche: 'Indie Games', rarity: 'B', base: 66, icon: '🎮',
      quote: 'Chơi game indie hay hơn bạn nghĩ.',
      art: { bg1: '#a5b4fc', bg2: '#6366f1', hair: '#312e81', skin: '#f7c9a3', outfit: '#1e1b4b', accent: '#a5b4fc', style: 4, acc: 'glasses' } },
    { id: 'matcha', name: 'Matcha Học Bài', handle: 'matcha.study', niche: 'Study With Me', rarity: 'B', base: 56, icon: '🍵',
      quote: 'Cùng nhau học 2 tiếng nhé!',
      art: { bg1: '#86efac', bg2: '#22c55e', hair: '#14532d', skin: '#ffe0c7', outfit: '#dcfce7', accent: '#15803d', style: 1, acc: 'glasses' } },
    { id: 'bun', name: 'Bún Nấu Ăn', handle: 'bun.cooks', niche: 'Cooking', rarity: 'B', base: 60, icon: '🍜',
      quote: 'Bữa tối hôm nay ăn gì ta?',
      art: { bg1: '#fdba74', bg2: '#f97316', hair: '#7c2d12', skin: '#e8b08a', outfit: '#fff7ed', accent: '#ef4444', style: 3, acc: 'ribbon' } },
    { id: 'keo', name: 'Kẹo Bông', handle: 'keo.diy', niche: 'DIY & Craft', rarity: 'B', base: 58, icon: '✂️',
      quote: 'Tự tay làm quà tặng fan.',
      art: { bg1: '#f9a8d4', bg2: '#ec4899', hair: '#f472b6', skin: '#ffd9bd', outfit: '#fce7f3', accent: '#a855f7', style: 2, acc: 'ribbon' } },
    // ---- A ----
    { id: 'soi', name: 'Sói Bạc', handle: 'soi.fps', niche: 'FPS Esports', rarity: 'A', base: 150, icon: '🐺',
      quote: 'Lên rank cùng cả đội nào!',
      art: { bg1: '#94a3b8', bg2: '#475569', hair: '#e2e8f0', skin: '#e8b08a', outfit: '#0f172a', accent: '#38bdf8', style: 5, acc: 'headphones' } },
    { id: 'rong', name: 'Rồng Đỏ', handle: 'rong.strategy', niche: 'Strategy', rarity: 'A', base: 145, icon: '🐉',
      quote: 'Một nước cờ đổi cả ván đấu.',
      art: { bg1: '#f87171', bg2: '#b91c1c', hair: '#1c1917', skin: '#c98d62', outfit: '#450a0a', accent: '#fbbf24', style: 1, acc: 'crown' } },
    { id: 'dao', name: 'Đào Múa', handle: 'dao.dance', niche: 'Dance', rarity: 'A', base: 140, icon: '🍑',
      quote: 'Nhạc lên là chân tự nhún!',
      art: { bg1: '#fda4af', bg2: '#f43f5e', hair: '#fb7185', skin: '#ffd9bd', outfit: '#fff1f2', accent: '#facc15', style: 3, acc: 'none' } },
    { id: 'saobang', name: 'Sao Băng', handle: 'saobang.variety', niche: 'Variety', rarity: 'A', base: 160, icon: '🌠',
      quote: 'Mỗi tối một trò chơi mới toanh.',
      art: { bg1: '#c084fc', bg2: '#7c3aed', hair: '#0ea5e9', skin: '#ffe0c7', outfit: '#2e1065', accent: '#f0abfc', style: 3, acc: 'halo' } },
    { id: 'hac', name: 'Hạc Cờ Vua', handle: 'hac.chess', niche: 'Chess', rarity: 'A', base: 148, icon: '♟️',
      quote: 'Khai cuộc thôi, ai dám đấu?',
      art: { bg1: '#5eead4', bg2: '#0f766e', hair: '#0f172a', skin: '#f7c9a3', outfit: '#134e4a', accent: '#fde68a', style: 4, acc: 'glasses' } },
    // ---- S ----
    { id: 'aurora', name: 'Cực Quang', handle: 'aurora.live', niche: 'Music Producer', rarity: 'S', base: 360, icon: '🌌',
      quote: 'Mỗi bản nhạc là một cực quang.',
      art: { bg1: '#67e8f9', bg2: '#a855f7', hair: '#e0f2fe', skin: '#ffe0c7', outfit: '#1e1b4b', accent: '#f472b6', style: 1, acc: 'headphones' } },
    { id: 'nova', name: 'Nova', handle: 'nova.legend', niche: 'All-round Legend', rarity: 'S', base: 400, icon: '👑',
      quote: 'Huyền thoại không ngủ, chỉ phát sóng.',
      art: { bg1: '#fde047', bg2: '#f472b6', hair: '#fff7ed', skin: '#ffd9bd', outfit: '#3b0764', accent: '#fbbf24', style: 5, acc: 'crown' } },
  ];

  /* ---------- Zones, stations, rooms ---------- */
  const ZONES = [
    {
      id: 'z1', name: 'Sảnh Studio', subtitle: 'Khởi đầu · Kiếm Xu', icon: '🏠', wallet: 'coins', walletName: 'Xu', walletIcon: '💰',
      unlockStars: 0, theme: 'z1', roomScale: 1, baseSpawn: 2.6,
      fanIcons: ['😀', '😎', '🤩', '😍', '🤓', '😺', '🐶', '🦊', '🐼', '🐸', '🐰', '🐻', '🐨', '🐯', '😄', '🤠'],
      stations: [
        { id: 'z1s1', name: 'Trà chanh', icon: '🍋', cost: 15, income: 6, cycle: 5 },
        { id: 'z1s2', name: 'Cà phê', icon: '☕', cost: 160, income: 42, cycle: 5 },
        { id: 'z1s3', name: 'Mì ly', icon: '🍜', cost: 1400, income: 310, cycle: 5 },
        { id: 'z1s4', name: 'Snack', icon: '🍿', cost: 12000, income: 2300, cycle: 5 },
        { id: 'z1s5', name: 'Trà sữa', icon: '🥤', cost: 110000, income: 19000, cycle: 5 },
        { id: 'z1s6', name: 'Cơm hộp', icon: '🍱', cost: 1100000, income: 170000, cycle: 5 },
        { id: 'z1s7', name: 'Bánh ngọt', icon: '🍰', cost: 14000000, income: 1900000, cycle: 5 },
        { id: 'z1s8', name: 'Pizza', icon: '🍕', cost: 220000000, income: 26000000, cycle: 5 },
      ],
      rooms: [
        { id: 'z1r1', name: 'Góc Live', stars: 0, cost: 0, upBase: 90 },
        { id: 'z1r2', name: 'Phòng Nhạc', stars: 0, cost: 150, upBase: 160 },
        { id: 'z1r3', name: 'Studio Nhỏ', stars: 1, cost: 1500, upBase: 420 },
        { id: 'z1r4', name: 'Gaming', stars: 3, cost: 18000, upBase: 1100 },
        { id: 'z1r5', name: 'Sáng Tạo', stars: 6, cost: 220000, upBase: 3200 },
        { id: 'z1r6', name: 'Studio Lớn', stars: 10, cost: 3000000, upBase: 9000 },
      ],
      upgrades: [
        { key: 'recep', name: 'Lễ tân', icon: '🎧', desc: '+1 lễ tân đón fan tại sảnh', start: 1, max: 6, costs: [120, 900, 7000, 60000, 500000] },
        { key: 'staff', name: 'Nhân viên quầy', icon: '🍳', desc: '+1 người trực quầy (mở khóa slot phụ)', start: 1, max: 6, costs: [80, 600, 5000, 45000, 400000] },
        { key: 'runner', name: 'Người chạy việc', icon: '🛵', desc: '+1 runner: fan boa nhiều hơn (+15% mỗi người)', start: 1, max: 6, costs: [90, 700, 6000, 55000, 480000] },
        { key: 'fans', name: 'Mời thêm fan', icon: '📣', desc: '+2 sức chứa & fan ghé nhanh hơn', start: 0, max: 5, costs: [150, 1200, 10000, 90000, 800000] },
        { key: 'speed', name: 'Tăng tốc nhân viên', icon: '⚡', desc: '+20% tốc độ làm việc toàn khu', start: 0, max: 5, costs: [200, 1600, 14000, 120000, 1000000] },
        { key: 'zoneMult', name: 'Nâng cấp toàn khu', icon: '🚀', desc: '+25% thu nhập mọi quầy trong khu', start: 0, max: 5, costs: [2500, 30000, 350000, 4000000, 50000000] },
      ],
    },
    {
      id: 'z2', name: 'Khu Nội Dung', subtitle: 'Merch & Thiết bị · Kiếm $', icon: '🎬', wallet: 'cash', walletName: '$', walletIcon: '💵',
      unlockStars: 15, theme: 'z2', roomScale: 1, baseSpawn: 2.8,
      fanIcons: ['😀', '😎', '🤩', '😍', '🤓', '😺', '🐶', '🦊', '🐼', '🐸', '🐰', '🐻', '🐨', '🐯', '😄', '🤠'],
      stations: [
        { id: 'z2s1', name: 'Áo thun', icon: '👕', cost: 5, income: 2, cycle: 6 },
        { id: 'z2s2', name: 'Mũ logo', icon: '🎩', cost: 45, income: 14, cycle: 6 },
        { id: 'z2s3', name: 'Tai nghe', icon: '🎧', cost: 450, income: 130, cycle: 6 },
        { id: 'z2s4', name: 'Bàn phím', icon: '⌨️', cost: 5000, income: 1500, cycle: 6 },
        { id: 'z2s5', name: 'Figure', icon: '🎎', cost: 60000, income: 18000, cycle: 6 },
        { id: 'z2s6', name: 'Mic xịn', icon: '🎤', cost: 750000, income: 260000, cycle: 6 },
      ],
      rooms: [
        { id: 'z2r1', name: 'Podcast', stars: 15, cost: 0, upBase: 40 },
        { id: 'z2r2', name: 'Studio Nhạc', stars: 16, cost: 120, upBase: 70 },
        { id: 'z2r3', name: 'Phòng Edit', stars: 18, cost: 2200, upBase: 180 },
        { id: 'z2r4', name: 'Esports', stars: 21, cost: 40000, upBase: 480 },
        { id: 'z2r5', name: 'Studio 3D', stars: 25, cost: 800000, upBase: 1300 },
      ],
      upgrades: [
        { key: 'recep', name: 'Lễ tân', icon: '🎧', desc: '+1 lễ tân đón fan tại sảnh', start: 1, max: 6, costs: [8, 60, 450, 3500, 28000] },
        { key: 'staff', name: 'Nhân viên quầy', icon: '🍳', desc: '+1 người trực quầy (mở khóa slot phụ)', start: 1, max: 6, costs: [6, 45, 350, 2800, 22000] },
        { key: 'runner', name: 'Người chạy việc', icon: '🛵', desc: '+1 runner: fan boa nhiều hơn (+15% mỗi người)', start: 1, max: 6, costs: [7, 50, 400, 3200, 26000] },
        { key: 'fans', name: 'Mời thêm fan', icon: '📣', desc: '+2 sức chứa & fan ghé nhanh hơn', start: 0, max: 5, costs: [10, 80, 620, 5000, 40000] },
        { key: 'speed', name: 'Tăng tốc nhân viên', icon: '⚡', desc: '+20% tốc độ làm việc toàn khu', start: 0, max: 5, costs: [12, 100, 800, 6500, 52000] },
        { key: 'zoneMult', name: 'Nâng cấp toàn khu', icon: '🚀', desc: '+25% thu nhập mọi quầy trong khu', start: 0, max: 5, costs: [220, 2500, 30000, 350000, 4000000] },
      ],
    },
    {
      id: 'z3', name: 'Sảnh Sự Kiện', subtitle: 'Fan Meeting & Concert · Kiếm $', icon: '🎪', wallet: 'cash', walletName: '$', walletIcon: '💵',
      unlockStars: 31, theme: 'z3', roomScale: 8, baseSpawn: 3.0,
      fanIcons: ['😀', '😎', '🤩', '😍', '🤓', '😺', '🐶', '🦊', '🐼', '🐸', '🐰', '🐻', '🐨', '🐯', '😄', '🤠'],
      stations: [
        { id: 'z3s1', name: 'Vé thường', icon: '🎫', cost: 25, income: 9, cycle: 6 },
        { id: 'z3s2', name: 'Poster', icon: '🖼️', cost: 220, income: 65, cycle: 6 },
        { id: 'z3s3', name: 'Photocard', icon: '🃏', cost: 2200, income: 620, cycle: 6 },
        { id: 'z3s4', name: 'Lightstick', icon: '🎇', cost: 26000, income: 7000, cycle: 6 },
        { id: 'z3s5', name: 'Vé VIP', icon: '🎟️', cost: 320000, income: 80000, cycle: 6 },
        { id: 'z3s6', name: 'Áo lưu niệm', icon: '👘', cost: 4200000, income: 1100000, cycle: 6 },
      ],
      rooms: [
        { id: 'z3r1', name: 'Sân khấu A', stars: 31, cost: 0, upBase: 200 },
        { id: 'z3r2', name: 'Sân khấu B', stars: 33, cost: 350, upBase: 350 },
        { id: 'z3r3', name: 'Fan Meeting', stars: 36, cost: 6000, upBase: 900 },
        { id: 'z3r4', name: 'Studio Sự Kiện', stars: 39, cost: 110000, upBase: 2400 },
        { id: 'z3r5', name: 'Sân khấu chính', stars: 43, cost: 2200000, upBase: 6500 },
      ],
      upgrades: [
        { key: 'recep', name: 'Lễ tân', icon: '🎧', desc: '+1 lễ tân đón fan tại sảnh', start: 1, max: 6, costs: [25, 180, 1400, 11000, 85000] },
        { key: 'staff', name: 'Nhân viên quầy', icon: '🍳', desc: '+1 người trực quầy (mở khóa slot phụ)', start: 1, max: 6, costs: [18, 140, 1100, 8500, 65000] },
        { key: 'runner', name: 'Người chạy việc', icon: '🛵', desc: '+1 runner: fan boa nhiều hơn (+15% mỗi người)', start: 1, max: 6, costs: [20, 150, 1200, 9500, 75000] },
        { key: 'fans', name: 'Mời thêm fan', icon: '📣', desc: '+2 sức chứa & fan ghé nhanh hơn', start: 0, max: 5, costs: [30, 240, 1900, 15000, 120000] },
        { key: 'speed', name: 'Tăng tốc nhân viên', icon: '⚡', desc: '+20% tốc độ làm việc toàn khu', start: 0, max: 5, costs: [35, 280, 2200, 18000, 140000] },
        { key: 'zoneMult', name: 'Nâng cấp toàn khu', icon: '🚀', desc: '+25% thu nhập mọi quầy trong khu', start: 0, max: 5, costs: [650, 7500, 90000, 1100000, 13000000] },
      ],
    },
  ];

  /* ---------- Rooms / card progression ---------- */
  const ROOM_MULT = [1, 1.45, 2.1, 3.05, 4.4];       // room level 1..5
  const ROOM_CYCLE = [45, 40, 36, 32, 28];           // seconds per income cycle (scaled 300..180 from original)
  const ROOM_UP_MULT = [1, 2.5, 6.5, 16];            // cost L1→2, 2→3, 3→4, 4→5 (× upBase)
  const ROOM_MAX_LEVEL = 5;

  const STATION_MAX_LEVEL = 50;
  const STATION_STAGE_STEP = 10;                     // stage-up at 10/20/30/40/50
  const STATION_STAGE_MULT = 2.2;                    // jump at every 10th level
  // Recovered shape (Phone curve): costs grow constantly (~×1.165/lvl) while income growth decays.
  // Cost of incrementing to level k (k>=2): c0*0.6*prod(rate(j), j=2..k-1). First level-up is 0.6×base.
  // Web pacing tune (v2 - see docs/GDD.md): costs grow a little faster and income a
  // little slower than the raw APK curve so a full F2P run lasts ~45-75 min instead of ~15.
  const STATION_COST_GROWTH = { earlyTo: 11, early: 1.26, midTo: 26, mid: 1.31, lateTo: 40, late: 1.36, end: 1.41 };
  const STATION_INCOME_GROWTH = { earlyTo: 11, early: 1.09, midTo: 26, mid: 1.08, lateTo: 40, late: 1.065 };
  const STATION_BOOST_COSTS = [25, 120];             // × station.cost → ×2 then ×4 total
  const SLOT2_UNSTAFFED = 0.35;                      // 2nd slot output without a free staff

  // Shards + gems needed to reach the next card level (index = current level 1..9)
  const CARD_LEVEL_REQ = [
    { shards: 5, gems: 3 },   // 1 → 2
    { shards: 8, gems: 6 },   // 2 → 3
    { shards: 14, gems: 12 }, // 3 → 4
    { shards: 22, gems: 20 }, // 4 → 5
    { shards: 35, gems: 40, gradeUp: true }, // 5 → 6  (Bậc 2 breakthrough)
    { shards: 8, gems: 10 },  // 6 → 7
    { shards: 14, gems: 15 }, // 7 → 8
    { shards: 24, gems: 25 }, // 8 → 9
    { shards: 40, gems: 40 }, // 9 → 10
  ];
  const CARD_MAX_LEVEL = 10;
  function cardLevelMult(lv) {
    // 1.3^(lv-1), with the grade-2 breakthrough at lv6 giving an extra ×1.5
    return Math.pow(1.3, lv - 1) * (lv >= 6 ? 1.5 : 1);
  }

  // Gear: [mic, light, cam]
  const GEAR = [
    { key: 'mic', name: 'Micro thu âm', icon: '🎙️', desc: '+8% thu nhập phòng mỗi cấp. Tự động thu khi cấp thiết bị ≥ cấp streamer!', per: 0.08 },
    { key: 'light', name: 'Đèn Live', icon: '💡', desc: '+15% thu nhập phòng mỗi cấp.', per: 0.15 },
    { key: 'cam', name: 'Camera', icon: '📷', desc: '+10% tiền boa của fan mỗi cấp (khi streamer đang live).', per: 0.10 },
  ];
  const GEAR_MAX_LEVEL = 10;
  const GEAR_PART_COST = [2, 3, 5, 7, 10, 14, 18, 23, 29, 36]; // cost parts for level L → L+1 (index L)

  // Loyalty tiers (replaces relationship; thresholds scaled from original 200..2000)
  const LOYALTY_TIERS = [
    { name: 'Người mới', icon: '🌱', need: 0, reward: null },
    { name: 'Fan ruột', icon: '💗', need: 100, reward: { gems: 10 } },
    { name: 'Bạn thân', icon: '🤝', need: 250, reward: { gems: 20, parts: 6 } },
    { name: 'Tri kỷ', icon: '💞', need: 500, reward: { gems: 35, parts: 10 } },
    { name: 'Cộng sự', icon: '🌟', need: 900, reward: { gems: 50, parts: 15 } },
    { name: 'Đối tác vàng', icon: '👑', need: 1500, reward: { gems: 100, parts: 25 } },
  ];
  const LOYALTY_BONUS_PER_TIER = 0.08; // +8% income per loyalty tier

  // Gifts (original: 6 gifts, price 5..30 gems add 15..90 relationship)
  const GIFTS = [
    { id: 'tra', name: 'Trà sữa', icon: '🥤', price: 5, add: 15 },
    { id: 'banh', name: 'Bánh ngọt', icon: '🍰', price: 10, add: 30 },
    { id: 'hoa', name: 'Bó hoa', icon: '💐', price: 15, add: 45 },
    { id: 'tainghe', name: 'Tai nghe', icon: '🎧', price: 20, add: 60 },
    { id: 'taycam', name: 'Tay cầm', icon: '🎮', price: 25, add: 75 },
    { id: 'vuongmien', name: 'Vương miện', icon: '👑', price: 30, add: 90 },
  ];

  /* ---------- Gacha ---------- */
  const GACHA = {
    cost1: 100, cost10: 900,
    pityS: 50,       // hard pity: guaranteed S within 50 pulls
    pityA: 10,       // guaranteed A-or-better within 10 pulls
    rates: { C: 62, B: 27, A: 8.5, S: 2.5 },
  };

  /* ---------- Quests (30-step chain) ---------- */
  // type: serve | stationLevel | sellAny | sellStation | owned | stars | assigned |
  //       roomCollects | roomsUnlocked | boosts | upgrades | zoneOpen | gearLevel
  const QUESTS = [
    { type: 'serve', target: 5, text: 'Đón tiếp 5 fan đầu tiên', reward: { coins: 60, parts: 3 } },
    { type: 'stationLevel', zone: 'z1', station: 'z1s1', target: 3, text: 'Nâng quầy Trà chanh lên Cấp 3', reward: { coins: 90, gems: 5 } },
    { type: 'upgrades', target: 2, text: 'Mua 2 nâng cấp khu vực', reward: { coins: 140, parts: 4 } },
    { type: 'stationLevel', zone: 'z1', station: 'z1s2', target: 5, text: 'Nâng quầy Cà phê lên Cấp 5', reward: { coins: 260, gems: 8 } },
    { type: 'sellAny', target: 10, text: 'Phục vụ 10 lượt fan mua hàng tại quầy', reward: { coins: 420, parts: 5 } },
    { type: 'owned', target: 2, text: 'Chiêu mộ 2 streamer', reward: { gems: 20, parts: 8 } },
    { type: 'stars', target: 3, text: 'Đạt 3 Sao', reward: { coins: 800, gems: 10 } },
    { type: 'assigned', target: 1, text: 'Cho 1 streamer lên sóng trong phòng', reward: { coins: 1200, gems: 10, parts: 5 } },
    { type: 'roomCollects', target: 5, text: 'Thu nhập phòng stream 5 lần', reward: { coins: 2500, gems: 12 } },
    { type: 'stationLevel', zone: 'z1', station: 'z1s1', target: 10, text: 'Đưa quầy Trà chanh đạt Cấp 10 (nhận ★ đầu tiên)', reward: { coins: 4000, gems: 15, parts: 8 } },
    { type: 'serve', target: 60, text: 'Phục vụ 60 fan', reward: { coins: 8000, gems: 15 } },
    { type: 'stationLevel', zone: 'z1', station: 'z1s3', target: 10, text: 'Nâng quầy Mì ly lên Cấp 10', reward: { coins: 15000, gems: 15, parts: 10 } },
    { type: 'roomsUnlocked', target: 3, text: 'Mở 3 phòng stream', reward: { coins: 25000, gems: 20, parts: 8 } },
    { type: 'boosts', target: 1, text: 'Cường hóa 1 quầy (nút ×2)', reward: { coins: 40000, gems: 20 } },
    { type: 'stationLevel', zone: 'z1', station: 'z1s4', target: 10, text: 'Nâng quầy Snack lên Cấp 10', reward: { coins: 60000, gems: 20, parts: 12 } },
    { type: 'stars', target: 8, text: 'Đạt 8 Sao', reward: { coins: 100000, gems: 25, parts: 10 } },
    { type: 'zoneOpen', zone: 'z2', text: 'Mở khóa Khu Nội Dung (15★)', reward: { cash: 60, gems: 40, parts: 15 } },
    { type: 'stationLevel', zone: 'z2', station: 'z2s1', target: 10, text: 'Nâng quầy Áo thun lên Cấp 10', reward: { cash: 90, gems: 20, parts: 12 } },
    { type: 'serve', target: 250, text: 'Phục vụ 250 fan', reward: { cash: 150, gems: 25 } },
    { type: 'owned', target: 3, text: 'Sở hữu 3 streamer', reward: { cash: 220, gems: 30, parts: 15 } },
    { type: 'stationLevel', zone: 'z2', station: 'z2s2', target: 10, text: 'Nâng quầy Mũ logo lên Cấp 10', reward: { cash: 350, gems: 25, parts: 15 } },
    { type: 'stationLevel', zone: 'z2', station: 'z2s3', target: 10, text: 'Nâng quầy Tai nghe lên Cấp 10', reward: { cash: 500, gems: 30, parts: 18 } },
    { type: 'stars', target: 18, text: 'Đạt 18 Sao', reward: { cash: 700, gems: 35, parts: 20 } },
    { type: 'gearLevel', target: 3, text: 'Nâng 1 thiết bị streamer lên Cấp 3', reward: { cash: 900, gems: 35, parts: 20 } },
    { type: 'stationLevel', zone: 'z2', station: 'z2s4', target: 10, text: 'Nâng quầy Bàn phím lên Cấp 10', reward: { cash: 1500, gems: 40, parts: 25 } },
    { type: 'serve', target: 600, text: 'Phục vụ 600 fan', reward: { cash: 2400, gems: 45 } },
    { type: 'zoneOpen', zone: 'z3', text: 'Mở khóa Sảnh Sự Kiện (31★)', reward: { cash: 3000, gems: 60, parts: 30 } },
    { type: 'stationLevel', zone: 'z3', station: 'z3s1', target: 10, text: 'Nâng quầy Vé thường lên Cấp 10', reward: { cash: 8000, gems: 50, parts: 30 } },
    { type: 'stars', target: 36, text: 'Đạt 36 Sao', reward: { cash: 16000, gems: 60, parts: 40 } },
    { type: 'stationLevel', zone: 'z3', station: 'z3s3', target: 10, text: 'Nâng quầy Photocard lên Cấp 10', reward: { cash: 40000, gems: 100, parts: 60 } },
  ];

  /* ---------- Spin wheel ---------- */
  const SPIN_SECTORS = [
    { id: 'coinsS', label: 'Xu nhỏ', icon: '💰', weight: 26, kind: 'rateCoins', mult: 90 },
    { id: 'coinsL', label: 'Xu lớn', icon: '💰', weight: 14, kind: 'rateCoins', mult: 420 },
    { id: 'gemsS', label: '20 Ngọc', icon: '💎', weight: 18, kind: 'gems', amount: 20 },
    { id: 'parts', label: 'Linh kiện', icon: '⚙️', weight: 14, kind: 'parts', amount: 12 },
    { id: 'cashS', label: '$ nhỏ', icon: '💵', weight: 12, kind: 'rateCash', mult: 180 },
    { id: 'shards', label: 'Mảnh thẻ', icon: '🃏', weight: 9, kind: 'shards', amount: 15 },
    { id: 'boost', label: 'x2 3 phút', icon: '🚀', weight: 5, kind: 'boost', seconds: 180 },
    { id: 'jackpot', label: '120 Ngọc', icon: '🎁', weight: 2, kind: 'gems', amount: 120 },
  ];
  const SPIN_FREE_COOLDOWN = 600; // seconds per free spin (max 3 stored)
  const SPIN_EXTRA_COST = 50;

  /* ---------- Shop / monetization (simulated — no real money) ----------
   * Economy targets (see docs/GDD.md §Economy): an active F2P player earns
   * roughly 150–200 gems/hour from faucets, sinks are tuned to match.       */
  const SHOP = {
    // soft offer "Tiếp thị đối tác": 12 gems every 6 minutes, max 10 / day
    sponsorCooldown: 360, sponsorGems: 12, sponsorDailyLimit: 10,
    boosters: [
      { id: 'skip5', name: 'Tua nhanh 5 phút', desc: 'Nhận ngay thu nhập 5 phút của mọi quầy', icon: '⏩', gems: 30, seconds: 300 },
      { id: 'skip15', name: 'Tua nhanh 15 phút', desc: 'Nhận ngay thu nhập 15 phút của mọi quầy', icon: '⏭️', gems: 75, seconds: 900 },
      { id: 'skip60', name: 'Tua nhanh 60 phút', desc: 'Nhận ngay thu nhập 60 phút của mọi quầy', icon: '⏱️', gems: 240, seconds: 3600 },
    ],
    x2: { gems: 40, seconds: 120 },
    // Rewarded-ad simulation (×2 thu nhập) — 2 lượt khởi đầu miễn phí, sau đó "xem tài trợ"
    x2Ad: { seconds: 180, cooldown: 300, maxStackSec: 1800, freeStarter: 2 },
    adDailyLimit: 8,        // tổng lượt "xem tài trợ" mỗi ngày (×2 + offline ×2)
    // Flash offer: 35💎 → 180 giây thu nhập, cửa sổ 30s, nghỉ 10 phút, mở từ 3★
    flash: { gems: 35, seconds: 180, windowMs: 30000, cooldownMs: 600000, firstDelayMs: 45000, minStars: 3, minCoins: 250 },
    shardPack: { gems: 90, parts: 10 },
    partsPack: { gems: 60, parts: 12 },
  };
  const PIGGY_CAP = 150;

  /* ---------- Simulated IAP store (study build: NO real payment) ---------- */
  const STORE = {
    firstGemDouble: true,        // first purchase of each gem pack grants ×2 gems
    starter: { sku: 'starter', usd: 0.99, gems: 100, parts: 15, guarantee: 'A', windowMs: 3600 * 1000, minStars: 3 },
    vipPass: { sku: 'vip_pass', usd: 4.99, title: 'Chủ Studio VIP' },
    gemPacks: [
      { sku: 'gems_60', usd: 0.99, gems: 60, name: 'Túi Ngọc', icon: '💎' },
      { sku: 'gems_330', usd: 4.99, gems: 330, name: 'Rương Ngọc', icon: '💎' },
      { sku: 'gems_720', usd: 9.99, gems: 720, name: 'Kho Ngọc', icon: '💎' },
    ],
  };

  /* ---------- Dual-track Star Pass (Free + VIP) ---------- */
  const PASS = {
    vipTitle: 'Chủ Studio VIP',
    // free track: 340💎 + 33⚙️ + 28K xu + 550$ · VIP: 640💎 + 250⚙️ + danh hiệu
    milestones: [
      { stars: 1, title: 'Khởi động Studio', reward: { gems: 20, parts: 3 }, vip: { gems: 30, parts: 15 } },
      { stars: 3, title: 'Tăng tốc kênh', reward: { gems: 25, coins: 3000 }, vip: { gems: 45, parts: 20 } },
      { stars: 6, title: 'Phòng live sôi động', reward: { gems: 30, parts: 6 }, vip: { gems: 60, parts: 25 } },
      { stars: 10, title: 'Chủ studio chuyên nghiệp', reward: { gems: 35, coins: 25000 }, vip: { gems: 75, parts: 30 } },
      { stars: 15, title: 'Mở khóa Khu Nội Dung', reward: { gems: 45, parts: 10 }, vip: { gems: 90, parts: 35 } },
      { stars: 20, title: 'Đế chế livestream', reward: { gems: 50, cash: 150 }, vip: { gems: 100, parts: 35 } },
      { stars: 25, title: 'Ngôi sao mạng xã hội', reward: { gems: 55, parts: 14 }, vip: { gems: 110, parts: 40 } },
      { stars: 31, title: 'Đỉnh cao Creator Hub', reward: { gems: 80, cash: 400 }, vip: { gems: 130, parts: 50 } },
    ],
  };

  /* ---------- Prestige legacy points & Legacy Shop ---------- */
  const LEGACY = {
    gainBase: 5, gainPerStars: 10, // LP gained on prestige = gainBase + floor(stars / gainPerStars)
    upgrades: [
      { key: 'income', name: 'Đế chế truyền cảm hứng', icon: '📈', desc: '+10% mọi thu nhập mỗi cấp', max: 5, costs: [4, 6, 9, 13, 18] },
      { key: 'offline', name: 'Văn phòng thông minh', icon: '🌙', desc: '+20% thu nhập offline mỗi cấp', max: 5, costs: [3, 5, 8, 12, 16] },
      { key: 'merge', name: 'Xưởng thiết bị', icon: '🧩', desc: '-15% thời gian hồi hộp ghép mỗi cấp', max: 4, costs: [4, 7, 11, 16] },
      { key: 'fans', name: 'Cộng đồng trung thành', icon: '📣', desc: '+1 sức chứa fan mỗi cấp', max: 4, costs: [5, 8, 12, 17] },
    ],
  };

  /* ---------- Daily check-in streak + daily quests ---------- */
  const DAILY = {
    streakCycle: 7,
    streakGems: [50, 55, 60, 70, 80, 90, 150],
    streakParts: [5, 5, 6, 6, 8, 8, 15],
    quests: [
      { id: 'serve', name: 'Phục vụ fan', icon: '🙋', target: 40, reward: { gems: 15, parts: 3 } },
      { id: 'levels', name: 'Nâng cấp quầy', icon: '⬆️', target: 12, reward: { gems: 12, parts: 2 } },
      { id: 'collects', name: 'Thu nhập phòng stream', icon: '🎥', target: 6, reward: { gems: 10, parts: 2 } },
      { id: 'merges', name: 'Ghép thiết bị', icon: '🧩', target: 3, reward: { gems: 8, parts: 2 } },
    ],
  };
  const OFFLINE = { minSeconds: 300, maxSeconds: 7200, divide: 12 }; // capped 2h, pays 1/12 of earnings
  const PRESTIGE = { mult: 2.5, bonusGems: 200, minStars: 31 };
  const BRANCH_NAMES = ['Gara Khởi Nghiệp', 'Creator Hub', 'Media Empire', 'Tập đoàn Streamer', 'Đế chế Nội dung', 'Vũ trụ Livestream'];

  /* ---------- Merge table (Bàn ghép thiết bị) ----------
   * Inspired by hotel-tycoon "merge & upgrade" loops: tap the crate to get Lv1
   * gear, merge two identical items into the next tier (max 5), then install a
   * Lv5 studio kit into a stream room for +1 decoration star (+15% room income;
   * a room with 5 decor stars also grants +1 global star). */
  const MERGE = {
    cols: 7, rows: 5,
    genCooldown: 5,      // seconds to recharge one crate charge (reduced by Legacy "Xưởng thiết bị")
    genMaxCharges: 5,    // max stored crate charges (also fills up while offline)
    decorPerStar: 0.15,  // +15% room income per decor star
    decorMax: 5,         // decor stars per room
    setBonus: 0.25,      // all open rooms of a zone at 5★ decor → +25% income for that zone
    refill: { gems: 20, charges: 5 }, // gem sink: instantly refill crate charges
    chain: [
      { lv: 1, icon: '🎙️', name: 'Mic cầm tay', desc: 'Thiết bị khởi đầu. Ghép 2 chiếc thành Bộ trộn âm.' },
      { lv: 2, icon: '🎚️', name: 'Bộ trộn âm', desc: 'Ghép 2 bộ thành Đèn ring light.' },
      { lv: 3, icon: '💡', name: 'Đèn ring light', desc: 'Ghép 2 đèn thành Camera stream.' },
      { lv: 4, icon: '📷', name: 'Camera stream', desc: 'Ghép 2 camera thành Gói studio Lv5.' },
      { lv: 5, icon: '🎬', name: 'Gói studio', desc: 'Lắp vào phòng stream: +1★ trang trí (+15% thu nhập phòng).' },
    ],
  };

  const LOOP_GUIDE = [
    { icon: '🛒', title: '1 · Quầy hàng tự kiếm tiền', text: 'Mỗi quầy (Trà chanh, Cà phê…) tự tạo thu nhập theo chu kỳ. Bấm "Nâng cấp" để tăng cấp (tối đa 50). Cứ mỗi 10 cấp (10/20/30/40/50) quầy lột xác: thu nhập ×2.2 và bạn nhận +1 ⭐.' },
    { icon: '⭐', title: '2 · Sao mở khóa tất cả', text: 'Sao dùng để mở phòng stream, mở Khu Nội Dung (15★) và Sảnh Sự Kiện (31★). Sao đến từ mốc cấp 10/20/30/40/50 của quầy và từ phòng đủ 5★ trang trí (Bàn ghép thiết bị).' },
    { icon: '🎥', title: '3 · Streamer & phòng stream', text: 'Chiêu mộ streamer, xếp vào phòng để họ live. Phòng tích lũy thu nhập theo chu kỳ 45→28 giây — chạm bong bóng để thu. Nâng cấp phòng để tăng thu nhập và rút ngắn chu kỳ.' },
    { icon: '🙋', title: '4 · Fan & nhân viên', text: 'Fan ghé sảnh → lễ tân đón → vào phòng xem stream (boa tiền) → ghé quầy mua hàng. Thuê thêm lễ tân, nhân viên quầy và runner trong tab "Nâng cấp" để phục vụ nhiều fan hơn.' },
    { icon: '🎙️', title: '5 · Thiết bị & fan loyalty', text: 'Mỗi streamer có 3 thiết bị (Mic, Đèn, Camera) tăng thu nhập. Khi Mic ≥ cấp streamer, phòng tự động thu tiền. Tặng quà để thăng hạng fan loyalty — mỗi hạng +8% thu nhập của streamer đó.' },
    { icon: '🧩', title: '6 · Bàn ghép thiết bị & trang trí phòng', text: 'Mở Bàn ghép (nút 🧩 ở hành lang hoặc trong bảng Phòng stream): chạm 📦 nhận Mic Lv1, ghép 2 món cùng cấp để lên Lv2 → Lv5 (Gói studio). Lắp Gói studio vào phòng stream = +1★ trang trí (+15% thu nhập phòng). Phòng đủ 5★ trang trí tặng thêm +1⭐ thế giới!' },
    { icon: '🏆', title: '7 · Nhiệm vụ, Lộ trình Sao & chi nhánh mới', text: 'Hoàn thành 30 nhiệm vụ chính và các nhiệm vụ hằng ngày để nhận thưởng. Lộ trình Sao (nút ⭐ cạnh Creator Hub) tặng thêm quà theo mốc ★. Khi hoàn tất 30 nhiệm vụ và có 31★, chuyển lên Creator Hub: làm lại từ đầu nhưng nhận ×2.5 thu nhập vĩnh viễn và Điểm Di sản (mở khóa nâng cấp vĩnh viễn trong Cửa hàng Di sản).' },
    { icon: '🎁', title: '8 · Ưu đãi, tài trợ & nạp (mô phỏng)', text: 'Nút ×2 (miễn phí 2 lượt đầu, sau đó "xem tài trợ" — tối đa 8 lượt/ngày, nghỉ 5 phút giữa các lượt), ưu đãi chớp nhoáng 35💎 và Cửa hàng đặc biệt (Gói Khởi Đầu, VIP Pass, túi Ngọc — mô phỏng, KHÔNG thu tiền thật). Toàn bộ tiến trình đều chơi miễn phí được.' },
  ];

  const DATA = {
    RARITY, RARITY_ORDER, STREAMERS, ZONES,
    ROOM_MULT, ROOM_CYCLE, ROOM_UP_MULT, ROOM_MAX_LEVEL,
    STATION_MAX_LEVEL, STATION_STAGE_STEP, STATION_COST_GROWTH, STATION_INCOME_GROWTH, STATION_STAGE_MULT,
    STATION_BOOST_COSTS, SLOT2_UNSTAFFED,
    CARD_LEVEL_REQ, CARD_MAX_LEVEL, cardLevelMult,
    GEAR, GEAR_MAX_LEVEL, GEAR_PART_COST,
    LOYALTY_TIERS, LOYALTY_BONUS_PER_TIER, GIFTS,
    GACHA, QUESTS, SPIN_SECTORS, SPIN_FREE_COOLDOWN, SPIN_EXTRA_COST,
    SHOP, STORE, PASS, LEGACY, DAILY, PIGGY_CAP, OFFLINE, PRESTIGE, BRANCH_NAMES, MERGE, LOOP_GUIDE,
  };

  root.GAME_DATA = DATA;
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
