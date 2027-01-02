# Winter Survival 3D — Frostwilds · UI Art Style Guide

This folder holds every hand-crafted vector art asset used by the game UI (`index.html` + `js/game3d.js`).
All assets are standalone SVG files loaded through `<img src="assets/ui/...">` (or CSS background).

## Art direction

**Cozy premium mobile-game icon style** set in the snowy **Frostwilds** — chunky, toy-like, readable, warm.
Think high-end low-poly / poly-art survival game HUD: chunky rounded silhouettes, dark navy ink outlines,
2–3 tone cel shading, soft highlights, a pinch of snow or frost, and glowing embers.

### Palette (use these exact hex values as the core)
- Outline / ink: `#08131f` (deep navy, never pure black)
- Snow white: `#f4faff`, cool snow shadow `#bfe0f2`, ice highlight `#ffffff`
- Ice blue / teal: `#7fe9f0`, `#3fb8cb`, deep teal `#176078`, `#0d3a4c`
- Ember gold: `#ffe08a`, `#ffc65c`, `#ee9c3c`, burnt orange `#c46824`
- Warm red / coral: `#ef5a4c`, deep red `#a52f31`
- Wood: `#b97a45`, `#8a5630`, dark wood `#5b3820`
- Pine green: `#49b07e`, `#2b7d5d`, deep `#174c3d`
- Steel: `#d7e4f0`, `#9fb3c9`, dark steel `#566b85`
- Stone: `#7f92a8`, `#5d6f86`, dark stone `#3d4b61`
- Frost crystal: `#b8f6ff`, `#63dff2`, `#2f9fc0`
- Magic purple accent (sparingly): `#b58cff`

### Rendering rules for 64×64 icons
1. `viewBox="0 0 64 64"`, `xmlns="http://www.w3.org/2000/svg"`, no `width`/`height` attributes needed (or set `width="64" height="64"`), transparent background.
2. **Fully illustrated object, not a flat glyph.** Give every icon volume: base color mid-tone, a lighter top-left facet/highlight shape, a darker bottom/right shade shape, a crisp specular dot or tiny sparkle where appropriate.
3. **Thick rounded ink outline** around the main silhouette: `stroke="#08131f"` (or a very dark tint of the local color), `stroke-width="2.6"`–`3.4`, `stroke-linejoin="round"`, `stroke-linecap="round"` — consistent across the set so icons feel like one family.
4. Keep the subject centred and inside a safe area of about 5–59 on both axes (no clipped edges). Compose diagonally or straight-on; readable silhouette at **24px** and charming at **96px**.
5. Add small seasonal touches: snow caps (`#f4faff` puffs), frost sparkles, tiny ember particles, snowflakes. Do not over-clutter.
6. **No text, no letters, no numbers, no emoji, no external images/fonts/scripts/foreignObject.** Only pure vector shapes, gradients, clipPaths, masks, simple filters (avoid blur-heavy filters).
7. Unique gradient/clip IDs inside each file are fine (prefix with the icon name, e.g. `id="axeGold"`), because each SVG is loaded as its own document.
8. Warm objects (fire, wood, gold) may use warm hues; cold objects use ice/teal; keep saturation rich but not neon.
9. Soft glow can be faked with translucent radial gradients behind magical items (crystal, sun shard, beacon) instead of filters.
10. Every file must be **valid XML** (single root `<svg>`, quoted attributes, self-closed tags) and under ~12 KB.

### Bigger illustrations
- `hero_crest.svg`: `viewBox="0 0 512 512"` emblem/logo, same style; bold readable silhouette, circular badge composition.
- `avatar_dude.svg`: `viewBox="0 0 128 128"` circular character portrait. Dude = friendly chunky winter camper: blue knit hat with white fur trim & pom-pom, round rosy face, red parka with cream fur collar, snowflakes around, deep-blue circular background.
- `favicon.svg`: `viewBox="0 0 64 64"` simplified crest for the browser tab.

## File list (all inside `assets/ui/`)
- Core UI: `ui_compass.svg`, `ui_restart.svg`, `ui_skull.svg`, `ui_crown.svg`, `ui_snowflake.svg`, `ui_wardrobe.svg`
- System / controls: `act_strike.svg`, `act_use.svg`, `act_eat.svg`, `act_build.svg`, `act_sprint.svg`, `ui_view.svg`, `ui_pause.svg`, `ui_play.svg`, `ui_sound_on.svg`, `ui_sound_off.svg`, `ui_book.svg`, `ui_close.svg`, `ui_rotate.svg`, `ui_map.svg`
- Resources / vitals: `res_wood.svg`, `res_stone.svg`, `res_meat.svg`, `res_cooked.svg`, `res_iron.svg`, `res_crystal.svg`, `res_shard.svg`, `res_bait.svg`, `res_goldfish.svg`, `res_fur.svg`, `res_bone.svg`, `res_antler.svg`, `res_fang.svg`, `stat_health.svg`, `stat_warmth.svg`, `stat_hunger.svg`, `stat_campfire.svg`
- Weather / zones: `wx_day.svg`, `wx_dusk.svg`, `wx_night.svg`, `wx_blood.svg`, `wx_aurora.svg`, `wx_blizzard.svg`, `wx_victory.svg`, `zone_camp.svg`, `zone_pines.svg`, `zone_ruins.svg`, `zone_bones.svg`, `zone_aurora.svg`
- Build & gear (24): `build_fence.svg`, `build_watchtower.svg`, `build_brazier.svg`, `build_cabin.svg`, `build_stone_wall.svg`, `build_flame_tower.svg`, `build_forge.svg`, `build_sun_beacon.svg`, `build_iron_axe.svg`, `build_fur_coat.svg`, `build_frost_axe.svg`, `build_frost_armor.svg`, `build_flamethrower.svg`, `build_forge_shard.svg`, `build_goldfish_charm.svg`, `build_wolf_cloak.svg`, `build_bear_cloak.svg`, `build_bone_totem.svg`, `build_bone_club.svg`, `build_bone_spear.svg`, `build_bone_bow.svg`, `build_antler_scythe.svg`, `build_fang_blade.svg`, `build_bear_maul.svg`
- Zone badges use the same 64×64 circular badge format as `zone_pines.svg`: `zone_bones.svg` (mammoth ribs + tiny skull over icy teal) and `zone_aurora.svg` (aurora ribbons over a crystal spire on violet). `ui_map.svg` is a folded parchment map with a red pin, ink trail and compass sparkle.
- Brand: `hero_crest.svg`, `avatar_dude.svg`, `favicon.svg`, plus PWA app icons `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (rendered from `hero_crest.svg` on a navy rounded tile)
