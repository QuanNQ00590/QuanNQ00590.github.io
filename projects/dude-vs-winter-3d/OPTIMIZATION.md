# Winter Survival 3D — Frostwilds · Optimization Pack

Bản nâng cấp này biến các điểm yếu đã nêu trong báo cáo đánh giá thành tính năng hoàn chỉnh, đồng thời tối ưu hiệu năng và khả năng phát hành game.

## 1. Sửa lỗi gameplay (P0)

| Hạng mục | Trước đây | Bây giờ |
| --- | --- | --- |
| **Fence** | Chỉ trang trí, quái chạy xuyên qua | Vật cản thật: quái bị đẩy ra khỏi hàng rào, bị **slow còn 58% tốc độ** khi ở trong bán kính 2.9 m. Có 90 HP, bị quái đập phá. |
| **Stone Wall** | Mô tả "Reflects 8 thorns" nhưng code không dùng | Vật cản 270 HP + **phản 8 sát thương thorns** cho kẻ đánh mình khi đứng trong 3.0 m quanh tường. |
| **Quái phá công trình** | `destroyBuilding()` không bao giờ được gọi | Khi không tiếp cận được người chơi (xa hơn tầm đánh + 0.9 m), quái đứng lại đập công trình gần nhất (80% damage, có hiệu ứng + số bay lên). Công trình về 0 HP bị phá & báo toast. |
| **Goldfish** | Không có tác dụng | **Goldfish Charm** (4 goldfish, mục mới trong Build → Gear): +20 max warmth, +10% tốc độ di chuyển, 50% cơ hội thu hồi mồi khi câu cá. Có icon riêng `build_goldfish_charm.svg`, hiện trong thanh tài nguyên của xưởng. |
| **Mô tả mô tả sai** | Fence/Watchtower/Brazier/Stone Wall ghi chung chung | Cập nhật đúng số liệu thật (damage, tầm, HP, tốc độ slow). |

## 2. Boss cuối 3 phase + Frost Nova

- **Phase 1 (100%–65% HP):** tốc độ 3.5, đánh mỗi 1.45 s, frost nova mỗi 7.0 s (bán kính 4.2 m, 18 dmg).
- **Phase 2 — Glacial Wrath (65%–32%):** tốc độ 3.95, đánh mỗi 1.26 s, nova mỗi 6.0 s (5.0 m, 22 dmg).
- **Phase 3 — Endless Winter Enraged (≤ 32%):** tốc độ 4.35, đánh mỗi 1.08 s, nova mỗi 4.8 s (5.6 m, 26 dmg).
- Nova có **vòng teal báo trước 1.05 s** (boss đứng yên tụ lực), nổ sát thương người chơi trong vòng + 18 dmg lên công trình + puffs tuyết. Người chơi né bằng cách bước ra khỏi vòng rồi quay lại đánh.
- Sát thương nova nhân theo difficulty; boss bar hiển thị `Final Siege · Glacial Wrath` / `Final Siege · Enraged`.
- Cân bằng đã kiểm chứng bằng mô phỏng (đứng yên, không ăn, không tháp canh, Standard):

| Trang bị | Kết quả | Thời gian | HP còn |
| --- | --- | --- | --- |
| Frost Axe + Frost Armor + Flamethrower (đứng yên) | **VICTORY** | 6.0 s | 54.5 |
| Frost Axe + Frost Armor + Iron Axe (kiting) | **VICTORY** | 7.5 s | 50.1 |
| Iron Axe + Fur Coat (kiting thô) | DEAD | 6.9 s | — |
| Đồ cơ bản (đứng yên / kiting) | DEAD | ~6–7 s | — |

→ Boss vẫn thắng được khi có trang bị tier-3 (hoặc Iron + tháp canh/Lyra/thịt nướng), nhưng không còn là "one-shot" nhàm chán; gọi boss sớm khi chưa đủ lực là tự sát.

## 3. Ba chế độ khó (chọn ở màn hình tiêu đề, lưu localStorage `dvw_3d_diff_v1`)

