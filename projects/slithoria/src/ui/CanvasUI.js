import { roundedRect } from "./roundedRect.js";
import { ECONOMY } from "../simulation/Economy.js";
import { imageAsset } from "../art/AssetLoader.js";
import { missionView } from "../progression/MissionView.js";
import { uiCopy } from "./copy.js";
import { BONUS } from "../simulation/BonusSystem.js";
import { ArenaLeaderboard, LEADERBOARD_LIMIT } from "./ArenaLeaderboard.js";
import { drawRewardIcon } from "./RewardIcon.js";
import { reviveRewardLayout } from "./ReviveRewardLayout.js";
import { MenuAtmosphere, hasMenuBackdrop } from "./MenuAtmosphere.js";
import { homeLayout, menuBrandRect, menuBackgroundRect, menuSceneryRect, PANEL_ROWS } from "./HomeLayout.js";
import { HOME_STAGE, homeStageRect, paintHomeStage, homeFoliageQuads } from "./HomeStage.js";
export function hitContains(hit, x, y) { return [hit, ...hit.areas ?? []].some(r => x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h); }
const C = { navy: '#263469', teal: '#7cdd42', paper: '#fff8e5', gold: '#ffce25', coral: '#ff7976', purple: '#b77aef', blue: '#56bbff', muted: '#626c91' };
// Original gallery artwork differs: pineapple is already upright; these other bodies face backwards.
const GALLERY_BODY_ANGLE_OFFSETS = { 9: Math.PI, 18: -Math.PI / 2, 35: Math.PI, 36: Math.PI, 37: Math.PI, 38: Math.PI };
const TEST_DEATH_COPY = { tr: ['Ölüm: Kapalı', 'Ölüm: Açık'], en: ['Death: Off', 'Death: On'], ru: ['Смерть: выкл.', 'Смерть: вкл.'], de: ['Tod: Aus', 'Tod: An'], es: ['Muerte: No', 'Muerte: Sí'], fr: ['Mort : non', 'Mort : oui'], pt: ['Morte: Não', 'Morte: Sim'], ja: ['死亡: オフ', '死亡: オン'] };
const tint = (hex, t) => { const rgb = hex.slice(1).match(/../g).map(v => parseInt(v, 16)); return '#' + rgb.map(v => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)).toString(16).padStart(2, '0')).join(''); };
export class CanvasUI {
    bitmap = document.createElement('canvas');
    labels = document.createElement('canvas');
    revision = 0;
    labelRevision = 0;
    hits = [];
    textOverflow = [];
    pressed = '';
    focus = '';
    width = 1;
    height = 1;
    art = new Map();
    headSilhouettes = new Map();
    backdrop = document.createElement('canvas');
    backdropRevision = 0;
    backdropImage;
    backdropHome = false;
    atmosphere = new MenuAtmosphere(this.backdrop);
    brandAtlas;
    brandQuads = [];
    homeLayout;
    sceneryAtlas;
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    modeArt = [];
    leaderboard = new ArenaLeaderboard();
    ctx = this.bitmap.getContext('2d');
    labelCtx = this.labels.getContext('2d');
    images = new Map();
    kit = new Map();
    sprites = [];
    paintAt = -Infinity;
    signature = '';
    labelsSignature = '';
    labelLayout = [];
    copy = uiCopy('tr');
    model;
    time = 0;
    insets = { top: 12, right: 12, bottom: 12, left: 12 };
    probe;
    constructor() { this.labels.width = 512; this.labels.height = 512; this.probe = document.createElement('div'); this.probe.setAttribute('aria-hidden', 'true'); this.probe.style.cssText = 'position:fixed;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(this.probe); }
    async load(sprites) { this.sprites = sprites; await Promise.all([this.loadSkin(0), this.loadKit(), this.loadArt()]); }
    async loadArt() {
        await Promise.all([
            ...['modes-m3', 'mode-arena-a1', 'result-buttons-b2'].map(async (id) => this.art.set(id, await imageAsset('./assets/ui/warm/' + id + '.png'))),
            ...['background', 'ground', 'front', 'logo', 'hero', 'panel', 'gold', 'purple', 'play', 'pencil', 'chevron'].map(async (id) => this.art.set('fantasy-' + id, await imageAsset('./assets/ui/fantasy/' + id + '.png'))),
        ]);
        this.prepareModeArt();
        this.prepareBrand();
        this.invalidate();
    }
    prepareBrand() {
        const hero = this.art.get('fantasy-hero'), logo = this.art.get('fantasy-logo'), ground = this.art.get('fantasy-ground');
        if (!hero || !logo || !ground)
            return;
        const atlas = document.createElement('canvas');
        atlas.width = HOME_STAGE.width + 4;
        atlas.height = HOME_STAGE.height + 467;
        const c = atlas.getContext('2d');
        c.save();
        c.translate(2, 2);
        paintHomeStage(c, ground, hero);
        c.restore();
        c.drawImage(logo, 2, HOME_STAGE.height + 4, 1400, 461);
        this.brandAtlas = atlas;
        const front = this.art.get('fantasy-front');
        if (front) {
            const scenery = document.createElement('canvas');
            scenery.width = 1404;
            scenery.height = 792;
            scenery.getContext('2d').drawImage(front, 2, 2, 1400, 788);
            this.sceneryAtlas = scenery;
        }
    }
    /** Reuse the selected artwork pixels; labels and actions remain live canvas UI. */
    prepareModeArt() {
        const source = this.art.get('modes-m3'), arena = this.art.get('mode-arena-a1');
        if (!source || !arena)
            return;
        const regions = [{ image: source, x: 64, y: 225, w: 441, h: 418 }, { image: arena, x: 108, y: 308, w: 814, h: 870 }, { image: source, x: 1037, y: 218, w: 427, h: 454 }];
        this.modeArt = regions.map(({ image, x, y, w, h }, i) => {
            const tile = document.createElement('canvas');
            tile.width = w;
            tile.height = h;
            const c = tile.getContext('2d');
            c.drawImage(image, x, y, w, h, 0, 0, w, h);
            // Replace only the preview's printed infinity with adjacent empty sky.
            if (i === 1)
                c.drawImage(arena, 420, 1074, 1, 98, 320, 766, 168, 98);
            // The third preview's fixed ×50 badge must not appear beside the live offer.
            if (i === 2)
                c.drawImage(source, x + w - 1, y + 426, 1, h - 426, 139, 426, w - 139, h - 426);
            return tile;
        });
    }
    modeArtwork(i, x, y, w, h, panel) {
        const image = this.modeArt[i];
        if (!image)
            return;
        const c = this.ctx, k = Math.min(w / image.width, h / image.height), dw = image.width * k, dh = image.height * k, dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
        // Extend only the illustration's empty border pixels behind the live controls.
        // The center keeps its original proportions; no baked preview labels are drawn.
        const xs = [panel.x + 6, dx, dx + dw, panel.x + panel.w - 6], ys = [panel.y + 6, dy, dy + dh, panel.y + panel.h - 6], sx = [0, 0, image.width - 1], sy = [0, 0, image.height - 1], sw = [1, image.width, 1], sh = [1, image.height, 1];
        c.save();
        c.beginPath();
        roundedRect(c, panel.x + 6, panel.y + 6, panel.w - 12, panel.h - 12, 18);
        c.clip();
        for (let row = 0; row < 3; row++)
            for (let col = 0; col < 3; col++) {
                const width = xs[col + 1] - xs[col], height = ys[row + 1] - ys[row];
                if (width > 0 && height > 0)
                    c.drawImage(image, sx[col], sy[row], sw[col], sh[row], xs[col], ys[row], width, height);
            }
        c.restore();
    }
    async loadKit() { await Promise.all(['gear', 'sound', 'mute', 'play', 'pause', 'back', 'next', 'restart', 'home', 'close', 'check'].map(async (name) => { const image = await imageAsset('./assets/ui/' + name + '.png'), canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height; const c = canvas.getContext('2d'); c.drawImage(image, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = C.navy; c.fillRect(0, 0, canvas.width, canvas.height); this.kit.set(name, canvas); })); }
    async loadSkin(id) { await Promise.all(this.sprites.filter(s => s.id === id && (s.kind === 'head' || s.kind === 'body')).map(async (s) => { if (!this.images.has(s.file))
        this.images.set(s.file, await imageAsset('./assets/' + s.file)); })); this.invalidate(); }
    async loadCollectionHeads() { await Promise.all(this.sprites.filter(s => s.kind === 'head' && !this.images.has(s.file)).map(async (s) => this.images.set(s.file, await imageAsset('./assets/' + s.file)))); this.invalidate(); }
    invalidate() { this.paintAt = -Infinity; }
    hit(x, y) { return [...this.hits].reverse().find(h => h.enabled && hitContains(h, x, y)); }
    get animated() { return !this.reducedMotion.matches && this.model?.screen === 'skins' || this.model?.screen === 'play' && this.model.tutorial !== null; }
    box(x, y, w, h, r = 18, fill = C.paper, stroke = C.navy) { const c = this.ctx; c.beginPath(); roundedRect(c, x, y, w, h, Math.min(r, h / 2, w / 2)); c.fillStyle = fill; c.fill(); if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = 2;
        c.stroke();
    } }
    line(value, x, y, size, color = C.navy, align = 'left', bold = false) { const c = this.ctx; c.font = `${bold ? 'bold ' : ''}${size}px Alata, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(value, x, y); }
    shortLine(value, x, y, w, size, color = C.navy) { const c = this.ctx; c.font = `${size}px Alata, sans-serif`; let text = value; while (text.length && c.measureText(text).width > w)
        text = Array.from(text).slice(0, -1).join(''); if (text !== value) {
        while (text.length && c.measureText(text + '…').width > w)
            text = Array.from(text).slice(0, -1).join('');
        text += '…';
    } this.line(text, x, y, size, color); }
    wrap(value, x, y, w, h, size = 16, color = C.navy, align = 'left') {
        const c = this.ctx;
        let lines = [];
        let font = size;
        const make = () => { c.font = `${font}px Alata, sans-serif`; const words = value.split(/\s+/), out = []; let line = ''; for (const word of words) {
            if (c.measureText(word).width > w) {
                if (line) {
                    out.push(line);
                    line = '';
                }
                for (const ch of Array.from(word)) {
                    if (c.measureText(line + ch).width > w && line) {
                        out.push(line);
                        line = '';
                    }
                    line += ch;
                }
            }
            else if (c.measureText(line ? line + ' ' + word : word).width > w && line) {
                out.push(line);
                line = word;
            }
            else
                line += (line ? ' ' : '') + word;
        } if (line)
            out.push(line); return out; };
        do {
            lines = make();
            if (lines.length * font * 1.3 <= h)
                break;
            font -= .5;
        } while (font >= 11);
        if (lines.length * font * 1.3 > h + 1)
            this.textOverflow.push(value);
        lines.forEach((text, i) => this.line(text, x + (align === 'center' ? w / 2 : 0), y + font * .65 + i * font * 1.3, font, color, align));
    }
    display(value, x, y, w, size, color = C.paper, outline = '#3c396c') {
        const c = this.ctx;
        let font = size;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        do {
            c.font = `700 ${font}px Fredoka, Alata, sans-serif`;
            if (c.measureText(value).width <= w)
                break;
            font -= .5;
        } while (font > 10);
        c.lineJoin = 'round';
        c.lineWidth = Math.max(3, font * .12);
        c.strokeStyle = outline;
        c.strokeText(value, x, y + Math.max(1, font * .05));
        c.strokeText(value, x, y);
        c.fillStyle = color;
        c.fillText(value, x, y);
    }
    surface(x, y, w, h, color = C.blue, r = 24) {
        const c = this.ctx;
        this.box(x, y + 6, w, h, r, color === C.gold ? '#b46313' : tint(color, -.5), color === C.gold ? '#754015' : '#283468');
        const g = c.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, color === C.gold ? '#fff179' : tint(color, .42));
        g.addColorStop(.13, color);
        g.addColorStop(1, color === C.gold ? '#f5a20d' : tint(color, -.16));
        c.fillStyle = g;
        c.beginPath();
        roundedRect(c, x, y, w, h, Math.min(r, w / 2, h / 2));
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = tint(color, .75);
        c.stroke();
        c.beginPath();
        roundedRect(c, x + 5, y + 5, w - 10, h - 10, Math.max(3, Math.min(r - 4, (w - 10) / 2, (h - 10) / 2)));
        c.strokeStyle = '#ffffff29';
        c.lineWidth = 2;
        c.stroke();
    }
    star(x, y, r, color = C.gold) { const c = this.ctx; c.save(); c.lineJoin = 'round'; c.translate(x, y); c.beginPath(); for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .46 : r;
        i ? c.lineTo(Math.cos(a) * d, Math.sin(a) * d) : c.moveTo(0, -r);
    } c.closePath(); c.fillStyle = color; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff4b1'; c.stroke(); c.restore(); }
    button(id, title, x, y, w, h = 48, color = C.gold, enabled = true, icon, hold = false, opacity = 1) {
        const c = this.ctx, down = this.pressed === id, dy = down ? 4 : 0;
        this.hits.push({ id, x, y, w, h, enabled, hold });
        c.save();
        c.globalAlpha = opacity;
        if (!enabled)
            c.globalAlpha *= .55;
        this.surface(x, y + dy, w, h - dy, color, Math.min(21, h * .3));
        this.box(x + 6, y + 5 + dy, w - 12, Math.max(3, (h - dy) * .36), Math.min(15, h * .2), '#ffffff3c', '');
        if (icon)
            this.icon(icon, title ? x + 26 : x + w / 2, y + h / 2 + dy / 2, icon === 'ad' ? Math.min(39, Math.max(32, h * .75)) / 2 : Math.min(h * .29, w * .28), color === C.gold ? '#935009' : C.navy);
        if (title)
            this.display(title, x + w / 2 + (icon ? 16 : 0), y + h / 2 + dy / 2, w - (icon ? 56 : 18), Math.min(h * .49, 26), C.paper, color === C.gold ? '#9f500a' : '#384372');
        if (this.focus === id) {
            c.strokeStyle = '#fff';
            c.lineWidth = 3;
            c.beginPath();
            roundedRect(c, x + 5, y + 5, w - 10, h - 10, 12);
            c.stroke();
        }
        c.restore();
    }
    icon(kind, x, y, r, color = C.navy, rewardVariant = 'K3') {
        if (kind === 'snake') {
            this.snakeIcon(x, y, r);
            return;
        }
        if (kind === 'ad') {
            drawRewardIcon(this.ctx, x, y, r * 2, rewardVariant);
            return;
        }
        const c = this.ctx, asset = this.kit.get(kind);
        if (asset && color === C.navy) {
            const k = 2 * r / Math.max(asset.width, asset.height);
            c.drawImage(asset, x - asset.width * k / 2, y - asset.height * k / 2, asset.width * k, asset.height * k);
            return;
        }
        c.save();
        c.translate(x, y);
        c.strokeStyle = color;
        c.fillStyle = color;
        c.lineWidth = Math.max(2, r * .18);
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.beginPath();
        if (kind === 'skull') {
            c.moveTo(-r * .5, r * .25);
            c.bezierCurveTo(-r * 1.4, -r * .1, -r * .7, -r, 0, -r);
            c.bezierCurveTo(r * .7, -r, r * 1.4, -r * .1, r * .5, r * .25);
            c.lineTo(r * .5, r * .8);
            c.lineTo(-r * .5, r * .8);
            c.closePath();
            c.stroke();
            c.beginPath();
            c.arc(-r * .32, -r * .1, r * .16, 0, Math.PI * 2);
            c.arc(r * .32, -r * .1, r * .16, 0, Math.PI * 2);
            c.fill();
        }
        else if (kind === 'check') {
            c.moveTo(-r * .8, 0);
            c.lineTo(-r * .2, r * .6);
            c.lineTo(r * .85, -r * .7);
            c.lineWidth = Math.max(3, r * .3);
            c.stroke();
        }
        else if (kind === 'home') {
            c.moveTo(-r, -r * .1);
            c.lineTo(0, -r);
            c.lineTo(r, -r * .1);
            c.lineTo(r * .7, -r * .1);
            c.lineTo(r * .7, r * .8);
            c.lineTo(r * .15, r * .8);
            c.lineTo(r * .15, r * .1);
            c.lineTo(-r * .25, r * .1);
            c.lineTo(-r * .25, r * .8);
            c.lineTo(-r * .7, r * .8);
            c.lineTo(-r * .7, -r * .1);
            c.closePath();
            c.fill();
        }
        else if (kind === 'restart') {
            c.arc(0, 0, r * .78, -1, Math.PI * 1.6);
            c.stroke();
            c.beginPath();
            c.moveTo(0, -r * 1.15);
            c.lineTo(r * .5, -r * .7);
            c.lineTo(0, -r * .25);
            c.closePath();
            c.fill();
        }
        else if (kind === 'star') {
            this.star(0, 0, r, color);
        }
        else if (kind === 'clock') {
            c.arc(0, 0, r, 0, Math.PI * 2);
            c.moveTo(0, -r * .6);
            c.lineTo(0, 0);
            c.lineTo(r * .4, r * .3);
            c.stroke();
        }
        else if (kind === 'lock') {
            roundedRect(c, -r * .65, -r * .1, r * 1.3, r, 3);
            c.fill();
            c.beginPath();
            c.arc(0, -r * .15, r * .46, Math.PI, 0);
            c.stroke();
        }
        else if (kind === 'next') {
            c.moveTo(-r * .5, -r * .8);
            c.lineTo(r * .5, 0);
            c.lineTo(-r * .5, r * .8);
            c.stroke();
        }
        else if (kind === 'help') {
            this.display('?', 0, 1, r * 2, r * 2.5, C.paper, '#7851b0');
        }
        else if (kind === 'pencil') {
            c.rotate(-.7);
            c.fillRect(-r * .25, -r, r * .5, r * 1.55);
            c.moveTo(-r * .25, r * .65);
            c.lineTo(0, r);
            c.lineTo(r * .25, r * .65);
            c.fill();
        }
        else if (kind === 'heart') {
            c.moveTo(0, r * .85);
            c.bezierCurveTo(-r * 1.7, -r * .25, -r * .5, -r * 1.6, 0, -r * .55);
            c.bezierCurveTo(r * .5, -r * 1.6, r * 1.7, -r * .25, 0, r * .85);
            c.fill();
        }
        else if (kind === 'play') {
            c.moveTo(-r * .5, -r);
            c.lineTo(r, r * .05);
            c.lineTo(-r * .5, r);
            c.closePath();
            c.fill();
        }
        else if (kind === 'plus') {
            c.moveTo(-r * .75, 0);
            c.lineTo(r * .75, 0);
            c.moveTo(0, -r * .75);
            c.lineTo(0, r * .75);
            c.lineWidth = Math.max(3, r * .28);
            c.stroke();
        }
        else if (kind === 'back') {
            c.moveTo(r * .6, -r * .8);
            c.lineTo(-r * .5, 0);
            c.lineTo(r * .6, r * .8);
            c.stroke();
        }
        else if (kind === 'bolt') {
            c.moveTo(r * .25, -r);
            c.lineTo(-r * .7, r * .15);
            c.lineTo(r * .05, r * .15);
            c.lineTo(-r * .2, r);
            c.lineTo(r * .8, -r * .2);
            c.lineTo(0, -r * .2);
            c.closePath();
            c.fill();
        }
        else if (kind === 'gear') {
            for (let i = 0; i < 16; i++) {
                const a = i * Math.PI / 8, d = r * (i % 2 ? .74 : 1);
                i ? c.lineTo(Math.cos(a) * d, Math.sin(a) * d) : c.moveTo(d, 0);
            }
            c.closePath();
            c.stroke();
            c.beginPath();
            c.arc(0, 0, r * .3, 0, Math.PI * 2);
            c.stroke();
        }
        else if (kind === 'crown') {
            c.moveTo(-r, -r * .6);
            c.lineTo(-r * .65, r * .7);
            c.lineTo(r * .65, r * .7);
            c.lineTo(r, -r * .6);
            c.lineTo(r * .35, 0);
            c.lineTo(0, -r);
            c.lineTo(-r * .35, 0);
            c.closePath();
            c.fill();
        }
        else if (kind === 'globe') {
            c.arc(0, 0, r, 0, Math.PI * 2);
            c.moveTo(-r, 0);
            c.lineTo(r, 0);
            c.stroke();
            c.beginPath();
            c.ellipse(0, 0, r * .45, r, 0, 0, Math.PI * 2);
            c.stroke();
        }
        else if (kind === 'sound' || kind === 'mute') {
            c.moveTo(-r * .8, -r * .3);
            c.lineTo(-r * .2, -r * .3);
            c.lineTo(r * .3, -r * .8);
            c.lineTo(r * .3, r * .8);
            c.lineTo(-r * .2, r * .3);
            c.lineTo(-r * .8, r * .3);
            c.closePath();
            c.stroke();
            c.beginPath();
            c.arc(r * .3, 0, r * .75, -1, 1);
            c.stroke();
            if (kind === 'mute') {
                c.beginPath();
                c.moveTo(-r, r);
                c.lineTo(r, -r);
                c.stroke();
            }
        }
        else if (kind === 'pause') {
            c.fillRect(-r * .6, -r, r * .4, r * 2);
            c.fillRect(r * .2, -r, r * .4, r * 2);
        }
        else {
            c.arc(0, 0, r, 0, Math.PI * 2);
            c.stroke();
        }
        c.restore();
    }
    head(id, x, y, r) { const s = this.sprites.find(s => s.id === id && s.kind === 'head'), image = s && this.images.get(s.file); if (!s || !image)
        return; const c = this.ctx, k = r / (s.coreRadius ?? 96); c.save(); c.translate(x, y); c.rotate(Math.PI / 2); c.scale(k, k); c.drawImage(image, -s.pivot[0], -s.pivot[1]); c.restore(); }
    snake(id, x, y, w, h, motion = true, fitWidth = 150, bodyAngleOffset = 0, headScale = 1) {
        motion = motion && !this.reducedMotion.matches;
        const c = this.ctx, scale = Math.min(w / fitWidth, h / 280), head = this.sprites.find(s => s.id === id && s.kind === 'head'), body = this.sprites.find(s => s.id === id && s.kind === 'body');
        if (!head || !body)
            return;
        const part = (s, px, py, r, angle = Math.PI / 2) => { const img = this.images.get(s.file); if (!img)
            return; const k = r / (s.coreRadius ?? 96); c.save(); c.translate(px, py); c.rotate(angle); c.scale(k, k); c.drawImage(img, -s.pivot[0], -s.pivot[1]); c.restore(); };
        const sway = (i) => motion ? Math.sin(this.time * .0025 - i * .5) * (5 + i * 3) * scale : 0;
        const driftX = motion ? Math.sin(this.time * .0011) * 3 * scale : 0, driftY = motion ? Math.sin(this.time * .00145 + .7) * 4 * scale : 0, headX = motion ? Math.sin(this.time * .0025 + .48) * 5 * scale : 0, headY = (57 + (motion ? Math.sin(this.time * .0021 + .9) * 2.5 : 0)) * scale;
        c.save();
        c.translate(x + w / 2 + driftX, y + (h - 264 * scale) / 2 + driftY);
        for (let i = 4; i >= 0; i--) {
            const px = sway(i), py = (99 + i * 29) * scale, frontX = i ? sway(i - 1) : headX, frontY = i ? (99 + (i - 1) * 29) * scale : headY;
            // Match the head's front-facing UI pose while following the preview's sway.
            part(body, px, py, 22.5 * (1 - i * .055) * scale, Math.atan2(frontY - py, frontX - px) + Math.PI + bodyAngleOffset);
        }
        const neckX = sway(0), neckY = 99 * scale, headTilt = Math.atan2(headX - neckX, neckY - headY) * .32;
        part(head, headX, headY, 27 * scale * headScale, Math.PI / 2 + headTilt);
        c.restore();
    }
    podium(id, x, y, w, h, motion = false) {
        const c = this.ctx, cx = x + w / 2, baseY = y + h - 13, r = Math.min(w * .33, h * .3), depth = Math.min(12, h * .08);
        c.save();
        c.fillStyle = '#12244455';
        c.beginPath();
        c.ellipse(cx, baseY + depth + 5, r * 1.08, depth * .65, 0, 0, Math.PI * 2);
        c.fill();
        this.box(cx - r, baseY, r * 2, depth + 3, depth * .5, '#9375d7', '');
        c.fillStyle = '#b49bed';
        c.beginPath();
        c.ellipse(cx, baseY + depth, r, depth, 0, 0, Math.PI * 2);
        c.fill();
        const g = c.createLinearGradient(cx - r, baseY - depth, cx + r, baseY + depth);
        g.addColorStop(0, '#e2efff');
        g.addColorStop(1, '#9de8ff');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(cx, baseY, r, depth, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#f0eaff';
        c.lineWidth = 2;
        c.stroke();
        this.snake(id, x, y + h * .105, w, h - 13, motion, 90);
        c.restore();
    }
    sheet(x, y, w, h) { const c = this.ctx; this.box(x, y + 7, w, h, 28, '#101b3b80', ''); const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#365d9ced'); g.addColorStop(1, '#263564f5'); c.fillStyle = g; c.beginPath(); roundedRect(c, x, y, w, h, 28); c.fill(); c.lineWidth = 2; c.strokeStyle = '#92ceff'; c.stroke(); }
    roundNavigation(id, x, y, size = 44) { const m = this.model; this.button(id, '', x, y, size, size, id === 'skins' ? C.purple : id === 'settings' ? C.blue : C.gold, true, id === 'skins' ? undefined : id === 'settings' ? 'gear' : 'home'); if (id === 'skins')
        this.head(m.progress?.data.prefs.skin ?? 0, x + size / 2, y + size / 2, size * .3); }
    /** One recognizable head-and-body illustration across HUD, modes and results. */
    snakeIcon(x, y, r) {
        const c = this.ctx;
        c.save();
        c.translate(x, y);
        c.scale(r / 18, r / 18);
        const body = this.sprites.find(s => s.id === 0 && s.kind === 'body'), image = body && this.images.get(body.file);
        if (body && image)
            for (const [px, py, radius] of [[-19, 8, 5], [-12, 8, 7], [-4, 5, 8], [3, 0, 9]]) {
                c.save();
                c.translate(px, py);
                c.rotate(Math.PI / 2);
                const k = radius / (body.coreRadius ?? 96);
                c.scale(k, k);
                c.drawImage(image, -body.pivot[0], -body.pivot[1]);
                c.restore();
            }
        this.head(0, 10, -5, 12);
        c.restore();
    }
    /** Shared vector artwork for the arena pickup atlas and its active HUD badge. */
    bonusIcon(kind, x, y, r, c = this.ctx) {
        c.save();
        c.translate(x, y);
        c.scale(r / 30, r / 30);
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.fillStyle = '#15346350';
        c.beginPath();
        c.ellipse(0, 5, 30, 29, 0, 0, Math.PI * 2);
        c.fill();
        const g = c.createLinearGradient(0, -28, 0, 28);
        g.addColorStop(0, kind === 'magnet' ? '#9af7ff' : '#fff39c');
        g.addColorStop(.5, kind === 'magnet' ? '#3dbddd' : '#ffd444');
        g.addColorStop(1, kind === 'magnet' ? '#248fbe' : '#f2a426');
        c.fillStyle = g;
        c.strokeStyle = '#214579';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, 28, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.strokeStyle = kind === 'magnet' ? '#d3ffff' : '#fff8cd';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 25, Math.PI, Math.PI * 1.9);
        c.stroke();
        if (kind === 'magnet') {
            c.rotate(-.16);
            c.beginPath();
            c.moveTo(-17, -16);
            c.lineTo(-17, 2);
            c.bezierCurveTo(-17, 23, 17, 23, 17, 2);
            c.lineTo(17, -16);
            c.lineTo(7, -16);
            c.lineTo(7, 2);
            c.bezierCurveTo(7, 10, -7, 10, -7, 2);
            c.lineTo(-7, -16);
            c.closePath();
            c.fillStyle = '#ff6a77';
            c.strokeStyle = '#a92f64';
            c.lineWidth = 2;
            c.fill();
            c.stroke();
            c.fillStyle = '#fff8e5';
            c.fillRect(-16, -15, 8, 7);
            c.fillRect(8, -15, 8, 7);
            c.strokeStyle = '#fff5ce';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(-12, 3);
            c.quadraticCurveTo(-11, 14, 0, 14);
            c.stroke();
            c.strokeStyle = '#fff9bd';
            c.lineWidth = 2.5;
            for (const dx of [-11, 11]) {
                c.beginPath();
                c.moveTo(dx, -25);
                c.lineTo(dx, -21);
                c.stroke();
            }
            c.beginPath();
            c.moveTo(-2, -20);
            c.lineTo(2, -20);
            c.moveTo(0, -22);
            c.lineTo(0, -18);
            c.stroke();
        }
        else {
            c.font = '700 33px Fredoka, Alata, sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.lineWidth = 4;
            c.strokeStyle = '#8a4da1';
            c.strokeText('2×', 0, 1);
            c.fillStyle = '#fff9ee';
            c.fillText('2×', 0, 0);
            c.fillStyle = '#ffffff';
            for (const [sx, sy] of [[-17, -16], [18, 17]]) {
                c.beginPath();
                c.moveTo(sx, sy - 4);
                c.lineTo(sx + 1.5, sy - 1.5);
                c.lineTo(sx + 4, sy);
                c.lineTo(sx + 1.5, sy + 1.5);
                c.lineTo(sx, sy + 4);
                c.lineTo(sx - 1.5, sy + 1.5);
                c.lineTo(sx - 4, sy);
                c.lineTo(sx - 1.5, sy - 1.5);
                c.closePath();
                c.fill();
            }
        }
        c.restore();
    }
    bonusStatus(kind, ticks, x, y) {
        const c = this.ctx;
        this.bonusIcon(kind, x, y, 20);
        c.strokeStyle = '#19365c';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(x, y, 24, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = kind === 'magnet' ? '#88f0ff' : '#ffe871';
        c.lineWidth = 3;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, ticks / BONUS.durationTicks));
        c.stroke();
        this.box(x - 15, y + 18, 30, 19, 8, '#20395e', '');
        this.display(String(Math.ceil(ticks / 60)), x, y + 27, 26, 14, C.paper, '#20395e');
    }
    /** Larger, filled illustrations keep result metrics readable on a phone. */
    resultIcon(kind, x, y, r) {
        if (kind === 'snake') {
            this.snakeIcon(x, y, r);
            return;
        }
        const c = this.ctx;
        c.save();
        c.translate(x, y);
        c.scale(r / 18, r / 18);
        if (kind === 'clock') {
            c.beginPath();
            c.arc(0, 0, 17, 0, Math.PI * 2);
            c.fillStyle = '#fff8e5';
            c.fill();
            c.strokeStyle = '#79caff';
            c.lineWidth = 3;
            c.stroke();
            c.strokeStyle = '#325281';
            c.lineCap = 'round';
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(0, -10);
            c.lineTo(0, 0);
            c.lineTo(7, 4);
            c.stroke();
            c.fillStyle = '#325281';
            c.beginPath();
            c.arc(0, 0, 2.5, 0, Math.PI * 2);
            c.fill();
        }
        else {
            c.beginPath();
            c.moveTo(-9, 5);
            c.bezierCurveTo(-23, 0, -14, -16, 0, -16);
            c.bezierCurveTo(14, -16, 23, 0, 9, 5);
            c.lineTo(9, 13);
            c.quadraticCurveTo(0, 17, -9, 13);
            c.closePath();
            c.fillStyle = '#fff0e4';
            c.fill();
            c.strokeStyle = '#ff9b96';
            c.lineWidth = 3;
            c.stroke();
            c.fillStyle = '#704666';
            for (const px of [-6, 6]) {
                c.beginPath();
                c.ellipse(px, -2, 3.5, 4, 0, 0, Math.PI * 2);
                c.fill();
            }
            c.beginPath();
            c.moveTo(0, 3);
            c.lineTo(-2, 7);
            c.lineTo(2, 7);
            c.fill();
            c.strokeStyle = '#704666';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(-3, 11);
            c.lineTo(-3, 15);
            c.moveTo(3, 11);
            c.lineTo(3, 15);
            c.stroke();
        }
        c.restore();
    }
    background() {
        const w = this.width, h = this.height, home = this.model.screen === 'home', img = this.art.get('fantasy-background'), canvas = this.backdrop;
        if (canvas.width === this.bitmap.width && canvas.height === this.bitmap.height && this.backdropImage === img && this.backdropHome === home && this.backdropRevision)
            return;
        canvas.width = this.bitmap.width;
        canvas.height = this.bitmap.height;
        this.backdropImage = img;
        this.backdropHome = home;
        const c = canvas.getContext('2d');
        c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
        if (img) {
            const k = Math.max(w / img.width, h / img.height) * 1.015;
            c.save();
            if (home)
                c.filter = 'blur(1.4px)';
            c.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
            c.restore();
        }
        else {
            c.fillStyle = '#358cee';
            c.fillRect(0, 0, w, h);
        }
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, home ? '#0d245300' : '#325bbddd');
        g.addColorStop(1, home ? '#072c5038' : '#283c89d9');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        this.backdropRevision++;
    }
    menuLayer(now) {
        if (!hasMenuBackdrop(this.model?.screen))
            return undefined;
        const reduced = this.reducedMotion.matches, layer = this.atmosphere.frame(this.backdropRevision, now, this.width, this.height, reduced);
        layer.backgroundBox = this.model.screen === 'home' ? menuBackgroundRect(this.width, this.height, now, reduced) : undefined;
        layer.brand = undefined;
        layer.scenery = undefined;
        if (this.model.screen === 'home') {
            if (this.sceneryAtlas) {
                const b = menuSceneryRect(this.width, this.height, now, .8, reduced);
                layer.scenery = { atlas: this.sceneryAtlas, ...homeFoliageQuads(b) };
            }
            // The fantasy landscape already has glints; keep moving foreground lights sparse.
            layer.quads.length = Math.min(layer.quads.length, 6 * 8);
            if (!this.model.editing && this.brandAtlas && this.homeLayout) {
                this.brandQuads.length = 0;
                for (const kind of ['hero', 'logo']) {
                    const b = kind === 'hero' ? homeStageRect(this.homeLayout.hero, now, reduced) : menuBrandRect(this.homeLayout.logo, 'logo', now, reduced), aw = this.brandAtlas.width, ah = this.brandAtlas.height;
                    const region = kind === 'hero' ? [2 / aw, 2 / ah, HOME_STAGE.width / aw, HOME_STAGE.height / ah] : [2 / aw, (HOME_STAGE.height + 4) / ah, 1400 / aw, 461 / ah];
                    this.brandQuads.push(b.x, b.y, b.w, b.h, ...region);
                }
                layer.brand = { atlas: this.brandAtlas, quads: this.brandQuads };
            }
        }
        return layer;
    }
    drawMenuFallback(c) {
        const menu = this.menuLayer(0);
        if (!menu)
            return;
        c.drawImage(this.backdrop, 0, 0, this.width, this.height);
        const scenery = (quads) => { const a = menu.scenery.atlas; for (let i = 0; i < quads.length; i += 8) {
            const [x, y, w, h, u, v, uw, vh] = quads.slice(i, i + 8);
            c.drawImage(a, u * a.width, v * a.height, uw * a.width, vh * a.height, x, y, w, h);
        } };
        if (menu.scenery)
            scenery(menu.scenery.mid);
        if (menu.brand)
            for (let i = 0; i < menu.brand.quads.length; i += 8) {
                const [x, y, w, h, u, v, uw, vh] = menu.brand.quads.slice(i, i + 8), a = menu.brand.atlas;
                c.drawImage(a, u * a.width, v * a.height, uw * a.width, vh * a.height, x, y, w, h);
            }
        if (menu.scenery)
            scenery(menu.scenery.front);
    }
    header(title, back = true) { const { left, right, top } = this.insets; if (back)
        this.button('back', '', left, top, 44, 44, C.gold, true, 'back'); const x = left + (back ? 58 : 0), w = this.width - x - right - 60; this.display(title, x + w / 2, top + 24, w, Math.min(34, this.width * .055)); }
    paint(m, now, width, height) {
        const signature = [m.adTimedOut, m.adDisclosure, m.screen, m.locale, m.preview, m.busy, m.skinBusy, m.countdown, m.editing, m.nameDraft, m.notice, m.error, m.testDeathEnabled, m.newSkinNotice, this.pressed, this.focus].join('|');
        if (width === this.width && height === this.height && signature === this.signature && now - this.paintAt < (this.animated ? 50 : 200))
            return false;
        this.paintAt = now;
        this.signature = signature;
        this.width = width;
        this.height = height;
        this.model = m;
        this.copy = uiCopy(m.locale);
        this.time = now;
        this.hits = [];
        this.textOverflow = [];
        const safe = getComputedStyle(this.probe);
        this.insets = { top: Math.max(10, parseFloat(safe.paddingTop) || 0), right: Math.max(12, parseFloat(safe.paddingRight) || 0), bottom: Math.max(12, parseFloat(safe.paddingBottom) || 0), left: Math.max(12, parseFloat(safe.paddingLeft) || 0) };
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5, 1400 / Math.max(width, height));
        if (this.bitmap.width !== Math.round(width * dpr) || this.bitmap.height !== Math.round(height * dpr)) {
            this.bitmap.width = Math.round(width * dpr);
            this.bitmap.height = Math.round(height * dpr);
        }
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.ctx.clearRect(0, 0, width, height);
        if (hasMenuBackdrop(m.screen))
            this.background();
        if (m.screen === 'home')
            this.home();
        else if (m.screen === 'modes')
            this.modes();
        else if (m.screen === 'skins')
            this.skins();
        else if (m.screen === 'settings')
            this.settings();
        else if (m.screen === 'languages')
            this.languages();
        else if (m.screen === 'play')
            this.hud();
        else if (m.screen === 'result' || m.screen === 'pause')
            this.result();
        else {
            this.wrap(m.screen === 'loading' ? this.copy.loading : m.error || this.copy.error, 24, height * .4, width - 48, 120, 22, C.paper, 'center');
            if (m.screen === 'error')
                this.button('reload', this.copy.reloadPage, width / 2 - 120, height * .7, 240);
        }
        if (m.busy) {
            this.ctx.fillStyle = '#102f4670';
            this.ctx.fillRect(0, 0, width, height);
            this.wrap(this.copy.loading, 20, height / 2 - 20, width - 40, 70, 24, C.paper, 'center');
        }
        if (m.adTimedOut) {
            this.hits = [];
            this.ctx.fillStyle = '#102039f5';
            this.ctx.fillRect(0, 0, width, height);
            const pw = Math.min(480, width - 48), x = (width - pw) / 2;
            this.wrap(this.copy.rewardStalled, x, Math.max(20, height / 2 - 96), pw, 100, 20, C.paper, 'center');
            this.button('reload', this.copy.reloadPage, width / 2 - Math.min(140, pw / 2), height / 2 + 30, Math.min(280, pw), 48);
        }
        // Only explicitly local builds provide a diagnostic label.
        if (m.fps) {
            this.box(width - this.insets.right - 71, height - this.insets.bottom - 24, 71, 24, 8, '#102f46d9', '');
            this.line(m.fps, width - this.insets.right - 35, height - this.insets.bottom - 12, 12, C.paper, 'center');
        }
        this.revision++;
        return true;
    }
    /** Keep branding and navigation in one centered composition at every aspect ratio. */
    home() {
        const m = this.model;
        if (m.editing) {
            this.nameEditor();
            return;
        }
        const layout = this.homeLayout = homeLayout(this.width, this.height, this.insets, m.goal >= 0), p = layout.panel, g = layout.gear;
        this.button('settings', '', g.x, g.y, g.w, g.h, C.gold, !m.busy, 'gear');
        this.fantasyPanel(p);
        for (const [r, draw] of [[p.name, this.homeName], [p.score, this.homeBestScore], [p.play, this.homePlayButton], [p.skins, this.homeSkinButton], [p.mission, this.homeMission]])
            if (r)
                draw.call(this, r.x, r.y, r.w, r.h);
        if (layout.tagline) {
            const t = layout.tagline;
            this.ctx.save();
            this.ctx.shadowColor = '#102f54';
            this.ctx.shadowBlur = 5;
            this.display(this.copy.tip, t.x + t.w / 2, t.y + t.h / 2, t.w, Math.min(20, t.w * .036), '#fff9ef', '#383063');
            this.ctx.restore();
        }
    }
    fantasyPanel(p) {
        const image = this.art.get('fantasy-panel');
        if (!image)
            return;
        for (let i = 0; i < PANEL_ROWS.length - 1; i++) {
            const h = p.bands[i + 1] - p.bands[i];
            if (h <= 0)
                continue;
            // Exact adjacent boundaries avoid transparent seams between independently sized rows.
            this.ctx.drawImage(image, 0, PANEL_ROWS[i] * image.height / 1402, image.width, (PANEL_ROWS[i + 1] - PANEL_ROWS[i]) * image.height / 1402, p.x, p.bands[i], p.w, h + .25);
        }
    }
    fantasyIcon(id, x, y, size) {
        const image = this.art.get('fantasy-' + id);
        if (!image)
            return;
        const k = size / Math.max(image.width, image.height);
        this.ctx.drawImage(image, x - image.width * k / 2, y - image.height * k / 2, image.width * k, image.height * k);
    }
    fantasyButton(id, art, x, y, w, h) {
        const c = this.ctx, image = this.art.get('fantasy-' + art), down = this.pressed === id ? 3 : 0;
        this.hits.push({ id, x, y, w, h, enabled: !this.model.busy });
        if (image) {
            const cap = image.height * .58, edge = Math.min(w * .22, (h - down) * .58);
            c.drawImage(image, 0, 0, cap, image.height, x, y + down, edge, h - down);
            c.drawImage(image, cap, 0, image.width - cap * 2, image.height, x + edge, y + down, w - edge * 2, h - down);
            c.drawImage(image, image.width - cap, 0, cap, image.height, x + w - edge, y + down, edge, h - down);
        }
        if (this.focus === id) {
            c.strokeStyle = '#fff';
            c.lineWidth = 3;
            c.beginPath();
            roundedRect(c, x + 5, y + 5, w - 10, h - 10, h * .4);
            c.stroke();
        }
    }
    homePanel(x, y, w, h, dark = false) {
        const c = this.ctx;
        this.box(x, y + 6, w, h, 26, '#1b376e55', '');
        const g = c.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, dark ? '#263f75f5' : '#376ac6ee');
        g.addColorStop(1, dark ? '#192c57f5' : '#244992ee');
        c.fillStyle = g;
        c.beginPath();
        roundedRect(c, x, y, w, h, 26);
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = dark ? '#789bcd' : '#91c5fa';
        c.stroke();
        c.beginPath();
        roundedRect(c, x + 5, y + 5, w - 10, h - 10, 21);
        c.strokeStyle = '#ffffff17';
        c.lineWidth = 1;
        c.stroke();
    }
    homeName(x, y, w, h) {
        const m = this.model, down = this.pressed === 'name' ? 2 : 0;
        this.line(this.copy.name, x + 14, y + h * .25 + down, Math.min(17, h * .26), '#96ecf7');
        this.shortLine(m.progress?.data.prefs.name ?? 'Snake', x + 14, y + h * .68 + down, w - 64, Math.min(29, h * .4), C.paper);
        this.fantasyIcon('pencil', x + w - 24, y + h * .5 + down, Math.min(30, h * .49));
        this.hits.push({ id: 'name', x, y, w, h, enabled: !m.busy });
        if (this.focus === 'name') {
            this.ctx.strokeStyle = '#fff4b5';
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
        }
    }
    homeBestScore(x, y, w, h) {
        const score = Math.max(0, Math.round(this.model.progress?.data.stats.bestScore ?? 0));
        this.display(this.copy.best + '  ' + score, x + w / 2 + 10, y + h / 2, w - 40, Math.min(26, h * .68), '#fff4c6', '#16425d');
        this.icon('crown', x + 18, y + h / 2, Math.min(13, h * .34), '#ffdc58');
    }
    homePlayButton(x, y, w, h) {
        this.fantasyButton('play', 'gold', x, y, w, h);
        const down = this.pressed === 'play' ? 3 : 0;
        this.fantasyIcon('play', x + Math.min(46, w * .105), y + h / 2 + down, Math.min(48, h * .48));
        this.display(this.copy.play, x + w / 2 + 8, y + h * .47 + down, w - 74, Math.min(57, h * .55), C.paper, '#985016');
    }
    homeSkinButton(x, y, w, h) {
        const m = this.model, id = m.progress?.data.prefs.skin ?? 0, skin = m.catalog[id], down = this.pressed === 'skins' ? 3 : 0;
        this.fantasyButton('skins', 'purple', x, y, w, h);
        const r = Math.min(32, h * .34), cx = x + 16 + r, cy = y + h / 2 + down;
        this.head(id, cx, cy, r * .92);
        const label = m.locale === 'tr' ? 'Skinler' : this.copy.collection, tx = x + 2 * r + 30, tw = w - 2 * r - 72;
        this.display(label, tx + tw / 2, y + h * .35 + down, tw, Math.min(34, h * .39), C.paper, '#59377f');
        this.display(skin?.name[m.locale] ?? '', tx + tw / 2, y + h * .72 + down, tw, Math.min(19, h * .24), '#fff1d8', '#59377f');
        this.fantasyIcon('chevron', x + w - 24, cy, Math.min(30, h * .34));
    }
    /** Mission status is informational; the skin button owns collection navigation. */
    homeMission(x, y, w, h) {
        const m = this.model, skin = m.catalog[m.goal], p = m.progress;
        if (!skin || !p)
            return;
        const mission = missionView(skin, p, m.locale);
        if (!mission)
            return;
        const title = Math.min(18, h * .22), bar = h * 34 / 142;
        this.shortLine(skin.name[m.locale], x, y + title * .65, w * .74, title, '#fff4d9');
        this.line(Math.round(mission.ratio * 100) + '%', x + w, y + title * .65, title * .88, '#d7f4ff', 'right');
        this.wrap(mission.text, x, y + title + 2, w, h - title - bar - 4, Math.min(15, h * .2), '#d2f3ff', 'left');
        this.box(x, y + h - bar, w, bar, bar / 2, '#053b5d', '');
        if (mission.ratio > 0) {
            const c = this.ctx, g = c.createLinearGradient(x, y + h - bar, x, y + h);
            g.addColorStop(0, '#d9ff7a');
            g.addColorStop(1, '#72d529');
            c.fillStyle = g;
            c.beginPath();
            roundedRect(c, x, y + h - bar, Math.max(bar, w * Math.min(1, mission.ratio)), bar, bar / 2);
            c.fill();
        }
    }
    nameEditor() {
        const { left, right, top, bottom } = this.insets, w = this.width, h = this.height, pw = Math.min(430, w - left - right - 16), ph = Math.min(238, h - top - bottom - 34), x = (w - pw) / 2, y = top + Math.max(0, (h - top - bottom - 30 - ph) / 2);
        this.homePanel(x, y, pw, ph);
        this.display(this.copy.name, x + pw / 2, y + 32, pw - 40, 26);
        const fieldY = y + 62, fieldH = Math.min(56, ph * .26);
        this.box(x + 20, fieldY, pw - 40, fieldH, 13, '#1e448c', '#b4d5ff');
        this.shortLine(this.model.nameDraft + '│', x + 33, fieldY + fieldH / 2, pw - 66, 21, C.paper);
        this.button('name-done', this.copy.done, x + 20, y + ph - 62, pw - 40, 44, C.gold, true, 'check');
    }
    modes() {
        const m = this.model, c = this.copy, { left, right, top, bottom } = this.insets, w = this.width, h = this.height;
        this.header(c.modes);
        const y = top + 64, end = h - bottom - 40, portrait = w < h && w < 600, small = h < 430;
        const labels = [c.survivor, c.mode, c.bigStart], colors = [C.purple, C.blue, C.coral], ids = ['mode-survivor', 'mode-arena', 'mode-big'];
        const areaW = Math.min(1050, w - left - right), base = (w - areaW) / 2, cw = portrait ? areaW : (areaW - 32) / 3, ch = portrait ? (end - y - 28) / 3 : Math.min(540, end - y), cy0 = portrait ? y : y + Math.max(0, (end - y - ch) / 2);
        for (let i = 0; i < 3; i++) {
            const x = portrait ? base : base + i * (cw + 16), cy = portrait ? y + i * (ch + 14) : cy0;
            this.surface(x, cy, cw, ch, colors[i], 24);
            if (portrait) {
                const aw = Math.min(cw * .4, ch + 16), tx = x + aw + 8, tw = cw - aw - 20;
                this.modeArtwork(i, x + 8, cy + 8, aw - 8, ch - 16, { x, y: cy, w: cw, h: ch });
                this.display(labels[i], tx + tw / 2, cy + 21, tw, 20);
                this.modeBadge(i, tx + tw / 2, cy + ch * .49, Math.min(tw, 160));
                this.button(ids[i], i === 2 && m.adDisclosure ? c.watchAd : c.play, tx, cy + ch - 43, tw, 34, C.gold, i !== 2 || m.canBig, i === 2 ? 'ad' : 'play');
            }
            else {
                const ay = cy + (small ? 42 : 57), ah = Math.max(48, ch - (small ? 108 : 165));
                this.modeArtwork(i, x + 8, ay, cw - 16, ah, { x, y: cy, w: cw, h: ch });
                this.display(labels[i], x + cw / 2, cy + (small ? 23 : 33), cw - 22, small ? 20 : 30);
                this.modeBadge(i, x + cw / 2, cy + ch - (small ? 58 : 91), cw - 24);
                this.button(ids[i], i === 2 && m.adDisclosure ? c.watchAd : c.play, x + 14, cy + ch - (small ? 40 : 66), cw - 28, small ? 33 : 52, C.gold, i !== 2 || m.canBig, i === 2 ? 'ad' : 'play');
            }
        }
        if (m.notice)
            this.wrap(m.notice, left, end + 10, w - left - right - 80, 24, 12, C.paper);
    }
    modeBadge(i, x, y, w) { const c = this.ctx; c.save(); if (i === 0) {
        this.icon('snake', x - 45, y, 14, C.paper);
        this.display('20 → 1', x + 13, y, w - 36, 20);
    }
    else if (i === 1) {
        this.display('∞', x, y, w, 34);
    }
    else {
        this.icon('snake', x - 38, y, 14, C.paper);
        this.display('× ' + this.model.offer, x + 15, y, w - 32, 24);
    } c.restore(); }
    /** A quiet thumbnail grid lets the selected, live snake own the motion. */
    get skinPageSize() { return this.width > this.height && this.height < 500 ? 8 : 12; }
    headSilhouette(sprite, image) {
        const cached = this.headSilhouettes.get(sprite.file);
        if (cached)
            return cached;
        // Ignore the artwork's broad translucent shadow when sizing, not decorative features.
        // A small, one-time readback per skin keeps this work out of subsequent paint frames.
        const probe = document.createElement('canvas'), n = 128;
        probe.width = n;
        probe.height = n;
        const ctx = probe.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0, n, n);
        const pixels = ctx.getImageData(0, 0, n, n).data;
        let left = n, top = n, right = -1, bottom = -1;
        for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++)
                if (pixels[(y * n + x) * 4 + 3] >= 128) {
                    left = Math.min(left, x);
                    top = Math.min(top, y);
                    right = Math.max(right, x);
                    bottom = Math.max(bottom, y);
                }
        const bounds = right < left ? sprite.pixels : [left * image.width / n, top * image.height / n, (right - left + 1) * image.width / n, (bottom - top + 1) * image.height / n];
        this.headSilhouettes.set(sprite.file, bounds);
        return bounds;
    }
    skinThumb(id, x, y, size) {
        const m = this.model, c = this.ctx, open = !!m.progress?.data.unlocked.includes(id), selected = m.preview === id, equipped = m.progress?.data.prefs.skin === id, hit = 'skin-preview-' + id;
        const down = this.pressed === hit ? 2 : 0, cy = y + down;
        this.box(x, cy + 4, size, size, Math.min(18, size * .25), '#15377180', '');
        this.box(x, cy, size, size, Math.min(18, size * .25), selected ? '#60438f' : open ? '#294777' : '#223960', selected ? '#ffe688' : '#7095c4');
        // Fit the complete artwork, including leaves and hats, without a circular backing or crop.
        const sprite = this.sprites.find(s => s.id === id && s.kind === 'head'), image = sprite && this.images.get(sprite.file);
        if (sprite && image) {
            const [sx, sy, sw, sh] = this.headSilhouette(sprite, image), k = size * .78 / Math.max(sw, sh);
            c.save();
            c.beginPath();
            roundedRect(c, x + 2, cy + 2, size - 4, size - 4, Math.min(16, size * .23));
            c.clip();
            c.globalAlpha = open ? 1 : .85;
            c.translate(x + size / 2, cy + size / 2);
            c.rotate(Math.PI / 2);
            c.scale(k, k);
            c.drawImage(image, -sx - sw / 2, -sy - sh / 2);
            c.restore();
        }
        if (selected || this.focus === hit) {
            c.lineWidth = 3;
            c.strokeStyle = selected ? '#fff0a2' : '#fff8e5';
            c.beginPath();
            roundedRect(c, x - 3, cy - 3, size + 6, size + 6, Math.min(21, size * .27));
            c.stroke();
        }
        const badge = Math.max(15, Math.min(22, size * .25)), bx = x + size - badge * .65, by = cy + size - badge * .65;
        if (equipped || !open) {
            this.box(bx - badge / 2, by - badge / 2, badge, badge, badge / 2, equipped ? '#a8dc72' : '#213c75', '#e4f2ff');
            this.icon(equipped ? 'check' : 'lock', bx, by, badge * .25, equipped ? '#37662f' : '#fff8e5');
        }
        this.hits.push({ id: hit, x, y, w: size, h: size, enabled: !m.skinBusy && !m.busy });
    }
    skinPreview(x, y, w, h) {
        const m = this.model, c = this.ctx;
        c.save();
        c.beginPath();
        roundedRect(c, x, y, w, h, 18);
        c.clip();
        const g = c.createRadialGradient(x + w / 2, y + h * .49, 0, x + w / 2, y + h * .49, Math.max(w, h) * .47);
        g.addColorStop(0, '#c5e8ff2e');
        g.addColorStop(1, '#c5e8ff00');
        c.fillStyle = g;
        c.fillRect(x, y, w, h);
        this.snake(m.preview, x + 4, y, w - 8, h, true, 90, GALLERY_BODY_ANGLE_OFFSETS[m.preview] ?? 0, 1.08);
        c.restore();
        this.hits.push({ id: 'swipe-skins', x, y, w, h, enabled: !m.skinBusy && !m.busy });
    }
    skinDetails(x, y, w, h, horizontal) {
        const m = this.model, c = this.copy, skin = m.catalog[m.preview], p = m.progress;
        if (!skin || !p)
            return;
        const open = p.data.unlocked.includes(skin.id), equipped = p.data.prefs.skin === skin.id, mission = missionView(skin, p, m.locale), small = h < 250;
        this.homePanel(x, y, w, h, true);
        const pad = horizontal ? 14 : 22, artW = horizontal ? w * .40 : 0, tx = horizontal ? x + artW + 10 : x + pad, tw = horizontal ? w - artW - 24 : w - pad * 2;
        const bh = small ? (open ? 40 : 28) : 46, buttonY = y + h - bh - (small ? 10 : 16);
        this.display(skin.name[m.locale], tx + tw / 2, y + (small ? 21 : 28), tw, small ? 19 : 28);
        this.display(skin.rarity[m.locale], tx + tw / 2, y + (small ? 43 : 54), tw, small ? 11 : 14, '#ffe5a0', '#35467d');
        if (horizontal)
            this.skinPreview(x + 6, y + 10, artW, h - 20);
        else
            this.skinPreview(x + 18, y + 74, w - 36, Math.max(80, h - 245));
        const textY = horizontal ? y + (small ? 59 : 78) : y + h - 164, barY = buttonY - 26;
        const textH = Math.max(18, (open ? buttonY - 12 : barY - 8) - textY);
        this.wrap(!open && mission ? mission.text : small ? c.unlocked : skin.desc[m.locale], tx, textY, tw, textH, small ? 11 : 13, '#e4efff', 'center');
        if (!open && mission) {
            this.box(tx, barY, tw, 17, 8, '#1b3974', '#709ed8');
            if (mission.ratio > 0)
                this.box(tx + 2, barY + 2, Math.max(4, (tw - 4) * Math.min(1, mission.ratio)), 13, 6, '#ffc94d', '');
            this.display(mission.numeric, tx + tw / 2, barY + 8.5, tw - 12, 11, '#fff8e5', '#324773');
        }
        if (open && !equipped)
            this.button('equip', m.skinBusy ? '…' : c.choose, tx, buttonY, tw, bh, C.gold, !m.skinBusy && !m.busy, 'check');
        else {
            this.box(tx, buttonY, tw, bh, 13, equipped ? '#90bf65' : '#203f7d', equipped ? '#d4efad' : '#6994c9');
            this.icon(equipped ? 'check' : 'lock', tx + 18, buttonY + bh / 2, 8, equipped ? '#2d5f32' : '#aacaee');
            this.display(equipped ? c.equipped : c.locked, tx + tw / 2 + 8, buttonY + bh / 2, tw - 43, Math.min(18, tw * .12), equipped ? '#fff8dc' : '#d6e7ff', equipped ? '#416733' : '#2a4277');
        }
    }
    skins() {
        const m = this.model, c = this.copy, { left, right, top, bottom } = this.insets, w = this.width, h = this.height;
        this.header(c.collection);
        this.icon('check', w - right - 65, top + 24, 7, '#baf089');
        this.display((m.progress?.data.unlocked.length ?? 5) + ' / ' + m.catalog.length, w - right - 28, top + 24, 58, 16);
        const wide = w >= 560 && w / h >= 1.15, compact = h < 500 && w > h, count = this.skinPageSize, cols = 4, rows = count / cols;
        const areaW = Math.min(1080, w - left - right - 8), areaX = (w - areaW) / 2, areaY = top + 68, available = h - bottom - 38 - areaY;
        const gap = compact ? 8 : w < 360 ? 10 : 12, pagerH = compact ? 36 : 44, footerH = pagerH + 12, separation = wide ? 28 : 16;
        const detailW = wide ? Math.min(440, areaW * .43) : Math.min(448, areaW), gridAreaW = wide ? areaW - detailW - separation : Math.min(448, areaW);
        const gridBudget = wide ? available : Math.min(available * .48, available - 204 - separation);
        const cell = Math.max(36, Math.min(100, (gridAreaW - (cols - 1) * gap) / cols, (gridBudget - footerH - (rows - 1) * gap) / rows));
        const gridW = cell * cols + (cols - 1) * gap, gridH = cell * rows + (rows - 1) * gap + footerH, detailH = wide ? Math.min(540, available) : Math.min(340, available - gridH - separation);
        const totalH = wide ? Math.max(gridH, detailH) : gridH + separation + detailH, groupY = areaY + Math.max(0, (available - totalH) / 2);
        const gx = wide ? areaX + (gridAreaW - gridW) / 2 : (w - gridW) / 2, gy = wide ? groupY + (totalH - gridH) / 2 : groupY;
        const page = Math.floor(m.preview / count), first = page * count, last = Math.min(m.catalog.length, first + count);
        for (let id = first; id < last; id++) {
            const i = id - first;
            this.skinThumb(id, gx + (i % cols) * (cell + gap), gy + Math.floor(i / cols) * (cell + gap), cell);
        }
        const pagerY = gy + gridH - pagerH, arrowW = compact ? 40 : 44;
        this.button('skin-page-prev', '', gx, pagerY, arrowW, pagerH, C.gold, !m.skinBusy, 'back');
        this.display((first + 1) + '–' + last + ' / ' + m.catalog.length, gx + gridW / 2, pagerY + pagerH / 2, gridW - arrowW * 2 - 12, compact ? 12 : 16);
        this.button('skin-page-next', '', gx + gridW - arrowW, pagerY, arrowW, pagerH, C.gold, !m.skinBusy, 'next');
        this.skinDetails(wide ? areaX + gridAreaW + separation : (w - detailW) / 2, wide ? groupY + (totalH - detailH) / 2 : gy + gridH + separation, detailW, detailH, !wide || compact);
        if (m.notice)
            this.wrap(m.notice, left, h - bottom - 27, w - left - right - 80, 23, 11, C.paper);
    }
    settings() {
        const m = this.model, c = this.copy, { left, right, top, bottom } = this.insets, w = this.width, h = this.height;
        if (m.editing) {
            this.nameEditor();
            return;
        }
        this.header(c.settingsTitle);
        const languages = { tr: 'Türkçe', en: 'English', ru: 'Русский', de: 'Deutsch', es: 'Español', fr: 'Français', pt: 'Português', ja: '日本語' };
        const items = [
            ['languages', languages[m.locale], 'globe', C.blue],
            ['sound', c.sound + ': ' + (m.progress?.data.prefs.muted ? c.soundOff : c.soundOn), m.progress?.data.prefs.muted ? 'mute' : 'sound', C.blue],
            ['help', c.howToPlay, 'help', C.purple]
        ];
        if (m.testRewards && typeof m.testDeathEnabled === 'boolean')
            items.push(['test-death', TEST_DEATH_COPY[m.locale][Number(m.testDeathEnabled)], 'heart', C.coral]);
        const areaTop = top + 64, available = h - bottom - 30 - areaTop, pw = Math.min(460, w - left - right - 12), pad = 16, gap = 12, bh = Math.min(62, (available - pad * 2 - gap * (items.length - 1)) / items.length), ph = pad * 2 + items.length * bh + (items.length - 1) * gap, x = (w - pw) / 2, y = areaTop + Math.max(0, (available - ph) / 2);
        this.homePanel(x, y, pw, ph);
        items.forEach(([id, label, icon, color], i) => this.button(id, label, x + pad, y + pad + i * (bh + gap), pw - pad * 2, bh, color, !m.busy, icon));
        if (m.notice)
            this.wrap(m.notice, left, h - bottom - 27, w - left - right - 80, 23, 11, C.paper);
    }
    languages() { const c = this.copy, { left, right, top } = this.insets, w = this.width, h = this.height; this.header(c.languageName); const names = ['Türkçe', 'English', 'Русский', 'Deutsch', 'Español', 'Français', 'Português', '日本語'], ids = ['tr', 'en', 'ru', 'de', 'es', 'fr', 'pt', 'ja'], cols = w > h ? 4 : 2, gap = 12, bw = Math.min(200, (w - left - right - gap * (cols - 1)) / cols), x = (w - cols * bw - gap * (cols - 1)) / 2, y = top + 62, bh = Math.min(62, (h - y - this.insets.bottom - 48 - (8 / cols - 1) * gap) / (8 / cols)); ids.forEach((id, i) => this.button('lang-' + id, names[i], x + i % cols * (bw + gap), y + Math.floor(i / cols) * (bh + gap), bw, bh, id === this.model.locale ? C.gold : C.paper)); }
    /** Clip the approved B2 texture to its illustrated silhouette, then draw live copy. */
    resultButtonOutline = new Path2D('M 79 418 C 77 361 100 320 141 301 C 172 266 219 245 260 245 C 307 242 348 269 381 292 C 486 302 589 269 680 268 C 796 265 854 323 854 415 C 855 498 818 583 768 608 C 725 633 678 630 620 611 C 560 591 524 584 470 586 C 394 584 347 605 290 621 C 221 639 168 622 137 579 C 98 530 79 468 79 418 Z');
    resultAction(kind, label, x, y, w, h) {
        const c = this.ctx, image = this.art.get('result-buttons-b2'), enabled = !this.model.busy, dy = this.pressed === kind ? 3 : 0, outline = kind === 'revive' ? '#57308f' : '#356914';
        const reward = reviveRewardLayout(x, y, w, h, this.width, this.height, this.insets), rewardSize = reward.size, rewardX = reward.x, rewardY = reward.y;
        if (kind === 'revive' && this.model.adDisclosure) {
            this.button(kind, '', x, y, w, h, C.purple, enabled);
            Object.assign(this.hits[this.hits.length - 1], reward.hit);
            this.display(label, x + w / 2, y + h * .34, w - 16, Math.min(22, w * .16), C.paper, outline);
            this.display(this.copy.watchAd, x + w / 2, y + h * .72, w - 16, Math.min(13, w * .095), C.paper, outline);
            c.save();
            if (!enabled)
                c.globalAlpha = .55;
            this.icon('ad', rewardX, rewardY + dy / 2, rewardSize / 2, C.navy, 'K1');
            c.restore();
            return;
        }
        this.hits.push({ id: kind, ...(kind === 'revive' ? reward.hit : { x, y, w, h }), enabled });
        c.save();
        if (!enabled)
            c.globalAlpha = .55;
        if (image) {
            c.save();
            c.translate(x, y + dy);
            c.scale(w / 790, (h - dy) / 396);
            c.translate(-74, -240);
            c.clip(this.resultButtonOutline);
            const sx = kind === 'revive' ? 838 : 0;
            c.drawImage(image, sx, 0, 936, 887, 0, 0, 936, 887);
            c.restore();
        }
        let parts = label.trim().split(/\s+/);
        const textX = x + w * .704, textW = w * .535;
        // Preserve the translations and use language-appropriate word breaks at small sizes.
        const breakAt = { 'Wiederbeleben': 6, 'Возродиться': 5, 'Recommencer': 5 };
        c.font = '700 14px Fredoka, Alata, sans-serif';
        if (parts.length === 1 && breakAt[label] && c.measureText(label).width > textW)
            parts = [label.slice(0, breakAt[label]) + '-', label.slice(breakAt[label])];
        const two = parts.length > 1, first = parts.slice(0, -1).join(' ');
        let last = parts.at(-1) ?? '';
        if (this.model.locale === 'tr')
            last = last.charAt(0).toLocaleUpperCase('tr') + last.slice(1);
        if (two) {
            this.display(first, textX, y + h * .405 + dy / 2, textW, Math.min(16, w * .105), C.paper, outline);
            this.display(last, textX, y + h * .65 + dy / 2, textW, Math.min(23, w * .15), C.paper, outline);
        }
        else
            this.display(label, textX, y + h * .525 + dy / 2, textW, Math.min(25, w * .165), C.paper, outline);
        if (kind === 'revive') {
            this.icon('ad', rewardX, rewardY + dy / 2, rewardSize / 2, C.navy, 'K1');
        }
        if (this.focus === kind) {
            c.strokeStyle = '#fff7c9';
            c.lineWidth = 3;
            c.beginPath();
            roundedRect(c, x + 2, y + 2, w - 4, h - 4, 20);
            c.stroke();
        }
        c.restore();
    }
    /** D1 keeps secondary artwork small without reducing the finger-sized targets. */
    mobileResultNavigation(x, y) {
        ['skins', 'settings', 'home'].forEach((id, i) => { this.roundNavigation(id, x + i * 46, y, 32); const hit = this.hits[this.hits.length - 1]; hit.x -= 6; hit.y -= 6; hit.w = 44; hit.h = 44; hit.enabled = !this.model.busy; });
    }
    resultSnake(id, cx, y, visibleH) {
        const c = this.ctx, scale = visibleH / 202, regionH = 280 * scale, regionW = 112, regionY = y - ((regionH - 264 * scale) / 2 + 30 * scale);
        c.save();
        c.fillStyle = '#111e412d';
        c.beginPath();
        c.ellipse(cx, y + visibleH + 3, 24, 3, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
        this.snake(id, cx - regionW / 2, regionY, regionW, regionH, false, 90);
    }
    resultMetrics(x, y, w, h = 38) {
        const c = this.ctx, world = this.model.world, ticks = world?.player.snake.ticks ?? 0, time = `${Math.floor(ticks / 3600)}:${String(Math.floor(ticks / 60) % 60).padStart(2, '0')}`;
        const metrics = [['snake', String(world?.player.economy.units ?? 5)], ['skull', String(world?.player.kills ?? 0)], ['clock', time]], mw = w / 3;
        this.box(x, y, w, h, 13, '#142a535c', '');
        metrics.forEach(([icon, value], i) => {
            const bx = x + i * mw;
            if (i) {
                c.strokeStyle = '#91baff24';
                c.lineWidth = 1;
                c.beginPath();
                c.moveTo(bx, y + 10);
                c.lineTo(bx, y + h - 10);
                c.stroke();
            }
            this.resultIcon(icon, bx + 19, y + h / 2, 12);
            this.display(value, bx + mw * .68, y + h / 2, mw - 36, 17, C.paper, '#213157');
        });
    }
    mobileFinishedResult() {
        const m = this.model, c = this.copy, world = m.world, w = this.width, h = this.height, { left, right, top, bottom } = this.insets, portrait = w <= h;
        const won = world?.mode === 'survivor' && world.winnerIdentity === world.player.identity, title = won ? c.won : world?.mode === 'survivor' && world.survivorPhase === 'finished' && world.remaining === 0 ? c.draw : c.eliminated;
        const pw = Math.min(portrait ? 361 : 560, w - left - right - 8), x = left + (w - left - right - pw) / 2;
        // Reserve the FPS corner only where it horizontally intersects this card.
        const footer = x + pw + 2 > w - right - 71 ? 40 : 12, maxH = h - top - bottom - footer, ph = Math.min(portrait ? 484 : h < 320 ? 256 : 278, maxH);
        const preferredY = (h - ph - (portrait ? 24 : 28)) / 2, y = Math.max(top, Math.min(preferredY, h - bottom - footer - ph));
        this.ctx.fillStyle = '#101e42ad';
        this.ctx.fillRect(0, 0, w, h);
        this.sheet(x, y, pw, ph);
        this.display(title, x + pw / 2, y + 25, portrait ? pw - 32 : pw - 296, 26, C.paper, '#213157');
        const aw = Math.min(128, (pw - 44) / 2), ah = aw * 396 / 790, skin = m.progress?.data.prefs.skin ?? 0, score = String(world?.player.economy.score ?? 0), noticeH = m.notice ? 48 : 0;
        let actionY;
        if (portrait) {
            const navY = y + ph - 59;
            actionY = navY - 88;
            const metricY = actionY - 55, scoreY = metricY - 75, heroY = y + 58, heroH = Math.max(32, Math.min(128, scoreY - heroY - 21 - noticeH));
            this.resultSnake(skin, x + pw / 2, heroY, heroH);
            this.display(c.yourScore, x + pw / 2, scoreY, pw - 36, 16, C.paper, '#213157');
            this.display(score, x + pw / 2, scoreY + 34, pw - 36, 44, '#fff1a4', '#213157');
            this.resultMetrics(x + 20, metricY, pw - 40);
            this.mobileResultNavigation(x + pw / 2 - 62, navY);
            if (m.notice)
                this.wrap(m.notice, x + 20, scoreY - 53, pw - 40, noticeH, 12, C.paper, 'center');
            if (m.canRevive)
                actionY += 12;
        }
        else {
            this.mobileResultNavigation(x + pw - 140, y + 9);
            actionY = y + ph - 78;
            const metricW = Math.min(266, pw * .475), statsX = x + pw - 42 - metricW, metricH = ph < 236 ? 32 : 38, metricY = Math.min(y + (h < 320 ? 124 : 139), actionY - (ph < 236 ? 17 : 8) - metricH), dense = metricY - y < 116;
            const heroY = y + 52, heroH = Math.max(30, Math.min(h < 320 ? 118 : 134, actionY - heroY - 8));
            this.resultSnake(skin, m.notice ? x + 64 : x + pw * .24, heroY, heroH);
            const scoreY = y + (dense ? 52 : 64);
            this.display(c.yourScore, statsX + metricW / 2, scoreY, metricW, 16, C.paper, '#213157');
            this.display(score, statsX + metricW / 2, scoreY + (dense ? 25 : 34), metricW, dense ? 28 : 44, '#fff1a4', '#213157');
            const rewardMetricH = m.canRevive ? (ph < 236 ? 28 : h < 320 ? 33 : metricH) : metricH;
            this.resultMetrics(statsX, metricY, metricW, rewardMetricH);
            if (m.notice)
                this.wrap(m.notice, x + 102, y + 56, statsX - x - 116, actionY - y - 64, 12, C.paper, 'center');
            if (m.canRevive)
                actionY += Math.max(0, 29 - (actionY - metricY - rewardMetricH));
        }
        const count = m.canRevive ? 2 : 1, gap = 20, ax = x + (pw - count * aw - (count - 1) * gap) / 2;
        this.resultAction('restart', c.restart, ax, actionY, aw, ah);
        if (m.canRevive)
            this.resultAction('revive', c.revive, ax + aw + gap, actionY, aw, ah);
    }
    finishedResult() {
        if (this.width < 600 || this.width > this.height && this.height < 440) {
            this.mobileFinishedResult();
            return;
        }
        const m = this.model, c = this.copy, { left, right, top, bottom } = this.insets, w = this.width, h = this.height, portrait = w <= h, short = h < 440, cramped = h < 330, world = m.world;
        const won = world?.mode === 'survivor' && world.winnerIdentity === world.player.identity, title = won ? c.won : world?.mode === 'survivor' && world.survivorPhase === 'finished' && world.remaining === 0 ? c.draw : c.eliminated;
        const aw = Math.min(cramped ? 146 : 188, (w - left - right - 14) / 2), actionH = aw * 396 / 790, gap = short ? 18 : 24, noticeH = m.notice ? (portrait ? 48 : 30) : 0, availableH = h - top - bottom - (cramped ? 14 : 36);
        const pw = Math.min(portrait ? 410 : 620, w - left - right - 8), ph = Math.min(portrait ? 354 : short ? 216 : 332, availableH - actionH - gap - noticeH), x = (w - pw) / 2, y = top + Math.max(0, (availableH - ph - gap - noticeH - actionH) / 2);
        this.ctx.fillStyle = '#101e42ad';
        this.ctx.fillRect(0, 0, w, h);
        this.sheet(x, y, pw, ph);
        const navSize = cramped ? 38 : 44, navGap = 10, navW = 3 * navSize + 2 * navGap, navY = portrait ? y + ph - navSize - 18 : y + (cramped ? 8 : 16), navX = portrait ? x + (pw - navW) / 2 : x + pw - navW - 20;
        ['skins', 'settings', 'home'].forEach((id, i) => this.roundNavigation(id, navX + i * (navSize + navGap), navY, navSize));
        this.display(title, portrait ? x + pw / 2 : x + 24 + (pw - navW - 66) / 2, y + (cramped ? 27 : short ? 32 : 39), portrait ? pw - 40 : pw - navW - 66, short ? 27 : 34);
        const contentY = y + (cramped ? 50 : short ? 64 : 76), contentEnd = portrait ? navY - 20 : y + ph - (cramped ? 12 : 22), contentH = contentEnd - contentY, heroW = pw * .38, statsX = x + heroW + 22, statsW = pw - heroW - 44;
        const score = String(world?.player.economy.score ?? 0), totalTicks = world?.player.snake.ticks ?? 0, time = `${Math.floor(totalTicks / 3600)}:${String(Math.floor(totalTicks / 60) % 60).padStart(2, '0')}`;
        const scoreSize = cramped ? 28 : short ? 35 : 48, labelSize = cramped || pw < 330 ? 16 : 18, scoreGap = 12;
        const textWidth = (text, size) => { this.ctx.font = `700 ${size}px Fredoka, Alata, sans-serif`; return this.ctx.measureText(text).width; };
        let scoreLabel = [c.yourScore];
        if (textWidth(c.yourScore, labelSize) + scoreGap + textWidth(score, scoreSize) > statsW) {
            const split = m.locale === 'ja' ? 4 : c.yourScore.lastIndexOf(' ');
            if (split > 0)
                scoreLabel = [c.yourScore.slice(0, split), c.yourScore.slice(split).trim()];
        }
        const labelW = Math.max(...scoreLabel.map(line => textWidth(line, labelSize))), fullScore = portrait && labelW + scoreGap + textWidth(score, scoreSize) > statsW;
        // A narrow phone gives the score the full panel row before shrinking its digits.
        const scoreRowX = fullScore ? x + 18 : statsX, scoreRowW = fullScore ? pw - 36 : statsW, numberW = scoreRowW - labelW - scoreGap, scoreY = contentY + (cramped ? 14 : short ? 18 : 35), heroOffset = fullScore ? 70 : 0;
        this.podium(m.progress?.data.prefs.skin ?? 0, x + 18, contentY + heroOffset, heroW - 12, contentH - heroOffset, false);
        const fittedScore = Math.min(scoreSize, scoreSize * numberW / Math.max(1, textWidth(score, scoreSize))), numberInkW = textWidth(score, fittedScore), rowX = scoreRowX + (scoreRowW - labelW - scoreGap - numberInkW) / 2;
        scoreLabel.forEach((line, i) => this.display(line, rowX + labelW / 2, scoreY + (i - (scoreLabel.length - 1) / 2) * labelSize * 1.2, labelW, labelSize, C.paper, '#213157'));
        this.display(score, rowX + labelW + scoreGap + numberInkW / 2, scoreY, numberW, fittedScore, '#fff1a4', '#213157');
        const metrics = [['snake', String(world?.player.economy.units ?? 5)], ['skull', String(world?.player.kills ?? 0)], ['clock', time]];
        if (short) {
            const cellW = (statsW - 12) / 3, rowH = cramped ? 28 : 40, cy = contentEnd - rowH / 2;
            metrics.forEach(([icon, value], i) => { const sx = statsX + i * (cellW + 6); this.box(sx, cy - rowH / 2, cellW, rowH, 12, '#142a538a', ''); this.resultIcon(icon, sx + 17, cy, cramped ? 11 : 13); this.display(value, sx + 39 + (cellW - 44) / 2, cy, cellW - 39, cramped ? 14 : 16, C.paper, '#213157'); });
        }
        else {
            const rowH = portrait ? 32 : 35, rowGap = 8, rowsY = contentEnd - 3 * rowH - 2 * rowGap;
            metrics.forEach(([icon, value], i) => { const cy = rowsY + i * (rowH + rowGap); this.box(statsX, cy, statsW, rowH, 12, '#142a537d', ''); this.resultIcon(icon, statsX + 25, cy + rowH / 2, Math.min(16, rowH * .44)); this.display(value, statsX + 53 + (statsW - 63) / 2, cy + rowH / 2, statsW - 65, 23, C.paper, '#213157'); });
        }
        const count = m.canRevive ? 2 : 1, ax = (w - count * aw - (count - 1) * 14) / 2, ay = y + ph + gap + noticeH;
        this.resultAction('restart', c.restart, ax, ay, aw, actionH);
        if (m.canRevive)
            this.resultAction('revive', c.revive, ax + aw + 14, ay, aw, actionH);
        if (m.notice)
            this.wrap(m.notice, x + 18, y + ph + 12, pw - 36, noticeH, 12, C.paper, 'center');
    }
    result() {
        if (this.model.screen !== 'pause') {
            this.finishedResult();
            return;
        }
        const m = this.model, c = this.copy, { left, right, top, bottom } = this.insets, w = this.width, h = this.height, wide = w > h, world = m.world, pause = m.screen === 'pause', won = world?.mode === 'survivor' && world.winnerIdentity === world.player.identity;
        const title = pause ? c.paused : won ? c.won : world?.mode === 'survivor' ? (world.survivorPhase === 'finished' && world.remaining === 0 ? c.draw : c.eliminated) : c.eliminated;
        const availableH = h - top - bottom - 36, pw = Math.min(wide ? 850 : 460, w - left - right - 4), ph = Math.min(wide ? 420 : pause ? 470 : m.canRevive ? 540 : 470, availableH), x = (w - pw) / 2, y = top + (availableH - ph) / 2;
        this.ctx.fillStyle = '#101e42ad';
        this.ctx.fillRect(0, 0, w, h);
        this.sheet(x, y, pw, ph);
        const pad = wide ? 22 : 16, short = wide && h < 400, navSize = 44, navGap = 12, navW = 3 * navSize + 2 * navGap, navX = wide ? x + pw - pad - navW : x + (pw - navW) / 2, navY = wide ? y + 12 : y + ph - navSize - 13;
        ['skins', 'settings', 'home'].forEach((id, i) => this.roundNavigation(id, navX + i * (navSize + navGap), navY, navSize));
        const titleW = wide ? pw - pad * 2 - navW - 20 : pw - pad * 2;
        this.display(title, x + pad + titleW / 2, y + (wide ? 34 : 35), titleW, short ? 28 : 34);
        const actionH = short ? 44 : 48, actionGap = 12, rows = !wide && !pause && m.canRevive ? 2 : 1, actionY = wide ? y + ph - actionH - 18 : navY - 19 - rows * actionH - (rows - 1) * actionGap;
        const contentY = y + (wide ? 66 : 70), contentH = actionY - contentY - (m.notice ? 36 : 18), contentW = pw - pad * 2, heroW = contentW * .4, statsX = x + pad + heroW + 12, statsW = contentW - heroW - 12, heroX = x + pad;
        this.podium(m.progress?.data.prefs.skin ?? 0, heroX, contentY, heroW, contentH, false);
        const score = world?.player.economy.score ?? 0, iconY = contentY + Math.max(12, contentH * .07), scoreY = contentY + contentH * .28;
        if (wide && contentH < 150) {
            this.icon(pause ? 'pause' : won ? 'crown' : 'star', statsX + statsW * .17, contentY + contentH * .27, 16, C.gold);
            this.display(String(score), statsX + statsW * .58, contentY + contentH * .27, statsW * .7, Math.min(46, contentH * .42), '#fff2aa', '#172a50');
        }
        else {
            this.icon(pause ? 'pause' : won ? 'crown' : 'star', statsX + statsW / 2, iconY, 17, C.gold);
            this.display(String(score), statsX + statsW / 2, scoreY, statsW, Math.min(60, contentH * .25), '#fff2aa', '#172a50');
        }
        const totalTicks = world?.player.snake.ticks ?? 0, time = `${Math.floor(totalTicks / 3600)}:${String(Math.floor(totalTicks / 60) % 60).padStart(2, '0')}`;
        const metrics = [['snake', String(world?.player.economy.units ?? 5)], ['skull', String(world?.player.kills ?? 0)], ['clock', time]];
        const compactMetrics = wide && contentH < 150, rowH = Math.min(44, contentH * .17), rowGap = 6, metricW = Math.min(220, statsW), metricX = statsX + (statsW - metricW) / 2, metricY = contentY + contentH - 3 * rowH - 2 * rowGap;
        metrics.forEach(([icon, value], i) => {
            const bw = compactMetrics ? (statsW - 12) / 3 : metricW, bh = compactMetrics ? 44 : rowH, bx = compactMetrics ? statsX + i * (bw + 6) : metricX, by = compactMetrics ? contentY + contentH * .76 - bh / 2 : metricY + i * (rowH + rowGap), radius = Math.min(18, bh * .4);
            this.box(bx, by, bw, bh, 12, '#172e5b88', '');
            this.resultIcon(icon, bx + 27, by + bh / 2, radius);
            this.display(value, bx + 54 + (bw - 62) / 2, by + bh / 2, bw - 62, compactMetrics ? 22 : 26, C.paper, '#172a50');
        });
        const mainId = pause ? 'resume' : 'restart', mainLabel = pause ? c.resume : c.restart, showRevive = !pause && m.canRevive, aw = wide ? (showRevive ? Math.min(250, (contentW - actionGap) / 2) : Math.min(280, contentW)) : Math.min(264, contentW), actionW = wide && showRevive ? 2 * aw + actionGap : aw, actionX = x + (pw - actionW) / 2;
        this.button(mainId, mainLabel, actionX, actionY, aw, actionH, pause ? C.gold : C.teal, !m.busy, pause ? 'play' : 'restart');
        if (showRevive)
            this.button('revive', c.revive, wide ? actionX + aw + actionGap : actionX, wide ? actionY : actionY + actionH + actionGap, aw, actionH, C.gold, !m.busy, m.testRewards ? 'heart' : 'ad');
        if (m.notice)
            this.wrap(m.notice, x + pad, actionY - 30, contentW, 26, 12, C.paper, 'center');
    }
    hudCrown(x, y, r = 14) {
        const c = this.ctx;
        c.save();
        c.translate(x, y);
        c.scale(r / 15, r / 15);
        c.beginPath();
        c.moveTo(-14, -7);
        c.lineTo(-9, 11);
        c.quadraticCurveTo(0, 14, 9, 11);
        c.lineTo(14, -7);
        c.lineTo(5, -1);
        c.lineTo(0, -12);
        c.lineTo(-5, -1);
        c.closePath();
        c.fillStyle = '#ffcf32';
        c.strokeStyle = '#9c651c';
        c.lineWidth = 2;
        c.lineJoin = 'round';
        c.fill();
        c.stroke();
        c.strokeStyle = '#fff5b8';
        c.beginPath();
        c.moveTo(-9, 6);
        c.quadraticCurveTo(0, 9, 9, 6);
        c.stroke();
        c.fillStyle = '#fff2a2';
        for (const [px, py] of [[-14, -7], [0, -12], [14, -7]]) {
            c.beginPath();
            c.arc(px, py, 2, 0, Math.PI * 2);
            c.fill();
        }
        c.fillStyle = '#67cfff';
        c.beginPath();
        c.moveTo(0, -3);
        c.lineTo(3, 1);
        c.lineTo(0, 5);
        c.lineTo(-3, 1);
        c.closePath();
        c.fill();
        c.restore();
    }
    hudGlass(x, y, w, h) { const c = this.ctx; this.box(x, y + 4, w, h, 19, '#14274a38', ''); const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#9876bd70'); g.addColorStop(1, '#55448b58'); c.fillStyle = g; c.beginPath(); roundedRect(c, x, y, w, h, 19); c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#eedbff9a'; c.stroke(); c.strokeStyle = '#ffffff30'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 18, y + 5); c.lineTo(x + w - 18, y + 5); c.stroke(); }
    hudGoal(skin, x, y, w, h, compact) {
        const p = this.model.progress;
        if (!p)
            return;
        const v = missionView(skin, p, this.model.locale), fresh = this.model.newSkinNotice;
        this.hudGlass(x, y, w, h);
        if (compact) {
            this.head(skin.id, x + 26, y + 25, 14);
            this.icon('lock', x + 57, y + 12, 5, '#fff0a2');
            this.shortLine(skin.name[this.model.locale], x + 51, y + 30, w - 62, 12, C.paper);
            if (v) {
                const barY = y + h - 20, barW = w - 16, missionY = fresh ? y + 63 : y + 46, missionH = fresh ? h - 91 : h - 70;
                if (fresh)
                    this.display(this.copy.newSkin, x + w / 2, y + 49, w - 18, 12, '#ffe16f', '#3b2d62');
                this.wrap(v.text, x + 9, missionY, w - 18, missionH, fresh ? 10 : 11, C.paper);
                this.box(x + 8, barY, barW, 16, 8, '#342c5c', '#bfa0de');
                if (v.ratio > 0) {
                    const fill = Math.max(7, (barW - 4) * Math.min(1, v.ratio));
                    this.box(x + 10, barY + 2, fill, 12, 6, '#a5e655', '');
                    this.box(x + 12, barY + 3, Math.max(3, fill - 4), 3, 1.5, '#e6ffa2', '');
                }
                this.display(v.numeric, x + w / 2, barY + 8, barW - 8, 11.5, '#fffbe9', '#34442b');
            }
            return;
        }
        this.head(skin.id, x + 34, y + 34, 19);
        this.icon('lock', x + 77, y + 17, 7, '#fff0a2');
        this.shortLine(skin.name[this.model.locale], x + 69, y + 40, w - 79, 13, C.paper);
        if (v) {
            const barY = y + h - 27, barW = w - 20, missionY = fresh ? y + 79 : y + 66, missionH = fresh ? 31 : 44;
            if (fresh)
                this.display(this.copy.newSkin, x + w / 2, y + 59, w - 22, 14, '#ffe16f', '#3b2d62');
            this.wrap(v.text, x + 11, missionY, w - 22, missionH, fresh ? 10.5 : 11.5, '#fff8ec');
            this.box(x + 10, barY, barW, 18, 9, '#342c5c', '#bfa0de');
            if (v.ratio > 0) {
                const fill = Math.max(8, (barW - 4) * Math.min(1, v.ratio));
                this.box(x + 12, barY + 2, fill, 14, 7, '#a5e655', '');
                this.box(x + 14, barY + 3, Math.max(3, fill - 4), 4, 2, '#e6ffa2', '');
            }
            this.display(v.numeric, x + w / 2, barY + 9, barW - 10, 12, '#fffbe9', '#34442b');
        }
    }
    hudScore(x, y, w) {
        const world = this.model.world;
        if (!world)
            return;
        this.display(String(world.player.economy.score), x + w / 2, y + 27, w - 12, 38, '#ffffff', '#263469');
    }
    hudLeaderboard(x, y, w, h, compact) {
        const world = this.model.world;
        if (!world)
            return;
        const c = this.ctx;
        this.hudGlass(x, y, w, h);
        if (world.mode === 'survivor') {
            this.hudCrown(x + w / 2, y + 18, 13);
            this.display(this.copy.remainingPlayers, x + w / 2, y + 45, w - 20, 13, C.paper, '#283b68');
            this.display(`${world.remaining} / ${world.survivorTotal}`, x + w / 2, y + 70, w - 22, 23, '#fff0a7', '#283b68');
            return;
        }
        const tiny = compact && h < 180, header = tiny ? 18 : compact ? 22 : 30, footer = tiny ? 16 : compact ? 20 : 24, rowH = (h - header - footer - 6) / LEADERBOARD_LIMIT, font = tiny ? 10.5 : 11, { leaders, player } = this.leaderboard.rows(world);
        this.hudCrown(x + w / 2, y + header / 2, tiny ? 8 : compact ? 10 : 12);
        const row = (a, rank, by, rh, extra = false) => {
            const own = a === world.player, score = String(a.economy.score), middle = by + (rh - 1) / 2, rankText = '#' + rank;
            this.box(x + 5, by, w - 10, rh - 1, Math.min(7, rh / 2), own ? '#80ab647d' : rank === 1 ? '#ffe59924' : '#24396744', '');
            c.font = `${font}px Alata, sans-serif`;
            const rankW = Math.max(22, c.measureText(rankText).width + 4), scoreW = Math.min(w * .38, Math.max(20, c.measureText(score).width + 2)), nameX = x + 9 + rankW, nameW = Math.max(10, w - rankW - scoreW - 26);
            this.display(rankText, x + 8 + rankW / 2, middle, rankW, font, own ? '#edffb8' : rank === 1 ? '#ffe28a' : '#e4ecff', '#2b416a');
            this.shortLine(a.name, nameX, middle, nameW, font, own ? '#f0ffd9' : C.paper);
            this.display(score, x + w - 9 - scoreW / 2, middle, scoreW, font, rank === 1 ? '#ffe79d' : '#f5f5ff', '#2b416a');
            if (extra) {
                c.strokeStyle = '#bed9ff77';
                c.lineWidth = 1;
                c.beginPath();
                c.moveTo(x + 12, by - 3);
                c.lineTo(x + w - 12, by - 3);
                c.stroke();
            }
        };
        leaders.forEach(({ actor, rank }, i) => row(actor, rank, y + header + i * rowH, rowH));
        if (player)
            row(player.actor, player.rank, y + h - footer, footer - 4, true);
    }
    hud() {
        const m = this.model, c = this.copy, w = this.width, h = this.height, { left, right, top, bottom } = this.insets, world = m.world;
        if (!world)
            return;
        const narrow = w < 600, wide = w > h, compact = wide && h < 430, mobile = narrow || compact, availableW = w - left - right, goalW = narrow ? Math.min(154, Math.round(availableW * .53)) : compact ? 176 : 224, goalH = compact ? 114 : narrow ? 120 : 144, rw = narrow ? Math.min(156, availableW - goalW - 12) : compact ? 162 : 206, rx = w - right - rw, leaderH = world.mode === 'survivor' ? 90 : compact ? Math.min(174, Math.max(158, h - top - bottom - 140)) : narrow ? 216 : 262;
        if (m.tutorial === null) {
            const skin = m.catalog[m.goal];
            if (skin)
                this.hudGoal(skin, left, top, goalW, goalH, mobile);
            this.hudLeaderboard(rx, top, rw, leaderH, mobile);
        }
        const middleX = left + goalW + 12, middleW = rx - 12 - middleX, centerScore = m.tutorial === null && wide && middleW >= 160, scoreW = centerScore ? Math.min(180, middleW) : Math.min(170, goalW), sx = centerScore ? middleX + (middleW - scoreW) / 2 : left, sy = m.tutorial !== null || centerScore ? top : m.tutorial === null ? top + goalH + 10 : top;
        this.hudScore(sx, sy, scoreW);
        if (m.tutorial === null) {
            const active = [['magnet', world.player.bonuses.magnetTicks], ['double', world.player.bonuses.doubleTicks]].filter(([, ticks]) => Number(ticks) > 0);
            const groupW = active.length * 54 - 6, bx = wide ? left + 24 : rx + (rw - groupW) / 2 + 24, by = wide ? top + goalH + 34 : top + leaderH + 34;
            active.forEach(([kind, ticks], i) => this.bonusStatus(kind, ticks, bx + i * 54, by));
        }
        const by = Math.max(h - bottom - 118, compact && m.tutorial === null ? top + leaderH + 12 : 0), bx = w - right - 76;
        this.button('boost', '', bx, by, 76, 70, world.player.economy.canBoost ? C.gold : '#c6dcd4', world.player.economy.canBoost, 'bolt', true, .68);
        if (!world.player.economy.canBoost) {
            this.box(bx + 55, by - 3, 25, 25, 12, C.paper, C.muted);
            this.icon('lock', bx + 67.5, by + 9, 7, C.muted);
            const hintX = compact && h < 330 ? bx - 84 : bx, hintY = compact && h < 330 ? by + 35 : by + 79;
            this.icon('snake', hintX + 20, hintY, 10);
            this.display(String(ECONOMY.startUnits + 1) + '+', hintX + 52, hintY, 28, 14);
        }
        if (m.tutorial === null) {
            const diagnostic = typeof m.testDeathEnabled === 'boolean' || m.testTail;
            this.button('pause', '', left, h - bottom - (diagnostic ? 98 : 54), 48, 48, C.gold, !m.busy, 'pause');
        }
        if (m.tutorial === null && (typeof m.testDeathEnabled === 'boolean' || m.testTail)) {
            const chipW = 142, chipY = h - bottom - 40;
            if (typeof m.testDeathEnabled === 'boolean') {
                this.button('test-death', '', left, chipY, chipW, 36, m.testDeathEnabled ? C.coral : C.teal, !m.busy);
                const hit = this.hits[this.hits.length - 1];
                hit.y -= 4;
                hit.h = 44;
                this.display(TEST_DEATH_COPY[m.locale][Number(m.testDeathEnabled)], left + chipW / 2, chipY + 18 + (this.pressed === 'test-death' ? 2 : 0), chipW - 14, 13, C.paper, '#263469');
            }
            if (m.testTail) {
                const growX = typeof m.testDeathEnabled === 'boolean' ? left + chipW + 10 : left;
                this.button('test-grow', '', growX, chipY, 42, 36, C.teal, !m.busy, 'plus');
            }
        }
        if (m.tutorial !== null) {
            this.lesson(m.tutorial);
            this.button('tutorial-exit', c.skip, w - right - 96, top, 96, 40, C.blue);
        }
        if (m.countdown) {
            this.ctx.fillStyle = '#102f4680';
            this.ctx.fillRect(0, 0, w, h);
            this.wrap(m.countdown, left, h / 2 - 45, w - left - right, 120, 76, C.gold, 'center');
        }
    }
    /** Drawn demonstration only: no hit regions, so fingers still reach the practice arena. */
    glove(x, y, scale = 1) { const c = this.ctx; c.save(); c.translate(x, y); c.scale(scale, scale); c.beginPath(); c.moveTo(-13, 24); c.bezierCurveTo(-20, 17, -26, 7, -24, 2); c.bezierCurveTo(-22, -3, -17, -2, -12, 5); c.lineTo(-12, -24); c.bezierCurveTo(-12, -35, 0, -35, 0, -24); c.lineTo(0, -9); c.bezierCurveTo(5, -14, 10, -10, 11, -6); c.bezierCurveTo(18, -10, 23, -5, 23, 0); c.bezierCurveTo(30, -1, 31, 6, 28, 14); c.lineTo(21, 30); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#416c99'; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); this.box(-12, 23, 33, 11, 5, '#b9def5', '#416c99'); c.restore(); }
    mouse(x, y, held = false) { const c = this.ctx; c.save(); c.translate(x, y); this.box(-22, -31, 44, 64, 18, '#ffffff', '#416c99'); if (held) {
        c.save();
        c.beginPath();
        roundedRect(c, -20, -29, 40, 60, 16);
        c.clip();
        c.fillStyle = C.coral;
        c.fillRect(-20, -29, 20, 30);
        c.restore();
    } c.strokeStyle = '#416c99'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -2); c.moveTo(-20, -2); c.lineTo(20, -2); c.stroke(); this.box(-3, -19, 6, 12, 3, held ? '#fff4b1' : C.blue, ''); c.restore(); }
    lesson(phase) {
        const c = this.ctx, copy = this.copy, { left, right, top } = this.insets, w = this.width, wide = w > this.height, touch = matchMedia('(any-pointer:coarse)').matches, cardW = Math.min(wide ? 280 : 260, w - left - right), x = (w - cardW) / 2, y = top + (wide ? 2 : 85), cx = x + cardW / 2, cy = y + 51, t = this.time / 1000, sway = Math.sin(t * 2.4) * 22, pulse = (Math.sin(t * 4) + 1) / 2;
        this.box(x, y, cardW, 119, 22, '#fff8e5ed', '#fffbd1');
        for (let i = 0; i < 3; i++) {
            this.box(x + 12 + i * 13, y + 10, 7, 7, 3, i <= phase ? C.gold : '#b7c5d4', '');
        }
        c.save();
        c.translate(cx, cy);
        if (phase === 0) {
            c.strokeStyle = '#80afc8';
            c.lineWidth = 3;
            c.setLineDash([4, 6]);
            c.beginPath();
            c.ellipse(0, 0, 75, 24, -.18, 0, Math.PI * 2);
            c.stroke();
            c.setLineDash([]);
            this.icon('back', -76, 6, 8, C.blue);
            this.icon('next', 76, -8, 8, C.blue);
            if (touch) {
                c.beginPath();
                c.arc(0, 9, 23, 0, Math.PI * 2);
                c.fillStyle = '#64baff33';
                c.fill();
                this.glove(sway, 6, .85);
            }
            else
                this.mouse(sway, 0);
        }
        else if (phase === 1) {
            this.head(0, -72, 0, 21);
            for (let i = 0; i < 3; i++) {
                const fx = -25 + i * 25 - (t * 22 % 25);
                c.beginPath();
                c.ellipse(fx, 0, 7, 8, -.15, 0, Math.PI * 2);
                c.fillStyle = [C.coral, C.gold, C.purple][i];
                c.fill();
                c.beginPath();
                c.ellipse(fx + 3, -9, 4, 2, -.7, 0, Math.PI * 2);
                c.fillStyle = '#56ac33';
                c.fill();
            }
            this.icon('next', 54, 0, 8, C.blue);
            this.display('+', 84, 0, 38, 37, C.teal, '#4d8530');
        }
        else if (phase === 2) {
            if (touch) {
                this.box(-106, -28, 212, 67, 13, '#cfefff', '#8ab7da');
                c.strokeStyle = '#8ab7da';
                c.lineWidth = 2;
                c.setLineDash([3, 4]);
                c.beginPath();
                c.moveTo(0, -25);
                c.lineTo(0, 35);
                c.stroke();
                c.setLineDash([]);
                c.beginPath();
                c.arc(-63, 0, 19, 0, Math.PI * 2);
                c.fillStyle = '#4b9ceb4d';
                c.fill();
                this.glove(-67 + Math.sin(t * 1.8) * 6, 2, .7);
                c.beginPath();
                c.arc(65, 0, 18 + pulse * 4, 0, Math.PI * 2);
                c.fillStyle = '#ffcf3580';
                c.fill();
                this.glove(65, 1, .7);
                this.icon('bolt', 14, -1, 14, '#e7970a');
            }
            else {
                this.mouse(-26, 0, true);
                this.icon('bolt', 35, 0, 24, '#eda516');
            }
            this.display('3s', cardW / 2 - 26, -32, 39, 17, C.navy, '#ffffff');
        }
        else {
            this.star(0, 0, 34);
            this.icon('check', 0, 0, 19, '#538f2e');
            this.star(-66, -5, 9);
            this.star(65, 8, 12);
        }
        c.restore();
        this.display([copy.steer, copy.growth, copy.boostHold, copy.ready][phase], cx, y + 102, cardW - 20, phase === 2 ? 17 : 21, C.navy, '#ffffff');
    }
    labelLayoutFor(index) { return this.labelLayout[index]; }
    updateLabelAtlas(names) {
        const signature = names.join('\n');
        if (signature === this.labelsSignature)
            return;
        this.labelsSignature = signature;
        const c = this.labelCtx;
        c.clearRect(0, 0, 512, 512);
        c.font = '12px Alata, sans-serif';
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        this.labelLayout = [];
        let x = 0, y = 0;
        for (const [i, name] of names.entries()) {
            const w = Math.max(58, Math.min(176, Math.ceil(c.measureText(name).width) + 16));
            if (x + w > 512 && x > 0) {
                x = 0;
                y += 28;
            }
            this.labelLayout.push({ x, y, w, h: 28 });
            c.fillStyle = i === 0 ? '#ffe49fe8' : '#f3fff7da';
            c.beginPath();
            roundedRect(c, x + 2, y + 2, w - 4, 22, 6);
            c.fill();
            c.fillStyle = C.navy;
            c.fillText(name, x + w / 2, y + 13, w - 8);
            x += w + 6;
        }
        c.strokeStyle = '#fff8';
        c.lineWidth = 3;
        c.fillStyle = '#ffffff20';
        c.beginPath();
        c.arc(64, 340, 48, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = C.gold;
        c.beginPath();
        c.arc(164, 340, 16, 0, Math.PI * 2);
        c.fill();
        this.bonusIcon('magnet', 296, 320, 32, c);
        this.bonusIcon('double', 392, 320, 32, c);
        this.labelRevision++;
    }
    destroy() { this.probe.remove(); this.images.clear(); }
}
