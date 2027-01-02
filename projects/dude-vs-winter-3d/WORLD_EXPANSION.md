# Winter Survival 3D — Frostwilds · Gói mở rộng thế giới & nghề xương (Single-player Content Pack)

> Tài liệu này ghi lại **kế hoạch chuyên sâu** và **kết quả triển khai** của lần tối ưu nội dung single-player: mở rộng thế giới, khai thác toàn bộ dàn model động vật có sẵn (sói, hươu, thỏ, cáo, lợn rừng, gấu cùng các biến thể), bổ sung nghề chế tác vũ khí từ xương, hệ thống địa danh – bản đồ – nhật ký để kéo dài phiên chơi 30–45+ phút.
> Co-op vẫn được giữ nguyên trong mã nguồn nhưng **không** nằm trong phạm vi gói này (ưu tiên single-player).

## 1. Mục tiêu & nguyên tắc thiết kế

| Mục tiêu | Cách hiện thực |
| --- | --- |
| Cảm giác "đang ở trong một thế giới" | Bán kính thế giới 460 m → **760 m** (đường kính 920 m → **1.520 m**), thêm 2 vùng đất mới (Bonefields, Aurora Glacier) với địa hình, màu tuyết, sương & ánh sáng riêng; 17 địa danh thủ công; bản đồ thế giới có **sương mù khám phá (fog of war)**. |
| Không "đi một lúc là hết" | 5 vòng đai cảnh quan khác nhau, 17 điểm tham quan, 5 suối nước nóng, 5 trại bỏ hoang, 1 hang sói, 1 nghĩa địa xương khổng lồ, 1 tháp cực quang; mục tiêu khám phá 50% bản đồ cho thành tựu. |
| Tận dụng model có sẵn | 20 model động vật (wolf / wolf_black / wolf_white, bear / bear_dark / bear_hero, boar / boar_red, fox / fox_arctic / fox_ember, deer_stag / stag_alt / doe / calf / deer_frost, rabbit / rabbit_arctic / rabbit_brown) được gán lại thành 5 loài **elite/quý hiếm** mới + 6 loài cơ bản, có hành vi & loot riêng. |
| Nghề xương (Bonecraft) | 3 tài nguyên mới (bone, antler, fang) rơi từ thú; **6 vũ khí xương** có lối chơi khác nhau (cận chiến, tầm xa, quét diện rộng, hút máu, choáng) + **Bone Totem** bảo vệ trại; đổi vũ khí ngay trong xưởng, có model 3D cầm tay. |
| Cuốn hút, có mục tiêu rõ | **Nhật ký sinh tồn (Journal) 17 nhiệm vụ nối tiếp** có thưởng tài nguyên, bám sát tiến trình: săn thú → chế Gậy Xương → dựng Totem → khám phá → Cung/Giáo → trại → suối nóng → giải cứu bạn → Golem → elite → vũ khí bậc cao → Mảnh sao → Nghĩa địa xương → Tháp Cực Quang → Búa Gấu → Hải đăng Mặt Trời → Quân Vương Băng. |
| Phiên chơi 30–45+ phút | Một ngày = 95 s ngày + 65 s đêm (160 s). Full Winter 30 ngày ≈ 80 phút; Expedition 10 ngày ≈ 27 phút; để hoàn tất 17 nhiệm vụ + khám phá các vùng ngoài cần khoảng 30–45 phút chơi liên tục. |

## 2. Thế giới mở rộng: 5 vòng đai

| Vùng | Bán kính | Lạnh | Đặc trưng |
| --- | --- | --- | --- |
| 1 · Camp Clearing | 0–148 m | ×1.0 | Trại khởi đầu, hồ câu, suối ấm áp, đàn thú nhỏ quanh trại. |
| 2 · Frozen Pines | 148–304 m | ×1.55 | Rừng thông, mạch Sắt, Mitts/Bran/Lyra, đàn hươu – cáo – heo rừng. |
| 3 · Frostpeak Ruins | 304–470 m | ×2.2 | Phế tích, Đền Thái Dương, tinh thể băng, Golem từ Ngày 13, Hươu Băng & Cáo Than Hồng. |
| 4 · Bonefields | 470–620 m | ×2.6 | Đất xương xám teal, xương sườn voi ma mút khổng lồ, Gấu Hang, Lợn Rừng Da Sắt, suối nước nóng. |
| 5 · Aurora Glacier | 620–760 m | ×3.0 | Sông băng tím, Tháp Cực Quang, Golem & bầy sói đầu đàn, phần thưởng cuối. |

