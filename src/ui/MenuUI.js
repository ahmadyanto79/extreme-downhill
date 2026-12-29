import { TRACKS, getTrackById } from '../data/tracks.js';
import { BIKES, getBikeById } from '../data/bikes.js';
import {
  CHARACTER_PRESETS,
  SKIN_TONES,
  HAIR_STYLES,
  HAIR_COLORS,
  OUTFIT_STYLES,
  HELMET_STYLES,
  BACK_GEAR_STYLES,
  GOGGLE_LENS_COLORS,
  GEAR_COLORS,
  PANTS_COLORS,
  getCharacterPreset
} from '../data/customization.js';

export function formatTime(sec) {
  if (sec === null || sec === undefined || Number.isNaN(sec)) return '--:--.--';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec - Math.floor(sec)) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export class MenuUI {
  constructor(container, storage, callbacks) {
    this.container = container;
    this.storage = storage;
    this.cb = callbacks;
    this.activePanel = null;
    this.lockNotice = '';
    this.previewHideHelmet = true;
  }

  openPanel(panelName) {
    this.activePanel = panelName;
    this.lockNotice = '';
    if (this.cb.onViewChange) this.cb.onViewChange(panelName || 'home');
    this.render();
  }

  render() {
    const d = this.storage.data;
    const track = getTrackById(d.selectedTrackId);
    const bike = getBikeById(d.selectedBikeId);
    const preset = getCharacterPreset(d.character.presetId);

    this.container.innerHTML = `
      <div class="menu-shell">
        <header class="menu-header">
          <div class="brand-wrap">
            <div class="brand-kicker">3D MOUNTAIN BIKE RACING · ${d.settings.rivalsEnabled ? 'VS AI RIVALS' : 'TIME TRIAL'}</div>
            <h1 class="brand-title">EXTREME <span>DOWNHILL</span></h1>
          </div>
          <div class="header-summary">
            <div class="summary-chip">
              <small>Track Aktif</small>
              <strong>${track.name}</strong>
            </div>
            <div class="summary-chip">
              <small>Sepeda</small>
              <strong>${bike.name}</strong>
            </div>
            <div class="summary-chip">
              <small>Pembalap #${d.character.raceNumber || preset.defaultNumber}</small>
              <strong>${preset.name}</strong>
            </div>
          </div>
        </header>

        <div class="menu-body">
          <nav class="main-nav" aria-label="Menu Utama">
            <button id="btn-play" class="nav-btn primary">
              <span>PLAY</span>
              <span class="btn-sub">${track.name} ▸</span>
            </button>
            <button id="btn-tracks" class="nav-btn">
              <span>SELECT TRACK</span>
              <span class="btn-sub">${TRACKS.length} Lintasan</span>
            </button>
            <button id="btn-garage" class="nav-btn">
              <span>GARAGE</span>
              <span class="btn-sub">${bike.name}</span>
            </button>
            <button id="btn-character" class="nav-btn">
              <span>CHARACTER</span>
              <span class="btn-sub">${preset.name}</span>
            </button>
            <button id="btn-customize" class="nav-btn">
              <span>CUSTOMIZE</span>
              <span class="btn-sub">Baju, Helm & Gear</span>
            </button>
            <button id="btn-settings" class="nav-btn">
              <span>SETTINGS</span>
              <span class="btn-sub">Grafis: ${d.settings.graphics.toUpperCase()}</span>
            </button>
          </nav>

          ${this.activePanel ? this._renderSubPanel() : ''}
        </div>

        <footer class="menu-footer">
          <span>Geser layar / mouse di latar 3D untuk memutar kamera pratinjau</span>
          <span>Optimal Landscape Smartphone & Desktop</span>
        </footer>
      </div>
    `;

    this._bindEvents();
  }

  _renderSubPanel() {
    switch (this.activePanel) {
      case 'tracks':
        return this._renderTrackPanel();
      case 'garage':
        return this._renderGaragePanel();
      case 'character':
        return this._renderCharacterPanel();
      case 'customize':
        return this._renderCustomizePanel();
      case 'settings':
        return this._renderSettingsPanel();
      default:
        return '';
    }
  }

  _renderTrackPanel() {
    const d = this.storage.data;
    const cards = TRACKS.map((t, idx) => {
      const unlocked = this.storage.isTrackUnlocked(t.id);
      const rec = d.records[t.id] || { bestTime: null, bestScore: 0, medal: 'none', bestRank: null };
      const selected = d.selectedTrackId === t.id;
      const medalLabel =
        rec.medal === 'gold'
          ? '🥇 GOLD'
          : rec.medal === 'silver'
          ? '🥈 SILVER'
          : rec.medal === 'bronze'
          ? '🥉 BRONZE'
          : unlocked
          ? 'SIAP'
          : '🔒 TERKUNCI';
      const medalClass = unlocked ? `medal-${rec.medal}` : 'medal-none';
      const prevName = idx > 0 ? TRACKS[idx - 1].name : '';

      return `
        <button class="track-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
          data-track-id="${t.id}" data-unlocked="${unlocked}" data-prev="${prevName}">
          <div class="track-card-top">
            <span class="track-name">${t.order}. ${t.name}</span>
            <span class="medal-badge ${medalClass}">${medalLabel}</span>
          </div>
          <div class="track-desc">${t.description}</div>
          <div class="track-tags">
            ${t.features.map((f) => `<span class="track-tag">${f}</span>`).join('')}
          </div>
          <div class="track-meta">
            <span>${t.length}m · ${t.difficulty}${rec.bestRank ? ` · #${rec.bestRank}` : ''}</span>
            <span>Best: ${formatTime(rec.bestTime)}</span>
          </div>
        </button>
      `;
    }).join('');

    return `
      <section class="sub-panel wide" aria-label="Pilih Track">
        <div class="panel-head">
          <h2>PILIH LINTASAN (${TRACKS.length} TRACK)</h2>
          <button id="btn-close-panel" class="panel-close">TUTUP ✕</button>
        </div>
        <div class="panel-scroll">
          ${
            this.lockNotice
              ? `<div style="background:rgba(239,68,68,0.18);border:1px solid rgba(239,68,68,0.45);padding:8px 12px;border-radius:6px;font-size:12px;color:#fecaca;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <span>${this.lockNotice}</span>
                  <button id="btn-unlock-practice" class="btn-secondary" style="padding:4px 10px;font-size:11px;">Buka Semua (Mode Bebas)</button>
                </div>`
              : ''
          }
          <div class="track-grid">${cards}</div>
        </div>
        <div class="panel-footer">
          <span style="font-size:12px;color:var(--text-muted);">
            Gold: ≤ ${getTrackById(d.selectedTrackId).medals.gold}s · Silver: ≤ ${getTrackById(d.selectedTrackId).medals.silver}s · Bronze: ≤ ${getTrackById(d.selectedTrackId).medals.bronze}s
          </span>
          <button id="btn-play-from-tracks" class="btn-primary">MULAI BALAPAN ▸</button>
        </div>
      </section>
    `;
  }

  _renderGaragePanel() {
    const d = this.storage.data;
    const bike = getBikeById(d.selectedBikeId);

    return `
      <section class="sub-panel" aria-label="Garasi Sepeda">
        <div class="panel-head">
          <h2>GARAGE — PILIH SEPEDA</h2>
          <button id="btn-close-panel" class="panel-close">TUTUP ✕</button>
        </div>
        <div class="panel-scroll">
          <div>
            <div class="section-label">Model Sepeda Downhill</div>
            <div class="option-row">
              ${BIKES.map(
                (b) => `
                <button class="option-chip ${b.id === bike.id ? 'active' : ''}" data-bike-id="${b.id}">
                  ${b.name}
                </button>`
              ).join('')}
            </div>
          </div>

          <div style="font-size:12.5px;color:var(--text-muted);line-height:1.45;">
            <strong style="color:#fff;">${bike.name}</strong> (${bike.tag}) — ${bike.description}
          </div>

          <div class="stat-list">
            ${[
              ['Kecepatan', bike.stats.speed],
              ['Handling', bike.stats.handling],
              ['Stabilitas', bike.stats.stability],
              ['Suspensi', bike.stats.suspension]
            ]
              .map(
                ([label, val]) => `
              <div class="stat-row">
                <span>${label}</span>
                <div class="stat-track"><div class="stat-fill" style="width:${val}%"></div></div>
                <strong>${val}</strong>
              </div>`
              )
              .join('')}
          </div>

          <div>
            <div class="section-label">Warna Frame Sepeda</div>
            <div class="swatch-row">
              ${bike.colors
                .map(
                  (c) => `
                <button class="swatch ${d.bikeColor === c ? 'active' : ''}"
                  style="background:${c}" data-bike-color="${c}" aria-label="Warna ${c}"></button>`
                )
                .join('')}
            </div>
          </div>
        </div>
        <div class="panel-footer">
          <span style="font-size:12px;color:var(--text-muted);">Model 3D & fisika disesuaikan</span>
          <button id="btn-play-from-panel" class="btn-primary">GAS BALAPAN ▸</button>
        </div>
      </section>
    `;
  }

  _renderCharacterPanel() {
    const c = this.storage.data.character;
    const nums = ['07', '11', '24', '46', '77', '88', '99'];
    return `
      <section class="sub-panel" aria-label="Pilih Karakter">
        <div class="panel-head">
          <h2>CHARACTER — PEMBALAP DH</h2>
          <button id="btn-close-panel" class="panel-close">TUTUP ✕</button>
        </div>
        <div class="panel-scroll">
          <div class="setting-row">
            <span>Tampilkan Wajah & Rambut Penuh</span>
            <button id="btn-toggle-face-preview" class="option-chip ${this.previewHideHelmet ? 'active' : ''}">
              ${this.previewHideHelmet ? 'MODE WAJAH (HELM DILEPAS)' : 'MODE HELM (TERPASANG)'}
            </button>
          </div>

          <div>
            <div class="section-label">Pilih Karakter (Pria & Wanita)</div>
            <div class="option-row">
              ${CHARACTER_PRESETS.map(
                (p) => `
                <button class="option-chip ${p.id === c.presetId ? 'active' : ''}" data-char-id="${p.id}">
                  ${p.name} (${p.gender === 'male' ? 'Pria' : 'Wanita'})
                </button>`
              ).join('')}
            </div>
          </div>

          <div>
            <div class="section-label">Nomor Punggung Balap</div>
            <div class="option-row">
              ${nums
                .map(
                  (n) => `
                <button class="option-chip ${(c.raceNumber || '07') === n ? 'active' : ''}" data-race-num="${n}">
                  #${n}
                </button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <div class="section-label">Warna Kulit</div>
            <div class="swatch-row">
              ${SKIN_TONES.map(
                (s) => `
                <button class="swatch ${c.skinColor === s.hex ? 'active' : ''}"
                  style="background:${s.hex}" data-skin-color="${s.hex}" title="${s.name}"></button>`
              ).join('')}
            </div>
          </div>

          <div>
            <div class="section-label">Model Rambut</div>
            <div class="option-row">
              ${HAIR_STYLES.map(
                (h) => `
                <button class="option-chip ${c.hairStyle === h.id ? 'active' : ''}" data-hair-style="${h.id}">
                  ${h.name}
                </button>`
              ).join('')}
            </div>
          </div>

          <div>
            <div class="section-label">Warna Rambut</div>
            <div class="swatch-row">
              ${HAIR_COLORS.map(
                (hex) => `
                <button class="swatch ${c.hairColor === hex ? 'active' : ''}"
                  style="background:${hex}" data-hair-color="${hex}"></button>`
              ).join('')}
            </div>
          </div>
        </div>
        <div class="panel-footer">
          <span style="font-size:12px;color:var(--text-muted);">Mata, hidung, bibir & telinga tampil realistis</span>
          <button id="btn-goto-customize" class="btn-secondary">Atur Baju & Helm ▸</button>
        </div>
      </section>
    `;
  }

  _renderCustomizePanel() {
    const g = this.storage.data.gear;
    const renderSwatches = (colors, activeVal, attr) =>
      colors
        .map(
          (hex) => `
        <button class="swatch ${activeVal === hex ? 'active' : ''}"
          style="background:${hex}" ${attr}="${hex}"></button>`
        )
        .join('');

    return `
      <section class="sub-panel" aria-label="Kustomisasi Perlengkapan">
        <div class="panel-head">
          <h2>CUSTOMIZE — GEAR PRO DH</h2>
          <button id="btn-close-panel" class="panel-close">TUTUP ✕</button>
        </div>
        <div class="panel-scroll">
          <div>
            <div class="section-label">Pakaian Balap</div>
            <div class="option-row">
              ${OUTFIT_STYLES.map(
                (o) => `
                <button class="option-chip ${g.outfitStyle === o.id ? 'active' : ''}" data-outfit="${o.id}">
                  ${o.name}
                </button>`
              ).join('')}
            </div>
          </div>

          <div>
            <div class="section-label">Warna Baju / Jersey</div>
            <div class="swatch-row">${renderSwatches(GEAR_COLORS, g.suitColor, 'data-suit-color')}</div>
          </div>

          <div>
            <div class="section-label">Tas & Pelindung Punggung</div>
            <div class="option-row">
              ${BACK_GEAR_STYLES.map(
                (b) => `
                <button class="option-chip ${(g.backGear || 'hydropack') === b.id ? 'active' : ''}" data-back-gear="${b.id}">
                  ${b.name}
                </button>`
              ).join('')}
            </div>
          </div>

          <div class="setting-row">
            <span>Pelindung Leher (Neck Brace)</span>
            <button id="btn-toggle-brace" class="option-chip ${g.neckBrace !== false ? 'active' : ''}">
              ${g.neckBrace !== false ? 'TERPASANG' : 'NONAKTIF'}
            </button>
          </div>

          <div>
            <div class="section-label">Warna Celana Riding</div>
            <div class="swatch-row">${renderSwatches(PANTS_COLORS, g.pantsColor, 'data-pants-color')}</div>
          </div>

          <div>
            <div class="section-label">Warna Sarung Tangan</div>
            <div class="swatch-row">${renderSwatches(GEAR_COLORS, g.glovesColor, 'data-gloves-color')}</div>
          </div>

          <div>
            <div class="section-label">Warna Sepatu Downhill</div>
            <div class="swatch-row">${renderSwatches(GEAR_COLORS, g.shoesColor, 'data-shoes-color')}</div>
          </div>

          <div>
            <div class="section-label">Pilihan Helm</div>
            <div class="option-row">
              ${HELMET_STYLES.map(
                (h) => `
                <button class="option-chip ${g.helmetStyle === h.id ? 'active' : ''}" data-helmet="${h.id}">
                  ${h.name}
                </button>`
              ).join('')}
            </div>
          </div>

          <div>
            <div class="section-label">Warna Helm</div>
            <div class="swatch-row">${renderSwatches(GEAR_COLORS, g.helmetColor, 'data-helmet-color')}</div>
          </div>

          <div>
            <div class="section-label">Warna Lensa Goggle / Kacamata</div>
            <div class="swatch-row">${renderSwatches(GOGGLE_LENS_COLORS, g.goggleColor || '#0ea5e9', 'data-goggle-color')}</div>
          </div>
        </div>
        <div class="panel-footer">
          <span style="font-size:12px;color:var(--text-muted);">Semua perlengkapan tampil di balapan</span>
          <button id="btn-play-from-panel" class="btn-primary">GAS BALAPAN ▸</button>
        </div>
      </section>
    `;
  }

  _renderSettingsPanel() {
    const s = this.storage.data.settings;
    return `
      <section class="sub-panel" aria-label="Pengaturan">
        <div class="panel-head">
          <h2>SETTINGS — PENGATURAN</h2>
          <button id="btn-close-panel" class="panel-close">TUTUP ✕</button>
        </div>
        <div class="panel-scroll">
          <div>
            <div class="section-label">Kualitas Grafis (Ketajaman & FPS)</div>
            <div class="option-row">
              ${['low', 'medium', 'high']
                .map(
                  (q) => `
                <button class="option-chip ${s.graphics === q ? 'active' : ''}" data-graphics="${q}">
                  ${q.toUpperCase()}
                </button>`
                )
                .join('')}
            </div>
          </div>

          <div class="setting-row">
            <span>Lawan Balap AI (15 Rival Downhill)</span>
            <button id="btn-toggle-rivals" class="option-chip ${s.rivalsEnabled ? 'active' : ''}">
              ${s.rivalsEnabled ? 'AKTIF (16 PEMBALAP)' : 'SOLO TIME TRIAL'}
            </button>
          </div>

          <div class="setting-row">
            <span>Volume Musik Latar</span>
            <input id="rng-music" type="range" min="0" max="1" step="0.05" value="${s.musicVolume}" />
          </div>

          <div class="setting-row">
            <span>Volume Efek Suara (SFX)</span>
            <input id="rng-sfx" type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}" />
          </div>

          <div class="setting-row">
            <span>Sensitivitas Kemudi</span>
            <input id="rng-sens" type="range" min="0.6" max="1.6" step="0.1" value="${s.sensitivity}" />
          </div>

          <div class="setting-row">
            <span>Efek Getaran Kamera</span>
            <button id="btn-toggle-shake" class="option-chip ${s.cameraShake ? 'active' : ''}">
              ${s.cameraShake ? 'AKTIF' : 'NONAKTIF'}
            </button>
          </div>

          <div class="setting-row">
            <span>Mode Bebas (Buka Semua Track)</span>
            <button id="btn-toggle-unlock-all" class="option-chip ${s.unlockAll ? 'active' : ''}">
              ${s.unlockAll ? 'TERBUKA SEMUA' : 'PROGRES KARIR'}
            </button>
          </div>

          <div class="setting-row">
            <span>Reset Progres & Rekor</span>
            <button id="btn-reset-progress" class="btn-secondary" style="color:#fca5a5;">Reset Data</button>
          </div>
        </div>
        <div class="panel-footer">
          <span style="font-size:12px;color:var(--text-muted);">High aktifkan bump map tajam & antialiasing</span>
          <button id="btn-close-panel-foot" class="btn-primary">SIMPAN</button>
        </div>
      </section>
    `;
  }

  _bindEvents() {
    const clickSfx = () => this.cb.onClickSfx && this.cb.onClickSfx();

    this.container.querySelector('#btn-play')?.addEventListener('click', () => {
      clickSfx();
      this.cb.onPlay();
    });
    this.container.querySelector('#btn-tracks')?.addEventListener('click', () => {
      clickSfx();
      this.openPanel(this.activePanel === 'tracks' ? null : 'tracks');
    });
    this.container.querySelector('#btn-garage')?.addEventListener('click', () => {
      clickSfx();
      this.openPanel(this.activePanel === 'garage' ? null : 'garage');
    });
    this.container.querySelector('#btn-character')?.addEventListener('click', () => {
      clickSfx();
      this.openPanel(this.activePanel === 'character' ? null : 'character');
    });
    this.container.querySelector('#btn-customize')?.addEventListener('click', () => {
      clickSfx();
      this.openPanel(this.activePanel === 'customize' ? null : 'customize');
    });
    this.container.querySelector('#btn-settings')?.addEventListener('click', () => {
      clickSfx();
      this.openPanel(this.activePanel === 'settings' ? null : 'settings');
    });

    this.container.querySelector('#btn-close-panel')?.addEventListener('click', () => {
      clickSfx();
      this.openPanel(null);
    });
    this.container.querySelector('#btn-close-panel-foot')?.addEventListener('click', () => {
      clickSfx();
      this.openPanel(null);
    });
    this.container.querySelector('#btn-play-from-tracks')?.addEventListener('click', () => {
      clickSfx();
      this.cb.onPlay();
    });
    this.container.querySelector('#btn-play-from-panel')?.addEventListener('click', () => {
      clickSfx();
      this.cb.onPlay();
    });
    this.container.querySelector('#btn-goto-customize')?.addEventListener('click', () => {
      clickSfx();
      this.openPanel('customize');
    });

    this.container.querySelectorAll('[data-track-id]').forEach((el) => {
      el.addEventListener('click', () => {
        clickSfx();
        const tid = el.getAttribute('data-track-id');
        const unlocked = el.getAttribute('data-unlocked') === 'true';
        if (!unlocked) {
          const prev = el.getAttribute('data-prev');
          this.lockNotice = `Selesaikan ${prev} terlebih dahulu untuk membuka lintasan ini, atau aktifkan Mode Bebas!`;
          this.render();
          return;
        }
        this.lockNotice = '';
        this.storage.data.selectedTrackId = tid;
        this.storage.save();
        this.render();
      });
    });

    this.container.querySelector('#btn-unlock-practice')?.addEventListener('click', () => {
      clickSfx();
      this.storage.data.settings.unlockAll = true;
      this.storage.save();
      this.lockNotice = '';
      this.render();
    });

    this.container.querySelectorAll('[data-bike-id]').forEach((el) => {
      el.addEventListener('click', () => {
        clickSfx();
        const bid = el.getAttribute('data-bike-id');
        const bike = getBikeById(bid);
        this.storage.data.selectedBikeId = bid;
        this.storage.data.bikeColor = bike.defaultColor;
        this.storage.save();
        this.cb.onBikeChange && this.cb.onBikeChange();
        this.render();
      });
    });

    this.container.querySelectorAll('[data-bike-color]').forEach((el) => {
      el.addEventListener('click', () => {
        clickSfx();
        this.storage.data.bikeColor = el.getAttribute('data-bike-color');
        this.storage.save();
        this.cb.onBikeChange && this.cb.onBikeChange();
        this.render();
      });
    });

    this.container.querySelector('#btn-toggle-face-preview')?.addEventListener('click', () => {
      clickSfx();
      this.previewHideHelmet = !this.previewHideHelmet;
      this.cb.onGearChange && this.cb.onGearChange();
      this.render();
    });

    this.container.querySelectorAll('[data-char-id]').forEach((el) => {
      el.addEventListener('click', () => {
        clickSfx();
        const preset = getCharacterPreset(el.getAttribute('data-char-id'));
        this.storage.data.character.presetId = preset.id;
        this.storage.data.character.skinColor = preset.defaultSkin;
        this.storage.data.character.hairStyle = preset.defaultHair;
        this.storage.data.character.hairColor = preset.defaultHairColor;
        this.storage.data.character.raceNumber = preset.defaultNumber;
        this.storage.save();
        this.cb.onGearChange && this.cb.onGearChange();
        this.render();
      });
    });

    const bindAttr = (attr, applyFn) => {
      this.container.querySelectorAll(`[${attr}]`).forEach((el) => {
        el.addEventListener('click', () => {
          clickSfx();
          applyFn(el.getAttribute(attr));
          this.storage.save();
          this.cb.onGearChange && this.cb.onGearChange();
          this.render();
        });
      });
    };

    bindAttr('data-race-num', (v) => (this.storage.data.character.raceNumber = v));
    bindAttr('data-skin-color', (v) => (this.storage.data.character.skinColor = v));
    bindAttr('data-hair-style', (v) => (this.storage.data.character.hairStyle = v));
    bindAttr('data-hair-color', (v) => (this.storage.data.character.hairColor = v));
    bindAttr('data-outfit', (v) => (this.storage.data.gear.outfitStyle = v));
    bindAttr('data-suit-color', (v) => (this.storage.data.gear.suitColor = v));
    bindAttr('data-back-gear', (v) => (this.storage.data.gear.backGear = v));
    bindAttr('data-pants-color', (v) => (this.storage.data.gear.pantsColor = v));
    bindAttr('data-gloves-color', (v) => (this.storage.data.gear.glovesColor = v));
    bindAttr('data-shoes-color', (v) => (this.storage.data.gear.shoesColor = v));
    bindAttr('data-helmet', (v) => (this.storage.data.gear.helmetStyle = v));
    bindAttr('data-helmet-color', (v) => (this.storage.data.gear.helmetColor = v));
    bindAttr('data-goggle-color', (v) => (this.storage.data.gear.goggleColor = v));

    this.container.querySelector('#btn-toggle-brace')?.addEventListener('click', () => {
      clickSfx();
      this.storage.data.gear.neckBrace = this.storage.data.gear.neckBrace === false;
      this.storage.save();
      this.cb.onGearChange && this.cb.onGearChange();
      this.render();
    });

    this.container.querySelectorAll('[data-graphics]').forEach((el) => {
      el.addEventListener('click', () => {
        clickSfx();
        this.storage.data.settings.graphics = el.getAttribute('data-graphics');
        this.storage.save();
        this.cb.onSettingChange && this.cb.onSettingChange();
        this.render();
      });
    });

    this.container.querySelector('#btn-toggle-rivals')?.addEventListener('click', () => {
      clickSfx();
      this.storage.data.settings.rivalsEnabled = !this.storage.data.settings.rivalsEnabled;
      this.storage.save();
      this.render();
    });
    this.container.querySelector('#rng-music')?.addEventListener('input', (e) => {
      this.storage.data.settings.musicVolume = parseFloat(e.target.value);
      this.storage.save();
      this.cb.onSettingChange && this.cb.onSettingChange();
    });
    this.container.querySelector('#rng-sfx')?.addEventListener('input', (e) => {
      this.storage.data.settings.sfxVolume = parseFloat(e.target.value);
      this.storage.save();
      this.cb.onSettingChange && this.cb.onSettingChange();
    });
    this.container.querySelector('#rng-sens')?.addEventListener('input', (e) => {
      this.storage.data.settings.sensitivity = parseFloat(e.target.value);
      this.storage.save();
      this.cb.onSettingChange && this.cb.onSettingChange();
    });
    this.container.querySelector('#btn-toggle-shake')?.addEventListener('click', () => {
      clickSfx();
      this.storage.data.settings.cameraShake = !this.storage.data.settings.cameraShake;
      this.storage.save();
      this.render();
    });
    this.container.querySelector('#btn-toggle-unlock-all')?.addEventListener('click', () => {
      clickSfx();
      this.storage.data.settings.unlockAll = !this.storage.data.settings.unlockAll;
      this.storage.save();
      this.render();
    });
    this.container.querySelector('#btn-reset-progress')?.addEventListener('click', () => {
      clickSfx();
      this.storage.resetProgress();
      this.cb.onBikeChange && this.cb.onBikeChange();
      this.cb.onGearChange && this.cb.onGearChange();
      this.render();
    });
  }
}