| Chế độ | Lạnh | Sát thương quái | HP quái | Đói |
| --- | --- | --- | --- | --- |
| **Cozy** "Gentler cold & softer foes" | ×0.75 | ×0.75 | ×0.85 | ×0.85 |
| **Standard** "The intended Frostwilds" | ×1 | ×1 | ×1 | ×1 |
| **Frostbound** "Bitter cold, tougher predators" | ×1.25 | ×1.25 | ×1.2 | ×1.1 |

- Áp dụng cho hành trình mới; lưu kèm trong save để Continue giữ đúng chế độ. Pause sheet hiển thị chế độ hiện tại.
- Kiểm chứng: Cozy wolf 39 HP / 5.3 dmg, tụt ấm 0.495/s; Frostbound wolf 55 HP / 8.8 dmg, tụt ấm 0.825/s.

## 4. Second Wind (hồi sinh) + hook quảng cáo

- Chết lần đầu mỗi hành trình: nút **Second Wind** xuất hiện trên màn hình tử vong → hồi sinh tại chỗ với 70 HP, 70 warmth, 55 hunger, bất tử 2.6 s, quét sạch quái trong bán kính 26 m. Mỗi hành trình chỉ 1 lần (`state.reviveUsed`).
- Tích hợp rewarded-ad: nếu host (web portal) định nghĩa `window.dvwShowRewardedAd(placement, onReward)` thì game gọi `dvwShowRewardedAd('second_wind', doRevive)` và chờ callback; nếu không có thì hồi sinh ngay (dùng thử/offline).

## 5. Records · 20 Trophies · Bestiary 9 loài (localStorage `dvw_3d_profile_v1`)

- Mở từ nút **vương miện** ở màn hình tiêu đề hoặc **Pause → Records & Bestiary**.
- **Camp Records:** Journeys won, Earliest victory, Fastest victory (mm:ss), Best endless day, Journeys started, Times frozen, Goldfish caught, Trader deals.
- **Trophies (20 = 17 gốc + 3 mở rộng):** First Flame, Not Alone, Homesteader, Master Builder, Firekeeper, First Blood, Golem Breaker, Shard Collector, Forged in Frost, Golden Angler, Fair Trade, Frostbound Arsenal, Winter Is Broken, Early Thaw (thắng ≤ Day 10), Fireside Story (thắng Cozy), Frostbound Legend (thắng Frostbound), Evergreen (Endless Day 40).
- **Bestiary (9):** Snow Rabbit, Red Fox, Deer, Wild Boar, Frost Wolf, Snow Bear, Frost Golem, Blood Alpha, Frost Monarch — hiển thị mô tả + số lần đã hạ; loài chưa hạ bị khoá mờ.
- Màn hình Victory hiển thị thêm số trophy và ghi nhận kỷ lục mới (toast "New record — earliest victory: Day X!").

## 6. Tối ưu hiệu năng — Graphics Quality (Pause → Graphics, lưu `dvw_3d_quality_v1`)

| Mức | Pixel ratio (desktop / mobile) | Shadow map | Hạt tuyết | camera.far | Hệ số sương mù |
| --- | --- | --- | --- | --- | --- |
| High | ≤ 2 / 1.5 | 2048 (1024 nếu màn nhỏ) | 420 | 1200 | 1.0 |
| Medium (mặc định trên mobile) | ≤ 1.25 / 1.15 | 1024 | 300 | 1020 | 0.92 |
| Low | ≤ 1.0 / 0.85 | 512 | 170 | 820 | 0.8 |

- Mọi thay đổi áp dụng tức thì (pixelRatio, shadow map size, `snowGeo.setDrawRange`, camera.far, fog far) và lưu lại cho lần sau.
- Ngoài ra: `onResize` dùng chung `qualityPR()`, không còn hard-code 1.5/2.

## 7. PWA & offline

