import Phaser from 'phaser';
import { COLORS, FONT } from '../constants/game';

export interface TextStyleOptions {
  readonly size: number;
  readonly color?: string;
  readonly hasOutline?: boolean;
  readonly align?: 'left' | 'center' | 'right';
}

/** One place that decides how text looks, so every label in the game matches. */
export function textStyle(options: TextStyleOptions): Phaser.Types.GameObjects.Text.TextStyle {
  const outline = options.hasOutline ? { stroke: COLORS.textOutline, strokeThickness: FONT.outlineThickness } : {};
  return {
    fontFamily: FONT.family,
    fontSize: `${options.size}px`,
    fontStyle: 'bold',
    color: options.color ?? COLORS.textLight,
    align: options.align ?? 'center',
    ...outline,
  };
}
