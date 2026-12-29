import * as THREE from 'three';

const textureCache = new Map();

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
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createSurfacePair(type) {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  const b = makeCanvas(size, size);
  const bctx = b.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  const drawTireRuts = (col1, col2, bumpCol) => {
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, col1);
    grad.addColorStop(0.28, col2);
    grad.addColorStop(0.45, col1);
    grad.addColorStop(0.55, col2);
    grad.addColorStop(0.72, col1);
    grad.addColorStop(1, col1);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle wheel rut grooves in bump map
    bctx.fillStyle = bumpCol;
    bctx.fillRect(size * 0.41, 0, size * 0.06, size);
    bctx.fillRect(size * 0.53, 0, size * 0.06, size);
  };

  if (type === 'sand') {
    ctx.fillStyle = '#d4864b';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(255,215,170,0.16)' : 'rgba(115,40,12,0.12)';
      ctx.fillRect(0, y, size, 4);
      bctx.fillStyle = y % 16 === 0 ? '#9c9c9c' : '#646464';
      bctx.fillRect(0, y, size, 4);
    }
    drawTireRuts('rgba(145,62,25,0.22)', 'rgba(225,148,88,0.1)', '#5e5e5e');
    for (let i = 0; i < 4200; i++) {
      const x = (i * 113) % size;
      const y = (i * 227) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,230,190,0.34)' : 'rgba(85,32,10,0.32)';
      ctx.fillRect(x, y, 2, 2);
      bctx.fillStyle = i % 2 === 0 ? '#b8b8b8' : '#4a4a4a';
      bctx.fillRect(x, y, 2, 2);
    }
  } else if (type === 'snow') {
    ctx.fillStyle = '#e8f3fc';
    ctx.fillRect(0, 0, size, size);
    drawTireRuts('rgba(165,198,230,0.26)', 'rgba(255,255,255,0.45)', '#686868');
    for (let i = 0; i < 3600; i++) {
      const x = (i * 83) % size;
      const y = (i * 191) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(170,205,235,0.26)';
      ctx.fillRect(x, y, 2, 2);
      bctx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#626262';
      bctx.fillRect(x, y, 2, 2);
    }
  } else if (type === 'ice' || type === 'moss') {
    const isMoss = type === 'moss';
    ctx.fillStyle = isMoss ? '#2d6a4f' : '#96d4f7';
    ctx.fillRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, isMoss ? 'rgba(116,198,157,0.42)' : 'rgba(224,247,255,0.52)');
    grad.addColorStop(0.5, isMoss ? 'rgba(27,67,50,0.35)' : 'rgba(56,189,248,0.25)');
    grad.addColorStop(1, isMoss ? 'rgba(149,213,178,0.45)' : 'rgba(240,250,255,0.56)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = isMoss ? 'rgba(216,243,220,0.45)' : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      const x0 = (i * 71) % size;
      const y0 = (i * 139) % size;
      ctx.moveTo(x0, y0);
      ctx.lineTo((x0 + 72) % size, (y0 + 54) % size);
      ctx.stroke();
    }
  } else if (type === 'dirt') {
    ctx.fillStyle = '#8b5a36';
    ctx.fillRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, '#36692b');
    grad.addColorStop(0.14, '#5a6332');
    grad.addColorStop(0.28, '#96633d');
    grad.addColorStop(0.5, '#704424');
    grad.addColorStop(0.72, '#96633d');
    grad.addColorStop(0.86, '#5a6332');
    grad.addColorStop(1, '#36692b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#606060';
    bctx.fillRect(size * 0.43, 0, size * 0.14, size);
    for (let i = 0; i < 4500; i++) {
      const x = (i * 137) % size;
      const y = (i * 251) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(220,175,125,0.26)' : 'rgba(38,20,8,0.28)';
      ctx.fillRect(x, y, 2, 3);
      bctx.fillStyle = i % 2 === 0 ? '#b2b2b2' : '#4c4c4c';
      bctx.fillRect(x, y, 2, 3);
    }
  } else if (type === 'mud') {
    ctx.fillStyle = '#3f2c1e';
    ctx.fillRect(0, 0, size, size);
    drawTireRuts('rgba(24,38,22,0.55)', 'rgba(84,60,42,0.45)', '#484848');
    for (let i = 0; i < 3800; i++) {
      const x = (i * 97) % size;
      const y = (i * 193) % size;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(130,170,175,0.24)' : 'rgba(16,10,6,0.38)';
      ctx.fillRect(x, y, 3, 5);
      bctx.fillStyle = i % 2 === 0 ? '#a0a0a0' : '#444444';
      bctx.fillRect(x, y, 3, 4);
    }
  } else if (type === 'rock' || type === 'volcanic') {
    const isVolc = type === 'volcanic';
    ctx.fillStyle = isVolc ? '#2d2624' : '#5e5a57';
    ctx.fillRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, isVolc ? '#1b1514' : '#3a3735');
    grad.addColorStop(0.32, isVolc ? '#3c3330' : '#6b6561');
    grad.addColorStop(0.5, isVolc ? '#26201f' : '#4d4845');
    grad.addColorStop(0.68, isVolc ? '#3c3330' : '#6b6561');
    grad.addColorStop(1, isVolc ? '#1b1514' : '#3a3735');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4600; i++) {
      const x = (i * 127) % size;
      const y = (i * 211) % size;
      const sz = (i % 4) + 1;
      if (isVolc && i % 27 === 0) {
        ctx.fillStyle = 'rgba(249,115,22,0.32)';
      } else {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(190,185,180,0.25)' : 'rgba(20,18,17,0.36)';
      }
      ctx.fillRect(x, y, sz, sz);
      bctx.fillStyle = i % 2 === 0 ? '#c8c8c8' : '#3c3c3c';
      bctx.fillRect(x, y, sz, sz);
    }
  } else if (type === 'wood') {
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#7a4b21' : '#9b6735';
      ctx.fillRect(0, y, size, 29);
      ctx.fillStyle = '#3b200a';
      ctx.fillRect(0, y + 29, size, 3);
      bctx.fillStyle = '#a8a8a8';
      bctx.fillRect(0, y, size, 29);
      bctx.fillStyle = '#2a2a2a';
      bctx.fillRect(0, y + 29, size, 3);
    }
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 0, 26, size);
    ctx.fillRect(size - 26, 0, 26, size);
  } else if (type === 'bark') {
    ctx.fillStyle = '#3b291d';
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 12) {
      ctx.fillStyle = x % 24 === 0 ? 'rgba(18,10,6,0.5)' : 'rgba(98,72,52,0.3)';
      ctx.fillRect(x, 0, 6, size);
      bctx.fillStyle = x % 24 === 0 ? '#404040' : '#b0b0b0';
      bctx.fillRect(x, 0, 6, size);
    }
  } else if (type === 'lava') {
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 40; i++) {
      const y = (i * 37) % size;
      ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
      ctx.fillRect(0, y, size, 12);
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

  // Diagonal extreme sports racing graphic stripes
  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 28, 256, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 68, 256, 10);

  // Crisp athlete back race plate & number
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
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
