// Parametric spline & procedural track layout definitions for all 8 Extreme Downhill tracks.

export const TRACKS = [
  {
    id: 'desert_canyon',
    order: 1,
    name: 'Desert Canyon',
    subtitle: 'Ngarai Pasir & Lompatan Jurang',
    difficulty: 'PEMULA - MENENGAH',
    difficultyStars: 2,
    length: 1080,
    elevationDrop: 195,
    baseWidth: 7.4,
    cliffMargin: 3.4,
    surfacePrimary: 'sand',
    particleType: 'sand',
    theme: {
      skyTop: '#1d4ed8',
      skyHorizon: '#f6ad55',
      fogColor: '#e8ab74',
      fogDensity: 0.0020,
      sunColor: '#fff1d0',
      sunIntensity: 2.35,
      sunPos: [0.35, 0.45, -0.82],
      ambientSky: '#ffd9a8',
      ambientGround: '#9c4c24',
      roadColor: '#d4864b',
      shoulderColor: '#b95c2f',
      cliffColor: '#8d3e20',
      rockColor: '#7a3c26',
      accentHex: '#f97316'
    },
    description:
      'Gurun luas dengan tebing merah menjulang, jalur berpasir berliku, bukit pasir, kaktus gurun, batuan besar, serta 3 lompatan jurang.',
    features: ['Jalur Berpasir', '3 Lompatan Jurang', 'Kaktus & Batu', 'Bukit Pasir'],
    medals: { gold: 45, silver: 56, bronze: 70 },
    checkpoints: [240, 510, 770, 960]
  },
  {
    id: 'snow_mountain',
    order: 2,
    name: 'Snow Mountain',
    subtitle: 'Puncak Salju & Jalur Es Licin',
    difficulty: 'MENENGAH',
    difficultyStars: 3,
    length: 1140,
    elevationDrop: 240,
    baseWidth: 7.0,
    cliffMargin: 3.0,
    surfacePrimary: 'snow',
    particleType: 'snow',
    theme: {
      skyTop: '#1e40af',
      skyHorizon: '#dbeafe',
      fogColor: '#cbe0f5',
      fogDensity: 0.0024,
      sunColor: '#ffffff',
      sunIntensity: 2.25,
      sunPos: [-0.3, 0.48, -0.82],
      ambientSky: '#e0f2fe',
      ambientGround: '#64748b',
      roadColor: '#e2edf8',
      shoulderColor: '#f8fafc',
      cliffColor: '#475569',
      rockColor: '#526071',
      accentHex: '#38bdf8'
    },
    description:
      'Pegunungan bersalju dengan turunan curam, tikungan tajam, pohon pinus tertutup salju, gundukan salju, dan zona es licin.',
    features: ['Jalan Es Licin', 'Turunan Curam', 'Pinus Bersalju', 'Gundukan Salju'],
    medals: { gold: 48, silver: 59, bronze: 75 },
    checkpoints: [250, 530, 810, 1000]
  },
  {
    id: 'green_mountain',
    order: 3,
    name: 'Green Mountain',
    subtitle: 'Lembah Hijau & Gelombang Lompatan',
    difficulty: 'MENENGAH - TINGGI',
    difficultyStars: 3,
    length: 1180,
    elevationDrop: 225,
    baseWidth: 7.2,
    cliffMargin: 3.8,
    surfacePrimary: 'dirt',
    particleType: 'dirt',
    theme: {
      skyTop: '#0369a1',
      skyHorizon: '#bae6fd',
      fogColor: '#a3d5ea',
      fogDensity: 0.0018,
      sunColor: '#fffbeb',
      sunIntensity: 2.3,
      sunPos: [0.42, 0.5, -0.75],
      ambientSky: '#bae6fd',
      ambientGround: '#2f5a2c',
      roadColor: '#8d5d38',
      shoulderColor: '#3f7d32',
      cliffColor: '#2d5c27',
      rockColor: '#6b7280',
      accentHex: '#22c55e'
    },
    description:
      'Pegunungan hijau dengan jalur tanah berbukit, pemandangan lembah luas, serta deretan tanjakan kecil dan lompatan berirama tinggi.',
    features: ['Jalur Tanah Berbukit', 'Pemandangan Lembah', 'Banyak Lompatan', 'Kecepatan Tinggi'],
    medals: { gold: 47, silver: 58, bronze: 73 },
    checkpoints: [260, 550, 840, 1040]
  },
  {
    id: 'dark_forest',
    order: 4,
    name: 'Dark Forest',
    subtitle: 'Hutan Gelap Berlumpur & Akar Kayu',
    difficulty: 'SULIT',
    difficultyStars: 4,
    length: 1220,
    elevationDrop: 215,
    baseWidth: 5.8,
    cliffMargin: 2.8,
    surfacePrimary: 'mud',
    particleType: 'mud',
    theme: {
      skyTop: '#07131a',
      skyHorizon: '#1a3538',
      fogColor: '#132628',
      fogDensity: 0.0042,
      sunColor: '#99f6e4',
      sunIntensity: 1.5,
      sunPos: [0.15, 0.65, -0.74],
      ambientSky: '#376a6c',
      ambientGround: '#1a140f',
      roadColor: '#433022',
      shoulderColor: '#1f331d',
      cliffColor: '#182418',
      rockColor: '#374151',
      accentHex: '#14b8a6',
      useHeadlight: true
    },
    description:
      'Hutan lebat dengan pepohonan tinggi dan pencahayaan sinematik. Jalur sempit berlumpur penuh rintangan akar pohon, batang kayu tumbang, dan genangan air.',
    features: ['Jalur Sempit Berlumpur', 'Akar & Batang Kayu', 'Percikan Air', 'Lampu Sinematik'],
    medals: { gold: 52, silver: 64, bronze: 80 },
    checkpoints: [270, 570, 870, 1080]
  },
  {
    id: 'extreme_rocky',
    order: 5,
    name: 'Extreme Rocky Trail',
    subtitle: 'Punggung Tebing Curam & Bebatuan Ekstrem',
    difficulty: 'EKSTREM',
    difficultyStars: 5,
    length: 1300,
    elevationDrop: 285,
    baseWidth: 5.5,
    cliffMargin: 2.4,
    surfacePrimary: 'rock',
    particleType: 'rock',
    theme: {
      skyTop: '#334155',
      skyHorizon: '#fdba74',
      fogColor: '#7c6f68',
      fogDensity: 0.0022,
      sunColor: '#ffedd5',
      sunIntensity: 2.4,
      sunPos: [-0.45, 0.35, -0.82],
      ambientSky: '#cbd5e1',
      ambientGround: '#3f3632',
      roadColor: '#5c5856',
      shoulderColor: '#44403c',
      cliffColor: '#292524',
      rockColor: '#78716c',
      accentHex: '#ef4444'
    },
    description:
      'Lintasan puncak berbatu sempit di tepi tebing curam dengan batu besar, punggung batu, dan lompatan jurang ekstrem berkecepatan tinggi.',
    features: ['Batu Besar', 'Tebing Curam', 'Jalur Sempit Teknis', 'Lompatan Ekstrem'],
    medals: { gold: 55, silver: 68, bronze: 85 },
    checkpoints: [290, 610, 930, 1150]
  },
  {
    id: 'volcano_ridge',
    order: 6,
    name: 'Volcano Ridge',
    subtitle: 'Kawah Vulkanik & Retakan Lava',
    difficulty: 'SULIT - EKSTREM',
    difficultyStars: 4,
    length: 1260,
    elevationDrop: 260,
    baseWidth: 6.1,
    cliffMargin: 2.5,
    surfacePrimary: 'volcanic',
    particleType: 'ember',
    theme: {
      skyTop: '#1f0b0b',
      skyHorizon: '#9a3412',
      fogColor: '#3b1511',
      fogDensity: 0.0028,
      sunColor: '#fb923c',
      sunIntensity: 2.1,
      sunPos: [0.22, 0.38, -0.89],
      ambientSky: '#7c2d12',
      ambientGround: '#1c1917',
      roadColor: '#342c2a',
      shoulderColor: '#261e1c',
      cliffColor: '#1a1413',
      rockColor: '#44403c',
      accentHex: '#f97316',
      useHeadlight: true
    },
    description:
      'Punggung gunung berapi aktif dengan pasir obsidian hitam, retakan lava menyala yang harus dilompati, dan hujan bara api dramatis.',
    features: ['Retakan Lava Panas', 'Pasir Obsidian', 'Lompatan Kawah', 'Efek Bara Api'],
    medals: { gold: 54, silver: 66, bronze: 83 },
    checkpoints: [280, 590, 900, 1110]
  },
  {
    id: 'bamboo_valley',
    order: 7,
    name: 'Bamboo Waterfall Valley',
    subtitle: 'Lembah Bambu & Jembatan Kayu Sungai',
    difficulty: 'MENENGAH - SULIT',
    difficultyStars: 4,
    length: 1200,
    elevationDrop: 220,
    baseWidth: 6.2,
    cliffMargin: 3.1,
    surfacePrimary: 'dirt',
    particleType: 'water',
    theme: {
      skyTop: '#0f766e',
      skyHorizon: '#ccfbf1',
      fogColor: '#99f6e4',
      fogDensity: 0.0023,
      sunColor: '#fef9c3',
      sunIntensity: 2.2,
      sunPos: [0.35, 0.52, -0.78],
      ambientSky: '#99f6e4',
      ambientGround: '#14532d',
      roadColor: '#7c5334',
      shoulderColor: '#15803d',
      cliffColor: '#14532d',
      rockColor: '#57534e',
      accentHex: '#06b6d4'
    },
    description:
      'Lembah tropis rimbun dengan hutan bambu tinggi, jembatan papan kayu di atas sungai, batu berlumut licin, dan percikan air terjun.',
    features: ['Hutan Bambu', 'Jembatan Kayu', 'Batu Lumut Licin', 'Lintasan Sungai'],
    medals: { gold: 50, silver: 62, bronze: 78 },
    checkpoints: [260, 560, 850, 1050]
  },
  {
    id: 'redwood_park',
    order: 8,
    name: 'Redwood Bike Park',
    subtitle: 'Sirkuit Kejuaraan Slopestyle & Slalom',
    difficulty: 'PRO CHAMPIONSHIP',
    difficultyStars: 5,
    length: 1340,
    elevationDrop: 270,
    baseWidth: 6.6,
    cliffMargin: 3.3,
    surfacePrimary: 'dirt',
    particleType: 'dirt',
    theme: {
      skyTop: '#1e3a8a',
      skyHorizon: '#fed7aa',
      fogColor: '#d6bfa9',
      fogDensity: 0.0017,
      sunColor: '#fff7ed',
      sunIntensity: 2.45,
      sunPos: [-0.28, 0.44, -0.85],
      ambientSky: '#fde68a',
      ambientGround: '#451a03',
      roadColor: '#9c663b',
      shoulderColor: '#365314',
      cliffColor: '#3f2e21',
      rockColor: '#64748b',
      accentHex: '#eab308'
    },
    description:
      'Arena kejuaraan dunia dengan papan kayu North-Shore, gerbang slalom berkecepatan tinggi, taman batu teknis, dan lompatan stadion raksasa.',
    features: ['Gerbang Slalom', 'Papan North-Shore', 'Taman Batu', 'Lompatan Stadion'],
    medals: { gold: 55, silver: 67, bronze: 84 },
    checkpoints: [300, 630, 960, 1180]
  }
];

