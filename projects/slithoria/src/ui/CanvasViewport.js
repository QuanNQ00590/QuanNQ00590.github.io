export function limitDesktopViewport(yandex, device, coarse) { return yandex && (device ? device === 'desktop' : !coarse); }
/** Letterbox only the Yandex desktop playfield. SDK classification wins over the boot fallback. */
export class CanvasViewport {
    canvas;
    yandex;
    changed;
    unsubscribe = () => { };
    media;
    platform;
    disposed = false;
    constructor(canvas, yandex, changed) {
        this.canvas = canvas;
        this.yandex = yandex;
        this.changed = changed;
        this.media = matchMedia('(pointer: coarse)');
        this.media.addEventListener('change', this.apply);
        this.apply();
    }
    apply = () => {
        if (this.disposed)
            return;
        const limited = limitDesktopViewport(this.yandex, this.platform?.deviceType, this.media.matches);
        if (this.canvas.hasAttribute('data-desktop-limited') === limited)
            return;
        this.canvas.toggleAttribute('data-desktop-limited', limited);
        this.changed();
    };
    attach(platform) { this.unsubscribe(); this.platform = platform; this.apply(); this.unsubscribe = platform.onAvailable?.(this.apply) ?? (() => { }); }
    destroy() { this.disposed = true; this.unsubscribe(); this.media.removeEventListener('change', this.apply); }
}
