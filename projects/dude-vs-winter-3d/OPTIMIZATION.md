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