- `manifest.webmanifest`: standalone, landscape, theme `#0b1f33`, icon 192/512 + maskable 512 (PNG render từ `hero_crest.svg`).
- `sw.js`: network-first cho HTML/JS/manifest (luôn tươi khi online, fallback cache khi offline), cache-first cho ảnh/model/vendor (icons, GLB, three.js…).
- `index.html`: thêm manifest link, apple-touch-icon, theme-color `#0b1f33`.

## 8. Onboarding & thông tin

- Toast cảnh báo **"Dusk is falling — head for a lit fire before night!"** trước khi trời tối 16 giây (mỗi ngày một lần).
- Mục tiêu "Explore the Frostwilds" liệt kê rõ 3 nguồn Sun Shard (#1 Blood Alpha, #2 Sun Shrine 353 m NE, #3 Forge).
- Help sheet bổ sung: cơ chế hàng rào/thorns/công trình bị phá, Goldfish Charm, độ khó, Second Wind.
- Title foot, Continue-info (hiện cả tên độ khó), pause-sub (hiện độ khó) đều cập nhật.

## 9. Kiểm chứng (Playwright headless Chrome)

- `dvw_opt_ui.js`: đổi & lưu độ khó, album từ title (17 trophies/9 beasts/8 records cards), build modal 15 item/15 icon, Pause → album/quality Low–High (pixelRatio/camera.far đúng), 0 ảnh lỗi, 0 lỗi console.
- `dvw_opt_sim.js`: Goldfish Charm (mua −4 goldfish, warmth cap 120), Fence (slow 58%, chặn quái, bị đập 90→0 HP trong ~19 s, quái chết trước khi chạm người chơi), Thorns (−8 HP mỗi đòn), Monarch phases/nova (4 kịch bản), Alpha & 4 sói theo ngày, 14+ achievement & records, Second Wind (trực tiếp + hook quảng cáo + chặn lần 2), difficulty scaling, save/continue round-trip — tất cả pass, 0 lỗi.
- `dvw_opt_mobile.js`: mobile landscape 844×390 & portrait 390×844 — không tràn ngang, pause/album scroll tốt, HUD không overlap; quality mặc định Medium trên thiết bị cảm ứng.
- `dvw_final2.js` (regression cũ): 0 ảnh lỗi, 0 overlap, 0 lỗi console.
- Service worker: `navigator.serviceWorker.ready → active`.

## 10. Ghi chú tích hợp nhanh

- **localStorage keys:** `dvw_3d_save_v2` (save, thêm `diff`, `goldfishCharm`, `reviveUsed`), `dvw_3d_profile_v1` (records/trophies/kills), `dvw_3d_diff_v1`, `dvw_3d_quality_v1`.
- **Hook quảng cáo:** `window.dvwShowRewardedAd = function (placement, onReward) { /* show ad, call onReward() when done */ };` — hiện có placement `'second_wind'`.
- **Debug/QA API** (`window.__dvwDebug`) bổ sung: `profileData()`, `checkAchievements()`, `build(k)`, `addBuilding(type,x,z)`, `hitEnemy(e,dmg,src)`, `damagePlayer(dmg,dx,dz,src)`.

## 11. Phần mở rộng (Extensions v2)

### 11.1. Ba chế độ hành trình (title screen, lưu `dvw_3d_mode_v1`)
| Chế độ | Luật chơi |
| --- | --- |
| **Full Winter** | Chiến dịch 30 ngày như cũ (Final Siege đêm Day 30). |
| **Expedition** | Ván ngắn: Final Siege đến từ **đêm Day 10** (HUD hiện `Day X / 10`, banner "Expedition · 10 Days"). |
| **Daily Sprint** | Khóa Standard, **dịch chu kỳ thời tiết** theo ngày trong năm (`weatherShift = dayOfYear % 6`, Blood Moon/Blizzard rơi vào đêm khác nhau mỗi ngày), đua thời gian; kỷ lục tốt nhất trong ngày lưu ở `profile.records.daily[YYYY-MM-DD]` và hiện trên nút Daily Sprint + album. |

- Chọn Daily sẽ làm mờ bộ chọn độ khó (vì Daily luôn Standard). Mode lưu kèm trong save; Continue hiện "Day X/10 · Expedition · Standard · Fire Lv…".
- Achievement mới: **Expedition Leader** (thắng Expedition), **Daily Dare** (thắng Daily Sprint).
- Khi bắt đầu ván có banner riêng cho từng chế độ; Daily hiển thị đúng đêm Blood Moon đầu tiên (ví dụ 2/1/2027 → shift +2 → Blood Moon rơi vào **đêm Day 1** — đã test thực tế).

### 11.2. Wardrobe — cosmetic mua bằng goldfish (mở từ title hoặc Pause)
- 6 bộ **cape cho Dude + cờ trại (camp banner)** đặt cạnh đống lửa: Classic Crimson (miễn phí), Pine Scout (4 goldfish), Royal Frost (6), Ember Gold (8), Aurora Wanderer (10), Frost Monarch (12).
- Mua/trang bị ngay trong sheet Wardrobe (lưu vĩnh viễn trong profile: `profile.skins`, `profile.skin`), áp dụng tức thì vào 3D: cape bay theo bước chân (gắn vào `dude.root`), cờ có hiệu ứng sóng vertex + viền màu, hiện trong mọi hành trình.
- Thiếu goldfish → toast hướng dẫn; đã sở hữu → bấm để đổi; đang mặc → "Equipped".
- Achievement mới: **Camp Fashionista** (mặc skin mở bằng goldfish).
- Icon mới: `assets/ui/ui_wardrobe.svg` (móc áo + khăn đỏ).

### 11.3. Chia sẻ kết quả + hook bảng xếp hạng
- Nút **Copy Result** trên màn hình Victory: copy vào clipboard dòng kết quả (ngày thắng, thời gian, chế độ, độ khó, số trophy, link game) để thách bạn bè; có fallback `prompt` nếu trình duyệt chặn clipboard.
- **Leaderboard hook**: nếu đặt `window.DVW_LEADERBOARD_URL = 'https://…'` thì khi thắng game tự `POST` JSON `{ game:'winter-survival-3d', day, clock, difficulty, mode, date }` (fire-and-forget, không lỗi khi không cấu hình). Không cần backend mặc định.

### 11.4. Album cập nhật
- Thêm 2 thẻ Records: **Expedition wins** và **Today's Daily best** (Day + thời gian).
- Trophies tự động hiển thị 20 trophy; mục tiêu HUD & pause-sub hiển thị đúng chế độ/độ khó.

### 11.5. Kiểm chứng phần mở rộng (`dvw_ext.js`)
- Expedition: bắt đầu → `mode=expedition, siegeDay=10`, HUD "Day 1 / 10", thắng → `expWins=1`, trophy Expedition Leader, subtitle "outlasted Day 10!".
- Daily: `weatherShift=2` (2/1/2027), đêm Day 1 `bloodMoon=true`, `dailyRec={day:2, clock:270}`, trophy Daily Dare, F5 vẫn giữ "Day 2 · 4:30 TODAY'S DAILY BEST".
- Wardrobe: chưa có goldfish bị chặn đúng; có 6 goldfish mua Pine Scout còn 2, cờ/cape đổi màu `49b07e` + viền `d9f7e6`, trophy Camp Fashionista; đổi qua lại Classic/Pine ok; trong game cape gắn vào Dude, cờ lượn sóng; Pause → Wardrobe mở/đóng bằng Esc.
- Share/Leaderboard: clipboard nhận đúng chuỗi kết quả; `fetch` POST đúng payload khi đặt `DVW_LEADERBOARD_URL`.
- `dvw_final2.js` + `dvw_opt_sim.js` + `dvw_opt_mobile.js`: pass toàn bộ, 0 lỗi console; title mobile landscape 844×390 vẫn thấy đủ nút Begin Journey (đã tinh chỉnh CSS màn hình thấp).

## 12. Gói "Reach-10" (bản mở rộng cuối)

Mục tiêu: thu hẹp khoảng cách với bản thương mại trên CrazyGames (co-op, leaderboard, i18n, chiều sâu trang bị, onboarding, mobile portrait) và đẩy độ hoàn thiện lên mức cao nhất có thể.

### 12.1. Tutorial cầm tay chỉ việc (4 bước, chỉ hiện lần đầu)
- Thẻ hướng dẫn nổi ở giữa phía dưới (không đè prompt/nút): **1) Di chuyển** (tích luỹ 5 m) → **2) Kiếm 4 gỗ** → **3) Giữ lửa** (thêm củi/nhóm lại/nâng cấp tại lửa trại) → **4) Đánh thức Mitts**. Mỗi bước tự hoàn thành khi làm đúng hành động, có chấm tiến độ, hiệu ứng nhấp nháy, nút **Skip guide**.
- Hoàn thành/bỏ qua lưu `profile.tutorialDone` → lần sau vào thẳng game. Đã test cả 4 bước bằng input thật (WASD, SPACE) — 0 lỗi.

