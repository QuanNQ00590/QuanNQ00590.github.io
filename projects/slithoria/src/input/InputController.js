import { isUIEvent, ownGameEvent } from "./EventOwnership.js";
export class InputController {
    command = { angle: 0, steering: false, boost: false };
    steeringId = null;
    boostId = null;
    originX = 0;
    originY = 0;
    touchX = 0;
    touchY = 0;
    mouseX = 0;
    mouseY = 0;
    hasMouse = false;
    active = false;
    touchActive = false;
    pressed = false;
    keyBoost = false;
    lastTouch = -Infinity;
    splitX = 0;
    steeringRight = false;
    buttonPointers = new Set();
    buttonKeys = new Set();
    abort = new AbortController();
    element;
    constructor(element, boostButton) {
        this.element = element;
        const options = { signal: this.abort.signal };
        element.addEventListener('pointerdown', this.down, options);
        element.addEventListener('pointermove', this.move, options);
        element.addEventListener('pointerup', this.up, options);
        element.addEventListener('pointercancel', this.cancel, options);
        element.addEventListener('lostpointercapture', this.cancel, options);
        element.addEventListener('contextmenu', e => e.preventDefault(), options);
        window.addEventListener('keydown', this.keyDown, options);
        window.addEventListener('keyup', this.keyUp, options);
        window.addEventListener('blur', this.reset, options);
        window.addEventListener('resize', this.reset, options);
        if (boostButton) {
            const events = window;
            boostButton.addEventListener('pointerdown', e => {
                if (!this.active || boostButton.getAttribute('aria-disabled') === 'true')
                    return;
                this.buttonPointers.add(e.pointerId);
                try {
                    boostButton.setPointerCapture?.(e.pointerId);
                }
                catch { /* Window release still clears the hold. */ }
                e.preventDefault();
            }, options);
            const release = (e) => this.buttonPointers.delete(e.pointerId);
            window.addEventListener('pointerup', release, options);
            window.addEventListener('pointercancel', release, options);
            boostButton.addEventListener('lostpointercapture', release, options);
            boostButton.addEventListener('contextmenu', e => e.preventDefault(), options);
            boostButton.addEventListener('keydown', e => {
                if (!this.active || boostButton.getAttribute('aria-disabled') === 'true' || !['Space', 'Enter'].includes(e.code))
                    return;
                this.buttonKeys.add(e.code);
                e.preventDefault();
            }, options);
            boostButton.addEventListener('blur', () => this.buttonKeys.clear(), options);
            if (!('PointerEvent' in window)) {
                boostButton.addEventListener('touchstart', e => {
                    if (!this.active || boostButton.getAttribute('aria-disabled') === 'true')
                        return;
                    for (const t of e.changedTouches)
                        this.buttonPointers.add(t.identifier);
                    e.preventDefault();
                }, { ...options, passive: false });
                const releaseTouch = (e) => { for (const t of e.changedTouches)
                    this.buttonPointers.delete(t.identifier); };
                events.addEventListener('touchend', releaseTouch, options);
                events.addEventListener('touchcancel', releaseTouch, options);
            }
        }
        // This guard only suppresses native gestures; pointer/fallback handlers own the command.
        for (const surface of [element, boostButton])
            if (surface) {
                surface.addEventListener('touchstart', this.preventNativeTouch, { ...options, passive: false });
                surface.addEventListener('touchmove', this.preventNativeTouch, { ...options, passive: false });
            }
        // Explicit TouchEvent fallback for browsers that lack PointerEvent.
        if (!('PointerEvent' in window)) {
            element.addEventListener('touchstart', this.touchStart, { ...options, passive: false });
            element.addEventListener('touchmove', this.touchMove, { ...options, passive: false });
            element.addEventListener('touchend', this.touchEnd, { ...options, passive: false });
            element.addEventListener('touchcancel', this.touchEnd, { ...options, passive: false });
        }
    }
    preventNativeTouch = (e) => { if (this.active && e.cancelable)
        e.preventDefault(); };
    point(x, y) { const r = this.element.getBoundingClientRect(); return { x: (x - r.left) * (this.element.clientWidth || r.width) / r.width, y: (y - (r.top || 0)) * (r.height ? (this.element.clientHeight || r.height) / r.height : 1) }; }
    down = (e) => {
        if (!this.active || isUIEvent(e))
            return;
        if (e.pointerType === 'mouse') {
            if (performance.now() - this.lastTouch < 800)
                return;
            this.hasMouse = true;
            this.pressed = e.button === 0;
            const p = this.point(e.clientX, e.clientY);
            this.mouseX = p.x;
            this.mouseY = p.y;
        }
        else {
            this.lastTouch = performance.now();
            this.startTouch(e.pointerId, e.clientX, e.clientY);
        }
        ownGameEvent(e);
        try {
            this.element.setPointerCapture?.(e.pointerId);
        }
        catch { /* A cancelled pointer must not interrupt input handling. */ }
        e.preventDefault();
    };
    move = (e) => {
        if (!this.active || isUIEvent(e))
            return;
        if (e.pointerType === 'mouse') {
            if (performance.now() - this.lastTouch < 800)
                return;
            const p = this.point(e.clientX, e.clientY);
            this.mouseX = p.x;
            this.mouseY = p.y;
            this.hasMouse = true;
        }
        else if (e.pointerId === this.steeringId)
            this.moveTouch(e.clientX, e.clientY);
        else
            return;
        ownGameEvent(e);
    };
    up = (e) => { if (isUIEvent(e))
        return; if (e.pointerType === 'mouse')
        this.pressed = false;
    else
        this.endTouch(e.pointerId); };
    cancel = (e) => { if (isUIEvent(e))
        return; if (e.pointerType === 'mouse')
        this.pressed = false;
    else
        this.endTouch(e.pointerId); };
    keyDown = (e) => { if (this.active && e.code === 'Space' && !e.target?.closest?.('button,input,select,textarea')) {
        this.keyBoost = true;
        e.preventDefault();
    } };
    keyUp = (e) => { if (this.buttonKeys.delete(e.code))
        e.preventDefault(); if (e.code === 'Space') {
        const wasBoost = this.keyBoost;
        this.keyBoost = false;
        if (wasBoost)
            e.preventDefault();
    } };
    startTouch(id, x, y) {
        const p = this.point(x, y);
        x = p.x;
        y = p.y;
        this.hasMouse = false;
        if (this.steeringId === null) {
            const bounds = this.element.getBoundingClientRect();
            this.splitX = (this.element.clientWidth || bounds.width) / 2;
            // Keep the chosen hand for this gesture, even when the floating joystick moves.
            this.steeringRight = x >= this.splitX;
            this.steeringId = id;
            this.originX = this.touchX = x;
            this.originY = this.touchY = y;
            this.touchActive = true;
        }
        else if (id !== this.steeringId && this.boostId === null && (x >= this.splitX) !== this.steeringRight)
            this.boostId = id;
    }
    moveTouch(x, y) {
        const p = this.point(x, y);
        x = p.x;
        y = p.y;
        this.touchX = x;
        this.touchY = y;
        const dx = x - this.originX, dy = y - this.originY, d = Math.hypot(dx, dy);
        if (d > 135) {
            this.originX = x - dx / d * 135;
            this.originY = y - dy / d * 135;
        }
    }
    endTouch(id) {
        if (id === this.boostId)
            this.boostId = null;
        if (id === this.steeringId) {
            this.steeringId = null;
            this.boostId = null;
            this.touchActive = false;
            this.command.steering = false;
        }
    }
    touchStart = (e) => { if (!this.active || isUIEvent(e))
        return; this.lastTouch = performance.now(); for (const t of e.changedTouches)
        this.startTouch(t.identifier, t.clientX, t.clientY); e.preventDefault(); };
    touchMove = (e) => { if (!this.active || isUIEvent(e))
        return; for (const t of e.changedTouches)
        if (t.identifier === this.steeringId)
            this.moveTouch(t.clientX, t.clientY); e.preventDefault(); };
    touchEnd = (e) => { if (isUIEvent(e))
        return; for (const t of e.changedTouches)
        this.endTouch(t.identifier); e.preventDefault(); };
    /** Used by the canvas UI's single TouchEvent fallback dispatcher. */
    routeTouch(type, touches) { const event = { changedTouches: touches, preventDefault() { } }; if (type === 'touchstart')
        this.touchStart(event);
    else if (type === 'touchmove')
        this.touchMove(event);
    else
        this.touchEnd(event); }
    snapshot(headScreenX, headScreenY) {
        const c = this.command;
        c.boost = false;
        c.steering = false;
        if (!this.active)
            return c;
        if (this.steeringId !== null) {
            const dx = this.touchX - this.originX, dy = this.touchY - this.originY;
            if (Math.hypot(dx, dy) > 8) {
                c.angle = Math.atan2(dy, dx);
                c.steering = true;
            }
        }
        else if (this.hasMouse) {
            const dx = this.mouseX - headScreenX, dy = this.mouseY - headScreenY;
            if (Math.hypot(dx, dy) > 12) {
                c.angle = Math.atan2(dy, dx);
                c.steering = true;
            }
        }
        c.boost = this.pressed || this.keyBoost || this.boostId !== null || this.buttonPointers.size > 0 || this.buttonKeys.size > 0;
        return c;
    }
    reset = () => { this.steeringId = null; this.boostId = null; this.touchActive = false; this.pressed = false; this.keyBoost = false; this.hasMouse = false; this.buttonPointers.clear(); this.buttonKeys.clear(); this.command.steering = false; this.command.boost = false; };
    setActive(active) { if (this.active === active)
        return; this.active = active; this.reset(); }
    destroy() { this.abort.abort(); this.reset(); }
}
