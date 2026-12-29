import * as THREE from 'three';

const textureCache = new Map();

export const windUniforms = {
  uTime: { value: 0 }
};

/**
 * Injects GPU vertex wind sway into any MeshStandardMaterial.
 * Base stays pinned to ground (`y <= baseY`), upper canopy sways organically by world position.
 */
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
  tex.anisotropy = 8;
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
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const b = makeCanvas(size, size);
  const bctx = b.getContext('2d');

  if (type === 'checkered' || type === 'chevron' || type === 'wood' || type === 'bark' || type === 'lava') {
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    if (type === 'wood') {
      const rand = seededRand(77);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 24) {
        const shade = Math.floor((rand() - 0.5) * 18);
        ctx.fillStyle = `rgb(${142 + shade}, ${92 + shade}, ${44 + Math.floor(shade * 0.5)})`;
        ctx.fillRect(0, y, size, 22);
        // Wood grain lines
        ctx.fillStyle = 'rgba(45, 22, 8, 0.22)';
        for (let g = 0; g < 4; g++) {
          ctx.fillRect(0, y + 3 + g * 5, size, 1);
        }
        ctx.fillStyle = '#2d1608';
        ctx.fillRect(0, y + 22, size, 2);
        bctx.fillStyle = '#b4b4b4';
        bctx.fillRect(0, y, size, 22);
        bctx.fillStyle = '#242424';
        bctx.fillRect(0, y + 22, size, 2);
      }
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, 0, 14, size);
      ctx.fillRect(size - 14, 0, 14, size);
    } else if (type === 'bark') {
      const rand = seededRand(99);
      ctx.fillStyle = '#3b281c';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 160; i++) {
        const x = rand() * size;
        const w = 2 + rand() * 5;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(20,12,6,0.45)' : 'rgba(95,68,48,0.28)';
        ctx.fillRect(x, 0, w, size);
        bctx.fillStyle = rand() > 0.5 ? '#484848' : '#b2b2b2';
        bctx.fillRect(x, 0, w, size);
      }
    } else if (type === 'lava') {
      const rand = seededRand(555);
      ctx.fillStyle = '#431407';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 90; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 10 + rand() * 24;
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
      const sq = 32;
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
      for (let i = -size; i < size * 2; i += 48) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 24, 0);
        ctx.lineTo(i + 24 + size, size);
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

  // Organic FBM pixel synthesis for natural soil, sand, snow, ice, mud, volcanic & rock!
  const img = ctx.createImageData(size, size);
  const bumpImg = bctx.createImageData(size, size);
  const d = img.data;
  const bd = bumpImg.data;

  const palettes = {
    sand: { a: [176, 94, 44], b: [228, 152, 92], shoulder: [152, 72, 34] },
    snow: { a: [212, 228, 246], b: [248, 252, 255], shoulder: [232, 242, 252] },
    ice: { a: [122, 198, 238], b: [220, 244, 255], shoulder: [155, 215, 245] },
    moss: { a: [32, 82, 54], b: [86, 154, 104], shoulder: [45, 95, 62] },
    dirt: { a: [106, 65, 36], b: [156, 106, 64], shoulder: [58, 108, 44] },
    mud: { a: [42, 30, 20], b: [76, 56, 40], shoulder: [32, 52, 28] },
    rock: { a: [64, 60, 58], b: [118, 112, 108], shoulder: [52, 48, 46] },
    volcanic: { a: [26, 21, 20], b: [62, 52, 48], shoulder: [22, 18, 17] }
  };

  const pal = palettes[type] || palettes.dirt;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = fbmTileable(u, v, 8);
      const fine = tileableNoise(u, v, 32);

      // Natural worn dual tire ruts down center-left & center-right of trail
      const rut1 = Math.exp(-Math.pow((u - 0.43) * 18, 2));
      const rut2 = Math.exp(-Math.pow((u - 0.57) * 18, 2));
      const rutFactor = (rut1 + rut2) * 0.55;

      // Soft feathered edge blend to shoulder (grass/canyon/mud border)
      const edgeDist = Math.abs(u - 0.5) * 2; // 0 center .. 1 edge
      const shoulderBlend = Math.max(0, Math.min(1, (edgeDist - 0.62) / 0.34 + (n - 0.5) * 0.28));

      const mix = Math.max(0, Math.min(1, n * 0.72 + fine * 0.28));
      let r = pal.a[0] + (pal.b[0] - pal.a[0]) * mix;
      let g = pal.a[1] + (pal.b[1] - pal.a[1]) * mix;
      let bl = pal.a[2] + (pal.b[2] - pal.a[2]) * mix;

      // Darken & compact tire ruts slightly
      r *= 1 - rutFactor * 0.16;
      g *= 1 - rutFactor * 0.16;
      bl *= 1 - rutFactor * 0.16;

      // Blend shoulder grass/border
      r = r + (pal.shoulder[0] - r) * shoulderBlend;
      g = g + (pal.shoulder[1] - g) * shoulderBlend;
      bl = bl + (pal.shoulder[2] - bl) * shoulderBlend;

      // Ripples on desert sand
      if (type === 'sand') {
        const rip = Math.sin(v * Math.PI * 16 + n * 4.5) * 9;
        r += rip;
        g += rip * 0.7;
        bl += rip * 0.4;
      }

      const idx = (y * size + x) * 4;
      d[idx] = clamp255(r);
      d[idx + 1] = clamp255(g);
      d[idx + 2] = clamp255(bl);
      d[idx + 3] = 255;

      const bumpVal = clamp255(110 + (n - 0.5) * 110 + (fine - 0.5) * 75 - rutFactor * 48);
      bd[idx] = bumpVal;
      bd[idx + 1] = bumpVal;
      bd[idx + 2] = bumpVal;
      bd[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bumpImg, 0, 0);

  // Scatter natural organic pebbles / pine needles / grass blades / ice fractures on top (zero grid artifacts!)
  const rand = seededRand(type.length * 197 + 41);
  if (type === 'dirt' || type === 'rock' || type === 'sand' || type === 'volcanic' || type === 'mud') {
    for (let i = 0; i < 480; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = 0.8 + rand() * 2.2;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(255,245,230,0.16)' : 'rgba(18,12,8,0.28)';
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.3, pr, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = rand() > 0.5 ? '#d0d0d0' : '#404040';
      bctx.beginPath();
      bctx.arc(px, py, pr, 0, Math.PI * 2);
      bctx.fill();
    }
    if (type === 'volcanic') {
      for (let i = 0; i < 24; i++) {
        ctx.strokeStyle = 'rgba(249,115,22,0.38)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const x0 = rand() * size;
        const y0 = rand() * size;
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + (rand() - 0.5) * 34, y0 + (rand() - 0.5) * 34);
        ctx.stroke();
      }
    }
  } else if (type === 'ice' || type === 'moss') {
    ctx.strokeStyle = type === 'ice' ? 'rgba(255,255,255,0.58)' : 'rgba(200,245,215,0.32)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 28; i++) {
      const x0 = rand() * size;
      const y0 = rand() * size;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + (rand() - 0.5) * 65, y0 + (rand() - 0.5) * 65);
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
  ctx.font = '900 44px Impact, Arial Black, sans-serif';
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
