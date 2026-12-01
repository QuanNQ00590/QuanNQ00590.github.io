import { hitContains } from "./CanvasUI.js";
import { ownUIEvent, ownGameEvent } from "../input/EventOwnership.js";
/** A gesture belongs to UI or gameplay from pointer-down until release. */
export class UIPointer {
    owned = new Map();
    abort = new AbortController();
    canvas;
    ui;
    action;
    gesture;
    blocks;
    boost = false;
    preservePropagation;
    constructor(canvas, ui, action, gesture, blocks, forwardTouch = () => { }, preservePropagation = false) {
        this.preservePropagation = preservePropagation;
        this.canvas = canvas;
        this.ui = ui;
        this.action = action;
        this.gesture = gesture;
        this.blocks = blocks;
        const o = { capture: true, signal: this.abort.signal };
        canvas.addEventListener('pointerdown', this.down, o);
        canvas.addEventListener('pointermove', this.move, o);
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
            canvas.addEventListener(type, this.up, o);
        canvas.addEventListener('contextmenu', e => e.preventDefault(), o);
        canvas.addEventListener('touchstart', e => { if (e.cancelable)
            e.preventDefault(); }, { ...o, passive: false });
        canvas.addEventListener('touchmove', e => { if (e.cancelable)
            e.preventDefault(); }, { ...o, passive: false });
        if (!('PointerEvent' in window))
            for (const [type, handler] of [['touchstart', this.down], ['touchmove', this.move], ['touchend', this.up], ['touchcancel', this.up]])
                canvas.addEventListener(type, (event) => {
                    const e = event, free = [];
                    this.consume(e);
                    for (const t of e.changedTouches) {
                        const owned = this.owned.has(t.identifier), proxy = { pointerId: t.identifier, pointerType: 'touch', button: 0, clientX: t.clientX, clientY: t.clientY, type: type === 'touchend' ? 'pointerup' : type === 'touchcancel' ? 'pointercancel' : type, preventDefault() { }, stopImmediatePropagation() { } };
                        handler(proxy);
                        if (!owned && !this.owned.has(t.identifier) && !this.blocks())
                            free.push(t);
                    }
                    if (free.length) {
                        forwardTouch(type, free);
                        ownGameEvent(e);
                    }
                }, { ...o, passive: false });
        window.addEventListener('blur', () => this.reset(), o);
    }
    point(e) { const r = this.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * this.ui.width / r.width, y: (e.clientY - r.top) * this.ui.height / r.height }; }
    consume(e) { ownUIEvent(e); e.preventDefault(); if (!this.preservePropagation)
        e.stopImmediatePropagation(); }
    down = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0)
            return;
        this.gesture();
        const p = this.point(e), hit = [...this.ui.hits].reverse().find(h => hitContains(h, p.x, p.y));
        if (!hit && !this.blocks())
            return;
        this.consume(e);
        this.owned.set(e.pointerId, { hit: hit ?? { id: 'blocked', x: 0, y: 0, w: 0, h: 0, enabled: false }, x: p.x, y: p.y, lastX: p.x });
        if (hit?.enabled) {
            this.ui.pressed = hit.id;
            if (hit.hold)
                this.boost = true;
        }
        this.ui.invalidate();
        try {
            this.canvas.setPointerCapture(e.pointerId);
        }
        catch { /* A cancelled native gesture will release ownership. */ }
    };
    move = (e) => { const owner = this.owned.get(e.pointerId); if (!owner) {
        if (this.blocks())
            this.consume(e);
        return;
    } this.consume(e); owner.lastX = this.point(e).x; };
    up = (e) => {
        const owner = this.owned.get(e.pointerId);
        if (!owner)
            return;
        this.consume(e);
        this.owned.delete(e.pointerId);
        this.boost = [...this.owned.values()].some(o => o.hit.enabled && o.hit.hold);
        this.ui.pressed = '';
        this.ui.invalidate();
        if (e.type !== 'pointerup' || !owner.hit.enabled)
            return;
        const p = this.point(e), dx = p.x - owner.x;
        if (owner.hit.id === 'swipe-skins') {
            if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(p.y - owner.y))
                this.action(dx < 0 ? 'skin-next' : 'skin-prev');
            return;
        }
        if (!owner.hit.hold && this.ui.hit(p.x, p.y)?.id === owner.hit.id && Math.hypot(dx, p.y - owner.y) < 24)
            this.action(owner.hit.id);
    };
    reset() { for (const owner of this.owned.values())
        owner.hit = { ...owner.hit, enabled: false, hold: false }; this.boost = false; this.ui.pressed = ''; this.ui.invalidate(); /* Keep ownership until release so menu drags cannot leak into gameplay. */ }
    destroy() { this.abort.abort(); this.owned.clear(); this.reset(); }
}
