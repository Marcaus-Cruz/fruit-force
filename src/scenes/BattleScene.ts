import Phaser from 'phaser';
import { flyCoinToGold, puffOfDust, splashJuice } from '../art/effects';
import { PROPS } from '../art/props';
import {
  addSwayingGrass,
  createRoutePath,
  drawBasket,
  drawMeadow,
  drawRoute,
  popFruitFromBasket,
  scatterDecor,
  startDriftingLeaves,
} from '../art/scenery';
import {
  BATTLE_PHASES,
  COLORS,
  DEPTHS,
  EFFECTS,
  FINISHED_BATTLE_PHASES,
  FONT,
  GAME,
  GAME_SPEEDS,
  LAYOUT,
  SCENE_KEYS,
  TEXTURE_KEYS,
  type BattlePhase,
  type Point,
} from '../constants/game';
import { TEXT } from '../constants/text';
import { ENEMIES } from '../data/enemies';
import { DEFAULT_LEVEL_ID, LEVELS, type LevelDefinition, type LevelId } from '../data/levels';
import { ALL_TOWER_TYPES, TOWERS, type TowerAttack, type TowerType } from '../data/towers';
import { Enemy } from '../objects/Enemy';
import { Projectile } from '../objects/Projectile';
import { Tower } from '../objects/Tower';
import { recordLevelResult } from '../systems/progress';
import { healthMultiplierForWave, scheduleWave, type ScheduledSpawn } from '../systems/waves';
import { ActionMenu, type ActionMenuOption } from '../ui/ActionMenu';
import { Hud } from '../ui/Hud';
import { textStyle } from '../ui/textStyle';

export interface BattleSceneData {
  readonly levelId?: LevelId;
}

const RANGE_PREVIEW = Object.freeze({ fillAlpha: 0.12, lineAlpha: 0.6, lineThickness: 3 });
const SPLASH_START_ALPHA = 0.35;
/** Choosing where a factory's fighters stand: the hint, the flag that pops where they go, and the X on a bad tap. */
const RALLY_MARKER = Object.freeze({
  hintOffsetBelowHud: 34,
  popStartScale: 0.3,
  popMs: 220,
  flagHoldMs: 700,
  noEntryHoldMs: 350,
  fadeMs: 300,
});
const SQUASH_ON_DEATH = Object.freeze({ scaleX: 1.4, scaleY: 0.3 });

