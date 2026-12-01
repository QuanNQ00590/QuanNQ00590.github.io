'use strict';
(function () {
  const GG = window.GG;
  const $ = (id) => document.getElementById(id);
  const S = (d, extra) => `<svg viewBox="0 0 24 24"${extra || ''}>${d}</svg>`;
  const ST = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
  const IC = {
    pause: S('<rect x="6" y="5" width="4.2" height="14" rx="1.5"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.5"/>'),
    play: S('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>'),
    gear: S('<path fill-rule="evenodd" d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.3 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>'),
    back: S(`<path d="M15 5l-7 7 7 7" ${ST} stroke-width="3.2"/>`),
    next: S(`<path d="M9 5l7 7-7 7" ${ST} stroke-width="3.2"/>`),
    star: S('<path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z"/>'),
    coin: S('<circle cx="12" cy="12" r="10" fill="#ffc400"/><circle cx="12" cy="12" r="7.2" fill="none" stroke="#b36a00" stroke-width="1.6"/><path d="M13.2 5.8l-4.4 7h3l-1 5.4 4.4-7h-3z" fill="#fff4c2"/>'),
    lock: S('<rect x="5" y="10.5" width="14" height="10.5" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/>'),
    retry: S(`<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" ${ST} stroke-width="3"/><path d="M4.5 4.5v4.8h4.8" ${ST} stroke-width="3"/>`),
    home: S('<path d="M3 11.2l9-7.2 9 7.2V20a1 1 0 0 1-1 1h-5.2v-6h-5.6v6H4a1 1 0 0 1-1-1z"/>'),
    grid: S('<rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/>'),
    tv: S('<rect x="2" y="5" width="20" height="14" rx="3.2"/><path d="M10 9.2v5.6l4.8-2.8z" fill="#063a20"/>'),
    inf: S(`<path d="M7 8.2a3.8 3.8 0 1 0 0 7.6c3 0 7-7.6 10-7.6a3.8 3.8 0 1 1 0 7.6c-3 0-7-7.6-10-7.6z" ${ST} stroke-width="3"/>`),
    cube: S('<rect x="4" y="4" width="16" height="16" rx="4.5"/><rect x="6.8" y="8" width="10.4" height="4.8" rx="1.6" fill="rgba(0,0,0,.45)"/>'),
    music: S('<path d="M9 17.5V6.2l10.5-2v11.3" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="6.4" cy="17.6" r="2.9"/><circle cx="16.9" cy="15.6" r="2.9"/>'),
    sfx: S(`<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.6a4.8 4.8 0 0 1 0 6.8M18.6 6a8.5 8.5 0 0 1 0 12" ${ST} stroke-width="2.2"/>`),
    check: S(`<path d="M5 12.5l4.5 4.5L19 7.5" ${ST} stroke-width="3.4"/>`),
    trophy: S('<path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.4A5 5 0 0 1 13 14.8V18h3v3H8v-3h3v-3.2A5 5 0 0 1 8.4 12H8a4 4 0 0 1-4-4V5h3zm-1 4v1a2 2 0 0 0 1.2 1.8A5 5 0 0 1 7 8V7zm12 0h-1v1c0 .6 0 1.2-.2 1.8A2 2 0 0 0 18 8z"/>'),
  };
  const stars = (n, cls) => [0, 1, 2].map((i) => `<span class="st ${i < n ? 'on' : ''} ${cls || ''}">${IC.star}</span>`).join('');

  const U = GG.ui = {
    cur: null, tab: 'easy', modalOpen: false, hudOn: false, hudCache: {}, adCooldown: 0,
    icon: (n) => IC[n],

    init() {
      document.querySelectorAll('[data-icon]').forEach((e) => { e.innerHTML = IC[e.dataset.icon] || ''; });
      document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
        GG.audio.unlock(); GG.audio.play('click'); this.act(el.dataset.act, el);
      });
    },
    loading(p) { const b = $('lbar'); if (b) b.style.width = Math.round(p * 100) + '%'; },
    show(id) {
      for (const s of ['sLoad', 'sMenu', 'sLevels', 'sShop']) $(s).classList.toggle('hide', s !== id);
      this.cur = id || null; this.refreshChips();
    },
    refreshChips() {
      if (!GG.save.d) return;
      document.querySelectorAll('.v-coins').forEach((e) => { e.textContent = GG.save.d.coins; });
      document.querySelectorAll('.v-stars').forEach((e) => { e.textContent = GG.save.totalStars(); });
      document.querySelectorAll('.v-best').forEach((e) => { e.textContent = GG.save.d.endlessBest; });
    },
    toast(msg) {
      const t = $('toast'); t.textContent = msg; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
      clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 1700);
    },
    modal(html, cls) { $('toast').classList.remove('show'); const m = $('modal'); m.innerHTML = `<div class="panel ${cls || ''}">${html}</div>`; m.classList.remove('hide'); this.modalOpen = true; },
    closeModal() { const m = $('modal'); m.classList.add('hide'); m.innerHTML = ''; this.modalOpen = false; },
    hud(on) {
      this.hudOn = on; $('hud').classList.toggle('hide', !on);
      if (!on) { $('tapStart').classList.add('hide'); }
    },

    // ---------- navigation ----------
    // Glitch-bar screen transition; `fn` runs while the screen is covered.
    wipe(fn) {
      const w = $('wipe'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go');
      setTimeout(fn, 180);
    },
    menu() { this.closeModal(); this.hud(false); if (GG.game.mode !== 'attract') GG.game.toMenu(); GG.audio.music('menu'); this.show('sMenu'); this.renderMenu(); },
    levels() { this.closeModal(); this.hud(false); if (GG.game.mode !== 'attract') GG.game.toMenu(); GG.game.setAttractTheme(this.tab); GG.audio.music('menu'); this.show('sLevels'); this.renderLevels(); },
    shop() { this.show('sShop'); this.renderShop(); },
    // Both go through the portal pre-roll (GameDistribution shows one on the session's first PLAY).
    startLevel(d, i) { this.closeModal(); GG.sdk.preroll(() => this.wipe(() => { this.show(null); this.tab = d; GG.game.startLevel(d, i); })); },
    startEndless() { this.closeModal(); GG.sdk.preroll(() => this.wipe(() => { this.show(null); GG.game.startEndless(); })); },
    withMidgame(fn) { this.closeModal(); GG.sdk.midgame(fn); },
    // The next level to play: first unfinished level, starting from the selected world.
    nextTarget() {
      const order = [...GG.DIFFS.slice(GG.DIFFS.indexOf(this.tab)), ...GG.DIFFS.slice(0, GG.DIFFS.indexOf(this.tab))];
      for (const d of order) for (let i = 0; i < GG.LEVELS_PER; i++) {
        if (d === 'easy' && i === 0 && GG.save.d.tutorialDone) continue;
        if (!GG.save.lvl(d, i).done && GG.save.unlocked(d, i)) return [d, i];
      }
      return null;
    },
    renderMenu() {
      const nt = this.nextTarget();
      $('playSub').textContent = nt ? `${GG.DIFF[nt[0]].label} ${nt[1] + 1} · ${GG.LEVEL_NAMES[nt[0]][nt[1]]}` : 'ALL LEVELS CLEARED';
    },
    nextLevel() {
      const g = GG.game; let d = g.diff, i = g.idx + 1;
      if (i >= GG.LEVELS_PER) {
        const di = GG.DIFFS.indexOf(d) + 1;
        if (di >= GG.DIFFS.length) { this.levels(); this.toast('You beat every level! Legend!'); return; }
        d = GG.DIFFS[di]; i = 0; this.tab = d; GG.save.d.tab = d; GG.save.write();
      }
      this.startLevel(d, i);
    },

    act(name, el) {
      const g = GG.game, sv = GG.save.d;
      switch (name) {
        case 'play': { const nt = this.nextTarget(); if (nt) this.startLevel(nt[0], nt[1]); else this.levels(); break; }
        case 'levels': this.levels(); break;
        case 'skipTut': sv.tutorialDone = true; GG.save.write(); this.toast('Tutorial skipped'); this.startLevel('easy', 1); break;
        case 'back': this.menu(); break;
        case 'endless': this.startEndless(); break;
        case 'shop': this.shop(); break;
        case 'settings': this.settings(); break;
        case 'tab': this.tab = el.dataset.d; sv.tab = this.tab; GG.save.write(); GG.game.setAttractTheme(this.tab); this.renderLevels(); break;
        case 'lvl': this.startLevel(el.dataset.d, +el.dataset.i); break;
        case 'locked': GG.audio.play('error'); this.toast('Beat the previous level first!'); break;
        case 'pause': this.pauseGame(); break;
        case 'resume': this.closeModal(); g.resume(); break;
        case 'restart': this.closeModal(); g.restartLevel(); break;
        case 'retry': this.closeModal(); g.respawn(); break;
        case 'cont': GG.sdk.rewarded(() => { this.closeModal(); g.continueHere(); }, () => this.toast('Ad not available right now')); break;
        case 'toLevels': this.withMidgame(() => this.levels()); break;
        case 'toMenu': this.withMidgame(() => this.menu()); break;
        case 'next': this.withMidgame(() => this.nextLevel()); break;
        case 'replay': this.closeModal(); g.startLevel(g.diff, g.idx); break;
        case 'double': GG.sdk.rewarded(() => {
          const r = g.result; if (r.doubled) return; r.doubled = true; GG.save.addCoins(r.reward);
          el.disabled = true; el.classList.add('used'); el.innerHTML = IC.check + ' DOUBLED!'; this.countUp($('rwv'), r.reward, r.reward * 2); GG.audio.play('buy');
        }, () => this.toast('Ad not available right now')); break;
        case 'eretry': this.closeModal(); g.startEndless(); break;
        case 'music': sv.music = !sv.music; GG.save.write(); GG.audio.apply(); this.syncToggles(); break;
        case 'sfx': sv.sfx = !sv.sfx; GG.save.write(); GG.audio.apply(); this.syncToggles(); break;
        case 'close': this.closeModal(); break;
        case 'reset': this.modal(`<h2 class="title danger">RESET?</h2><p class="sub">All levels, stars, coins and skins will be erased.</p>
          <div class="row"><button class="btn ghost" data-act="settings">CANCEL</button><button class="btn red" data-act="resetYes">ERASE</button></div>`); break;
        case 'resetYes': { const keep = { music: sv.music, sfx: sv.sfx }; GG.save.d = Object.assign(GG.save.def(), keep); GG.save.write(); this.tab = 'easy'; this.closeModal(); this.menu(); this.toast('Progress reset'); break; }
        case 'buy': this.buy(el.dataset.id); break;
        case 'equip': sv.skin = el.dataset.id; GG.save.write(); this.renderShop(); break;
        case 'freeCoins': GG.sdk.rewarded(() => { GG.save.addCoins(100); this.adCooldown = Date.now() + 180000; this.refreshChips(); this.renderShop(); GG.audio.play('buy'); this.toast('+100 coins!'); }, () => this.toast('Ad not available right now')); break;
      }
    },

    // ---------- level select ----------
    renderLevels() {
      const t = this.tab;
      $('sLevels').dataset.theme = t;
      $('tabs').innerHTML = GG.DIFFS.map((k) => `<button class="tab t-${k} ${k === t ? 'on' : ''}" data-act="tab" data-d="${k}">
        <b>${GG.DIFF[k].label}</b><small>${GG.THEMES[k].name}</small><span class="ts">${IC.star}${GG.save.stars(k)}/30</span></button>`).join('');
      const info = { easy: 'Chill speed · 2 checkpoints per level', medium: 'Faster · saws & tunnels · 1 checkpoint', hard: 'Max speed · no checkpoints · pure skill' }[t];
      $('world').innerHTML = `<span class="wname">${GG.THEMES[t].name}</span><span class="winfo">${info}</span>`;
      let html = '';
      for (let i = 0; i < GG.LEVELS_PER; i++) {
        const rec = GG.save.lvl(t, i), un = rec.done || GG.save.unlocked(t, i), cur = un && !rec.done;
        html += `<button class="lvl ${un ? '' : 'locked'} ${rec.done ? 'done' : ''} ${cur ? 'cur' : ''}" data-act="${un ? 'lvl' : 'locked'}" data-d="${t}" data-i="${i}">
          ${un ? `<span class="num">${i + 1}</span><span class="stars">${stars(rec.stars)}</span>` : `<span class="lk">${IC.lock}</span>`}
          ${un && !rec.done && rec.best ? `<span class="best">${rec.best}%</span>` : ''}</button>`;
      }
      $('lgrid').innerHTML = html;
      this.refreshChips();
    },

    // ---------- shop ----------
    renderShop() {
      const d = GG.save.d, ts = GG.save.totalStars();
      const adReady = Date.now() > this.adCooldown;
      $('shopTop').innerHTML = `<button class="btn ad sm" data-act="freeCoins" ${adReady ? '' : 'disabled'}>${IC.tv} ${adReady ? 'FREE +100' : 'COME BACK SOON'}</button>`;
      $('shop').innerHTML = GG.SKINS.map((s) => {
        const owned = d.owned.includes(s.id), eq = d.skin === s.id; let btn;
        if (eq) btn = `<button class="btn sm green" disabled>${IC.check} EQUIPPED</button>`;
        else if (owned) btn = `<button class="btn sm" data-act="equip" data-id="${s.id}">EQUIP</button>`;
        else if (s.stars) btn = ts >= s.stars ? `<button class="btn sm gold" data-act="buy" data-id="${s.id}">UNLOCK</button>` : `<button class="btn sm locked" disabled>${IC.star} ${s.stars} STARS</button>`;
        else btn = `<button class="btn sm gold ${d.coins < s.price ? 'poor' : ''}" data-act="buy" data-id="${s.id}">${IC.coin} ${s.price}</button>`;
        return `<div class="skin ${eq ? 'eq' : ''}"><canvas width="120" height="120" data-skin="${s.id}"></canvas><b>${s.name}</b>${btn}</div>`;
      }).join('');
      this.previews = [...$('shop').querySelectorAll('canvas')].map((c) => [c, GG.skin(c.dataset.skin)]);
      this.refreshChips();
    },
    buy(id) {
      const s = GG.skin(id), d = GG.save.d;
      if (d.owned.includes(id)) return;
      if (s.stars) { if (GG.save.totalStars() < s.stars) { GG.audio.play('error'); return; } }
      else { if (d.coins < s.price) { GG.audio.play('error'); this.toast(`Need ${s.price - d.coins} more coins`); return; } d.coins -= s.price; }
      d.owned.push(id); d.skin = id; GG.save.write(); GG.audio.play('buy'); this.toast(s.name + ' unlocked!'); this.renderShop();
    },

    // ---------- settings / pause ----------
    toggles() {
      const d = GG.save.d;
      return `<div class="toggles"><button class="tgl ${d.music ? 'on' : ''}" data-act="music">${IC.music}<span>MUSIC</span><i></i></button>
        <button class="tgl ${d.sfx ? 'on' : ''}" data-act="sfx">${IC.sfx}<span>SOUND</span><i></i></button></div>`;
    },
    syncToggles() {
      const d = GG.save.d;
      document.querySelectorAll('.tgl[data-act="music"]').forEach((e) => e.classList.toggle('on', d.music));
      document.querySelectorAll('.tgl[data-act="sfx"]').forEach((e) => e.classList.toggle('on', d.sfx));
    },
    settings() {
      this.modal(`<h2 class="title">SETTINGS</h2>${this.toggles()}
        <div class="row"><button class="btn ghost sm" data-act="reset">RESET PROGRESS</button></div>
        <div class="row"><button class="btn primary" data-act="close" data-primary>${IC.check} DONE</button></div>
        <p class="credits">GRAVITY GLITCH · v1.0</p>`);
    },
    pauseGame() {
      if (!GG.game.pause()) return;
      const g = GG.game, lvl = g.mode === 'level';
      this.modal(`<h2 class="title">PAUSED</h2>
        <p class="sub">${lvl ? `${GG.DIFF[g.diff].label} ${g.idx + 1} · ${g.L.name} · ${g.pct}%` : `ENDLESS · ${g.dist()} m`}</p>
        <div class="row"><button class="btn primary big" data-act="resume" data-primary>${IC.play} RESUME</button></div>
        ${this.toggles()}
        <div class="row">${lvl ? `<button class="btn ghost" data-act="restart">${IC.retry} RESTART</button><button class="btn ghost" data-act="toLevels">${IC.grid} LEVELS</button>`
          : `<button class="btn ghost" data-act="eretry">${IC.retry} RESTART</button>`}<button class="btn ghost" data-act="toMenu">${IC.home}</button></div>`);
    },
    autoPause() { if (GG.game.state === 'play' && !this.modalOpen) this.pauseGame(); },

    // ---------- in-run ----------
    // A run starts immediately (now) or waits for a tap (after pause / revive).
    onRunBegin(now) {
      this.closeModal(); this.hud(true); this.hudCache = {};
      const g = GG.game, lvl = g.mode === 'level';
      $('hud').classList.toggle('endless', !lvl);
      $('bSkip').classList.toggle('hide', !(lvl && g.L.tutorial));
      $('pmarks').innerHTML = lvl ? g.L.cps.map((c) => `<i style="left:${(c.x / g.L.finishX) * 100}%"></i>`).join('') : '';
      $('tapStart').classList.toggle('hide', now);
      if (now) {
        const a = $('attempt');
        a.innerHTML = lvl ? `<small>${GG.DIFF[g.diff].label} ${g.idx + 1}${g.L.finale ? ' · FINALE' : ''}</small>${g.L.name.toUpperCase()}${g.attempt > 1 ? `<em>ATTEMPT ${g.attempt}</em>` : ''}`
          : `<small>ENDLESS RUN</small>BEST ${GG.save.d.endlessBest} m`;
        a.classList.remove('go'); void a.offsetWidth; a.classList.add('go');
      }
    },
    onRunGo() { $('tapStart').classList.add('hide'); },
    onPrompt() { /* the prompt itself is drawn on the canvas */ },
    // Screen position of the HUD coin icon (target for flying coins).
    coinTarget() {
      if (!this.hudOn) return null;
      const r = document.querySelector('#hud .chip i').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    bumpCoins() { const c = document.querySelector('#hud .chip'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); },
    tick() {
      const g = GG.game;
      if (this.hudOn && g.b) {
        const c = this.hudCache, lvl = g.mode === 'level';
        const v = lvl ? g.pct : g.dist();
        if (c.v !== v) { c.v = v; if (lvl) { $('pfill').style.width = v + '%'; $('ptxt').textContent = v + '%'; } else $('ptxt').textContent = v + ' m'; }
        if (c.coins !== g.coinsGot) { c.coins = g.coinsGot; $('hcoins').textContent = lvl ? `${g.coinsGot}/${g.L.totalCoins}` : g.coinsGot; }
      }
      if (this.cur === 'sShop' && this.previews) for (const [cv, s] of this.previews) GG.art.preview(cv, s, g.t);
    },
    onDeath() {
      const g = GG.game;
      if (g.mode === 'endless') return this.endlessOver();
      const rec = GG.save.lvl(g.diff, g.idx), cp = !!g.cp;
      this.modal(`<h2 class="title danger glitchy" data-t="CRASHED!">CRASHED!</h2>
        <div class="pct"><div class="pbar big"><div class="pfill" style="width:${g.pct}%"></div><i class="bestmark" style="left:${rec.best || 0}%"></i></div>
        <div class="ptext"><b>${g.pct}%</b><span>BEST ${rec.best || 0}%</span></div></div>
        <div class="row"><button class="btn primary big" data-act="retry" data-primary>${IC.retry} ${cp ? 'CHECKPOINT' : 'RETRY'}</button></div>
        ${g.revived ? '' : `<div class="row"><button class="btn ad" data-act="cont">${IC.tv} CONTINUE HERE</button></div>`}
        <div class="row">${cp ? `<button class="btn ghost sm" data-act="restart">${IC.retry} FROM START</button>` : ''}<button class="btn ghost sm" data-act="toLevels">${IC.grid} LEVELS</button></div>
        <p class="hint">Attempt ${g.attempt} · press SPACE to retry</p>`, 'over');
    },
    onWin(r) {
      const g = GG.game, last = g.idx === GG.LEVELS_PER - 1;
      this.modal(`<h2 class="title win">LEVEL COMPLETE!</h2><p class="sub">${GG.DIFF[g.diff].label} ${g.idx + 1} · ${g.L.name}${r.attempt > 1 ? ` · ${r.attempt} attempts` : ' · FIRST TRY!'}</p>
        <div class="bigstars">${stars(0, 'big')}</div>
        <div class="reward">${IC.coin}<b id="rwv">0</b></div>
        <p class="sub small">Coins ${r.coins}/${r.total} · ${r.first ? 'First clear bonus x2' : 'Clear bonus'} +${r.reward - r.coins}</p>
        <div class="row"><button class="btn ad" data-act="double">${IC.tv} DOUBLE COINS</button></div>
        <div class="row nw"><button class="btn ghost sq" data-act="replay" aria-label="Replay">${IC.retry}</button>
          <button class="btn primary big" data-act="next" data-primary>${!last ? 'NEXT' : g.diff === 'hard' ? 'DONE' : 'NEXT WORLD'} ${IC.next}</button>
          <button class="btn ghost sq" data-act="toLevels" aria-label="Levels">${IC.grid}</button></div>`, 'win');
      const st = document.querySelectorAll('#modal .bigstars .st');
      for (let i = 0; i < r.stars; i++) setTimeout(() => { if (st[i]) { st[i].classList.add('on', 'pop'); GG.audio.play('star', i); } }, 350 + i * 380);
      setTimeout(() => this.countUp($('rwv'), 0, r.reward), 300);
    },
    endlessOver() {
      const g = GG.game;
      this.modal(`<h2 class="title danger">GAME OVER</h2>
        <div class="dist"><b>${g.dist()}</b><span>METERS</span></div>
        <p class="sub">${g.newBest ? `<span class="newbest">${IC.trophy} NEW BEST!</span>` : `BEST ${GG.save.d.endlessBest} m`}</p>
        <div class="reward">${IC.coin}<b>+${g.coinsGot}</b></div>
        ${g.revived ? '' : `<div class="row"><button class="btn ad" data-act="cont">${IC.tv} REVIVE</button></div>`}
        <div class="row nw"><button class="btn ghost sq" data-act="toMenu" aria-label="Menu">${IC.home}</button><button class="btn primary big" data-act="eretry" data-primary>${IC.retry} RETRY</button></div>
        <p class="hint">press SPACE to retry</p>`, 'over');
      this.refreshChips();
    },
    countUp(el, from, to) {
      if (!el) return; const t0 = performance.now(), d = 700;
      const f = (now) => { const k = Math.min(1, (now - t0) / d); el.textContent = '+' + Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    },
    // Placeholder shown for rewarded ads when not running on CrazyGames.
    fakeAd(cb) {
      const f = $('fakeAd'); f.classList.remove('hide'); GG.audio.setAd(true);
      const bar = f.querySelector('i'); bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth;
      bar.style.transition = 'width 1.6s linear'; bar.style.width = '100%';
      setTimeout(() => { f.classList.add('hide'); GG.audio.setAd(false); cb(); }, 1700);
    },
  };
})();