### 12.2. Kinh tế lông thú + 2 trang phục mới
- **Fur (lông thú)** rơi từ thú: sói +1, gấu +2, cáo 60% +1, heo rừng/hươu +1, Blood Alpha +4, Frost Monarch +6 (kèm hiệu ứng loot bay về người chơi); có chip HUD + thanh tài nguyên xưởng, lưu trong save & profile (`stats.fur`).
- **Wolf Fur Cloak** (6 lông + 8 gỗ): chậm lạnh **50%** + **+8% tốc độ**.
- **Bear Fur Mantle** (12 lông + 4 sắt): chậm lạnh **58%** + **giảm 15% mọi sát thương** (kể cả Frost Nova).
- Luật cộng dồn: trang bị chống lạnh mạnh nhất có hiệu lực (Fur Coat 0.62 < Wolf 0.50 < Bear 0.42 < Frost Armor 0.35); Bear Mantle ×0.85 nhân với Frost Armor ×0.6. Kiểm chứng: mặc Bear Mantle giữa trời (vùng 1) 10 s mất 2.77 ấm (0.66×0.42); ăn đòn 20 → mất 17 HP.
- 3 icon SVG mới: `res_fur.svg`, `build_wolf_cloak.svg`, `build_bear_cloak.svg`. Gear list giờ **9 mục** (tổng 17 mục build).

