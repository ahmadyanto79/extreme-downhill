import * as THREE from 'three';
import {
  getSurfaceMaterials,
  getSurfaceTexture,
  getPineNeedleMaterials,
  getGrassTuftTexture,
  createSkyTexture,
  createBannerTexture,
  applyWindSway
} from './Textures.js';

let cachedCraggyRockGeo = null;
function getCraggyRockGeometry() {
  if (cachedCraggyRockGeo) return cachedCraggyRockGeo;
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 3.1 + vy * 2.3) * Math.cos(vz * 2.9 - vx * 1.7);
    const n2 = Math.sin(vy * 5.7 - vz * 4.1) * 0.45;
    const disp = 1.0 + n1 * 0.24 + n2 * 0.14;
    pos.setXYZ(i, vx * disp, vy * disp, vz * disp);
  }
  geo.computeVertexNormals();
  cachedCraggyRockGeo = geo;
  return geo;
}

export function getOuterSlopeOffset(trackId, s, u, halfWidth) {
  const absU = Math.abs(u);
  if (absU <= halfWidth) return 0;

  const dist = absU - halfWidth;
  const wave = Math.sin(s * 0.015);
  const valleySide = wave >= 0 ? 1 : -1;
  const sideSign = Math.sign(u);

  if (trackId === 'desert_canyon') {
    if (sideSign !== valleySide) return Math.min(26, dist * 0.65 + Math.sin(s * 0.09) * 1.4);
    return -Math.min(22, Math.max(0, dist - 2.2) * 0.58);
  }
  if (trackId === 'extreme_rocky' || trackId === 'volcano_ridge') {
    if (sideSign !== valleySide) return Math.min(30, dist * 0.85 + Math.cos(s * 0.12) * 1.6);
    return -Math.min(32, Math.max(0, dist - 1.4) * 0.92);
  }
  if (trackId === 'snow_mountain') {
    if (sideSign !== valleySide) return Math.min(24, dist * 0.55 + Math.sin(s * 0.07) * 1.2);
    return -Math.min(24, Math.max(0, dist - 2.0) * 0.55);
  }
  if (trackId === 'dark_forest') {
    return Math.min(16, dist * 0.38 + Math.sin(s * 0.08 + sideSign) * 0.9);
  }
  if (trackId === 'bamboo_valley') {
    if (sideSign !== valleySide) return Math.min(22, dist * 0.52 + Math.sin(s * 0.08) * 1.0);
    return -Math.min(18, Math.max(0, dist - 2.0) * 0.45);
  }
  if (sideSign !== valleySide) return Math.min(18, dist * 0.42 + Math.sin(s * 0.06) * 1.1);
  return -Math.min(16, Math.max(0, dist - 2.5) * 0.36);
}

export class TrackScene {
  constructor(trackData, quality = 'high') {
    this.data = trackData;
    this.cfg = trackData.config;
    this.quality = quality;
    this.group = new THREE.Group();
    this.checkpointGroups = [];
    this.skyDome = null;
    this.startGatePivot = null;
    this.startLights = [];

    this.build();
  }

  sampleSurface(s, u = 0) {
    const { samples, ds } = this.data;
    const clampedS = Math.max(0, Math.min((samples.length - 1) * ds, s));
    const fIdx = clampedS / ds;
    const i0 = Math.min(samples.length - 2, Math.floor(fIdx));
    const i1 = i0 + 1;
    const alpha = fIdx - i0;

    const a = samples[i0];
    const b = samples[i1];

    const lerp = (v0, v1) => v0 + (v1 - v0) * alpha;
    const cx = lerp(a.x, b.x);
    const cy = lerp(a.y, b.y);
    const cz = lerp(a.z, b.z);
    const tx = lerp(a.tx, b.tx);
    const tz = lerp(a.tz, b.tz);
    const lenT = Math.hypot(tx, tz) || 1;
    const ntx = tx / lenT;
    const ntz = tz / lenT;
    const rx = -ntz;
    const rz = ntx;

    const bank = lerp(a.bank, b.bank);
    const halfWidth = lerp(a.halfWidth, b.halfWidth);
    const heading = lerp(a.heading, b.heading);
    const isGap = alpha < 0.5 ? a.isGap : b.isGap;
    const isRamp = alpha < 0.5 ? a.isRamp : b.isRamp;
    const isBridge = alpha < 0.5 ? a.isBridge : b.isBridge;
    const surface = alpha < 0.5 ? a.surface : b.surface;
    const roughness = lerp(a.roughness, b.roughness);

    const slopeDy = b.y - a.y;
    const slopeAngle = Math.atan2(slopeDy, ds);

    const clampedU = Math.max(-halfWidth, Math.min(halfWidth, u));
    const bankY = bank * clampedU;
    const outerY = getOuterSlopeOffset(this.cfg.id, clampedS, u, halfWidth);

    return {
      s: clampedS,
      u,
      x: cx + rx * u,
      y: cy + bankY + outerY,
      z: cz + rz * u,
      centerY: cy,
      tx: ntx,
      tz: ntz,
      rx,
      rz,
      heading,
      bank,
      slopeAngle,
      halfWidth,
      isGap,
      isRamp,
      isBridge,
      surface,
      roughness
    };
  }

  build() {
    this._buildSkyDome();
    this._buildRoadAndTerrain();
    this._buildRampsBridgesAndMarkers();
    this._buildObstacles();
    this._buildScenery();
    this._buildStartGateHouse();
    this._buildGatesAndCheckpoints();
    this._buildFinishStadium();
    this._buildDistantMountains();
  }

