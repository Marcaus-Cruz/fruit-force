import Phaser from 'phaser';
import { COLORS, DEPTHS, FONT, GAME, LAYOUT, type Point } from '../constants/game';
import { textStyle } from './textStyle';

export interface ActionMenuOption {
  readonly title: string;
  readonly detail: string;
  readonly textureKey: string | null;
  readonly isAvailable: () => boolean;
  readonly onChoose: () => void;
}

interface MenuTile {
  readonly option: ActionMenuOption;
  readonly background: Phaser.GameObjects.Graphics;
  readonly content: Phaser.GameObjects.Container;
}

const UNAVAILABLE_CONTENT_ALPHA = 0.45;
const TILE_EDGE_THICKNESS = 3;
/** Vertical centers of the text lines, measured from the tile's middle. */
const TILE_TEXT_ROWS = Object.freeze({ titleBelowIcon: 18, titleWithoutIcon: -12, detail: 48 });

/** The pop-up row of choices shown above a build spot: towers to build, or what to do with a built tower. */
export class ActionMenu {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private tiles: MenuTile[] = [];
  private openSpotIndex: number | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(DEPTHS.actionMenu).setVisible(false);
  }

  isOpenFor(spotIndex: number): boolean {
    return this.openSpotIndex === spotIndex;
  }

  open(anchor: Point, spotIndex: number, options: readonly ActionMenuOption[]): void {
    this.close();
    this.openSpotIndex = spotIndex;
    this.container.setPosition(...this.menuCenter(anchor, options.length)).setVisible(true);
    const rowWidth = this.rowWidth(options.length);
    this.tiles = options.map((option, index) => {
      const tileX = -rowWidth / 2 + LAYOUT.menuTileWidth / 2 + index * (LAYOUT.menuTileWidth + LAYOUT.menuTileGap);
      return this.createTile(option, tileX);
    });
    this.refresh();
  }

  close(): void {
    this.container.removeAll(true);
    this.container.setVisible(false);
    this.tiles = [];
    this.openSpotIndex = null;
  }

  /** Re-checks which options are affordable; call when gold changes. */
  refresh(): void {
    this.tiles.forEach((tile) => this.drawTile(tile));
  }

  private createTile(option: ActionMenuOption, tileX: number): MenuTile {
    const background = this.scene.add.graphics();
    const icon = option.textureKey ? [this.createIcon(option.textureKey)] : [];
    const titleY = option.textureKey ? TILE_TEXT_ROWS.titleBelowIcon : TILE_TEXT_ROWS.titleWithoutIcon;
    const title = this.scene.add.text(0, titleY, option.title, textStyle({ size: FONT.sizes.tile, color: COLORS.textDark })).setOrigin(0.5);
    const detail = this.scene.add
      .text(0, TILE_TEXT_ROWS.detail, option.detail, textStyle({ size: FONT.sizes.tile, color: COLORS.textDark }))
      .setOrigin(0.5);
    const content = this.scene.add.container(0, 0, [...icon, title, detail]);
    const hitZone = this.scene.add.zone(0, 0, LAYOUT.menuTileWidth, LAYOUT.menuTileHeight).setInteractive({ useHandCursor: true });
    hitZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.choose(option));
    const tileContainer = this.scene.add.container(tileX, 0, [background, content, hitZone]);
    this.container.add(tileContainer);
    return { option, background, content };
  }

  private createIcon(textureKey: string): Phaser.GameObjects.Image {
    const icon = this.scene.add.image(0, -LAYOUT.menuTileHeight / 2 + LAYOUT.menuTileIconSize / 2 + 8, textureKey);
    const scale = LAYOUT.menuTileIconSize / Math.max(icon.width, icon.height);
    return icon.setScale(scale);
  }

  private choose(option: ActionMenuOption): void {
    if (!option.isAvailable()) return;
    this.close();
    option.onChoose();
  }

  private drawTile(tile: MenuTile): void {
    const isAvailable = tile.option.isAvailable();
    const left = -LAYOUT.menuTileWidth / 2;
    const top = -LAYOUT.menuTileHeight / 2;
    tile.background.clear();
    tile.background.fillStyle(isAvailable ? COLORS.tile : COLORS.tileDisabled);
    tile.background.fillRoundedRect(left, top, LAYOUT.menuTileWidth, LAYOUT.menuTileHeight, LAYOUT.cornerRadius);
    tile.background.lineStyle(TILE_EDGE_THICKNESS, COLORS.panelEdge);
    tile.background.strokeRoundedRect(left, top, LAYOUT.menuTileWidth, LAYOUT.menuTileHeight, LAYOUT.cornerRadius);
    tile.content.setAlpha(isAvailable ? 1 : UNAVAILABLE_CONTENT_ALPHA);
  }

  private rowWidth(optionCount: number): number {
    return optionCount * LAYOUT.menuTileWidth + (optionCount - 1) * LAYOUT.menuTileGap;
  }

  /** Above the spot when it fits under the HUD, otherwise below; always kept on screen. */
  private menuCenter(anchor: Point, optionCount: number): [number, number] {
    const halfWidth = this.rowWidth(optionCount) / 2;
    const distanceFromSpot = LAYOUT.buildSpotRadius + LAYOUT.menuOffsetFromSpot + LAYOUT.menuTileHeight / 2;
    const aboveY = anchor.y - distanceFromSpot;
    const fitsAbove = aboveY - LAYOUT.menuTileHeight / 2 >= LAYOUT.hudBarHeight + LAYOUT.screenMargin;
    const centerY = fitsAbove ? aboveY : anchor.y + distanceFromSpot;
    const centerX = Phaser.Math.Clamp(anchor.x, halfWidth + LAYOUT.screenMargin, GAME.width - halfWidth - LAYOUT.screenMargin);
    return [centerX, centerY];
  }
}