export function getTrackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTrackData(trackId) {
  const cfg = getTrackById(trackId);
  const ds = 2.0;
  const finishRunout = 52;
  const count = Math.floor((cfg.length + finishRunout) / ds) + 1;
  const seedMap = {
    desert_canyon: 1011,
    snow_mountain: 2022,
    green_mountain: 3033,
    dark_forest: 4044,
    extreme_rocky: 5055,
    volcano_ridge: 6066,
    bamboo_valley: 7077,
    redwood_park: 8088
  };
  const rand = mulberry32(seedMap[cfg.id] || 999);

  const ramps = [];
  const iceZones = [];
  const mudZones = [];
  const bridgeZones = [];

  if (cfg.id === 'desert_canyon') {
    ramps.push(
      { start: 186, peak: 200, end: 215, height: 2.3, isGap: true, gapEnd: 215 },
      { start: 446, peak: 460, end: 476, height: 2.5, isGap: true, gapEnd: 476 },
      { start: 706, peak: 720, end: 737, height: 2.6, isGap: true, gapEnd: 737 },
      { start: 890, peak: 902, end: 912, height: 1.9, isGap: false, gapEnd: 0 }
    );
  } else if (cfg.id === 'snow_mountain') {
    ramps.push(
      { start: 210, peak: 222, end: 230, height: 1.9, isGap: false, gapEnd: 0 },
      { start: 480, peak: 493, end: 508, height: 2.3, isGap: true, gapEnd: 508 },
      { start: 760, peak: 772, end: 780, height: 2.0, isGap: false, gapEnd: 0 },
      { start: 940, peak: 952, end: 966, height: 2.2, isGap: true, gapEnd: 966 }
    );
    iceZones.push(
      { start: 140, end: 205 },
      { start: 330, end: 430 },
      { start: 600, end: 710 },
      { start: 840, end: 925 }
    );
  } else if (cfg.id === 'green_mountain') {
    ramps.push(
      { start: 145, peak: 156, end: 164, height: 1.8, isGap: false, gapEnd: 0 },
      { start: 325, peak: 336, end: 344, height: 2.0, isGap: false, gapEnd: 0 },
      { start: 490, peak: 503, end: 518, height: 2.4, isGap: true, gapEnd: 518 },
      { start: 675, peak: 686, end: 694, height: 2.1, isGap: false, gapEnd: 0 },
      { start: 810, peak: 822, end: 830, height: 2.0, isGap: false, gapEnd: 0 },
      { start: 970, peak: 982, end: 996, height: 2.3, isGap: true, gapEnd: 996 }
    );
  } else if (cfg.id === 'dark_forest') {
    ramps.push(
      { start: 230, peak: 241, end: 250, height: 1.7, isGap: false, gapEnd: 0 },
      { start: 510, peak: 523, end: 537, height: 2.2, isGap: true, gapEnd: 537 },
      { start: 785, peak: 796, end: 805, height: 1.9, isGap: false, gapEnd: 0 },
      { start: 1015, peak: 1027, end: 1041, height: 2.3, isGap: true, gapEnd: 1041 }
    );
    mudZones.push(
      { start: 110, end: 210 },
      { start: 360, end: 470 },
      { start: 630, end: 745 },
      { start: 880, end: 990 }
    );
  } else if (cfg.id === 'extreme_rocky') {
    ramps.push(
      { start: 220, peak: 234, end: 250, height: 2.5, isGap: true, gapEnd: 250 },
      { start: 495, peak: 509, end: 526, height: 2.6, isGap: true, gapEnd: 526 },
      { start: 730, peak: 742, end: 752, height: 2.1, isGap: false, gapEnd: 0 },
      { start: 870, peak: 884, end: 902, height: 2.8, isGap: true, gapEnd: 902 },
      { start: 1085, peak: 1099, end: 1116, height: 2.6, isGap: true, gapEnd: 1116 }
    );
  } else if (cfg.id === 'volcano_ridge') {
    ramps.push(
      { start: 205, peak: 219, end: 235, height: 2.4, isGap: true, gapEnd: 235 },
      { start: 470, peak: 484, end: 501, height: 2.6, isGap: true, gapEnd: 501 },
      { start: 760, peak: 773, end: 785, height: 2.2, isGap: false, gapEnd: 0 },
      { start: 965, peak: 979, end: 996, height: 2.7, isGap: true, gapEnd: 996 }
    );
  } else if (cfg.id === 'bamboo_valley') {
    ramps.push(
      { start: 195, peak: 207, end: 216, height: 1.9, isGap: false, gapEnd: 0 },
      { start: 465, peak: 478, end: 493, height: 2.3, isGap: true, gapEnd: 493 },
      { start: 745, peak: 757, end: 767, height: 2.0, isGap: false, gapEnd: 0 },
      { start: 950, peak: 963, end: 978, height: 2.4, isGap: true, gapEnd: 978 }
    );
    bridgeZones.push(
      { start: 300, end: 344 },
      { start: 640, end: 688 }
    );
    iceZones.push(
      // Wet mossy rock patches behave like slick moss
      { start: 120, end: 165 },
      { start: 530, end: 585 }
    );
  } else if (cfg.id === 'redwood_park') {
    ramps.push(
      { start: 165, peak: 177, end: 186, height: 2.2, isGap: false, gapEnd: 0 },
      { start: 390, peak: 404, end: 420, height: 2.6, isGap: true, gapEnd: 420 },
      { start: 690, peak: 703, end: 713, height: 2.3, isGap: false, gapEnd: 0 },
      { start: 895, peak: 909, end: 926, height: 2.8, isGap: true, gapEnd: 926 },
      { start: 1120, peak: 1134, end: 1152, height: 2.9, isGap: true, gapEnd: 1152 }
    );
    bridgeZones.push(
      { start: 230, end: 274 },
      { start: 755, end: 805 }
    );
  }

  const samples = [];
  let x = 0;
  let z = 0;
  let y = cfg.elevationDrop + 12;
  const baseSlope = cfg.elevationDrop / cfg.length;

  for (let i = 0; i < count; i++) {
    const s = i * ds;
    const t = Math.min(1, s / cfg.length);

    const gateBlend =
      Math.min(1, Math.max(0, (s - 25) / 35)) *
      Math.min(1, Math.max(0, (cfg.length - 45 - s) / 45));

    let heading = 0;
    if (cfg.id === 'desert_canyon') {
      heading = (0.58 * Math.sin(t * Math.PI * 5.2) + 0.34 * Math.sin(t * Math.PI * 11.4)) * gateBlend;
    } else if (cfg.id === 'snow_mountain') {
      heading = (0.78 * Math.sin(t * Math.PI * 6.5) + 0.32 * Math.cos(t * Math.PI * 13.0)) * gateBlend;
    } else if (cfg.id === 'green_mountain') {
      heading = (0.55 * Math.sin(t * Math.PI * 4.8) + 0.28 * Math.sin(t * Math.PI * 10.2)) * gateBlend;
    } else if (cfg.id === 'dark_forest') {
      heading = (0.62 * Math.sin(t * Math.PI * 7.2) + 0.36 * Math.sin(t * Math.PI * 15.0)) * gateBlend;
    } else if (cfg.id === 'volcano_ridge') {
      heading = (0.64 * Math.sin(t * Math.PI * 5.8) + 0.35 * Math.cos(t * Math.PI * 12.2)) * gateBlend;
    } else if (cfg.id === 'bamboo_valley') {
      heading = (0.54 * Math.sin(t * Math.PI * 6.2) + 0.29 * Math.sin(t * Math.PI * 13.4)) * gateBlend;
    } else if (cfg.id === 'redwood_park') {
      heading = (0.50 * Math.sin(t * Math.PI * 5.0) + 0.30 * Math.cos(t * Math.PI * 10.5)) * gateBlend;
    } else {
      heading = (0.70 * Math.sin(t * Math.PI * 6.8) + 0.38 * Math.cos(t * Math.PI * 14.5)) * gateBlend;
    }

    let rampStraighten = 1.0;
    for (const r of ramps) {
      if (s >= r.start - 16 && s <= r.end + 20) {
        const center = (r.start + r.end) * 0.5;
        const half = (r.end - r.start) * 0.5 + 16;
        const d = Math.abs(s - center) / half;
        rampStraighten = Math.min(rampStraighten, Math.max(0.15, d * d));
      }
    }
    for (const br of bridgeZones) {
      if (s >= br.start - 12 && s <= br.end + 12) {
        rampStraighten = Math.min(rampStraighten, 0.25);
      }
    }
    heading *= rampStraighten;

    const dx = Math.sin(heading);
    const dz = -Math.cos(heading);

    let slopeFactor = baseSlope;
    if (cfg.id === 'snow_mountain') slopeFactor *= 1.0 + 0.35 * Math.sin(t * Math.PI * 8);
    else if (cfg.id === 'green_mountain') slopeFactor *= 1.0 + 0.42 * Math.sin(t * Math.PI * 14);
    else if (cfg.id === 'extreme_rocky' || cfg.id === 'volcano_ridge') slopeFactor *= 1.0 + 0.32 * Math.cos(t * Math.PI * 9);
    else slopeFactor *= 1.0 + 0.24 * Math.sin(t * Math.PI * 7);

    if (s >= cfg.length - 10) {
      slopeFactor = 0.03; // Flat Finish Stadium Plaza
    } else if (s > cfg.length - 50) {
      slopeFactor *= Math.max(0.12, (cfg.length - 10 - s) / 40);
    }
    if (s < 28) slopeFactor *= 0.75 + 0.25 * (s / 28);

    if (i > 0) {
      x += dx * ds;
      z += dz * ds;
      y -= slopeFactor * ds;
    }

    let rampOffset = 0;
    let isGap = false;
    let isRamp = false;
    for (const r of ramps) {
      if (s >= r.start && s <= r.peak) {
        const u = (s - r.start) / (r.peak - r.start);
        rampOffset = r.height * Math.pow(u, 1.55);
        isRamp = true;
      } else if (r.isGap && s > r.peak && s < r.gapEnd) {
        isGap = true;
        rampOffset = -18.0;
      } else if (!r.isGap && s > r.peak && s <= r.end) {
        const u = (s - r.peak) / (r.end - r.peak);
        rampOffset = r.height * (1 - u);
      }
    }

    let isBridge = false;
    for (const br of bridgeZones) {
      if (s >= br.start && s <= br.end) isBridge = true;
    }

    let roller = 0;
    if (!isGap && !isRamp && !isBridge && s > 40 && s < cfg.length - 50) {
      if (cfg.id === 'green_mountain' || cfg.id === 'redwood_park') roller = 0.44 * Math.sin(s * 0.14);
      else if (cfg.id === 'desert_canyon') roller = 0.35 * Math.sin(s * 0.11);
      else if (cfg.id === 'extreme_rocky' || cfg.id === 'volcano_ridge') roller = 0.22 * Math.sin(s * 0.28);
    }

    let surface = cfg.surfacePrimary;
    for (const iz of iceZones) {
      if (s >= iz.start && s <= iz.end) surface = cfg.id === 'bamboo_valley' ? 'moss' : 'ice';
    }
    for (const mz of mudZones) {
      if (s >= mz.start && s <= mz.end) surface = 'mud';
    }
    if (isBridge) surface = 'wood';

    let halfWidth = cfg.baseWidth * 0.5;
    if (s <= 22) {
      halfWidth = Math.max(halfWidth, 5.4); // Wide World Cup Start Platform for 16 riders!
    } else if (s < 42) {
      const blend = (s - 22) / 20;
      halfWidth = 5.4 + (halfWidth - 5.4) * blend;
    }
    // Wide 22m Finish Stadium Arena!
    if (s >= cfg.length - 36) {
      const fBlend = Math.min(1, (s - (cfg.length - 36)) / 26);
      halfWidth = halfWidth + (11.0 - halfWidth) * fBlend;
    }
    if (isRamp || isGap) halfWidth = Math.max(halfWidth, 3.0);
    if (isBridge) halfWidth = 2.05; // Narrow exciting bridge plank!

    samples.push({
      s,
      x,
      y: y + rampOffset + roller,
      baseY: y,
      z,
      heading,
      tx: dx,
      tz: dz,
      rx: -dz,
      rz: dx,
      bank: 0,
      halfWidth,
      surface,
      isRamp,
      isGap,
      isBridge,
      roughness:
        surface === 'rock' || surface === 'volcanic'
          ? 0.085
          : surface === 'mud'
          ? 0.055
          : surface === 'sand'
          ? 0.045
          : surface === 'ice' || surface === 'moss'
          ? 0.015
          : 0.03
    });
  }

  for (let i = 1; i < samples.length - 1; i++) {
    const dHeading = (samples[i + 1].heading - samples[i - 1].heading) / (2 * ds);
    const targetBank = Math.max(-0.28, Math.min(0.28, -dHeading * 6.5));
    samples[i].bank = samples[i].isGap || samples[i].isRamp || samples[i].isBridge ? 0 : targetBank;
  }

  const obstacles = [];
  const isInClearZone = (s) => {
    if (s < 55 || s > cfg.length - 60) return true;
    for (const r of ramps) {
      if (s >= r.start - 18 && s <= r.end + 26) return true;
    }
    for (const br of bridgeZones) {
      if (s >= br.start - 10 && s <= br.end + 10) return true;
    }
    for (const cp of cfg.checkpoints) {
      if (Math.abs(s - cp) < 16) return true;
    }
    return false;
  };

  let curS = 65;
  let slalomToggle = 1;
  while (curS < cfg.length - 65) {
    const step =
      cfg.id === 'extreme_rocky' || cfg.id === 'volcano_ridge'
        ? 14 + rand() * 14
        : cfg.id === 'dark_forest' || cfg.id === 'redwood_park'
        ? 15 + rand() * 14
        : 18 + rand() * 16;
    curS += step;
    if (curS >= cfg.length - 65 || isInClearZone(curS)) continue;

    const idx = Math.min(samples.length - 1, Math.round(curS / ds));
    const samp = samples[idx];
    const hw = samp.halfWidth;

    if (cfg.id === 'volcano_ridge') {
      const roll = rand();
      if (roll < 0.36) {
        // Glowing lava trench across half or full trail (jumpable!)
        obstacles.push({
          type: 'lava_crack',
          s: curS,
          u: (rand() - 0.5) * hw * 0.4,
          halfLen: hw * 0.72,
          radius: 0.75,
          height: 0.34,
          jumpable: true
        });
      } else if (roll < 0.76) {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'rock',
          s: curS,
          u: side * hw * (0.24 + rand() * 0.5),
          radius: 0.74 + rand() * 0.38,
          height: 1.0,
          jumpable: false
        });
      } else {
        obstacles.push({
          type: 'rock_ridge',
          s: curS,
          u: (rand() - 0.5) * hw * 0.7,
          halfLen: 1.3,
          radius: 0.34,
          height: 0.42,
          jumpable: true
        });
      }
    } else if (cfg.id === 'bamboo_valley') {
      const roll = rand();
      if (roll < 0.36) {
        obstacles.push({
          type: 'puddle',
          s: curS,
          u: (rand() - 0.5) * hw * 0.9,
          radius: 1.55 + rand() * 0.5,
          height: 0.05,
          jumpable: true
        });
      } else if (roll < 0.68) {
        obstacles.push({
          type: 'log',
          s: curS,
          u: (rand() - 0.5) * hw * 0.45,
          halfLen: hw * 0.65,
          radius: 0.34,
          height: 0.42,
          jumpable: true
        });
      } else {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'rock',
          s: curS,
          u: side * hw * (0.4 + rand() * 0.38),
          radius: 0.68 + rand() * 0.32,
          height: 0.9,
          jumpable: false
        });
      }
    } else if (cfg.id === 'redwood_park') {
      const roll = rand();
      if (roll < 0.36) {
        slalomToggle *= -1;
        obstacles.push({
          type: 'slalom_gate',
          s: curS,
          u: slalomToggle * hw * 0.32,
          radius: 1.35,
          height: 2.2,
          jumpable: true
        });
      } else if (roll < 0.58) {
        obstacles.push({
          type: 'puddle',
          s: curS,
          u: (rand() - 0.5) * hw * 0.9,
          radius: 1.6 + rand() * 0.55,
          height: 0.05,
          jumpable: true
        });
      } else if (roll < 0.80) {
        obstacles.push({
          type: 'mound',
          s: curS,
          u: (rand() - 0.5) * hw * 0.7,
          radius: 1.45,
          height: 0.55,
          jumpable: true
        });
      } else {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'rock',
          s: curS,
          u: side * hw * (0.45 + rand() * 0.34),
          radius: 0.7 + rand() * 0.3,
          height: 0.92,
          jumpable: false
        });
      }
    } else if (cfg.id === 'dark_forest') {
      const roll = rand();
      if (roll < 0.32) {
        obstacles.push({
          type: 'log',
          s: curS,
          u: (rand() - 0.5) * hw * 0.5,
          halfLen: hw * 0.75,
          radius: 0.36,
          height: 0.44,
          jumpable: true
        });
      } else if (roll < 0.68) {
        obstacles.push({
          type: 'puddle',
          s: curS,
          u: (rand() - 0.5) * hw * 1.1,
          radius: 1.55 + rand() * 0.6,
          height: 0.05,
          jumpable: true
        });
      } else if (roll < 0.86) {
        obstacles.push({
          type: 'root',
          s: curS,
          u: (rand() - 0.5) * hw * 1.2,
          halfLen: 1.25,
          radius: 0.28,
          height: 0.32,
          jumpable: true
        });
      } else {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'rock',
          s: curS,
          u: side * hw * (0.42 + rand() * 0.35),
          radius: 0.72 + rand() * 0.3,
          height: 0.95,
          jumpable: false
        });
      }
    } else if (cfg.id === 'extreme_rocky') {
      const roll = rand();
      if (roll < 0.52) {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'rock',
          s: curS,
          u: side * hw * (0.15 + rand() * 0.55),
          radius: 0.72 + rand() * 0.42,
          height: 1.05,
          jumpable: false
        });
      } else if (roll < 0.74) {
        obstacles.push({
          type: 'puddle',
          s: curS,
          u: (rand() - 0.5) * hw * 0.85,
          radius: 1.45 + rand() * 0.45,
          height: 0.05,
          jumpable: true
        });
      } else {
        obstacles.push({
          type: 'rock_ridge',
          s: curS,
          u: (rand() - 0.5) * hw * 0.8,
          halfLen: 1.3,
          radius: 0.34,
          height: 0.42,
          jumpable: true
        });
      }
    } else if (cfg.id === 'desert_canyon') {
      const roll = rand();
      if (roll < 0.40) {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'rock',
          s: curS,
          u: side * hw * (0.25 + rand() * 0.55),
          radius: 0.78 + rand() * 0.45,
          height: 1.15,
          jumpable: false
        });
      } else if (roll < 0.62) {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'cactus',
          s: curS,
          u: side * hw * (0.38 + rand() * 0.45),
          radius: 0.52,
          height: 1.8,
          jumpable: false
        });
      } else if (roll < 0.80) {
        obstacles.push({
          type: 'puddle',
          s: curS,
          u: (rand() - 0.5) * hw * 0.8,
          radius: 1.55 + rand() * 0.5,
          height: 0.05,
          jumpable: true
        });
      } else {
        obstacles.push({
          type: 'mound',
          s: curS,
          u: (rand() - 0.5) * hw * 0.7,
          radius: 1.4,
          height: 0.45,
          jumpable: true
        });
      }
    } else if (cfg.id === 'snow_mountain') {
      const roll = rand();
      if (roll < 0.40) {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'rock',
          s: curS,
          u: side * hw * (0.28 + rand() * 0.52),
          radius: 0.72 + rand() * 0.35,
          height: 0.95,
          jumpable: false
        });
      } else if (roll < 0.62) {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'snowbank',
          s: curS,
          u: side * hw * (0.2 + rand() * 0.55),
          radius: 1.25,
          height: 0.45,
          jumpable: true
        });
      } else if (roll < 0.82) {
        obstacles.push({
          type: 'puddle',
          s: curS,
          u: (rand() - 0.5) * hw * 0.9,
          radius: 1.6 + rand() * 0.5,
          height: 0.05,
          jumpable: true
        });
      } else {
        obstacles.push({
          type: 'mound',
          s: curS,
          u: (rand() - 0.5) * hw * 0.8,
          radius: 1.3,
          height: 0.38,
          jumpable: true
        });
      }
    } else {
      // Green Mountain: puddles + mounds + occasional rocks
      const roll = rand();
      if (roll < 0.32) {
        const side = rand() > 0.5 ? 1 : -1;
        obstacles.push({
          type: 'rock',
          s: curS,
          u: side * hw * (0.45 + rand() * 0.35),
          radius: 0.65 + rand() * 0.3,
          height: 0.85,
          jumpable: false
        });
      } else if (roll < 0.66) {
        obstacles.push({
          type: 'puddle',
          s: curS,
          u: (rand() - 0.5) * hw * 0.85,
          radius: 1.65 + rand() * 0.55,
          height: 0.05,
          jumpable: true
        });
      } else {
        obstacles.push({
          type: 'mound',
          s: curS,
          u: (rand() - 0.5) * hw * 0.75,
          radius: 1.5,
          height: 0.52,
          jumpable: true
        });
      }
    }
  }

  return {
    config: cfg,
    ds,
    samples,
    ramps,
    iceZones,
    mudZones,
    bridgeZones,
    obstacles
  };
}