### 12.3. Co-op 2 người cùng máy — "Second Survivor"
- Bật ở **title (nút Local Co-op)** hoặc **Pause → Co-op → 2P On** (bật/tắt giữa chừng, lưu `dvw_3d_coop_v1` + trong save).
- **P2**: người que thứ 2 (cùng model GLB Dude, mặc cape theo skin đang chọn), di chuyển bằng **phím mũi tên** (solo: mũi tên vẫn điều khiển P1 như cũ), tự động tấn công kẻ địch gần nhất (80% sát thương theo cấp rìu: 10–27/đòn, nhịp 0.44 s), va chạm đầy đủ với cây/đá/công trình/solid props.
- Dùng chung kho đồ, lửa trại, thức ăn, máu/ấm/đói; P2 cũng được sưởi bởi lửa trại/cabin/brazier/tháp lửa/lò rèn.
- **Quái nhắm người gần nhất**: sửa `updateEntities` chọn `heroTgt` (P1 hoặc P2), đòn đánh & knockback & số bay lên áp dụng đúng nạn nhân; Frost Nova trúng bất kỳ ai trong vòng; thorns tính theo vị trí người bị đánh.
- HUD hint đổi sang "P1: WASD … | P2: ARROW KEYS …"; Pause hiển thị `2P Co-op`.
- Kiểm chứng: ArrowRight chỉ di chuyển P2 (1.9→4.9), 'A' chỉ di chuyển P1; sói đứng cạnh P2 trong khi P1 ở xa 24 m → P2 tự hạ sói (46 HP) trong ~2.5 s, P2 bị cắn 1 lần (máu chung 100→96.4), kill +1; tắt co-op ẩn P2.

