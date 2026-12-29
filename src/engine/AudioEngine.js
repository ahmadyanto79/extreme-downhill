// Procedural Web Audio API sound & extreme sports music engine.
// Zero external asset downloads, zero latency, full dynamic modulation.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.musicVolume = 0.45;
    this.sfxVolume = 0.85;
    this.initialized = false;
    this.musicPlaying = false;
    this.musicMode = 'menu'; // 'menu' | 'race'
    this.stepIndex = 0;
    this.musicTimer = null;

    // Continuous race audio nodes
    this.windFilter = null;
    this.windGain = null;
    this.tireFilter = null;
    this.tireGain = null;
    this.skidOsc = null;
    this.skidGain = null;
    this.brakeOsc = null;
    this.brakeGain = null;
    this.chainAccumulator = 0;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 1.0;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume * 0.45;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(this.masterGain);

    this._setupLoops();
    this.initialized = true;
  }

  _createNoiseBuffer() {
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = white * 0.55 + last * 1.6;
    }
    return buffer;
  }

  _setupLoops() {
    const noiseBuf = this._createNoiseBuffer();

    // Wind rush loop
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 350;
    this.windFilter.Q.value = 0.7;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.sfxGain);
    windSrc.start();

    // Tire rolling friction loop
    const tireSrc = this.ctx.createBufferSource();
    tireSrc.buffer = noiseBuf;
    tireSrc.loop = true;
    this.tireFilter = this.ctx.createBiquadFilter();
    this.tireFilter.type = 'lowpass';
    this.tireFilter.frequency.value = 600;
    this.tireGain = this.ctx.createGain();
    this.tireGain.gain.value = 0;
    tireSrc.connect(this.tireFilter);
    this.tireFilter.connect(this.tireGain);
    this.tireGain.connect(this.sfxGain);
    tireSrc.start();

    // Skid / drift tire screech on ice/hardpack
    this.skidOsc = this.ctx.createOscillator();
    this.skidOsc.type = 'sawtooth';
    this.skidOsc.frequency.value = 520;
    const skidFilter = this.ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 950;
    skidFilter.Q.value = 3.5;
    this.skidGain = this.ctx.createGain();
    this.skidGain.gain.value = 0;
    this.skidOsc.connect(skidFilter);
    skidFilter.connect(this.skidGain);
    this.skidGain.connect(this.sfxGain);
    this.skidOsc.start();

    // Disc brake pad friction hum/squeal
    this.brakeOsc = this.ctx.createOscillator();
    this.brakeOsc.type = 'triangle';
    this.brakeOsc.frequency.value = 1480;
    this.brakeGain = this.ctx.createGain();
    this.brakeGain.gain.value = 0;
    this.brakeOsc.connect(this.brakeGain);
    this.brakeGain.connect(this.sfxGain);
    this.brakeOsc.start();
  }

  setVolumes(musicVol, sfxVol) {
    this.musicVolume = musicVol;
    this.sfxVolume = sfxVol;
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(musicVol * 0.45, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(sfxVol, this.ctx.currentTime, 0.05);
    }
  }

  startMusic(mode = 'menu') {
    this.musicMode = mode;
    if (!this.initialized || this.musicPlaying) return;
    this.musicPlaying = true;
    const stepMs = 113; // ~132 BPM 16th notes
    this.musicTimer = setInterval(() => {
      if (!this.initialized || !this.musicPlaying || this.musicVolume <= 0.01) return;
      if (this.ctx.state !== 'running') return;
      this._playMusicStep(this.stepIndex++);
    }, stepMs);
  }

  setMusicMode(mode) {
    this.musicMode = mode;
  }

  stopRaceLoops() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(0, now, 0.06);
    this.tireGain.gain.setTargetAtTime(0, now, 0.06);
    this.skidGain.gain.setTargetAtTime(0, now, 0.06);
    this.brakeGain.gain.setTargetAtTime(0, now, 0.06);
  }

  _playMusicStep(step) {
    const now = this.ctx.currentTime;
    const s = step % 16;
    const bar = Math.floor(step / 16) % 4;

    // Chord roots: E2 -> G2 -> D2 -> C2 (driving rock/electronic extreme sports groove)
    const roots = [82.41, 98.0, 73.42, 65.41];
    const root = roots[bar];

    // Kick drum on 0, 4, 8, 12 (+ syncopated 14 in race mode)
    if (s % 4 === 0 || (this.musicMode === 'race' && s === 14)) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    // Snare on 4, 12 in race mode
    if (this.musicMode === 'race' && (s === 4 || s === 12)) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    // Driving bassline
    if (s % 2 === 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = s % 4 === 2 ? root * 1.5 : root;
      filter.type = 'lowpass';
      filter.frequency.value = this.musicMode === 'race' ? 780 : 420;
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    // Energetic synth arp in race mode
    if (this.musicMode === 'race' && (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14)) {
      const mults = [2, 3, 2.5, 4, 3, 3.5];
      const mult = mults[s % mults.length];
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = root * mult * 2;
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  }

  /**
   * Called each frame during active racing to modulate wind, tire, brake, skid, and freehub chain click.
   */
  updateRaceAudio(dt, { speed, grounded, braking, pedaling, slip, surface }) {
    if (!this.initialized || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const speedNorm = Math.min(1, speed / 36);

    // Wind scales up dramatically with high speed & airtime
    const windTarget = speedNorm * speedNorm * (grounded ? 0.24 : 0.36);
    this.windGain.gain.setTargetAtTime(windTarget, now, 0.08);
    this.windFilter.frequency.setTargetAtTime(280 + speedNorm * 1450, now, 0.08);

    // Tire rolling friction when grounded
    const surfaceCutoff =
      surface === 'rock' ? 950 : surface === 'sand' ? 520 : surface === 'mud' ? 420 : surface === 'ice' ? 1150 : 680;
    const tireTarget = grounded && speed > 1.5 ? Math.min(0.22, speedNorm * 0.22) : 0;
    this.tireGain.gain.setTargetAtTime(tireTarget, now, 0.06);
    this.tireFilter.frequency.setTargetAtTime(surfaceCutoff + speedNorm * 450, now, 0.06);

    // Corner drift / skid sound
    const skidTarget = grounded && slip > 0.25 && speed > 6 ? Math.min(0.11, (slip - 0.25) * 0.16) : 0;
    this.skidGain.gain.setTargetAtTime(skidTarget, now, 0.05);
    this.skidOsc.frequency.setTargetAtTime(420 + speedNorm * 320, now, 0.05);

    // Disc brake squeal/friction
    const brakeTarget = grounded && braking && speed > 5 ? 0.055 * speedNorm : 0;
    this.brakeGain.gain.setTargetAtTime(brakeTarget, now, 0.04);
    this.brakeOsc.frequency.setTargetAtTime(1320 + speedNorm * 380, now, 0.04);

    // Freehub chain ratchet clicking when coasting!
    if (!pedaling && speed > 3.5) {
      this.chainAccumulator += dt * (8 + speed * 1.45);
      if (this.chainAccumulator >= 1) {
        this.chainAccumulator = 0;
        this._playChainTick(0.035 + speedNorm * 0.025);
      }
    }
  }

  _playChainTick(vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2400 + Math.random() * 500, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.012);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.014);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.016);
  }

  playCountdown(isGo) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isGo ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    if (isGo) osc.frequency.setValueAtTime(1174, now + 0.08);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.35 : 0.18));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (isGo ? 0.37 : 0.2));
  }

  playJump() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playLand(intensity = 0.6) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.15);
    g.gain.setValueAtTime(Math.min(0.45, 0.15 + intensity * 0.3), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playTrick() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.14, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.15);
    });
  }

  playCheckpoint() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.2, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.24);
    });
  }

  playCrash() {
    if (!this.initialized) return;
    this.stopRaceLoops();
    const now = this.ctx.currentTime;
    // Heavy low impact + metallic clatter
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    g.gain.setValueAtTime(0.48, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.47);
  }

  playFinish() {
    if (!this.initialized) return;
    this.stopRaceLoops();
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.22, now + i * 0.085);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.48);
    });
  }

  playSplash() {
    if (!this.initialized || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.24);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  playUiClick() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}