  _buildSkyDome() {
    const t = this.cfg.theme;
    const isDark = this.cfg.id === 'dark_forest' || this.cfg.id === 'volcano_ridge';
    const skyTex = createSkyTexture(t.skyTop, t.skyHorizon, t.fogColor, isDark);

    this.skyDome = new THREE.Group();
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(920, 28, 18),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    this.skyDome.add(sphere);

    const sp = t.sunPos || [0.3, 0.45, -0.84];
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(30, 28),
      new THREE.MeshBasicMaterial({ color: t.sunColor, fog: false })
    );
    sunDisc.position.set(sp[0] * 780, sp[1] * 780, sp[2] * 780);
    sunDisc.lookAt(0, 0, 0);
    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(56, 28),
      new THREE.MeshBasicMaterial({ color: t.sunColor, transparent: true, opacity: 0.22, fog: false })
    );
    sunHalo.position.copy(sunDisc.position);
    sunHalo.lookAt(0, 0, 0);
    this.skyDome.add(sunHalo, sunDisc);

    this.group.add(this.skyDome);
  }

  _buildRoadAndTerrain() {
    const { samples, ds } = this.data;
    const cfg = this.cfg;
    const theme = cfg.theme;

    const roadUCols = [-1.0, -0.5, 0, 0.5, 1.0];
    this._buildRibbonSegment = (startIdx, endIdx, mat, uScale = 1.0, yBias = 0, skipBridges = false) => {
      const positions = [];
      const uvs = [];
      const normals = [];
      const indices = [];
      let vCount = 0;

      for (let i = startIdx; i <= endIdx; i++) {
        const samp = samples[i];
        if (samp.isGap || (skipBridges && samp.isBridge)) continue;
        const rowStart = vCount;

        for (let c = 0; c < roadUCols.length; c++) {
          const uNorm = roadUCols[c];
          const u = uNorm * samp.halfWidth * uScale;
          const wx = samp.x + samp.rx * u;
          const wz = samp.z + samp.rz * u;
          const wy = samp.y + samp.bank * u + yBias;
          positions.push(wx, wy, wz);
          uvs.push(uNorm * 0.5 + 0.5, samp.s * 0.14);
          normals.push(0, 1, 0);
          vCount++;
        }

        const prevSkipped = i === startIdx || samples[i - 1].isGap || (skipBridges && samples[i - 1].isBridge);
        if (!prevSkipped) {
          const prevRow = rowStart - roadUCols.length;
          for (let c = 0; c < roadUCols.length - 1; c++) {
            const a = prevRow + c;
            const b = prevRow + c + 1;
            const d = rowStart + c;
            const e = rowStart + c + 1;
            indices.push(a, b, d, b, e, d);
          }
        }
      }

      if (indices.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    const primaryMaps = getSurfaceMaterials(cfg.surfacePrimary, 1, 1);
    const primaryMat = new THREE.MeshStandardMaterial({
      map: primaryMaps.map,
      bumpMap: primaryMaps.bumpMap,
      bumpScale: 0.075,
      roughness: cfg.surfacePrimary === 'snow' ? 0.48 : 0.88,
      metalness: 0.04
    });
    this._buildRibbonSegment(0, samples.length - 1, primaryMat, 1.0, 0, true);

    if (this.data.iceZones.length > 0) {
      const iceType = cfg.id === 'bamboo_valley' ? 'moss' : 'ice';
      const iceMaps = getSurfaceMaterials(iceType, 1, 1);
      const iceMat = new THREE.MeshStandardMaterial({
        map: iceMaps.map,
        bumpMap: iceMaps.bumpMap,
        bumpScale: 0.03,
        roughness: 0.12,
        metalness: 0.35
      });
      for (const iz of this.data.iceZones) {
        const i0 = Math.max(0, Math.floor(iz.start / ds));
        const i1 = Math.min(samples.length - 1, Math.ceil(iz.end / ds));
        this._buildRibbonSegment(i0, i1, iceMat, 0.94, 0.025);
      }
    }

    if (this.data.mudZones.length > 0) {
      const mudMaps = getSurfaceMaterials('mud', 1, 1);
      const mudMat = new THREE.MeshStandardMaterial({
        map: mudMaps.map,
        bumpMap: mudMaps.bumpMap,
        bumpScale: 0.06,
        roughness: 0.32,
        metalness: 0.15
      });
      for (const mz of this.data.mudZones) {
        const i0 = Math.max(0, Math.floor(mz.start / ds));
        const i1 = Math.min(samples.length - 1, Math.ceil(mz.end / ds));
        this._buildRibbonSegment(i0, i1, mudMat, 0.94, 0.022);
      }
    }

    const woodMaps = getSurfaceMaterials('wood', 1, 1);
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodMaps.map,
      bumpMap: woodMaps.bumpMap,
      bumpScale: 0.06,
      roughness: 0.7
    });
    for (const r of this.data.ramps) {
      const i0 = Math.max(0, Math.floor(r.start / ds));
      const i1 = Math.min(samples.length - 1, Math.ceil(r.peak / ds));
      this._buildRibbonSegment(i0, i1, woodMat, 0.85, 0.035);
    }

    if (this.data.bridgeZones && this.data.bridgeZones.length > 0) {
      for (const br of this.data.bridgeZones) {
        const i0 = Math.max(0, Math.floor(br.start / ds));
        const i1 = Math.min(samples.length - 1, Math.ceil(br.end / ds));
        this._buildRibbonSegment(i0, i1, woodMat, 1.0, 0.015);
      }
    }

    // Realistic HD Textured Mountain Slopes
    const terrainMaps = getSurfaceMaterials(
      cfg.surfacePrimary === 'dirt' || cfg.surfacePrimary === 'mud' ? 'rock' : cfg.surfacePrimary,
      1,
      1
    );
    const terrainMat = new THREE.MeshStandardMaterial({
      map: terrainMaps.map,
      bumpMap: terrainMaps.bumpMap,
      bumpScale: 0.14,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.03
    });

    const buildTerrainSide = (sideSign) => {
      const offsets = [0.0, 1.4, 4.5, 11.0, 22.0, 42.0];
      const positions = [];
      const uvs = [];
      const colors = [];
      const indices = [];

      const cRoadEdge = new THREE.Color(theme.shoulderColor).lerp(new THREE.Color(0xffffff), 0.12);
      const cShoulder = new THREE.Color(theme.shoulderColor);
      const cCliff = new THREE.Color(theme.cliffColor);
      const cEdge = new THREE.Color(theme.cliffColor).multiplyScalar(0.84);

      for (let i = 0; i < samples.length; i++) {
        const samp = samples[i];
        const baseY = samp.isGap || samp.isBridge ? samp.baseY - 14 : samp.y;

        for (let k = 0; k < offsets.length; k++) {
          const extra = offsets[k];
          const u = sideSign * (samp.halfWidth + extra - 0.18);
          const wx = samp.x + samp.rx * u;
          const wz = samp.z + samp.rz * u;
          const bankY =
            samp.isGap || samp.isBridge
              ? 0
              : samp.bank * Math.sign(u) * Math.min(samp.halfWidth, Math.abs(u));
          const outerY = getOuterSlopeOffset(cfg.id, samp.s, u, samp.halfWidth);
          const noise = k >= 2 ? Math.max(0, Math.sin(samp.s * 0.19 + k * 1.7 + sideSign)) * (k * 0.25) : 0;
          const wy = baseY + bankY + outerY + noise - (k === 0 ? 0.04 : 0.02);

          positions.push(wx, wy, wz);
          uvs.push(extra * 0.16, samp.s * 0.09);
          const col = k === 0 ? cRoadEdge : k === 1 ? cShoulder : k <= 3 ? cCliff : cEdge;
          colors.push(col.r, col.g, col.b);
        }

        if (i > 0) {
          const row = i * offsets.length;
          const prev = (i - 1) * offsets.length;
          for (let k = 0; k < offsets.length - 1; k++) {
            const a = prev + k;
            const b = prev + k + 1;
            const d = row + k;
            const e = row + k + 1;
            if (sideSign > 0) indices.push(a, b, d, b, e, d);
            else indices.push(a, d, b, b, d, e);
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, terrainMat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    buildTerrainSide(-1);
    buildTerrainSide(1);
  }

  _buildStartGateHouse() {
    // Spline-exact timber start launch platform (zero tire clipping on tilted curved ramps!)
    const woodMaps = getSurfaceMaterials('wood', 2, 1);
    const deckMat = new THREE.MeshStandardMaterial({
      map: woodMaps.map,
      bumpMap: woodMaps.bumpMap,
      bumpScale: 0.05,
      roughness: 0.72
    });
    this._buildRibbonSegment(0, 9, deckMat, 0.96, 0.008);

    const startCenter = this.sampleSurface(10, 0);
    const gatePos = this.sampleSurface(14.5, 0);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });
    const railOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const bannerMat = new THREE.MeshBasicMaterial({
      map: createBannerTexture('EXTREME DOWNHILL · START GATE', '#ea580c', '#ffffff')
    });

    const deckWidth = startCenter.halfWidth * 1.92;
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let s = 2; s <= 16; s += 2) {
      const c = this.sampleSurface(s, 0);
      for (const side of [-1, 1]) {
        const edge = this.sampleSurface(s, side * (c.halfWidth * 0.94));
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 1.9), railOrangeMat);
        post.position.set(edge.x, edge.y + 0.48, edge.z);
        post.rotation.order = 'YXZ';
        post.rotation.y = -edge.heading;
        post.rotation.x = edge.slopeAngle;
        this.group.add(post);
      }
      if (s <= 13) {
        for (let lane = -1; lane <= 1; lane++) {
          const lp = this.sampleSurface(s, lane * (deckWidth * 0.24));
          const div = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 1.95), lineMat);
          div.position.set(lp.x, lp.y + 0.012, lp.z);
          div.rotation.order = 'YXZ';
          div.rotation.y = -lp.heading;
          div.rotation.x = lp.slopeAngle;
          this.group.add(div);
        }
      }
    }

    const backPos = this.sampleSurface(1.2, 0);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(deckWidth, 2.2, 0.4), steelMat);
    backWall.position.set(backPos.x, backPos.y + 1.0, backPos.z);
    backWall.rotation.y = -backPos.heading;
    this.group.add(backWall);

    const gantry = new THREE.Group();
    gantry.position.set(gatePos.x, gatePos.y + 0.05, gatePos.z);
    gantry.rotation.y = -gatePos.heading;

    const span = gatePos.halfWidth * 2.04;
    const lPost = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.6, 0.5), steelMat);
    lPost.position.set(-span * 0.5, 2.2, 0);
    const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.6, 0.5), steelMat);
    rPost.position.set(span * 0.5, 2.2, 0);
    const topBanner = new THREE.Mesh(new THREE.BoxGeometry(span + 0.7, 1.2, 0.48), bannerMat);
    topBanner.position.set(0, 4.15, 0);
    gantry.add(lPost, rPost, topBanner);

    this.startLights = [];
    const lightColors = [0xef4444, 0xf59e0b, 0x22c55e];
    for (let i = 0; i < 3; i++) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.3), steelMat);
      housing.position.set((i - 1) * 0.52, 3.25, 0.15);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: lightColors[i],
        emissive: lightColors[i],
        emissiveIntensity: i === 0 ? 2.4 : 0.15
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bulbMat);
      bulb.position.set((i - 1) * 0.52, 3.25, 0.30);
      this.startLights.push(bulbMat);
      gantry.add(housing, bulb);
    }

    this.startGatePivot = new THREE.Group();
    this.startGatePivot.position.set(0, 0.04, 0);
    const barMat = new THREE.MeshStandardMaterial({
      map: getSurfaceTexture('chevron', 4, 1),
      roughness: 0.4
    });
    const gateBar = new THREE.Mesh(new THREE.BoxGeometry(span - 0.6, 0.56, 0.14), barMat);
    gateBar.position.set(0, 0.30, 0);
    this.startGatePivot.add(gateBar);
    gantry.add(this.startGatePivot);

    this.group.add(gantry);
  }

  setStartGateState(countdownRemaining, openProgress) {
    if (this.startGatePivot) {
      this.startGatePivot.rotation.x = -Math.min(1, Math.max(0, openProgress)) * (Math.PI * 0.48);
    }
    if (this.startLights.length === 3) {
      if (openProgress > 0.05) {
        this.startLights[0].emissiveIntensity = 0.1;
        this.startLights[1].emissiveIntensity = 0.1;
        this.startLights[2].emissiveIntensity = 3.0;
      } else if (countdownRemaining <= 1.1) {
        this.startLights[0].emissiveIntensity = 0.3;
        this.startLights[1].emissiveIntensity = 2.8;
        this.startLights[2].emissiveIntensity = 0.1;
      } else {
        this.startLights[0].emissiveIntensity = 2.6;
        this.startLights[1].emissiveIntensity = 0.1;
        this.startLights[2].emissiveIntensity = 0.1;
      }
    }
  }

  _buildFinishStadium() {
    // Wide World Cup Finish Stadium Plaza (s = cfg.length - 16 .. cfg.length + 48)!
    const finishLen = this.cfg.length;
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.35 });
    const tentMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25 });

    // Crowd barrier fences flanking the wide 22m stadium arena
    let toggle = 0;
    for (let s = finishLen - 20; s <= finishLen + 44; s += 4) {
      const c = this.sampleSurface(s, 0);
      toggle++;
      for (const side of [-1, 1]) {
        const edge = this.sampleSurface(s, side * (c.halfWidth - 0.35));
        const barrier = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 1.05, 3.8),
          toggle % 2 === 0 ? redMat : whiteMat
        );
        barrier.position.set(edge.x, edge.y + 0.52, edge.z);
        barrier.rotation.order = 'YXZ';
        barrier.rotation.y = -edge.heading;
        barrier.rotation.x = edge.slopeAngle;
        this.group.add(barrier);
      }
    }

    // Spectator Paddock Tents & Flags on left/right wings after Finish Line
    [finishLen + 14, finishLen + 28].forEach((ts) => {
      const c = this.sampleSurface(ts, 0);
      for (const side of [-1, 1]) {
        const pt = this.sampleSurface(ts, side * (c.halfWidth - 2.4));
        const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 4), side < 0 ? tentMat : redMat);
        canopy.position.set(pt.x, pt.y + 2.9, pt.z);
        canopy.rotation.y = -pt.heading + Math.PI / 4;
        const base = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.2, 3.5), whiteMat);
        base.position.set(pt.x, pt.y + 1.1, pt.z);
        base.rotation.y = -pt.heading;
        this.group.add(base, canopy);
      }
    });

    // Winner Podium Platform at end of Finish Arena (s = finishLen + 38)
    const podSurf = this.sampleSurface(finishLen + 38, 0);
    const podGroup = new THREE.Group();
    podGroup.position.set(podSurf.x, podSurf.y, podSurf.z);
    podGroup.rotation.y = -podSurf.heading;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.8), goldMat);
    p1.position.set(0, 0.55, 0);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.75, 1.8), whiteMat);
    p2.position.set(-2.3, 0.37, 0);
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 1.8), steelMat);
    p3.position.set(2.3, 0.25, 0);
    podGroup.add(p1, p2, p3);
    this.group.add(podGroup);
  }

  _buildRampsBridgesAndMarkers() {
    const chevronMat = new THREE.MeshStandardMaterial({
      map: getSurfaceTexture('chevron', 1, 2),
      roughness: 0.6
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const railWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });

    for (const r of this.data.ramps) {
      const lip = this.sampleSurface(r.peak, 0);
      for (const side of [-1, 1]) {
        const edge = this.sampleSurface(r.peak - 1.5, side * (lip.halfWidth * 0.88));
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 6), postMat);
        pole.position.set(edge.x, edge.y + 0.75, edge.z);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.55), chevronMat);
        flag.position.set(edge.x, edge.y + 1.25, edge.z);
        flag.rotation.y = -edge.heading;
        this.group.add(pole, flag);
      }

      if (r.isGap) {
        const lipEnd = this.sampleSurface(r.peak, 0);
        const landStart = this.sampleSurface(r.gapEnd, 0);
        const wallMat = new THREE.MeshStandardMaterial({ color: this.cfg.theme.cliffColor, roughness: 0.95 });
        const makeCliffFace = (surf) => {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(surf.halfWidth * 2.1, 18, 2.0), wallMat);
          wall.position.set(surf.x, surf.y - 9.0, surf.z);
          wall.rotation.y = -surf.heading;
          this.group.add(wall);
        };
        makeCliffFace(lipEnd);
        makeCliffFace(landStart);
      }
    }

    if (this.data.bridgeZones) {
      const riverMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.12, metalness: 0.55 });
      for (const br of this.data.bridgeZones) {
        for (let s = br.start; s <= br.end; s += 5) {
          const c = this.sampleSurface(s, 0);
          for (const side of [-1, 1]) {
            const p = this.sampleSurface(s, side * (c.halfWidth - 0.15));
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), railWoodMat);
            post.position.set(p.x, p.y + 0.45, p.z);
            this.group.add(post);
          }
        }
        if (this.cfg.id === 'bamboo_valley') {
          const mid = this.sampleSurface((br.start + br.end) * 0.5, 0);
          const water = new THREE.Mesh(new THREE.PlaneGeometry(52, br.end - br.start + 10), riverMat);
          water.rotation.order = 'YXZ';
          water.rotation.y = -mid.heading;
          water.rotation.x = -Math.PI / 2;
          water.position.set(mid.x, mid.centerY - 9, mid.z);
          this.group.add(water);
        }
      }
    }

    const flagMat = new THREE.MeshStandardMaterial({ color: this.cfg.theme.accentHex, roughness: 0.5 });
    for (let s = 40; s < this.cfg.length - 40; s += 26) {
      const c = this.sampleSurface(s, 0);
      if (c.isGap || c.isBridge || Math.abs(c.bank) < 0.08) continue;
      const outerSide = c.bank > 0 ? 1 : -1;
      const p = this.sampleSurface(s, outerSide * (c.halfWidth + 0.35));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 5), postMat);
      pole.position.set(p.x, p.y + 0.65, p.z);
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.45), flagMat);
      banner.position.set(p.x, p.y + 1.15, p.z);
      banner.rotation.y = -p.heading;
      this.group.add(pole, banner);
    }
  }

  _buildObstacles() {
    const theme = this.cfg.theme;
    const rockMaps = getSurfaceMaterials('rock', 1, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      color: theme.rockColor,
      map: rockMaps.map,
      bumpMap: rockMaps.bumpMap,
      bumpScale: 0.09,
      roughness: 0.86
    });
    const barkMaps = getSurfaceMaterials('bark', 1, 2);
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkMaps.map,
      bumpMap: barkMaps.bumpMap,
      bumpScale: 0.06,
      roughness: 0.9
    });
    // Glossy realistic sky-reflective water puddle + dark wet shore rim!
    const puddleMat = new THREE.MeshStandardMaterial({
      color: 0x164e63,
      roughness: 0.04,
      metalness: 0.88,
      envMapIntensity: 1.7,
      transparent: true,
      opacity: 0.86
    });
    const puddleRimMat = new THREE.MeshStandardMaterial({
      color: 0x292018,
      roughness: 0.35,
      metalness: 0.25
    });
    const moundMat = new THREE.MeshStandardMaterial({
      map: getSurfaceTexture(this.cfg.surfacePrimary, 1, 1),
      roughness: 0.88
    });
    const lavaMat = new THREE.MeshStandardMaterial({
      map: getSurfaceTexture('lava', 2, 1),
      emissive: 0xff4d00,
      emissiveIntensity: 1.9,
      roughness: 0.3
    });
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.82 });
    const snowBankMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const slalomRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    const slalomBlueMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });

    const craggyRockGeo = getCraggyRockGeometry();

    for (const obs of this.data.obstacles) {
      const surf = this.sampleSurface(obs.s, obs.u);
      if (surf.isGap || surf.isBridge) continue;

      if (obs.type === 'rock') {
        const rock = new THREE.Mesh(craggyRockGeo, rockMat);
        rock.scale.set(obs.radius * 1.15, obs.height * 0.85, obs.radius);
        rock.position.set(surf.x, surf.y + obs.height * 0.34, surf.z);
        rock.rotation.set(obs.s * 0.2, obs.u * 1.3, 0.2);
        rock.castShadow = this.quality !== 'low';
        rock.receiveShadow = true;
        this.group.add(rock);
      } else if (obs.type === 'log' || obs.type === 'root' || obs.type === 'rock_ridge') {
        const len = (obs.halfLen || 1.3) * 2;
        const geo = new THREE.CylinderGeometry(obs.radius, obs.radius * 1.08, len, 10);
        geo.rotateZ(Math.PI / 2);
        const mesh = new THREE.Mesh(geo, obs.type === 'rock_ridge' ? rockMat : barkMat);
        mesh.position.set(surf.x, surf.y + obs.radius * 0.55, surf.z);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = -surf.heading + (obs.type === 'root' ? 0.22 : 0);
        mesh.castShadow = this.quality !== 'low';
        mesh.receiveShadow = true;
        this.group.add(mesh);
      } else if (obs.type === 'lava_crack') {
        const len = (obs.halfLen || 2.0) * 2;
        const crack = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 1.35), lavaMat);
        crack.position.set(surf.x, surf.y + 0.04, surf.z);
        crack.rotation.order = 'YXZ';
        crack.rotation.y = -surf.heading;
        crack.rotation.x = surf.slopeAngle;
        this.group.add(crack);
      } else if (obs.type === 'slalom_gate') {
        const g = new THREE.Group();
        g.position.set(surf.x, surf.y, surf.z);
        g.rotation.y = -surf.heading;
        const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), slalomRedMat);
        p1.position.set(-1.1, 1.1, 0);
        const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), slalomBlueMat);
        p2.position.set(1.1, 1.1, 0);
        const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, 0.05), slalomRedMat);
        f1.position.set(-0.9, 1.9, 0);
        const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, 0.05), slalomBlueMat);
        f2.position.set(0.9, 1.9, 0);
        g.add(p1, p2, f1, f2);
        this.group.add(g);
      } else if (obs.type === 'cactus') {
        const cg = new THREE.Group();
        cg.position.set(surf.x, surf.y - 0.1, surf.z);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.9, 8), cactusMat);
        trunk.position.y = 0.95;
        const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.75, 7), cactusMat);
        armL.position.set(-0.28, 1.15, 0);
        armL.rotation.z = 0.55;
        const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.65, 7), cactusMat);
        armR.position.set(0.28, 1.0, 0);
        armR.rotation.z = -0.55;
        cg.add(trunk, armL, armR);
        cg.castShadow = this.quality !== 'low';
        this.group.add(cg);
      } else if (obs.type === 'snowbank') {
        const sb = new THREE.Mesh(
          new THREE.SphereGeometry(obs.radius, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
          snowBankMat
        );
        sb.scale.set(1.2, 0.48, 1.1);
        sb.position.set(surf.x, surf.y - 0.05, surf.z);
        this.group.add(sb);
      } else if (obs.type === 'puddle') {
        // Properly YXZ-aligned water puddle + wet mud rim so ZERO edge clipping on curves!
        const pg = new THREE.Group();
        pg.position.set(surf.x, surf.y + 0.012, surf.z);
        pg.rotation.order = 'YXZ';
        pg.rotation.y = -surf.heading;
        pg.rotation.x = surf.slopeAngle;
        pg.rotation.z = surf.bank;

        const rim = new THREE.Mesh(new THREE.CircleGeometry(obs.radius * 1.14, 20), puddleRimMat);
        rim.rotation.x = -Math.PI / 2;
        rim.scale.set(1.15, 0.85, 1.0);

        const water = new THREE.Mesh(new THREE.CircleGeometry(obs.radius, 20), puddleMat);
        water.rotation.x = -Math.PI / 2;
        water.position.y = 0.008;
        water.scale.set(1.12, 0.82, 1.0);

        pg.add(rim, water);
        this.group.add(pg);
      } else if (obs.type === 'mound') {
        const mound = new THREE.Mesh(
          new THREE.SphereGeometry(obs.radius, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
          moundMat
        );
        mound.scale.set(1.2, obs.height / obs.radius, 1.4);
        mound.position.set(surf.x, surf.y - 0.04, surf.z);
        mound.rotation.y = -surf.heading;
        mound.receiveShadow = true;
        this.group.add(mound);
      }
    }
  }

  _buildScenery() {
    const cfg = this.cfg;
    const step = this.quality === 'low' ? 14 : this.quality === 'medium' ? 8.5 : 5.8;
    const treeTransforms = [];
    const boulderTransforms = [];
    const grassTransforms = [];
    const dummy = new THREE.Object3D();

    for (let s = 18; s < cfg.length + 30; s += step) {
      const center = this.sampleSurface(s, 0);
      if (center.isGap) continue;

      for (const side of [-1, 1]) {
        const hash = Math.abs(Math.sin(s * 12.9898 + side * 78.233) * 43758.5453) % 1;
        const uDist = center.halfWidth + 3.2 + hash * 18.0;
        const pt = this.sampleSurface(s, side * uDist);
        const scale = 0.8 + hash * 0.75;

        if (this.quality !== 'low' && hash > 0.22 && s < cfg.length - 10) {
          const gPt = this.sampleSurface(s + 1.1, side * (center.halfWidth + 0.5 + hash * 2.2));
          dummy.position.set(gPt.x, gPt.y - 0.03, gPt.z);
          dummy.rotation.set(0, hash * 6.28, 0);
          dummy.scale.set(0.7 + hash * 0.5, 0.7 + hash * 0.65, 0.7 + hash * 0.5);
          dummy.updateMatrix();
          grassTransforms.push(dummy.matrix.clone());
        }

        if (cfg.id === 'desert_canyon' || cfg.id === 'extreme_rocky' || cfg.id === 'volcano_ridge') {
          if (hash < 0.68 || cfg.id !== 'desert_canyon') {
            dummy.position.set(pt.x, pt.y - scale * 0.2, pt.z);
            dummy.rotation.set(hash * 2, hash * 6.28, 0);
            dummy.scale.set(scale * 1.65, scale * (cfg.id === 'desert_canyon' ? 2.5 : 2.1), scale * 1.65);
            dummy.updateMatrix();
            boulderTransforms.push(dummy.matrix.clone());
          } else {
            dummy.position.set(pt.x, pt.y - 0.15, pt.z);
            dummy.rotation.set(0, hash * 6.28, 0);
            dummy.scale.set(scale * 0.95, scale * 1.15, scale * 0.95);
            dummy.updateMatrix();
            treeTransforms.push(dummy.matrix.clone());
          }
        } else {
          if (hash > 0.16) {
            dummy.position.set(pt.x, pt.y - 0.35, pt.z);
            dummy.rotation.set(0, hash * 6.28, 0);
            const hMult = cfg.id === 'dark_forest' || cfg.id === 'bamboo_valley' ? 1.65 : 1.15;
            dummy.scale.set(scale, scale * hMult, scale);
            dummy.updateMatrix();
            treeTransforms.push(dummy.matrix.clone());
          } else {
            dummy.position.set(pt.x, pt.y - scale * 0.2, pt.z);
            dummy.rotation.set(hash * 2, hash * 4, 0);
            dummy.scale.set(scale * 1.35, scale * 1.25, scale * 1.25);
            dummy.updateMatrix();
            boulderTransforms.push(dummy.matrix.clone());
          }
        }
      }
    }

    if (boulderTransforms.length > 0) {
      const rockMaps = getSurfaceMaterials('rock', 1, 1);
      const geo = getCraggyRockGeometry();
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.theme.rockColor,
        map: rockMaps.map,
        bumpMap: rockMaps.bumpMap,
        bumpScale: 0.10,
        roughness: 0.88
      });
      const inst = new THREE.InstancedMesh(geo, mat, boulderTransforms.length);
      boulderTransforms.forEach((m, idx) => inst.setMatrixAt(idx, m));
      inst.castShadow = this.quality === 'high';
      inst.receiveShadow = true;
      this.group.add(inst);
    }

    // HD Alpha-Cutout Crossed Grass Blade Tufts with Wind Sway!
    if (grassTransforms.length > 0 && cfg.id !== 'volcano_ridge') {
      const grassCol =
        cfg.id === 'desert_canyon'
          ? '#828a42'
          : cfg.id === 'snow_mountain'
          ? '#9db8be'
          : cfg.id === 'extreme_rocky'
          ? '#5c584e'
          : '#3a7026';
      const grassTex = getGrassTuftTexture(grassCol);

      // Build crossed two-plane grass geometry
      const p1 = new THREE.PlaneGeometry(0.95, 0.72);
      p1.translate(0, 0.36, 0);
      const p2 = p1.clone().rotateY(Math.PI / 2);

      const grassMat = applyWindSway(
        new THREE.MeshStandardMaterial({
          map: grassTex,
          alphaTest: 0.42,
          side: THREE.DoubleSide,
          roughness: 0.85
        }),
        0.04,
        0.52,
        true
      );
      const gInst1 = new THREE.InstancedMesh(p1, grassMat, grassTransforms.length);
      const gInst2 = new THREE.InstancedMesh(p2, grassMat, grassTransforms.length);
      grassTransforms.forEach((m, idx) => {
        gInst1.setMatrixAt(idx, m);
        gInst2.setMatrixAt(idx, m);
      });
      this.group.add(gInst1, gInst2);
    }

    if (treeTransforms.length > 0) {
      if (cfg.id === 'desert_canyon') {
        const cactusGeo = new THREE.CylinderGeometry(0.28, 0.34, 4.4, 10);
        cactusGeo.translate(0, 2.2, 0);
        const cactusMat = applyWindSway(
          new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.85 }),
          1.2,
          0.14,
          true
        );
        const inst = new THREE.InstancedMesh(cactusGeo, cactusMat, treeTransforms.length);
        treeTransforms.forEach((m, idx) => inst.setMatrixAt(idx, m));
        this.group.add(inst);
      } else if (cfg.id === 'bamboo_valley') {
        const stalkGeo = new THREE.CylinderGeometry(0.14, 0.19, 8.8, 8);
        stalkGeo.translate(0, 4.4, 0);
        const stalkMat = applyWindSway(
          new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.62 }),
          0.8,
          0.42,
          true
        );
        const stalkInst = new THREE.InstancedMesh(stalkGeo, stalkMat, treeTransforms.length);

        const pineMaps = getPineNeedleMaterials('#166534');
        const tuftGeo = new THREE.ConeGeometry(1.3, 2.6, 10);
        tuftGeo.translate(0, 8.4, 0);
        const tuftMat = applyWindSway(
          new THREE.MeshStandardMaterial({
            map: pineMaps.map,
            bumpMap: pineMaps.bumpMap,
            bumpScale: 0.08,
            roughness: 0.82
          }),
          0.8,
          0.42,
          true
        );
        const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, treeTransforms.length);

        treeTransforms.forEach((m, idx) => {
          stalkInst.setMatrixAt(idx, m);
          tuftInst.setMatrixAt(idx, m);
        });
        this.group.add(stalkInst, tuftInst);
      } else {
        // HD Multi-Tier Pine Trees with real bark + pine-needle texture & bump maps!
        const barkMaps = getSurfaceMaterials('bark', 1, 2);
        const trunkGeo = new THREE.CylinderGeometry(0.20, 0.38, 4.0, 8);
        trunkGeo.translate(0, 2.0, 0);
        const trunkMat = applyWindSway(
          new THREE.MeshStandardMaterial({
            map: barkMaps.map,
            bumpMap: barkMaps.bumpMap,
            bumpScale: 0.06,
            roughness: 0.94
          }),
          1.2,
          0.18,
          true
        );
        const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeTransforms.length);

        const crownHex =
          cfg.id === 'snow_mountain'
            ? '#7fa39c'
            : cfg.id === 'dark_forest'
            ? '#13281b'
            : cfg.id === 'redwood_park'
            ? '#194520'
            : '#1d4d23';
        const pineMaps = getPineNeedleMaterials(crownHex);
        const crownMat = applyWindSway(
          new THREE.MeshStandardMaterial({
            map: pineMaps.map,
            bumpMap: pineMaps.bumpMap,
            bumpScale: 0.09,
            roughness: 0.86
          }),
          1.2,
          0.26,
          true
        );

        const tier1Geo = new THREE.ConeGeometry(2.5, 3.6, 12);
        tier1Geo.translate(0, 3.5, 0);
        const tier1 = new THREE.InstancedMesh(tier1Geo, crownMat, treeTransforms.length);

        const tier2Geo = new THREE.ConeGeometry(2.0, 3.4, 12);
        tier2Geo.translate(0, 5.2, 0);
        const tier2 = new THREE.InstancedMesh(tier2Geo, crownMat, treeTransforms.length);

        const tier3Geo = new THREE.ConeGeometry(1.4, 3.1, 12);
        tier3Geo.translate(0, 6.8, 0);
        const tier3 = new THREE.InstancedMesh(tier3Geo, crownMat, treeTransforms.length);

        treeTransforms.forEach((m, idx) => {
          trunkInst.setMatrixAt(idx, m);
          tier1.setMatrixAt(idx, m);
          tier2.setMatrixAt(idx, m);
          tier3.setMatrixAt(idx, m);
        });
        tier1.castShadow = this.quality !== 'low';
        this.group.add(trunkInst, tier1, tier2, tier3);

        if (cfg.id === 'snow_mountain') {
          const snowMaps = getSurfaceMaterials('snow', 2, 1);
          const capGeo = new THREE.ConeGeometry(1.25, 2.5, 12);
          capGeo.translate(0, 7.6, 0);
          const capMat = applyWindSway(
            new THREE.MeshStandardMaterial({
              map: snowMaps.map,
              bumpMap: snowMaps.bumpMap,
              bumpScale: 0.04,
              roughness: 0.55
            }),
            1.2,
            0.26,
            true
          );
          const capInst = new THREE.InstancedMesh(capGeo, capMat, treeTransforms.length);
          treeTransforms.forEach((m, idx) => capInst.setMatrixAt(idx, m));
          this.group.add(capInst);
        }
      }
    }

    if (cfg.id === 'dark_forest' && this.quality !== 'low') {
      const beamGeo = new THREE.ConeGeometry(3.2, 26, 10, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x99f6e4,
        transparent: true,
        opacity: 0.065,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      for (let s = 90; s < cfg.length - 80; s += 110) {
        const pt = this.sampleSurface(s, 0);
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(pt.x, pt.y + 11, pt.z);
        beam.rotation.z = 0.28;
        this.group.add(beam);
      }
    }
  }

  _buildGatesAndCheckpoints() {
    const buildArch = (sPos, bannerTex, pillarColor = 0xf97316, isFinish = false) => {
      const surf = this.sampleSurface(sPos, 0);
      const g = new THREE.Group();
      g.position.set(surf.x, surf.y, surf.z);
      g.rotation.y = -surf.heading;

      const span = surf.halfWidth * 1.98;
      const height = isFinish ? 5.6 : 4.2;
      const pillarMat = new THREE.MeshStandardMaterial({ color: pillarColor, roughness: 0.38, metalness: 0.4 });
      const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex });

      const lPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, height, 0.55), pillarMat);
      lPillar.position.set(-span * 0.5, height * 0.5 - 0.2, 0);
      const rPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, height, 0.55), pillarMat);
      rPillar.position.set(span * 0.5, height * 0.5 - 0.2, 0);

      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(span + 0.8, isFinish ? 1.45 : 1.15, 0.48), bannerMat);
      crossbar.position.set(0, height - 0.45, 0);
      g.add(lPillar, rPillar, crossbar);

      if (isFinish) {
        const checkMat = new THREE.MeshBasicMaterial({ map: getSurfaceTexture('checkered', 8, 1) });
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(surf.halfWidth * 1.96, 2.2), checkMat);
        strip.rotation.x = -Math.PI / 2;
        strip.position.y = 0.04;
        g.add(strip);
      }

      this.group.add(g);
      return { group: g, lPillar, rPillar };
    };

    this.checkpointGroups = [];
    this.cfg.checkpoints.forEach((cpS, idx) => {
      const arch = buildArch(
        cpS,
        createBannerTexture(`CHECKPOINT ${idx + 1}`, '#0284c7', '#ffffff'),
        0x0ea5e9,
        false
      );
      this.checkpointGroups.push({ s: cpS, passed: false, ...arch });
    });

    buildArch(
      this.cfg.length,
      createBannerTexture('EXTREME DOWNHILL · FINISH', '#16a34a', '#ffffff'),
      0xfacc15,
      true
    );
  }

  _buildDistantMountains() {
    const startSurf = this.sampleSurface(0, 0);
    const endSurf = this.sampleSurface(this.cfg.length, 0);
    const midX = (startSurf.x + endSurf.x) * 0.5;
    const midZ = (startSurf.z + endSurf.z) * 0.5;
    const baseColor = new THREE.Color(this.cfg.theme.cliffColor).lerp(
      new THREE.Color(this.cfg.theme.fogColor),
      0.35
    );
    const rockMaps = getSurfaceMaterials('rock', 3, 2);
    const mat = new THREE.MeshStandardMaterial({
      color: baseColor,
      map: rockMaps.map,
      bumpMap: rockMaps.bumpMap,
      bumpScale: 0.14,
      roughness: 0.92
    });

    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const dist = 280 + (i % 3) * 95;
      const h = 120 + (i % 4) * 52;
      const r = 90 + (i % 3) * 35;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), mat);
      peak.position.set(midX + Math.cos(angle) * dist, endSurf.y - 45 + h * 0.42, midZ + Math.sin(angle) * dist);
      this.group.add(peak);
    }
  }

  markCheckpointPassed(index) {
    const cp = this.checkpointGroups[index];
    if (!cp || cp.passed) return;
    cp.passed = true;
    const green = new THREE.Color(0x22c55e);
    cp.lPillar.material = cp.lPillar.material.clone();
    cp.lPillar.material.color.copy(green);
    cp.rPillar.material = cp.rPillar.material.clone();
    cp.rPillar.material.color.copy(green);
  }
}

