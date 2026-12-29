import './style.css';
import * as THREE from 'three';
import { TRACKS, generateTrackData } from './data/tracks.js';
import { getBikeById } from './data/bikes.js';
import { GameStorage } from './state/Storage.js';
import { AudioEngine } from './engine/AudioEngine.js';
import { BikeModel } from './engine/BikeBuilder.js';
import { RiderModel } from './engine/RiderBuilder.js';
import { TrackScene, buildMenuStage } from './engine/TrackBuilder.js';
import { ParticleSystem } from './engine/ParticleSystem.js';
import { windUniforms } from './engine/Textures.js';
import { BikePhysics } from './engine/BikePhysics.js';
import { RivalSystem } from './engine/RivalSystem.js';
import { MenuUI } from './ui/MenuUI.js';
import { HudUI } from './ui/HudUI.js';

class ExtremeDownhillApp {
  constructor() {
    this.storage = new GameStorage();
    this.audio = new AudioEngine();

    this.canvas = document.getElementById('game-canvas');
    this.fxCanvas = document.getElementById('fx-canvas');
    this.fxCtx = this.fxCanvas.getContext('2d');
    this.menuLayer = document.getElementById('menu-layer');
    this.hudLayer = document.getElementById('hud-layer');
    this.rotateOverlay = document.getElementById('rotate-overlay');

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.pmremGen = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = null;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.2, 1200);

    this.mode = 'menu';
    this.menuView = 'home';
    this.orbitYaw = 0;
    this.orbitDragging = false;
    this.lastPointerX = 0;
    this.rotateDismissed = false;

    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.racePhase = 'idle';
    this.pausedFromPhase = 'riding';
    this.countdownTimer = 0;
    this.countdownTimeout = null;
    this.lastCountdownNum = 4;
    this.raceTime = 0;
    this.crashModalTimer = 0;
    this.shakeIntensity = 0;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.particleAccum = 0;
    this.lastPlayerRank = 1;
    this.bumpCooldown = 0;
    this.splashCooldown = 0;

