import { formatTime } from './MenuUI.js';

export class HudUI {
  constructor(container, callbacks) {
    this.container = container;
    this.cb = callbacks;

    this.autoGas = false;
    this.input = {
      left: false,
      right: false,
      accelerate: false,
      brake: false,
      jump: false,
      wheelie: false,
      trick: false,
      steer: 0,
      trickJustPressed: false
    };

    this._keys = new Set();
    this._touchPointers = new Map();
    this._toastTimer = 0;
    this._bindKeyboard();
  }

  mount(trackCfg, bestTime, rivalsEnabled = true) {
    this.trackCfg = trackCfg;
    this.bestTime = bestTime;
    this.rivalsEnabled = rivalsEnabled;
    this.clearInputs();

    this.container.innerHTML = `
      <div class="hud-shell">
        <div class="hud-top">
          <div style="display:flex;gap:8px;align-items:flex-start;">
            ${
              rivalsEnabled
                ? `<div class="hud-box rank-box">
                    <div id="hud-rank" class="hud-rank-val">#11<small>/16</small></div>
                    <div class="hud-sub-line">POSISI</div>
                  </div>`
                : ''
            }
            <div class="hud-box">
              <div id="hud-timer" class="hud-timer-val">00:00.00</div>
              <div id="hud-best" class="hud-sub-line">
                Best: ${formatTime(bestTime)} · Gold: ${trackCfg.medals.gold}s
              </div>
            </div>
          </div>

          <div class="hud-progress-wrap">
            <div class="hud-track-name">${trackCfg.name}</div>
            <div class="progress-bar">
              <div id="hud-progress-fill" class="progress-fill"></div>
              <div id="hud-rival-pips" class="rival-pips"></div>
            </div>
            <div id="hud-checkpoint-text" class="hud-sub-line">Checkpoint 0/${trackCfg.checkpoints.length}</div>
          </div>

          <div class="hud-top-right">
            <div class="hud-box" style="text-align:right;">
              <div id="hud-score" class="hud-score-val">0</div>
              <div class="hud-sub-line">SKOR</div>
            </div>
            <button id="btn-hud-fs" class="hud-icon-btn" title="Layar Penuh">⛶</button>
            <button id="btn-hud-restart" class="hud-icon-btn" title="Restart (R)">↻</button>
            <button id="btn-hud-pause" class="hud-icon-btn" title="Jeda (Esc/P)">❚❚</button>
          </div>
        </div>

        <div class="hud-center">
          <div id="hud-countdown" class="countdown-text hidden">3</div>
          <div id="hud-toast" class="event-toast hidden"></div>
          <div id="hud-alert" class="surface-alert hidden"></div>
        </div>

        <div class="hud-bottom">
          <div class="touch-cluster">
            <div class="touch-row">
              <button class="touch-btn small-pill" data-action="wheelie">WHEELIE</button>
            </div>
            <div class="touch-row">
              <button class="touch-btn wide" data-action="left" aria-label="Belok Kiri">◀<span style="font-size:10px;">KIRI</span></button>
              <button class="touch-btn wide" data-action="right" aria-label="Belok Kanan">▶<span style="font-size:10px;">KANAN</span></button>
            </div>
          </div>

          <div class="hud-speed-center">
            <div class="speedo-box">
              <div id="hud-speed" class="speedo-val">0</div>
              <div class="speedo-unit">KM / H</div>
            </div>
            <div class="kb-hint">W/↑ Gas · S/↓ Rem · A/D Belok · Spasi Lompat · E Trik · Shift Wheelie</div>
          </div>

          <div class="touch-cluster" style="align-items:flex-end;">
            <div class="touch-row">
              <button id="btn-auto-gas" class="touch-btn small-pill ${this.autoGas ? 'auto-on' : ''}" title="Gas Otomatis">
                ${this.autoGas ? 'AUTO GAS: ON' : 'AUTO GAS'}
              </button>
              <button class="touch-btn jump" data-action="jump" aria-label="Lompat">JUMP</button>
              <button class="touch-btn trick" data-action="trick" aria-label="Trik">TRICK</button>
            </div>
            <div class="touch-row">
              <button class="touch-btn brake wide" data-action="brake" aria-label="Rem">BRAKE</button>
              <button class="touch-btn gas wide" data-action="accelerate" aria-label="Gas">GAS</button>
            </div>
          </div>
        </div>

        <div id="hud-modal-slot" class="hud-modal-backdrop hidden"></div>
      </div>
    `;

    this._cacheElements();
    this._bindTouchAndHudButtons();
  }

