import { jsonAsset } from "./AssetLoader.js";
export async function loadSprites() {
    return jsonAsset('./assets/sprites.json');
}
// UI bounds include the complete silhouette; the in-game pivot can exclude decorative features.
export function mountSkinPreviews(sprites) {
    for (const button of document.querySelectorAll('[data-skin]'))
        mountSkinPreview(button, sprites, Number(button.dataset.skin));
}
export function mountSkinPreview(host, sprites, id) {
    if (host.dataset.preview === String(id))
        return;
    const ns = 'http://www.w3.org/2000/svg', doc = host.ownerDocument ?? document;
    const sprite = sprites.find(s => s.kind === 'head' && s.id === id);
    if (!sprite)
        throw new Error('Missing skin preview');
    const svg = doc.createElementNS(ns, 'svg'), image = doc.createElementNS(ns, 'image');
    const [x, y, w, h] = sprite.pixels;
    svg.setAttribute('viewBox', `0 0 ${h + 4} ${w + 4}`);
    image.setAttribute('transform', `matrix(0 1 -1 0 ${y + h + 2} ${2 - x})`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('aria-hidden', 'true');
    image.setAttribute('href', `./assets/${sprite.file}`);
    image.setAttribute('width', String(sprite.size[0]));
    image.setAttribute('height', String(sprite.size[1]));
    svg.append(image);
    host.replaceChildren(svg);
    host.dataset.preview = String(id);
}