export function buildMenuStage() {
  const group = new THREE.Group();

  const platformGeo = new THREE.CylinderGeometry(5.5, 8.2, 1.4, 32);
  const rockMaps = getSurfaceMaterials('rock', 3, 3);
  const platformMat = new THREE.MeshStandardMaterial({
    map: rockMaps.map,
    bumpMap: rockMaps.bumpMap,
    bumpScale: 0.06,
    roughness: 0.84
  });
  const platform = new THREE.Mesh(platformGeo, platformMat);
  platform.position.y = -0.7;
  platform.receiveShadow = true;
  group.add(platform);

  const dirtMaps = getSurfaceMaterials('dirt', 1, 4);
  const trail = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 24),
    new THREE.MeshStandardMaterial({
      map: dirtMaps.map,
      bumpMap: dirtMaps.bumpMap,
      bumpScale: 0.05,
      roughness: 0.88
    })
  );
  trail.rotation.x = -Math.PI / 2 + 0.14;
  trail.position.set(0, -1.6, -13);
  trail.receiveShadow = true;
  group.add(trail);

  const peakMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    map: rockMaps.map,
    bumpMap: rockMaps.bumpMap,
    bumpScale: 0.12,
    roughness: 0.9
  });
  const snowMaps = getSurfaceMaterials('snow', 2, 2);
  const snowMat = new THREE.MeshStandardMaterial({
    map: snowMaps.map,
    bumpMap: snowMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.6
  });
  [
    { x: -38, y: -6, z: -72, r: 28, h: 48 },
    { x: -12, y: -8, z: -85, r: 34, h: 58 },
    { x: 22, y: -7, z: -76, r: 30, h: 52 },
    { x: 48, y: -10, z: -65, r: 26, h: 42 },
    { x: -62, y: -12, z: -55, r: 25, h: 38 }
  ].forEach((p) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 10), peakMat);
    m.position.set(p.x, p.y + p.h * 0.4, p.z);
    group.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.42, p.h * 0.42, 10), snowMat);
    cap.position.set(p.x, p.y + p.h * 0.72, p.z);
    group.add(cap);
  });

  const barkMaps = getSurfaceMaterials('bark', 1, 2);
  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkMaps.map,
    bumpMap: barkMaps.bumpMap,
    bumpScale: 0.05,
    roughness: 0.92
  });
  const pineMaps = getPineNeedleMaterials('#194520');
  const pineMat = applyWindSway(
    new THREE.MeshStandardMaterial({
      map: pineMaps.map,
      bumpMap: pineMaps.bumpMap,
      bumpScale: 0.08,
      roughness: 0.85
    }),
    0.0,
    0.22,
    false
  );
  [
    [-4.6, -0.2, -3.2, 0.9],
    [-5.8, -0.4, -5.0, 1.15],
    [4.8, -0.2, -3.5, 0.95],
    [6.1, -0.5, -5.4, 1.2]
  ].forEach(([tx, ty, tz, s]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.22 * s, 1.8 * s, 8), trunkMat);
    trunk.position.set(tx, ty + 0.9 * s, tz);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.25 * s, 2.2 * s, 12), pineMat);
    c1.position.set(tx, ty + 2.1 * s, tz);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 2.0 * s, 12), pineMat);
    c2.position.set(tx, ty + 3.2 * s, tz);
    group.add(trunk, c1, c2);
  });

  return group;
}
