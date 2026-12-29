import { CHARACTER_PRESETS } from '../data/customization.js';
import { BIKES } from '../data/bikes.js';
import { TRACKS } from '../data/tracks.js';

const STORAGE_KEY = 'extreme_downhill_save_v2';

function makeDefaultRecords() {
  const rec = {};
  for (const t of TRACKS) {
    rec[t.id] = { bestTime: null, bestScore: 0, medal: 'none', bestRank: null };
  }
  return rec;
}

const DEFAULT_SAVE = {
  selectedTrackId: 'desert_canyon',
  selectedBikeId: 'downhill_pro',
  bikeColor: BIKES[0].defaultColor,
  character: {
    presetId: CHARACTER_PRESETS[0].id,
    skinColor: CHARACTER_PRESETS[0].defaultSkin,
    hairStyle: CHARACTER_PRESETS[0].defaultHair,
    hairColor: CHARACTER_PRESETS[0].defaultHairColor,
    raceNumber: CHARACTER_PRESETS[0].defaultNumber
  },
  gear: {
    outfitStyle: 'mtb_jersey',
    suitColor: '#ef4444',
    pantsColor: '#18181b',
    glovesColor: '#ef4444',
    shoesColor: '#e2e8f0',
    helmetStyle: 'full_face',
    helmetColor: '#f97316',
    goggleColor: '#0ea5e9',
    backGear: 'hydropack',
    neckBrace: true
  },
  unlockedTracks: ['desert_canyon'],
  records: makeDefaultRecords(),
  settings: {
    graphics: 'high', // sharper default graphics! ('low' | 'medium' | 'high')
    musicVolume: 0.45,
    sfxVolume: 0.85,
    sensitivity: 1.0,
    cameraShake: true,
    rivalsEnabled: true,
    unlockAll: false
  }
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export class GameStorage {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...deepClone(DEFAULT_SAVE),
        ...parsed,
        character: { ...DEFAULT_SAVE.character, ...(parsed.character || {}) },
        gear: { ...DEFAULT_SAVE.gear, ...(parsed.gear || {}) },
        records: { ...makeDefaultRecords(), ...(parsed.records || {}) },
        settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
        unlockedTracks:
          Array.isArray(parsed.unlockedTracks) && parsed.unlockedTracks.length
            ? Array.from(new Set(['desert_canyon', ...parsed.unlockedTracks]))
            : ['desert_canyon']
      };
    } catch {
      return deepClone(DEFAULT_SAVE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota errors
    }
  }

  isTrackUnlocked(trackId) {
    if (this.data.settings.unlockAll) return true;
    return this.data.unlockedTracks.includes(trackId);
  }

  unlockTrack(trackId) {
    if (!this.data.unlockedTracks.includes(trackId)) {
      this.data.unlockedTracks.push(trackId);
      this.save();
      return true;
    }
    return false;
  }

  recordFinish(trackId, timeSec, score, medal, rankNum, nextTrackId) {
    const rec = this.data.records[trackId] || {
      bestTime: null,
      bestScore: 0,
      medal: 'none',
      bestRank: null
    };
    const isNewBest = rec.bestTime === null || timeSec < rec.bestTime;
    if (isNewBest) rec.bestTime = timeSec;
    if (score > rec.bestScore) rec.bestScore = score;
    if (rec.bestRank === null || rankNum < rec.bestRank) rec.bestRank = rankNum;

    const rank = { none: 0, bronze: 1, silver: 2, gold: 3 };
    if (rank[medal] > rank[rec.medal]) rec.medal = medal;
    this.data.records[trackId] = rec;

    let unlockedNext = false;
    if (nextTrackId) unlockedNext = this.unlockTrack(nextTrackId);
    this.save();
    return { isNewBest, unlockedNext };
  }

  resetProgress() {
    const settingsBackup = deepClone(this.data.settings);
    this.data = deepClone(DEFAULT_SAVE);
    this.data.settings = settingsBackup;
    this.data.settings.unlockAll = false;
    this.save();
  }
}
