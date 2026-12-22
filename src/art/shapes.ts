import Phaser from 'phaser';

export const SHAPES = Object.freeze({
  grapeCluster: 'grape-cluster',
  lemon: 'lemon',
  melon: 'melon',
  seed: 'seed',
  ant: 'ant',
  beetle: 'beetle',
  fly: 'fly',
  bananaFactory: 'banana-factory',
  banana: 'banana',
  bananaPeeled: 'banana-peeled',
});
export type Shape = (typeof SHAPES)[keyof typeof SHAPES];

export interface Appearance {
  readonly shape: Shape;
  readonly bodyColor: number;
  readonly accentColor: number;
  readonly radius: number;
}

export interface PartStyle {
  readonly color: number;
  readonly alpha: number;
  /** Thick dark edge around the part, the main ingredient of the cartoon look. */
  readonly isOutlined: boolean;
  /** Darker lower-right crescent, so round things look round. */
  readonly isShaded: boolean;
  /** A soft white shine at the upper left. */
  readonly hasShine: boolean;
}

/**
 * One piece of a drawing, in units of the drawing's radius (1 = radius), centered on the texture.
 * Parts are drawn in order, each with its outline first and then its fill, so later parts sit on top.
 */
export type Part =
  | { readonly kind: 'circle'; readonly x: number; readonly y: number; readonly r: number; readonly style: PartStyle }
  | { readonly kind: 'ellipse'; readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly style: PartStyle }
  | { readonly kind: 'rect'; readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly style: PartStyle }
  | {
      readonly kind: 'arc';
      readonly x: number;
      readonly y: number;
      readonly r: number;
      readonly startDegrees: number;
      readonly endDegrees: number;
      readonly width: number;
      readonly style: PartStyle;
    }
  | { readonly kind: 'line'; readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number; readonly width: number; readonly style: PartStyle };

/** Draws one frame of a shape. `phase` runs from 0 to 1 across the shape's frames, for walk cycles and wing flaps. */
export type PartsPainter = (appearance: Appearance, phase: number) => readonly Part[];

export interface ShapeDefinition {
  readonly frameCount: number;
  readonly paint: PartsPainter;
}

export const OUTLINE = Object.freeze({ color: 0x2a1a12, widthPerRadius: 0.11, minWidth: 2, maxWidth: 4 });
const SHADING = Object.freeze({ darkenTo: 0.68, litScale: 0.84, litOffset: -0.09 });
const SHINE = Object.freeze({ color: 0xffffff, alpha: 0.5, offsetX: -0.38, offsetY: -0.42, width: 0.42, height: 0.26 });
const TEXTURE = Object.freeze({ extentPerRadius: 1.25, padding: 4 });
const FULL_TURN = Math.PI * 2;

export const PALETTE = Object.freeze({
  white: 0xffffff,
  pupil: 0x2a1a12,
  bugEye: 0xff4d3d,
  stem: 0x6d4c2f,
  bananaTip: 0x5a3d1e,
  bananaFlesh: 0xfff4c8,
  blade: 0xdfe6ea,
  roof: 0xb5452f,
  chimney: 0x8d8d8d,
  door: 0x4a2f17,
});

const STYLE_DEFAULTS: PartStyle = Object.freeze({ color: PALETTE.white, alpha: 1, isOutlined: true, isShaded: false, hasShine: false });

export function style(color: number, overrides: Partial<Omit<PartStyle, 'color'>> = {}): PartStyle {
  return Object.freeze({ ...STYLE_DEFAULTS, ...overrides, color });
}

export const circle = (x: number, y: number, r: number, partStyle: PartStyle): Part => ({ kind: 'circle', x, y, r, style: partStyle });
export const ellipse = (x: number, y: number, w: number, h: number, partStyle: PartStyle): Part => ({ kind: 'ellipse', x, y, w, h, style: partStyle });
export const rect = (x: number, y: number, w: number, h: number, partStyle: PartStyle): Part => ({ kind: 'rect', x, y, w, h, style: partStyle });
export const arc = (x: number, y: number, r: number, startDegrees: number, endDegrees: number, width: number, partStyle: PartStyle): Part => ({
  kind: 'arc',
  x,
  y,
  r,
  startDegrees,
  endDegrees,
  width,
  style: partStyle,
});
export const line = (x1: number, y1: number, x2: number, y2: number, width: number, partStyle: PartStyle): Part => ({
  kind: 'line',
  x1,
  y1,
  x2,
  y2,
  width,
  style: partStyle,
});

