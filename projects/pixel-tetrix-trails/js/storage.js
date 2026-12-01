(function () {
  "use strict";
  function defaults() {
    return { highestUnlocked: 1, completed: [], muted: false, lastPage: 1, hints: PTT.CONFIG.STARTING_HINTS };
  }
  function load() {
    var data = defaults();
    try {
      var raw = localStorage.getItem(PTT.CONFIG.SAVE_KEY);
      if (!raw) return data;
      var parsed = JSON.parse(raw);
      data.highestUnlocked = Math.max(1, Math.min(90, Number(parsed.highestUnlocked) || 1));
      data.completed = Array.isArray(parsed.completed) ? parsed.completed.filter(function (n, i, a) {
        return Number.isInteger(n) && n >= 1 && n <= 90 && a.indexOf(n) === i;
      }) : [];
      data.muted = parsed.muted === true;
      data.lastPage = Math.max(1, Math.min(3, Number(parsed.lastPage) || 1));
      if(Number.isFinite(Number(parsed.hints)))data.hints=Math.max(0,Math.floor(Number(parsed.hints)));
    } catch (err) { data = defaults(); }
    return data;
  }
  function save(data) {
    try { localStorage.setItem(PTT.CONFIG.SAVE_KEY, JSON.stringify(data)); } catch (err) { /* private mode */ }
  }
  PTT.Storage = { defaults: defaults, load: load, save: save };
}());
