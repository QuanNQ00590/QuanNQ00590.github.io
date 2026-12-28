/* Tinker Bench — dữ liệu thiết bị, linh kiện, đơn hàng, xưởng, cửa hàng và ưu đãi.
   Toàn bộ nội dung trong game là nguyên bản, không sử dụng tài sản của bên thứ ba. */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});

  /* ============================================================
     THIẾT BỊ
     ============================================================ */

  const GADGET_ORDER = [
    'phone', 'earbuds', 'controller', 'handheld', 'watch', 'speaker', 'camera', 'tablet',
    'keyboard', 'laptop', 'pro_controller', 'console', 'drone', 'vr', 'espresso', 'gpu'
  ];

  const GADGETS = {
    phone: {
      name: 'Điện thoại Nimbus X', short: 'Nimbus X', category: 'Điện thoại', emoji: '📱',
      base: 98, unlockLevel: 1,
      css: 'linear-gradient(135deg,#5da6dd,#2c5a80)', color: '#4d8fc4', accent: '#ffd166',
      w: 150, h: 244, r: 26,
      slots: {
        screen: { x: 0, y: -66, w: 110, h: 38 },
        battery: { x: 0, y: 38, w: 98, h: 78 },
        charging: { x: 0, y: 102, w: 66, h: 22 }
      },
      faults: ['battery', 'screen', 'screen_flex', 'charging', 'port_dirty'],
      screws: [[-56, -103], [56, -103], [-56, 103], [56, 103]],
      power: { x: 79, y: -38 },
      dustBox: { rx: 48, ry: 62 },
      stickerPos: [38, 86, 13]
    },
    earbuds: {
      name: 'Tai nghe Mây', short: 'Tai nghe Mây', category: 'Tai nghe', emoji: '🎧',
      base: 88, unlockLevel: 1,
      css: 'linear-gradient(135deg,#9eb4f6,#637bd2)', color: '#8ba1ec', accent: '#fff0c9',
      w: 190, h: 174, r: 44,
      slots: {
        speaker: { x: -46, y: -8, w: 62, h: 66 },
        battery: { x: 48, y: -8, w: 58, h: 66 },
        contacts: { x: 0, y: 58, w: 92, h: 22 }
      },
      faults: ['speaker', 'battery', 'contacts', 'loose_contacts'],
      screws: [[-74, -58], [74, -58], [-74, 58], [74, 58]],
      power: { x: 0, y: -52 },
      dustBox: { rx: 58, ry: 44 },
      stickerPos: [62, 46, 14]
    },
    controller: {
      name: 'Tay cầm Vui', short: 'Tay cầm Vui', category: 'Tay cầm', emoji: '🎮',
      base: 94, unlockLevel: 1,
      css: 'linear-gradient(135deg,#ff9878,#d7533a)', color: '#f47f60', accent: '#ffd166',
      w: 276, h: 158, r: 40,
      slots: {
        battery: { x: 0, y: -14, w: 74, h: 40 },
        stick: { x: -78, y: 24, w: 58, h: 48 },
        button: { x: 78, y: 24, w: 58, h: 48 }
      },
      faults: ['stick', 'button', 'battery'],
      screws: [[-108, -24], [108, -24], [-86, 44], [86, 44]],
      power: { x: 0, y: -34 },
      dustBox: { rx: 78, ry: 34 },
      stickerPos: [-104, 52, 14]
    },
    handheld: {
      name: 'Máy chơi game Pixel', short: 'Máy Pixel', category: 'Máy chơi game', emoji: '🕹️',
      base: 116, unlockLevel: 1,
      css: 'linear-gradient(135deg,#f7d26c,#d5942c)', color: '#e8b446', accent: '#23324d',
      w: 264, h: 154, r: 26,
      slots: {
        screen: { x: -52, y: -2, w: 104, h: 96 },
        battery: { x: 56, y: -20, w: 44, h: 50 },
        button: { x: 56, y: 34, w: 86, h: 30 },
        charging: { x: -58, y: 58, w: 46, h: 14 }
      },
      faults: ['screen', 'screen_flex', 'button', 'battery', 'charging', 'port_dirty'],
      screws: [[-113, -56], [113, -56], [-113, 56], [113, 56]],
      power: { x: 0, y: -64 },
      dustBox: { rx: 78, ry: 36 },
      stickerPos: [104, -50, 13]
    },
    watch: {
      name: 'Đồng hồ Lumi', short: 'Lumi', category: 'Đồng hồ thông minh', emoji: '⌚',
      base: 120, unlockLevel: 2,
      css: 'linear-gradient(135deg,#a796ff,#5f4bc7)', color: '#8672ea', accent: '#ffe08a',
      w: 150, h: 174, r: 38,
      slots: {
        screen: { x: 0, y: -22, w: 106, h: 72 },
        battery: { x: 0, y: 40, w: 84, h: 26 },
        sensor: { x: 0, y: 64, w: 58, h: 12 }
      },
      faults: ['battery', 'screen', 'screen_flex', 'sensor'],
      screws: [[-58, -65], [58, -65], [-58, 67], [58, 67]],
      power: { x: 79, y: -20 },
      dustBox: { rx: 48, ry: 54 },
      stickerPos: [46, 52, 13]
    },
    speaker: {
      name: 'Loa Sóng', short: 'Loa Sóng', category: 'Loa di động', emoji: '🔊',
      base: 122, unlockLevel: 2,
      css: 'linear-gradient(135deg,#ff9f6b,#d9674a)', color: '#f0805c', accent: '#ffe08a',
      w: 238, h: 156, r: 36,
      slots: {
        speaker: { x: 0, y: -20, w: 118, h: 66 },
        battery: { x: -40, y: 40, w: 70, h: 30 },
        contacts: { x: 54, y: 40, w: 56, h: 22 }
      },
      faults: ['speaker', 'battery', 'contacts', 'loose_contacts'],
      screws: [[-96, -52], [96, -52], [-96, 52], [96, 52]],
      power: { x: 0, y: -68 },
      dustBox: { rx: 78, ry: 38 },
      stickerPos: [-78, 38, 12]
    },
    camera: {
      name: 'Máy ảnh Lumi Snap', short: 'Lumi Snap', category: 'Máy ảnh', emoji: '📷',
      base: 138, unlockLevel: 3,
      css: 'linear-gradient(135deg,#5f9292,#2e4f54)', color: '#4d7d80', accent: '#ffd166',
      w: 232, h: 160, r: 28,
      slots: {
        lens: { x: 34, y: -2, w: 96, h: 96 },
        battery: { x: -66, y: 16, w: 42, h: 86 },
        button: { x: -66, y: -52, w: 48, h: 24 }
      },
      faults: ['lens', 'lens_loose', 'battery', 'button'],
      screws: [[-98, -55], [98, -55], [-98, 57], [98, 57]],
      power: { x: 116, y: -42 },
      dustBox: { rx: 70, ry: 40 },
      stickerPos: [-42, 52, 12]
    },
    tablet: {
      name: 'Nimbus Pad', short: 'Nimbus Pad', category: 'Máy tính bảng', emoji: '📲',
      base: 146, unlockLevel: 3,
      css: 'linear-gradient(135deg,#78b9e8,#3a6da8)', color: '#5b9fd4', accent: '#ffd166',
      w: 250, h: 180, r: 24,
      slots: {
        screen: { x: -38, y: -3, w: 118, h: 100 },
        battery: { x: 70, y: -22, w: 40, h: 68 },
        button: { x: 70, y: 34, w: 82, h: 28 },
        charging: { x: -8, y: 70, w: 62, h: 14 }
      },
      faults: ['screen', 'screen_flex', 'battery', 'button', 'charging', 'port_dirty'],
      screws: [[-106, -66], [106, -66], [-106, 66], [106, 66]],
      power: { x: 128, y: -34 },
      dustBox: { rx: 76, ry: 48 },
      stickerPos: [98, -52, 13]
    },
    keyboard: {
      name: 'Bàn phím cơ SynthKeys', short: 'SynthKeys', category: 'Bàn phím cơ', emoji: '⌨️',
      base: 152, unlockLevel: 3,
      css: 'linear-gradient(135deg,#8fa8ff,#4f63c9)', color: '#7388e8', accent: '#ffd166',
      w: 268, h: 136, r: 20,
      slots: {
        switch_bank: { x: -48, y: -10, w: 132, h: 64 },
        pcb_chip: { x: 62, y: -22, w: 64, h: 44 },
        charging: { x: 62, y: 18, w: 64, h: 20 },
        battery: { x: 62, y: 42, w: 64, h: 20 }
      },
      faults: ['switch_dead', 'chip_burn', 'chip_loose', 'charging', 'port_dirty', 'battery'],
      screws: [[-116, -50], [116, -50], [-116, 50], [116, 50]],
      power: { x: 122, y: -38 },
      dustBox: { rx: 92, ry: 42 },
      stickerPos: [-104, 44, 13]
    },
    laptop: {
      name: 'Laptop AeroBook Air', short: 'AeroBook Air', category: 'Laptop', emoji: '💻',
      base: 172, unlockLevel: 4,
      css: 'linear-gradient(135deg,#c9d6e3,#7d93ab)', color: '#a9bccf', accent: '#ffd166',
      w: 264, h: 176, r: 22,
      slots: {
        screen: { x: -52, y: -22, w: 116, h: 76 },
        battery: { x: 68, y: -28, w: 56, h: 52 },
        fan: { x: 68, y: 28, w: 56, h: 40 },
        thermal: { x: -52, y: 34, w: 116, h: 30 }
      },
      faults: ['screen', 'screen_flex', 'battery', 'fan_jam', 'thermal_dry'],
      screws: [[-114, -72], [114, -72], [-114, 72], [114, 72]],
      power: { x: 128, y: -50 },
      dustBox: { rx: 86, ry: 50 },
      stickerPos: [104, 58, 13]
    },
    pro_controller: {
      name: 'Tay cầm Vui Pro', short: 'Vui Pro', category: 'Tay cầm', emoji: '🎮',
      base: 158, unlockLevel: 4,
      css: 'linear-gradient(135deg,#5f7cff,#2d3f9e)', color: '#4f68e0', accent: '#ffd166',
      w: 276, h: 158, r: 40,
      slots: {
        stick: { x: -78, y: 22, w: 58, h: 46 },
        button: { x: 78, y: 22, w: 58, h: 46 },
        battery: { x: 0, y: -18, w: 76, h: 38 },
        charging: { x: 0, y: 42, w: 62, h: 20 }
      },
      faults: ['stick', 'button', 'battery', 'charging', 'port_dirty'],
      screws: [[-108, -24], [108, -24], [-86, 44], [86, 44]],
      power: { x: 0, y: -38 },
      dustBox: { rx: 78, ry: 34 },
      stickerPos: [-104, 52, 14]
    },
    console: {
      name: 'Máy chơi game CubeBox', short: 'CubeBox', category: 'Máy chơi game', emoji: '🕹️',
      base: 178, unlockLevel: 5,
      css: 'linear-gradient(135deg,#7be0c3,#2f9e8f)', color: '#55c4ae', accent: '#ffe08a',
      w: 236, h: 180, r: 24,
      slots: {
        fan: { x: -54, y: -34, w: 72, h: 56 },
        thermal: { x: -54, y: 26, w: 72, h: 34 },
        pcb_chip: { x: 48, y: -16, w: 76, h: 62 },
        charging: { x: 48, y: 42, w: 76, h: 22 }
      },
      faults: ['fan_jam', 'thermal_dry', 'chip_burn', 'chip_loose', 'charging', 'port_dirty'],
      screws: [[-100, -72], [100, -72], [-100, 72], [100, 72]],
      power: { x: 108, y: -64 },
      dustBox: { rx: 78, ry: 54 },
      stickerPos: [-94, 58, 13]
    },
    drone: {
      name: 'Drone Cánh Én', short: 'Cánh Én', category: 'Drone', emoji: '🚁',
      base: 185, unlockLevel: 5,
      css: 'linear-gradient(135deg,#ffd36e,#e08a3c)', color: '#f0b04e', accent: '#23324d',
      w: 246, h: 176, r: 30,
      slots: {
        motor: { x: -62, y: -34, w: 64, h: 52 },
        lens: { x: 62, y: -34, w: 64, h: 52 },
        battery: { x: -52, y: 30, w: 84, h: 36 },
        pcb_chip: { x: 54, y: 30, w: 76, h: 40 }
      },
      faults: ['motor_dead', 'lens', 'lens_loose', 'battery', 'chip_burn', 'chip_loose'],
      screws: [[-104, -66], [104, -66], [-104, 66], [104, 66]],
      power: { x: 0, y: -74 },
      dustBox: { rx: 80, ry: 48 },
      stickerPos: [96, 60, 13]
    },
    vr: {
      name: 'Kính VR HoloVisor', short: 'HoloVisor', category: 'Kính thực tế ảo', emoji: '🥽',
      base: 192, unlockLevel: 5,
      css: 'linear-gradient(135deg,#b39dff,#5a3fc0)', color: '#8f76ea', accent: '#7ef2e0',
      w: 256, h: 154, r: 38,
      slots: {
        screen: { x: -48, y: -18, w: 112, h: 62 },
        lens: { x: 62, y: -18, w: 66, h: 62 },
        sensor: { x: -54, y: 34, w: 76, h: 26 },
        battery: { x: 58, y: 34, w: 76, h: 26 }
      },
      faults: ['screen', 'screen_flex', 'lens', 'lens_loose', 'sensor', 'battery'],
      screws: [[-104, -56], [104, -56], [-104, 56], [104, 56]],
      power: { x: 0, y: -66 },
      dustBox: { rx: 82, ry: 42 },
      stickerPos: [104, -46, 13]
    },
    espresso: {
      name: 'Máy pha cà phê BrewMate', short: 'BrewMate', category: 'Máy pha cà phê', emoji: '☕',
      base: 215, unlockLevel: 6,
      css: 'linear-gradient(135deg,#c98a5e,#7a4a2e)', color: '#a86a45', accent: '#ffe0b0',
      w: 216, h: 196, r: 26,
      slots: {
        heater: { x: -42, y: -40, w: 84, h: 56 },
        sensor: { x: 48, y: -40, w: 56, h: 56 },
        pcb_chip: { x: -36, y: 28, w: 80, h: 52 },
        button: { x: 54, y: 28, w: 56, h: 52 }
      },
      faults: ['heater_fail', 'sensor', 'chip_burn', 'chip_loose', 'button'],
      screws: [[-90, -80], [90, -80], [-90, 80], [90, 80]],
      power: { x: 96, y: -74 },
      dustBox: { rx: 68, ry: 62 },
      stickerPos: [-86, 66, 13]
    },
    gpu: {
      name: 'Card đồ họa Nova V9', short: 'Nova V9', category: 'Card đồ họa', emoji: '🖥️',
      base: 245, unlockLevel: 6,
      css: 'linear-gradient(135deg,#4b5568,#1f2635)', color: '#3a4354', accent: '#7ef2c0',
      w: 272, h: 148, r: 18,
      slots: {
        fan: { x: -66, y: -14, w: 76, h: 62 },
        thermal: { x: 0, y: -14, w: 56, h: 62 },
        pcb_chip: { x: 66, y: -14, w: 76, h: 62 },
        contacts: { x: 0, y: 42, w: 150, h: 22 }
      },
      faults: ['fan_jam', 'thermal_dry', 'chip_burn', 'chip_loose', 'contacts', 'loose_contacts'],
      screws: [[-118, -58], [118, -58], [-118, 58], [118, 58]],
      power: { x: 0, y: -64 },
      dustBox: { rx: 92, ry: 42 },
      stickerPos: [-112, 54, 13]
    }
  };

  /* ============================================================
     LỖI & LINH KIỆN
     ============================================================ */

  const FAULTS = {
    battery: {
      label: 'Pin chai', emoji: '🔋', part: 'pin', fix: 'replace', slot: 'battery',
      quotes: [
        'Máy cứ tụt pin như tụt mood, sửa giúp em với!',
        'Sạc đầy từ sáng mà chưa tới trưa đã tắt ngóm rồi.',
        'Pin phồng làm bung cả nắp máy, nguy quá anh ơi!'
      ]
    },
    screen: {
      label: 'Màn hình nứt', emoji: '🖥️', part: 'man_hinh', fix: 'replace', slot: 'screen',
      quotes: [
        'Màn hình nứt như mạng nhện, chữ nào cũng nhìn thành hai.',
        'Tự nhiên màn hình chớp loạn xì ngầu, em chóng mặt quá.',
        'Rơi nhẹ một cái mà giờ chỉ thấy nửa màn hình thôi.'
      ]
    },
    screen_flex: {
      label: 'Cáp màn hình lỏng', emoji: '🔌', part: 'man_hinh', fix: 'reconnect', slot: 'screen',
      quotes: [
        'Màn hình lúc sáng lúc tắt, nghi mấy sợi cáp bên trong bị lỏng thôi.',
        'Ấn nhẹ vào viền máy thì màn hình lại hiện, buông tay ra là tắt ngóm.',
        'Hình như cáp màn hình tuột ra rồi, anh mở ra cắm lại giúp em nhé!'
      ]
    },
    charging: {
      label: 'Cổng sạc chai', emoji: '🔌', part: 'cong_sac', fix: 'replace', slot: 'charging',
      quotes: [
        'Cắm sạc cả tiếng mà máy vẫn không nhúc nhích.',
        'Đèn sạc chập chờn như đèn nhạc disco vậy đó.',
        'Đổi ba sợi cáp rồi mà vẫn không vào điện, chắc hỏng cổng sạc rồi.'
      ]
    },
    port_dirty: {
      label: 'Chân sạc lỏng', emoji: '🔌', part: 'cong_sac', fix: 'reconnect', slot: 'charging',
      quotes: [
        'Cáp nào cũng lỏng, phải giữ tay mới sạc được, mệt lắm!',
        'Phải xoay xoay đầu cáp đúng một góc thần thánh mới vào điện.',
        'Cổng sạc kêu lỏng lẻo, chắc chân tiếp xúc bị hở thôi.'
      ]
    },
    speaker: {
      label: 'Màng loa rè', emoji: '🔊', part: 'mang_loa', fix: 'replace', slot: 'speaker',
      quotes: [
        'Nghe nhạc mà loa rè như đang phi xe công nông.',
        'Tai trái mất tiếng, nghe gì cũng chỉ có một bên.',
        'Âm thanh cứ xẹt xẹt, em không dám mở to.'
      ]
    },
    contacts: {
      label: 'Tiếp điểm sạc chai', emoji: '🔌', part: 'contact_sac', fix: 'replace', slot: 'contacts',
      quotes: [
        'Hộp sạc chập chờn, đặt tai nghe vào mà không vào điện.',
        'Đèn hộp sạc nháy liên tục rồi tắt ngang.',
        'Sạc được một lúc là hộp nóng ran rồi ngắt, chắc hỏng tiếp điểm.'
      ]
    },
    loose_contacts: {
      label: 'Tiếp điểm sạc lỏng', emoji: '🔌', part: 'contact_sac', fix: 'reconnect', slot: 'contacts',
      quotes: [
        'Mỗi lần sạc phải xoay xoay cái hộp, bực mình ghê.',
        'Đặt tai nghe vào phải ấn thật mạnh mới chịu sạc.',
        'Chắc chân tiếp xúc bị lỏng thôi, anh kiểm tra giúp em với.'
      ]
    },
    stick: {
      label: 'Cần gạt trôi', emoji: '🕹️', part: 'can_gat', fix: 'replace', slot: 'stick',
      quotes: [
        'Nhân vật tự đi dạo một mình, em không điều khiển nổi.',
        'Cần gạt cứ trôi sang trái, chơi game thua liên tục.',
        'Buông tay ra rồi mà nhân vật vẫn chạy như bay.'
      ]
    },
    button: {
      label: 'Cụm nút liệt', emoji: '🎛️', part: 'cum_nut', fix: 'replace', slot: 'button',
      quotes: [
        'Bấm nút A mà nhân vật không nhảy, ức chế thật sự!',
        'Mấy nút bấm liệt gần hết, còn mỗi cần gạt dùng được.',
        'Nút nguồn phải bấm mười lần mới lên, cứu em với.'
      ]
    },
    sensor: {
      label: 'Cảm biến nhịp tim lỗi', emoji: '❤️', part: 'cam_bien', fix: 'replace', slot: 'sensor',
      quotes: [
        'Đồng hồ báo nhịp tim của em tận 220, chạy bộ có tí mà suýt ngất!',
        'Đeo cả ngày mà cảm biến không đo được nhịp tim, pin vẫn còn.',
        'Cảm biến mặt lưng chập chờn quá, anh thay giúp em nhé.'
      ]
    },
    lens: {
      label: 'Ống kính mờ', emoji: '📷', part: 'ong_kinh', fix: 'replace', slot: 'lens',
      quotes: [
        'Ảnh nào chụp ra cũng mờ như trong sương, em lau mãi không hết.',
        'Ống kính bị xước một vệt dài, chụp ngược sáng là lóa hết.',
        'Mở máy ảnh lên là ống kính kẹt cứng, không thò ra được.'
      ]
    },
    lens_loose: {
      label: 'Ống kính lỏng', emoji: '📷', part: 'ong_kinh', fix: 'reconnect', slot: 'lens',
      quotes: [
        'Đưa máy lên chụp nghe lục cục bên trong, chắc ống kính bị lỏng.',
        'Ống kính xoay xoay không ăn, chắc cáp kết nối tuột ra rồi.',
        'Lúc lấy nét được lúc không, nghi phần gắn ống kính bị hở.'
      ]
    },
    fan_jam: {
      label: 'Quạt kẹt bụi', emoji: '🌀', part: 'quat', fix: 'replace', slot: 'fan',
      quotes: [
        'Quạt kêu rè rè như xe máy nổ, mới bật máy có chút mà đã nóng ran cả người.',
        'Chỉ cần chạy vài phút là quạt đứng im, máy nóng hổi như lò than.',
        'Quạt bị kẹt cứng, em thổi bụi mãi mà cánh quạt không nhúc nhích.'
      ]
    },
    thermal_dry: {
      label: 'Keo tản nhiệt khô', emoji: '🌡️', part: 'keo_tan_nhiet', fix: 'replace', slot: 'thermal',
      quotes: [
        'Máy nóng hổi như vừa nướng bánh, chắc keo tản nhiệt khô nứt hết rồi.',
        'Chơi game được mười phút là máy tự tắt, em sờ vào nóng bỏng tay.',
        'Keo tản nhiệt bong tróc thành từng mảng, nhiệt độ cứ tăng vù vù.'
      ]
    },
    chip_burn: {
      label: 'Chíp xử lý cháy', emoji: '🔥', part: 'chip_xu_ly', fix: 'replace', slot: 'pcb_chip',
      quotes: [
        'Máy bốc mùi khét lẹt, em sợ quá rút điện ngay, chắc chíp xử lý cháy rồi.',
        'Bật nguồn lên không có tín hiệu gì, mở ra thấy chíp xử lý đen thui.',
        'Hôm qua cắm nhầm củ sạc, giờ chíp xử lý nóng ran rồi chết hẳn.'
      ]
    },
    chip_loose: {
      label: 'Chíp xử lý lỏng', emoji: '🧠', part: 'chip_xu_ly', fix: 'reconnect', slot: 'pcb_chip',
      quotes: [
        'Máy lúc chạy lúc treo, ấn nhẹ vào thân máy thì lại bình thường, lạ ghê.',
        'Cứ rung nhẹ là máy khởi động lại, nghi chân chíp xử lý bị hở.',
        'Mở máy ra thấy chíp xử lý nằm lệch một góc, chắc bị lỏng chân tiếp xúc.'
      ]
    },
    switch_dead: {
      label: 'Cụm phím liệt', emoji: '⌨️', part: 'switch_phim', fix: 'replace', slot: 'switch_bank',
      quotes: [
        'Gõ chữ "a" mà màn hình hiện cả tràng "aaaa", mấy phím này dở chứng rồi.',
        'Nửa bàn phím bấm không ăn, em phải gõ bằng một tay, mỏi muốn rụng.',
        'Phím nào cũng kêu lạch cạch mà không nhập được chữ nào, cứu em với!'
      ]
    },
    motor_dead: {
      label: 'Động cơ chết', emoji: '⚙️', part: 'dong_co', fix: 'replace', slot: 'motor',
      quotes: [
        'Drone cất cánh được nửa mét thì rơi cái bịch, một bên động cơ im re.',
        'Bật lên chỉ nghe tiếng xè xè chứ cánh quạt không quay, chắc động cơ hỏng.',
        'Bay được một lúc thì drone nghiêng hẳn sang một bên, động cơ bên đó chết ngóm.'
      ]
    },
    heater_fail: {
      label: 'Thanh nhiệt hỏng', emoji: '♨️', part: 'thanh_nhiet', fix: 'replace', slot: 'heater',
      quotes: [
        'Máy pha cà phê chạy êm ru mà nước ra lạnh ngắt, chắc thanh nhiệt hỏng rồi.',
        'Đợi cả mười phút vẫn không có giọt cà phê nào, em đói meo rồi anh ơi!',
        'Thanh nhiệt không nóng lên chút nào, máy chỉ kêu lục cục rồi thôi.'
      ]
    }
  };

  const PARTS = {
    pin: { name: 'Pin mới', short: 'Pin', icon: 'battery', color: '#3fae7a', color2: '#27865b' },
    man_hinh: { name: 'Màn hình mới', short: 'Màn hình', icon: 'screen', color: '#5a8dee', color2: '#3a68cc' },
    cong_sac: { name: 'Cụm cổng sạc', short: 'Cổng sạc', icon: 'port', color: '#e0a13a', color2: '#bc7f22' },
    can_gat: { name: 'Cần gạt mới', short: 'Cần gạt', icon: 'stick', color: '#e06d8b', color2: '#b94a68' },
    cum_nut: { name: 'Cụm nút mới', short: 'Cụm nút', icon: 'buttons', color: '#9568dd', color2: '#7247bd' },
    mang_loa: { name: 'Màng loa mới', short: 'Màng loa', icon: 'speaker', color: '#e06d8b', color2: '#b94a68' },
    contact_sac: { name: 'Tiếp điểm sạc', short: 'Tiếp điểm', icon: 'port', color: '#e0a13a', color2: '#bc7f22' },
    ong_kinh: { name: 'Ống kính mới', short: 'Ống kính', icon: 'lens', color: '#5a8dee', color2: '#3456b5' },
    cam_bien: { name: 'Cảm biến mới', short: 'Cảm biến', icon: 'heart', color: '#e05e8a', color2: '#b53e68' },
    quat: { name: 'Quạt tản nhiệt mới', short: 'Quạt tản nhiệt', icon: 'fan', color: '#3fa9a0', color2: '#267c75' },
    keo_tan_nhiet: { name: 'Keo tản nhiệt mới', short: 'Keo tản nhiệt', icon: 'thermal', color: '#7b7fe0', color2: '#5458bd' },
    chip_xu_ly: { name: 'Chíp xử lý mới', short: 'Chíp xử lý', icon: 'chip', color: '#e09a3a', color2: '#b8741f' },
    switch_phim: { name: 'Cụm switch phím mới', short: 'Cụm switch', icon: 'switch', color: '#4f9bd9', color2: '#2f6fae' },
    dong_co: { name: 'Động cơ mới', short: 'Động cơ', icon: 'motor', color: '#d96a9a', color2: '#ad4675' },
    thanh_nhiet: { name: 'Thanh nhiệt mới', short: 'Thanh nhiệt', icon: 'heater', color: '#e0674f', color2: '#b3432f' }
  };

  /* ============================================================
     TÊN, MÀU, NÂNG CẤP
     ============================================================ */

  const NAMES = [
    'Mai Anh', 'Bảo Long', 'Thu Hà', 'Minh Quân', 'Lan Chi', 'Đức Huy',
    'Ngọc Mai', 'Tuấn Kiệt', 'Hồng Nhung', 'Gia Bảo', 'Khánh Linh',
    'Trung Hiếu', 'Phương Thảo', 'Quốc Việt', 'Diệu Linh', 'Hoàng Nam'
  ];

  const AVATAR_COLORS = [
    '#ff8a65', '#4db6ac', '#7986cb', '#ba68c8', '#f06292',
    '#ffb74d', '#4fc3f7', '#81c784', '#a1887f', '#e57373'
  ];

  const UPGRADES = [
    {
      id: 'driver', name: 'Tua vít trợ lực', icon: '🔧',
      desc: 'Giảm 22% thời gian vặn và tháo ốc ở mỗi cấp.', costs: [110, 210, 340, 540, 820], accent: '#f0a93b'
    },
    {
      id: 'brush', name: 'Cọ tĩnh điện', icon: '🧹',
      desc: 'Cọ nhanh hơn và phủ rộng hơn 28% ở mỗi cấp.', costs: [95, 190, 320, 500, 760], accent: '#4aa8a0'
    },
    {
      id: 'lamp', name: 'Đèn soi lỗi', icon: '🔎',
      desc: 'Thêm 15% tiền công và tăng tiền bo ở mỗi cấp.', costs: [130, 260, 460, 720], accent: '#7d7ae8'
    }
  ];

  /* ============================================================
     XƯỞNG: THẢM & TRANG TRÍ
     ============================================================ */

  const THEMES = [
    {
      id: 'teal', name: 'Xanh Mint', desc: 'Thảm chống tĩnh điện mặc định của xưởng.', currency: 'coins', price: 0,
      bg: '#2e6865', inner: '#3b7e78', edge: '#1c4745', stitch: 'rgba(250,226,176,.42)', grid: 'rgba(255,255,255,.055)', label: 'rgba(255,240,210,.5)'
    },
    {
      id: 'wood', name: 'Gỗ Ấm', desc: 'Tông gỗ sồi ấm áp, mộc mạc như xưởng thủ công.', currency: 'coins', price: 150,
      bg: '#c39562', inner: '#d6ab77', edge: '#7a502d', stitch: 'rgba(255,247,222,.55)', grid: 'rgba(90,60,30,.08)', label: 'rgba(86,52,24,.6)'
    },
    {
      id: 'lab', name: 'Lab Sạch', desc: 'Phòng thí nghiệm sáng sủa, đường kẻ kỹ thuật sắc nét.', currency: 'coins', price: 220,
      bg: '#dbe6ed', inner: '#eef4f7', edge: '#8ba3b3', stitch: 'rgba(48,118,150,.38)', grid: 'rgba(48,118,150,.09)', label: 'rgba(42,84,108,.6)'
    },
    {
      id: 'cyber', name: 'Cyber Đêm', desc: 'Thảm tím neon cho những ca sửa chữa xuyên màn đêm.', currency: 'coins', price: 300,
      bg: '#241f4b', inner: '#312b63', edge: '#8b6cff', stitch: 'rgba(130,235,255,.42)', grid: 'rgba(130,235,255,.08)', label: 'rgba(196,228,255,.6)'
    },
    {
      id: 'aurora', name: 'Cực Quang', desc: 'Sắc xanh cực quang độc quyền trong Gói Khởi Nghiệp.', currency: 'gems', price: 0, gemPrice: 60,
      bg: '#1e445e', inner: '#2a5e7e', edge: '#9df0d0', stitch: 'rgba(176,255,228,.48)', grid: 'rgba(176,255,228,.08)', label: 'rgba(210,255,240,.62)'
    },
    {
      id: 'sakura', name: 'Anh Đào', desc: 'Hồng dịu ngọt, mua bằng ngọc để xưởng thêm phần nổi bật.', currency: 'gems', price: 0, gemPrice: 60,
      bg: '#c56f8a', inner: '#db8fa8', edge: '#8c3d58', stitch: 'rgba(255,240,232,.52)', grid: 'rgba(255,255,255,.09)', label: 'rgba(255,242,238,.72)'
    }
  ];

  const DECOR = [
    { id: 'lamp', name: 'Đèn bàn ấm', price: 140, icon: '💡', desc: 'Đèn bàn cổ điển tỏa ánh sáng vàng dịu lên góc trái bàn sửa chữa.' },
    { id: 'plant', name: 'Chậu cây xanh', price: 160, icon: '🌿', desc: 'Chậu cây mọng nước xinh xắn đặt cạnh thảm sửa chữa.' },
    { id: 'fishtank', name: 'Bể cá mini', price: 280, icon: '🐠', desc: 'Bể thủy sinh nhỏ với ba chú cá bơi lượn ở góc phải.' },
    { id: 'arcade', name: 'Máy arcade mini', price: 420, icon: '🕹️', desc: 'Tủ game retro phát sáng, góp vui cho góc xưởng.' }
  ];

  /* ============================================================
     IAP / IAA CATALOG (giá tham chiếu VND, đã gồm thuế)
     ============================================================ */

  const IAP_PRODUCTS = [
    {
      id: 'gems_80', type: 'consumable', name: 'Túi 80 ngọc', icon: '💎', gems: 80, price: 25000, priceLabel: '25.000đ',
      desc: '80 ngọc để đổi xu hoặc mở khóa thảm cao cấp.', tag: ''
    },
    {
      id: 'gems_400', type: 'consumable', name: 'Rương 400 ngọc', icon: '💎', gems: 400, price: 99000, priceLabel: '99.000đ',
      desc: '400 ngọc — tiện cho việc mua sắm dài hơi.', tag: 'Phổ biến'
    },
    {
      id: 'gems_1200', type: 'consumable', name: 'Kho 1.200 ngọc', icon: '💎', gems: 1200, price: 249000, priceLabel: '249.000đ',
      desc: '1.200 ngọc, tiết kiệm hơn mua lẻ.', tag: 'Tiết kiệm 17%'
    },
    {
      id: 'gems_3000', type: 'consumable', name: 'Két 3.000 ngọc', icon: '💎', gems: 3000, price: 599000, priceLabel: '599.000đ',
      desc: '3.000 ngọc cho thợ sửa chữa đại gia.', tag: 'Giá tốt nhất'
    },
    {
      id: 'starter_pack', type: 'nonconsumable', name: 'Gói Khởi Nghiệp', icon: '🎁', gems: 80, coins: 400, theme: 'aurora', price: 49000, priceLabel: '49.000đ',
      desc: 'Mua một lần: 80 ngọc + 400 xu + thảm Cực Quang độc quyền.', tag: 'Một lần · Ưu đãi nhất'
    },
    {
      id: 'remove_ads', type: 'nonconsumable', name: 'Bỏ quảng cáo chèn', icon: '🚫', price: 129000, priceLabel: '129.000đ',
      desc: 'Tắt hoàn toàn quảng cáo chèn giữa các đơn. Quảng cáo có thưởng vẫn tùy chọn.', tag: 'Một lần'
    },
    {
      id: 'workshop_pass', type: 'pass', name: 'Thẻ Thợ Cả 30 ngày', icon: '🎫', price: 129000, priceLabel: '129.000đ',
      desc: 'Cộng thêm 30 ngày (có thể gia hạn). Mỗi ngày nhận 25 ngọc + 150 xu.', tag: '30 ngày'
    }
  ];

  const GEM_EXCHANGE = [
    { id: 'coins_600', gems: 50, coins: 600 },
    { id: 'coins_1600', gems: 120, coins: 1600 },
    { id: 'coins_4500', gems: 300, coins: 4500 }
  ];

  const PASS_DAILY_GEMS = 25;
  const PASS_DAILY_COINS = 150;
  const PASS_DURATION_DAYS = 30;
  const FREE_COIN_REWARD = 40;
  const FREE_COIN_DAILY_LIMIT = 5;

  const RARE_VARIANTS = ['Bản Hoàng Hôn', 'Bản Cực Quang', 'Bản Sao Băng', 'Bản Hổ Phách'];
  const EPIC_VARIANTS = ['Bản Huyền Thoại', 'Bản Ánh Trăng', 'Bản Khởi Nguyên'];
  const PAINT_COLORS = [
    { id: 'coral', name: 'San Hô', hex: '#f0694f' },
    { id: 'cobalt', name: 'Cobalt', hex: '#3f6fd8' },
    { id: 'mint', name: 'Bạc Hà', hex: '#38a88c' },
    { id: 'violet', name: 'Tử Đằng', hex: '#7656d6' },
    { id: 'gold', name: 'Vàng Nắng', hex: '#e3a23b' },
    { id: 'rose', name: 'Hồng Đào', hex: '#d95f8a' },
    { id: 'graphite', name: 'Than Chì', hex: '#3c4657' },
    { id: 'cream', name: 'Kem Sữa', hex: '#d8c7a8' }
  ];
  const PAINT_FINISHES = [
    { id: 'matte', name: 'Nhám', bonus: 0, desc: 'Tự nhiên, không thêm giá' },
    { id: 'glossy', name: 'Bóng', bonus: 0.08, desc: '+8% giá bán' },
    { id: 'metallic', name: 'Kim loại', bonus: 0.15, desc: '+15% giá bán' }
  ];
  const PAINT_STICKERS = [
    { id: 'none', name: 'Không tem', bonus: 0, icon: '—' },
    { id: 'bolt', name: 'Tia sét', bonus: 0.05, icon: '⚡' },
    { id: 'star', name: 'Ngôi sao', bonus: 0.05, icon: '⭐' },
    { id: 'heart', name: 'Trái tim', bonus: 0.05, icon: '❤️' }
  ];

  const DAILY_REWARD = 150;

  /* ============================================================
     V3.0 — GIỮ CHÂN NGƯỜI CHƠI D7–D30
     ============================================================ */

  const WORKSHOP_TIERS = [
    {
      id: 'home', name: 'Xưởng Tại Nhà', icon: '🏠', accent: '#4aa8a0',
      desc: 'Góc sửa chữa ấm cúng ngay tại nhà, đủ chỗ cho 3 đơn cùng lúc.',
      unlockLevel: 1, price: 0, orderSlots: 3, payoutBonus: 0
    },
    {
      id: 'street', name: 'Xưởng Mặt Phố', icon: '🏪', accent: '#f0a93b',
      desc: 'Mặt bằng sáng sủa ngay phố chính, nhận thêm 1 đơn và cộng 12% tiền công.',
      unlockLevel: 3, price: 1200, orderSlots: 4, payoutBonus: 0.12
    },
    {
      id: 'hitech', name: 'Xưởng Công Nghệ Cao', icon: '🏙️', accent: '#7d7ae8',
      desc: 'Phòng lab hiện đại bậc nhất, nhận tối đa 5 đơn và cộng 25% tiền công.',
      unlockLevel: 5, price: 3200, orderSlots: 5, payoutBonus: 0.25
    }
  ];

  const VIP_CLIENTS = [
    {
      id: 'vip_mai_anh', name: 'Chị Mai Anh', title: 'Chủ quán cà phê Góc Nhỏ', emoji: '☕', color: '#d98a5f',
      preferredTypes: ['espresso', 'speaker', 'tablet'], payoutMult: 1.35,
      story: 'Quán cà phê nhỏ đầu ngõ là nơi mọi thiết bị đều mang dấu ấn bàn tay bạn.',
      quote: 'Quán mình đông khách lắm, máy pha với dàn loa phải chạy thật êm mới kịp phục vụ mọi người!'
    },
    {
      id: 'vip_bao_long', name: 'Anh Bảo Long', title: 'Streamer game Long Chơi Game', emoji: '🎮', color: '#5f7cff',
      preferredTypes: ['console', 'pro_controller', 'gpu', 'keyboard'], payoutMult: 1.35,
      story: 'Mỗi tối anh phát trực tiếp cùng khán giả, chỉ cần thiết bị giật lag là cả buổi livestream đổ bể.',
      quote: 'Tối nay mình có buổi phát trực tiếp quan trọng, sửa gấp giúp mình nhé!'
    },
    {
      id: 'vip_thu_ha', name: 'Cô Thu Hà', title: 'Nhiếp ảnh gia du lịch', emoji: '📷', color: '#4d7d80',
      preferredTypes: ['drone', 'camera', 'laptop', 'vr'], payoutMult: 1.35,
      story: 'Cô rong ruổi khắp nơi để ghi lại những khoảnh khắc đẹp, hành trang lúc nào cũng có máy ảnh, drone và chiếc laptop.',
      quote: 'Chuyến đi sáng mai không thể hoãn, cô nhờ cháu cứu mấy món đồ nghề này với!'
    },
    {
      id: 'vip_minh_quan', name: 'Chú Minh Quân', title: 'Kiến trúc sư văn phòng', emoji: '📐', color: '#4f9bd9',
      preferredTypes: ['laptop', 'keyboard', 'tablet', 'phone'], payoutMult: 1.35,
      story: 'Chú làm việc cả ngày bên bản vẽ điện tử, chỉ cần bàn phím hay màn hình trục trặc là tiến độ cả tuần bị ảnh hưởng.',
      quote: 'Bản vẽ mai phải nộp cho khách rồi, cháu sửa giúp chú thật nhanh nhé!'
    },
    {
      id: 'vip_lan_chi', name: 'Bạn Lan Chi', title: 'Sinh viên công nghệ, reviewer nhỏ tuổi', emoji: '🎧', color: '#b06fe0',
      preferredTypes: ['vr', 'handheld', 'earbuds', 'watch'], payoutMult: 1.35,
      story: 'Lan Chi mê khám phá mọi thiết bị mới và luôn mang theo tai nghe, đồng hồ thông minh bên mình.',
      quote: 'Mình vừa mượn được mấy món đồ công nghệ hay lắm, phải sửa cho ngon để còn quay video review nữa!'
    }
  ];

  const LOGIN_CALENDAR = [
    { day: 1, coins: 60, gems: 1, icon: '🪙', label: 'Khởi động ngày mới', special: false },
    { day: 2, coins: 80, gems: 1, icon: '🪙', label: 'Thêm chút may mắn', special: false },
    { day: 3, coins: 100, gems: 2, icon: '💎', label: 'Ngọc đầu tuần', special: false },
    { day: 4, coins: 120, gems: 2, icon: '💎', label: 'Chăm chỉ quá ta', special: false },
    { day: 5, coins: 160, gems: 3, icon: '💎', label: 'Gần tới đích rồi', special: false },
    { day: 6, coins: 200, gems: 5, icon: '💎', label: 'Mai là ngày đặc biệt!', special: false },
    { day: 7, coins: 320, gems: 15, icon: '🎁', label: 'Rương quà đặc biệt', special: true }
  ];

  const STREAK_MILESTONES = [
    { days: 7, coins: 200, gems: 5, icon: '🔥', label: 'Chuỗi 7 ngày', desc: 'Một tuần chuyên cần, nhận ngay túi quà tiếp sức.' },
    { days: 14, coins: 450, gems: 12, icon: '🔥', label: 'Chuỗi 14 ngày', desc: 'Nửa tháng bền bỉ, phần thưởng ngọt hơn hẳn.' },
    { days: 30, coins: 1000, gems: 30, icon: '🏆', label: 'Chuỗi 30 ngày', desc: 'Trọn một tháng gắn bó với xưởng, rinh rương quà lớn.' }
  ];

  const DAILY_QUEST_TEMPLATES = [
    { id: 'daily_jobs_3', title: 'Thợ chăm chỉ', desc: 'Hoàn thành 3 đơn sửa chữa bất kỳ.', metric: 'jobs_done', target: 3, icon: '🛠️', reward: { coins: 120, gems: 0 } },
    { id: 'daily_jobs_5', title: 'Tay nghề vững vàng', desc: 'Hoàn thành 5 đơn sửa chữa bất kỳ.', metric: 'jobs_done', target: 5, icon: '💪', reward: { coins: 200, gems: 2 } },
    { id: 'daily_perfect_2', title: 'Không một lỗi sai', desc: 'Hoàn thành 2 đơn với số lỗi thao tác bằng 0.', metric: 'perfect_jobs', target: 2, icon: '✨', reward: { coins: 150, gems: 2 } },
    { id: 'daily_replace_4', title: 'Thay linh kiện chuẩn', desc: 'Thay thế đúng 4 linh kiện hỏng.', metric: 'parts_replaced', target: 4, icon: '🔩', reward: { coins: 130, gems: 0 } },
    { id: 'daily_reconnect_2', title: 'Cắm lại thật khéo', desc: 'Xử lý 2 lỗi lỏng bằng cách cắm lại kết nối.', metric: 'reconnects', target: 2, icon: '🔌', reward: { coins: 110, gems: 0 } },
    { id: 'daily_earn_500', title: 'Hôm nay có lãi', desc: 'Kiếm 500 xu từ tiền công sửa chữa.', metric: 'coins_earned', target: 500, icon: '🪙', reward: { coins: 100, gems: 1 } },
    { id: 'daily_speed_1', title: 'Thợ nhanh tay', desc: 'Hoàn thành 1 đơn trong chế độ Thần tốc.', metric: 'speed_jobs', target: 1, icon: '⚡', reward: { coins: 140, gems: 1 } },
    { id: 'daily_market_1', title: 'Mua bán khéo léo', desc: 'Sửa xong và bán 1 máy từ chợ đồ cũ.', metric: 'market_flips', target: 1, icon: '🏷️', reward: { coins: 120, gems: 0 } }
  ];

  const WEEKLY_CONTRACT_TEMPLATES = [
    { id: 'weekly_jobs_20', title: 'Trụ cột của xưởng', desc: 'Hoàn thành 20 đơn sửa chữa trong tuần.', metric: 'jobs_done', target: 20, icon: '📋', reward: { coins: 900, gems: 12 } },
    { id: 'weekly_perfect_8', title: 'Bàn tay vàng', desc: 'Hoàn thành 8 đơn hoàn hảo không lỗi thao tác.', metric: 'perfect_jobs', target: 8, icon: '🏅', reward: { coins: 1100, gems: 15 } },
    { id: 'weekly_earn_4000', title: 'Tuần bội thu', desc: 'Kiếm 4.000 xu từ tiền công và tiền bo.', metric: 'coins_earned', target: 4000, icon: '💰', reward: { coins: 1200, gems: 15 } },
    { id: 'weekly_vip_3', title: 'Khách quen tin tưởng', desc: 'Hoàn thành 3 đơn đặt riêng của khách VIP.', metric: 'vip_jobs', target: 3, icon: '⭐', reward: { coins: 1300, gems: 20 } }
  ];

  const ACHIEVEMENTS = [
    { id: 'ach_d1', day: 1, title: 'Khởi đầu rạng rỡ', desc: 'Đăng nhập ngày đầu tiên và mở xưởng Tinker Bench.', icon: '🌱', metric: 'days_active', target: 1, reward: { coins: 50, gems: 1 } },
    { id: 'ach_d2', day: 2, title: 'Thợ mới chăm chỉ', desc: 'Quay lại xưởng ngày thứ hai liên tiếp.', icon: '🔧', metric: 'days_active', target: 2, reward: { coins: 60, gems: 1 } },
    { id: 'ach_d3', day: 3, title: 'Ba ngày không nghỉ', desc: 'Duy trì chuỗi 3 ngày ghé thăm xưởng.', icon: '🔥', metric: 'days_active', target: 3, reward: { coins: 80, gems: 2 } },
    { id: 'ach_d5', day: 5, title: 'Tay nghề vào guồng', desc: 'Gắn bó với xưởng trọn 5 ngày.', icon: '🛠️', metric: 'days_active', target: 5, reward: { coins: 120, gems: 3 } },
    { id: 'ach_d7', day: 7, title: 'Tuần lễ vàng', desc: 'Hoàn thành trọn vẹn 7 ngày đầu tiên.', icon: '🏅', metric: 'days_active', target: 7, reward: { coins: 200, gems: 5 } },
    { id: 'ach_d9', day: 9, title: 'Chín ngày bền bỉ', desc: 'Chín ngày liên tiếp chưa từng bỏ xưởng.', icon: '💪', metric: 'days_active', target: 9, reward: { coins: 240, gems: 6 } },
    { id: 'ach_d11', day: 11, title: 'Mười một ngày vững tay', desc: 'Chuỗi 11 ngày gắn bó với bàn sửa chữa.', icon: '⚙️', metric: 'days_active', target: 11, reward: { coins: 280, gems: 7 } },
    { id: 'ach_d13', day: 13, title: 'Mười ba ngày may mắn', desc: 'Mười ba ngày đều đặn, may mắn gõ cửa xưởng.', icon: '🍀', metric: 'days_active', target: 13, reward: { coins: 320, gems: 8 } },
    { id: 'ach_d15', day: 15, title: 'Nửa tháng vàng son', desc: 'Cán mốc 15 ngày chăm chỉ bên xưởng.', icon: '🌙', metric: 'days_active', target: 15, reward: { coins: 400, gems: 10 } },
    { id: 'ach_d17', day: 17, title: 'Mười bảy ngày thăng hoa', desc: 'Mười bảy ngày liên tiếp, tay nghề ngày càng cứng.', icon: '🚀', metric: 'days_active', target: 17, reward: { coins: 450, gems: 11 } },
    { id: 'ach_d19', day: 19, title: 'Mười chín ngày kiên trì', desc: 'Chuỗi 19 ngày không gián đoạn.', icon: '🧭', metric: 'days_active', target: 19, reward: { coins: 500, gems: 12 } },
    { id: 'ach_d21', day: 21, title: 'Ba tuần rực rỡ', desc: 'Trọn 21 ngày đồng hành cùng xưởng.', icon: '🌟', metric: 'days_active', target: 21, reward: { coins: 560, gems: 14 } },
    { id: 'ach_d23', day: 23, title: 'Hai mươi ba ngày bứt phá', desc: 'Hai mươi ba ngày đều tay, khách quen nườm nượp kéo tới.', icon: '📈', metric: 'days_active', target: 23, reward: { coins: 620, gems: 15 } },
    { id: 'ach_d25', day: 25, title: 'Hai mươi lăm ngày tỏa sáng', desc: 'Cán mốc 25 ngày với chuỗi ngày không đứt đoạn.', icon: '💎', metric: 'days_active', target: 25, reward: { coins: 700, gems: 17 } },
    { id: 'ach_d27', day: 27, title: 'Hai mươi bảy ngày bản lĩnh', desc: 'Chỉ còn ba ngày nữa là trọn vẹn một tháng!', icon: '🏔️', metric: 'days_active', target: 27, reward: { coins: 800, gems: 19 } },
    { id: 'ach_d28', day: 28, title: 'Bốn tuần trọn vẹn', desc: 'Bốn tuần liên tiếp chưa bỏ lỡ ngày nào.', icon: '🗓️', metric: 'days_active', target: 28, reward: { coins: 850, gems: 20 } },
    { id: 'ach_d29', day: 29, title: 'Hai mươi chín ngày chờ đợi', desc: 'Một ngày nữa thôi là chạm tới cột mốc huyền thoại.', icon: '⏳', metric: 'days_active', target: 29, reward: { coins: 900, gems: 22 } },
    { id: 'ach_d30', day: 30, title: 'Ba mươi ngày huyền thoại', desc: 'Trọn 30 ngày gắn bó với Tinker Bench, xứng danh thợ cả!', icon: '👑', metric: 'days_active', target: 30, reward: { coins: 1200, gems: 30 } }
  ];

  const MASTERY_TIERS = [
    { id: 'bronze', name: 'Đồng', icon: '🥉', color: '#cd7f32', minJobs: 3, jobs: 3, bonus: 0.05, desc: 'Thợ Đồng: sửa xong 3 đơn cùng loại để nhận thêm 5% tiền công.' },
    { id: 'silver', name: 'Bạc', icon: '🥈', color: '#c0c7d1', minJobs: 10, jobs: 10, bonus: 0.10, desc: 'Thợ Bạc: sửa xong 10 đơn cùng loại để nhận thêm 10% tiền công.' },
    { id: 'gold', name: 'Vàng', icon: '🥇', color: '#ffd166', minJobs: 25, jobs: 25, bonus: 0.15, desc: 'Thợ Vàng: sửa xong 25 đơn cùng loại để nhận thêm 15% tiền công.' }
  ];

  /* ============================================================
     TIỆN ÍCH SINH DỮ LIỆU
     ============================================================ */

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function initials(name) {
    const parts = String(name).trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getUnlockedTypes(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    const list = GADGET_ORDER.filter((t) => GADGETS[t].unlockLevel <= lv);
    return list.length ? list : ['phone'];
  }

  function unlockedAt(level) {
    return GADGET_ORDER.filter((t) => GADGETS[t].unlockLevel === level);
  }

  function faultFix(fid) {
    return FAULTS[fid] ? FAULTS[fid].fix : 'replace';
  }

  function faultSlotKey(gadgetType, fid) {
    const g = GADGETS[gadgetType];
    const f = FAULTS[fid];
    if (!g || !f) return null;
    const key = f.slot;
    return g.slots[key] ? key : null;
  }

  /**
   * Chọn danh sách lỗi cho một máy: không trùng slot, ưu tiên đa dạng kiểu lỗi.
   */
  function pickFaults(type, count, preferReconnect) {
    const g = GADGETS[type];
    const want = Math.max(1, Math.min(count || 1, 3));
    const pool = shuffle(g.faults.filter((fid) => faultSlotKey(type, fid)));
    const picked = [];
    const usedSlots = new Set();

    // Thỉnh thoảng ưu tiên một lỗi "cáp lỏng" để đa dạng cách sửa
    if (preferReconnect && Math.random() < 0.38) {
      const recon = shuffle(pool.filter((fid) => FAULTS[fid].fix === 'reconnect'));
      if (recon.length) {
        picked.push(recon[0]);
        usedSlots.add(FAULTS[recon[0]].slot);
      }
    }
    for (const fid of pool) {
      if (picked.length >= want) break;
      const slot = FAULTS[fid].slot;
      if (usedSlots.has(slot)) continue;
      picked.push(fid);
      usedSlots.add(slot);
    }
    return picked;
  }

  function rewardFor(type, level) {
    const g = GADGETS[type];
    const lv = Math.max(1, Number(level) || 1);
    return Math.max(70, Math.round((g.base + (lv - 1) * 4 + randInt(-6, 10)) / 5) * 5);
  }

  function makeOrder(level, avoidType) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    let types = getUnlockedTypes(lv);
    if (avoidType) {
      const others = types.filter((t) => t !== avoidType);
      if (others.length && Math.random() < 0.75) types = others;
    }
    const type = pick(types);
    const g = GADGETS[type];
    const faults = pickFaults(type, 1, true);
    return {
      id: uid('ord'),
      type,
      faults,
      name: pick(NAMES),
      avColor: pick(AVATAR_COLORS),
      quote: pick(FAULTS[faults[0]].quotes),
      reward: rewardFor(type, lv),
      createdAt: Date.now()
    };
  }

  function makeVipOrder(level, avoidType) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    const unlocked = getUnlockedTypes(lv);
    const eligible = VIP_CLIENTS.filter((c) => c.preferredTypes.some((t) => unlocked.includes(t)));
    const client = pick(eligible.length ? eligible : VIP_CLIENTS);
    let types = client.preferredTypes.filter((t) => unlocked.includes(t));
    if (!types.length) types = unlocked.slice();
    if (avoidType) {
      const others = types.filter((t) => t !== avoidType);
      if (others.length && Math.random() < 0.75) types = others;
    }
    const type = pick(types);
    const faults = pickFaults(type, 1, true);
    const baseReward = rewardFor(type, lv);
    const reward = Math.max(70, Math.round((baseReward * client.payoutMult) / 5) * 5);
    return {
      id: uid('vip'),
      vip: true,
      clientId: client.id,
      clientName: client.name,
      clientTitle: client.title,
      clientEmoji: client.emoji,
      clientColor: client.color,
      client,
      payoutMult: client.payoutMult,
      type,
      faults,
      name: client.name,
      avColor: client.color,
      quote: pick(FAULTS[faults[0]].quotes),
      reward,
      createdAt: Date.now()
    };
  }

  function makeMarketOffer(level, avoidType) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    let types = getUnlockedTypes(lv);
    if (avoidType) {
      const others = types.filter((t) => t !== avoidType);
      if (others.length && Math.random() < 0.6) types = others;
    }
    const type = pick(types);
    const rare = Math.random() < 0.22;
    const faults = pickFaults(type, rare ? 2 : 1, true);
    const price = (rare ? randInt(68, 92) : randInt(34, 54)) + Math.max(0, lv - 1) * 3;
    const multiplier = rare ? 2.8 : 1.85;
    const sale = Math.max(price + 15, Math.round((price * multiplier) / 5) * 5);
    const variant = rare ? pick(RARE_VARIANTS) : '';
    return { id: uid('mkt'), type, faults, rare, price, sale, variant };
  }

  function makeShowcaseItem(type, rarity, dateLabel, note, paint) {
    const g = GADGETS[type];
    const variant = rarity === 'epic' ? pick(EPIC_VARIANTS) : pick(RARE_VARIANTS);
    return {
      uid: uid('col'),
      type,
      rarity,
      title: g.short + ' — ' + variant,
      variant,
      note: note || '',
      date: dateLabel || '',
      emoji: g.emoji,
      paint: paint || null
    };
  }

  TB.DATA = {
    GADGET_ORDER, GADGETS, FAULTS, PARTS, NAMES, AVATAR_COLORS, UPGRADES,
    THEMES, DECOR, IAP_PRODUCTS, GEM_EXCHANGE, PAINT_COLORS, PAINT_FINISHES, PAINT_STICKERS,
    PASS_DAILY_GEMS, PASS_DAILY_COINS, PASS_DURATION_DAYS, FREE_COIN_REWARD, FREE_COIN_DAILY_LIMIT,
    RARE_VARIANTS, EPIC_VARIANTS, DAILY_REWARD,
    WORKSHOP_TIERS, VIP_CLIENTS, LOGIN_CALENDAR, STREAK_MILESTONES,
    DAILY_QUEST_TEMPLATES, WEEKLY_CONTRACT_TEMPLATES, ACHIEVEMENTS, MASTERY_TIERS,
    pick, randInt, uid, shuffle, initials, getUnlockedTypes, unlockedAt,
    faultFix, faultSlotKey, pickFaults, rewardFor, makeOrder, makeVipOrder, makeMarketOffer, makeShowcaseItem
  };
})();
