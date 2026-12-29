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
  { id: 'r1', name: 'BIMA', number: '14', gender: 'male', skin: '#c98d5b', hair: 'spiky', hairCol: '#171717', paceFactor: 0.99, bikeId: 'extreme_rider', bikeColor: '#0ea5e9', suitColor: '#0284c7', helmetStyle: 'extreme_helmet', helmetColor: '#facc15', goggleColor: '#ef4444' },
  { id: 'r2', name: 'KAEL', number: '27', gender: 'male', skin: '#e8b88a', hair: 'short', hairCol: '#4a2e1b', paceFactor: 0.96, bikeId: 'enduro_beast', bikeColor: '#f97316', suitColor: '#ea580c', helmetStyle: 'full_face', helmetColor: '#e2e8f0', goggleColor: '#0ea5e9' },
  { id: 'r3', name: 'VIRA', number: '03', gender: 'female', skin: '#d99e6e', hair: 'ponytail', hairCol: '#171717', paceFactor: 0.94, bikeId: 'downhill_pro', bikeColor: '#ef4444', suitColor: '#16a34a', helmetStyle: 'mtb_helmet', helmetColor: '#1e293b', goggleColor: '#facc15' },
  { id: 'r4', name: 'DINO', number: '19', gender: 'male', skin: '#a0673d', hair: 'curly', hairCol: '#171717', paceFactor: 0.92, bikeId: 'extreme_rider', bikeColor: '#84cc16', suitColor: '#65a30d', helmetStyle: 'full_face', helmetColor: '#0ea5e9', goggleColor: '#f97316' },
  { id: 'r5', name: 'NINA', number: '08', gender: 'female', skin: '#f5cfa8', hair: 'long_braid', hairCol: '#8c5327', paceFactor: 0.90, bikeId: 'enduro_beast', bikeColor: '#ec4899', suitColor: '#be185d', helmetStyle: 'mtb_helmet', helmetColor: '#f8fafc', goggleColor: '#0ea5e9' },
  { id: 'r6', name: 'ZACK', number: '44', gender: 'male', skin: '#6f4427', hair: 'short', hairCol: '#171717', paceFactor: 0.88, bikeId: 'downhill_pro', bikeColor: '#eab308', suitColor: '#ca8a04', helmetStyle: 'extreme_helmet', helmetColor: '#1e293b', goggleColor: '#22c55e' },
  { id: 'r7', name: 'LUNA', number: '22', gender: 'female', skin: '#e8b88a', hair: 'ponytail', hairCol: '#a6291e', paceFactor: 0.86, bikeId: 'extreme_rider', bikeColor: '#06b6d4', suitColor: '#0f766e', helmetStyle: 'full_face', helmetColor: '#ef4444', goggleColor: '#facc15' },
  { id: 'r8', name: 'RENO', number: '51', gender: 'male', skin: '#c98d5b', hair: 'spiky', hairCol: '#4a2e1b', paceFactor: 0.85, bikeId: 'enduro_beast', bikeColor: '#f43f5e', suitColor: '#1e293b', helmetStyle: 'mtb_helmet', helmetColor: '#f97316', goggleColor: '#0f172a' },
  { id: 'r9', name: 'TARA', number: '16', gender: 'female', skin: '#f0c49c', hair: 'long_braid', hairCol: '#d4a14a', paceFactor: 0.83, bikeId: 'downhill_pro', bikeColor: '#2563eb', suitColor: '#1d4ed8', helmetStyle: 'full_face', helmetColor: '#e2e8f0', goggleColor: '#ef4444' },
  { id: 'r10', name: 'TONY', number: '63', gender: 'male', skin: '#a0673d', hair: 'short', hairCol: '#171717', paceFactor: 0.82, bikeId: 'enduro_beast', bikeColor: '#16a34a', suitColor: '#15803d', helmetStyle: 'extreme_helmet', helmetColor: '#facc15', goggleColor: '#0ea5e9' },
  { id: 'r11', name: 'SENA', number: '31', gender: 'female', skin: '#c98d5b', hair: 'curly', hairCol: '#231712', paceFactor: 0.80, bikeId: 'extreme_rider', bikeColor: '#f59e0b', suitColor: '#b45309', helmetStyle: 'mtb_helmet', helmetColor: '#22c55e', goggleColor: '#f97316' },
  { id: 'r12', name: 'ARIO', number: '72', gender: 'male', skin: '#f5cfa8', hair: 'spiky', hairCol: '#8c5327', paceFactor: 0.78, bikeId: 'downhill_pro', bikeColor: '#dc2626', suitColor: '#991b1b', helmetStyle: 'full_face', helmetColor: '#64748b', goggleColor: '#0ea5e9' },
  { id: 'r13', name: 'KIRA', number: '05', gender: 'female', skin: '#6f4427', hair: 'ponytail', hairCol: '#171717', paceFactor: 0.76, bikeId: 'enduro_beast', bikeColor: '#0ea5e9', suitColor: '#0369a1', helmetStyle: 'mtb_helmet', helmetColor: '#ef4444', goggleColor: '#facc15' },
  { id: 'r14', name: 'FAJAR', number: '85', gender: 'male', skin: '#d99e6e', hair: 'short', hairCol: '#171717', paceFactor: 0.74, bikeId: 'downhill_pro', bikeColor: '#10b981', suitColor: '#334155', helmetStyle: 'full_face', helmetColor: '#f97316', goggleColor: '#22c55e' },
  { id: 'r15', name: 'REZA', number: '91', gender: 'male', skin: '#e8b88a', hair: 'curly', hairCol: '#4a2e1b', paceFactor: 0.72, bikeId: 'extreme_rider', bikeColor: '#fb7185', suitColor: '#44403c', helmetStyle: 'extreme_helmet', helmetColor: '#0ea5e9', goggleColor: '#facc15' }
];

export function getCharacterPreset(id) {
  return CHARACTER_PRESETS.find((c) => c.id === id) || CHARACTER_PRESETS[0];
}
