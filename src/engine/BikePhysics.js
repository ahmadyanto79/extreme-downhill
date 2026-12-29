const TRICK_LIST = [
  { name: 'TAILWHIP', points: 240, duration: 0.54 },
  { name: 'NO-HANDER', points: 280, duration: 0.60 },
  { name: 'BARSPIN', points: 300, duration: 0.52 },
  { name: 'TABLETOP', points: 320, duration: 0.58 },
  { name: 'ONE-HANDER NAC', points: 360, duration: 0.64 },
  { name: '360 SPIN', points: 420, duration: 0.72 },
  { name: 'SUPERMAN', points: 460, duration: 0.76 },
  { name: 'BACKFLIP', points: 560, duration: 0.82 }
];

export class BikePhysics {
  constructor(trackScene, bikeConfig, sensitivity = 1.0) {
    this.track = trackScene;
    this.bike = bikeConfig;
    this.phys = bikeConfig.physics;
    this.sensitivity = sensitivity;

    this.reset(6.6, 1.1);
  }

  reset(startS = 6.6, startU = 1.1) {
    const surf = this.track.sampleSurface(startS, startU);
    this.s = startS;
    this.u = startU;
    this.x = surf.x;
    this.y = surf.y;
    this.z = surf.z;
    this.yaw = surf.heading;

    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.speed = 0;
    this.slip = 0;
    this.boostTimer = 0;

    this.grounded = true;
    this.wasRamp = false;
    this.airTime = 0;
    this.maxAirHeight = 0;
    this.pitch = surf.slopeAngle;
    this.leanAngle = 0;
    this.steerVisual = 0;
    this.wheelieAmount = 0;
    this.wheelSpin = 0;
    this.crankAngle = 0;

    this.frontComp = 0.08;
    this.rearComp = 0.08;

    this.activeTrick = null;
    this.trickProgress = 0;
    this.trickDuration = 0.6;
    this.trickIndex = 0;
    this.trickCombo = 0;
    this.trickSpinAngle = 0;
    this.trickFlipAngle = 0;
    this.trickWhipAngle = 0;
    this.trickTableAngle = 0;

    this.score = 0;
    this.crashed = false;
    this.crashReason = '';
    this.crashSpin = 0;
    this.finished = false;
    this.nextCheckpointIdx = 0;
    this.clearedObstacles = new Set();
    this.lastCheckpointS = 10;

    this.surface = surf.surface;
    this.slopeAngle = surf.slopeAngle;
    this.bank = surf.bank;
    this.offTrackWarning = false;
  }

  _updateSplineCoords() {
    const { samples, ds } = this.track.data;
    const approxIdx = Math.max(0, Math.min(samples.length - 1, Math.round(this.s / ds)));
    const minI = Math.max(0, approxIdx - 6);
    const maxI = Math.min(samples.length - 1, approxIdx + 12);

    let bestI = approxIdx;
    let bestD2 = Infinity;
    for (let i = minI; i <= maxI; i++) {
      const dx = this.x - samples[i].x;
      const dz = this.z - samples[i].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestI = i;
      }
    }