    this._initUi();
    this._applySettings();
    this._bindWindowEvents();
    this.enterMenu();
    this._loop();
  }

  _initUi() {
    this.menuUI = new MenuUI(this.menuLayer, this.storage, {
      onClickSfx: () => {
        this._unlockAudio();
        this.audio.playUiClick();
      },
      onPlay: () => {
        this._unlockAudio();
        this._requestLandscapeFullscreen();
        this.startRace(this.storage.data.selectedTrackId);
      },
      onViewChange: (view) => {
        this.menuView = view;
        this.orbitYaw = 0;
        this._rebuildShowcaseModels();
      },
      onBikeChange: () => this._rebuildShowcaseModels(),
      onGearChange: () => this._rebuildShowcaseModels(),
      onSettingChange: () => this._applySettings()
    });

    this.hudUI = new HudUI(this.hudLayer, {
      onPause: () => this.pauseRace(),
      onResume: () => this.resumeRace(),
      onToggleFullscreen: () => this._toggleFullscreen(),
      onTogglePause: () => {
        if (this.mode !== 'race') return;
        if (this.racePhase === 'riding' || this.racePhase === 'countdown') this.pauseRace();
        else if (this.racePhase === 'paused') this.resumeRace();
      },
      onRestart: () => this.startRace(this.storage.data.selectedTrackId),
      onQuickRestart: () => {
        if (this.mode === 'race' && (this.racePhase === 'riding' || this.racePhase === 'crashed')) {
          this.startRace(this.storage.data.selectedTrackId);
        }
      },
      onCheckpointRespawn: () => this.respawnCheckpoint(),
      onMainMenu: () => this.enterMenu(),
      onNextTrack: () => {
        const curIdx = TRACKS.findIndex((t) => t.id === this.storage.data.selectedTrackId);
        const next = TRACKS[curIdx + 1];
        if (next) {
          this.storage.data.selectedTrackId = next.id;
          this.storage.save();
          this.startRace(next.id);
        }
      }
    });
  }

  _unlockAudio() {
    this.audio.init();
    const s = this.storage.data.settings;
    this.audio.setVolumes(s.musicVolume, s.sfxVolume);
    this.audio.startMusic(this.mode === 'race' ? 'race' : 'menu');
  }

  _requestLandscapeFullscreen() {
    const isMobile =
      window.matchMedia?.('(pointer: coarse)')?.matches ||
      Math.min(window.innerWidth, window.innerHeight) < 920;
    if (!isMobile) return;
    try {
      if (!document.fullscreenElement) {
        const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
        if (req) Promise.resolve(req.call(document.documentElement)).catch(() => {});
      }
      const lock = screen.orientation?.lock?.('landscape');
      if (lock && typeof lock.catch === 'function') lock.catch(() => {});
    } catch {
      // Ignore fullscreen/orientation lock errors on restricted browsers
    }
  }

  _toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
        const p = req ? req.call(document.documentElement) : null;
        Promise.resolve(p)
          .then(() => {
            try {
              return screen.orientation?.lock?.('landscape')?.catch?.(() => {});
            } catch {
              return null;
            }
          })
          .catch(() => {});
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
      }
    } catch {
      // Ignore fullscreen toggle errors on unsupported browsers
    }
  }

  _updateEnvMap(skyHex, fogHex) {
    if (!this.pmremGen) return;
    if (this.envTarget) {
      this.envTarget.dispose();
      this.envTarget = null;
    }
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(skyHex);
    const hemi = new THREE.HemisphereLight(skyHex, fogHex, 2.2);
    const fill = new THREE.DirectionalLight(0xffffff, 1.35);
    fill.position.set(1, 2, 1);
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(8, 16, 12),
      new THREE.MeshBasicMaterial({ color: skyHex, side: THREE.BackSide })
    );
    const groundDisc = new THREE.Mesh(
      new THREE.CircleGeometry(8, 16),
      new THREE.MeshBasicMaterial({ color: fogHex, side: THREE.DoubleSide })
    );
    groundDisc.rotation.x = -Math.PI / 2;
    groundDisc.position.y = -0.25;
    envScene.add(hemi, fill, skyDome, groundDisc);
    this.envTarget = this.pmremGen.fromScene(envScene, 0.04);
    this.scene.environment = this.envTarget.texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = 0.65;
    }
    skyDome.geometry.dispose();
    skyDome.material.dispose();
    groundDisc.geometry.dispose();
    groundDisc.material.dispose();
  }

  _applySettings() {
    const s = this.storage.data.settings;
    const dpr = window.devicePixelRatio || 1;
    const maxDpr = s.graphics === 'low' ? 1.0 : s.graphics === 'medium' ? 1.5 : 2.0;
    this.renderer.setPixelRatio(Math.min(dpr, maxDpr));
    this.renderer.shadowMap.enabled = s.graphics !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.audio.setVolumes(s.musicVolume, s.sfxVolume);
    this._onResize();
  }

  _bindWindowEvents() {
    window.addEventListener('resize', () => this._onResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this._onResize(), 120));

    document.getElementById('dismiss-rotate-btn')?.addEventListener('click', () => {
      this.rotateDismissed = true;
      this.rotateOverlay.classList.add('hidden');
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this._unlockAudio();
      if (this.mode !== 'menu') return;
      this.orbitDragging = true;
      this.lastPointerX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.orbitDragging || this.mode !== 'menu') return;
      const dx = e.clientX - this.lastPointerX;
      this.lastPointerX = e.clientX;
      this.orbitYaw += dx * 0.008;
    });
    window.addEventListener('pointerup', () => {
      this.orbitDragging = false;
    });

    this._onResize();
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.fxCanvas.width = w;
    this.fxCanvas.height = h;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();

    const isPortrait = h > w && w < 900;
    if (isPortrait && !this.rotateDismissed) {
      this.rotateOverlay.classList.remove('hidden');
    } else {
      this.rotateOverlay.classList.add('hidden');
    }
  }

  _clearScene() {
    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
    this.fxCtx.clearRect(0, 0, this.fxCanvas.width, this.fxCanvas.height);
  }

  // ==================== MENU MODE ====================
  enterMenu() {
    this.mode = 'menu';
    this.racePhase = 'idle';
    if (this.countdownTimeout) {
      clearTimeout(this.countdownTimeout);
      this.countdownTimeout = null;
    }
    this.rivals = null;
    this.audio.stopRaceLoops();
    this.audio.setMusicMode('menu');
    this.hudLayer.classList.add('hidden');
    this.menuLayer.classList.remove('hidden');

    this._clearScene();
    this.scene.background = new THREE.Color(0x0f1b2b);
    this.scene.fog = new THREE.FogExp2(0x16263a, 0.011);
    this._updateEnvMap(0x38bdf8, 0x16263a);

    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 1.4);
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
    sun.position.set(12, 22, 16);
    sun.castShadow = this.storage.data.settings.graphics !== 'low';
    sun.shadow.mapSize.set(1024, 1024);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rim.position.set(-14, 10, -18);
    this.scene.add(hemi, sun, rim);

    const stage = buildMenuStage();
    this.scene.add(stage);

    this.menuShowcaseGroup = new THREE.Group();
    this.scene.add(this.menuShowcaseGroup);
    this._rebuildShowcaseModels();

    this.camera.fov = 48;
    this.camera.updateProjectionMatrix();
    this.camPos.set(1.3, 1.5, 4.1);
    this.camLook.set(-0.1, 0.95, 0.15);
    this.menuUI.openPanel(null);
  }

  _rebuildShowcaseModels() {
    if (this.mode !== 'menu' || !this.menuShowcaseGroup) return;
    while (this.menuShowcaseGroup.children.length > 0) {
      this.menuShowcaseGroup.remove(this.menuShowcaseGroup.children[0]);
    }
    const d = this.storage.data;
    const bikeCfg = getBikeById(d.selectedBikeId);
    this.showcaseBike = new BikeModel(bikeCfg, d.bikeColor);
    this.showcaseBike.root.position.set(0.55, 0, -0.05);
    this.showcaseBike.root.rotation.y = -0.45;
    this.showcaseBike.root.rotation.z = 0.07;

    this.showcaseRider = new RiderModel();
    const hideHelmet = this.menuView === 'character' && this.menuUI && this.menuUI.previewHideHelmet;
    this.showcaseRider.rebuild(d.character, d.gear, { hideHelmet });
    this.showcaseRider.root.position.set(-0.48, 0, 0.42);
    this.showcaseRider.root.rotation.y = -0.22;

    this.menuShowcaseGroup.add(this.showcaseBike.root, this.showcaseRider.root);
  }

  _updateMenu(dt) {
    if (this.showcaseRider) this.showcaseRider.updateStanding(this.elapsed);
    if (this.menuView === 'garage' && this.showcaseBike) {
      this.showcaseBike.root.rotation.y = -0.45 + Math.sin(this.elapsed * 0.55) * 0.55 + this.orbitYaw;
    } else if (this.showcaseBike) {
      this.showcaseBike.root.rotation.y = -0.45;
    }

    const targets = {
      home: { pos: [1.35, 1.48, 4.15], look: [-0.08, 0.96, 0.15] },
      tracks: { pos: [1.35, 1.48, 4.15], look: [-0.08, 0.96, 0.15] },
      settings: { pos: [1.35, 1.48, 4.15], look: [-0.08, 0.96, 0.15] },
      garage: { pos: [2.05, 1.05, 2.35], look: [0.55, 0.62, -0.05] },
      character: { pos: [-0.15, 1.52, 2.15], look: [-0.48, 1.38, 0.42] },
      customize: { pos: [0.05, 1.25, 2.95], look: [-0.48, 0.95, 0.42] }
    };
    const cfg = targets[this.menuView] || targets.home;
    const basePos = new THREE.Vector3(...cfg.pos);
    const lookPt = new THREE.Vector3(...cfg.look);

    if (this.menuView !== 'garage') {
      const offset = basePos.clone().sub(lookPt);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.orbitYaw);
      basePos.copy(lookPt).add(offset);
    }

    this.camPos.lerp(basePos, Math.min(1, dt * 5.5));
    this.camLook.lerp(lookPt, Math.min(1, dt * 6.5));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  // ==================== RACE MODE ====================
  startRace(trackId) {
    this.mode = 'race';
    if (this.countdownTimeout) {
      clearTimeout(this.countdownTimeout);
      this.countdownTimeout = null;
    }
    this.menuLayer.classList.add('hidden');
    this.hudLayer.classList.remove('hidden');
    this.audio.setMusicMode('race');

    this._clearScene();

    const d = this.storage.data;
    const quality = d.settings.graphics;
    const trackData = generateTrackData(trackId);
    const trackCfg = trackData.config;
    const theme = trackCfg.theme;

    this.scene.background = new THREE.Color(theme.fogColor);
    this.scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity);
    this._updateEnvMap(theme.skyTop || theme.ambientSky, theme.fogColor);

    const hemi = new THREE.HemisphereLight(theme.ambientSky, theme.ambientGround, 1.2);
    this.sunLight = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    this.sunLight.castShadow = quality !== 'low';
    const shRes = quality === 'high' ? 2048 : 1024;
    this.sunLight.shadow.mapSize.set(shRes, shRes);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    this.sunLight.shadow.camera.left = -28;
    this.sunLight.shadow.camera.right = 28;
    this.sunLight.shadow.camera.top = 28;
    this.sunLight.shadow.camera.bottom = -28;
    this.scene.add(hemi, this.sunLight, this.sunLight.target);

    this.trackScene = new TrackScene(trackData, quality);
    this.scene.add(this.trackScene.group);

    const pCount = quality === 'low' ? 75 : quality === 'medium' ? 140 : 220;
    this.particles = new ParticleSystem(this.scene, pCount);

    const bikeCfg = getBikeById(d.selectedBikeId);
    this.raceBike = new BikeModel(bikeCfg, d.bikeColor);
    this.raceBike.enableHeadlight(Boolean(theme.useHeadlight));

    this.raceRider = new RiderModel();
    this.raceRider.rebuild(d.character, d.gear);
    this.raceBike.root.add(this.raceRider.root);
    this.scene.add(this.raceBike.root);

    this.physics = new BikePhysics(this.trackScene, bikeCfg, d.settings.sensitivity);

    this.rivals = d.settings.rivalsEnabled ? new RivalSystem(this.scene, this.trackScene) : null;
    this.lastPlayerRank = this.rivals ? 11 : 1;

    const rec = d.records[trackId];
    this.hudUI.mount(trackCfg, rec ? rec.bestTime : null, Boolean(this.rivals));

    this.racePhase = 'countdown';
    this.countdownTimer = 2.6;
    this.lastCountdownNum = 4;
    this.raceTime = 0;
    this.crashModalTimer = 0;
    this.shakeIntensity = 0;
    this.bumpCooldown = 0;
    this.splashCooldown = 0;
    this.trackScene.setStartGateState(this.countdownTimer, 0);

    this._syncBikeTransform();
    const backX = -Math.sin(this.physics.yaw) * 4.8;
    const backZ = Math.cos(this.physics.yaw) * 4.8;
    this.camPos.set(this.physics.x + backX, this.physics.y + 2.1, this.physics.z + backZ);
    this.camLook.set(this.physics.x, this.physics.y + 1.1, this.physics.z);
    this.camera.fov = 62;
    this.camera.updateProjectionMatrix();
  }

  pauseRace() {
    if (this.racePhase !== 'riding' && this.racePhase !== 'countdown') return;
    this.pausedFromPhase = this.racePhase;
    this.racePhase = 'paused';
    this.audio.stopRaceLoops();
    this.hudUI.clearInputs();
    this.hudUI.showPauseModal();
  }

  resumeRace() {
    if (this.racePhase !== 'paused') return;
    this.hudUI.hideModal();
    this.racePhase = this.pausedFromPhase || 'riding';
  }

  respawnCheckpoint() {
    this.hudUI.hideModal();
    this.hudUI.clearInputs();
    this.particles.clear();
    this.raceTime += 5.0;
    this.physics.reset(this.physics.lastCheckpointS, 0.5);
    this.physics.speed = 6;
    this.physics.vx = Math.sin(this.physics.yaw) * 6;
    this.physics.vz = -Math.cos(this.physics.yaw) * 6;
    this.racePhase = 'riding';
    this.hudUI.showToast('LANJUT CHECKPOINT (+5.0s)', 1.7);
  }

  _syncBikeTransform() {
    const p = this.physics;
    const root = this.raceBike.root;
    root.position.set(p.x, p.y, p.z);

    if (p.crashed) {
      root.rotation.order = 'YXZ';
      root.rotation.y = -p.yaw + p.crashSpin * 0.4;
      root.rotation.x = p.crashSpin * 0.7;
      root.rotation.z = Math.PI * 0.42;
      return;
    }

    root.rotation.order = 'YXZ';
    root.rotation.y = -p.yaw + p.trickSpinAngle + p.trickWhipAngle * 0.65;
    root.rotation.x = p.pitch + p.trickFlipAngle;
    root.rotation.z = -p.leanAngle + p.bank * 0.35 + p.trickWhipAngle * 0.45 + p.trickTableAngle;

    this.raceBike.updateVisuals({
      wheelSpin: p.wheelSpin,
      steerAngle: p.steerVisual + (p.activeTrick === 'BARSPIN' ? p.trickProgress * Math.PI * 2 : 0),
      frontComp: p.frontComp,
      rearComp: p.rearComp,
      crankAngle: p.crankAngle
    });

    this.raceRider.updateRiding(this.raceBike, {
      crankAngle: p.crankAngle,
      steerAngle: p.steerVisual,
      leanAngle: p.leanAngle,
      slopeAngle: p.slopeAngle,
      frontComp: p.frontComp,
      rearComp: p.rearComp,
      wheelieAmount: p.wheelieAmount,
      activeTrick: p.activeTrick,
      trickProgress: p.trickProgress,
      pedaling: p.grounded && this.hudUI.input.accelerate
    });
  }

  _updateRace(dt) {
    if (this.racePhase === 'paused') return;

    if (this.racePhase === 'countdown') {
      this.countdownTimer -= dt;
      this.trackScene.setStartGateState(this.countdownTimer, 0);
      const num = Math.ceil(this.countdownTimer);
      if (num < this.lastCountdownNum && num >= 1) {
        this.lastCountdownNum = num;
        this.hudUI.setCountdown(String(num));
        this.audio.playCountdown(false);
      }
      if (this.countdownTimer <= 0) {
        this.racePhase = 'riding';
        this.hudUI.setCountdown('GO!');
        this.audio.playCountdown(true);
        if (this.countdownTimeout) clearTimeout(this.countdownTimeout);
        this.countdownTimeout = setTimeout(() => {
          this.countdownTimeout = null;
          if (this.mode === 'race') this.hudUI.setCountdown('');
        }, 650);
      }
      this._syncBikeTransform();
      this._updateRaceCamera(dt);
      return;
    }

    if (this.racePhase === 'riding') {
      this.raceTime += dt;
      this.trackScene.setStartGateState(0, Math.min(1, this.raceTime / 0.35));
      if (this.bumpCooldown > 0) this.bumpCooldown -= dt;
      if (this.splashCooldown > 0) this.splashCooldown -= dt;
      const frameInput = this.hudUI.consumeFrameInputs();

      this.physics.step(dt, frameInput, {
        onJump: (isRamp) => {
          this.audio.playJump();
          if (isRamp) this.hudUI.showToast('BIG AIR!', 1.0);
        },
        onTrick: (name, pts, combo) => {
          this.audio.playTrick();
          const cText = combo > 1 ? ` x${combo}` : '';
          this.hudUI.showToast(`${name}${cText} +${pts}`, 1.4);
        },
        onLand: (comp, airScore) => {
          this.audio.playLand(comp);
          this.particles.emitBurst(this.physics.x, this.physics.y, this.physics.z, this.physics.surface, 12, 3.6);
          if (this.storage.data.settings.cameraShake) {
            this.shakeIntensity = Math.max(this.shakeIntensity, comp * 0.25);
          }
          if (airScore >= 120) this.hudUI.showToast(`LANDING +${airScore}`, 1.1);
        },
        onObstacleClear: (pts) => {
          this.audio.playTrick();
          this.hudUI.showToast(`LOMPAT RINTANGAN +${pts}`, 1.1);
        },
        onSlalom: (pts) => {
          this.audio.playCheckpoint();
          this.hudUI.showToast(`SLALOM BOOST +${pts}`, 1.1);
        },
        onBump: () => {
          this.audio.playLand(0.9);
          if (this.storage.data.settings.cameraShake) this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
          this.hudUI.showToast('HANTAMAN KERAS!', 0.9);
        },
        onSplash: (s) => {
          this.particles.emitWaterSplash(s.frontX, s.frontZ, s.rearX, s.rearZ, s.y, s.speed);
          if (this.splashCooldown <= 0) {
            this.splashCooldown = 0.22;
            this.audio.playSplash();
          }
        },
        onCheckpoint: (idx, total) => {
          this.audio.playCheckpoint();
          this.hudUI.showToast(`CHECKPOINT ${idx}/${total} (+300)`, 1.5);
        },
        onCrash: (reason) => {
          this.racePhase = 'crashed';
          this.crashModalTimer = 0.85;
          this.audio.playCrash();
          this.particles.emitBurst(this.physics.x, this.physics.y + 0.5, this.physics.z, this.physics.surface, 22, 6.0);
          if (this.storage.data.settings.cameraShake) this.shakeIntensity = 0.55;
          this._pendingCrashReason = reason;
        },
        onFinish: () => this._handleFinish()
      });

      // Update AI Rivals
      let standings = null;
      if (this.rivals) {
        this.rivals.update(dt, this.raceTime, this.physics, {
          onRivalBump: () => {
            if (this.bumpCooldown <= 0) {
              this.bumpCooldown = 0.45;
              this.audio.playLand(0.45);
              if (this.storage.data.settings.cameraShake) this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
            }
          },
          onRivalSplash: (x, y, z) => {
            this.particles.emitBurst(x, y, z, 'water', 6, 3.2);
          }
        });
        standings = this.rivals.getStandings(this.physics.s, this.raceTime, this.physics.finished);
        if (standings.rank < this.lastPlayerRank && this.raceTime > 2.5) {
          this.physics.score += 200;
          this.hudUI.showToast(`MENYALIP KE POSISI #${standings.rank}! +200`, 1.3);
          this.audio.playTrick();
        }
        this.lastPlayerRank = standings.rank;
      }

      if (this.physics.grounded && this.physics.speed > 7) {
        const rate = 18 + this.physics.speed * 1.4 + this.physics.slip * 35;
        this.particleAccum += dt * rate;
        while (this.particleAccum >= 1) {
          this.particleAccum -= 1;
          const backX = -Math.sin(this.physics.yaw) * 0.65;
          const backZ = Math.cos(this.physics.yaw) * 0.65;
          const pType =
            this.physics.surface === 'ice'
              ? 'snow'
              : this.trackScene.cfg.particleType === 'ember'
              ? 'ember'
              : this.physics.surface;
          this.particles.emit(
            this.physics.x + backX + (Math.random() - 0.5) * 0.25,
            this.physics.y + 0.1,
            this.physics.z + backZ + (Math.random() - 0.5) * 0.25,
            (Math.random() - 0.5) * 2.2,
            0.8 + Math.random() * 1.8,
            (Math.random() - 0.5) * 2.2,
            pType,
            0.65 + Math.random() * 0.7,
            0.35 + Math.random() * 0.25
          );
        }
      }

      // Ambient drifting volcanic embers on Volcano Ridge!
      if (this.trackScene.cfg.id === 'volcano_ridge' && this.storage.data.settings.graphics !== 'low' && Math.random() < 0.35) {
        this.particles.emit(
          this.physics.x + (Math.random() - 0.5) * 18,
          this.physics.y + Math.random() * 3,
          this.physics.z - 10 - Math.random() * 15,
          (Math.random() - 0.5) * 1.5,
          2.2 + Math.random() * 2.5,
          (Math.random() - 0.5) * 1.5,
          'ember',
          0.55,
          0.9
        );
      }

      this.audio.updateRaceAudio(dt, {
        speed: this.physics.speed,
        grounded: this.physics.grounded,
        braking: frameInput.brake,
        pedaling: frameInput.accelerate,
        slip: this.physics.slip,
        surface: this.physics.surface
      });

      this.hudUI.update(dt, {
        time: this.raceTime,
        speed: this.physics.speed,
        score: this.physics.score,
        progress: this.physics.s / this.trackScene.cfg.length,
        cpDone: this.physics.nextCheckpointIdx,
        cpTotal: this.trackScene.cfg.checkpoints.length,
        surface: this.physics.surface,
        offTrack: this.physics.offTrackWarning,
        wheelie: this.physics.wheelieAmount,
        activeTrick: this.physics.activeTrick,
        boostTimer: this.physics.boostTimer,
        standings
      });
    } else if (this.racePhase === 'crashed') {
      this.physics.step(dt, { steer: 0, accelerate: false, brake: false, jump: false, wheelie: false });
      if (this.rivals) this.rivals.update(dt, this.raceTime, this.physics);
      if (this.crashModalTimer > 0) {
        this.crashModalTimer -= dt;
        if (this.crashModalTimer <= 0) {
          this.hudUI.showCrashModal(this._pendingCrashReason, this.physics.lastCheckpointS > 10);
        }
      }
    } else if (this.racePhase === 'finished') {
      this.physics.step(dt, { steer: 0, accelerate: false, brake: false, jump: false, wheelie: false });
      if (this.rivals) this.rivals.update(dt, this.raceTime, this.physics);
    }

    this.particles.update(dt);
    this._syncBikeTransform();
    this._updateRaceCamera(dt);
    this._drawSpeedFx();
  }

  _handleFinish() {
    this.racePhase = 'finished';
    this.audio.playFinish();
    if (this.particles) {
      this.particles.emitConfetti(this.physics.x, this.physics.y, this.physics.z);
    }

    const cfg = this.trackScene.cfg;
    const finalTime = this.raceTime;
    const standings = this.rivals ? this.rivals.getStandings(this.physics.s, finalTime, true) : null;
    const rankNum = standings ? standings.rank : 1;
    const rankBonus = rankNum === 1 ? 1000 : rankNum === 2 ? 500 : rankNum === 3 ? 250 : 0;
    const finalScore = Math.round(
      this.physics.score + rankBonus + Math.max(0, (cfg.medals.bronze - finalTime) * 40)
    );

    let medal = 'none';
    if (finalTime <= cfg.medals.gold) medal = 'gold';
    else if (finalTime <= cfg.medals.silver) medal = 'silver';
    else if (finalTime <= cfg.medals.bronze) medal = 'bronze';

    const curIdx = TRACKS.findIndex((t) => t.id === cfg.id);
    const nextTrack = curIdx >= 0 && curIdx < TRACKS.length - 1 ? TRACKS[curIdx + 1] : null;
    const { isNewBest, unlockedNext } = this.storage.recordFinish(
      cfg.id,
      finalTime,
      finalScore,
      medal,
      rankNum,
      nextTrack ? nextTrack.id : null
    );
    const bestTime = this.storage.data.records[cfg.id].bestTime;

    this.hudUI.showFinishModal({
      time: finalTime,
      bestTime,
      isNewBest,
      score: finalScore,
      medal,
      unlockedNextName: unlockedNext && nextTrack ? nextTrack.name : null,
      hasNextTrack: Boolean(nextTrack),
      standings
    });
  }

  _updateRaceCamera(dt) {
    const p = this.physics;
    const speedRatio = Math.min(1, p.speed / 35);

    if (this.racePhase === 'finished') {
      const orbitA = this.elapsed * 0.7;
      const desired = new THREE.Vector3(
        p.x + Math.sin(orbitA) * 5.2,
        p.y + 2.3,
        p.z + Math.cos(orbitA) * 5.2
      );
      this.camPos.lerp(desired, Math.min(1, dt * 4));
      this.camLook.lerp(new THREE.Vector3(p.x, p.y + 1.1, p.z), Math.min(1, dt * 6));
    } else {
      const followDist = 4.35 + speedRatio * 0.85;
      const followHeight = 1.95 + (p.grounded ? 0 : 0.45);
      const backX = -Math.sin(p.yaw) * followDist;
      const backZ = Math.cos(p.yaw) * followDist;
      const lookAheadX = Math.sin(p.yaw) * 5.5;
      const lookAheadZ = -Math.cos(p.yaw) * 5.5;

      const desiredPos = new THREE.Vector3(p.x + backX, p.y + followHeight, p.z + backZ);
      const desiredLook = new THREE.Vector3(p.x + lookAheadX, p.y + 0.95, p.z + lookAheadZ);

      const camGround = this.trackScene.sampleSurface(Math.max(0, p.s - followDist), p.u);
      if (!camGround.isGap && !camGround.isBridge && desiredPos.y < camGround.y + 1.1) {
        desiredPos.y = camGround.y + 1.1;
      }

      this.camPos.lerp(desiredPos, Math.min(1, dt * 9.5));
      this.camLook.lerp(desiredLook, Math.min(1, dt * 13));

      const targetFov = 62 + speedRatio * 17 + (p.boostTimer > 0 ? 4 : 0);
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }
    }

    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.005) {
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.8);
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);

    if (this.sunLight) {
      this.sunLight.position.set(p.x + 28, p.y + 48, p.z + 24);
      this.sunLight.target.position.set(p.x, p.y, p.z - 12);
    }
    if (this.trackScene && this.trackScene.skyDome) {
      this.trackScene.skyDome.position.set(p.x, p.y, p.z);
    }
  }

  _drawSpeedFx() {
    const w = this.fxCanvas.width;
    const h = this.fxCanvas.height;
    const ctx = this.fxCtx;
    ctx.clearRect(0, 0, w, h);

    if (this.mode !== 'race' || this.racePhase !== 'riding') return;
    if (this.storage.data.settings.graphics === 'low') return;

    const speed = this.physics.speed;
    const boost = this.physics.boostTimer > 0;
    if (speed < 18 && !boost) return;

    const intensity = Math.min(1, Math.max(boost ? 0.55 : 0, (speed - 18) / 17));
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.hypot(cx, cy);

    const grad = ctx.createRadialGradient(cx, cy, maxR * 0.48, cx, cy, maxR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, boost ? `rgba(255, 92, 22, ${(0.22 * intensity).toFixed(3)})` : `rgba(10, 18, 30, ${(0.28 * intensity).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const count = this.storage.data.settings.graphics === 'high' ? 30 : 16;
    ctx.strokeStyle = boost ? `rgba(250, 204, 21, ${(0.28 * intensity).toFixed(3)})` : `rgba(255, 255, 255, ${(0.18 * intensity).toFixed(3)})`;
    ctx.lineWidth = boost ? 2.2 : 1.5;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.sin(this.elapsed * 9 + i) * 0.08;
      const r0 = maxR * (0.56 + ((i * 37) % 10) * 0.025);
      const r1 = r0 + maxR * (0.14 + intensity * 0.14);
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    }
    ctx.stroke();
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.04, this.clock.getDelta());
    this.elapsed += dt;
    windUniforms.uTime.value = this.elapsed;

    if (this.mode === 'menu') {
      this._updateMenu(dt);
    } else if (this.mode === 'race') {
      this._updateRace(dt);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__EXTREME_DOWNHILL__ = new ExtremeDownhillApp();
});
