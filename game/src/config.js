// Ember Clash — shared constants and move data.
// One job: every number the combat, the stage and the match flow agree on,
// so the game, the AI and the tests all read the same tuning.

export const STAGE = {
  width: 1280,
  height: 720,
  groundY: 600,
  leftWall: 60,
  rightWall: 1220,
};

export const FIGHTER = {
  width: 64,
  height: 150,
  crouchHeight: 104,
  walkSpeed: 4.4,
  jumpSpeed: 14.5,
  gravity: 0.85,
  maxHealth: 100,
  maxMeter: 100,
  fireballCost: 30,
  fireballCooldownFrames: 150,
};

// An attack's shape: how far it reaches, how hard it hits, and how long each
// phase lasts, in frames at 60 fps. Light is quick and short, heavy is slow
// and long, the jump kick only exists while airborne.
export const MOVES = {
  light: { name: 'light', range: 78, damage: 6, chip: 1, startup: 5, active: 4, recovery: 9, knockback: 3.5, hitstop: 4, meterGain: 9 },
  heavy: { name: 'heavy', range: 104, damage: 13, chip: 2, startup: 12, active: 5, recovery: 18, knockback: 8, hitstop: 7, meterGain: 14 },
  jumpKick: { name: 'jumpKick', range: 82, damage: 9, chip: 1, startup: 4, active: 8, recovery: 6, knockback: 5, hitstop: 5, meterGain: 10 },
};

export const FIREBALL = {
  speed: 9,
  damage: 10,
  chip: 2,
  radius: 16,
  width: 34,
  height: 26,
  lifetimeFrames: 200,
};

export const MATCH = {
  roundsToWin: 2,
  roundSeconds: 99,
  introFrames: 90,
  koFrames: 110,
  winnerFrames: 999999,
};

// The two fighters. Same skeleton, different silhouette, palette and stance,
// so a screenshot reads them apart at a glance.
export const FIGHTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Blade',
    primary: '#ff5a2a',
    secondary: '#ffb347',
    dark: '#7a1e08',
    accent: '#ffd23f',
    stance: 'blade',
  },
  {
    id: 'bram',
    name: 'BRAM',
    title: 'Storm Fist',
    primary: '#2ec4e6',
    secondary: '#7fe7ff',
    dark: '#0b3d5c',
    accent: '#e8ff5a',
    stance: 'fist',
  },
];