export function darken(color: number, factor: number): number {
  const channel = (shift: number) => Math.min(255, Math.round(((color >> shift) & 0xff) * factor)) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** Two little eyes looking at the player. */
function fruitEyes(x: number, y: number, spacing: number, size: number): readonly Part[] {
  return [-1, 1].flatMap((side) => [
    ellipse(x + side * spacing, y, size, size * 1.25, style(PALETTE.white, { isOutlined: false })),
    circle(x + side * spacing + size * 0.1, y + size * 0.14, size * 0.3, style(PALETTE.pupil, { isOutlined: false })),
  ]);
}

/** Legs in pairs along the body; each pair swings opposite to its neighbours, like a real six-legged walk. */
function walkingLegs(appearance: Appearance, phase: number, offsets: readonly number[], reach: number, swing: number): readonly Part[] {
  const legStyle = style(appearance.accentColor);
  return offsets.flatMap((offsetX, pairIndex) => {
    const stride = Math.sin(phase * FULL_TURN + pairIndex * Math.PI) * swing;
    return [-1, 1].map((side) => line(offsetX, 0, offsetX + stride * side - 0.12, side * reach, 0.12, legStyle));
  });
}

/** Two little crosses: the classic knocked-out look. */
function knockedOutEyes(x: number, y: number, spacing: number, size: number): readonly Part[] {
  const crossStyle = style(PALETTE.pupil, { isOutlined: false });
  return [-1, 1].flatMap((side) => {
    const eyeX = x + side * spacing;
    return [line(eyeX - size, y - size, eyeX + size, y + size, size * 0.55, crossStyle), line(eyeX - size, y + size, eyeX + size, y - size, size * 0.55, crossStyle)];
  });
}

const GRAPE_OFFSETS = Object.freeze([
  Object.freeze({ x: -0.42, y: -0.28 }),
  Object.freeze({ x: 0.42, y: -0.28 }),
  Object.freeze({ x: -0.24, y: 0.36 }),
  Object.freeze({ x: 0.24, y: 0.36 }),
  Object.freeze({ x: 0, y: 0 }),
]);
const MELON_STRIPE_OFFSETS = Object.freeze([-0.58, -0.2, 0.2, 0.58]);
const ANT_LEG_OFFSETS = Object.freeze([-0.2, 0.08, 0.32]);
const BEETLE_LEG_OFFSETS = Object.freeze([-0.35, 0.05, 0.4]);

export const SHAPE_DEFINITIONS: Readonly<Record<Shape, ShapeDefinition>> = Object.freeze({
  [SHAPES.grapeCluster]: {
    frameCount: 1,
    paint: (appearance) => [
      line(0.05, -0.62, 0.15, -0.92, 0.12, style(PALETTE.stem)),
      ellipse(0.38, -0.78, 0.55, 0.26, style(appearance.accentColor, { isShaded: true })),
      ...GRAPE_OFFSETS.map((offset) => circle(offset.x, offset.y, 0.4, style(appearance.bodyColor, { isShaded: true, hasShine: true }))),
      ...fruitEyes(0, -0.02, 0.15, 0.2),
    ],
  },
  [SHAPES.lemon]: {
    frameCount: 1,
    paint: (appearance) => [
      ellipse(-0.88, 0.02, 0.36, 0.3, style(appearance.bodyColor, { isShaded: true })),
      ellipse(0.88, -0.02, 0.36, 0.3, style(appearance.bodyColor, { isShaded: true })),
      ellipse(0, 0, 1.85, 1.4, style(appearance.bodyColor, { isShaded: true, hasShine: true })),
      ellipse(0.18, -0.74, 0.55, 0.24, style(appearance.accentColor, { isShaded: true })),
      ...fruitEyes(0, 0.02, 0.24, 0.26),
    ],
  },
  [SHAPES.melon]: {
    frameCount: 1,
    paint: (appearance) => [
      circle(0, 0, 0.98, style(appearance.bodyColor, { isShaded: true })),
      ...MELON_STRIPE_OFFSETS.map((offset) =>
        ellipse(offset, 0.02, 0.15, 2 * 0.86 * Math.sqrt(1 - offset * offset), style(appearance.accentColor, { isOutlined: false, alpha: 0.85 })),
      ),
      ellipse(SHINE.offsetX, SHINE.offsetY, SHINE.width, SHINE.height, style(SHINE.color, { alpha: SHINE.alpha, isOutlined: false })),
      ...fruitEyes(0, 0.05, 0.26, 0.28),
    ],
  },
  [SHAPES.seed]: {
    frameCount: 1,
    paint: (appearance) => [circle(0, 0, 0.9, style(appearance.bodyColor, { isShaded: true, hasShine: true }))],
  },
  [SHAPES.ant]: {
    frameCount: 4,
    paint: (appearance, phase) => {
      const antennaWave = Math.sin(phase * FULL_TURN) * 0.08;
      const antennaStyle = style(appearance.accentColor);
      return [
        ...walkingLegs(appearance, phase, ANT_LEG_OFFSETS, 0.78, 0.22),
        line(0.82, -0.12, 1.1, -0.4 + antennaWave, 0.08, antennaStyle),
        line(0.82, 0.12, 1.1, 0.4 - antennaWave, 0.08, antennaStyle),
        circle(-0.5, 0, 0.44, style(appearance.bodyColor, { isShaded: true, hasShine: true })),
        circle(0.1, 0, 0.27, style(appearance.bodyColor, { isShaded: true })),
        circle(0.62, 0, 0.32, style(appearance.bodyColor, { isShaded: true, hasShine: true })),
        circle(0.78, -0.15, 0.09, style(PALETTE.bugEye, { isOutlined: false })),
        circle(0.78, 0.15, 0.09, style(PALETTE.bugEye, { isOutlined: false })),
      ];
    },
  },
  [SHAPES.beetle]: {
    frameCount: 4,
    paint: (appearance, phase) => [
      ...walkingLegs(appearance, phase, BEETLE_LEG_OFFSETS, 0.85, 0.16),
      circle(0.78, 0, 0.32, style(appearance.accentColor, { isShaded: true })),
      circle(0.92, -0.14, 0.07, style(PALETTE.bugEye, { isOutlined: false })),
      circle(0.92, 0.14, 0.07, style(PALETTE.bugEye, { isOutlined: false })),
      ellipse(-0.08, 0, 1.65, 1.45, style(appearance.bodyColor, { isShaded: true, hasShine: true })),
      line(-0.86, 0, 0.66, 0, 0.07, style(appearance.accentColor, { isOutlined: false })),
      circle(-0.4, -0.35, 0.1, style(appearance.accentColor, { isOutlined: false, alpha: 0.7 })),
      circle(-0.4, 0.35, 0.1, style(appearance.accentColor, { isOutlined: false, alpha: 0.7 })),
    ],
  },
  [SHAPES.fly]: {
    frameCount: 3,
    paint: (appearance, phase) => {
      const flap = 0.35 + 0.45 * Math.abs(Math.cos(phase * Math.PI));
      const wingStyle = style(appearance.accentColor, { alpha: 0.6 });
      return [
        ellipse(-0.2, -0.5, 1.1, flap, wingStyle),
        ellipse(-0.2, 0.5, 1.1, flap, wingStyle),
        ellipse(0, 0, 1.5, 0.82, style(appearance.bodyColor, { isShaded: true, hasShine: true })),
        circle(0.62, -0.22, 0.2, style(PALETTE.bugEye, { isShaded: true })),
        circle(0.62, 0.22, 0.2, style(PALETTE.bugEye, { isShaded: true })),
      ];
    },
  },
  [SHAPES.bananaFactory]: {
    frameCount: 1,
    paint: (appearance) => [
      rect(0.5, -0.62, 0.26, 0.45, style(PALETTE.chimney)),
      rect(0, 0.18, 1.5, 1.0, style(appearance.accentColor)),
      line(-0.75, 0.0, 0.75, 0.0, 0.04, style(PALETTE.door, { isOutlined: false, alpha: 0.4 })),
      line(-0.75, 0.35, 0.75, 0.35, 0.04, style(PALETTE.door, { isOutlined: false, alpha: 0.4 })),
      rect(0, -0.42, 1.75, 0.34, style(PALETTE.roof)),
      rect(0, 0.45, 0.42, 0.46, style(PALETTE.door)),
      arc(-0.55, 0.1, 0.5, -40, 40, 0.22, style(appearance.bodyColor)),
      circle(0.38, 0.0, 0.15, style(PALETTE.bananaFlesh)),
    ],
  },
  [SHAPES.banana]: {
    frameCount: 1,
    paint: (appearance) => [
      line(0.35, 0.15, 0.85, -0.45, 0.1, style(PALETTE.blade)),
      line(0.28, 0.05, 0.48, 0.25, 0.08, style(appearance.accentColor)),
      arc(-0.95, 0, 1.0, -50, 50, 0.5, style(appearance.bodyColor, { isShaded: true })),
      circle(-0.3, -0.76, 0.1, style(appearance.accentColor, { isOutlined: false })),
      circle(-0.3, 0.76, 0.08, style(appearance.accentColor, { isOutlined: false })),
      ...fruitEyes(0.0, -0.2, 0.13, 0.2),
    ],
  },
  [SHAPES.bananaPeeled]: {
    frameCount: 1,
    paint: (appearance) => [
      ellipse(-0.5, 0.5, 0.9, 0.34, style(appearance.bodyColor, { isShaded: true })),
      ellipse(0.5, 0.5, 0.9, 0.34, style(appearance.bodyColor, { isShaded: true })),
      ellipse(0, 0.7, 0.34, 0.6, style(appearance.bodyColor, { isShaded: true })),
      ellipse(0, -0.05, 0.75, 1.2, style(PALETTE.bananaFlesh, { isShaded: true })),
      circle(0, -0.66, 0.08, style(appearance.accentColor, { isOutlined: false })),
      ...knockedOutEyes(0, -0.22, 0.17, 0.1),
      ellipse(0, 0.12, 0.14, 0.1, style(PALETTE.pupil, { isOutlined: false })),
    ],
  },
});

interface Canvas {
  readonly graphics: Phaser.GameObjects.Graphics;
  readonly center: number;
  readonly scale: number;
}

type PartDrawer = (canvas: Canvas, part: Part, grow: number, color: number, alpha: number) => void;

/** How each kind of part is filled. `grow` makes it bigger on every side, which is how outlines are drawn. */
const DRAWERS_BY_KIND: Readonly<Record<Part['kind'], PartDrawer>> = Object.freeze({
  circle: ({ graphics, center, scale }, part, grow, color, alpha) => {
    if (part.kind !== 'circle') return;
    graphics.fillStyle(color, alpha);
    graphics.fillCircle(center + part.x * scale, center + part.y * scale, part.r * scale + grow);
  },
  ellipse: ({ graphics, center, scale }, part, grow, color, alpha) => {
    if (part.kind !== 'ellipse') return;
    graphics.fillStyle(color, alpha);
    graphics.fillEllipse(center + part.x * scale, center + part.y * scale, part.w * scale + grow * 2, part.h * scale + grow * 2);
  },
  rect: ({ graphics, center, scale }, part, grow, color, alpha) => {
    if (part.kind !== 'rect') return;
    graphics.fillStyle(color, alpha);
    graphics.fillRect(center + (part.x - part.w / 2) * scale - grow, center + (part.y - part.h / 2) * scale - grow, part.w * scale + grow * 2, part.h * scale + grow * 2);
  },
  arc: ({ graphics, center, scale }, part, grow, color, alpha) => {
    if (part.kind !== 'arc') return;
    const width = part.width * scale + grow * 2;
    const centerX = center + part.x * scale;
    const centerY = center + part.y * scale;
    const radius = part.r * scale;
    const start = Phaser.Math.DegToRad(part.startDegrees);
    const end = Phaser.Math.DegToRad(part.endDegrees);
    graphics.lineStyle(width, color, alpha);
    graphics.beginPath();
    graphics.arc(centerX, centerY, radius, start, end, false);
    graphics.strokePath();
    graphics.fillStyle(color, alpha);
    [start, end].forEach((angle) => graphics.fillCircle(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius, width / 2));
  },
  line: ({ graphics, center, scale }, part, grow, color, alpha) => {
    if (part.kind !== 'line') return;
    const width = part.width * scale + grow * 2;
    const start = { x: center + part.x1 * scale, y: center + part.y1 * scale };
    const end = { x: center + part.x2 * scale, y: center + part.y2 * scale };
    graphics.lineStyle(width, color, alpha);
    graphics.lineBetween(start.x, start.y, end.x, end.y);
    graphics.fillStyle(color, alpha);
    graphics.fillCircle(start.x, start.y, width / 2);
    graphics.fillCircle(end.x, end.y, width / 2);
  },
});

/** A copy of the part, shrunk and nudged toward the upper left: the lit side drawn over a darker base. */
function litPart(part: Part): Part {
  const nudge = (halfSize: number) => halfSize * SHADING.litOffset;
  if (part.kind === 'circle') return { ...part, x: part.x + nudge(part.r), y: part.y + nudge(part.r), r: part.r * SHADING.litScale };
  if (part.kind === 'ellipse') {
    return { ...part, x: part.x + nudge(part.w / 2), y: part.y + nudge(part.h / 2), w: part.w * SHADING.litScale, h: part.h * SHADING.litScale };
  }
  if (part.kind === 'arc') return { ...part, x: part.x + nudge(part.width), y: part.y + nudge(part.width), width: part.width * SHADING.litScale };
  return part;
}

function shinePart(part: Part): Part | null {
  const shineStyle = style(SHINE.color, { alpha: SHINE.alpha, isOutlined: false });
  if (part.kind === 'circle') {
    return ellipse(part.x + part.r * SHINE.offsetX, part.y + part.r * SHINE.offsetY, part.r * SHINE.width * 2, part.r * SHINE.height * 2, shineStyle);
  }
  if (part.kind === 'ellipse') {
    const halfWidth = part.w / 2;
    const halfHeight = part.h / 2;
    return ellipse(part.x + halfWidth * SHINE.offsetX, part.y + halfHeight * SHINE.offsetY, halfWidth * SHINE.width * 2, halfHeight * SHINE.height * 2, shineStyle);
  }
  return null;
}

function paintPart(canvas: Canvas, part: Part, outlineWidth: number): void {
  const draw = DRAWERS_BY_KIND[part.kind];
  const { color, alpha, isOutlined, isShaded, hasShine } = part.style;
  if (isOutlined) draw(canvas, part, outlineWidth, OUTLINE.color, alpha);
  draw(canvas, part, 0, isShaded ? darken(color, SHADING.darkenTo) : color, alpha);
  if (isShaded) draw(canvas, litPart(part), 0, color, alpha);
  const shine = hasShine ? shinePart(part) : null;
  if (shine) paintPart(canvas, shine, outlineWidth);
}

function outlineWidthFor(radius: number): number {
  return Phaser.Math.Clamp(radius * OUTLINE.widthPerRadius, OUTLINE.minWidth, OUTLINE.maxWidth);
}

/** Paints parts into a texture once at boot, so the game needs no image files. */
export function paintPartsTexture(scene: Phaser.Scene, textureKey: string, parts: readonly Part[], radius: number, extentPerRadius: number = TEXTURE.extentPerRadius): void {
  const outlineWidth = outlineWidthFor(radius);
  const textureSize = Math.ceil(radius * 2 * extentPerRadius + outlineWidth * 2 + TEXTURE.padding * 2);
  const graphics = scene.make.graphics({}, false);
  const canvas: Canvas = { graphics, center: textureSize / 2, scale: radius };
  parts.forEach((part) => paintPart(canvas, part, outlineWidth));
  graphics.generateTexture(textureKey, textureSize, textureSize);
  graphics.destroy();
}

export function frameCountOf(appearance: Appearance): number {
  return SHAPE_DEFINITIONS[appearance.shape].frameCount;
}

/** Paints every frame of an appearance. Frame textures are named by `frameKey(index)`. */
export function generateShapeTextures(scene: Phaser.Scene, frameKey: (frameIndex: number) => string, appearance: Appearance): void {
  const definition = SHAPE_DEFINITIONS[appearance.shape];
  Array.from({ length: definition.frameCount }).forEach((_, frameIndex) =>
    paintPartsTexture(scene, frameKey(frameIndex), definition.paint(appearance, frameIndex / definition.frameCount), appearance.radius),
  );
}