- Mặt đất tăng kích thước lên 1.920 m (320×320 phân đoạn), thêm gợn núi cho vùng 4–5, màu tuyết riêng từng vành đai, 4 vòng sáng phân vùng (`terrainRing`), sương/ánh sáng nhuộm teal (Bonefields) & tím (Aurora Glacier).
- Mật độ thiên nhiên tăng theo diện tích: ~1.100 cây (thay đổi theo vùng: rừng thông → cây chết → cây phủ tuyết), 300 tảng đá, 172 mạch khoáng, 118 đồi tuyết, ~600 vật thể trang trí; tất cả đều dùng lại bộ Poly Art có sẵn và tận dụng `InstancedMesh`/static clone.
- Hồi sinh địa hình: mỗi địa danh có khoảng đất phẳng riêng (`FLATS`) để công trình, bẫy và camera không bị chông chênh.

## 3. Địa danh & khám phá (17 POI)

| Nhóm | Số lượng | Tên | Phần thưởng lần đầu | Vệ binh |
| --- | --- | --- | --- | --- |
| Đền cổ | 1 | Ancient Sun Shrine | +2 bone, +1 crystal | — |
| Rừng lễ hội | 3 | Yuletide / Lantern / Midwinter Grove | +1 cooked, +1 fur, +2 bait | — |
| Suối nước nóng | 5 | Steam Hollow, Ember Spring, Bonefields Oasis, Mammoth Baths, Aurora Hot Spring | +1 cooked, +1 crystal | — (hồi ấm như lửa trại) |
| Trại bỏ hoang | 5 | Abandoned Expedition, Sunken Camp, Frozen Outpost, Trapper's Rest, Glacier Camp | +4 wood, +2 bone | — (có hòm tiếp tế: 4–8 xương, gỗ/sắt/pha lê/thịt chín/nanh…) |
| Hang Sói Đầu Đàn | 1 | Direwolf Den | +3 bone, +2 fur, +1 fang | 3 Dire Wolf |
| Nghĩa địa xương | 1 | Bone Graveyard | +6 bone, +2 antler, +1 fang | 2 Cave Bear + 2 Dire Wolf |
| Tháp Cực Quang | 1 | Aurora Spire | +3 crystal, +1 antler | 2 Frost Golem |

- **Phát hiện**: đi vào bán kính `discR` (15–30 m) → banner "Landmark discovered", nhận thưởng, mở khóa địa danh trên bản đồ + minimap, và **đánh thức vệ binh** (một lần cho mỗi lượt chơi; hạ vệ binh để mở kho chiến lợi phẩm).
- **Chiến lợi phẩm tại chỗ**: 5 hòm trại (mở bằng SPACE), 5 đống xương (4 ở Nghĩa địa xương + 1 ở Hang sói), tổng cộng ~30 xương, 4–5 nanh, 3 gạc nếu dọn sạch.
- **Tháp Cực Quang**: dùng SPACE để "Attune" → +15 ấm tối đa vĩnh viễn trong lượt chơi, hồi 30 ấm, +3 pha lê +1 nanh, **lộ toàn bộ địa danh trên bản đồ thế giới**, mở thành tựu và nhiệm vụ "Call of the Aurora".
- **Suối nước nóng**: đứng trong bán kính 6.6 m được sưởi như lửa trại, có hơi nước bay lên, hiệu ứng phát sáng; lần đầu ngâm mở thành tựu "Thermal Therapy" và nhiệm vụ "Rest & Recover".
- **Sương mù khám phá**: lưới 64×64 ô (ô ≈ 24 m) lưu trong `profile.map.cells` (base64, ~5.4 KB), tự lưu sau ~3.5 s; bản đồ thế giới (phím **M**, nút Map, hoặc bấm minimap) hiển thị vùng đã đi, địa danh đã phát hiện, kèm khoảng cách & hướng la bàn.

## 4. Động vật: 6 loài cơ bản + 5 loài elite/quý hiếm