  _cacheElements() {
    this.elRank = this.container.querySelector('#hud-rank');
    this.elTimer = this.container.querySelector('#hud-timer');
    this.elProgress = this.container.querySelector('#hud-progress-fill');
    this.elRivalPips = this.container.querySelector('#hud-rival-pips');
    this.elCheckpoint = this.container.querySelector('#hud-checkpoint-text');
    this.elScore = this.container.querySelector('#hud-score');
    this.elSpeed = this.container.querySelector('#hud-speed');
    this.elCountdown = this.container.querySelector('#hud-countdown');
    this.elToast = this.container.querySelector('#hud-toast');
    this.elAlert = this.container.querySelector('#hud-alert');
    this.elModal = this.container.querySelector('#hud-modal-slot');
  }

  _bindTouchAndHudButtons() {
    this.container.querySelector('#btn-hud-pause')?.addEventListener('click', () => {
      this.cb.onPause && this.cb.onPause();
    });
    this.container.querySelector('#btn-hud-restart')?.addEventListener('click', () => {
      this.cb.onRestart && this.cb.onRestart();
    });
    this.container.querySelector('#btn-hud-fs')?.addEventListener('click', () => {
      this.cb.onToggleFullscreen && this.cb.onToggleFullscreen();
    });

    const autoBtn = this.container.querySelector('#btn-auto-gas');
    autoBtn?.addEventListener('click', () => {
      this.autoGas = !this.autoGas;
      autoBtn.classList.toggle('auto-on', this.autoGas);
      autoBtn.textContent = this.autoGas ? 'AUTO GAS: ON' : 'AUTO GAS';
      this._syncInputState();
    });

    const buttons = this.container.querySelectorAll('.touch-btn[data-action]');
    buttons.forEach((btn) => {
      const action = btn.getAttribute('data-action');
      const press = (e) => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        this._touchPointers.set(e.pointerId, { action, btn });
        btn.classList.add('active');
        this._recomputeTouchFlags(action, true);
      };
      const release = (e) => {
        const entry = this._touchPointers.get(e.pointerId);
        if (entry) {
          entry.btn.classList.remove('active');
          this._touchPointers.delete(e.pointerId);
          this._recomputeTouchFlags(entry.action, false);
        }
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  _recomputeTouchFlags(action, isDown) {
    if (isDown && action === 'trick') {
      this.input.trickJustPressed = true;
    }
    this._syncInputState();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyJ')) return;
      this._keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'KeyJ') {
        this.input.trickJustPressed = true;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        this.cb.onTogglePause && this.cb.onTogglePause();
      }
      if (e.code === 'KeyR') {
        this.cb.onQuickRestart && this.cb.onQuickRestart();
      }
      this._syncInputState();
    });

    window.addEventListener('keyup', (e) => {
      this._keys.delete(e.code);
      this._syncInputState();
    });

    window.addEventListener('pointerup', (e) => {
      const entry = this._touchPointers.get(e.pointerId);
      if (entry) {
        entry.btn.classList.remove('active');
        this._touchPointers.delete(e.pointerId);
        this._syncInputState();
      }
    });

    window.addEventListener('blur', () => {
      this.clearInputs();
    });
  }

  clearInputs() {
    this._keys.clear();
    this._touchPointers.clear();
    this.container.querySelectorAll('.touch-btn.active').forEach((b) => b.classList.remove('active'));
    this.input.left = false;
    this.input.right = false;
    this.input.accelerate = this.autoGas;
    this.input.brake = false;
    this.input.jump = false;
    this.input.wheelie = false;
    this.input.trick = false;
    this.input.steer = 0;
    this.input.trickJustPressed = false;
  }

