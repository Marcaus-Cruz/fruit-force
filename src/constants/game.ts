export interface Point {
  readonly x: number;
  readonly y: number;
}

export const GAME = Object.freeze({
  width: 1280,
  height: 720,
  rootElementId: 'game-root',
  backgroundColor: '#3f7a33',
  maxFrameDeltaMs: 100,
});

export const DEV_TOOLS = Object.freeze({
  globalName: 'fruitForce',
});

export const SCENE_KEYS = Object.freeze({
  boot: 'boot',
  menu: 'menu',
  battle: 'battle',
});

export const BATTLE_PHASES = Object.freeze({
  betweenWaves: 'between-waves',
  waveInProgress: 'wave-in-progress',
  won: 'won',
  lost: 'lost',
});
export type BattlePhase = (typeof BATTLE_PHASES)[keyof typeof BATTLE_PHASES];
export const FINISHED_BATTLE_PHASES: readonly BattlePhase[] = Object.freeze([BATTLE_PHASES.won, BATTLE_PHASES.lost]);

export const GAME_SPEEDS: readonly number[] = Object.freeze([1, 2]);

export const ECONOMY = Object.freeze({
  sellRefundRatio: 0.7,
});

export const STORAGE_KEYS = Object.freeze({
  progress: 'fruit-force.progress.v1',
});

export const TEXTURE_KEYS = Object.freeze({
  tower: (towerType: string) => `tower-${towerType}`,
  projectile: (towerType: string) => `projectile-${towerType}`,
  enemy: (enemyType: string, frameIndex: number) => `enemy-${enemyType}-${frameIndex}`,
  soldier: (soldierType: string) => `soldier-${soldierType}`,
  soldierFallen: (soldierType: string) => `soldier-${soldierType}-fallen`,
});

export const DEPTHS = Object.freeze({
  ground: 0,
  route: 1,
  stains: 2,
  decor: 5,
  buildSpots: 10,
  rangePreview: 15,
  towers: 20,
  enemies: 30,
  projectiles: 40,
  effects: 50,
  hud: 100,
  actionMenu: 200,
  resultOverlay: 300,
});

export const COLORS = Object.freeze({
  grass: 0x6aa83e,
  grassLight: 0x86c24f,
  grassDark: 0x5a9634,
  grassTuft: 0x4f8a2e,
  routeEdge: 0x8a6236,
  routeFill: 0xd9b77a,
  routeCenter: 0xe8cd95,
  buildSpot: 0x6b4a2b,
  buildSpotRing: 0xf5e6c8,
  basket: 0xb07a3a,
  basketRim: 0x8a5a26,
  basketWeave: 0x7a4f1f,
  outline: 0x2a1a12,
  basketFruits: Object.freeze([0xe63946, 0xffb703, 0x8ac926, 0x7b3fa0]),
  rangePreview: 0xffffff,
  hudBar: 0x3b2614,
  hudBarEdge: 0x7a4f1f,
  overlayShade: 0x000000,
  panel: 0xfff4dc,
  panelEdge: 0x7a4f1f,
  button: 0xffb703,
  buttonDisabled: 0x9a9a9a,
  buttonEdge: 0x7a4f1f,
  tile: 0xfff4dc,
  tileDisabled: 0xb8b0a0,
  healthBarBack: 0x2b2b2b,
  healthBarFill: 0x6bd968,
  slowedTint: 0xfff176,
  hitFlash: 0xffffff,
  dust: 0xf3e7cf,
  splash: 0xff6b6b,
  textLight: '#ffffff',
  textDark: '#2b1d0e',
  textGold: '#ffd166',
  textLives: '#ff8a8a',
  textOutline: '#1d2b1a',
});

export const FONT = Object.freeze({
  family: '"Trebuchet MS", Verdana, sans-serif',
  sizes: Object.freeze({ title: 104, heading: 56, button: 30, hud: 30, body: 24, tile: 18 }),
  outlineThickness: 6,
});

// Game units: the canvas is 1280x720 and scales to fit, so a phone in landscape shows it at about half size.
export const LAYOUT = Object.freeze({
  screenMargin: 16,
  hudBarHeight: 84,
  hudButtonHeight: 68,
  hudButtonGap: 12,
  routeEdgeWidth: 64,
  routeFillWidth: 50,
  buildSpotRadius: 36,
  buildSpotTouchSize: 96,
  towerLiftAboveSpot: 30,
  stumpOffsetY: -2,
  menuTileWidth: 164,
  menuTileHeight: 150,
  menuTileGap: 12,
  menuTileIconSize: 64,
  menuOffsetFromSpot: 20,
  healthBarWidth: 40,
  healthBarHeight: 6,
  healthBarGapAboveBug: 8,
  cornerRadius: 14,
});

export const EFFECTS = Object.freeze({
  towerRecoilScale: 0.88,
  towerRecoilMs: 70,
  buttonPressScale: 0.94,
  buttonPressMs: 60,
  splashMs: 260,
  splashStartScale: 0.3,
  popMs: 220,
  popScale: 1.4,
  projectileSpinPerSecond: 8,
  hitFlashMs: 70,
  towerIdleBob: 3,
  towerIdleMs: 1100,
  towerSquash: Object.freeze({ scaleX: 1.18, scaleY: 0.78, durationMs: 80 }),
  towerLeanRadians: 0.16,
  puffCount: 7,
  puffLifespanMs: 420,
  juiceDropletCount: 9,
  juiceLifespanMs: 380,
  stainFadeMs: 1600,
  stainAlpha: 0.45,
  coinFlyMs: 650,
  rewardTextRiseMs: 700,
  basketShakeMs: 60,
  waveBannerMs: 1500,
  screenShakeMs: 140,
});