| Loài | Model | Hành vi | HP (Ngày 1) | Rơi (meat / fur / bone / antler / fang / khác) | Vùng |
| --- | --- | --- | --- | --- | --- |
| Snow Rabbit | rabbit, rabbit_arctic, rabbit_brown | Nhút nhát, nhảy, bỏ chạy | 12 | 1 / — / 1 / — / — / 62% bait | Toàn bản đồ |
| Red Fox | fox, fox_arctic, fox_ember | Lang thang, bỏ chạy | 26 | 1 / 60% 1 / 1 / — / — / 50% bait, 14% goldfish | 64 m+ |
| Deer | deer_stag, deer_stag_alt, deer_doe, deer_calf, deer_frost | Ăn cỏ bầy đàn, bỏ chạy | 54 | 3 / 1 / 2 / 55% 1 / — / 30% bait | 76 m+ |
| Wild Boar | boar, boar_red | Giữ lãnh thổ (7.5 m), húc khi bị khiêu khích | 88 | 3 / 1 / 2 / — / — | 84 m–610 m |
| Frost Wolf | wolf, wolf_white, wolf_black | Săn đêm / gần 15 m | 42 (+4/ngày) | 1 / 1 / 2 / — / 30% 1 | Ban đêm |
| Snow Bear | bear, bear_dark | Nặng, đập chậm, hung dữ hơn Trăng Máu | 108 (+10/ngày) | 3 / 2 / 4 / — / 1 | Ban đêm / 140 m+ |
| **Dire Wolf** (elite) | wolf_black ×2, wolf | Sói đen đầu đàn, săn ngày gần 12.5 m & ban đêm; xuất hiện thêm trong đợt đêm từ Ngày 6 | 125 (+8/ngày) | 2 / 2 / 3 / — / 1 | 182 m+ |
| **Ironhide Boar** (elite) | boar_red ×2 | Lãnh thổ 8.5 m, lao húc mạnh, chịu đòn tốt | 185 (+10/ngày) | 4 / 1 / 4 / — / 50% 1 / +2 iron | 430 m+ (Bonefields) |
| **Frost Stag** (elite) | deer_frost, deer_stag_alt | Hươu trắng quý, chạy rất nhanh (6.3), bỏ chạy 16 m | 135 (+4/ngày) | 5 / 2 / 3 / **2** / — | 314 m+ |
| **Cave Bear** (elite) | bear_hero ×2, bear_dark | Gấu hang khổng lồ, đòn nặng có vòng báo đỏ, gia nhập đợt đêm từ Ngày 11 | 290 (+14/ngày) | 4 / 4 / 6 / — / 2 | 470 m+ |
| **Ember Fox** (elite) | fox_ember | Cáo lửa nhỏ nhanh, nhút nhát, hay có cá vàng | 46 | 1 / 1 / 1 / — / 35% 1 / 50% bait, 35% goldfish | 330 m+ |