  _syncInputState() {
    const touchHas = (act) => {
      for (const v of this._touchPointers.values()) {
        if (v.action === act) return true;
      }
      return false;
    };

    const left = this._keys.has('KeyA') || this._keys.has('ArrowLeft') || touchHas('left');
    const right = this._keys.has('KeyD') || this._keys.has('ArrowRight') || touchHas('right');
    const brake = this._keys.has('KeyS') || this._keys.has('ArrowDown') || touchHas('brake');
    const accel =
      (this._keys.has('KeyW') || this._keys.has('ArrowUp') || touchHas('accelerate') || this.autoGas) &&
      !brake;
    const jump = this._keys.has('Space') || touchHas('jump');
    const wheelie =
      this._keys.has('ShiftLeft') ||
      this._keys.has('ShiftRight') ||
      this._keys.has('KeyQ') ||
      touchHas('wheelie');

    this.input.left = left;
    this.input.right = right;
    this.input.accelerate = accel;
    this.input.brake = brake;
    this.input.jump = jump;
    this.input.wheelie = wheelie;
    this.input.steer = (right ? 1 : 0) - (left ? 1 : 0);
  }

  consumeFrameInputs() {
    const snap = { ...this.input };
    this.input.trickJustPressed = false;
    return snap;
  }

  setCountdown(text) {
    if (!this.elCountdown) return;
    if (!text) {
      this.elCountdown.classList.add('hidden');
    } else {
      this.elCountdown.textContent = text;
      this.elCountdown.classList.remove('hidden');
    }
  }

  showToast(text, duration = 1.6) {
    if (!this.elToast) return;
    this.elToast.textContent = text;
    this.elToast.classList.remove('hidden');
    this._toastTimer = duration;
  }

  update(
    dt,
    { time, speed, score, progress, cpDone, cpTotal, surface, offTrack, wheelie, activeTrick, boostTimer, standings }
  ) {
    if (this.elTimer) this.elTimer.textContent = formatTime(time);
    if (this.elSpeed) this.elSpeed.textContent = Math.round(speed * 3.6);
    if (this.elScore) this.elScore.textContent = Math.round(score).toLocaleString('id-ID');
    if (this.elProgress) this.elProgress.style.width = `${Math.min(100, Math.max(0, progress * 100)).toFixed(1)}%`;
    if (this.elCheckpoint) this.elCheckpoint.textContent = `Checkpoint ${cpDone}/${cpTotal}`;

    if (this.elRank && standings) {
      this.elRank.innerHTML = `#${standings.rank}<small>/${standings.total}</small>`;
    }
    if (this.elRivalPips && standings) {
      const len = this.trackCfg.length;
      this.elRivalPips.innerHTML = standings.list
        .map((r) => {
          const pct = Math.min(99, Math.max(1, (r.s / len) * 100));
          return `<span class="rival-pip ${r.isPlayer ? 'player' : ''}" style="left:${pct.toFixed(1)}%;background:${r.color};"></span>`;
        })
        .join('');
    }

    if (this._toastTimer > 0) {
      this._toastTimer -= dt;
      if (this._toastTimer <= 0 && this.elToast) {
        this.elToast.classList.add('hidden');
      }
    }

    if (this.elAlert) {
      if (offTrack) {
        this.elAlert.textContent = '⚠ TEPI TEBING — KEMBALI KE JALUR!';
        this.elAlert.classList.remove('hidden');
      } else if (surface === 'ice' || surface === 'moss') {
        this.elAlert.textContent = surface === 'moss' ? '🌿 BATU LUMUT LICIN!' : '❄ JALAN ES LICIN!';
        this.elAlert.classList.remove('hidden');
      } else if (activeTrick) {
        this.elAlert.textContent = `★ ${activeTrick}!`;
        this.elAlert.classList.remove('hidden');
      } else if (boostTimer > 0.1) {
        this.elAlert.textContent = '⚡ STYLE BOOST!';
        this.elAlert.classList.remove('hidden');
      } else if (wheelie > 0.35) {
        this.elAlert.textContent = 'WHEELIE BONUS!';
        this.elAlert.classList.remove('hidden');
      } else {
        this.elAlert.classList.add('hidden');
      }
    }
  }

  showPauseModal() {
    this.elModal.classList.remove('hidden');
    this.elModal.innerHTML = `
      <div class="hud-modal">
        <h2>BALAPAN DIJEDA</h2>
        <p style="margin:0;color:var(--text-muted);font-size:13px;">Lintasan: ${this.trackCfg.name}</p>
        <div class="modal-actions">
          <button id="m-resume" class="btn-primary">LANJUTKAN</button>
          <button id="m-restart" class="btn-secondary">RESTART</button>
          <button id="m-menu" class="btn-secondary">MENU UTAMA</button>
        </div>
      </div>
    `;
    this.elModal.querySelector('#m-resume').onclick = () => this.cb.onResume();
    this.elModal.querySelector('#m-restart').onclick = () => this.cb.onRestart();
    this.elModal.querySelector('#m-menu').onclick = () => this.cb.onMainMenu();
  }