### 12.4. Song ngữ English / Tiếng Việt
- Tự nhận theo `navigator.language` (bắt đầu bằng `vi` → Tiếng Việt), đổi bất kỳ lúc nào trong **Pause → Language**, lưu `dvw_3d_lang_v1`, áp dụng không cần tải lại.
- Phủ sóng: toàn bộ **title** (tagline, mô tả 3 độ khó, 3 chế độ, co-op, nút, foot), **HUD** (nhãn chỉ số, nhiệm vụ, tên vùng, pha thời gian, trạng thái lửa, danh hiệu, chip tài nguyên, nút hành động), **Pause**, **Build** (17 tên + mô tả + đơn vị giá), **Album** (kỷ lục, thành tựu 23, sổ sinh vật 9, leaderboard), **Wardrobe** (6 skin), **Tutorial**, **toasts/banners/prompt/objective** chính (hơn 90 luật regex động), màn hình Victory/Game Over, Continue-info, HUD hints.
- Từ điển EN→VI (~420 khoá) + 120+ luật động nhúng trong `js/game3d.js`; Help sheet (tài liệu dài) giữ tiếng Anh.

### 12.5. Bảng xếp hạng (local + server không phụ thuộc)
- Mọi ván thắng được ghi vào `profile.records.runsLog` (20 ván gần nhất) → album hiển thị **Leaderboard local** (top 5 theo ngày giảm dần, cùng ngày ưu tiên thời gian ngắn).
- **`server/server.js`** (Node thuần, 0 dependency): vừa phục vụ game vừa mở API `GET/POST /api/leaderboard`, tự inject `<meta name="dvw-leaderboard" content="/api/leaderboard">` vào `index.html`; lưu `server/leaderboard.json`; validate (day 1–9999, clock, difficulty/mode whitelist, tên ≤16 ký tự, lọc `<>&`), chống trùng (cùng tên + ngày + clock ±45 s), trả `{ok, rank, total, top}`.
- Khi có URL leaderboard (meta hoặc `window.DVW_LEADERBOARD_URL`): thắng → tự POST; album tự GET top 10 + nút **Refresh**, tô sáng dòng của mình; đổi tên người chơi ngay trong album (nút `Name: …`).
- Trên GitHub Pages tĩnh (không có API): không gọi mạng, hiển thị local bests + ghi chú cách bật server → 0 lỗi 404.
- Service worker đã được sửa để **không bao giờ cache `/api/*`** (trước đó gây stale leaderboard).
- Kiểm chứng: chạy `node server/server.js 8780` → thắng Day 12 (Alpha) → POST lưu; thêm Bravo Day 15 qua API → bấm Refresh → danh sách `1 Bravo … Day 15 / 2 Alpha … Day 12`; POST rác trả 400; GET trả JSON đúng.

### 12.6. Mobile portrait chơi được ngay
- Trên thiết bị cảm ứng (pointer coarse) ở chiều dọc ≤900 px: tự thêm `body.allow-portrait` → **bỏ overlay "Rotate your device"**, dùng layout dọc gọn (HUD 2 cột, joystick + nút hành động, tutorial đặt trên prompt). Desktop/khác vẫn giữ overlay nhắc xoay như cũ.
- Kiểm chứng 390×844 (locale vi-VN): tự nhận tiếng Việt, rotate overlay ẩn, title vừa khít (không tràn ngang, không cần cuộn), tutorial & pause & album hiển thị đúng.

