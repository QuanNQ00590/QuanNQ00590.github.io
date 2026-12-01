import { copies } from "../localization.js";
export function platformLocale(saved, platform) {
    for (const value of [saved, platform]) {
        const key = value?.toLowerCase().split(/[-_]/)[0];
        if (key && Object.hasOwn(copies, key))
            return key;
    }
    return 'tr';
}
