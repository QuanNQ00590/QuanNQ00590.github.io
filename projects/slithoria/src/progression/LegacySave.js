/** Verified against both published Slithoria C3 exports: data.project[31].
 * Read this game's database only. Never enumerate, clear, upgrade or delete player storage.
 */
export const LEGACY_DATABASE = 'c3-localstorage-r3neqsumjf5';
export const LEGACY_STORE = 'keyvaluepairs';
export const LEGACY_KEYS = ['TotalFoodCount', 'TotalKillCount', 'TotalPlayerScore', 'PlayerBestScore', 'TotalPlayTime', 'TotalMatchCount', 'PlayerName', 'name_ok'];
export function readLegacySave(factory, timeoutMs = 1500) {
    if (!factory)
        return Promise.resolve({ status: 'unavailable', values: {} });
    return new Promise(resolve => {
        let done = false, db, request;
        const finish = (status, values = {}) => { if (done)
            return; done = true; clearTimeout(timer); db?.close(); resolve({ status, values }); };
        const timer = setTimeout(() => finish('unavailable'), timeoutMs);
        try {
            request = factory.open(LEGACY_DATABASE);
            request.onupgradeneeded = () => { request.transaction?.abort(); finish('ok'); }; // Missing DB: abort creation.
            request.onblocked = () => finish('unavailable');
            request.onerror = () => { if (!done)
                finish('unavailable'); };
            request.onsuccess = () => {
                db = request.result;
                if (done) {
                    db.close();
                    return;
                }
                if (!db.objectStoreNames.contains(LEGACY_STORE)) {
                    finish('ok');
                    return;
                }
                try {
                    const tx = db.transaction(LEGACY_STORE, 'readonly'), values = {};
                    tx.oncomplete = () => finish('ok', values);
                    tx.onabort = tx.onerror = () => finish('unavailable');
                    for (const key of LEGACY_KEYS) {
                        const get = tx.objectStore(LEGACY_STORE).get(key);
                        get.onsuccess = () => { if (get.result !== undefined)
                            values[key] = get.result; };
                    }
                }
                catch {
                    finish('unavailable');
                }
            };
        }
        catch {
            finish('unavailable');
        }
    });
}