export class BattleScene extends Phaser.Scene {
  private level!: LevelDefinition;
  private route!: Phaser.Curves.Path;
  private hud!: Hud;
  private actionMenu!: ActionMenu;
  private rangePreview!: Phaser.GameObjects.Graphics;
  private basket!: Phaser.GameObjects.Container;
  private phase: BattlePhase = BATTLE_PHASES.betweenWaves;
  private gold = 0;
  private lives = 0;
  private wavesCleared = 0;
  private battleClockMs = 0;
  private waveClockMs = 0;
  private speedIndex = 0;
  private isPaused = false;
  private spawnQueue: ScheduledSpawn[] = [];
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private towerBySpotIndex = new Map<number, Tower>();
  /** The factory whose fighters the player is placing, waiting for a tap on the road. */
  private rallyingTower: Tower | null = null;
  private rallyHint!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: SCENE_KEYS.battle });
  }

  /** Phaser reuses the scene object on restart, so every bit of battle state is reset here. */
  init(data: BattleSceneData): void {
    this.level = LEVELS[data.levelId ?? DEFAULT_LEVEL_ID] ?? LEVELS[DEFAULT_LEVEL_ID];
    this.phase = BATTLE_PHASES.betweenWaves;
    this.gold = this.level.startingGold;
    this.lives = this.level.startingLives;
    this.wavesCleared = 0;
    this.battleClockMs = 0;
    this.waveClockMs = 0;
    this.speedIndex = 0;
    this.isPaused = false;
    this.spawnQueue = [];
    this.enemies = [];
    this.projectiles = [];
    this.towerBySpotIndex = new Map();
    this.rallyingTower = null;
  }

  create(): void {
    const basketPosition = this.level.route[this.level.route.length - 1];
    drawMeadow(this, this.level.id);
    addSwayingGrass(this, this.level.route, this.level.id);
    scatterDecor(this, this.level.route, this.level.buildSpots, this.level.id);
    drawRoute(this, this.level.route, this.level.id);
    this.basket = drawBasket(this, basketPosition);
    startDriftingLeaves(this);
    this.route = createRoutePath(this.level.route);
    this.rangePreview = this.add.graphics().setDepth(DEPTHS.rangePreview);
    this.createBuildSpots();
    this.actionMenu = new ActionMenu(this);
    this.hud = new Hud(this, {
      onStartWave: () => this.startNextWave(),
      onToggleSpeed: () => this.cycleSpeed(),
      onTogglePause: () => this.togglePause(),
      onPlayAgain: () => this.scene.restart({ levelId: this.level.id } satisfies BattleSceneData),
      onBackToMenu: () => this.scene.start(SCENE_KEYS.menu),
    });
    this.rallyHint = this.add
      .text(GAME.width / 2, LAYOUT.hudBarHeight + RALLY_MARKER.hintOffsetBelowHud, TEXT.rallyHint, textStyle({ size: FONT.sizes.body, hasOutline: true }))
      .setOrigin(0.5)
      .setDepth(DEPTHS.hud)
      .setVisible(false);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer, pressedObjects: Phaser.GameObjects.GameObject[]) => {
      if (pressedObjects.length > 0) return;
      if (this.rallyingTower) return this.placeRallyPoint(this.rallyingTower, { x: pointer.worldX, y: pointer.worldY });
      this.closeMenus();
    });
    this.hud.setSpeed(GAME_SPEEDS[this.speedIndex]);
    this.hud.setPaused(this.isPaused);
    this.hud.showWaveReady(this.wavesCleared + 1);
    this.refreshStats();
  }

  update(_time: number, frameDeltaMs: number): void {
    if (FINISHED_BATTLE_PHASES.includes(this.phase) || this.isPaused) return;
    const deltaMs = Math.min(frameDeltaMs, GAME.maxFrameDeltaMs) * GAME_SPEEDS[this.speedIndex];
    this.battleClockMs += deltaMs;
    this.spawnDueEnemies(deltaMs);
    this.enemies.forEach((enemy) => enemy.advance(deltaMs, this.battleClockMs));
    this.towerBySpotIndex.forEach((tower) =>
      tower.update(deltaMs, this.enemies, (firingTower, attack, target) => this.fire(firingTower, attack, target)),
    );
    this.advanceProjectiles(deltaMs);
    this.removeFinishedEnemies();
    this.checkWaveOutcome();
  }

  private createBuildSpots(): void {
    this.level.buildSpots.forEach((spot, spotIndex) => {
      this.add.image(spot.x, spot.y, PROPS.buildPlot).setDepth(DEPTHS.buildSpots);
      this.add
        .zone(spot.x, spot.y, LAYOUT.buildSpotTouchSize, LAYOUT.buildSpotTouchSize)
        .setDepth(DEPTHS.buildSpots)
        .setInteractive({ useHandCursor: true })
        .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.onSpotPressed(spotIndex));
    });
  }

  private onSpotPressed(spotIndex: number): void {
    const isFinished = FINISHED_BATTLE_PHASES.includes(this.phase);
    const tower = this.towerBySpotIndex.get(spotIndex);
    if (isFinished) return;
    const wasRallyingHere = this.rallyingTower !== null && this.rallyingTower === tower;
    if (this.rallyingTower) this.closeMenus();
    if (wasRallyingHere) return;
    if (this.actionMenu.isOpenFor(spotIndex)) return this.closeMenus();
    if (tower) return this.openTowerMenu(spotIndex, tower);
    return this.openBuildMenu(spotIndex);
  }

  private openBuildMenu(spotIndex: number): void {
    const spot = this.level.buildSpots[spotIndex];
    const options: ActionMenuOption[] = ALL_TOWER_TYPES.map((towerType) => {
      const tower = TOWERS[towerType];
      return {
        title: tower.text.label,
        detail: TEXT.cost(tower.cost),
        textureKey: TEXTURE_KEYS.tower(towerType),
        isAvailable: () => this.gold >= tower.cost,
        onChoose: () => this.buildTower(spotIndex, towerType),
      };
    });
    this.rangePreview.clear();
    this.actionMenu.open(spot, spotIndex, options);
  }

  private openTowerMenu(spotIndex: number, tower: Tower): void {
    const rallyOption: ActionMenuOption[] = tower.rallyArea
      ? [{ title: TEXT.rally, detail: TEXT.rallyDetail, textureKey: PROPS.rallyFlag, isAvailable: () => true, onChoose: () => this.startRallying(tower) }]
      : [];
    const options: ActionMenuOption[] = [
      ...rallyOption,
      { title: TEXT.sell, detail: TEXT.sellFor(tower.sellValue), textureKey: null, isAvailable: () => true, onChoose: () => this.sellTower(spotIndex) },
    ];
    this.showRange(tower.rangeCircle.center, tower.rangeCircle.radius);
    this.actionMenu.open(tower.spot, spotIndex, options);
  }

  private closeMenus(): void {
    this.actionMenu.close();
    this.rangePreview.clear();
    this.rallyingTower = null;
    this.rallyHint.setVisible(false);
  }

  /** Shows where the fighters may go and waits for the player to tap the road. */
  private startRallying(tower: Tower): void {
    const area = tower.rallyArea;
    if (!area) return;
    this.rallyingTower = tower;
    this.rallyHint.setVisible(true);
    this.showRange(area.center, area.radius);
  }

  private placeRallyPoint(tower: Tower, tapped: Point): void {
    const rallyPoint = tower.moveRallyPoint(tapped);
    if (!rallyPoint) return this.popMarker(PROPS.noEntry, tapped, RALLY_MARKER.noEntryHoldMs);
    this.popMarker(PROPS.rallyFlag, rallyPoint, RALLY_MARKER.flagHoldMs);
    this.closeMenus();
  }

  private popMarker(textureKey: string, at: Point, holdMs: number): void {
    const marker = this.add.image(at.x, at.y, textureKey).setDepth(DEPTHS.effects).setScale(RALLY_MARKER.popStartScale);
    this.tweens.chain({
      targets: marker,
      tweens: [
        { scale: 1, duration: RALLY_MARKER.popMs, ease: Phaser.Math.Easing.Back.Out },
        { alpha: 0, delay: holdMs, duration: RALLY_MARKER.fadeMs },
      ],
      onComplete: () => marker.destroy(),
    });
  }

  private buildTower(spotIndex: number, towerType: TowerType): void {
    const definition = TOWERS[towerType];
    const isOccupied = this.towerBySpotIndex.has(spotIndex);
    const canAfford = this.gold >= definition.cost;
    if (isOccupied || !canAfford) return;
    this.changeGold(-definition.cost);
    this.towerBySpotIndex.set(spotIndex, new Tower(this, definition, this.level.buildSpots[spotIndex], this.route));
    this.rangePreview.clear();
  }

  private sellTower(spotIndex: number): void {
    const tower = this.towerBySpotIndex.get(spotIndex);
    if (!tower) return;
    this.changeGold(tower.sellValue);
    tower.destroy();
    this.towerBySpotIndex.delete(spotIndex);
    this.rangePreview.clear();
  }

  private showRange(center: Point, range: number): void {
    this.rangePreview.clear();
    this.rangePreview.fillStyle(COLORS.rangePreview, RANGE_PREVIEW.fillAlpha);
    this.rangePreview.fillCircle(center.x, center.y, range);
    this.rangePreview.lineStyle(RANGE_PREVIEW.lineThickness, COLORS.rangePreview, RANGE_PREVIEW.lineAlpha);
    this.rangePreview.strokeCircle(center.x, center.y, range);
  }

  private startNextWave(): void {
    const wave = this.level.waves[this.wavesCleared];
    if (this.phase !== BATTLE_PHASES.betweenWaves || !wave) return;
    this.phase = BATTLE_PHASES.waveInProgress;
    this.spawnQueue = scheduleWave(wave);
    this.waveClockMs = 0;
    this.hud.showWaveInProgress();
    this.hud.showWaveBanner(this.wavesCleared + 1);
    this.refreshStats();
  }

  private spawnDueEnemies(deltaMs: number): void {
    if (this.phase !== BATTLE_PHASES.waveInProgress) return;
    this.waveClockMs += deltaMs;
    const healthMultiplier = healthMultiplierForWave(this.wavesCleared, this.level.healthGrowthPerWave);
    const dueSpawns = this.spawnQueue.filter((spawn) => spawn.atMs <= this.waveClockMs);
    this.spawnQueue = this.spawnQueue.slice(dueSpawns.length);
    dueSpawns.forEach((spawn) => this.enemies.push(new Enemy(this, ENEMIES[spawn.enemyType], this.route, healthMultiplier)));
  }

  private fire(tower: Tower, attack: TowerAttack, target: Enemy): void {
    this.projectiles.push(new Projectile(this, tower.definition, attack, tower.firePoint, target));
  }

  private advanceProjectiles(deltaMs: number): void {
    const landed = this.projectiles.filter((projectile) => projectile.advance(deltaMs));
    landed.forEach((projectile) => {
      this.resolveImpact(projectile);
      projectile.destroy();
    });
    this.projectiles = this.projectiles.filter((projectile) => !landed.includes(projectile));
  }

  private resolveImpact(projectile: Projectile): void {
    const { attack, impact, impactPoint } = projectile;
    const isSplash = attack.splashRadius > 0;
    const victims = isSplash ? this.enemiesWithin(impactPoint, attack.splashRadius) : this.directHitVictims(projectile);
    victims.forEach((enemy) => {
      enemy.takeDamage(attack.damage);
      if (attack.slow) enemy.applySlow(attack.slow, this.battleClockMs);
    });
    splashJuice(this, impactPoint, impact);
    if (isSplash) this.playSplash(impactPoint, attack.splashRadius, impact.juiceColor);
  }

  private directHitVictims(projectile: Projectile): Enemy[] {
    return projectile.target.isTargetable ? [projectile.target] : [];
  }

  private enemiesWithin(center: Point, radius: number): Enemy[] {
    return this.enemies.filter((enemy) => enemy.isTargetable && Phaser.Math.Distance.Between(center.x, center.y, enemy.x, enemy.y) <= radius);
  }

  private removeFinishedEnemies(): void {
    const defeated = this.enemies.filter((enemy) => !enemy.isAlive);
    const escaped = this.enemies.filter((enemy) => enemy.isAlive && enemy.hasReachedBasket);
    defeated.forEach((enemy) => {
      this.changeGold(enemy.definition.reward);
      this.playDefeat(enemy);
    });
    escaped.forEach((enemy) => {
      this.lives = Math.max(0, this.lives - enemy.definition.livesCost);
      popFruitFromBasket(this, this.basket, this.level.route[this.level.route.length - 1].x);
      enemy.destroy();
    });
    if (escaped.length > 0) this.refreshStats();
    this.enemies = this.enemies.filter((enemy) => !defeated.includes(enemy) && !escaped.includes(enemy));
  }

  private checkWaveOutcome(): void {
    const isOutOfLives = this.lives <= 0;
    const isWaveOver = this.phase === BATTLE_PHASES.waveInProgress && this.spawnQueue.length === 0 && this.enemies.length === 0;
    if (isOutOfLives) return this.finishBattle(BATTLE_PHASES.lost);
    if (!isWaveOver) return;
    const clearedWave = this.level.waves[this.wavesCleared];
    this.wavesCleared += 1;
    this.changeGold(clearedWave.clearBonus);
    if (this.wavesCleared >= this.level.waves.length) return this.finishBattle(BATTLE_PHASES.won);
    this.phase = BATTLE_PHASES.betweenWaves;
    this.hud.showWaveReady(this.wavesCleared + 1);
    this.refreshStats();
  }

  private finishBattle(phase: BattlePhase): void {
    const hasWon = phase === BATTLE_PHASES.won;
    this.phase = phase;
    this.closeMenus();
    recordLevelResult(this.level.id, this.wavesCleared, hasWon);
    this.refreshStats();
    this.hud.showResult({ hasWon, wavesCleared: this.wavesCleared, totalWaves: this.level.waves.length });
  }

  private cycleSpeed(): void {
    this.speedIndex = (this.speedIndex + 1) % GAME_SPEEDS.length;
    this.hud.setSpeed(GAME_SPEEDS[this.speedIndex]);
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;
    this.hud.setPaused(this.isPaused);
  }

  private changeGold(amount: number): void {
    this.gold += amount;
    this.refreshStats();
    this.actionMenu.refresh();
  }

  private refreshStats(): void {
    const totalWaves = this.level.waves.length;
    const waveNumber = Math.min(totalWaves, this.wavesCleared + 1);
    this.hud.setStats({ lives: this.lives, gold: this.gold, waveNumber, totalWaves });
  }

  private playSplash(center: Point, radius: number, color: number): void {
    const splash = this.add.circle(center.x, center.y, radius, color, SPLASH_START_ALPHA).setDepth(DEPTHS.stains).setScale(EFFECTS.splashStartScale);
    this.tweens.add({ targets: splash, scale: 1, alpha: 0, duration: EFFECTS.splashMs, onComplete: () => splash.destroy() });
  }

  /** The bug squashes flat, a puff of dust goes up, and its coin flies to the gold counter. */
  private playDefeat(enemy: Enemy): void {
    const where = { x: enemy.x, y: enemy.bodyY };
    puffOfDust(this, where);
    flyCoinToGold(this, where, this.hud.goldAnchor, enemy.definition.reward, () => this.hud.pulseGold());
    this.tweens.add({
      targets: enemy,
      scaleX: SQUASH_ON_DEATH.scaleX,
      scaleY: SQUASH_ON_DEATH.scaleY,
      alpha: 0,
      duration: EFFECTS.popMs,
      onComplete: () => enemy.destroy(),
    });
  }
}