### 12.7. Tổng kết kiểm chứng Reach-10
| Bộ test | Kết quả |
| --- | --- |
| `dvw_ten_full.js` (desktop 1280×720) | Tutorial 4 bước bằng input thật ✔; VI/EN chuyển & lưu sau reload ✔; rơi lông + mua 2 áo choàng qua UI (17 mục build, 17 icon) ✔; giảm lạnh/nhiệt theo cloak ✔; co-op (điều khiển P2, P2 tự đánh, quái nhắm P2, tắt/bật) ✔; victory + runsLog + leaderboard local + đổi tên ✔; **0 lỗi console** |
| `ten_server.js` (server 8780) | POST/GET/validate/refresh/anti-dup ✔; album online top 2 ✔ |
| `ten_mobile.js` | Portrait tự động + tiếng Việt tự động ✔; landscape 844×390 vừa khít ✔; title EN/VI 1280×720 không tràn ✔; **0 lỗi** |
| `dvw_final2.js` | Regression desktop/landscape/portrait: 17/17 icon build, 0 ảnh lỗi, 0 overlap, 0 lỗi console ✔ |
| `dvw_opt_sim.js` | Toàn bộ sim gói trước (fence/thorns/boss phase/difficulty/revive/save) vẫn pass ✔ |
| `check_ids.js` / `check_assets.js` | Sạch (chỉ còn id động `lb-*` do JS tạo & 3 icon tham chiếu động) ✔ |


## 13. Gói mở rộng thế giới & Nghề xương (World Expansion + Bonecraft pack)

Mục tiêu: ưu tiên single-player, kéo dài phiên chơi 30–45+ phút, làm thế giới rộng & giàu nội dung hơn dựa trên model có sẵn, thêm vũ khí chế từ xương động vật. Tài liệu thiết kế đầy đủ: `WORLD_EXPANSION.md`.

### 13.1. Thế giới 1.520 m — 5 vòng đai
- Bán kính 460 m → **760 m** (đường kính 1.520 m); thêm 2 vùng: **Bonefields** (470–620 m, lạnh ×2.6) và **Aurora Glacier** (620–760 m, lạnh ×3.0); địa hình gợn núi, màu tuyết, mây sương & sắc trời riêng, vòng sáng phân vùng mới, icon `zone_bones.svg` / `zone_aurora.svg`.
- Thiên nhiên mở rộng theo diện tích: ~1.100 cây (trộn cây chết / cây phủ tuyết theo vùng), 300 tảng đá, 172 mạch khoáng, 118 đồi tuyết, ~600 trang trí; tất cả bằng model Poly Art có sẵn.

### 13.2. 17 địa danh & bản đồ thế giới có sương mù
- 5 **suối nước nóng** (hồi ấm như lửa trại, hơi nước động), 5 **trại bỏ hoang** (lều, cờ, thùng, hòm tiếp tế mở bằng SPACE), **Hang Sói Đầu Đàn**, **Nghĩa địa xương voi ma mút** (4 đống xương + vệ binh), **Tháp Cực Quang** (kết nối: +15 ấm tối đa, lộ toàn bộ địa danh), cùng Đền Thái Dương & 3 rừng lễ hội.
- **Fog of war** lưới 64×64 lưu trong `profile.map.cells`; bản đồ thế giới mở bằng phím **M**, nút **Map** hoặc bấm minimap: thống kê % khám phá, số địa danh, danh sách đã phát hiện (khoảng cách + hướng), bản vẽ 5 vòng đai.
- **Mute đổi sang phím N** để nhường **M** cho bản đồ; cập nhật hints/help/UI.

### 13.3. 5 loài elite mới từ model có sẵn
- **Dire Wolf** (wolf_black), **Ironhide Boar** (boar_red), **Frost Stag** (deer_frost), **Cave Bear** (bear_hero), **Ember Fox** (fox_ember): HP/sát thương/tốc độ riêng, hành vi lãnh thổ/nhút nhát/đàn đêm, rơi xương – lông – gạc – nanh – sắt; bestiary 9 → **14 loài**, thêm thành tựu Apex Hunter.
- Hệ thống sinh thú theo vùng & theo đàn; elite vành đai ngoài chỉ xuất hiện khi người chơi tiến gần; đợt đêm có thêm sói đầu đàn (từ Ngày 6) & gấu hang (từ Ngày 11).

