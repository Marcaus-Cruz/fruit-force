import Phaser from 'phaser';
import { OUTLINE, circle, ellipse, line, paintPartsTexture, rect, style, type Part } from './shapes';

/** Scenery and effect pictures that are not towers or bugs. Each is painted once at boot, like the shapes. */
export const PROPS = Object.freeze({
  tree: 'prop-tree',
  bush: 'prop-bush',
  rock: 'prop-rock',
  flowerPink: 'prop-flower-pink',
  flowerYellow: 'prop-flower-yellow',
  tuft: 'prop-tuft',
  pebble: 'prop-pebble',
  buildPlot: 'prop-build-plot',
  towerStump: 'prop-tower-stump',
  shadow: 'prop-shadow',
  puff: 'prop-puff',
  droplet: 'prop-droplet',
  coin: 'prop-coin',
  leaf: 'prop-leaf',
  rallyFlag: 'prop-rally-flag',
  noEntry: 'prop-no-entry',
});
export type PropKey = (typeof PROPS)[keyof typeof PROPS];

interface PropDefinition {
  readonly radius: number;
  /** How far the drawing reaches past its radius, so the texture is big enough. */
  readonly extentPerRadius?: number;
  readonly parts: readonly Part[];
}

const COLORS = Object.freeze({
  leafGreen: 0x5aa83a,
  leafDark: 0x3f8a2c,
  bark: 0x7a4f2a,
  stumpTop: 0xd9a86c,
  stumpRing: 0xb07f48,
  stone: 0xa9a294,
  stoneDark: 0x847c6e,
  plotDirt: 0x6b4a2b,
  grassBlade: 0x7fc24a,
  petalPink: 0xff8fb1,
  petalYellow: 0xffe066,
  flowerCenter: 0xffb703,
  gold: 0xffc93c,
  goldDark: 0xd9961a,
  autumnLeaf: 0xe9a23b,
  flagCloth: 0xffd23f,
  pole: 0x7a4f2a,
  warningRed: 0xe63946,
  white: 0xffffff,
  black: 0x000000,
});

const PLOT_STONE_COUNT = 12;
const PLOT_RING = Object.freeze({ width: 2.1, height: 1.3, stoneWidth: 0.42, stoneHeight: 0.3 });

function plotStones(): readonly Part[] {
  return Array.from({ length: PLOT_STONE_COUNT }).map((_, index) => {
    const angle = (index / PLOT_STONE_COUNT) * Math.PI * 2;
    const tone = index % 2 === 0 ? COLORS.stone : COLORS.stoneDark;
    return ellipse(Math.cos(angle) * PLOT_RING.width * 0.5, Math.sin(angle) * PLOT_RING.height * 0.5, PLOT_RING.stoneWidth, PLOT_RING.stoneHeight, style(tone, { isShaded: true }));
  });
}

function flower(petalColor: number): readonly Part[] {
  const petals = Array.from({ length: 5 }).map((_, index) => {
    const angle = (index / 5) * Math.PI * 2;
    return circle(Math.cos(angle) * 0.45, Math.sin(angle) * 0.45, 0.4, style(petalColor, { isShaded: true, isOutlined: false }));
  });
  return [...petals, circle(0, 0, 0.3, style(COLORS.flowerCenter, { isOutlined: false }))];
}

