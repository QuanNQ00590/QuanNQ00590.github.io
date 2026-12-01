import { jsonAsset } from "../art/AssetLoader.js";
export async function loadCatalog() {
    const skins = await jsonAsset('./assets/skins.json');
    if (skins.length !== 40 || skins.some((s, i) => s.id !== i))
        throw new Error('Invalid skin catalog');
    return skins;
}
