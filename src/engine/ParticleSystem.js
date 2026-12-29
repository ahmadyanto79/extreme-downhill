import * as THREE from 'three';

const PARTICLE_COLORS = {
  sand: 0xd99b5a,
  snow: 0xf8fafc,
  ice: 0xbae6fd,
  dirt: 0x7a4e2d,
  mud: 0x453122,
  water: 0x60a5fa,
  foam: 0xf0f9ff,
  rock: 0x8c8783,
  volcanic: 0xf97316,
  ember: 0xfb923c,
  moss: 0x3f8f4b,
  wood: 0x9b5a25,
  confetti1: 0xfacc15,
  confetti2: 0xef4444,
  confetti3: 0x38bdf8,
  confetti4: 0x22c55e
};

export class ParticleSystem {
  constructor(scene, maxCount = 260) {
    this.maxCount = maxCount;
    this.particles = [];
    this.cursor = 0;

    const geo = new THREE.DodecahedronGeometry(0.10, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88
    });

    this.mesh = new THREE.InstancedMesh(geo, mat, maxCount);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    const defaultCol = new THREE.Color(0xffffff);
    for (let i = 0; i < maxCount; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        size: 1
      });
      this.mesh.setMatrixAt(i, zeroMat);
      this.mesh.setColorAt(i, defaultCol);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);

    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
  }

  emit(x, y, z, vx, vy, vz, type = 'dirt', size = 1.0, life = 0.55) {
    const idx = this.cursor;
    const p = this.particles[idx];
    this.cursor = (this.cursor + 1) % this.maxCount;

    p.active = true;
    p.life = life;
    p.maxLife = life;
    p.pos.set(x, y, z);
    p.vel.set(vx, vy, vz);
    p.size = size;

    this._color.setHex(PARTICLE_COLORS[type] || PARTICLE_COLORS.dirt);
    this.mesh.setColorAt(idx, this._color);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  emitBurst(x, y, z, type, count = 12, spread = 4.0) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * spread;
      this.emit(
        x + (Math.random() - 0.5) * 0.4,
        y + 0.15,
        z + (Math.random() - 0.5) * 0.4,
        Math.cos(a) * spd,
        1.8 + Math.random() * 3.8,
        Math.sin(a) * spd,
        type,
        0.75 + Math.random() * 1.1,
        0.45 + Math.random() * 0.35
      );
    }
  }

  /**
   * Dual-tire realistic water splash spray (blue water + white foam droplets shooting upward & sideways from front and rear wheels!).
   */
  emitWaterSplash(frontX, frontZ, rearX, rearZ, y, speed = 15) {
    const power = Math.min(1.6, Math.max(0.55, speed / 18));
    const emitWheel = (wx, wz, count) => {
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const type = i % 3 === 0 ? 'foam' : 'water';
        this.emit(
          wx + (Math.random() - 0.5) * 0.2,
          y + 0.12,
          wz + (Math.random() - 0.5) * 0.2,
          side * (1.2 + Math.random() * 2.4) * power,
          (2.8 + Math.random() * 3.6) * power,
          (Math.random() - 0.5) * 2.4 * power,
          type,
          0.65 + Math.random() * 0.75,
          0.42 + Math.random() * 0.28
        );
      }
    };
    emitWheel(frontX, frontZ, 6);
    emitWheel(rearX, rearZ, 7);
  }

  emitConfetti(x, y, z) {
    const cols = ['confetti1', 'confetti2', 'confetti3', 'confetti4'];
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      this.emit(
        x + (Math.random() - 0.5) * 6,
        y + 2.5 + Math.random() * 2,
        z + (Math.random() - 0.5) * 4,
        Math.cos(a) * spd,
        5 + Math.random() * 6.5,
        Math.sin(a) * spd,
        cols[i % cols.length],
        1.0 + Math.random() * 0.7,
        1.3 + Math.random() * 0.8
      );
    }
  }

  update(dt) {
    let anyActive = false;
    for (let i = 0; i < this.maxCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this._dummy.scale.set(0, 0, 0);
        this._dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      p.vel.y -= 9.5 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      const sc = p.size * t;
      this._dummy.position.copy(p.pos);
      this._dummy.scale.set(sc, sc, sc);
      this._dummy.rotation.set(t * 4, t * 2, 0);
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (anyActive) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  clear() {
    this._dummy.scale.set(0, 0, 0);
    this._dummy.updateMatrix();
    for (let i = 0; i < this.maxCount; i++) {
      this.particles[i].active = false;
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
