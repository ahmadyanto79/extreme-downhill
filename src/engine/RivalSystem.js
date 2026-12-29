import * as THREE from 'three';
import { RIVAL_ROSTER } from '../data/customization.js';
import { getBikeById } from '../data/bikes.js';
import { BikeModel } from './BikeBuilder.js';
import { RiderModel } from './RiderBuilder.js';

function createMarkerSprite(label, colorHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 52;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(10, 15, 22, 0.78)';
  ctx.fillRect(10, 6, 108, 36);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 6, 108, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px Impact, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 24);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.76, 0.32, 1);
  sprite.position.set(0, 1.98, 0);
  return sprite;
}

const GRID_SLOTS_15 = [
  { s: 11.8, u: -3.4 },
  { s: 11.8, u: -1.1 },
  { s: 11.8, u: 1.1 },
  { s: 11.8, u: 3.4 },
  { s: 9.2, u: -3.4 },
  { s: 9.2, u: -1.1 },
  { s: 9.2, u: 1.1 },
  { s: 9.2, u: 3.4 },
  { s: 6.6, u: -3.4 },
  { s: 6.6, u: -1.1 },
  { s: 6.6, u: 3.4 },
  { s: 4.0, u: -3.4 },
  { s: 4.0, u: -1.1 },
  { s: 4.0, u: 1.1 },
  { s: 4.0, u: 3.4 }
];

export class RivalSystem {
  constructor(scene, trackScene) {
    this.scene = scene;
    this.track = trackScene;
    this.rivals = [];
    this._spawnRivals();
  }

  _spawnRivals() {
    const cfg = this.track.cfg;
    const baseGoldSpeed = cfg.length / cfg.medals.gold;

    RIVAL_ROSTER.forEach((def, idx) => {
      const bikeCfg = getBikeById(def.bikeId);
      const bike = new BikeModel(bikeCfg, def.bikeColor, { castShadow: false });
      const rider = new RiderModel();
      rider.rebuild(
        {
          presetId: def.gender === 'female' ? 'maya' : 'raka',
          skinColor: def.skin,
          hairStyle: def.hair,
          hairColor: def.hairCol,
          raceNumber: def.number
        },
        {
          outfitStyle: idx % 3 === 0 ? 'racing_suit' : 'mtb_jersey',
          suitColor: def.suitColor,
          pantsColor: '#18181b',
          glovesColor: def.suitColor,
          shoesColor: '#e2e8f0',
          helmetStyle: def.helmetStyle,
          helmetColor: def.helmetColor,
          goggleColor: def.goggleColor,
          backGear: idx % 2 === 0 ? 'hydropack' : 'none',
          neckBrace: true
        },
        { castShadow: false }
      );

      bike.root.add(rider.root);
      const tag = createMarkerSprite(def.name, def.helmetColor);
      tag.visible = false; // Keep start countdown clean; shown once racing begins!
      bike.root.add(tag);
      this.scene.add(bike.root);

      const slot = GRID_SLOTS_15[idx];
      const surf = this.track.sampleSurface(slot.s, slot.u);

      const rival = {
        def,
        bike,
        rider,
        tag,
        slot,
        s: slot.s,
        u: slot.u,
        uTarget: slot.u,
        y: surf.y + 0.015,
        vy: 0,
        grounded: true,
        wasRamp: false,
        speed: 0,
        targetPace: baseGoldSpeed * def.paceFactor,
        yaw: surf.heading,
        leanAngle: 0,
        wheelSpin: 0,
        crankAngle: idx * 0.85,
        activeTrick: null,
        trickProgress: 0,
        finished: false,
        finishTime: null
      };
      this.rivals.push(rival);
      this._syncTransform(rival, surf, true);
    });
  }

  reset() {
    this.rivals.forEach((r) => {
      const surf = this.track.sampleSurface(r.slot.s, r.slot.u);
      r.s = r.slot.s;
      r.u = r.slot.u;
      r.uTarget = r.slot.u;
      r.y = surf.y + 0.015;
      r.vy = 0;
      r.grounded = true;
      r.wasRamp = false;
      r.speed = 0;
      r.yaw = surf.heading;
      r.leanAngle = 0;
      r.activeTrick = null;
      r.trickProgress = 0;
      r.finished = false;
      r.finishTime = null;
      r.tag.visible = false;
      this._syncTransform(r, surf, true);
    });
  }

