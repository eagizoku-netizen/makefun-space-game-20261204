// Kestrel Star Atlas — every tuning number, colour and place name in one place.
// The playfield is a fixed 1280x720 logical view into a 3200x2400 star system;
// the renderer scales the view to the window, so no rule below depends on screen size.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3200, height: 2400, starX: 1600, starY: 1200, starR: 118 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 460,
  brake: 3.2,
  drag: 0.35,
  maxSpeed: 420,
  turnRate: 9,
  fuelMax: 100,
  fuelBurn: 5.5,
  fuelBurnBoost: 9,
  hullMax: 100,
  scanDrain: 0.8,
};

export const SCAN = {
  range: 96,
  seconds: 2.6,
  asteroidRange: 78,
  asteroidSeconds: 1.4,
};

export const STATION = { dockRange: 150, refuelRate: 30, repairRate: 14 };

export const SCORE = {
  discovery: 250,
  anomaly: 150,
  ore: 12,
  data: 6,
  completeBonus: 1000,
};

export const ASTEROID_COUNT = 46;
export const ANOMALY_COUNT = 3;

/** The star system the Kestrel surveys. Orbits are fixed rings around Aurelia; each planet
 *  keeps its angle, colour and discovery note, so the map reads the same every run. */
export const STAR_NAME = 'Aurelia';
export const SYSTEM_NAME = 'Aurelia Reach';

export const PLANETS = [
  { name: 'Vermis', orbit: 310, angle: 0.6, radius: 26, color: '#c96a3b', dark: '#7e3b1d', kind: 'ore',
    note: 'Iron dunes ripple under a thin amber sky.' },
  { name: 'Thale', orbit: 440, angle: 2.4, radius: 34, color: '#3f8fd2', dark: '#1d4e7e', kind: 'data',
    note: 'A world-ocean with no shore in any direction.' },
  { name: 'Kora', orbit: 570, angle: 4.1, radius: 30, color: '#d8a83c', dark: '#8a6420', kind: 'ore',
    note: 'Glass deserts remember an ancient sea.' },
  { name: 'Nym', orbit: 700, angle: 5.5, radius: 24, color: '#9a6fd0', dark: '#5b3a86', kind: 'data',
    note: 'Auroras sing in radio over violet ice.' },
  { name: 'Ostro', orbit: 820, angle: 1.3, radius: 38, color: '#5fae5f', dark: '#2f6b34', kind: 'both',
    note: 'Fungal forests breathe in slow green waves.' },
  { name: 'Pell', orbit: 950, angle: 3.3, radius: 28, color: '#bcd8e8', dark: '#6d93a8', kind: 'data',
    note: 'Geysers of frozen nitrogen paint the night.' },
  { name: 'Zephra', orbit: 1090, angle: 5.9, radius: 54, color: '#d88a5f', dark: '#96522e', kind: 'data', ring: true,
    note: 'Storms wider than worlds chase each other forever.' },
];

export const STATIONS = [
  { name: 'Haven Station', x: 640, y: 480, color: '#7fd4ff' },
  { name: 'Relay Outpost', x: 2560, y: 1920, color: '#ffd27f' },
];

export const PALETTE = {
  space: '#070a18',
  spaceEdge: '#0d1230',
  star: '#ffd27f',
  starGlow: '#ff9d45',
  ship: '#e8f2ff',
  shipTrim: '#54c8ff',
  flame: '#ffb347',
  panel: 'rgba(10, 16, 36, 0.82)',
  panelEdge: '#2c3d66',
  text: '#eef2fb',
  muted: '#93a1c0',
  good: '#7be495',
  warn: '#ffcf5c',
  bad: '#ff6b5e',
  log: '#bcd2ff',
  beacon: '#54ff9d',
  anomaly: '#e08cff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'kestrel-star-atlas.best';
