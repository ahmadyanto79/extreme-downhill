import * as THREE from 'three';

const textureCache = new Map();

export const windUniforms = {
  uTime: { value: 0 }
};

export function applyWindSway(material, baseY = 1.4, swayAmount = 0.22, isInstanced = true) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float windH = max(0.0, position.y - ${baseY.toFixed(2)});
        float windPhase = ${
          isInstanced
            ? 'instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.29'
            : 'position.x * 0.5'
        };
        float sway = sin(uTime * 1.95 + windPhase) * 0.65 + sin(uTime * 3.4 + windPhase * 1.7) * 0.35;
        transformed.x += sway * windH * ${(swayAmount * 0.14).toFixed(4)};
        transformed.z += cos(uTime * 1.55 + windPhase * 0.9) * windH * ${(swayAmount * 0.09).toFixed(4)};`
      );
  };
  material.customProgramCacheKey = () => `wind_${baseY}_${swayAmount}_${isInstanced}`;
  return material;
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy, period) {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  let h = (wx * 374761393 + wy * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function tileableNoise(u, v, freq) {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = hash2D(ix, iy, freq);
  const n10 = hash2D(ix + 1, iy, freq);
  const n01 = hash2D(ix, iy + 1, freq);
  const n11 = hash2D(ix + 1, iy + 1, freq);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmTileable(u, v, baseFreq = 6) {
  return (
    tileableNoise(u, v, baseFreq) * 0.5 +
    tileableNoise(u, v, baseFreq * 2) * 0.28 +
    tileableNoise(u, v, baseFreq * 4) * 0.14 +
    tileableNoise(u, v, baseFreq * 8) * 0.08
  );
}

function clamp255(n) {
  return n < 0 ? 0 : n > 255 ? 255 : n | 0;
}

function createSurfacePair(type) {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const b = makeCanvas(size, size);
  const bctx = b.getContext('2d');

  if (type === 'checkered' || type === 'chevron' || type === 'wood' || type === 'bark' || type === 'lava') {
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    if (type === 'wood') {
      const rand = seededRand(77);
      ctx.fillStyle = '#845428';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 32) {
        const shade = Math.floor((rand() - 0.5) * 20);
        ctx.fillStyle = `rgb(${132 + shade}, ${84 + shade}, ${42 + Math.floor(shade * 0.5)})`;
        ctx.fillRect(0, y, size, 29);
        ctx.fillStyle = 'rgba(42, 20, 8, 0.24)';
        for (let g = 0; g < 6; g++) ctx.fillRect(0, y + 3 + g * 4.5, size, 1.2);
        ctx.fillStyle = '#241106';
        ctx.fillRect(0, y + 29, size, 3);
        bctx.fillStyle = '#b4b4b4';
        bctx.fillRect(0, y, size, 29);
        bctx.fillStyle = '#202020';
        bctx.fillRect(0, y + 29, size, 3);
      }
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, 0, 20, size);
      ctx.fillRect(size - 20, 0, 20, size);
    } else if (type === 'bark') {
      const rand = seededRand(99);
      ctx.fillStyle = '#38251a';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 340; i++) {
        const x = rand() * size;
        const w = 3 + rand() * 8;
        ctx.fillStyle = rand() > 0.45 ? 'rgba(18,10,5,0.52)' : 'rgba(96,68,48,0.32)';
        ctx.fillRect(x, 0, w, size);
        bctx.fillStyle = rand() > 0.45 ? '#3a3a3a' : '#c0c0c0';
        bctx.fillRect(x, 0, w, size);
      }
    } else if (type === 'lava') {
      const rand = seededRand(555);
      ctx.fillStyle = '#3b1106';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 140; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 14 + rand() * 34;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.45, '#f97316');
        g.addColorStop(1, 'rgba(124,45,18,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'checkered') {
      const sq = 64;
      for (let y = 0; y < size; y += sq) {
        for (let x = 0; x < size; x += sq) {
          ctx.fillStyle = ((x / sq) + (y / sq)) % 2 === 0 ? '#0f172a' : '#f8fafc';
          ctx.fillRect(x, y, sq, sq);
        }
      }
    } else if (type === 'chevron') {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#111827';
      for (let i = -size; i < size * 2; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 32, 0);
        ctx.lineTo(i + 32 + size, size);
        ctx.lineTo(i + size, size);
        ctx.closePath();
        ctx.fill();
      }
    }

    return {
      map: finalizeTexture(c, 1, 1, true),
      bumpMap: finalizeTexture(b, 1, 1, false)
    };
  }

  // HD 512x512 FBM organic soil, sand, snow, ice, mud, volcanic & granite rock
  const img = ctx.createImageData(size, size);
  const bumpImg = bctx.createImageData(size, size);
  const d = img.data;
  const bd = bumpImg.data;

  const palettes = {
    sand: { a: [172, 92, 44], b: [226, 148, 88], shoulder: [148, 70, 32] },
    snow: { a: [210, 226, 245], b: [248, 252, 255], shoulder: [230, 240, 250] },
    ice: { a: [118, 196, 238], b: [222, 246, 255], shoulder: [150, 212, 244] },
    moss: { a: [28, 74, 48], b: [76, 138, 92], shoulder: [38, 86, 54] },
    dirt: { a: [96, 58, 32], b: [148, 98, 58], shoulder: [48, 90, 36] },
    mud: { a: [38, 27, 18], b: [72, 52, 36], shoulder: [28, 46, 24] },
    rock: { a: [58, 54, 52], b: [112, 106, 102], shoulder: [46, 43, 41] },
    volcanic: { a: [24, 19, 18], b: [56, 46, 42], shoulder: [19, 16, 15] }
  };

  const pal = palettes[type] || palettes.dirt;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = fbmTileable(u, v, 8);
      const fine = tileableNoise(u, v, 40);

      const rut1 = Math.exp(-Math.pow((u - 0.43) * 18, 2));
      const rut2 = Math.exp(-Math.pow((u - 0.57) * 18, 2));
      const rutFactor = (rut1 + rut2) * 0.55;

      const edgeDist = Math.abs(u - 0.5) * 2;
      const shoulderBlend = Math.max(0, Math.min(1, (edgeDist - 0.62) / 0.34 + (n - 0.5) * 0.28));

      const mix = Math.max(0, Math.min(1, n * 0.70 + fine * 0.30));
      let r = pal.a[0] + (pal.b[0] - pal.a[0]) * mix;
      let g = pal.a[1] + (pal.b[1] - pal.a[1]) * mix;
      let bl = pal.a[2] + (pal.b[2] - pal.a[2]) * mix;

      r *= 1 - rutFactor * 0.16;
      g *= 1 - rutFactor * 0.16;
      bl *= 1 - rutFactor * 0.16;

      r = r + (pal.shoulder[0] - r) * shoulderBlend;
      g = g + (pal.shoulder[1] - g) * shoulderBlend;
      bl = bl + (pal.shoulder[2] - bl) * shoulderBlend;

      if (type === 'sand') {
        const rip = Math.sin(v * Math.PI * 18 + n * 4.5) * 9;
        r += rip;
        g += rip * 0.7;
        bl += rip * 0.4;
      }

      const idx = (y * size + x) * 4;
      d[idx] = clamp255(r);
      d[idx + 1] = clamp255(g);
      d[idx + 2] = clamp255(bl);
      d[idx + 3] = 255;

      const bumpVal = clamp255(110 + (n - 0.5) * 120 + (fine - 0.5) * 85 - rutFactor * 52);
      bd[idx] = bumpVal;
      bd[idx + 1] = bumpVal;
      bd[idx + 2] = bumpVal;
      bd[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bumpImg, 0, 0);

  const rand = seededRand(type.length * 197 + 41);
  if (type === 'dirt' || type === 'rock' || type === 'sand' || type === 'volcanic' || type === 'mud') {
    for (let i = 0; i < 950; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = 1.0 + rand() * 3.0;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(255,245,230,0.14)' : 'rgba(16,10,6,0.28)';
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.35, pr, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = rand() > 0.5 ? '#d4d4d4' : '#3a3a3a';
      bctx.beginPath();
      bctx.arc(px, py, pr, 0, Math.PI * 2);
      bctx.fill();
    }
    if (type === 'volcanic') {
      for (let i = 0; i < 36; i++) {
        ctx.strokeStyle = 'rgba(249,115,22,0.4)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const x0 = rand() * size;
        const y0 = rand() * size;
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + (rand() - 0.5) * 48, y0 + (rand() - 0.5) * 48);
        ctx.stroke();
      }
    }
  } else if (type === 'ice' || type === 'moss') {
    ctx.strokeStyle = type === 'ice' ? 'rgba(255,255,255,0.62)' : 'rgba(200,245,215,0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 42; i++) {
      const x0 = rand() * size;
      const y0 = rand() * size;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + (rand() - 0.5) * 90, y0 + (rand() - 0.5) * 90);
      ctx.stroke();
    }
  }

  return {
    map: finalizeTexture(c, 1, 1, true),
    bumpMap: finalizeTexture(b, 1, 1, false)
  };
}

export function getSurfaceMaterials(type, repeatX = 1, repeatY = 1) {
  const key = `${type}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const pair = createSurfacePair(type);
  pair.map.repeat.set(repeatX, repeatY);
  pair.bumpMap.repeat.set(repeatX, repeatY);
  textureCache.set(key, pair);
  return pair;
}

