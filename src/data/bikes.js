export const BIKES = [
  {
    id: 'downhill_pro',
    name: 'Downhill Pro',
    tag: 'HEAVY DH',
    description: 'Sepeda downhill dual-crown dengan suspensi super kuat dan stabilitas maksimum di medan ekstrem.',
    frameStyle: 'dual_crown',
    defaultColor: '#e11d48',
    accentColor: '#f8fafc',
    colors: ['#e11d48', '#2563eb', '#eab308', '#10b981', '#f97316', '#f8fafc'],
    stats: {
      speed: 80,
      handling: 74,
      stability: 94,
      suspension: 96
    },
    physics: {
      maxSpeed: 33.5,        // m/s (~120 km/h)
      accel: 12.5,
      brakePower: 25.0,
      steerSpeed: 2.05,
      grip: 1.08,
      stability: 1.25,       // resists chatter & side graze crashes
      suspensionTravel: 0.22,
      suspensionStiffness: 0.92,
      jumpImpulse: 8.6,
      trickSpeed: 0.92
    }
  },
  {
    id: 'enduro_beast',
    name: 'Enduro Beast',
    tag: 'ALL-MOUNTAIN',
    description: 'Sepeda serbaguna dengan akselerasi responsif, traksi tikungan tajam, dan handling paling seimbang.',
    frameStyle: 'enduro',
    defaultColor: '#f97316',
    accentColor: '#1e293b',
    colors: ['#f97316', '#0ea5e9', '#16a34a', '#dc2626', '#facc15', '#cbd5e1'],
    stats: {
      speed: 85,
      handling: 94,
      stability: 84,
      suspension: 82
    },
    physics: {
      maxSpeed: 35.0,        // m/s (~126 km/h)
      accel: 14.8,
      brakePower: 26.5,
      steerSpeed: 2.55,
      grip: 1.26,
      stability: 1.04,
      suspensionTravel: 0.17,
      suspensionStiffness: 0.80,
      jumpImpulse: 9.2,
      trickSpeed: 1.08
    }
  },
  {
    id: 'extreme_rider',
    name: 'Extreme Rider',
    tag: 'FREERIDE PRO',
    description: 'Sepeda freeride ultra-ringan dengan kecepatan puncak tertinggi dan daya lompat serta rotasi trik tercepat.',
    frameStyle: 'aero_freeride',
    defaultColor: '#84cc16',
    accentColor: '#0f172a',
    colors: ['#84cc16', '#06b6d4', '#f43f5e', '#f59e0b', '#e2e8f0', '#fb7185'],
    stats: {
      speed: 97,
      handling: 83,
      stability: 68,
      suspension: 74
    },
    physics: {
      maxSpeed: 38.2,        // m/s (~138 km/h)
      accel: 15.8,
      brakePower: 23.0,
      steerSpeed: 2.35,
      grip: 0.96,
      stability: 0.82,
      suspensionTravel: 0.15,
      suspensionStiffness: 0.72,
      jumpImpulse: 10.6,
      trickSpeed: 1.32
    }
  }
];

export function getBikeById(id) {
  return BIKES.find((b) => b.id === id) || BIKES[0];
}