    const base = samples[bestI];
    const dx = this.x - base.x;
    const dz = this.z - base.z;
    const projAlong = dx * base.tx + dz * base.tz;
    const newS = Math.max(0, Math.min(this.track.cfg.length + 48, base.s + projAlong));
    const surf = this.track.sampleSurface(newS, 0);
    const u = (this.x - surf.x) * surf.rx + (this.z - surf.z) * surf.rz;
    this.s = newS;
    this.u = u;
    return this.track.sampleSurface(newS, u);
  }

  step(dt, input, callbacks = {}) {
    if (this.finished) {
      this.speed = Math.max(0, this.speed - 7.5 * dt);
      const preSurf = this.track.sampleSurface(this.s, this.u);
      // Steer gently straight inside Finish Stadium Plaza
      this.yaw += (preSurf.heading - this.yaw) * Math.min(1, dt * 4);
      const fwdX = Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      this.x += fwdX * this.speed * dt;
      this.z += fwdZ * this.speed * dt;
      const surf = this._updateSplineCoords();
      this.y = surf.y + 0.015;
      this.pitch += (surf.slopeAngle - this.pitch) * Math.min(1, dt * 10);
      this.leanAngle *= Math.max(0, 1 - 6 * dt);
      this.wheelSpin += (this.speed * dt) / 0.36;
      return;
    }

    if (this.crashed) {
      this.vy -= 17.5 * dt;
      this.x += this.vx * 0.45 * dt;
      this.z += this.vz * 0.45 * dt;
      this.y += this.vy * dt;
      const surf = this._updateSplineCoords();
      if (this.y < surf.y + 0.25 && !surf.isGap && !surf.isBridge) {
        this.y = surf.y + 0.25;
        this.vy = 0;
        this.vx *= 0.88;
        this.vz *= 0.88;
      }
      this.crashSpin += dt * 4.5;
      return;
    }

    let surf = this._updateSplineCoords();
    this.surface = surf.surface;
    this.slopeAngle = surf.slopeAngle;
    this.bank = surf.bank;

    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    const isOverGap = surf.isGap && Math.abs(this.u) <= surf.halfWidth + 1.2;
    const isOffBridge = surf.isBridge && Math.abs(this.u) > surf.halfWidth + 0.35;
    const groundY = isOverGap || isOffBridge ? surf.centerY - 14.0 : surf.y;

    const steerInput = input.steer;
    const speedFactor = Math.min(1.0, Math.max(0.32, this.speed / 12));
    const highSpeedDamp = 1.0 - Math.min(0.42, (this.speed / 40) * 0.42);
    const airSteerMult = this.grounded ? 1.0 : 0.36;
    const slickMult = (surf.surface === 'ice' || surf.surface === 'moss') && this.grounded ? 0.68 : 1.0;

    const yawDelta =
      steerInput *
      this.phys.steerSpeed *
      this.sensitivity *
      speedFactor *
      highSpeedDamp *
      airSteerMult *
      slickMult *
      dt;
    this.yaw += yawDelta;

    const targetLean =
      steerInput * Math.min(0.64, 0.22 + (this.speed / 32) * 0.44) * (this.grounded ? 1 : 0.5);
    this.leanAngle += (targetLean - this.leanAngle) * Math.min(1, dt * 10);
    this.steerVisual += (-steerInput * 0.38 - this.steerVisual) * Math.min(1, dt * 14);

    const newFwdX = Math.sin(this.yaw);
    const newFwdZ = -Math.cos(this.yaw);
    const newRightX = Math.cos(this.yaw);
    const newRightZ = Math.sin(this.yaw);

    let vFwd = this.vx * newFwdX + this.vz * newFwdZ;
    let vSide = this.vx * newRightX + this.vz * newRightZ;

    if (this.grounded) {
      const trackAlign = newFwdX * surf.tx + newFwdZ * surf.tz;
      const downhillPush = -14.8 * Math.sin(surf.slopeAngle) * Math.max(0, trackAlign);
      vFwd += downhillPush * dt;

      if (this.boostTimer > 0) {
        vFwd += 5.5 * dt;
      }

      if (input.accelerate) {
        const topSpd = this.boostTimer > 0 ? this.phys.maxSpeed * 1.1 : this.phys.maxSpeed;
        const accelScale = Math.max(0, 1 - vFwd / topSpd);
        vFwd += this.phys.accel * accelScale * dt;
        this.crankAngle += dt * (7.5 + vFwd * 0.35);
      }

      if (input.brake) {
        const brakeGrip = surf.surface === 'ice' || surf.surface === 'moss' ? 0.42 : surf.surface === 'mud' ? 0.72 : 1.0;
        vFwd = Math.max(0, vFwd - this.phys.brakePower * brakeGrip * dt);
      }

      const dragCoeff =
        surf.surface === 'mud'
          ? 0.27
          : surf.surface === 'sand'
          ? 0.15
          : surf.surface === 'rock' || surf.surface === 'volcanic'
          ? 0.11
          : surf.surface === 'ice' || surf.surface === 'moss'
          ? 0.04
          : 0.09;
      vFwd *= Math.max(0, 1 - dragCoeff * dt);
      vFwd = Math.min(this.phys.maxSpeed * 1.2, Math.max(0, vFwd));

      const surfaceGrip =
        surf.surface === 'ice' || surf.surface === 'moss'
          ? 2.2
          : surf.surface === 'sand'
          ? 5.0
          : surf.surface === 'mud'
          ? 5.4
          : 8.6;
      const gripRate = surfaceGrip * this.phys.grip;
      vSide *= Math.exp(-gripRate * dt);
      this.slip = vFwd > 4 ? Math.min(1, Math.abs(vSide) / Math.max(6, vFwd * 0.45)) : 0;

      const chatter = surf.roughness * (vFwd / 20) * Math.sin(this.s * 3.1);
      this.frontComp += (chatter + (input.brake ? 0.22 : 0) - this.frontComp * 0.35) * Math.min(1, dt * 12);
      this.rearComp += (chatter + (input.accelerate ? 0.15 : 0) - this.rearComp * 0.35) * Math.min(1, dt * 12);
      this.frontComp = Math.max(0.02, Math.min(1.0, this.frontComp));
      this.rearComp = Math.max(0.02, Math.min(1.0, this.rearComp));

      if (input.wheelie && vFwd > 5.0 && !input.brake) {
        this.wheelieAmount = Math.min(1.0, this.wheelieAmount + dt * 3.6);
        this.score += dt * 50;
      } else {
        this.wheelieAmount = Math.max(0, this.wheelieAmount - dt * 5.2);
      }

      if (vFwd > 14) {
        this.score += (vFwd - 12) * dt * 1.9;
      }
    } else {
      vFwd *= Math.max(0, 1 - 0.04 * dt);
      vSide *= Math.max(0, 1 - 0.8 * dt);
      this.slip = 0;
      this.wheelieAmount = Math.max(0, this.wheelieAmount - dt * 3.5);
      this.frontComp += (0.04 - this.frontComp) * Math.min(1, dt * 8);
      this.rearComp += (0.04 - this.rearComp) * Math.min(1, dt * 8);
    }

    this.vx = newFwdX * vFwd + newRightX * vSide;
    this.vz = newFwdZ * vFwd + newRightZ * vSide;
    this.speed = Math.hypot(this.vx, this.vz);
    this.wheelSpin += (vFwd * dt) / 0.36;

    this.x += this.vx * dt;
    this.z += this.vz * dt;
    surf = this._updateSplineCoords();

    const newOverGap = surf.isGap && Math.abs(this.u) <= surf.halfWidth + 1.2;
    const newOffBridge = surf.isBridge && Math.abs(this.u) > surf.halfWidth + 0.35;
    const newGroundY = newOverGap || newOffBridge ? surf.centerY - 14.0 : surf.y;

    if (this.grounded) {
      if (input.jump) {
        const rampBonus = surf.isRamp ? 1.28 : 0.88;
        this.vy = this.phys.jumpImpulse * rampBonus + vFwd * (surf.isRamp ? 0.22 : 0.06);
        this.grounded = false;
        this.airTime = 0;
        this.maxAirHeight = 0;
        this.trickCombo = 0;
        this.y += 0.14;
        if (callbacks.onJump) callbacks.onJump(surf.isRamp);
      } else if ((this.wasRamp && !surf.isRamp) || newOverGap) {
        this.vy = Math.max(4.0, vFwd * 0.26 + 2.3);
        this.grounded = false;
        this.airTime = 0;
        this.maxAirHeight = 0;
        this.trickCombo = 0;
        this.y += 0.1;
        if (callbacks.onJump) callbacks.onJump(true);
      } else if (newOffBridge) {
        this.grounded = false;
        this.vy = -1.5;
      } else {
        this.y = newGroundY + 0.015;
        this.vy = vFwd * Math.sin(surf.slopeAngle);
        const targetPitch = surf.slopeAngle + this.wheelieAmount * 0.44;
        this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 14);
      }
      this.wasRamp = surf.isRamp;
    } else {
      this.vy -= 17.0 * dt;
      this.y += this.vy * dt;
      this.airTime += dt;
      const heightAbove = Math.max(0, this.y - newGroundY);
      if (heightAbove > this.maxAirHeight) this.maxAirHeight = heightAbove;

      if (input.trickJustPressed && !this.activeTrick && heightAbove > 0.72) {
        const tDef = TRICK_LIST[this.trickIndex % TRICK_LIST.length];
        this.trickIndex++;
        this.activeTrick = tDef.name;
        this.trickDuration = tDef.duration / this.phys.trickSpeed;
        this.trickProgress = 0;
        this.trickSpinAngle = 0;
        this.trickFlipAngle = 0;
        this.trickWhipAngle = 0;
        this.trickTableAngle = 0;
      }

      if (this.activeTrick) {
        this.trickProgress += dt / this.trickDuration;
        const p = Math.min(1, this.trickProgress);
        if (this.activeTrick === '360 SPIN') {
          this.trickSpinAngle = p * Math.PI * 2;
        } else if (this.activeTrick === 'BACKFLIP') {
          this.trickFlipAngle = p * Math.PI * 2;
        } else if (this.activeTrick === 'TAILWHIP') {
          this.trickWhipAngle = Math.sin(p * Math.PI) * 1.1;
        } else if (this.activeTrick === 'TABLETOP') {
          this.trickTableAngle = Math.sin(p * Math.PI) * 1.15;
        }

        if (this.trickProgress >= 1.0) {
          const def = TRICK_LIST.find((t) => t.name === this.activeTrick) || TRICK_LIST[0];
          this.trickCombo++;
          const pts = def.points * this.trickCombo;
          this.score += pts;
          this.boostTimer = 1.1;
          if (callbacks.onTrick) callbacks.onTrick(this.activeTrick, pts, this.trickCombo);
          this.activeTrick = null;
          this.trickProgress = 0;
          this.trickSpinAngle = 0;
          this.trickFlipAngle = 0;
          this.trickWhipAngle = 0;
          this.trickTableAngle = 0;
        }
      }

      const airPitch = Math.max(-0.55, Math.min(0.45, Math.atan2(this.vy, Math.max(6, vFwd)) * 0.65));
      this.pitch += (airPitch - this.pitch) * Math.min(1, dt * 6);

      if ((newOverGap || newOffBridge) && this.y < surf.centerY - 4.0) {
        this._triggerCrash(newOffBridge ? 'Jatuh dari Jembatan!' : 'Jatuh ke Jurang!', callbacks);
        return;
      }

      if (this.y <= newGroundY + 0.04 && this.vy <= 1.0) {
        if (
          this.activeTrick === 'BACKFLIP' &&
          this.trickProgress > 0.25 &&
          this.trickProgress < 0.74
        ) {
          this._triggerCrash('Pendaratan Trik Gagal!', callbacks);
          return;
        }

        this.y = newGroundY + 0.015;
        const impact = Math.abs(this.vy);
        this.grounded = true;
        this.wasRamp = surf.isRamp;
        this.activeTrick = null;
        this.trickProgress = 0;
        this.trickSpinAngle = 0;
        this.trickFlipAngle = 0;
        this.trickWhipAngle = 0;
        this.trickTableAngle = 0;

        const comp = Math.min(1.0, Math.max(0.22, impact / 14));
        this.frontComp = comp;
        this.rearComp = comp * 0.9;

        if (this.airTime > 0.4) {
          const airScore = Math.round(this.airTime * 135 + this.maxAirHeight * 28);
          this.score += airScore;
          if (this.trickCombo > 0) this.boostTimer = 1.25;
          if (callbacks.onLand) callbacks.onLand(comp, airScore, this.airTime);
        } else if (callbacks.onLand) {
          callbacks.onLand(comp * 0.5, 0, 0);
        }
        this.vy = 0;
      }
    }

    const maxSafeU = surf.halfWidth + this.track.cfg.cliffMargin;
    this.offTrackWarning = !surf.isBridge && Math.abs(this.u) > surf.halfWidth + 0.3;
    if (!surf.isBridge && Math.abs(this.u) > maxSafeU + 1.8) {
      this._triggerCrash('Keluar dari Lintasan Tebing!', callbacks);
      return;
    } else if (this.offTrackWarning && this.grounded) {
      this.vx *= Math.max(0, 1 - 0.55 * dt);
      this.vz *= Math.max(0, 1 - 0.55 * dt);
    }

    this.isInPuddle = false;
    this._checkObstacles(surf, callbacks);

    const checkpoints = this.track.cfg.checkpoints;
    if (this.nextCheckpointIdx < checkpoints.length && this.s >= checkpoints[this.nextCheckpointIdx]) {
      this.lastCheckpointS = checkpoints[this.nextCheckpointIdx];
      this.track.markCheckpointPassed(this.nextCheckpointIdx);
      this.score += 300;
      if (callbacks.onCheckpoint) callbacks.onCheckpoint(this.nextCheckpointIdx + 1, checkpoints.length);
      this.nextCheckpointIdx++;
    }

    if (this.s >= this.track.cfg.length) {
      this.finished = true;
      if (callbacks.onFinish) callbacks.onFinish();
    }
  }

  _checkObstacles(surf, callbacks) {
    const obstacles = this.track.data.obstacles;
    const heightAboveGround = Math.max(0, this.y - surf.y);

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (Math.abs(obs.s - this.s) > 1.75) continue;

      const latSpan = obs.halfLen ? obs.halfLen + 0.32 : obs.radius + 0.34;
      const latDist = Math.abs(this.u - obs.u);
      if (latDist > latSpan) continue;

      if (obs.type === 'slalom_gate') {
        if (!this.clearedObstacles.has(i)) {
          this.clearedObstacles.add(i);
          this.score += 180;
          this.boostTimer = 1.0;
          if (callbacks.onSlalom) callbacks.onSlalom(180);
        }
        continue;
      }

      if (obs.type === 'puddle') {
        this.isInPuddle = true;
        if (this.grounded && this.speed > 3 && callbacks.onSplash) {
          const fx = Math.sin(this.yaw);
          const fz = -Math.cos(this.yaw);
          callbacks.onSplash({
            frontX: this.x + fx * 0.64,
            frontZ: this.z + fz * 0.64,
            rearX: this.x - fx * 0.62,
            rearZ: this.z - fz * 0.62,
            y: this.y,
            speed: this.speed
          });
        }
        this.vx *= 0.994;
        this.vz *= 0.994;
        continue;
      }

      if (obs.type === 'snowbank') {
        if (heightAboveGround > 0.35) {
          if (!this.clearedObstacles.has(i)) {
            this.clearedObstacles.add(i);
            this.score += 100;
            if (callbacks.onObstacleClear) callbacks.onObstacleClear(100);
          }
        } else {
          this.vx *= 0.95;
          this.vz *= 0.95;
        }
        continue;
      }

      if (obs.type === 'mound') {
        if (this.grounded && this.speed > 9) {
          this.vy = Math.max(this.vy, this.speed * 0.16);
          this.grounded = false;
          this.airTime = 0;
          this.y += 0.08;
        }
        continue;
      }

      if (obs.type === 'lava_crack') {
        if (heightAboveGround > 0.25) {
          if (!this.clearedObstacles.has(i)) {
            this.clearedObstacles.add(i);
            this.score += 200;
            this.boostTimer = 0.9;
            if (callbacks.onObstacleClear) callbacks.onObstacleClear(200);
          }
        } else {
          this._triggerCrash('Terkena Retakan Lava Panas!', callbacks);
          return;
        }
        continue;
      }

      if (obs.jumpable) {
        if (heightAboveGround > obs.height - 0.08) {
          if (!this.clearedObstacles.has(i)) {
            this.clearedObstacles.add(i);
            this.score += 130;
            if (callbacks.onObstacleClear) callbacks.onObstacleClear(130);
          }
        } else if (!this.clearedObstacles.has(i)) {
          this.clearedObstacles.add(i);
          if (this.speed > 17 && this.phys.stability < 1.1) {
            this._triggerCrash('Menabrak Rintangan Kayu!', callbacks);
            return;
          } else {
            this.vx *= 0.62;
            this.vz *= 0.62;
            this.frontComp = 0.95;
            this.rearComp = 0.85;
            if (callbacks.onBump) callbacks.onBump();
          }
        }
        continue;
      }

      if ((obs.type === 'rock' || obs.type === 'cactus') && heightAboveGround < obs.height) {
        if (obs.type === 'rock' && latDist > obs.radius * 0.72 && this.phys.stability >= 1.0 && !this.clearedObstacles.has(i)) {
          this.clearedObstacles.add(i);
          this.vx *= 0.68;
          this.vz *= 0.68;
          this.u += Math.sign(this.u - obs.u) * 0.55;
          if (callbacks.onBump) callbacks.onBump();
        } else {
          this._triggerCrash(obs.type === 'cactus' ? 'Menabrak Kaktus Gurun!' : 'Menabrak Batu Besar!', callbacks);
          return;
        }
      }
    }
  }

  _triggerCrash(reason, callbacks) {
    if (this.crashed) return;
    this.crashed = true;
    this.crashReason = reason;
    this.vy = 5.5;
    if (callbacks.onCrash) callbacks.onCrash(reason);
  }
}
