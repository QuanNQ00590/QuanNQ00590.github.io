import { cleanName } from "../progression/Progress.js";
import { platformLocale } from "./locale.js";
/** Late SDK metadata may supply defaults; stored or newly edited choices always win. */
export function bindPlatformPreferences(platform, progress, changed) {
    let disposed = false;
    const apply = () => {
        if (disposed)
            return;
        if (platform.language && progress.platformDefaults({ locale: platformLocale(undefined, platform.language) }))
            changed();
        void platform.playerInfo().then(profile => {
            if (!disposed && profile.authorized && profile.name && progress.platformDefaults({ name: cleanName(profile.name) }))
                changed();
        }).catch(() => { });
    };
    const unsubscribe = platform.onAvailable ? platform.onAvailable(apply) : (apply(), () => { });
    return () => { disposed = true; unsubscribe(); };
}
