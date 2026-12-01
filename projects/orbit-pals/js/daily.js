// Екран головоломки дня: серія, 7-денна шкала нагород, порятунок серії, відлік до наступної.
window.SSDaily = (function () {
  'use strict';

  const ST = window.SSStore;
  const A = window.SSAudio;
  const UI = window.SSUI;
  const I18N = window.SSI18n;
  const $ = (id) => document.getElementById(id);
  const tr = (k) => UI.tr(k);

  let timer = null;
  let today = null;

  const COIN = '<svg class="coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffd54a" stroke="#c48a12" stroke-width="2"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#e8a91c" stroke-width="1.5"/><path d="M12 8.2l1.2 2.5 2.7.3-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.3z" fill="#fff3c4"/></svg>';
  const star = (on) => '<svg class="st' + (on ? ' on' : '') + '" viewBox="0 0 24 24"><path d="' + UI.STAR_PATH + '"/></svg>';

  function render() {
    today = ST.dateKey();
    const info = ST.dailyInfo(today);
    const date = new Date(today + 'T12:00:00');
    // велика лише перша літера: «Середа, 7 жовтня», а не «7 Жовтня»
    const label = date.toLocaleDateString(I18N.lang, { weekday: 'long', day: 'numeric', month: 'long' });
    $('dailyDate').textContent = label.charAt(0).toLocaleUpperCase(I18N.lang) + label.slice(1);

    // складність: 6 видів у понеділок … 8 у суботу; неділя — 7 видів з домашніми планетами (як 8)
    const colors = [8, 6, 6, 7, 7, 8, 8][date.getDay()];
    $('dailyDiff').textContent = '●'.repeat(colors - 5) + '○'.repeat(9 - colors);

    $('streakNum').textContent = info.streak;
    $('streakBest').textContent = tr('bestStreak').replace('{n}', info.best);

    $('rescueBox').hidden = !info.canRescue || !window.SSPlatform.adsAvailable();
    if (info.canRescue) $('rescueText').textContent = tr('missed').replace('{n}', info.atRisk);

    // шкала: скільки днів поточного циклу вже пройдено і який «сьогодні»
    const doneInCycle = info.doneToday ? ((info.streak - 1) % 7) + 1 : info.streak % 7;
    const todayIdx = info.doneToday ? doneInCycle : info.nextDay;
    const track = $('dailyTrack');
    track.innerHTML = '';
    ST.DAILY_REWARDS.forEach((coins, i) => {
      const d = i + 1;
      const el = document.createElement('div');
      el.className = 'day' + (d <= doneInCycle ? ' done' : '') + (d === todayIdx ? ' today' : '') + (d === 7 ? ' prize' : '');
      // сьогоднішній день — така сама кнопка «Грати», як і велика під шкалою
      if (d === todayIdx && !info.doneToday) {
        el.classList.add('playable');
        el.setAttribute('role', 'button');
        el.tabIndex = 0;
        el.addEventListener('click', () => { A.unlock(); UI.startDaily(today); });
      }
      el.innerHTML = '<span>' + tr('dayN').replace('{n}', d) + '</span>' +
        (d === 7 ? star(true) : COIN) + '<b>' + coins + '</b>';
      if (d === 7) el.title = tr('dailyPrize');
      track.appendChild(el);
    });

    $('btnDailyPlay').hidden = info.doneToday;
    $('dailyDone').hidden = !info.doneToday;
    if (info.doneToday) {
      $('dailyStars').innerHTML = star(info.todayStars >= 1) + star(info.todayStars >= 2) + star(info.todayStars >= 3);
    }
    tick();
  }

  // Відлік до опівночі за місцевим часом; опівночі — нова головоломка
  function tick() {
    const now = new Date();
    if (ST.dateKey(now) !== today) {
      render();
      return;
    }
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const s = Math.max(0, Math.floor((midnight - now) / 1000));
    const hms = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((v) => String(v).padStart(2, '0')).join(':');
    $('dailyCountdown').textContent = tr('nextIn').replace('{t}', hms);
  }

  function rescue() {
    UI.rewarded().then((ok) => {
      if (!ok) return;
      if (ST.rescueStreak(today)) {
        A.sparkle();
        UI.toast(tr('streakSaved'));
      }
      render();
    });
  }

  const onClick = (id, fn) => $(id).addEventListener('click', () => { A.unlock(); fn(); });
  onClick('btnDailyPlay', () => UI.startDaily(today));
  onClick('btnDailyAgain', () => UI.startDaily(today));
  onClick('btnRescue', rescue);
  onClick('btnDailyBack', () => UI.showScreen('menu'));

  return {
    open() {
      render();
      clearInterval(timer);
      timer = setInterval(tick, 1000);
    },
    close() {
      clearInterval(timer);
      timer = null;
    },
    refresh() {
      if (timer) render();
    },
  };
})();