export const PROP_DEFINITIONS: Readonly<Record<PropKey, PropDefinition>> = Object.freeze({
  [PROPS.tree]: {
    radius: 40,
    extentPerRadius: 1.2,
    parts: [
      ellipse(0, 0.78, 1.3, 0.45, style(COLORS.black, { alpha: 0.22, isOutlined: false })),
      rect(0, 0.55, 0.32, 0.5, style(COLORS.bark, { isShaded: true })),
      circle(-0.45, 0.05, 0.5, style(COLORS.leafGreen, { isShaded: true })),
      circle(0.45, 0.05, 0.5, style(COLORS.leafGreen, { isShaded: true })),
      circle(0, -0.3, 0.62, style(COLORS.leafGreen, { isShaded: true, hasShine: true })),
      circle(-0.15, 0.15, 0.08, style(COLORS.leafDark, { isOutlined: false })),
      circle(0.3, -0.05, 0.07, style(COLORS.leafDark, { isOutlined: false })),
    ],
  },
  [PROPS.bush]: {
    radius: 22,
    parts: [
      ellipse(0, 0.55, 1.8, 0.5, style(COLORS.black, { alpha: 0.2, isOutlined: false })),
      circle(-0.5, 0.15, 0.5, style(COLORS.leafDark, { isShaded: true })),
      circle(0.5, 0.15, 0.5, style(COLORS.leafDark, { isShaded: true })),
      circle(0, -0.1, 0.6, style(COLORS.leafGreen, { isShaded: true, hasShine: true })),
    ],
  },
  [PROPS.rock]: {
    radius: 16,
    parts: [
      ellipse(0.1, 0.45, 1.8, 0.6, style(COLORS.black, { alpha: 0.2, isOutlined: false })),
      ellipse(0, 0, 1.7, 1.15, style(COLORS.stone, { isShaded: true, hasShine: true })),
      ellipse(0.55, 0.25, 0.8, 0.6, style(COLORS.stoneDark, { isShaded: true })),
    ],
  },
  [PROPS.flowerPink]: { radius: 7, parts: flower(COLORS.petalPink) },
  [PROPS.flowerYellow]: { radius: 7, parts: flower(COLORS.petalYellow) },
  [PROPS.tuft]: {
    radius: 12,
    parts: [-0.45, 0, 0.45].map((offsetX, index) =>
      line(offsetX * 0.6, 0.9, offsetX, index === 1 ? -0.9 : -0.45, 0.16, style(COLORS.grassBlade, { isOutlined: false })),
    ),
  },
  [PROPS.pebble]: {
    radius: 5,
    parts: [ellipse(0, 0, 1.6, 1.1, style(COLORS.stoneDark, { isOutlined: false, alpha: 0.7 }))],
  },
  [PROPS.buildPlot]: {
    radius: 40,
    extentPerRadius: 1.3,
    parts: [ellipse(0, 0, PLOT_RING.width, PLOT_RING.height, style(COLORS.plotDirt, { isShaded: true })), ...plotStones()],
  },
  [PROPS.towerStump]: {
    radius: 34,
    parts: [
      ellipse(0, 0.42, 1.6, 0.62, style(COLORS.bark, { isShaded: true })),
      rect(0, 0.21, 1.6, 0.42, style(COLORS.bark, { isOutlined: false })),
      line(-0.8, 0, -0.8, 0.42, 0.06, style(OUTLINE.color, { isOutlined: false })),
      line(0.8, 0, 0.8, 0.42, 0.06, style(OUTLINE.color, { isOutlined: false })),
      line(-0.35, 0.3, -0.35, 0.68, 0.05, style(OUTLINE.color, { isOutlined: false, alpha: 0.35 })),
      line(0.3, 0.32, 0.3, 0.7, 0.05, style(OUTLINE.color, { isOutlined: false, alpha: 0.35 })),
      ellipse(0, 0, 1.6, 0.62, style(COLORS.stumpTop)),
      ellipse(0, 0, 1.05, 0.4, style(COLORS.stumpRing, { isOutlined: false, alpha: 0.6 })),
      ellipse(0, 0, 0.92, 0.32, style(COLORS.stumpTop, { isOutlined: false })),
      ellipse(0, 0, 0.45, 0.16, style(COLORS.stumpRing, { isOutlined: false, alpha: 0.6 })),
    ],
  },
  [PROPS.shadow]: {
    radius: 20,
    extentPerRadius: 1,
    parts: [ellipse(0, 0, 2, 0.9, style(COLORS.black, { alpha: 0.28, isOutlined: false }))],
  },
  [PROPS.puff]: {
    radius: 10,
    extentPerRadius: 1,
    parts: [circle(0, 0, 1, style(COLORS.white, { isOutlined: false }))],
  },
  [PROPS.droplet]: {
    radius: 5,
    extentPerRadius: 1,
    parts: [circle(0, 0, 1, style(COLORS.white, { isOutlined: false }))],
  },
  [PROPS.coin]: {
    radius: 11,
    parts: [
      circle(0, 0, 1, style(COLORS.gold, { isShaded: true, hasShine: true })),
      circle(0, 0, 0.55, style(COLORS.goldDark, { isOutlined: false, alpha: 0.6 })),
      circle(0, 0, 0.42, style(COLORS.gold, { isOutlined: false })),
    ],
  },
  [PROPS.rallyFlag]: {
    radius: 14,
    parts: [
      ellipse(0, 0.95, 0.9, 0.3, style(COLORS.black, { alpha: 0.25, isOutlined: false })),
      line(-0.35, 0.95, -0.35, -1, 0.16, style(COLORS.pole)),
      rect(0.15, -0.68, 1, 0.62, style(COLORS.flagCloth, { isShaded: true })),
      circle(-0.35, -1, 0.14, style(COLORS.flagCloth)),
    ],
  },
  [PROPS.noEntry]: {
    radius: 12,
    parts: [line(-0.8, -0.8, 0.8, 0.8, 0.32, style(COLORS.warningRed)), line(-0.8, 0.8, 0.8, -0.8, 0.32, style(COLORS.warningRed))],
  },
  [PROPS.leaf]: {
    radius: 8,
    parts: [ellipse(0, 0, 1.8, 0.9, style(COLORS.autumnLeaf, { isShaded: true })), line(-0.9, 0, 0.8, 0, 0.1, style(COLORS.bark, { isOutlined: false, alpha: 0.6 }))],
  },
});

export function generatePropTextures(scene: Phaser.Scene): void {
  (Object.values(PROPS) as PropKey[]).forEach((propKey) => {
    const definition = PROP_DEFINITIONS[propKey];
    paintPartsTexture(scene, propKey, definition.parts, definition.radius, definition.extentPerRadius);
  });
}