- Ngoài ra: Frost Golem (220 HP, +12/ngày, xuất hiện từ Ngày 13, tuần tra vùng 3 và vành đai ngoài), Blood Alpha (320 HP, đêm Trăng Máu, rơi Mảnh Thái Dương #1), Frost Monarch (950 HP, 3 pha, Công thành cuối).
- **Đàn & bầy**: khi vào vùng, hệ thống tự sinh thú hoang cách người chơi 34–128 m (ẩn khỏi tầm mắt), cull khi đi xa > 170 m; 2 đàn nhỏ (hươu & thỏ) được đặt gần trại lúc bắt đầu để thế giới sống động ngay từ phút đầu.
- **Cân bằng săn bắn**: thú nhỏ cho xương ít nhưng nhanh; hươu Băng & Gấu Hang là nguồn gạc/nanh chính; Lợn Rừng Da Sắt cho sắt. Mỗi loài elite đều có tên riêng trong bestiary & tính vào thành tựu "Apex Hunter".

## 5. Nghề xương: tài nguyên, vũ khí & Bone Totem

| Tài nguyên | Nguồn chính | Ghi chú |
| --- | --- | --- |
| **Bone** (xương) | Mọi loài thú (thỏ/cáo 1, hươu/heo/sói 2, gấu 4, elite 3–6, boss 5–8) | Chip HUD luôn hiển thị; lưu trong save + `profile.stats.bone`. |
| **Antler** (gạc) | Hươu 55% ×1, Hươu Băng ×2 | Nguồn chế Lưỡi Hái Gạc Hươu & Tổ Vật Xương. |
| **Fang** (nanh) | Gấu 1, Sói Đầu Đàn 1, Gấu Hang 2, Alpha 2, Monarch 3; sói/cáo lửa/heo sắt 30–50% | Nguyên liệu Kiếm Nanh Sói & Búa Xương Gấu. |

### 6 vũ khí xương (chế tại xưởng, đổi qua lại không tốn phí)

| Vũ khí | Giá | Sát thương | Nhịp | Đặc tính |
| --- | --- | --- | --- | --- |
| Bone Club (Gậy Xương) | 4 bone, 2 wood | 18 | 0.46 s | Vũ khí xương đầu tiên, nhanh & chắc hơn rìu gỗ. |
| Bone Spear (Giáo Xương) | 6 bone, 1 antler, 3 wood | 30 | 0.38 s | Tầm xa +1.25 m; đâm xuyên mục tiêu phụ trong 2.8 m (50% sát thương). |
| Bone Bow (Cung Xương) | 6 bone, 2 fur, 4 wood | 22 | 0.62 s | Tự ngắm & bắn tên xương tới 13 m (cả thú săn); đánh an toàn từ xa. |
| Antler War Scythe (Lưỡi Hái Gạc Hươu) | 8 bone, 3 antler, 2 iron | 34 | 0.48 s | Quét 140° tới 3 mục tiêu (70% mỗi mục tiêu) — vua đám đông. |
| Wolf-Fang Blade (Kiếm Nanh Sói) | 6 bone, 3 fang, 3 iron | 30 | 0.30 s | Hút 14% sát thương thành HP — trụ lại trong đám đông. |
| Bear Bone Maul (Búa Xương Gấu) | 12 bone, 2 fang, 5 iron, 1 crystal | 52 | 0.66 s | Cần Lò rèn; nổ lan 2.6 m (50%), choáng 1 s (mục tiêu phụ 0.7 s), đẩy lùi 1.5 m. |

- **Bone Totem (Tổ Vật Xương)** — 8 bone, 6 wood, 1 antler, 180 HP: hào quang 15 m làm chậm 30% quái (trừ boss) và tăng +15% sát thương chúng phải chịu. Có model 3D riêng (cột gỗ, sừng, đầu lâu, mắt & rune phát sáng).
- **Hiển thị**: nhân vật cầm model 3D vũ khí ở tay phải (che rìu gốc của model GLB khi cầm vũ khí xương); HUD có badge tên + icon vũ khí; xưởng có mục **Bonecraft Weapons** (chạm để trang bị, chạm lại để quay về Rìu) và giữ nguyên xưởng mở khi đổi vũ khí.
- Cây rìu (Iron Axe → Frost Axe) vẫn là công cụ chặt cây/đào mỏ; khi không cầm vũ khí xương, Dude tự dùng rìu mạnh nhất trong chiến đấu như trước.

## 6. Nhật ký sinh tồn (17 nhiệm vụ nối tiếp)

Hiển thị ngay dưới "Survival Quest" trong HUD (tên nhiệm vụ, tiến độ, thanh tiến trình, phần thưởng; hover để xem mô tả). Hoàn thành tự động khi đạt điều kiện, hiện toast + hiệu ứng nháy, trao thưởng và chuyển nhiệm vụ kế tiếp.

| # | Nhiệm vụ | Điều kiện | Thưởng |
| --- | --- | --- | --- |
| 1 | First Hunt | Hạ 3 thú hoang | 6 wood, 4 stone |
| 2 | Bonecraft | Chế Gậy Xương | 3 bone, 2 fur |
| 3 | Spirit Ward | Dựng Tổ Vật Xương | 1 antler, 8 stone |
| 4 | Trailblazer | Phát hiện 3 địa danh | 3 iron, 1 cooked |
| 5 | Hunter's Kit | Chế Giáo Xương hoặc Cung Xương | 2 fur, 3 bone |
| 6 | A Real Camp | Có 4 công trình | 10 stone, 2 iron |
| 7 | Rest & Recover | Ngâm suối nước nóng | 1 cooked, 8 wood |
| 8 | Thaw the Trio | Đánh thức Mitts, Bran, Lyra | 5 iron, 2 crystal |
| 9 | Deep Freeze | Hạ 2 Golem Băng | 3 crystal, 4 bone |
| 10 | Apex Predator | Hạ Sói Đầu Đàn + Lợn Rừng Da Sắt + Gấu Hang | 2 fang, 4 iron |
| 11 | Bone Artisan | Chế Lưỡi Hái Gạc Hươu hoặc Kiếm Nanh Sói | 2 antler, 1 fang |
| 12 | Star Metal | Rèn Mảnh Thái Dương #3 | 3 crystal, 4 iron |
| 13 | Into the Bonefields | Phát hiện Nghĩa địa xương | 6 bone, 2 fur |
| 14 | Call of the Aurora | Kết nối Tháp Cực Quang | 4 crystal, 2 fang |
| 15 | Crown of Bone | Chế Búa Xương Gấu | 2 crystal, 2 cooked |
| 16 | Sun Beacon | Dựng Hải đăng Mặt Trời | 2 cooked, 2 crystal |
| 17 | Break the Endless Winter | Hạ Quân Vương Băng | — (chiến thắng) |

## 7. Thành tựu, sổ sinh vật & kỷ lục

- **Thành tựu 23 → 30**: Bone Carver (chế vũ khí xương đầu tiên), Bonewright (sở hữu đủ 6 vũ khí trong một lượt), Spirit Warden (dựng Bone Totem), Apex Hunter (hạ đủ 5 loài elite), Pathfinder (10 địa danh), Cartographer (khám phá 50% bản đồ), Thermal Therapy (ngâm suối nóng).
- **Bestiary 9 → 14 loài**: thêm Dire Wolf, Ironhide Boar, Frost Stag, Cave Bear, Ember Fox (kèm mô tả & loot).
- **Album**: thêm 3 thẻ kỷ lục (Bones gathered, World explored, Landmarks found) → 14 thẻ; giữ nguyên leaderboard, đổi tên người chơi, wardrobe 6 skin.

## 8. Nhịp chơi mục tiêu (session 30–45+ phút)

| Thời lượng | Người chơi làm gì | Móc giữ chân |
| --- | --- | --- |
| 0–3 phút | Tutorial 4 bước, dập lửa, đánh thức Mitts, săn thú quanh trại | Nhiệm vụ 1 hiện ngay; thú rơi xương → mở khóa mục Bonecraft. |
| 3–10 phút | Chế Gậy Xương, dựng Totem, khám phá 3 địa danh gần (rừng lễ hội, suối nóng), đánh thức Bran/Lyra | Chuỗi nhiệm vụ 2–8 dẫn dắt; bản đồ mở dần theo bước chân. |
| 10–25 phút | Xây trại (4–10 công trình), lên Giáo/Cung, săn elite ở vành đai 2–3, gặp Golem & Hươu Băng | Nhiệm vụ 9–12; bảng thành tựu; săn đủ nguyên liệu cho Kiếm/Lưỡi Hái. |
| 25–40 phút | Tiến vào Bonefields: Nghĩa địa xương (vệ binh Gấu Hang + Sói Đầu Đàn), suối nước nóng, trại bỏ hoang, Tháp Cực Quang | Nhiệm vụ 13–15; mục tiêu 50% bản đồ; Búa Xương Gấu cần lò rèn & pha lê. |
| 40–45+ phút | Rèn Mảnh #3, dựng Hải đăng, Công thành cuối (Monarch 3 pha) → Endless | Nhiệm vụ 16–17; thử lại các độ khó / Expedition / Daily; thành tựu còn lại. |

## 9. Kiến trúc kỹ thuật (tóm tắt cho dev)

- `js/game3d.js` (vẫn 1 file IIFE, ~450 KB):
  - Dữ liệu thế giới: `WORLD_R=760`, `ZONE_BONEFIELDS=470`, `ZONE_GLACIER=620`; `SPRING_SPOTS`, `CAMP_SPOTS`, `BONE_GRAVE`, `AURORA_SPIRE`, `WOLF_DEN`, `POIS[]` (17 địa danh); `FLATS` + `nearPOI` tự động dọn chỗ.
  - Động vật: `KIND_INFO` mở rộng (11 loài + boss) với `family / wild / skittish / territorial / elite / boss`, `spawnEntity` dựa trên bảng; `updateEntities` tổng quát hóa theo cờ hành vi; `atkCdFor`, `hitEnemy` xử lý rơi đồ & bộ đếm nhật ký; `manageSpawns` sinh thú theo vùng.
  - Vũ khí: `WEAPONS`, `weaponDef()`, `findAutoTarget` (tầm theo vũ khí, ngắm bắn cho cung), `shootBoneArrow`, `weaponStrike` (xuyên/cleave/splash/stun/lifesteal), `makeWeaponMesh`, `initWeaponModels`, `refreshWeaponUI`.
  - Địa danh: `buildLandmarks()` (gọi trong `setupNatureWorld` sau khi GLB nature sẵn sàng) → `buildSprings`, `buildCamps`, `buildDen`, `buildBoneGraveyard`, `buildAuroraSpire`; `poiSpots[]` cho tương tác; `ensurePoiGuards`, `discoverPoi`, `markSpotUsed`.
  - Bản đồ: lưới sương mù `fogBytes/revealAt/exploredPct/fogSave`, `updateExploration` (0.3 s/lần), `renderWorldMap` (canvas 640×640), `openMap/closeMap/mapOpen`; phím **M**, nút Map, minimap click; mute chuyển sang **N**.
  - Nhật ký: `QUESTS[]` (17), `updateQuestUI`, `giveReward`, widget `.qtQuest` trong HUD.
  - Lưu trữ: save v2 thêm `bone/antler/fang/weapons/weapon/questIdx/ctr/guards/auroraBlessing/poiUsed`; profile thêm `stats.bone/antler/fang`, `map:{cells,pois,revealed}`.
  - i18n: mở rộng từ điển EN→VI (+130 khóa) & luật động (+35 luật), dịch cả modal Bản đồ, Nhật ký, POI, vũ khí, loài elite, thành tựu mới.
- `index.html`: thêm chip tài nguyên (bone/antler/fang), badge vũ khí trên thanh trên, nút Map thứ 5, khối Journal trong quest tracker, modal World Map, thanh tài nguyên xưởng, CSS responsive (desktop / landscape compact 2 cột nút / portrait tự động), cập nhật Help, meta SEO & JSON-LD.
- `sw.js`: cache bump v3, bỏ qua `/api/*` (giữ từ bản trước).

## 10. Kiểm chứng

| Bộ test | Phạm vi | Kết quả |
| --- | --- | --- |
| `w_core.js` / `w_core2.js` | Vùng & badge 5 vùng; bảng rơi đồ 11 loài; chế/đổi 6 vũ khí (UI + debug); sát thương & hiệu ứng từng vũ khí (Gậy 18, Giáo 30+15, Cung 22 + bắn thú, Lưỡi Hái 34+24+24, Kiếm 30 + hồi 4, Búa 52+26 + choáng + đẩy lùi); đi hết chuỗi 17 nhiệm vụ | Pass, 0 lỗi |
| `w_world.js` / `w_world2.js` | Phát hiện 17 địa danh (thưởng 1 lần), hòm trại & đống xương thao tác bằng SPACE, suối nóng hồi ấm, vệ binh 3 sói / 2 gấu + 2 sói / 2 golem, Tháp Cực Quang (+15 ấm tối đa, lộ bản đồ), fog of war lưu/khôi phục, bản đồ 17/17, album 14 thẻ – 30 thành tựu – 14 loài, save/continue giữ vũ khí – nhiệm vụ – hòm đã mở, VI cho HUD/xưởng/nhật ký/bản đồ/banner | Pass, 0 lỗi |
| `w_visual.js` / `w_weapon_shot.js` / `w_mobile_map.js` | Ảnh chụp tiêu đề, HUD, xưởng, bản đồ (16 địa danh), 5 địa danh thực tế (suối, trại, hang, nghĩa địa, tháp), model vũ khí cầm tay, bản đồ trên điện thoại dọc & ngang | Ổn định, không tràn |
| `dvw_final2.js` | Hồi quy bố cục desktop / landscape / portrait | Pass, 0 lỗi |
| `dvw_opt_sim.js` | Hồi quy cân bằng gói trước (charm, fence, thorns, Monarch 3 pha, Alpha, thành tựu, Second Wind, độ khó, save) | Pass, 0 lỗi (Monarch 6.0 s / 3 pha; Alpha 6.0 s) |
| `dvw_opt_mobile.js` / `ten_mobile.js` | Hồi quy mobile: portrait auto, pause, album, title fit (đã cập nhật kỳ vọng portrait overlay) | Pass, 0 lỗi |
| `dvw_opt_ui.js` | Album 14 thẻ / 30 thành tựu / 14 loài, build 24 mục, quality, pause | Pass, 0 lỗi |
| `dvw_ten_full.js` | Toàn bộ gói Reach-10 (tutorial, VI/EN, lông & áo choàng, co-op, leaderboard, save) | Pass, 0 lỗi |

## 11. Hướng phát triển tiếp (ngoài phạm vi phiên này)

- Nhiệm vụ phụ lặp lại / bảng bounty theo ngày (dùng chung khung `QUESTS`).
- Đàn thú di cư theo mùa, dấu chân trên tuyết, tiếng hú định vị đàn sói đầu đàn.
- Nâng cấp vũ khí xương bằng pha lê (biến thể băng/tối thượng), bộ trang phục xương.
- Bản đồ cho phép ghim mục tiêu (waypoint) và dịch chuyển nhanh giữa các trại đã dọn.
- Co-op online & cloud save như bản thương mại (cần backend).