  _pickLane(r, surf) {
    if (surf.isBridge || surf.isRamp || surf.isGap) return 0;

    const spreadLimit = Math.max(1.2, surf.halfWidth * 0.72);
    let desiredU = Math.sin(r.s * 0.025 + r.def.paceFactor * 19 + r.slot.u) * (spreadLimit * 0.65);

    const obstacles = this.track.data.obstacles;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.s < r.s || obs.s > r.s + 17) continue;
      if (obs.type === 'slalom_gate') {
        desiredU = obs.u;
        break;
      }
      if (!obs.jumpable || obs.type === 'lava_crack') {
        if (Math.abs(desiredU - obs.u) < (obs.radius || 1.0) + 0.85) {
          desiredU = obs.u > 0 ? -spreadLimit * 0.7 : spreadLimit * 0.7;
        }
      }
    }
    return Math.max(-spreadLimit, Math.min(spreadLimit, desiredU));
  }

  update(dt, raceTime, playerPhysics, callbacks = {}) {
    const cfg = this.track.cfg;

    for (const r of this.rivals) {
      const nearPlayer = Math.abs(r.s - playerPhysics.s) < 95;
      r.tag.visible = raceTime > 0.3 && Math.abs(r.s - playerPhysics.s) < 75;

      if (r.finished) {
        r.speed = Math.max(0, r.speed - 7.5 * dt);
        r.s = Math.min(cfg.length + 44, r.s + r.speed * dt);
        const surf = this.track.sampleSurface(r.s, r.u);
        r.y = surf.y + 0.015;
        r.wheelSpin += (r.speed * dt) / 0.36;
        this._syncTransform(r, surf, nearPlayer);
        continue;
      }

      const surf = this.track.sampleSurface(r.s, r.u);
      r.uTarget = this._pickLane(r, surf);

      const gap = playerPhysics.s - r.s;
      const rubber = Math.max(-2.2, Math.min(2.6, gap * 0.032));
      const desiredSpeed = Math.max(11, r.targetPace + rubber + -surf.slopeAngle * 13);
      r.speed += (desiredSpeed - r.speed) * Math.min(1, dt * 2.5);

      const du = r.uTarget - r.u;
      const lateralSpeed = Math.max(-5.2, Math.min(5.2, du * 2.3));
      r.u += lateralSpeed * dt;
      r.s += r.speed * dt;

      const nextSurf = this.track.sampleSurface(r.s, r.u);
      const isOverGap = nextSurf.isGap && Math.abs(r.u) <= nextSurf.halfWidth + 1.2;
      const groundY = isOverGap ? nextSurf.centerY - 18.0 : nextSurf.y;

      if (r.grounded) {
        let shouldJump = false;
        for (const obs of this.track.data.obstacles) {
          if (Math.abs(obs.s - r.s) < 1.8 && obs.type === 'puddle' && Math.abs(r.u - obs.u) < obs.radius + 0.3) {
            if (nearPlayer && callbacks.onRivalSplash) {
              callbacks.onRivalSplash(nextSurf.x, nextSurf.y, nextSurf.z);
            }
          }
          if (obs.s > r.s && obs.s < r.s + 2.4 && (obs.type === 'lava_crack' || obs.type === 'log')) {
            if (Math.abs(r.u - obs.u) < (obs.halfLen || 1.2) + 0.4) {
              shouldJump = true;
              break;
            }
          }
        }
        if (shouldJump) {
          r.vy = 8.4;
          r.grounded = false;
          r.y += 0.1;
        } else if ((r.wasRamp && !nextSurf.isRamp) || isOverGap) {
          r.vy = Math.max(5.5, r.speed * 0.28 + 2.6);
          r.grounded = false;
          r.y += 0.1;
          if (isOverGap) {
            r.activeTrick = r.def.paceFactor > 0.9 ? 'WHIP' : 'NO-HANDER';
            r.trickProgress = 0;
          }
        } else {
          r.y = groundY + 0.015;
          r.vy = 0;
        }
        r.wasRamp = nextSurf.isRamp;
      } else {
        r.vy -= 17.0 * dt;
        r.y += r.vy * dt;
        // Ensure AI never drops permanently into a canyon chasm
        if (isOverGap && r.y < nextSurf.centerY - 2.0) {
          r.vy = Math.max(r.vy, 3.0);
        }
        if (r.activeTrick) {
          r.trickProgress += dt / 0.65;
          if (r.trickProgress >= 1) {
            r.activeTrick = null;
            r.trickProgress = 0;
          }
        }
        if (r.y <= groundY + 0.05 && r.vy <= 1.0) {
          r.y = groundY + 0.015;
          r.vy = 0;
          r.grounded = true;
          r.activeTrick = null;
          r.trickProgress = 0;
        }
      }

      if (!playerPhysics.crashed && !playerPhysics.finished && Math.abs(r.s - playerPhysics.s) < 1.35) {
        const uDiff = playerPhysics.u - r.u;
        if (Math.abs(uDiff) < 0.78 && Math.abs(playerPhysics.y - r.y) < 1.1) {
          const push = (uDiff >= 0 ? 1 : -1) * 0.45;
          playerPhysics.u += push * 0.55;
          playerPhysics.x += nextSurf.rx * push * 0.55;
          playerPhysics.z += nextSurf.rz * push * 0.55;
          r.u -= push * 0.45;
          if (callbacks.onRivalBump) callbacks.onRivalBump();
        }
      }

      r.yaw = nextSurf.heading + lateralSpeed * 0.04;
      r.leanAngle += (lateralSpeed * 0.09 - r.leanAngle) * Math.min(1, dt * 8);
      r.wheelSpin += (r.speed * dt) / 0.36;
      r.crankAngle += dt * 7.5;

      if (r.s >= cfg.length) {
        r.finished = true;
        r.finishTime = raceTime;
      }

      this._syncTransform(r, nextSurf, nearPlayer);
    }
  }

  _syncTransform(r, surf, animateDetail = true) {
    r.bike.root.position.set(surf.x, r.y, surf.z);
    r.bike.root.rotation.order = 'YXZ';
    r.bike.root.rotation.y = -r.yaw;
    r.bike.root.rotation.x = r.grounded ? surf.slopeAngle : Math.max(-0.4, Math.min(0.4, r.vy * 0.04));
    r.bike.root.rotation.z = -r.leanAngle + surf.bank * 0.35;

    if (!animateDetail) return;

    r.bike.updateVisuals({
      wheelSpin: r.wheelSpin,
      steerAngle: -r.leanAngle * 0.4,
      frontComp: 0.1,
      rearComp: 0.1,
      crankAngle: r.crankAngle
    });

    r.rider.updateRiding(r.bike, {
      crankAngle: r.crankAngle,
      steerAngle: -r.leanAngle * 0.4,
      leanAngle: r.leanAngle,
      slopeAngle: surf.slopeAngle,
      frontComp: 0.1,
      rearComp: 0.1,
      wheelieAmount: 0,
      activeTrick: r.activeTrick,
      trickProgress: r.trickProgress,
      pedaling: r.grounded
    });
  }

  getStandings(playerS, playerTime, playerFinished) {
    const list = this.rivals.map((r) => ({
      id: r.def.id,
      name: r.def.name,
      number: r.def.number,
      color: r.def.helmetColor,
      s: r.s,
      finished: r.finished,
      time: r.finishTime,
      isPlayer: false
    }));
    list.push({
      id: 'player',
      name: 'ANDA',
      number: 'YOU',
      color: '#ff5c16',
      s: playerS,
      finished: playerFinished,
      time: playerFinished ? playerTime : null,
      isPlayer: true
    });

    list.sort((a, b) => {
      if (a.finished && b.finished) return (a.time || 0) - (b.time || 0);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.s - a.s;
    });

    const rank = list.findIndex((item) => item.isPlayer) + 1;
    return { list, rank, total: list.length };
  }
}