### 13.4. Tài nguyên xương & 6 vũ khí xương + Bone Totem
- **Bone / Antler / Fang** rơi từ thú (chip HUD, thanh tài nguyên xưởng, lưu save + profile).
- **Bone Club** (18 dmg, 0.46 s) · **Bone Spear** (30 dmg, 0.38 s, tầm +1.25 m, xuyên mục tiêu phụ 50%) · **Bone Bow** (22 dmg, 0.62 s, tự bắn tên tới 13 m, săn cả thú) · **Antler War Scythe** (34 dmg, 0.48 s, quét 3 mục tiêu 70%) · **Wolf-Fang Blade** (30 dmg, 0.30 s, hút 14% máu) · **Bear Bone Maul** (52 dmg, 0.66 s, nổ lan 50%, choáng 1 s, đẩy lùi 1.5 m; cần Lò rèn).
- **Bone Totem** (8 xương + 6 gỗ + 1 gạc): làm chậm 30% & tăng 15% sát thương quái trong 15 m.
- Model 3D cầm tay cho từng vũ khí (che rìu gốc của GLB), badge vũ khí trên HUD, xưởng có mục **Bonecraft Weapons** (24 mục build; bấm để trang bị/hoán đổi, xưởng không đóng khi đổi vũ khí).

### 13.5. Nhật ký sinh tồn 17 nhiệm vụ
- Chuỗi nhiệm vụ có thưởng hiển thị trong quest tracker (tên, tiến độ, thanh bar, thưởng): First Hunt → Bonecraft → Spirit Ward → Trailblazer → Hunter's Kit → A Real Camp → Rest & Recover → Thaw the Trio → Deep Freeze → Apex Predator → Bone Artisan → Star Metal → Into the Bonefields → Call of the Aurora → Crown of Bone → Sun Beacon → Break the Endless Winter.
- Thành tựu 23 → **30** (Bone Carver, Bonewright, Spirit Warden, Apex Hunter, Pathfinder, Cartographer, Thermal Therapy); album thêm 3 thẻ kỷ lục (Bones gathered, World explored, Landmarks found) → **14 thẻ**.

### 13.6. Song ngữ EN/VI cho nội dung mới
- Dịch thêm ~130 khoá + ~35 luật động cho vùng mới, tài nguyên, vũ khí & mô tả, 5 loài elite, 17 địa danh, 17 nhiệm vụ, 7 thành tựu, modal Bản đồ, banner/toast phát hiện địa danh.

### 13.7. Kiểm chứng (xem chi tiết ở `WORLD_EXPANSION.md` mục 10)
| Bộ test | Kết quả |
| --- | --- |
| `w_core.js` / `w_core2.js` | 5 vùng, bảng rơi 11 loài, chế/đổi 6 vũ khí qua UI, hiệu ứng từng vũ khí (18 / 30+15 / 22 / 34+24+24 / 30+hồi 4 / 52+26+choáng+đẩy), chuỗi 17 nhiệm vụ — **0 lỗi** |
| `w_world.js` / `w_world2.js` | 17 địa danh + thưởng, hòm/đống xương SPACE, suối nóng, vệ binh, Tháp Cực Quang, fog lưu reload, album 14 thẻ / 30 thành tựu / 14 loài, save/continue, VI — **0 lỗi** |
| `dvw_final2.js`, `dvw_opt_mobile.js`, `ten_mobile.js`, `dvw_opt_ui.js`, `dvw_ten_full.js` | Hồi quy giao diện + chức năng cũ (đã cập nhật kỳ vọng 24 mục build / 30 thành tựu / 14 thẻ; portrait bỏ bước bấm nút xoay máy) — **pass, 0 lỗi** |
| `dvw_opt_sim.js` | Hồi quy cân bằng: Monarch 3 pha 6.0 s (frost gear) & 7.5 s (kite), Alpha sống sót 6.0 s, fence/thorns/charm/revive/save — **pass, 0 lỗi** |
