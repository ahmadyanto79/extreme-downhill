import * as THREE from 'three';

const PARTICLE_COLORS = {
  sand: 0xe3a869,
  snow: 0xf8fafc,
  ice: 0xbae6fd,
  dirt: 0x8d5d38,
  mud: 0x4b3626,
  water: 0x93c5fd,
  rock: 0x9ca3af,
  volcanic: 0xf97316,
  ember: 0xfb923c,
  moss: 0x4ade80,
  wood: 0xb45309
};

export class ParticleSystem {
  constructor(scene, maxCount = 180) {
    this.maxCount = maxCount;
    this.particles = [];
    this.cursor = 0;

    const geo = new THREE.DodecahedronGeometry(0.11, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85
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
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxCount;

    p.active = true;
    p.life = life;
    p.maxLife = life;
    p.pos.set(x, y, z);
    p.vel.set(vx, vy, vz);
    p.size = size;

    this._color.setHex(PARTICLE_COLORS[type] || PARTICLE_COLORS.dirt);
    this.mesh.setColorAt(this.cursor === 0 ? this.maxCount - 1 : this.cursor - 1, this._color);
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
