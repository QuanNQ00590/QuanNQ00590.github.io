# Winter Survival 3D — Nature Asset Pipeline

Bộ script chuyển các pack 3D trong `D:\Game RPG\assets` thành các file GLB gọn nhẹ trong `assets/nature/`
để thay thế toàn bộ môi trường (cây, đá, núi, đồi tuyết, băng, props lễ hội) và động vật (sói, gấu, lợn rừng, hươu, cáo, thỏ) của game.

## Nguồn asset (Poly Art / Sketchfab packs)

| Pack | Dùng cho |
| --- | --- |
| `low-poly-wolf-family` | sói xám / trắng / đen (wolf, wolf_white, wolf_black) + Blood Alpha (dùng chung khung xương sói đen, phóng to) |
| `low-poly-bear` | gấu nâu / gấu đen / gấu hero (bear, bear_dark, bear_hero) |
| `low-poly-boar-family` | lợn rừng (boar, boar_red) |
| `low-poly-deer-family` | hươu đực / hươu cái / hươu con / hươu băng (deer_stag, deer_stag_alt, deer_doe, deer_calf, deer_frost) |
| `low-poly-foxes-pack` | cáo đỏ / cáo tuyết / cáo lửa (fox, fox_arctic, fox_ember) |
| `low-poly-rabbits-pack` | thỏ tuyết / thỏ bắc cực / thỏ nâu (rabbit, rabbit_arctic, rabbit_brown) |
| `low-polygon-snow-hills-snow-mountain-icicles` | 80 mảnh cảnh vật: 8 đỉnh núi, 5 đồi tuyết, 30 tảng đá, 8 cây thông tuyết, 3 cây tán tuyết, 2 cây khô, 6 cây Giáng sinh, 6 dải băng, 3 cụm pha lê băng, 2 mũi băng, 4 mảng tuyết, lều tuyết, xe trượt, ông già Noel, người tuyết, hộp quà, gậy kẹo… |

## Script

```bash
cd tools
npm i                               # cài meshoptimizer (dùng cho giản lược quadric)
node build_nature_animals.js        # -> assets/nature/*.glb (19 file động vật, ~5.9 MB)
node build_nature_env.js            # -> assets/nature/*.glb (80 file cảnh vật, ~1.7 MB) + nature_env_manifest.json
```

- `nature_lib.js`: đọc glTF (kể cả file có hàng nghìn buffer data-URI), ghi GLB.
- `build_nature_animals.js`
  - gộp primitive triangle-strip + tam giác lẻ thành 1 danh sách tam giác, sửa chiều quay theo pháp tuyến gốc;
  - nén NORMAL thành `BYTE` chuẩn hoá, JOINTS thành `UBYTE`, WEIGHTS thành `UBYTE` chuẩn hoá (giảm ~40% dung lượng đỉnh);
  - giản lược keyframe bằng Ramer–Douglas–Peucker (sai số góc 1.7–2.9°, vị trí 8–12 mm) → animation nhỏ hơn 70–85%;
  - đổi tên clip chuẩn hoá: `idle, walk, run, attack, howl, growl, fear, eat`; bỏ channel root-motion của armature;
  - các biến thể tĩnh trong pack (không có skin) được auto-rig bằng cách truyền trọng số từ mesh hero gần nhất (sau khi canh khung toạ độ);
  - chuẩn hoá tư thế nghỉ: đo hộp bao sau khi skin rồi dịch gốc armature để con vật đứng giữa gốc toạ độ, chân chạm y = 0, hướng +Z.
- `build_nature_env.js`
  - nướng màu bảng palette (UV → pixel PNG) thành **vertex color linear (u16)** — bỏ hẳn UV/texture, mọi mảnh dùng chung 1 material `vertexColors + flatShading`;
  - giản lược quadric có trọng số màu bằng `meshoptimizer.simplifyWithAttributes` (394.618 → 61.074 tam giác, ~84%);
  - chuẩn hoá đáy về y = 0, tâm xz = 0; xuất kèm `nature_env_manifest.json` (kích thước, số tam giác).
- `preview.html` (mở qua HTTP tĩnh): xem thử nhanh toàn bộ mô hình & clip.

## Tích hợp trong game (`js/game3d.js`)

- `NATURE_ENV` / `NATURE_ANIMALS` trong `BOB_MODELS` nạp từ `assets/nature/`.
- Cảnh vật tĩnh (núi, đồi, băng, mâm tuyết, quà…) dùng `InstancedMesh`; cây interactive (408 cây) & đá (118 tảng) & mỏ khoáng (78 mỏ) là các group gắn GLB.
- Thế giới mở rộng bán kính 58 m → **460 m** (đường kính 920 m, diện tích ×60 so với bản gốc) với địa hình cao độ phân tích `terrainH(x, z)` dùng chung cho cảnh quan, nhân vật, quái, công trình và va chạm.


## Gói tối ưu (Optimization Pack)

Xem chi tiết trong `OPTIMIZATION.md` ở thư mục gốc. Tóm tắt:

- **Gameplay:** Fence/Stone Wall chặn & slow quái (58%), Stone Wall phản 8 thorns, quái đập phá công trình (destroyBuilding hoạt động trở lại); Goldfish Charm (4 goldfish) trong Build → Gear; boss Frost Monarch 3 phase + Frost Nova báo trước bằng vòng teal.
- **Độ khó:** Cozy / Standard / Frostbound chọn ở title screen (lưu `dvw_3d_diff_v1`, lưu kèm trong save).
- **Second Wind:** hồi sinh 1 lần/hành trình, có hook `window.dvwShowRewardedAd(placement, onReward)`.
- **Records & Bestiary:** 17 trophy + 9 loài + kỷ lục cá nhân (`dvw_3d_profile_v1`), mở bằng nút vương miện ở title hoặc Pause.
- **Hiệu năng:** Pause → Graphics High/Medium/Low (pixel ratio, shadow map, số hạt tuyết, camera.far, fog; `dvw_3d_quality_v1`), mặc định Medium trên thiết bị cảm ứng.
- **PWA/offline:** `manifest.webmanifest`, `sw.js`, icon PNG 192/512/maskable sinh từ `assets/ui/hero_crest.svg`.
- **UI assets:** thêm `assets/ui/build_goldfish_charm.svg` (tổng 59 SVG + 3 PNG icon).

### Phần mở rộng (Extensions v2)

- **Journey modes:** Full Winter (30 days) / Expedition (Final Siege đêm Day 10) / Daily Sprint (Standard + dịch chu kỳ thời tiết theo ngày, lưu kỷ lục theo ngày).
- **Wardrobe:** 6 skin cape + cờ trại mua bằng goldfish (profile.skins / profile.skin), icon ui_wardrobe.svg.
- **Share / Leaderboard:** nút Copy Result trên màn hình thắng; window.DVW_LEADERBOARD_URL để POST kết quả nếu có backend.
- **Trophy mới:** Expedition Leader, Daily Dare, Camp Fashionista (tổng 20).