  showCrashModal(reason, canRespawn) {
    this.elModal.classList.remove('hidden');
    this.elModal.innerHTML = `
      <div class="hud-modal">
        <h2 style="color:var(--danger);">CRASH!</h2>
        <p style="margin:0;color:#fecaca;font-size:14px;">${reason}</p>
        <div class="modal-actions">
          <button id="m-restart" class="btn-primary">RESTART BALAPAN</button>
          ${canRespawn ? `<button id="m-cp" class="btn-secondary">Lanjut Checkpoint</button>` : ''}
          <button id="m-menu" class="btn-secondary">MENU UTAMA</button>
        </div>
      </div>
    `;
    this.elModal.querySelector('#m-restart').onclick = () => this.cb.onRestart();
    if (canRespawn) {
      this.elModal.querySelector('#m-cp').onclick = () => this.cb.onCheckpointRespawn();
    }
    this.elModal.querySelector('#m-menu').onclick = () => this.cb.onMainMenu();
  }

  showFinishModal({ time, bestTime, isNewBest, score, medal, unlockedNextName, hasNextTrack, standings }) {
    const rankNum = standings ? standings.rank : 1;
    const rankTitle =
      standings && standings.total > 1
        ? rankNum === 1
          ? '🏆 JUARA 1!'
          : `🏁 POSISI #${rankNum} / ${standings.total}`
        : '🏁 SELESAI!';
    const medalUI =
      medal === 'gold'
        ? '🥇 GOLD'
        : medal === 'silver'
        ? '🥈 SILVER'
        : medal === 'bronze'
        ? '🥉 BRONZE'
        : 'FINISHER';

    const standingsRows = standings
      ? `<div class="standings-list">
          ${standings.list
            .map(
              (r, idx) => `
            <div class="standing-row ${r.isPlayer ? 'me' : ''}">
              <span>#${idx + 1} ${r.name}</span>
              <span>${r.finished ? formatTime(r.time) : `${Math.round((r.s / this.trackCfg.length) * 100)}%`}</span>
            </div>`
            )
            .join('')}
        </div>`
      : '';

    this.elModal.classList.remove('hidden');
    this.elModal.innerHTML = `
      <div class="hud-modal">
        <h2 style="color:var(--gold);">${rankTitle} · ${medalUI}</h2>
        ${
          isNewBest
            ? `<div style="font-size:12px;font-weight:800;color:#4ade80;letter-spacing:0.1em;">★ REKOR WAKTU TERBAIK BARU! ★</div>`
            : ''
        }
        ${
          unlockedNextName
            ? `<div style="background:rgba(34,197,94,0.18);border:1px solid rgba(34,197,94,0.45);padding:6px 10px;border-radius:6px;font-size:12.5px;color:#bbf7d0;">
                🔓 Track Baru Terbuka: <strong>${unlockedNextName}</strong>!
              </div>`
            : ''
        }
        <div class="modal-stats">
          <div class="modal-stat">
            <small>Waktu Anda</small>
            <strong>${formatTime(time)}</strong>
          </div>
          <div class="modal-stat">
            <small>Best Time</small>
            <strong>${formatTime(bestTime)}</strong>
          </div>
          <div class="modal-stat">
            <small>Total Skor</small>
            <strong style="color:var(--gold);">${Math.round(score).toLocaleString('id-ID')}</strong>
          </div>
        </div>
        ${standingsRows}
        <div class="modal-actions">
          <button id="m-restart" class="btn-secondary">MAIN LAGI</button>
          ${hasNextTrack ? `<button id="m-next" class="btn-primary">TRACK BERIKUTNYA ▸</button>` : ''}
          <button id="m-menu" class="btn-secondary">MENU UTAMA</button>
        </div>
      </div>
    `;
    this.elModal.querySelector('#m-restart').onclick = () => this.cb.onRestart();
    this.elModal.querySelector('#m-menu').onclick = () => this.cb.onMainMenu();
    if (hasNextTrack) {
      this.elModal.querySelector('#m-next').onclick = () => this.cb.onNextTrack();
    }
  }

  hideModal() {
    if (this.elModal) {
      this.elModal.classList.add('hidden');
      this.elModal.innerHTML = '';
    }
  }
}