export function getSurfaceTexture(type, repeatX = 1, repeatY = 1) {
  return getSurfaceMaterials(type, repeatX, repeatY).map;
}

/**
 * High-res pine needle foliage texture + bump map so trees look realistic instead of cartoony cones.
 */
export function getPineNeedleMaterials(baseHex) {
  const key = `pine_${baseHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const b = makeCanvas(size, size);
  const bctx = b.getContext('2d');

  const col = new THREE.Color(baseHex);
  const r0 = Math.round(col.r * 255);
  const g0 = Math.round(col.g * 255);
  const b0 = Math.round(col.b * 255);
  ctx.fillStyle = `rgb(${r0},${g0},${b0})`;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  const rand = seededRand(r0 * 13 + g0 * 7);
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 11;
    const ang = -Math.PI / 2 + (rand() - 0.5) * 1.1;
    const shade = (rand() - 0.48) * 44;
    ctx.strokeStyle = `rgb(${clamp255(r0 + shade)},${clamp255(g0 + shade)},${clamp255(b0 + shade)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    bctx.strokeStyle = rand() > 0.5 ? '#c8c8c8' : '#303030';
    bctx.lineWidth = 1.6;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bctx.stroke();
  }

  const pair = {
    map: finalizeTexture(c, 3, 2, true),
    bumpMap: finalizeTexture(b, 3, 2, false)
  };
  textureCache.set(key, pair);
  return pair;
}

/**
 * Alpha-cutout realistic wild grass tuft texture for crossed grass billboards.
 */
export function getGrassTuftTexture(baseHex = '#4b6b28') {
  const key = `grass_${baseHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const col = new THREE.Color(baseHex);
  const rand = seededRand(404);
  for (let i = 0; i < 42; i++) {
    const bx = 24 + rand() * (size - 48);
    const h = 95 + rand() * 145;
    const lean = (rand() - 0.5) * 65;
    const shade = 0.72 + rand() * 0.45;
    ctx.strokeStyle = `rgb(${clamp255(col.r * 255 * shade)},${clamp255(col.g * 255 * shade)},${clamp255(col.b * 255 * shade)})`;
    ctx.lineWidth = 4 + rand() * 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, size);
    ctx.quadraticCurveTo(bx + lean * 0.35, size - h * 0.55, bx + lean, size - h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * 1024x512 Atmospheric Sky Texture with volumetric sunlit cloud layers.
 */
export function createSkyTexture(skyTop, skyHorizon, fogColor, isDark = false) {
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(0.48, skyHorizon);
  grad.addColorStop(0.85, fogColor);
  grad.addColorStop(1, fogColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft realistic painted cloud bands
  const rand = seededRand(isDark ? 911 : 313);
  for (let i = 0; i < 65; i++) {
    const cx = rand() * w;
    const cy = 75 + rand() * 145;
    const rx = 45 + rand() * 110;
    const ry = 10 + rand() * 24;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    if (isDark) {
      g.addColorStop(0, 'rgba(148, 163, 184, 0.16)');
      g.addColorStop(1, 'rgba(148, 163, 184, 0)');
    } else {
      g.addColorStop(0, 'rgba(255, 252, 245, 0.42)');
      g.addColorStop(0.55, 'rgba(255, 248, 235, 0.18)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBannerTexture(label, bgColor = '#ea580c', textColor = '#ffffff') {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 14, 512, 100);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(16 + i * 16, 14, 8, 100);
    ctx.fillRect(496 - i * 16, 14, 8, 100);
  }
  ctx.fillStyle = textColor;
  ctx.font = '900 42px Impact, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);
  return finalizeTexture(c, 1, 1, true);
}

export function createJerseyNumberTexture(numberStr = '07', bgColor = '#ef4444', stripeColor = '#0f172a') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 28, 256, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 68, 256, 10);

  ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
  ctx.fillRect(58, 92, 140, 110);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(58, 92, 140, 110);

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 76px Impact, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(numberStr || '07'), 128, 150);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
