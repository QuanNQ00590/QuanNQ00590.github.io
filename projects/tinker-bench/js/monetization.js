/* Tinker Bench — lớp trung gian IAA/IAP (quảng cáo & giao dịch trong ứng dụng).
 *
 * Chế độ mặc định là MÔ PHỎNG: mọi quảng cáo/giao dịch chỉ diễn ra trong game,
 * không phát sinh tiền thật và luôn hiển thị nhãn "mô phỏng".
 *
 * Khi phát hành thật, nạp một bridge TRƯỚC tệp này (hoặc gán window.TinkerBenchBridge):
 *
 *   window.TinkerBenchBridge = {
 *     init?(): Promise<void>,
 *     showRewardedAd(placement): Promise<{ completed: boolean }>,
 *     showInterstitialAd(placement): Promise<void | { shown: boolean }>,
 *     purchase(product): Promise<{ status: 'success'|'cancelled'|'failed', orderId?: string, receipt?: string }>,
 *     restorePurchases?(): Promise<{ status: 'success', entitlements: string[] }>,
 *   };
 *
 * Lưu ý tuân thủ:
 *  - Quảng cáo có thưởng chỉ chạy khi người chơi chủ động bấm; chỉ cấp thưởng khi
 *    SDK xác nhận completed === true.
 *  - Quảng cáo chèn chỉ gọi ở điểm nghỉ tự nhiên, có tần suất giới hạn ở phía game.
 *  - Giao dịch thật phải được xác minh ở máy chủ (receipt/server-side verification)
 *    trước khi bridge trả về status === 'success'. Không cấp quyền lợi từ dữ liệu
 *    do client tự khai báo.
 */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});

  const PLACEMENT_LABELS = {
    double_reward: 'Nhân đôi thưởng đơn hàng',
    speed_revive: 'Thêm 30 giây Chạy đua',
    free_coins: 'Nhận xu miễn phí',
    between_jobs: 'Quảng cáo giữa các đơn'
  };

  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  function fmtTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return '00:' + String(s).padStart(2, '0');
  }

  class MonetizationService {
    constructor() {
      this.bridge = (typeof window !== 'undefined' && window.TinkerBenchBridge) || null;
      this.busy = false;
      this.overlay = null;
      this._keyHandler = null;
      this._timer = null;
      this._lastPlacement = '';
    }

    isMock() { return !this.bridge; }

    providerName() {
      return this.bridge && this.bridge.name ? String(this.bridge.name) : (this.bridge ? 'bridge' : 'mock');
    }

    isBusy() { return this.busy; }

    async init() {
      if (this.bridge && typeof this.bridge.init === 'function') {
        try { await this.bridge.init(); } catch (err) { console.warn('[Monetization] init bridge lỗi:', err); }
      }
    }

    async showRewarded(placement) {
      if (this.busy) return { completed: false, reason: 'busy' };
      const label = PLACEMENT_LABELS[placement] || placement || 'Phần thưởng';
      if (this.bridge && typeof this.bridge.showRewardedAd === 'function') {
        this.busy = true;
        try {
          const res = await this.bridge.showRewardedAd(placement);
          const completed = res === true || !!(res && res.completed);
          return { completed, provider: this.providerName() };
        } catch (err) {
          console.warn('[Monetization] rewarded bridge lỗi:', err);
          return { completed: false, reason: 'error' };
        } finally {
          this.busy = false;
        }
      }
      return this._mockAd({ rewarded: true, placement, label, seconds: 3 });
    }

    async showInterstitial(placement) {
      if (this.busy) return { shown: false, reason: 'busy' };
      const label = PLACEMENT_LABELS[placement] || placement || 'Quảng cáo';
      if (this.bridge && typeof this.bridge.showInterstitialAd === 'function') {
        this.busy = true;
        try {
          const res = await this.bridge.showInterstitialAd(placement);
          return { shown: !(res && res.shown === false), provider: this.providerName() };
        } catch (err) {
          console.warn('[Monetization] interstitial bridge lỗi:', err);
          return { shown: false, reason: 'error' };
        } finally {
          this.busy = false;
        }
      }
      return this._mockAd({ rewarded: false, placement, label, seconds: 4 });
    }

    async purchase(product) {
      if (!product) return { status: 'failed', reason: 'unknown_product' };
      if (this.busy) return { status: 'failed', reason: 'busy' };
      if (this.bridge && typeof this.bridge.purchase === 'function') {
        this.busy = true;
        try {
          const res = await this.bridge.purchase({ productId: product.id, type: product.type, name: product.name });
          const status = res && ['success', 'cancelled', 'failed'].includes(res.status) ? res.status : 'failed';
          return { status, orderId: res && res.orderId, receipt: res && res.receipt, provider: this.providerName() };
        } catch (err) {
          console.warn('[Monetization] purchase bridge lỗi:', err);
          return { status: 'failed', reason: 'bridge_error' };
        } finally {
          this.busy = false;
        }
      }
      return this._mockCheckout(product);
    }

    async restorePurchases() {
      if (this.busy) return { status: 'failed', reason: 'busy' };
      if (this.bridge && typeof this.bridge.restorePurchases === 'function') {
        this.busy = true;
        try {
          const res = await this.bridge.restorePurchases();
          return {
            status: res && res.status ? res.status : 'success',
            entitlements: Array.isArray(res && res.entitlements) ? res.entitlements : [],
            provider: this.providerName()
          };
        } catch (err) {
          console.warn('[Monetization] restore bridge lỗi:', err);
          return { status: 'failed', reason: 'bridge_error' };
        } finally {
          this.busy = false;
        }
      }
      return { status: 'success', entitlements: [], provider: 'mock', mock: true };
    }

    /* ------------------------------------------------------------------ */
    /* Mô phỏng quảng cáo                                                 */
    /* ------------------------------------------------------------------ */

    _mockAd(opts) {
      return new Promise((resolve) => {
        if (!document.body) { resolve({ completed: false, reason: 'no_dom' }); return; }
        this.busy = true;
        this._lastPlacement = opts.placement || '';
        let remaining = opts.seconds;
        let done = false;
        let tick = null;

        const wrap = document.createElement('div');
        wrap.className = 'mon-overlay';
        wrap.id = 'monOverlay';
        wrap.setAttribute('role', 'dialog');
        wrap.setAttribute('aria-modal', 'true');
        wrap.innerHTML = `
          <div class="mon-card mon-ad-card">
            <div class="mon-tag">QUẢNG CÁO MINH HỌA · CHƯA KẾT NỐI SDK THẬT</div>
            <div class="mon-ad-screen">
              <div class="mon-ad-brand">Tinker<span>Ads</span></div>
              <div class="mon-ad-emoji">${opts.rewarded ? '🎁' : '📺'}</div>
              <div class="mon-ad-title">${opts.rewarded ? 'Video có thưởng' : 'Quảng cáo giữa các đơn'}</div>
              <div class="mon-ad-sub">${opts.label}</div>
              <div class="mon-progress"><i id="monAdBar"></i></div>
              <div class="mon-ad-note">${opts.rewarded
                ? 'Phần thưởng chỉ được cấp sau khi xem hết và bấm “Nhận thưởng”.'
                : 'Quảng cáo chèn chỉ xuất hiện ở điểm nghỉ, có giới hạn tần suất và tắt được bằng gói “Bỏ quảng cáo chèn”.'}</div>
            </div>
            <div class="mon-foot">
              <span class="mon-count" id="monAdCount">Còn ${fmtTime(remaining)}</span>
              <div class="mon-foot-actions">
                <button type="button" class="btn ghost small" id="monAdCancel">${opts.rewarded ? 'Hủy, không nhận thưởng' : 'Đang phát...'}</button>
                <button type="button" class="btn coral small" id="monAdClaim" disabled>${opts.rewarded ? 'Nhận thưởng' : 'Tiếp tục'}</button>
              </div>
            </div>
          </div>`;
        document.body.appendChild(wrap);
        this.overlay = wrap;

        const bar = wrap.querySelector('#monAdBar');
        const count = wrap.querySelector('#monAdCount');
        const cancelBtn = wrap.querySelector('#monAdCancel');
        const claimBtn = wrap.querySelector('#monAdClaim');

        const finish = (completed) => {
          if (done) return;
          done = true;
          if (tick) clearInterval(tick);
          this._removeOverlay();
          this.busy = false;
          resolve(opts.rewarded
            ? { completed: !!completed, mock: true, provider: 'mock' }
            : { shown: true, completed: !!completed, mock: true, provider: 'mock' });
        };

        const onKey = (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (opts.rewarded) finish(false);
            return;
          }
          if (e.key === 'Tab') return;
          // Chặn phím tắt game khi đang phát quảng cáo
          if (/^[0-9hHrRpP ]$/.test(e.key)) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        };
        window.addEventListener('keydown', onKey, true);
        this._keyHandler = onKey;

        if (!opts.rewarded) {
          cancelBtn.disabled = true;
          cancelBtn.textContent = 'Đang phát...';
        }
        cancelBtn.addEventListener('click', () => { if (opts.rewarded) finish(false); });
        claimBtn.addEventListener('click', () => { if (!claimBtn.disabled) finish(true); });

        const t0 = performance.now();
        const totalMs = opts.seconds * 1000;
        const update = () => {
          if (done) return;
          const elapsed = performance.now() - t0;
          remaining = Math.max(0, (totalMs - elapsed) / 1000);
          const pct = Math.max(0, Math.min(100, (elapsed / totalMs) * 100));
          bar.style.width = pct.toFixed(1) + '%';
          count.textContent = remaining > 0.02 ? ('Còn ' + fmtTime(remaining)) : 'Đã xem xong';
          if (remaining <= 0.02) {
            claimBtn.disabled = false;
            if (!opts.rewarded) {
              cancelBtn.disabled = false;
              cancelBtn.textContent = 'Đóng';
              cancelBtn.onclick = () => finish(true);
            }
            if (tick) { clearInterval(tick); tick = null; }
            try { claimBtn.focus({ preventScroll: true }); } catch (err) { /* bỏ qua */ }
          }
        };
        tick = setInterval(update, 80);
        this._timer = tick;
        update();
        try { (opts.rewarded ? cancelBtn : claimBtn).focus({ preventScroll: true }); } catch (err) { /* bỏ qua */ }
      });
    }

    /* ------------------------------------------------------------------ */
    /* Mô phỏng thanh toán                                                */
    /* ------------------------------------------------------------------ */

    _mockCheckout(product) {
      return new Promise((resolve) => {
        if (!document.body) { resolve({ status: 'failed', reason: 'no_dom' }); return; }
        this.busy = true;
        let done = false;
        const wrap = document.createElement('div');
        wrap.className = 'mon-overlay';
        wrap.id = 'monOverlay';
        wrap.setAttribute('role', 'dialog');
        wrap.setAttribute('aria-modal', 'true');
        wrap.innerHTML = `
          <div class="mon-card mon-pay-card">
            <div class="mon-tag warn">THANH TOÁN THỬ NGHIỆM · KHÔNG TRỪ TIỀN THẬT</div>
            <div class="mon-pay-head">
              <div class="mon-pay-icon">${product.icon || '💎'}</div>
              <div>
                <div class="mon-pay-name">${product.name}</div>
                <div class="mon-pay-type">${product.type === 'consumable' ? 'Vật phẩm tiêu hao' : (product.type === 'pass' ? 'Thẻ theo kỳ · cộng dồn thời hạn' : 'Mua một lần · không tiêu hao')}</div>
              </div>
            </div>
            <p class="mon-pay-desc">${product.desc || ''}</p>
            <div class="mon-pay-price">${product.priceLabel || (product.price + 'đ')}<small>Giá tham chiếu, đã gồm thuế</small></div>
            <p class="mon-pay-fine">Đây là cửa hàng mô phỏng để kiểm thử luồng IAP. Khi phát hành thật, giao dịch phải qua cổng thanh toán của nền tảng và được xác minh ở máy chủ trước khi cấp quyền lợi.</p>
            <div class="mon-foot-actions center">
              <button type="button" class="btn ghost small" id="monPayCancel">Hủy giao dịch</button>
              <button type="button" class="btn danger small" id="monPayFail">Giả lập lỗi</button>
              <button type="button" class="btn coral small" id="monPayOk">Thanh toán thử · ${product.priceLabel || (product.price + 'đ')}</button>
            </div>
          </div>`;
        document.body.appendChild(wrap);
        this.overlay = wrap;

        const finish = (status) => {
          if (done) return;
          done = true;
          this._removeOverlay();
          this.busy = false;
          if (status === 'success') {
            resolve({ status: 'success', orderId: 'MOCK-' + Date.now().toString(36).toUpperCase(), provider: 'mock', mock: true });
          } else {
            resolve({ status, provider: 'mock', mock: true });
          }
        };
        const onKey = (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            finish('cancelled');
            return;
          }
          if (e.key === 'Tab') return;
          if (/^[0-9hHrRpP ]$/.test(e.key)) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        };
        window.addEventListener('keydown', onKey, true);
        this._keyHandler = onKey;

        wrap.querySelector('#monPayCancel').addEventListener('click', () => finish('cancelled'));
        wrap.querySelector('#monPayFail').addEventListener('click', () => finish('failed'));
        wrap.querySelector('#monPayOk').addEventListener('click', () => finish('success'));
        try { wrap.querySelector('#monPayOk').focus({ preventScroll: true }); } catch (err) { /* bỏ qua */ }
      });
    }

    _removeOverlay() {
      if (this._timer) { clearInterval(this._timer); this._timer = null; }
      if (this._keyHandler) {
        window.removeEventListener('keydown', this._keyHandler, true);
        this._keyHandler = null;
      }
      if (this.overlay && this.overlay.parentNode) this.overlay.parentNode.removeChild(this.overlay);
      this.overlay = null;
    }
  }

  TB.MonetizationService = MonetizationService;
})();
