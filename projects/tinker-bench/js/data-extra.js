/* Tinker Bench v3.1 — Danh mục mở rộng 50 dạng thiết bị công nghệ phổ biến.
   Mỗi thiết bị là một DẠNG/NGÀNH HÀNG riêng (không phải biến thể model của máy cũ),
   mở khóa theo cấp (Lv.2 → Lv.12) và giá trị sửa tăng dần theo cấp.
   File nạp ngay sau js/data.js, trước art.js / retention.js / game.js. */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});
  const DATA = TB.DATA;
  if (!DATA) return;
  const GADGETS = DATA.GADGETS;
  const GADGET_ORDER = DATA.GADGET_ORDER;
  const FAULTS = DATA.FAULTS;
  const PARTS = DATA.PARTS;

  /* ---------- Lỗi & linh kiện bổ sung cho dạng thiết bị mới ---------- */

  FAULTS.led_dead = {
    label: 'Mô-đun LED hỏng', emoji: '💡', part: 'led_module', fix: 'replace', slot: 'led',
    quotes: [
      'Đèn nhấp nháy như đèn nhạc disco rồi tắt ngóm, chắc mô-đun LED hỏng rồi.',
      'Bật công tắc mà đèn không sáng chút nào, em kiểm tra mãi không ra.',
      'Đèn chỉ sáng đúng một góc rồi chuyển màu loạn xạ, anh thay giúp em nhé.'
    ]
  };
  PARTS.led_module = {
    name: 'Mô-đun LED mới', short: 'LED', icon: 'led', color: '#e8b93a', color2: '#bd8a1f'
  };

  /* ---------- 50 dạng thiết bị mới (id, tên, danh mục, slot, lỗi, hình học) ---------- */

  const EXTRA = {
    /* ================= Lv.2 — 120 → 134 xu ================= */
    power_bank: {
      name: 'Sạc dự phòng VoltGo', short: 'VoltGo', category: 'Sạc dự phòng', emoji: '🔋',
      base: 124, unlockLevel: 2,
      css: 'linear-gradient(135deg,#4fa3c7,#215874)', color: '#2f6f8f', accent: '#7ef2c0',
      w: 138, h: 232, r: 22,
      slots: {
        battery: { x: 0, y: -54, w: 88, h: 74 },
        charging: { x: -30, y: 46, w: 58, h: 26 },
        contacts: { x: 34, y: 46, w: 52, h: 22 },
        button: { x: 0, y: 82, w: 56, h: 22 }
      },
      faults: ['battery', 'charging', 'port_dirty', 'contacts', 'loose_contacts', 'button'],
      anchor: 'contacts', screws: [[-48, -100], [48, -100], [-48, 96], [48, 96]],
      power: { x: 0, y: -100 }, dustBox: { rx: 48, ry: 82 }, stickerPos: [32, 66, 12]
    },
    charger: {
      name: 'Củ sạc nhanh WattNest', short: 'WattNest', category: 'Củ sạc', emoji: '🔌',
      base: 128, unlockLevel: 2,
      css: 'linear-gradient(135deg,#f4f7fb,#b9c7d8)', color: '#e3e9f1', accent: '#ffd166',
      w: 180, h: 168, r: 36,
      slots: {
        contacts: { x: -32, y: -42, w: 64, h: 24 },
        pcb_chip: { x: 38, y: -4, w: 64, h: 40 },
        battery: { x: -38, y: 42, w: 60, h: 32 },
        thermal: { x: 38, y: 42, w: 64, h: 30 }
      },
      faults: ['contacts', 'loose_contacts', 'chip_burn', 'chip_loose', 'battery', 'thermal_dry'],
      anchor: 'pcb_chip', screws: [[-58, -58], [58, -58], [-58, 58], [58, 58]],
      power: { x: 0, y: 64 }, dustBox: { rx: 58, ry: 48 }, stickerPos: [-64, 48, 11]
    },
    wireless_charger: {
      name: 'Đế sạc không dây WaveCharge', short: 'WaveCharge', category: 'Sạc không dây', emoji: '⚡',
      base: 131, unlockLevel: 2,
      css: 'linear-gradient(135deg,#62728f,#2f3a4e)', color: '#49566e', accent: '#7ef2c0',
      w: 208, h: 150, r: 28,
      slots: {
        thermal: { x: 0, y: -34, w: 100, h: 34 },
        battery: { x: -40, y: 22, w: 58, h: 38 },
        pcb_chip: { x: 42, y: 22, w: 68, h: 38 },
        charging: { x: 0, y: 62, w: 54, h: 16 }
      },
      faults: ['thermal_dry', 'charging', 'port_dirty', 'battery', 'chip_burn', 'chip_loose'],
      anchor: 'pcb_chip', screws: [[-84, -48], [84, -48], [-84, 48], [84, 48]],
      power: { x: 60, y: 52 }, dustBox: { rx: 82, ry: 42 }, stickerPos: [-74, 38, 11]
    },
    headphones: {
      name: 'Tai nghe chụp tai CloudBeat', short: 'CloudBeat', category: 'Tai nghe chụp tai', emoji: '🎧',
      base: 134, unlockLevel: 2,
      css: 'linear-gradient(135deg,#f08aa8,#b23a63)', color: '#e56b8f', accent: '#ffe08a',
      w: 224, h: 224, r: 80,
      slots: {
        pcb_chip: { x: 0, y: -62, w: 72, h: 34 },
        speaker: { x: -66, y: 36, w: 68, h: 78 },
        battery: { x: 66, y: 18, w: 62, h: 40 },
        contacts: { x: 66, y: 68, w: 52, h: 22 }
      },
      faults: ['speaker', 'battery', 'contacts', 'loose_contacts', 'chip_burn', 'chip_loose'],
      anchor: 'pcb_chip', screws: [[-102, 0], [102, 0], [-102, 78], [102, 78]],
      power: { x: 82, y: 52 }, dustBox: { rx: 88, ry: 88 }, stickerPos: [-66, 58, 14]
    },

    /* ================= Lv.3 — 136 → 152 xu ================= */
    fitness_band: {
      name: 'Vòng đeo tay thông minh FitLoop', short: 'FitLoop', category: 'Vòng đeo tay', emoji: '⌚',
      base: 136, unlockLevel: 3,
      css: 'linear-gradient(135deg,#57d6c6,#1f8579)', color: '#2fb6a8', accent: '#ffe08a',
      w: 132, h: 232, r: 48,
      slots: {
        screen: { x: 0, y: -44, w: 92, h: 58 },
        sensor: { x: 0, y: 4, w: 46, h: 18 },
        battery: { x: 0, y: 40, w: 72, h: 22 },
        charging: { x: 0, y: 76, w: 44, h: 12 }
      },
      faults: ['screen', 'screen_flex', 'sensor', 'battery', 'charging', 'port_dirty'],
      anchor: 'screen', screws: [[-42, -92], [42, -92], [-42, 92], [42, 92]],
      power: { x: 52, y: -56 }, dustBox: { rx: 38, ry: 86 }, stickerPos: [0, 58, 10]
    },
    smart_plug: {
      name: 'Ổ cắm thông minh PlugMate', short: 'PlugMate', category: 'Ổ cắm thông minh', emoji: '🔌',
      base: 140, unlockLevel: 3,
      css: 'linear-gradient(135deg,#ffffff,#cfd7e2)', color: '#f2f4f7', accent: '#5ad1b0',
      w: 172, h: 172, r: 40,
      slots: {
        contacts: { x: -32, y: -42, w: 64, h: 24 },
        pcb_chip: { x: 24, y: -8, w: 66, h: 36 },
        button: { x: -30, y: 30, w: 48, h: 30 },
        battery: { x: 34, y: 44, w: 58, h: 26 }
      },
      faults: ['contacts', 'loose_contacts', 'chip_burn', 'chip_loose', 'button', 'battery'],
      anchor: 'pcb_chip', screws: [[-58, -58], [58, -58], [-58, 58], [58, 58]],
      power: { x: 0, y: 62 }, dustBox: { rx: 56, ry: 56 }, stickerPos: [48, 50, 11]
    },
    smart_lamp: {
      name: 'Đèn bàn thông minh GlowMind', short: 'GlowMind', category: 'Đèn thông minh', emoji: '💡',
      base: 144, unlockLevel: 3,
      css: 'linear-gradient(135deg,#ffc56e,#e2811f)', color: '#ffb347', accent: '#fff0c2',
      w: 230, h: 220, r: 30,
      slots: {
        led: { x: -6, y: -58, w: 112, h: 44 },
        pcb_chip: { x: 34, y: 18, w: 68, h: 32 },
        battery: { x: -44, y: 22, w: 64, h: 32 },
        charging: { x: 0, y: 60, w: 52, h: 16 }
      },
      faults: ['led_dead', 'chip_burn', 'chip_loose', 'battery', 'charging', 'port_dirty'],
      anchor: 'led', screws: [[-88, 58], [-88, 84], [88, 58], [88, 84]],
      power: { x: 0, y: 72 }, dustBox: { rx: 92, ry: 86 }, stickerPos: [-66, 66, 11]
    },
    smart_speaker: {
      name: 'Loa thông minh MiniMind', short: 'MiniMind', category: 'Loa thông minh', emoji: '🔊',
      base: 150, unlockLevel: 3,
      css: 'linear-gradient(135deg,#7b8497,#3f4654)', color: '#5a6172', accent: '#7ef2c0',
      w: 172, h: 204, r: 54,
      slots: {
        battery: { x: 0, y: -80, w: 64, h: 20 },
        pcb_chip: { x: 0, y: -38, w: 78, h: 42 },
        speaker: { x: 0, y: 28, w: 104, h: 72 },
        contacts: { x: 0, y: 84, w: 64, h: 16 }
      },
      faults: ['battery', 'chip_burn', 'chip_loose', 'speaker', 'contacts', 'loose_contacts'],
      anchor: 'pcb_chip', screws: [[-42, -86], [42, -86], [-42, 84], [42, 84]],
      power: { x: 0, y: -86 }, dustBox: { rx: 54, ry: 74 }, stickerPos: [0, 68, 13]
    },

    /* ================= Lv.4 — 158 → 176 xu ================= */
    monitor: {
      name: 'Màn hình máy tính ClearView 27', short: 'ClearView 27', category: 'Màn hình máy tính', emoji: '🖥️',
      base: 160, unlockLevel: 4,
      css: 'linear-gradient(135deg,#4a5568,#20252f)', color: '#2d3442', accent: '#ffd166',
      w: 272, h: 188, r: 18,
      slots: {
        screen: { x: 0, y: -38, w: 160, h: 72 },
        pcb_chip: { x: -70, y: 34, w: 58, h: 40 },
        battery: { x: -6, y: 34, w: 58, h: 40 },
        charging: { x: 58, y: 36, w: 54, h: 36 }
      },
      faults: ['screen', 'screen_flex', 'battery', 'chip_burn', 'chip_loose', 'charging', 'port_dirty'],
      anchor: 'screen', screws: [[-122, -78], [122, -78], [-122, 52], [122, 52]],
      power: { x: 92, y: 56 }, dustBox: { rx: 92, ry: 52 }, stickerPos: [110, -58, 12]
    },
    printer: {
      name: 'Máy in đa năng PrintPal', short: 'PrintPal', category: 'Máy in', emoji: '🖨️',
      base: 164, unlockLevel: 4,
      css: 'linear-gradient(135deg,#f0f3f7,#b7c0cc)', color: '#d9dde3', accent: '#4fa3c7',
      w: 268, h: 184, r: 22,
      slots: {
        screen: { x: -74, y: -44, w: 64, h: 30 },
        pcb_chip: { x: 22, y: -38, w: 92, h: 44 },
        motor: { x: -38, y: 40, w: 74, h: 38 },
        battery: { x: 50, y: 42, w: 74, h: 32 }
      },
      faults: ['screen', 'screen_flex', 'chip_burn', 'chip_loose', 'motor_dead', 'battery'],
      anchor: 'screen', screws: [[-118, -72], [118, -72], [-118, 72], [118, 72]],
      power: { x: 94, y: -58 }, dustBox: { rx: 92, ry: 48 }, stickerPos: [104, 54, 12]
    },
    router: {
      name: 'Bộ phát Wi-Fi MeshWave', short: 'MeshWave', category: 'Bộ phát Wi-Fi', emoji: '📶',
      base: 168, unlockLevel: 4,
      css: 'linear-gradient(135deg,#445066,#1d2532)', color: '#28313f', accent: '#7ef2c0',
      w: 268, h: 166, r: 26,
      slots: {
        pcb_chip: { x: -30, y: -8, w: 100, h: 44 },
        thermal: { x: 66, y: -8, w: 66, h: 44 },
        contacts: { x: -70, y: 42, w: 64, h: 28 },
        battery: { x: 24, y: 42, w: 64, h: 28 }
      },
      faults: ['chip_burn', 'chip_loose', 'thermal_dry', 'contacts', 'loose_contacts', 'battery'],
      anchor: 'pcb_chip', screws: [[-114, -24], [114, -24], [-114, 58], [114, 58]],
      power: { x: 0, y: 64 }, dustBox: { rx: 96, ry: 40 }, stickerPos: [-98, 44, 11]
    },
    webcam: {
      name: 'Webcam hội nghị VisionCam', short: 'VisionCam', category: 'Webcam', emoji: '📹',
      base: 174, unlockLevel: 4,
      css: 'linear-gradient(135deg,#4a5466,#1f242e)', color: '#2b303b', accent: '#63cfe8',
      w: 214, h: 164, r: 30,
      slots: {
        lens: { x: 0, y: -28, w: 100, h: 82 },
        battery: { x: -56, y: 44, w: 62, h: 32 },
        pcb_chip: { x: 38, y: 44, w: 72, h: 32 }
      },
      faults: ['lens', 'lens_loose', 'chip_burn', 'chip_loose', 'battery'],
      anchor: 'lens', screws: [[-88, -58], [88, -58], [-60, 62], [60, 62]],
      power: { x: 0, y: 68 }, dustBox: { rx: 76, ry: 54 }, stickerPos: [-72, 46, 11]
    },
    usb_hub: {
      name: 'Hub chuyển đổi 8 cổng PortHub', short: 'PortHub', category: 'Hub USB-C', emoji: '🔗',
      base: 176, unlockLevel: 4,
      css: 'linear-gradient(135deg,#c3cedd,#7e8da3)', color: '#9aa7b8', accent: '#ffd166',
      w: 252, h: 144, r: 24,
      slots: {
        battery: { x: 0, y: -46, w: 70, h: 24 },
        pcb_chip: { x: -56, y: -12, w: 70, h: 40 },
        thermal: { x: 56, y: -12, w: 70, h: 40 },
        contacts: { x: 0, y: 40, w: 150, h: 24 }
      },
      faults: ['battery', 'chip_burn', 'chip_loose', 'thermal_dry', 'contacts', 'loose_contacts'],
      anchor: 'pcb_chip', screws: [[-110, -50], [110, -50], [-110, 50], [110, 50]],
      power: { x: 0, y: -58 }, dustBox: { rx: 94, ry: 38 }, stickerPos: [-100, 40, 10]
    },

    /* ================= Lv.5 — 178 → 200 xu ================= */
    desktop: {
      name: 'Máy tính để bàn TowerOne', short: 'TowerOne', category: 'Máy tính để bàn', emoji: '🗄️',
      base: 182, unlockLevel: 5,
      css: 'linear-gradient(135deg,#5b6678,#252c38)', color: '#3a4150', accent: '#7ef2c0',
      w: 196, h: 240, r: 22,
      slots: {
        fan: { x: -24, y: -72, w: 86, h: 50 },
        thermal: { x: -24, y: -20, w: 86, h: 28 },
        pcb_chip: { x: 32, y: 28, w: 66, h: 52 },
        battery: { x: -40, y: 54, w: 64, h: 46 },
        button: { x: 32, y: 88, w: 52, h: 18 }
      },
      faults: ['fan_jam', 'thermal_dry', 'chip_burn', 'chip_loose', 'battery', 'button'],
      anchor: 'pcb_chip', screws: [[-72, -102], [72, -102], [-72, 102], [72, 102]],
      power: { x: 42, y: 98 }, dustBox: { rx: 64, ry: 92 }, stickerPos: [58, 64, 12]
    },
    projector: {
      name: 'Máy chiếu MiniBeam', short: 'MiniBeam', category: 'Máy chiếu', emoji: '📽️',
      base: 188, unlockLevel: 5,
      css: 'linear-gradient(135deg,#ffffff,#bcc7d4)', color: '#e9edf2', accent: '#ffd166',
      w: 248, h: 170, r: 26,
      slots: {
        lens: { x: 60, y: -14, w: 88, h: 78 },
        fan: { x: -62, y: -36, w: 66, h: 48 },
        thermal: { x: -62, y: 20, w: 66, h: 32 },
        battery: { x: 22, y: 46, w: 72, h: 28 }
      },
      faults: ['lens', 'lens_loose', 'fan_jam', 'thermal_dry', 'battery'],
      anchor: 'lens', screws: [[-108, -62], [108, -62], [-108, 62], [108, 62]],
      power: { x: 0, y: 66 }, dustBox: { rx: 86, ry: 46 }, stickerPos: [-100, 44, 11]
    },
    dv_camera: {
      name: 'Máy quay phim PocketFilm', short: 'PocketFilm', category: 'Máy quay phim', emoji: '🎥',
      base: 194, unlockLevel: 5,
      css: 'linear-gradient(135deg,#59647a,#252c39)', color: '#3b4352', accent: '#ffd166',
      w: 256, h: 160, r: 30,
      slots: {
        lens: { x: 70, y: 0, w: 74, h: 72 },
        screen: { x: -68, y: -22, w: 78, h: 52 },
        battery: { x: -68, y: 38, w: 58, h: 28 },
        pcb_chip: { x: -4, y: 42, w: 68, h: 28 }
      },
      faults: ['lens', 'lens_loose', 'screen', 'screen_flex', 'battery', 'chip_burn', 'chip_loose'],
      anchor: 'screen', screws: [[-98, -48], [80, -48], [-98, 48], [80, 48]],
      power: { x: 14, y: -64 }, dustBox: { rx: 90, ry: 40 }, stickerPos: [-102, 32, 11]
    },
    dashcam: {
      name: 'Camera hành trình RoadEye', short: 'RoadEye', category: 'Camera hành trình', emoji: '📷',
      base: 200, unlockLevel: 5,
      css: 'linear-gradient(135deg,#3d485c,#161b24)', color: '#232a36', accent: '#63cfe8',
      w: 218, h: 156, r: 30,
      slots: {
        screen: { x: -62, y: -34, w: 60, h: 44 },
        lens: { x: 46, y: -10, w: 82, h: 74 },
        battery: { x: -60, y: 24, w: 56, h: 30 },
        pcb_chip: { x: 8, y: 50, w: 72, h: 22 }
      },
      faults: ['lens', 'lens_loose', 'screen', 'screen_flex', 'battery', 'chip_burn', 'chip_loose'],
      anchor: 'screen', screws: [[-88, -56], [88, -56], [-88, 56], [88, 56]],
      power: { x: -42, y: -60 }, dustBox: { rx: 76, ry: 42 }, stickerPos: [84, 40, 11]
    },

    /* ================= Lv.6 — 214 → 245 xu ================= */
    tv: {
      name: 'Tivi thông minh Vision 55', short: 'Vision 55', category: 'Tivi', emoji: '📺',
      base: 216, unlockLevel: 6,
      css: 'linear-gradient(135deg,#3a4354,#12151c)', color: '#20242e', accent: '#63cfe8',
      w: 280, h: 178, r: 20,
      slots: {
        screen: { x: 0, y: -26, w: 170, h: 82 },
        pcb_chip: { x: -86, y: 48, w: 70, h: 38 },
        battery: { x: -10, y: 50, w: 64, h: 32 },
        speaker: { x: 66, y: 48, w: 74, h: 34 }
      },
      faults: ['screen', 'screen_flex', 'speaker', 'battery', 'chip_burn', 'chip_loose'],
      anchor: 'screen', screws: [[-120, -70], [120, -70], [-112, 52], [112, 52]],
      power: { x: 86, y: 54 }, dustBox: { rx: 106, ry: 50 }, stickerPos: [110, -44, 12]
    },
    soundbar: {
      name: 'Loa thanh CineBar', short: 'CineBar', category: 'Loa thanh', emoji: '🔊',
      base: 222, unlockLevel: 6,
      css: 'linear-gradient(135deg,#454d5c,#14171d)', color: '#232832', accent: '#ffd166',
      w: 280, h: 128, r: 34,
      slots: {
        speaker: { x: 0, y: -22, w: 140, h: 44 },
        pcb_chip: { x: -72, y: 22, w: 64, h: 30 },
        battery: { x: 0, y: 24, w: 64, h: 30 },
        contacts: { x: 72, y: 22, w: 64, h: 30 }
      },
      faults: ['speaker', 'battery', 'contacts', 'loose_contacts', 'chip_burn', 'chip_loose'],
      anchor: 'speaker', screws: [[-124, -40], [124, -40], [-124, 40], [124, 40]],
      power: { x: 94, y: -42 }, dustBox: { rx: 108, ry: 32 }, stickerPos: [-108, 32, 10]
    },
    photo_frame: {
      name: 'Khung ảnh kỹ thuật số MemoFrame', short: 'MemoFrame', category: 'Khung ảnh số', emoji: '🖼️',
      base: 228, unlockLevel: 6,
      css: 'linear-gradient(135deg,#c08a5e,#70462b)', color: '#9c6b45', accent: '#ffe0b0',
      w: 218, h: 180, r: 16,
      slots: {
        screen: { x: 0, y: -24, w: 146, h: 88 },
        pcb_chip: { x: -52, y: 50, w: 76, h: 30 },
        battery: { x: 46, y: 48, w: 64, h: 26 }
      },
      faults: ['screen', 'screen_flex', 'chip_burn', 'chip_loose', 'battery'],
      anchor: 'screen', screws: [[-94, -70], [94, -70], [-94, 70], [94, 70]],
      power: { x: 0, y: 74 }, dustBox: { rx: 92, ry: 52 }, stickerPos: [-86, 50, 10]
    },
    portable_ssd: {
      name: 'Ổ cứng di động DataPod', short: 'DataPod', category: 'Ổ cứng di động', emoji: '💾',
      base: 236, unlockLevel: 6,
      css: 'linear-gradient(135deg,#7d92b0,#35465f)', color: '#5c6f8a', accent: '#7ef2c0',
      w: 194, h: 136, r: 26,
      slots: {
        pcb_chip: { x: 16, y: -20, w: 96, h: 48 },
        battery: { x: -56, y: 26, w: 54, h: 40 },
        charging: { x: 10, y: 38, w: 54, h: 22 },
        thermal: { x: 68, y: 26, w: 46, h: 34 }
      },
      faults: ['chip_burn', 'chip_loose', 'battery', 'charging', 'port_dirty', 'thermal_dry'],
      anchor: 'pcb_chip', screws: [[-76, -44], [76, -44], [-76, 44], [76, 44]],
      power: { x: -64, y: 0 }, dustBox: { rx: 70, ry: 38 }, stickerPos: [-64, 36, 10]
    },

    /* ================= Lv.7 — 252 → 276 xu ================= */
    air_purifier: {
      name: 'Máy lọc không khí PureWind', short: 'PureWind', category: 'Máy lọc không khí', emoji: '🌬️',
      base: 254, unlockLevel: 7,
      css: 'linear-gradient(135deg,#ffffff,#c3d2df)', color: '#eef1f4', accent: '#63cfe8',
      w: 188, h: 236, r: 44,
      slots: {
        fan: { x: 0, y: -48, w: 96, h: 58 },
        pcb_chip: { x: 0, y: 14, w: 90, h: 44 },
        battery: { x: 0, y: 64, w: 72, h: 24 },
        contacts: { x: 0, y: 88, w: 56, h: 14 }
      },
      faults: ['fan_jam', 'chip_burn', 'chip_loose', 'battery', 'contacts', 'loose_contacts'],
      anchor: 'fan', screws: [[-54, -96], [54, -96], [-54, 96], [54, 96]],
      power: { x: 0, y: -96 }, dustBox: { rx: 58, ry: 86 }, stickerPos: [0, 84, 11]
    },
    smart_lock: {
      name: 'Khóa cửa thông minh GuardKey', short: 'GuardKey', category: 'Khóa thông minh', emoji: '🔐',
      base: 260, unlockLevel: 7,
      css: 'linear-gradient(135deg,#5e6676,#222732)', color: '#3f4654', accent: '#ffd166',
      w: 186, h: 250, r: 30,
      slots: {
        pcb_chip: { x: 0, y: -56, w: 74, h: 46 },
        battery: { x: 0, y: -6, w: 70, h: 42 },
        motor: { x: 0, y: 46, w: 78, h: 46 },
        button: { x: 0, y: 94, w: 52, h: 20 }
      },
      faults: ['chip_burn', 'chip_loose', 'battery', 'motor_dead', 'button'],
      anchor: 'pcb_chip', screws: [[-62, -106], [62, -106], [-62, 106], [62, 106]],
      power: { x: 0, y: 108 }, dustBox: { rx: 54, ry: 96 }, stickerPos: [-48, 94, 10]
    },
    ip_camera: {
      name: 'Camera an ninh HomeEye', short: 'HomeEye', category: 'Camera an ninh', emoji: '📹',
      base: 266, unlockLevel: 7,
      css: 'linear-gradient(135deg,#ffffff,#bfcbd8)', color: '#f2f4f6', accent: '#63cfe8',
      w: 196, h: 208, r: 36,
      slots: {
        lens: { x: 0, y: -44, w: 98, h: 76 },
        motor: { x: 0, y: 30, w: 80, h: 36 },
        battery: { x: -50, y: 80, w: 54, h: 26 },
        pcb_chip: { x: 36, y: 80, w: 62, h: 26 }
      },
      faults: ['lens', 'lens_loose', 'motor_dead', 'battery', 'chip_burn', 'chip_loose'],
      anchor: 'lens', screws: [[-80, -40], [80, -40], [-70, 86], [70, 86]],
      power: { x: 0, y: 94 }, dustBox: { rx: 64, ry: 78 }, stickerPos: [-66, 66, 11]
    },
    refrigerator: {
      name: 'Tủ lạnh mini FrostMate', short: 'FrostMate', category: 'Tủ lạnh mini', emoji: '🧊',
      base: 272, unlockLevel: 7,
      css: 'linear-gradient(135deg,#f7fbff,#a9c6dc)', color: '#dfe9f2', accent: '#63cfe8',
      w: 190, h: 250, r: 26,
      slots: {
        battery: { x: 0, y: -94, w: 72, h: 26 },
        pcb_chip: { x: 0, y: -44, w: 88, h: 46 },
        fan: { x: 0, y: 12, w: 74, h: 32 },
        motor: { x: 0, y: 66, w: 84, h: 42 }
      },
      faults: ['battery', 'chip_burn', 'chip_loose', 'fan_jam', 'motor_dead'],
      anchor: 'pcb_chip', screws: [[-70, -104], [70, -104], [-70, 104], [70, 104]],
      power: { x: 0, y: -106 }, dustBox: { rx: 58, ry: 98 }, stickerPos: [-64, 82, 11]
    },
    rice_cooker: {
      name: 'Nồi cơm điện tử RiceMate', short: 'RiceMate', category: 'Nồi cơm điện', emoji: '🍚',
      base: 278, unlockLevel: 7,
      css: 'linear-gradient(135deg,#fff6e8,#d3bda5)', color: '#f0e6d8', accent: '#e06d4f',
      w: 224, h: 180, r: 48,
      slots: {
        heater: { x: 0, y: -44, w: 112, h: 40 },
        pcb_chip: { x: -52, y: 14, w: 62, h: 38 },
        button: { x: 14, y: 14, w: 46, h: 38 },
        battery: { x: 64, y: 14, w: 44, h: 38 }
      },
      faults: ['heater_fail', 'chip_burn', 'chip_loose', 'button', 'battery'],
      anchor: 'pcb_chip', screws: [[-84, -58], [84, -58], [-84, 60], [84, 60]],
      power: { x: 0, y: 68 }, dustBox: { rx: 76, ry: 54 }, stickerPos: [-78, 50, 12]
    },

    /* ================= Lv.8 — 280 → 308 xu ================= */
    washing_machine: {
      name: 'Máy giặt cửa trước AquaSpin', short: 'AquaSpin', category: 'Máy giặt', emoji: '🧺',
      base: 286, unlockLevel: 8,
      css: 'linear-gradient(135deg,#ffffff,#bfc9d4)', color: '#e8edf2', accent: '#5a8dee',
      w: 216, h: 236, r: 28,
      slots: {
        pcb_chip: { x: -44, y: -84, w: 74, h: 34 },
        button: { x: 50, y: -86, w: 64, h: 28 },
        motor: { x: 0, y: 10, w: 96, h: 62 },
        battery: { x: 0, y: 82, w: 72, h: 28 }
      },
      faults: ['chip_burn', 'chip_loose', 'button', 'motor_dead', 'battery'],
      anchor: 'pcb_chip', screws: [[-84, -96], [84, -96], [-84, 96], [84, 96]],
      power: { x: 0, y: -104 }, dustBox: { rx: 70, ry: 86 }, stickerPos: [-76, 84, 11]
    },
    microwave: {
      name: 'Lò vi sóng QuickWave', short: 'QuickWave', category: 'Lò vi sóng', emoji: '♨️',
      base: 294, unlockLevel: 8,
      css: 'linear-gradient(135deg,#eef1f5,#9ba6b4)', color: '#c9cfd8', accent: '#ffd166',
      w: 268, h: 164, r: 22,
      slots: {
        heater: { x: 0, y: -18, w: 120, h: 56 },
        motor: { x: -54, y: 40, w: 66, h: 30 },
        battery: { x: 66, y: 36, w: 54, h: 26 },
        pcb_chip: { x: 92, y: -28, w: 52, h: 44 }
      },
      faults: ['heater_fail', 'motor_dead', 'battery', 'chip_burn', 'chip_loose'],
      anchor: 'pcb_chip', screws: [[-118, -62], [118, -62], [-118, 62], [118, 62]],
      power: { x: 0, y: 66 }, dustBox: { rx: 88, ry: 44 }, stickerPos: [-118, 40, 10]
    },
    robot_vacuum: {
      name: 'Robot hút bụi DustBot', short: 'DustBot', category: 'Robot hút bụi', emoji: '🤖',
      base: 300, unlockLevel: 8,
      css: 'linear-gradient(135deg,#5a6477,#1c212c)', color: '#2f3644', accent: '#7ef2c0',
      w: 236, h: 184, r: 82,
      slots: {
        motor: { x: -58, y: -40, w: 64, h: 48 },
        fan: { x: 58, y: -40, w: 64, h: 48 },
        pcb_chip: { x: 0, y: -42, w: 50, h: 36 },
        battery: { x: 0, y: 24, w: 86, h: 48 },
        contacts: { x: 0, y: 74, w: 72, h: 14 }
      },
      faults: ['battery', 'motor_dead', 'fan_jam', 'chip_burn', 'chip_loose', 'contacts', 'loose_contacts'],
      anchor: 'pcb_chip', screws: [[-84, -50], [84, -50], [-84, 52], [84, 52]],
      power: { x: 0, y: 62 }, dustBox: { rx: 82, ry: 62 }, stickerPos: [78, 20, 12]
    },
    air_fryer: {
      name: 'Nồi chiên không dầu AirCrisp', short: 'AirCrisp', category: 'Nồi chiên không dầu', emoji: '🍟',
      base: 308, unlockLevel: 8,
      css: 'linear-gradient(135deg,#525a68,#1f232c)', color: '#2f3542', accent: '#ffb347',
      w: 206, h: 224, r: 38,
      slots: {
        heater: { x: 0, y: -58, w: 104, h: 44 },
        fan: { x: 0, y: -8, w: 78, h: 34 },
        pcb_chip: { x: -40, y: 38, w: 62, h: 38 },
        battery: { x: 42, y: 38, w: 64, h: 38 }
      },
      faults: ['heater_fail', 'fan_jam', 'chip_burn', 'chip_loose', 'battery'],
      anchor: 'fan', screws: [[-68, -92], [68, -92], [-68, 92], [68, 92]],
      power: { x: 0, y: -96 }, dustBox: { rx: 60, ry: 86 }, stickerPos: [62, 74, 11]
    },

    /* ================= Lv.9 — 314 → 342 xu ================= */
    kettle: {
      name: 'Ấm siêu tốc thông minh SwiftBoil', short: 'SwiftBoil', category: 'Ấm siêu tốc', emoji: '🫖',
      base: 318, unlockLevel: 9,
      css: 'linear-gradient(135deg,#eef2f6,#a4b1bf)', color: '#d7dde5', accent: '#63cfe8',
      w: 224, h: 206, r: 46,
      slots: {
        heater: { x: 0, y: 22, w: 100, h: 48 },
        pcb_chip: { x: 0, y: -40, w: 84, h: 44 },
        battery: { x: -50, y: 70, w: 56, h: 22 },
        button: { x: 44, y: 70, w: 56, h: 22 }
      },
      faults: ['heater_fail', 'chip_burn', 'chip_loose', 'battery', 'button'],
      anchor: 'pcb_chip', screws: [[-62, -58], [62, -58], [-70, 64], [70, 64]],
      power: { x: 0, y: -82 }, dustBox: { rx: 64, ry: 70 }, stickerPos: [-70, 58, 11]
    },
    blender: {
      name: 'Máy xay sinh tố BlendPro', short: 'BlendPro', category: 'Máy xay sinh tố', emoji: '🥤',
      base: 324, unlockLevel: 9,
      css: 'linear-gradient(135deg,#5aa4c9,#245a78)', color: '#3e7fa3', accent: '#ffe08a',
      w: 190, h: 250, r: 34,
      slots: {
        pcb_chip: { x: 0, y: -70, w: 84, h: 40 },
        button: { x: 0, y: -24, w: 70, h: 30 },
        motor: { x: 24, y: 44, w: 78, h: 48 },
        battery: { x: -46, y: 44, w: 56, h: 42 }
      },
      faults: ['chip_burn', 'chip_loose', 'button', 'motor_dead', 'battery'],
      anchor: 'pcb_chip', screws: [[-64, -100], [64, -100], [-64, 100], [64, 100]],
      power: { x: 0, y: 96 }, dustBox: { rx: 56, ry: 88 }, stickerPos: [58, 84, 10]
    },
    smart_fan: {
      name: 'Quạt điện thông minh BreezeIQ', short: 'BreezeIQ', category: 'Quạt thông minh', emoji: '🌀',
      base: 330, unlockLevel: 9,
      css: 'linear-gradient(135deg,#ffffff,#c1ccd8)', color: '#f2f5f8', accent: '#63cfe8',
      w: 224, h: 246, r: 30,
      slots: {
        motor: { x: 0, y: -46, w: 78, h: 52 },
        fan: { x: 0, y: 28, w: 84, h: 44 },
        pcb_chip: { x: 0, y: 74, w: 76, h: 32 },
        battery: { x: 0, y: 104, w: 62, h: 20 }
      },
      faults: ['motor_dead', 'fan_jam', 'chip_burn', 'chip_loose', 'battery'],
      anchor: 'fan', screws: [[-24, -112], [24, -112], [-60, 96], [60, 96]],
      power: { x: 0, y: 112 }, dustBox: { rx: 66, ry: 92 }, stickerPos: [0, 86, 11]
    },
    air_conditioner: {
      name: 'Máy lạnh treo tường CoolAir', short: 'CoolAir', category: 'Máy lạnh', emoji: '❄️',
      base: 336, unlockLevel: 9,
      css: 'linear-gradient(135deg,#ffffff,#c4d7e6)', color: '#f4f7fa', accent: '#63cfe8',
      w: 286, h: 160, r: 36,
      slots: {
        fan: { x: -40, y: -16, w: 120, h: 54 },
        pcb_chip: { x: 72, y: -30, w: 66, h: 38 },
        thermal: { x: 72, y: 18, w: 66, h: 30 },
        battery: { x: -4, y: 44, w: 74, h: 24 }
      },
      faults: ['fan_jam', 'chip_burn', 'chip_loose', 'thermal_dry', 'battery'],
      anchor: 'fan', screws: [[-122, -52], [122, -52], [-122, 24], [122, 24]],
      power: { x: 0, y: 36 }, dustBox: { rx: 106, ry: 38 }, stickerPos: [-112, 34, 10]
    },
    vacuum_stick: {
      name: 'Máy hút bụi không dây WindStick', short: 'WindStick', category: 'Máy hút bụi cầm tay', emoji: '🧹',
      base: 342, unlockLevel: 9,
      css: 'linear-gradient(135deg,#ff9c5e,#b95420)', color: '#e07a45', accent: '#ffe08a',
      w: 206, h: 252, r: 30,
      slots: {
        motor: { x: 36, y: -70, w: 80, h: 52 },
        battery: { x: 36, y: -18, w: 76, h: 36 },
        pcb_chip: { x: 36, y: 24, w: 72, h: 30 },
        fan: { x: -42, y: 64, w: 86, h: 32 }
      },
      faults: ['motor_dead', 'battery', 'chip_burn', 'chip_loose', 'fan_jam'],
      anchor: 'pcb_chip', screws: [[48, -102], [86, -102], [-76, 84], [-38, 84]],
      power: { x: 68, y: -92 }, dustBox: { rx: 70, ry: 104 }, stickerPos: [70, -30, 11]
    },

    /* ================= Lv.10 — 356 → 380 xu ================= */
    graphics_tablet: {
      name: 'Bảng vẽ điện tử DrawPad', short: 'DrawPad', category: 'Bảng vẽ', emoji: '🖊️',
      base: 360, unlockLevel: 10,
      css: 'linear-gradient(135deg,#56637a,#202733)', color: '#2c3342', accent: '#7ef2c0',
      w: 270, h: 176, r: 22,
      slots: {
        battery: { x: -80, y: -40, w: 58, h: 44 },
        pcb_chip: { x: 0, y: -24, w: 92, h: 46 },
        charging: { x: 84, y: -40, w: 52, h: 44 },
        button: { x: -80, y: 34, w: 58, h: 36 }
      },
      faults: ['battery', 'chip_burn', 'chip_loose', 'charging', 'port_dirty', 'button'],
      anchor: 'pcb_chip', screws: [[-114, -62], [114, -62], [-114, 62], [114, 62]],
      power: { x: 92, y: 56 }, dustBox: { rx: 94, ry: 46 }, stickerPos: [-104, 50, 11]
    },
    walkie_talkie: {
      name: 'Bộ đàm TalkLink', short: 'TalkLink', category: 'Bộ đàm', emoji: '📻',
      base: 366, unlockLevel: 10,
      css: 'linear-gradient(135deg,#4f5b70,#1d2431)', color: '#2d3646', accent: '#ffd166',
      w: 152, h: 246, r: 30,
      slots: {
        button: { x: 0, y: -84, w: 50, h: 22 },
        speaker: { x: 0, y: -30, w: 84, h: 58 },
        pcb_chip: { x: 0, y: 34, w: 76, h: 44 },
        battery: { x: 0, y: 82, w: 66, h: 28 }
      },
      faults: ['speaker', 'chip_burn', 'chip_loose', 'button', 'battery'],
      anchor: 'speaker', screws: [[-48, -100], [48, -100], [-48, 100], [48, 100]],
      power: { x: 0, y: 106 }, dustBox: { rx: 46, ry: 94 }, stickerPos: [-42, 70, 11]
    },
    dect_phone: {
      name: 'Điện thoại bàn không dây DeskCall', short: 'DeskCall', category: 'Điện thoại bàn', emoji: '☎️',
      base: 372, unlockLevel: 10,
      css: 'linear-gradient(135deg,#ffffff,#bbc5d1)', color: '#e6e9ee', accent: '#63cfe8',
      w: 246, h: 176, r: 28,
      slots: {
        battery: { x: -68, y: -18, w: 58, h: 54 },
        contacts: { x: -68, y: 36, w: 58, h: 24 },
        screen: { x: 48, y: -42, w: 88, h: 46 },
        button: { x: 48, y: 18, w: 88, h: 46 }
      },
      faults: ['battery', 'contacts', 'loose_contacts', 'screen', 'screen_flex', 'button'],
      anchor: 'screen', screws: [[-100, -64], [100, -64], [-100, 64], [100, 64]],
      power: { x: 0, y: 60 }, dustBox: { rx: 88, ry: 46 }, stickerPos: [100, 46, 11]
    },
    gps: {
      name: 'Thiết bị định vị GPS RoadMap', short: 'RoadMap', category: 'Thiết bị GPS', emoji: '🧭',
      base: 380, unlockLevel: 10,
      css: 'linear-gradient(135deg,#455166,#1a202b)', color: '#262e3b', accent: '#63cfe8',
      w: 232, h: 164, r: 26,
      slots: {
        screen: { x: 0, y: -22, w: 140, h: 78 },
        charging: { x: -70, y: 48, w: 54, h: 24 },
        battery: { x: -4, y: 46, w: 64, h: 28 },
        button: { x: 66, y: 48, w: 54, h: 24 }
      },
      faults: ['screen', 'screen_flex', 'battery', 'charging', 'port_dirty', 'button'],
      anchor: 'screen', screws: [[-92, -58], [92, -58], [-92, 58], [92, 58]],
      power: { x: 0, y: -64 }, dustBox: { rx: 94, ry: 46 }, stickerPos: [-88, 44, 10]
    },

    /* ================= Lv.11 — 400 → 436 xu ================= */
    smart_glasses: {
      name: 'Kính thông minh SpecsOne', short: 'SpecsOne', category: 'Kính thông minh', emoji: '🕶️',
      base: 404, unlockLevel: 11,
      css: 'linear-gradient(135deg,#4c566a,#151922)', color: '#2a2f3a', accent: '#7ef2c0',
      w: 260, h: 144, r: 24,
      slots: {
        lens: { x: -48, y: -8, w: 80, h: 56 },
        battery: { x: 88, y: -20, w: 44, h: 34 },
        pcb_chip: { x: 28, y: 20, w: 70, h: 34 },
        contacts: { x: 88, y: 26, w: 42, h: 18 }
      },
      faults: ['lens', 'lens_loose', 'battery', 'chip_burn', 'chip_loose', 'contacts', 'loose_contacts'],
      anchor: 'lens', screws: [[-112, -28], [-22, -28], [22, -28], [112, -28]],
      power: { x: 0, y: -52 }, dustBox: { rx: 102, ry: 46 }, stickerPos: [-104, 34, 10]
    },
    doorbell: {
      name: 'Chuông cửa video DoorView', short: 'DoorView', category: 'Chuông cửa video', emoji: '🔔',
      base: 412, unlockLevel: 11,
      css: 'linear-gradient(135deg,#4c5568,#1c212c)', color: '#2b303c', accent: '#63cfe8',
      w: 154, h: 226, r: 44,
      slots: {
        lens: { x: 0, y: -58, w: 74, h: 58 },
        pcb_chip: { x: 0, y: -4, w: 74, h: 40 },
        button: { x: 0, y: 44, w: 56, h: 28 },
        battery: { x: 0, y: 84, w: 62, h: 26 }
      },
      faults: ['lens', 'lens_loose', 'chip_burn', 'chip_loose', 'button', 'battery'],
      anchor: 'lens', screws: [[-48, -88], [48, -88], [-48, 88], [48, 88]],
      power: { x: 0, y: 102 }, dustBox: { rx: 44, ry: 84 }, stickerPos: [-48, 74, 10]
    },
    hair_dryer: {
      name: 'Máy sấy tóc AirStyle', short: 'AirStyle', category: 'Máy sấy tóc', emoji: '💨',
      base: 420, unlockLevel: 11,
      css: 'linear-gradient(135deg,#ff9ab5,#b93e68)', color: '#e56b8f', accent: '#fff0c2',
      w: 250, h: 200, r: 44,
      slots: {
        heater: { x: 44, y: -44, w: 88, h: 50 },
        motor: { x: 24, y: 26, w: 80, h: 42 },
        battery: { x: -70, y: 28, w: 60, h: 40 },
        pcb_chip: { x: -70, y: -46, w: 64, h: 40 }
      },
      faults: ['heater_fail', 'motor_dead', 'battery', 'chip_burn', 'chip_loose'],
      anchor: 'heater', screws: [[-58, -60], [8, -60], [-42, 36], [-42, 84]],
      power: { x: 0, y: 84 }, dustBox: { rx: 92, ry: 66 }, stickerPos: [-86, 64, 10]
    },
    toothbrush: {
      name: 'Bàn chải điện SparkBrush', short: 'SparkBrush', category: 'Bàn chải điện', emoji: '🪥',
      base: 428, unlockLevel: 11,
      css: 'linear-gradient(135deg,#8bd4f5,#2f8fc2)', color: '#5bb6e8', accent: '#fff0c2',
      w: 132, h: 246, r: 46,
      slots: {
        pcb_chip: { x: 0, y: -84, w: 54, h: 32 },
        motor: { x: 0, y: -26, w: 70, h: 62 },
        battery: { x: 0, y: 50, w: 60, h: 64 },
        contacts: { x: 0, y: 96, w: 46, h: 16 }
      },
      faults: ['chip_burn', 'chip_loose', 'motor_dead', 'battery', 'contacts', 'loose_contacts'],
      anchor: 'motor', screws: [[-28, -48], [28, -48], [-28, 92], [28, 92]],
      power: { x: 0, y: 112 }, dustBox: { rx: 32, ry: 90 }, stickerPos: [0, 66, 10]
    },
    shaver: {
      name: 'Máy cạo râu điện SmoothCut', short: 'SmoothCut', category: 'Máy cạo râu', emoji: '🪒',
      base: 436, unlockLevel: 11,
      css: 'linear-gradient(135deg,#59657a,#202632)', color: '#3b4454', accent: '#7ef2c0',
      w: 184, h: 216, r: 50,
      slots: {
        motor: { x: 0, y: -24, w: 76, h: 52 },
        battery: { x: 0, y: 38, w: 72, h: 46 },
        pcb_chip: { x: 0, y: 84, w: 66, h: 26 }
      },
      faults: ['motor_dead', 'battery', 'chip_burn', 'chip_loose'],
      anchor: 'motor', screws: [[-50, -78], [50, -78], [-50, 84], [50, 84]],
      power: { x: 0, y: 72 }, dustBox: { rx: 56, ry: 74 }, stickerPos: [-44, 72, 10]
    },

    /* ================= Lv.12 — 470 → 532 xu ================= */
    blood_pressure: {
      name: 'Máy đo huyết áp CarePulse', short: 'CarePulse', category: 'Máy đo huyết áp', emoji: '🩺',
      base: 470, unlockLevel: 12,
      css: 'linear-gradient(135deg,#ffffff,#c1ccd6)', color: '#eef2f5', accent: '#e0584a',
      w: 232, h: 190, r: 30,
      slots: {
        screen: { x: -28, y: -34, w: 104, h: 62 },
        pcb_chip: { x: 58, y: -26, w: 60, h: 44 },
        battery: { x: -52, y: 48, w: 72, h: 38 },
        motor: { x: 46, y: 44, w: 74, h: 38 }
      },
      faults: ['screen', 'screen_flex', 'chip_burn', 'chip_loose', 'battery', 'motor_dead'],
      anchor: 'screen', screws: [[-96, -68], [96, -68], [-96, 68], [96, 68]],
      power: { x: 0, y: 74 }, dustBox: { rx: 84, ry: 52 }, stickerPos: [-92, 42, 11]
    },
    massager: {
      name: 'Súng massage cầm tay RelaxGun', short: 'RelaxGun', category: 'Máy massage cầm tay', emoji: '💆',
      base: 482, unlockLevel: 12,
      css: 'linear-gradient(135deg,#6c7a94,#28303f)', color: '#4c5a70', accent: '#ffd166',
      w: 244, h: 208, r: 34,
      slots: {
        motor: { x: 22, y: -56, w: 88, h: 46 },
        pcb_chip: { x: -72, y: -10, w: 64, h: 56 },
        button: { x: 68, y: 16, w: 56, h: 42 },
        battery: { x: 0, y: 18, w: 62, h: 64 }
      },
      faults: ['motor_dead', 'chip_burn', 'chip_loose', 'button', 'battery'],
      anchor: 'motor', screws: [[-82, -64], [82, -64], [-2, 72], [46, 72]],
      power: { x: 20, y: 40 }, dustBox: { rx: 86, ry: 66 }, stickerPos: [-94, 52, 11]
    },
    smart_scale: {
      name: 'Cân điện tử thông minh BodyScale', short: 'BodyScale', category: 'Cân điện tử', emoji: '⚖️',
      base: 494, unlockLevel: 12,
      css: 'linear-gradient(135deg,#3f4859,#141821)', color: '#252c39', accent: '#7ef2c0',
      w: 236, h: 190, r: 36,
      slots: {
        screen: { x: 0, y: -30, w: 96, h: 44 },
        pcb_chip: { x: 0, y: 14, w: 82, h: 40 },
        battery: { x: -54, y: 52, w: 66, h: 28 },
        contacts: { x: 48, y: 50, w: 72, h: 30 }
      },
      faults: ['screen', 'screen_flex', 'chip_burn', 'chip_loose', 'battery', 'contacts', 'loose_contacts'],
      anchor: 'screen', screws: [[-92, -64], [92, -64], [-92, 64], [92, 64]],
      power: { x: 0, y: 70 }, dustBox: { rx: 86, ry: 58 }, stickerPos: [-90, 46, 10]
    },
    cash_register: {
      name: 'Máy tính tiền POS Mate', short: 'POS Mate', category: 'Máy tính tiền', emoji: '🧾',
      base: 506, unlockLevel: 12,
      css: 'linear-gradient(135deg,#515c70,#1d222c)', color: '#2f3644', accent: '#ffd166',
      w: 224, h: 212, r: 26,
      slots: {
        screen: { x: 0, y: -48, w: 124, h: 72 },
        pcb_chip: { x: -70, y: 44, w: 56, h: 30 },
        battery: { x: 0, y: 44, w: 62, h: 30 },
        charging: { x: 68, y: 44, w: 56, h: 30 }
      },
      faults: ['screen', 'screen_flex', 'chip_burn', 'chip_loose', 'battery', 'charging', 'port_dirty'],
      anchor: 'screen', screws: [[-88, -82], [88, -82], [-88, 82], [88, 82]],
      power: { x: 0, y: 72 }, dustBox: { rx: 80, ry: 64 }, stickerPos: [-86, 64, 11]
    },
    paper_shredder: {
      name: 'Máy hủy tài liệu ShredSafe', short: 'ShredSafe', category: 'Máy hủy tài liệu', emoji: '📄',
      base: 518, unlockLevel: 12,
      css: 'linear-gradient(135deg,#576278,#1f242e)', color: '#3a4150', accent: '#ff8a6b',
      w: 210, h: 232, r: 26,
      slots: {
        motor: { x: 0, y: -56, w: 90, h: 46 },
        pcb_chip: { x: -24, y: 4, w: 78, h: 38 },
        battery: { x: -46, y: 58, w: 64, h: 34 },
        button: { x: 44, y: 58, w: 58, h: 32 }
      },
      faults: ['motor_dead', 'chip_burn', 'chip_loose', 'battery', 'button'],
      anchor: 'motor', screws: [[-78, -92], [78, -92], [-78, 92], [78, 92]],
      power: { x: 0, y: 82 }, dustBox: { rx: 64, ry: 88 }, stickerPos: [-76, 82, 11]
    },
    '3d_printer': {
      name: 'Máy in 3D MakerCube', short: 'MakerCube', category: 'Máy in 3D', emoji: '🧵',
      base: 532, unlockLevel: 12,
      css: 'linear-gradient(135deg,#4a5b74,#1a2230)', color: '#2f3a4a', accent: '#7ef2c0',
      w: 244, h: 240, r: 20,
      slots: {
        motor: { x: -52, y: -52, w: 66, h: 48 },
        thermal: { x: 52, y: -52, w: 66, h: 48 },
        pcb_chip: { x: -48, y: 26, w: 76, h: 44 },
        battery: { x: 46, y: 26, w: 66, h: 44 }
      },
      faults: ['motor_dead', 'thermal_dry', 'chip_burn', 'chip_loose', 'battery'],
      anchor: 'pcb_chip', screws: [[-94, -94], [94, -94], [-94, 94], [94, 94]],
      power: { x: 0, y: 94 }, dustBox: { rx: 90, ry: 86 }, stickerPos: [-90, 84, 11]
    }
  };

  const EXTRA_ORDER = Object.keys(EXTRA);

  /* Gộp vào danh mục chung, kiểm tra trùng id rồi sắp xếp theo cấp & giá trị tăng dần */
  EXTRA_ORDER.forEach((id) => {
    if (!GADGETS[id]) GADGETS[id] = EXTRA[id];
  });
  const merged = GADGET_ORDER.concat(EXTRA_ORDER.filter((id) => !GADGET_ORDER.includes(id)));
  merged.sort((a, b) => (GADGETS[a].unlockLevel - GADGETS[b].unlockLevel) || (GADGETS[a].base - GADGETS[b].base));
  GADGET_ORDER.length = 0;
  merged.forEach((id) => GADGET_ORDER.push(id));

  /* Khách VIP cũng ưu tiên thêm các dạng thiết bị mới phù hợp với nghề của họ */
  const VIP_EXTRA_PREFS = {
    vip_mai_anh: ['refrigerator', 'rice_cooker', 'air_fryer', 'kettle', 'blender', 'microwave', 'smart_plug', 'air_purifier'],
    vip_bao_long: ['headphones', 'soundbar', 'monitor', 'webcam', 'router', 'graphics_tablet', 'smart_glasses', 'tv'],
    vip_thu_ha: ['dv_camera', 'dashcam', 'portable_ssd', 'gps', 'smart_glasses', 'projector'],
    vip_minh_quan: ['desktop', 'monitor', 'printer', 'graphics_tablet', 'router', 'usb_hub', '3d_printer', 'projector', 'photo_frame', 'portable_ssd'],
    vip_lan_chi: ['power_bank', 'charger', 'wireless_charger', 'fitness_band', 'smart_scale', 'smart_speaker', 'toothbrush', 'hair_dryer', 'headphones']
  };
  (DATA.VIP_CLIENTS || []).forEach((client) => {
    const extra = VIP_EXTRA_PREFS[client.id] || [];
    if (!Array.isArray(client.preferredTypes)) client.preferredTypes = [];
    extra.forEach((t) => {
      if (GADGETS[t] && !client.preferredTypes.includes(t)) client.preferredTypes.push(t);
    });
  });

  DATA.EXTRA_ORDER = EXTRA_ORDER;
  DATA.CATALOG_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
})();
