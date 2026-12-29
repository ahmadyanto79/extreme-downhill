export const CHARACTER_PRESETS = [
  {
    id: 'raka',
    name: 'Raka',
    gender: 'male',
    role: 'Downhill Specialist',
    defaultSkin: '#c98d5b',
    defaultHair: 'spiky',
    defaultHairColor: '#1a1a1a',
    defaultNumber: '07'
  },
  {
    id: 'alex',
    name: 'Alex',
    gender: 'male',
    role: 'Freeride Pro',
    defaultSkin: '#f0c49c',
    defaultHair: 'short',
    defaultHairColor: '#5c3c24',
    defaultNumber: '24'
  },
  {
    id: 'maya',
    name: 'Maya',
    gender: 'female',
    role: 'Enduro Champion',
    defaultSkin: '#d99e6e',
    defaultHair: 'ponytail',
    defaultHairColor: '#231712',
    defaultNumber: '11'
  },
  {
    id: 'sora',
    name: 'Sora',
    gender: 'female',
    role: 'Alpine Speedster',
    defaultSkin: '#f5cfa8',
    defaultHair: 'long_braid',
    defaultHairColor: '#8b261d',
    defaultNumber: '88'
  }
];

export const SKIN_TONES = [
  { id: 'fair', name: 'Cerah', hex: '#f5cfa8' },
  { id: 'light', name: 'Kuning Langsat', hex: '#e8b88a' },
  { id: 'tan', name: 'Sawo Matang', hex: '#c98d5b' },
  { id: 'amber', name: 'Kecokelatan', hex: '#a0673d' },
  { id: 'brown', name: 'Cokelat Gelap', hex: '#6f4427' },
  { id: 'deep', name: 'Gelap', hex: '#4a2c18' }
];

export const HAIR_STYLES = [
  { id: 'short', name: 'Pendek Rapi' },
  { id: 'spiky', name: 'Spiky Sport' },
  { id: 'ponytail', name: 'Kuncir Ekor' },
  { id: 'long_braid', name: 'Rambut Panjang' },
  { id: 'curly', name: 'Ikal Tebal' }
];

export const HAIR_COLORS = [
  '#171717',
  '#4a2e1b',
  '#8c5327',
  '#d4a14a',
  '#a6291e',
  '#d9e2ec'
];

export const OUTFIT_STYLES = [
  {
    id: 'racing_suit',
    name: 'Downhill Racing Suit',
    desc: 'Setelan balap aerodinamis berlapis pelindung dada, siku & tulang belakang.'
  },
  {
    id: 'mtb_jersey',
    name: 'Jersey Sepeda Gunung',
    desc: 'Jersey DH longgar khas anak trail dengan pelindung leher & nomor punggung.'
  }
];

export const HELMET_STYLES = [
  {
    id: 'full_face',
    name: 'Full Face Helmet',
    desc: 'Helm downhill pelindung rahang penuh dengan visor peak & goggle miror.'
  },
  {
    id: 'mtb_helmet',
    name: 'MTB Helmet',
    desc: 'Helm trail berventilasi dengan visor & kacamata olahraga.'
  },
  {
    id: 'extreme_helmet',
    name: 'Extreme Racing Helmet',
    desc: 'Helm karbon agresif dengan sirip aero & goggle penuh.'
  }
];

export const BACK_GEAR_STYLES = [
  { id: 'hydropack', name: 'Tas Hydropack DH' },
  { id: 'armor', name: 'Pelindung Punggung' },
  { id: 'none', name: 'Tanpa Tas (Nomor Balap)' }
];

export const GOGGLE_LENS_COLORS = [
  '#0ea5e9',
  '#f97316',
  '#facc15',
  '#ef4444',
  '#22c55e',
  '#0f172a'
];

export const GEAR_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#0ea5e9',
  '#e2e8f0',
  '#1e293b',
  '#64748b'
];

export const PANTS_COLORS = [
  '#18181b',
  '#334155',
  '#44403c',
  '#1e3a5f',
  '#7f1d1d',
  '#713f12',
  '#e2e8f0'
];

export const RIVAL_ROSTER = [
  {
    id: 'rival_1',
    name: 'BIMA',
    number: '14',
    paceFactor: 0.99, // Competitive Pro challenger!
    bikeId: 'extreme_rider',
    bikeColor: '#0ea5e9',
    suitColor: '#0284c7',
    helmetColor: '#facc15',
    goggleColor: '#ef4444'
  },
  {
    id: 'rival_2',
    name: 'KAEL',
    number: '27',
    paceFactor: 0.91,
    bikeId: 'enduro_beast',
    bikeColor: '#f97316',
    suitColor: '#ea580c',
    helmetColor: '#e2e8f0',
    goggleColor: '#0ea5e9'
  },
  {
    id: 'rival_3',
    name: 'VIRA',
    number: '03',
    paceFactor: 0.84,
    bikeId: 'downhill_pro',
    bikeColor: '#ef4444',
    suitColor: '#16a34a',
    helmetColor: '#1e293b',
    goggleColor: '#facc15'
  }
];

export function getCharacterPreset(id) {
  return CHARACTER_PRESETS.find((c) => c.id === id) || CHARACTER_PRESETS[0];
}
