/* Tinker Bench v3.0 — analytics.js
 *
 * Event bus nội bộ, nhẹ và không phụ thuộc mạng:
 *   - track(event, props): ghi sự kiện vào ring buffer 120 sự kiện gần nhất,
 *     đồng thời chuyển tiếp sang window.TinkerBenchAnalytics.track(event, props) nếu có.
 *   - getRecent(limit): lấy các sự kiện gần nhất (cũ -> mới), mặc định toàn bộ buffer.
 *   - clear(): xoá buffer và dữ liệu lưu kèm.
 *   - summary(): đếm số lần xuất hiện theo tên sự kiện.
 *
 * Dữ liệu được lưu tùy chọn vào localStorage với khoá 'tinkerbench_analytics_v1'
 * (bỏ qua an toàn nếu localStorage không khả dụng hoặc bị chặn).
 */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});

  const MAX_EVENTS = 120;
  const STORAGE_KEY = 'tinkerbench_analytics_v1';

  let events = [];
  let persistence = true;

  /* ------------------------------------------------------------------ */
  /* Tiện ích                                                           */
  /* ------------------------------------------------------------------ */

  function cloneProps(props) {
    if (!props || typeof props !== 'object' || Array.isArray(props)) return {};
    try {
      const cloned = JSON.parse(JSON.stringify(props));
      return cloned && typeof cloned === 'object' && !Array.isArray(cloned) ? cloned : {};
    } catch (err) {
      const copy = {};
      const keys = Object.keys(props);
      for (let i = 0; i < keys.length; i++) copy[keys[i]] = props[keys[i]];
      return copy;
    }
  }

  function cloneEntry(entry) {
    return { event: entry.event, props: cloneProps(entry.props), ts: entry.ts };
  }

  function getStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (err) { /* localStorage bị chặn */ }
    return null;
  }

  function normalizeStored(item) {
    if (!item || typeof item !== 'object') return null;
    if (typeof item.event !== 'string') return null;
    const name = item.event.trim();
    if (!name) return null;
    return {
      event: name,
      props: cloneProps(item.props),
      ts: typeof item.ts === 'number' && isFinite(item.ts) ? item.ts : Date.now()
    };
  }

  function loadStored() {
    if (!persistence) return [];
    const store = getStorage();
    if (!store) return [];
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const out = [];
      for (let i = 0; i < parsed.length; i++) {
        const entry = normalizeStored(parsed[i]);
        if (entry) out.push(entry);
      }
      return out.slice(-MAX_EVENTS);
    } catch (err) {
      return [];
    }
  }

  function persist() {
    if (!persistence) return;
    const store = getStorage();
    if (!store) return;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch (err) { /* bỏ qua lỗi quota hoặc localStorage bị chặn */ }
  }

  function forward(name, props) {
    try {
      const sink = window.TinkerBenchAnalytics;
      if (sink && typeof sink.track === 'function') {
        sink.track(name, cloneProps(props));
      }
    } catch (err) {
      console.warn('[Analytics] TinkerBenchAnalytics.track lỗi:', err);
    }
  }

  /* ------------------------------------------------------------------ */
  /* API công khai                                                      */
  /* ------------------------------------------------------------------ */

  function track(event, props) {
    const name = typeof event === 'string' ? event.trim() : '';
    if (!name) return null;
    const entry = { event: name, props: cloneProps(props), ts: Date.now() };
    events.push(entry);
    if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
    persist();
    forward(name, entry.props);
    return cloneEntry(entry);
  }

  function getRecent(limit) {
    let list;
    if (limit === undefined || limit === null) {
      list = events;
    } else {
      const n = Math.floor(Number(limit));
      if (!isFinite(n) || n <= 0) return [];
      list = events.slice(-n);
    }
    return list.map(cloneEntry);
  }

  function clear() {
    events.length = 0;
    persist();
  }

  function summary() {
    const counts = {};
    for (let i = 0; i < events.length; i++) {
      const name = events[i].event;
      if (Object.prototype.hasOwnProperty.call(counts, name)) {
        counts[name] += 1;
      } else {
        Object.defineProperty(counts, name, {
          value: 1,
          enumerable: true,
          writable: true,
          configurable: true
        });
      }
    }
    return counts;
  }

  function setPersistence(enabled) {
    persistence = !!enabled;
    const store = getStorage();
    if (!store) return persistence;
    try {
      if (persistence) store.setItem(STORAGE_KEY, JSON.stringify(events));
      else store.removeItem(STORAGE_KEY);
    } catch (err) { /* bỏ qua */ }
    return persistence;
  }

  function isPersistenceEnabled() {
    return persistence;
  }

  events = loadStored();

  const Analytics = {
    MAX_EVENTS: MAX_EVENTS,
    STORAGE_KEY: STORAGE_KEY,
    track: track,
    getRecent: getRecent,
    clear: clear,
    summary: summary,
    setPersistence: setPersistence,
    isPersistenceEnabled: isPersistenceEnabled
  };

  TB.Analytics = Analytics;
})();
