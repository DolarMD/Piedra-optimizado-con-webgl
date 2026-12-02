import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { getTreeSizeVisualScale, isTorchStructureKind, ITEM_DEFINITIONS, resolveEquipmentVisuals } from '../items';
import { generateMineRockForTile } from '../mine';
import { PET_SPECS } from '../pets';
import { getPrimordialStoneLore } from '../primordialStones';
import {
  GEM_ORE_VISUALS,
  GUIDE_APPEARANCE,
  getAnimalShadowWidth,
  getMineChunkMeta,
  getMonsterShadowMetrics,
  getMonsterTopOffset,
  getTreeCanopyHpOffset,
  isGemOre,
  snapRenderCoord,
} from '../renderer';
import { DROP_LIFETIME_SECONDS, getSwingPhaseRatios, type GameSimulation } from '../simulation';
import { forEachTileMapInRange, tileMapGet, tileMapSet } from '../spatialMap';
import type { AnimalEntity, EquipmentVisuals, MonsterEntity, PlacedStructure, TreeEntity, VillageRoof } from '../types';
import {
  BIOME_PALETTES,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getBiomeAt,
  getStructureAtTileFromMap,
  getWorldSitesInBounds,
} from '../world';
import type { BakedSprite, PixiTextureAtlas } from './textureAtlas';

function hexToNumber(hex: string): number {
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : 0xffffff;
}

import type { BiomeId, WorldSite } from '../types';

const WHITE_W = Texture.WHITE.orig.width || 16;
const WHITE_H = Texture.WHITE.orig.height || 16;

interface PooledSpriteEntry {
  sprite: Sprite;
  customTransform: boolean;
  alpha: number;
  tint: number;
  zIndex: number;
}

class SpritePool {
  readonly container: Container;
  private readonly entries: PooledSpriteEntry[] = [];
  private cursor = 0;
  private lastGeneration = -1;

  constructor(container: Container) {
    this.container = container;
  }

  beginFrame(generation = 0): void {
    if (generation !== this.lastGeneration) {
      this.lastGeneration = generation;
      for (let i = 0; i < this.entries.length; i++) {
        this.entries[i].sprite.texture = Texture.WHITE;
      }
    }
    this.cursor = 0;
  }

  acquireEntry(): PooledSpriteEntry {
    if (this.cursor < this.entries.length) {
      const entry = this.entries[this.cursor++];
      const sprite = entry.sprite;
      if (!sprite.visible) {
        sprite.visible = true;
      }
      if (entry.customTransform) {
        sprite.scale.set(1, 1);
        sprite.anchor.set(0, 0);
        sprite.rotation = 0;
        entry.customTransform = false;
      }
      if (entry.alpha !== 1) {
        sprite.alpha = 1;
        entry.alpha = 1;
      }
      if (entry.tint !== 0xffffff) {
        sprite.tint = 0xffffff;
        entry.tint = 0xffffff;
      }
      return entry;
    }
    const sprite = new Sprite(Texture.WHITE);
    sprite.anchor.set(0, 0);
    const entry: PooledSpriteEntry = {
      sprite,
      customTransform: false,
      alpha: 1,
      tint: 0xffffff,
      zIndex: 0,
    };
    this.entries.push(entry);
    this.container.addChild(sprite);
    this.cursor++;
    return entry;
  }

  endFrame(): void {
    for (let i = this.cursor; i < this.entries.length; i++) {
      const sprite = this.entries[i].sprite;
      if (sprite.visible) {
        sprite.visible = false;
      }
    }
  }

  destroy(): void {
    for (const entry of this.entries) {
      entry.sprite.destroy();
    }
    this.entries.length = 0;
  }
}

class GraphicsPool {
  readonly container: Container;
  private readonly items: Graphics[] = [];
  private cursor = 0;

  constructor(container: Container) {
    this.container = container;
  }

  beginFrame(): void {
    this.cursor = 0;
  }

  acquire(zIndex: number, alpha = 1): Graphics {
    if (this.cursor < this.items.length) {
      const g = this.items[this.cursor++];
      g.clear();
      g.visible = true;
      g.alpha = alpha;
      g.zIndex = zIndex;
      return g;
    }
    const g = new Graphics();
    g.alpha = alpha;
    g.zIndex = zIndex;
    this.items.push(g);
    this.container.addChild(g);
    this.cursor++;
    return g;
  }

  endFrame(): void {
    for (let i = this.cursor; i < this.items.length; i++) {
      this.items[i].visible = false;
    }
  }

  destroy(): void {
    for (const g of this.items) {
      g.destroy();
    }
    this.items.length = 0;
  }
}

interface PooledLabel {
  node: Text;
  text: string;
  fill: number;
  shadow: number;
}

class TextPool {
  readonly container: Container;
  private readonly items: PooledLabel[] = [];
  private cursor = 0;
  private resolution = 2;

  constructor(container: Container, initialScale: number) {
    this.container = container;
    this.resolution = Math.max(2, Math.round(initialScale));
  }

  beginFrame(renderScale: number): void {
    const targetRes = Math.max(2, Math.round(renderScale));
    if (targetRes !== this.resolution) {
      this.resolution = targetRes;
      for (const item of this.items) {
        item.node.resolution = targetRes;
      }
    }
    this.cursor = 0;
  }

  place(text: string, x: number, y: number, fill: number, shadow: number, zIndex: number): void {
    let entry: PooledLabel;
    if (this.cursor < this.items.length) {
      entry = this.items[this.cursor++];
      entry.node.visible = true;
    } else {
      const node = new Text({
        text: '',
        resolution: this.resolution,
        style: {
          fontFamily: '"Pixelify Sans", monospace',
          fontSize: 6,
          fontWeight: 'bold',
          fill,
          dropShadow: {
            color: shadow,
            alpha: 1,
            distance: 1,
            blur: 0,
            angle: Math.PI / 2,
          },
        },
      });
      node.anchor.set(0.5, 1);
      this.container.addChild(node);
      entry = { node, text: '', fill, shadow };
      this.items.push(entry);
      this.cursor++;
    }

    if (entry.text !== text) {
      entry.text = text;
      entry.node.text = text;
    }
    if (entry.fill !== fill) {
      entry.fill = fill;
      entry.node.style.fill = fill;
    }
    if (entry.shadow !== shadow) {
      entry.shadow = shadow;
      if (entry.node.style.dropShadow && typeof entry.node.style.dropShadow === 'object') {
        entry.node.style.dropShadow.color = shadow;
      }
    }
    entry.node.x = x;
    entry.node.y = y;
    entry.node.zIndex = zIndex;
  }

  endFrame(): void {
    for (let i = this.cursor; i < this.items.length; i++) {
      this.items[i].node.visible = false;
    }
  }

  destroy(): void {
    for (const item of this.items) {
      item.node.destroy();
    }
    this.items.length = 0;
  }
}

function drawDashedLine(
  g: Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  dashLen: number,
  gapLen: number,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len <= 0.001) return;
  const ux = dx / len;
  const uy = dy / len;
  const step = dashLen + gapLen;
  for (let d = 0; d < len; d += step) {
    const end = Math.min(len, d + dashLen);
    g.moveTo(x1 + ux * d, y1 + uy * d);
    g.lineTo(x1 + ux * end, y1 + uy * end);
  }
}

function drawDashedCircle(
  g: Graphics,
  cx: number,
  cy: number,
  radius: number,
  dashArcRad: number,
  gapArcRad: number,
): void {
  const full = Math.PI * 2;
  const step = dashArcRad + gapArcRad;
  g.beginPath();
  for (let a = 0; a < full; a += step) {
    const end = Math.min(full, a + dashArcRad);
    g.moveTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    g.arc(cx, cy, radius, a, end);
  }
}

function isBuildingIntact(roof: VillageRoof, sim: GameSimulation): boolean {
  if (roof.wallKeys.length === 0) return true;
  let intact = 0;
  for (const wk of roof.wallKeys) {
    if (sim.structuresByTile.has(wk)) intact++;
  }
  return intact >= Math.ceil(roof.wallKeys.length * 0.45);
}

function makeCharacterVisualKey(
  appearance: GameSimulation['playerAppearance'],
  eq: EquipmentVisuals,
): string {
  return `${appearance.hatColor}|${appearance.hatBandColor}|${appearance.shirtColor}|${appearance.skinColor}|${appearance.eyeStyle}|${appearance.eyeColor}|${appearance.hairStyle}|${appearance.hairColor}|${appearance.facialHair}|${appearance.faceDetail}|${appearance.bodyBuild}|${appearance.baseOutfitStyle}|${appearance.pantsColor}|${appearance.bootColor}|${appearance.starterHat}|${eq.head}|${eq.chest}|${eq.boots}|${eq.cape}|${eq.scarf}|${eq.goggles ? 1 : 0}|${eq.belt ? 1 : 0}|${eq.backpack ? 1 : 0}`;
}

const GUIDE_NPC_EQUIPMENT: EquipmentVisuals = {
  head: 'none',
  chest: 'traveler_tunic',
  boots: 'field_boots',
  cape: 'leaf_cloak',
  scarf: 'none',
  goggles: false,
  belt: true,
  backpack: false,
};

const PET_RENDER_SCRATCH: AnimalEntity = {
  id: 0,
  kind: 'fox',
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  facingAngle: 0,
  hp: 100,
  maxHp: 100,
  state: 'idle',
  stateTimer: 0,
  variant: 0,
  walkCycle: 0,
  hopZ: 0,
  hopVz: 0,
  grazeAmount: 0,
  tailPhase: 0,
  hitFlash: 0,
  invulnTimer: 0,
  sheared: false,
  shearedDay: 0,
  eggTimer: 0,
  provoked: false,
  active: true,
};

export class PixiEntityLayer {
  private readonly entityLayer: Container;
  private readonly fxLayer: Container;
  private readonly overheadLayer: Container;
  private readonly atlas: PixiTextureAtlas;

  private readonly dropsContainer: Container;
  private readonly canopiesContainer: Container;
  private readonly roofsContainer: Container;
  private readonly hpBarsContainer: Container;

  private readonly entityPool: SpritePool;
  private readonly graphicsPool: GraphicsPool;
  private readonly textPool: TextPool;
  private readonly dropPool: SpritePool;
  private readonly canopyPool: SpritePool;
  private readonly roofPool: SpritePool;
  private readonly hpBarPool: SpritePool;

  private readonly visibleTrees: TreeEntity[] = [];
  private readonly visibleRoofs: VillageRoof[] = [];
  private readonly visiblePrimordialStones: PlacedStructure[] = [];
  private readonly visibleGlowMushrooms: import('../types').GrassTuft[] = [];
  private visibleMineSites: WorldSite[] = [];

  private biomeCacheSeed = Number.NaN;
  private readonly biomeCacheTx = new Int32Array(2048).fill(0x7fffffff);
  private readonly biomeCacheTy = new Int32Array(2048).fill(0x7fffffff);
  private readonly biomeCacheVal: (BiomeId | undefined)[] = new Array(2048);

  constructor(
    entityLayer: Container,
    fxLayer: Container,
    overheadLayer: Container,
    atlas: PixiTextureAtlas,
    initialScale = 1,
  ) {
    this.entityLayer = entityLayer;
    this.fxLayer = fxLayer;
    this.overheadLayer = overheadLayer;
    this.atlas = atlas;

    this.dropsContainer = new Container({ label: 'dropsLayer' });
    this.fxLayer.addChildAt(this.dropsContainer, 0);

    this.canopiesContainer = new Container({ label: 'canopiesLayer' });
    this.roofsContainer = new Container({ label: 'roofsLayer' });
    this.hpBarsContainer = new Container({ label: 'overheadHpBarsLayer' });
    this.overheadLayer.addChild(this.canopiesContainer, this.roofsContainer, this.hpBarsContainer);

    this.entityPool = new SpritePool(this.entityLayer);
    this.graphicsPool = new GraphicsPool(this.entityLayer);
    this.textPool = new TextPool(this.entityLayer, initialScale);
    this.dropPool = new SpritePool(this.dropsContainer);
    this.canopyPool = new SpritePool(this.canopiesContainer);
    this.roofPool = new SpritePool(this.roofsContainer);
    this.hpBarPool = new SpritePool(this.hpBarsContainer);
  }

  getFrameVisibility(): {
    visibleRoofs: readonly VillageRoof[];
    visibleGlowMushrooms: readonly import('../types').GrassTuft[];
    visibleMineSites: readonly WorldSite[];
  } {
    return {
      visibleRoofs: this.visibleRoofs,
      visibleGlowMushrooms: this.visibleGlowMushrooms,
      visibleMineSites: this.visibleMineSites,
    };
  }

  private getCachedBiome(tx: number, ty: number, worldSeed: number): BiomeId {
    if (this.biomeCacheSeed !== worldSeed) {
      this.biomeCacheSeed = worldSeed;
      this.biomeCacheTx.fill(0x7fffffff);
    }
    const slot = ((tx * 73856093) ^ (ty * 19349663)) & 2047;
    if (this.biomeCacheTx[slot] === tx && this.biomeCacheTy[slot] === ty) {
      return this.biomeCacheVal[slot]!;
    }
    const biome = getBiomeAt(tx, ty, worldSeed);
    this.biomeCacheTx[slot] = tx;
    this.biomeCacheTy[slot] = ty;
    this.biomeCacheVal[slot] = biome;
    return biome;
  }

  private placeEntitySprite(
    texture: Texture,
    x: number,
    y: number,
    zIndex: number,
    alpha = 1,
    hasRotation = false,
  ): Sprite {
    const entry = this.entityPool.acquireEntry();
    const sprite = entry.sprite;
    if (sprite.texture !== texture) {
      sprite.texture = texture;
    }
    sprite.position.set(x, y);
    if (entry.zIndex !== zIndex) {
      sprite.zIndex = zIndex;
      entry.zIndex = zIndex;
    }
    if (alpha !== 1) {
      sprite.alpha = alpha;
      entry.alpha = alpha;
    }
    if (hasRotation) {
      entry.customTransform = true;
    }
    return sprite;
  }

  private placePivotedSprite(
    baked: BakedSprite,
    x: number,
    y: number,
    zIndex: number,
    scaleX = 1,
    scaleY = 1,
    alpha = 1,
  ): Sprite {
    const entry = this.entityPool.acquireEntry();
    const sprite = entry.sprite;
    if (sprite.texture !== baked.texture) {
      sprite.texture = baked.texture;
    }
    const w = baked.width ?? baked.texture.width;
    const h = baked.height ?? baked.texture.height;
    sprite.anchor.set(baked.ox / Math.max(1, w), baked.oy / Math.max(1, h));
    sprite.position.set(x, y);
    if (scaleX !== 1 || scaleY !== 1) {
      sprite.scale.set(scaleX, scaleY);
    }
    entry.customTransform = true;
    if (entry.zIndex !== zIndex) {
      sprite.zIndex = zIndex;
      entry.zIndex = zIndex;
    }
    if (alpha !== 1) {
      sprite.alpha = alpha;
      entry.alpha = alpha;
    }
    return sprite;
  }

  private placeEntityRect(
    x: number,
    y: number,
    w: number,
    h: number,
    tint: number,
    alpha: number,
    zIndex: number,
  ): void {
    const entry = this.entityPool.acquireEntry();
    const sprite = entry.sprite;
    if (sprite.texture !== Texture.WHITE) {
      sprite.texture = Texture.WHITE;
    }
    sprite.position.set(x, y);
    sprite.scale.set(w / WHITE_W, h / WHITE_H);
    entry.customTransform = true;
    if (tint !== 0xffffff) {
      sprite.tint = tint;
      entry.tint = tint;
    }
    if (alpha !== 1) {
      sprite.alpha = alpha;
      entry.alpha = alpha;
    }
    if (entry.zIndex !== zIndex) {
      sprite.zIndex = zIndex;
      entry.zIndex = zIndex;
    }
  }

  private placeFlippedRect(
    cx: number,
    cy: number,
    dir: number,
    lx: number,
    ly: number,
    w: number,
    h: number,
    tint: number,
    alpha: number,
    zIndex: number,
  ): void {
    this.placeEntityRect(
      dir >= 0 ? cx + lx : cx - lx - w,
      cy + ly,
      w,
      h,
      tint,
      alpha,
      zIndex,
    );
  }

  private placePooledSprite(
    pool: SpritePool,
    texture: Texture,
    x: number,
    y: number,
    alpha = 1,
    customScale = false,
  ): Sprite {
    const entry = pool.acquireEntry();
    const sprite = entry.sprite;
    if (sprite.texture !== texture) {
      sprite.texture = texture;
    }
    sprite.position.set(x, y);
    if (alpha !== 1) {
      sprite.alpha = alpha;
      entry.alpha = alpha;
    }
    if (customScale) {
      entry.customTransform = true;
    }
    return sprite;
  }

  private placePooledRect(
    pool: SpritePool,
    x: number,
    y: number,
    w: number,
    h: number,
    tint: number,
    alpha: number,
  ): void {
    const entry = pool.acquireEntry();
    const sprite = entry.sprite;
    if (sprite.texture !== Texture.WHITE) {
      sprite.texture = Texture.WHITE;
    }
    sprite.position.set(x, y);
    sprite.scale.set(w / WHITE_W, h / WHITE_H);
    entry.customTransform = true;
    if (tint !== 0xffffff) {
      sprite.tint = tint;
      entry.tint = tint;
    }
    if (alpha !== 1) {
      sprite.alpha = alpha;
      entry.alpha = alpha;
    }
  }

  private renderMonster(
    m: MonsterEntity,
    sim: GameSimulation,
    camX: number,
    camY: number,
    snap: (v: number) => number,
  ): void {
    const sx = snap(m.x - camX);
    const sy = snap(m.y - camY);
    const margin = m.kind === 'flash_sentinel' ? 148 : 56;
    if (sx < -margin || sx > WORLD_WIDTH + margin || sy < -margin || sy > WORLD_HEIGHT + margin) return;

    const dying = m.dyingTimer > 0;
    const isWindup = !dying && m.state === 'windup';
    const windupPulse = isWindup && Math.sin(m.animPhase * 9) > 0;
    const bodyAlpha = dying
      ? Math.min(1, Math.max(0.12, m.dyingTimer / 0.35))
      : (m.dayDespawnTimer ?? 0) > 0 && (m.dayDespawnTimer ?? 0) < 1.2
        ? Math.max(0.35, 0.48 + 0.52 * ((m.dayDespawnTimer ?? 0) / 1.2))
        : 1;

    const speed = Math.hypot(m.vx, m.vy);
    const isMoving = speed > 4;
    const bodyBob = isMoving
      ? Math.abs(Math.sin(m.walkCycle)) * 1.0
      : Math.sin(sim.time * 2.4 + m.id) * 0.25;
    const hop = Math.round(m.hopZ);
    const crouch = isWindup ? 1 : 0;
    const dir = Math.cos(m.facingAngle) >= -0.05 ? 1 : -1;

    // 1. Telegraph rings & sight lines (Pixi Graphics)
    if (isWindup) {
      const g = this.graphicsPool.acquire(m.y - 0.003, bodyAlpha);
      if (m.kind === 'flash_sentinel') {
        if (m.bossAttackMode === 'flash') {
          const curR = Math.max(18, m.bossFlashRadius ?? 28);
          const maxR = 132;
          drawDashedCircle(g, sx, sy - 6, maxR, 4 / maxR, 4 / maxR);
          g.stroke({ color: 0x9ef7ff, alpha: 0.42, width: 1 });

          g.beginPath();
          g.circle(sx, sy - 6, curR);
          g.fill({ color: 0x82f5ff, alpha: 0.12 });
          g.stroke({
            color: windupPulse ? 0xfff2a8 : 0x82f5ff,
            alpha: windupPulse ? 0.96 : 0.88,
            width: 1.5,
          });
        } else if (m.bossAttackMode === 'lunge') {
          const px = -Math.sin(m.attackAngle) * 11;
          const py = Math.cos(m.attackAngle) * 11;
          const tx = Math.cos(m.attackAngle) * 86;
          const ty = Math.sin(m.attackAngle) * 86;
          drawDashedLine(g, sx + px, sy + py, sx + px + tx, sy + py + ty, 4, 3);
          drawDashedLine(g, sx - px, sy - py, sx - px + tx, sy - py + ty, 4, 3);
          g.stroke({
            color: windupPulse ? 0xff7656 : 0xffce54,
            alpha: windupPulse ? 0.94 : 0.82,
            width: 1,
          });
        } else {
          const angles =
            (m.bossPhase ?? 1) === 2
              ? [-0.38, -0.19, 0, 0.19, 0.38]
              : [-0.26, 0, 0.26];
          for (const off of angles) {
            const ang = m.attackAngle + off;
            drawDashedLine(g, sx, sy - 10, sx + Math.cos(ang) * 68, sy - 10 + Math.sin(ang) * 68, 3, 3);
          }
          g.stroke({
            color: (m.bossPhase ?? 1) === 2 ? 0xffd966 : 0x8bf5ff,
            alpha: (m.bossPhase ?? 1) === 2 ? 0.86 : 0.84,
            width: 1,
          });
        }
      } else if (
        m.kind === 'spore_cap' ||
        m.kind === 'hollow_pumpkin' ||
        m.kind === 'bloom_treant' ||
        m.kind === 'fungal_warden' ||
        m.kind === 'mycelium_brute'
      ) {
        const sporeR = Math.round(
          14 +
            (1 - Math.min(1, m.stateTimer / 0.54)) *
              (m.kind === 'bloom_treant' || m.kind === 'fungal_warden' || m.kind === 'mycelium_brute' ? 20 : 16),
        );
        const isPumpkin = m.kind === 'hollow_pumpkin';
        const isTreant = m.kind === 'bloom_treant';
        const isFungal = m.kind === 'fungal_warden';
        const isMycelium = m.kind === 'mycelium_brute';
        const strokeColor = isPumpkin
          ? windupPulse
            ? 0xffa242
            : 0xeb762e
          : isTreant
            ? windupPulse
              ? 0xffb2db
              : 0xff80c0
            : isFungal
              ? windupPulse
                ? 0x73f5ff
                : 0x48dae8
              : isMycelium
                ? windupPulse
                  ? 0xe88cff
                  : 0xc366f0
                : windupPulse
                  ? 0xe566ff
                  : 0xc452f0;
        const strokeAlpha = isPumpkin
          ? windupPulse
            ? 0.92
            : 0.75
          : isTreant
            ? windupPulse
              ? 0.92
              : 0.74
            : isFungal || isMycelium
              ? windupPulse
                ? 0.94
                : 0.76
              : windupPulse
                ? 0.92
                : 0.72;
        const fillColor = isPumpkin
          ? 0xf58030
          : isTreant
            ? 0xff91ce
            : isFungal
              ? 0x52e8f8
              : 0xcd54f5;
        g.ellipse(sx, sy + 1, sporeR, Math.round(sporeR * 0.6));
        g.fill({ color: fillColor, alpha: 0.16 });
        g.stroke({ color: strokeColor, alpha: strokeAlpha, width: 1 });
      } else if (m.kind === 'elder_golem') {
        if (m.variant > 0) {
          drawDashedLine(
            g,
            sx,
            sy - 14,
            sx + Math.cos(m.attackAngle) * 76,
            sy - 14 + Math.sin(m.attackAngle) * 76,
            4,
            3,
          );
          g.stroke({
            color: windupPulse ? 0xffc65c : 0xb6c8e0,
            alpha: windupPulse ? 0.9 : 0.78,
            width: 1,
          });
        } else {
          const px = -Math.sin(m.attackAngle) * 9;
          const py = Math.cos(m.attackAngle) * 9;
          const tx = Math.cos(m.attackAngle) * 74;
          const ty = Math.sin(m.attackAngle) * 74;
          drawDashedLine(g, sx + px, sy + py, sx + px + tx, sy + py + ty, 4, 3);
          drawDashedLine(g, sx - px, sy - py, sx - px + tx, sy - py + ty, 4, 3);
          g.stroke({
            color: windupPulse ? 0xff5644 : 0xffa840,
            alpha: windupPulse ? 0.92 : 0.78,
            width: 1,
          });
        }
      } else if (
        m.kind === 'golden_hornet' ||
        m.kind === 'twilight_wisp' ||
        m.kind === 'frost_wisp' ||
        m.kind === 'briar_sprite' ||
        m.kind === 'meadow_hopper' ||
        m.kind === 'relic_wisp' ||
        m.kind === 'fern_imp' ||
        m.kind === 'petal_weaver' ||
        m.kind === 'fae_sprite' ||
        m.kind === 'sun_specter' ||
        m.kind === 'sand_wraith' ||
        m.kind === 'meadow_wyrm' ||
        m.kind === 'ancient_hydra' ||
        m.kind === 'sylvan_leviathan'
      ) {
        const lineLen =
          m.kind === 'golden_hornet' ||
          m.kind === 'meadow_hopper' ||
          m.kind === 'fern_imp' ||
          m.kind === 'fae_sprite'
            ? 42
            : 52;
        const angles =
          m.kind === 'sun_specter' ||
          m.kind === 'sand_wraith' ||
          m.kind === 'meadow_wyrm' ||
          m.kind === 'ancient_hydra' ||
          m.kind === 'sylvan_leviathan'
            ? [m.attackAngle - 0.24, m.attackAngle, m.attackAngle + 0.24]
            : [m.attackAngle];
        const lineColor =
          m.kind === 'twilight_wisp' || m.kind === 'petal_weaver' || m.kind === 'sylvan_leviathan'
            ? 0xe1a8ff
            : m.kind === 'fae_sprite'
              ? 0xff9ce6
              : m.kind === 'frost_wisp'
                ? 0x8eeaff
                : m.kind === 'relic_wisp' || m.kind === 'ancient_hydra'
                  ? 0x66ffb8
                  : m.kind === 'briar_sprite' || m.kind === 'meadow_hopper' || m.kind === 'fern_imp'
                    ? 0x8ef06e
                    : m.kind === 'sand_wraith'
                      ? 0xff8240
                      : 0xffc648;
        const lineAlpha =
          m.kind === 'twilight_wisp' || m.kind === 'petal_weaver' || m.kind === 'sylvan_leviathan'
            ? 0.76
            : m.kind === 'relic_wisp' || m.kind === 'ancient_hydra' || m.kind === 'sand_wraith'
              ? 0.82
              : m.kind === 'fae_sprite' || m.kind === 'frost_wisp'
                ? 0.8
                : 0.78;
        for (const ang of angles) {
          drawDashedLine(g, sx, sy - 4, sx + Math.cos(ang) * lineLen, sy - 4 + Math.sin(ang) * lineLen, 3, 3);
        }
        g.stroke({ color: lineColor, alpha: lineAlpha, width: 1 });
      }

      const ringR =
        m.kind === 'flash_sentinel'
          ? 18
          : m.kind === 'elder_golem' ||
              m.kind === 'hay_behemoth' ||
              m.kind === 'moss_colossus' ||
              m.kind === 'willow_colossus'
            ? 15
            : m.kind === 'meadow_wyrm' || m.kind === 'ancient_hydra' || m.kind === 'sylvan_leviathan'
              ? 14
              : m.kind === 'golem' ||
                  m.kind === 'stone_sentinel' ||
                  m.kind === 'ice_golem' ||
                  m.kind === 'bloom_treant' ||
                  m.kind === 'fungal_warden' ||
                  m.kind === 'mycelium_brute'
                ? 12
                : 8;
      g.ellipse(sx, sy + 2, ringR, Math.round(ringR * 0.55));
      g.fill({ color: windupPulse ? 0xff4840 : 0xffb240, alpha: windupPulse ? 0.25 : 0.16 });
      g.stroke({ color: windupPulse ? 0xff5644 : 0xffc248, alpha: windupPulse ? 0.92 : 0.78, width: 1 });
    }

    // 2. Ground shadow
    const { halfW: shadowHalf, h: shadowH } = getMonsterShadowMetrics(m.kind);
    this.placeEntityRect(
      sx - shadowHalf,
      sy + 1,
      shadowHalf * 2,
      shadowH,
      0x0f1214,
      0.34 * bodyAlpha,
      m.y - 0.002,
    );

    // 3. Cached segmented body sprite flipped & bobbed on GPU
    const baked = this.atlas.getMonsterBodySprite(m, sim.time);
    this.placePivotedSprite(
      baked,
      sx,
      snap(sy - hop - bodyBob + crouch),
      m.y,
      dir,
      1,
      bodyAlpha,
    );

    // 4. HP bar, windup cue, stun stars & status pips
    const topOffset = getMonsterTopOffset(m);
    const isBoss = m.kind === 'flash_sentinel';
    const showHp = !dying && (isBoss || m.hp < m.maxHp);

    if (showHp) {
      const ratio = Math.max(0, m.hp / m.maxHp);
      const isLargeBar =
        isBoss ||
        m.kind === 'elder_golem' ||
        m.kind === 'hay_behemoth' ||
        m.kind === 'meadow_wyrm' ||
        m.kind === 'moss_colossus' ||
        m.kind === 'ancient_hydra' ||
        m.kind === 'willow_colossus' ||
        m.kind === 'sylvan_leviathan';
      const halfW = isBoss ? 14 : isLargeBar ? 11 : 7;
      const barW = isBoss ? 28 : isLargeBar ? 22 : 14;
      const fillW = isBoss ? 26 : isLargeBar ? 20 : 12;
      const barY = sy - hop - topOffset - 3;
      const barColor = isBoss ? ((m.bossPhase ?? 1) === 2 ? 0xffd15c : 0x66ebff) : 0xff6b78;
      this.placeEntityRect(sx - halfW, barY, barW, 3, 0x140e0e, 0.85, m.y + 0.002);
      this.placeEntityRect(
        sx - halfW + 1,
        barY + 1,
        Math.max(1, Math.round(fillW * ratio)),
        1,
        barColor,
        1,
        m.y + 0.003,
      );
    }

    if (isWindup) {
      const cueY = sy - hop - topOffset - (showHp ? 12 : 9);
      const cueCol = windupPulse ? 0xff5c4d : 0xffd95e;
      this.placeEntityRect(sx - 2, cueY - 1, 4, 8, 0x24160c, 1, m.y + 0.002);
      this.placeEntityRect(sx - 1, cueY, 2, 4, cueCol, 1, m.y + 0.003);
      this.placeEntityRect(sx - 1, cueY + 5, 2, 1, cueCol, 1, m.y + 0.003);
    }

    if (!dying && (m.stunTimer ?? 0) > 0) {
      const stunY = sy - hop - topOffset - (showHp ? 9 : 6);
      for (let i = 0; i < 3; i++) {
        const ang = sim.time * 6.5 + (i * Math.PI * 2) / 3;
        const starX = snap(sx + Math.cos(ang) * 6);
        const starY = snap(stunY + Math.sin(ang) * 2.2);
        this.placeEntityRect(starX - 1, starY - 1, 3, 3, 0x24160c, 1, m.y + 0.002);
        this.placeEntityRect(starX, starY, 2, 2, 0xffe55c, 1, m.y + 0.003);
      }
    }

    if (!dying && ((m.poisonTimer ?? 0) > 0 || (m.burnTimer ?? 0) > 0 || (m.slowTimer ?? 0) > 0)) {
      const statusY = sy - hop - topOffset - (showHp ? 6 : 3);
      let ox = sx - 5;
      if ((m.burnTimer ?? 0) > 0) {
        this.placeEntityRect(ox, statusY, 2, 2, 0xff6d2e, 1, m.y + 0.003);
        ox += 4;
      }
      if ((m.poisonTimer ?? 0) > 0) {
        this.placeEntityRect(ox, statusY, 2, 2, 0x5ee66b, 1, m.y + 0.003);
        ox += 4;
      }
      if ((m.slowTimer ?? 0) > 0) {
        this.placeEntityRect(ox, statusY, 2, 2, 0x6ec8ff, 1, m.y + 0.003);
      }
    }
  }

  private renderAnimal(
    a: AnimalEntity,
    sim: GameSimulation,
    camX: number,
    camY: number,
    snap: (v: number) => number,
  ): void {
    const sx = snap(a.x - camX);
    const sy = snap(a.y - camY);
    if (sx < -28 || sx > WORLD_WIDTH + 28 || sy < -28 || sy > WORLD_HEIGHT + 28) return;

    const dir = Math.cos(a.facingAngle) >= -0.05 ? 1 : -1;
    const speed = Math.hypot(a.vx, a.vy);
    const isMoving = speed > 4;
    const bodyBob = isMoving
      ? Math.abs(Math.sin(a.walkCycle)) * 1.1
      : Math.sin(sim.time * 2.4 + a.id) * 0.25;
    const hop = Math.round(a.hopZ);

    const shadowW = getAnimalShadowWidth(a.kind);
    this.placeEntityRect(
      sx - Math.floor(shadowW / 2),
      sy + 1,
      shadowW,
      3,
      0x101610,
      0.3,
      a.y - 0.002,
    );

    const baked = this.atlas.getAnimalBodySprite(a, sim.time);
    this.placePivotedSprite(baked, sx, snap(sy - hop - bodyBob), a.y, dir, 1, 1);

    if (a.hp < a.maxHp) {
      const ratio = Math.max(0, a.hp / a.maxHp);
      const barY =
        a.kind === 'cow' || a.kind === 'polar_bear' || a.kind === 'deer' || a.kind === 'gazelle'
          ? sy - 19 - hop
          : sy - 16 - hop;
      this.placeEntityRect(sx - 6, barY, 12, 3, 0x140e0e, 0.85, a.y + 0.002);
      this.placeEntityRect(
        sx - 5,
        barY + 1,
        Math.max(1, Math.round(10 * ratio)),
        1,
        0xffd15c,
        1,
        a.y + 0.003,
      );
    }

    if (a.tameHearts && a.tameHearts > 0) {
      const total = PET_SPECS[a.kind].tameSteps;
      const pipY = sy - 20 - hop;
      const startX = sx - Math.floor((total * 5 - 1) / 2);
      for (let i = 0; i < total; i++) {
        const filled = i < a.tameHearts;
        this.placeEntityRect(
          startX + i * 5,
          pipY,
          4,
          3,
          filled ? 0xff7ab3 : 0x1c1218,
          filled ? 1 : 0.72,
          a.y + 0.003,
        );
      }
    }
  }

  private renderBoatInternal(
    boat: GameSimulation['boats'][number],
    sim: GameSimulation,
    isRiding: boolean,
    camX: number,
    camY: number,
    snap: (v: number) => number,
    sortY: number,
  ): void {
    const sx = snap(boat.x - camX);
    const sy = snap(boat.y - camY);
    if (sx < -24 || sx > WORLD_WIDTH + 24 || sy < -24 || sy > WORLD_HEIGHT + 24) return;

    const bob = snap(Math.sin(sim.time * 2.6 + boat.x * 0.05) * (isRiding ? 0.45 : 0.65));
    const by = sy + bob;
    const cos = Math.cos(boat.facingAngle);
    const sin = Math.sin(boat.facingAngle);
    const horizontal = Math.abs(cos) >= Math.abs(sin);
    const speed = isRiding ? Math.hypot(sim.player.vx, sim.player.vy) : 0;
    const moving = isRiding && speed > 6;

    if (horizontal) {
      this.placeEntityRect(sx - 9, by + 2, 18, 4, 0xafeaff, 0.34, sortY - 0.0005);
    } else {
      this.placeEntityRect(sx - 7, by + 3, 14, 4, 0xafeaff, 0.34, sortY - 0.0005);
    }

    if (moving) {
      const wakePhase = (sim.time * 4.5) % 1;
      const wx = snap(sx - cos * (8 + wakePhase * 6));
      const wy = snap(by + 1 - sin * (7 + wakePhase * 5));
      this.placeEntityRect(
        wx - 2,
        wy,
        4,
        2,
        0xdaf8ff,
        0.58 * (1 - wakePhase),
        sortY - 0.0004,
      );
    }

    const baked = this.atlas.getBoatSprite(boat, sim, isRiding);
    this.placePivotedSprite(baked, sx, by, sortY, 1, 1, 1);
  }

  private renderPlayer(
    sim: GameSimulation,
    rawCamX: number,
    rawCamY: number,
    snap: (v: number) => number,
    playerEq: EquipmentVisuals,
    playerVisualKey: string,
  ): void {
    const p = sim.player;

    for (const ghost of sim.dashAfterimages) {
      if (!ghost.active) continue;
      const gx = snap(ghost.x - rawCamX);
      const gy = snap(ghost.y - rawCamY);
      const a = Math.max(0.08, (ghost.life / Math.max(0.05, ghost.maxLife)) * 0.42);
      this.placeEntityRect(gx - 4, gy - 11, 8, 10, 0x9be8ff, a, p.y - 0.005);
      this.placeEntityRect(gx - 5, gy - 15, 10, 4, 0xd9f8ff, a, p.y - 0.004);
    }

    if (p.dashTimer <= 0 && p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
      return;
    }

    const isStarving = p.hunger <= 0 && !sim.gameOver;
    const starveBeat = isStarving && sim.starveCueTimer > 1.15;
    const sx = snap(p.x - rawCamX + (starveBeat ? Math.sin(sim.time * 38) * 0.65 : 0));
    const sy = snap(p.y - rawCamY);

    if (p.slowTimer > 0) {
      const g = this.graphicsPool.acquire(p.y - 0.003);
      g.ellipse(sx, sy + 1, 7, 3.5);
      g.stroke({ color: 0x9ef7ff, alpha: 0.82, width: 1 });
      this.placeEntityRect(sx - 6, sy - 2, 2, 3, 0xaac8e0, 0.75, p.y - 0.0029);
      this.placeEntityRect(sx + 4, sy - 3, 2, 3, 0xaac8e0, 0.75, p.y - 0.0029);
    }

    const ridingBoat =
      sim.activeZone === 'surface' && sim.ridingBoatId
        ? (sim.boats.find((b) => b.id === sim.ridingBoatId) ?? null)
        : null;

    if (isStarving) {
      const pulse = 0.45 + 0.4 * Math.sin(sim.time * 5.2);
      const g = this.graphicsPool.acquire(p.y - 0.0028);
      g.ellipse(sx, sy + 1, 8, 3.8);
      g.stroke({ color: 0xff4836, alpha: pulse, width: 1 });
    }

    if (ridingBoat) {
      this.renderBoatInternal(ridingBoat, sim, true, rawCamX, rawCamY, snap, p.y - 0.002);
    } else {
      this.placeEntityRect(sx - 6, sy + 1, 12, 4, 0x121a10, 0.32, p.y - 0.001);
    }

    const charSy = ridingBoat ? sy - 2 : sy;
    const charSprite = this.atlas.getCharacterBodySprite(
      playerVisualKey,
      sim.playerAppearance,
      p.facingAngle,
      p.walkDistance,
      p.hitFlash > 0,
      p.dashTimer > 0,
      Boolean(ridingBoat),
      p.backpack.length > 0,
      playerEq,
    );
    this.placePivotedSprite(charSprite, sx, charSy, p.y, p.squashX, p.squashY, 1);

    // Held tool / weapon / swing arc (native Pixi Graphics)
    const activeSlot = p.hotbar[p.activeHotbarIndex];
    const heldItemId = p.swingPhase !== 'idle' ? p.swingItemId : (activeSlot?.itemId ?? null);
    const def = heldItemId ? ITEM_DEFINITIONS[heldItemId] : null;
    const toolKind = def?.toolKind;

    const ratios = getSwingPhaseRatios();
    const phaseDur =
      p.swingPhase !== 'idle'
        ? Math.max(0.02, p.swingPhaseDuration || ratios[p.swingPhase])
        : 0.1;
    let sweepOffset = 0;
    let thrustOffset = 0;
    let bowPull = 0;
    let reachVisual = def?.reach ?? 20;
    let showTrail = false;
    let sweepProgress = 0;
    const isSpear = def?.weaponStyle === 'spear';
    const isDagger = def?.weaponStyle === 'dagger';
    const isMace = def?.weaponStyle === 'mace';
    const isBow = toolKind === 'bow';
    const isStaff = toolKind === 'staff';

    if (p.swingPhase === 'windup') {
      const t = Math.min(1, p.swingTimer / phaseDur);
      if (isSpear) {
        thrustOffset = -4 * t;
      } else if (isBow) {
        bowPull = t;
      } else {
        sweepOffset = (isDagger ? -0.95 : -1.35) * t;
      }
    } else if (p.swingPhase === 'sweep') {
      sweepProgress = Math.min(1, p.swingTimer / phaseDur);
      if (isSpear) {
        thrustOffset = -4 + Math.sin(sweepProgress * Math.PI) * 14;
        showTrail = true;
      } else if (isBow) {
        bowPull = 1 - sweepProgress;
      } else {
        const arcSpan = isDagger ? 2.0 : 2.75;
        sweepOffset = (isDagger ? -0.95 : -1.35) + sweepProgress * arcSpan;
        showTrail = !isStaff;
      }
    } else if (p.swingPhase === 'follow') {
      const t = Math.min(1, p.swingTimer / phaseDur);
      if (isSpear) {
        thrustOffset = 3 * (1 - t);
      } else if (!isBow) {
        sweepOffset = (isDagger ? 1.05 : 1.4) + t * 0.25;
      }
    } else if (p.swingPhase === 'recover') {
      const t = Math.min(1, p.swingTimer / phaseDur);
      if (!isSpear && !isBow) {
        sweepOffset = (isDagger ? 1.3 : 1.65) * (1 - t);
      }
    } else {
      sweepOffset = isBow || isSpear ? 0.15 : 0.85;
      reachVisual = 13;
    }

    const toolAngle = p.facingAngle + sweepOffset;
    const handX = sx + Math.cos(toolAngle) * (5 + thrustOffset);
    const handY = charSy - 6 + Math.sin(toolAngle) * (4 + thrustOffset);
    const visualLen = isDagger
      ? 11
      : isSpear
        ? Math.min(27, reachVisual * 0.65) + Math.max(0, thrustOffset * 0.45)
        : Math.min(19, reachVisual * 0.62);
    const tipX = sx + Math.cos(toolAngle) * (visualLen + thrustOffset);
    const tipY = charSy - 6 + Math.sin(toolAngle) * (visualLen + thrustOffset);

    if (showTrail || toolKind) {
      const g = this.graphicsPool.acquire(p.y + 0.002);

      if (showTrail) {
        const trailColor = isMace
          ? 0xffc891
          : isDagger
            ? 0xd7f5ff
            : toolKind === 'sword'
              ? 0xfff0af
              : toolKind === 'pick'
                ? 0xbae0ff
                : toolKind === 'shovel'
                  ? 0xdbad72
                  : 0xebffd2;
        const trailAlpha = isMace || isDagger || toolKind === 'sword' ? 0.72 : 0.68;
        const trailWidth = isMace ? 3.5 : 3;
        if (isSpear) {
          g.moveTo(handX, handY);
          g.lineTo(tipX + Math.cos(toolAngle) * 5, tipY + Math.sin(toolAngle) * 5);
          g.stroke({ color: trailColor, alpha: trailAlpha, width: trailWidth });
        } else {
          const arcR = Math.min(34, reachVisual * 0.72);
          const a0 = p.facingAngle - 1.25;
          const a1 = a0 + sweepProgress * 2.5;
          g.beginPath();
          g.arc(sx, charSy - 4, arcR, a0, a1);
          g.stroke({ color: trailColor, alpha: trailAlpha, width: trailWidth });
        }
      }

      if (toolKind) {
        const tier = def?.tier ?? 1;
        const metalHex =
          def?.metalColor ??
          (heldItemId?.startsWith('copper_')
            ? '#e3884b'
            : tier >= 4 || heldItemId?.startsWith('iron_')
              ? '#dde9f5'
              : tier >= 2
                ? '#cbd6e0'
                : '#c9935b');
        const metalColor = hexToNumber(metalHex);

        if (isBow) {
          const bowX = sx + Math.cos(p.facingAngle) * 7;
          const bowY = charSy - 6 + Math.sin(p.facingAngle) * 6;
          const arcCx = bowX - Math.cos(p.facingAngle) * 3;
          const arcCy = bowY - Math.sin(p.facingAngle) * 3;
          g.beginPath();
          g.arc(arcCx, arcCy, 7, p.facingAngle - 1.05, p.facingAngle + 1.05);
          g.stroke({ color: metalColor, width: 2 });

          const topLimbX = arcCx + Math.cos(p.facingAngle - 1.05) * 7;
          const topLimbY = arcCy + Math.sin(p.facingAngle - 1.05) * 7;
          const botLimbX = arcCx + Math.cos(p.facingAngle + 1.05) * 7;
          const botLimbY = arcCy + Math.sin(p.facingAngle + 1.05) * 7;
          const notchX = bowX - Math.cos(p.facingAngle) * (2 + bowPull * 4);
          const notchY = bowY - Math.sin(p.facingAngle) * (2 + bowPull * 4);
          g.beginPath();
          g.moveTo(topLimbX, topLimbY);
          g.lineTo(notchX, notchY);
          g.lineTo(botLimbX, botLimbY);
          g.stroke({ color: 0xefe2c2, width: 1 });

          if (bowPull > 0.1) {
            g.beginPath();
            g.moveTo(notchX, notchY);
            g.lineTo(notchX + Math.cos(p.facingAngle) * 8, notchY + Math.sin(p.facingAngle) * 8);
            g.stroke({ color: 0xd9b57e, width: 1 });
          }
        } else {
          g.beginPath();
          g.moveTo(handX, handY);
          g.lineTo(tipX, tipY);
          g.stroke({ color: 0x754829, width: 2 });

          if (toolKind === 'scythe') {
            const bladeAng = toolAngle - 1.2;
            g.beginPath();
            g.moveTo(tipX, tipY);
            g.lineTo(tipX + Math.cos(bladeAng) * 7, tipY + Math.sin(bladeAng) * 7);
            g.stroke({ color: 0xe4f2f7, width: 2 });
          } else if (toolKind === 'hoe') {
            const bladeAng = toolAngle + 1.5;
            g.beginPath();
            g.moveTo(tipX, tipY);
            g.lineTo(tipX + Math.cos(bladeAng) * 5, tipY + Math.sin(bladeAng) * 5);
            g.stroke({ color: 0xcbd6e0, width: 2 });
          } else if (toolKind === 'axe') {
            g.rect(snap(tipX - 2), snap(tipY - 2), 5, 4);
            g.fill(metalColor);
          } else if (toolKind === 'pick') {
            const perp = toolAngle + Math.PI / 2;
            g.beginPath();
            g.moveTo(tipX - Math.cos(perp) * 4, tipY - Math.sin(perp) * 4);
            g.lineTo(tipX + Math.cos(perp) * 4, tipY + Math.sin(perp) * 4);
            g.stroke({ color: metalColor, width: 2 });
          } else if (toolKind === 'hammer') {
            const perp = toolAngle + Math.PI / 2;
            g.beginPath();
            g.moveTo(tipX - Math.cos(perp) * 3.2, tipY - Math.sin(perp) * 3.2);
            g.lineTo(tipX + Math.cos(perp) * 3.2, tipY + Math.sin(perp) * 3.2);
            g.stroke({ color: 0x24160c, width: 4 });
            g.beginPath();
            g.moveTo(tipX - Math.cos(perp) * 2.5, tipY - Math.sin(perp) * 2.5);
            g.lineTo(tipX + Math.cos(perp) * 2.5, tipY + Math.sin(perp) * 2.5);
            g.stroke({ color: metalColor, width: 2.5 });
          } else if (toolKind === 'shovel') {
            const sxTip = snap(tipX + Math.cos(toolAngle) * 2 - 2);
            const syTip = snap(tipY + Math.sin(toolAngle) * 2 - 2);
            g.rect(sxTip - 0.5, syTip - 0.5, 5, 5);
            g.fill(0x24160c);
            g.rect(sxTip, syTip, 4, 4);
            g.fill(metalColor);
            g.rect(sxTip, syTip, 2, 1);
            g.fill(0xfff3d6);
          } else if (isStaff) {
            const gemCore =
              def?.staffElement === 'ruby'
                ? 0xff4f6b
                : def?.staffElement === 'sapphire'
                  ? 0x52b5ff
                  : def?.staffElement === 'emerald'
                    ? 0x47e67c
                    : 0xc978ff;
            const gemHi =
              def?.staffElement === 'ruby'
                ? 0xffd4dc
                : def?.staffElement === 'sapphire'
                  ? 0xd4f2ff
                  : def?.staffElement === 'emerald'
                    ? 0xd4ffe3
                    : 0xf2d9ff;
            g.rect(snap(tipX - 2.5), snap(tipY - 2.5), 5, 5);
            g.fill(0x24162b);
            g.rect(snap(tipX - 1.5), snap(tipY - 1.5), 3, 3);
            g.fill(gemCore);
            g.rect(snap(tipX - 0.5), snap(tipY - 1.5), 1, 1);
            g.fill(gemHi);
          } else if (toolKind === 'sword') {
            if (isSpear) {
              g.beginPath();
              g.moveTo(tipX - Math.cos(toolAngle) * 3, tipY - Math.sin(toolAngle) * 3);
              g.lineTo(tipX + Math.cos(toolAngle) * 4, tipY + Math.sin(toolAngle) * 4);
              g.stroke({ color: metalColor, width: 2 });
            } else if (isMace) {
              g.rect(snap(tipX - 3), snap(tipY - 3), 6, 6);
              g.fill(0x24160c);
              g.rect(snap(tipX - 2), snap(tipY - 2), 4, 4);
              g.fill(metalColor);
              g.rect(snap(tipX - 1), snap(tipY - 1), 1, 1);
              g.fill(0xffffff);
            } else if (isDagger) {
              g.beginPath();
              g.moveTo(handX + Math.cos(toolAngle) * 2, handY + Math.sin(toolAngle) * 2);
              g.lineTo(tipX + Math.cos(toolAngle) * 3, tipY + Math.sin(toolAngle) * 3);
              g.stroke({ color: metalColor, width: 1.6 });
            } else if (heldItemId === 'battle_axe') {
              const perp = toolAngle + Math.PI / 2;
              g.beginPath();
              g.moveTo(tipX - Math.cos(perp) * 3.5, tipY - Math.sin(perp) * 3.5);
              g.lineTo(tipX + Math.cos(perp) * 3.5, tipY + Math.sin(perp) * 3.5);
              g.stroke({ color: metalColor, width: 3 });
            } else if (heldItemId === 'sun_blade') {
              g.beginPath();
              g.moveTo(handX + Math.cos(toolAngle) * 2, handY + Math.sin(toolAngle) * 2);
              g.lineTo(tipX + Math.cos(toolAngle) * 5, tipY + Math.sin(toolAngle) * 5);
              g.stroke({ color: 0xff9824, width: 2 });
              g.beginPath();
              g.moveTo(handX + Math.cos(toolAngle) * 4, handY + Math.sin(toolAngle) * 4);
              g.lineTo(tipX + Math.cos(toolAngle) * 5, tipY + Math.sin(toolAngle) * 5);
              g.stroke({ color: 0xfff59e, width: 1 });
            } else {
              g.beginPath();
              g.moveTo(handX + Math.cos(toolAngle) * 3, handY + Math.sin(toolAngle) * 3);
              g.lineTo(tipX + Math.cos(toolAngle) * 4, tipY + Math.sin(toolAngle) * 4);
              g.stroke({ color: metalColor, width: 2 });
            }
          } else if (toolKind === 'rod') {
            const rodAng = sim.fishing?.active ? p.facingAngle : toolAngle;
            const rodTipX = sx + Math.cos(rodAng) * 16;
            const rodTipY = charSy - 8 + Math.sin(rodAng) * 13;
            g.beginPath();
            g.moveTo(handX, handY);
            g.lineTo(rodTipX, rodTipY);
            g.stroke({ color: 0x99643a, width: 2 });

            g.beginPath();
            g.moveTo(rodTipX, rodTipY);
            if (sim.fishing?.active) {
              g.lineTo(snap(sim.fishing.bobberX - rawCamX), snap(sim.fishing.bobberY - rawCamY));
            } else {
              g.lineTo(rodTipX + Math.cos(rodAng) * 2, rodTipY + 6);
            }
            g.stroke({ color: 0xe6dec5, width: 1 });
          }
        }
      }
    } else if ((def?.placeKind && isTorchStructureKind(def.placeKind)) || heldItemId === 'lantern') {
      const flameMain = hexToNumber(def?.lightColor ?? '#ff9138');
      const flameCore = heldItemId === 'torch' || heldItemId === 'lantern' ? 0xffe56b : 0xffffff;
      this.placeEntityRect(snap(handX - 1), snap(handY - 4), 2, 5, 0x8f5934, 1, p.y + 0.002);
      this.placeEntityRect(snap(handX - 1), snap(handY - 6), 3, 3, flameMain, 1, p.y + 0.0021);
      this.placeEntityRect(snap(handX), snap(handY - 5), 1, 2, flameCore, 1, p.y + 0.0022);
    }
  }

  update(
    sim: GameSimulation,
    rawCamX: number,
    rawCamY: number,
    camX: number,
    camY: number,
    renderScale: number,
    nightGlow: number,
    atlasGeneration = 0,
  ): void {
    const snap = (v: number) => snapRenderCoord(v, renderScale);
    const inMine = sim.activeZone === 'mine';
    const windAmp = sim.weather === 'breeze' || sim.weather === 'rain' ? 1.85 : 1;

    this.entityPool.beginFrame(atlasGeneration);
    this.graphicsPool.beginFrame();
    this.textPool.beginFrame(renderScale);
    this.dropPool.beginFrame(atlasGeneration);
    this.canopyPool.beginFrame(atlasGeneration);
    this.roofPool.beginFrame(atlasGeneration);
    this.hpBarPool.beginFrame(atlasGeneration);

    this.visibleTrees.length = 0;
    this.visibleRoofs.length = 0;
    this.visiblePrimordialStones.length = 0;
    this.visibleGlowMushrooms.length = 0;
    this.visibleMineSites = [];

    const minTx = Math.floor(camX / TILE_SIZE) - 4;
    const maxTx = Math.floor((camX + WORLD_WIDTH) / TILE_SIZE) + 2;
    const minTy = Math.floor(camY / TILE_SIZE) - 3;
    const maxTy = Math.floor((camY + WORLD_HEIGHT) / TILE_SIZE) + 3;

    // 1. Surface mine portals
    if (!inMine) {
      const visibleMineSites = getWorldSitesInBounds(
        minTx,
        minTy,
        maxTx,
        maxTy,
        sim.worldSeed,
        sim.worldGenConfig,
        false,
      ).filter((s) => s.kind === 'mine');
      this.visibleMineSites = visibleMineSites;

      for (const site of visibleMineSites) {
        const wx = site.centerTx * TILE_SIZE + TILE_SIZE / 2;
        const wy = site.centerTy * TILE_SIZE + TILE_SIZE / 2;
        const sx = snap(wx - camX);
        const sy = snap(wy - camY);
        if (sx < -48 || sx > WORLD_WIDTH + 48 || sy < -48 || sy > WORLD_HEIGHT + 48) continue;

        const nearPortal = Math.hypot(wx - sim.player.x, wy + 2 - sim.player.y) <= 38;
        const portal = this.atlas.getMinePortalSprite(site, sim, nearPortal);
        this.placeEntitySprite(
          portal.texture,
          sx - portal.ox,
          sy - portal.oy,
          site.centerTy * TILE_SIZE + 6,
        );
      }

      // 2. Farm crops
      forEachTileMapInRange(sim.farmPlotsByTile, minTx, minTy, maxTx, maxTy, (plot) => {
        if (!plot.cropKind || plot.tx < minTx || plot.tx > maxTx || plot.ty < minTy || plot.ty > maxTy) {
          return;
        }
        const wx = plot.tx * TILE_SIZE + TILE_SIZE / 2;
        const wy = plot.ty * TILE_SIZE + TILE_SIZE / 2;
        const sx = snap(wx - camX);
        const sy = snap(wy - camY);
        if (sx < -12 || sx > WORLD_WIDTH + 12 || sy < -12 || sy > WORLD_HEIGHT + 12) return;

        const crop = this.atlas.getFarmCropSprite(plot, sim.time);
        this.placeEntitySprite(crop.texture, sx - crop.ox, sy - crop.oy, wy);
      });

      // 3. Grass tufts & flowers
      forEachTileMapInRange(sim.tuftsByTile, minTx, minTy, maxTx, maxTy, (tufts) => {
        const first = tufts[0];
        if (!first || first.tx < minTx || first.tx > maxTx || first.ty < minTy || first.ty > maxTy) return;
        const palette = BIOME_PALETTES[this.getCachedBiome(first.tx, first.ty, sim.worldSeed)];
        for (const tuft of tufts) {
          if (!tuft.isCut && tuft.kind === 'glow_mushroom') {
            this.visibleGlowMushrooms.push(tuft);
          }
          const sx = snap(tuft.x - camX);
          const sy = snap(tuft.y - camY);
          if (sx < -16 || sx > WORLD_WIDTH + 16 || sy < -16 || sy > WORLD_HEIGHT + 16) continue;

          if (tuft.isCut) {
            const cut = this.atlas.getCutTuftSprite(palette);
            this.placeEntitySprite(cut.texture, sx - cut.ox, sy - cut.oy, tuft.y);
            continue;
          }

          const wind =
            Math.sin(
              sim.time * (windAmp > 1.3 ? 3.8 : 2.1) +
                tuft.tx * 0.55 +
                tuft.ty * 0.25 +
                tuft.phaseOffset * 0.4,
            ) *
            0.95 *
            windAmp;
          const by = snap(tuft.bendY * 1.8);
          const bxInt = Math.max(-2, Math.min(2, Math.round(tuft.bendX * 3.6 + wind)));
          const parts = this.atlas.getTuftSpriteParts(tuft, palette, bxInt, Math.round(by));
          if (parts.staticOrCombined) {
            this.placeEntitySprite(
              parts.staticOrCombined,
              sx - parts.ox,
              sy - parts.oy,
              tuft.y,
            );
          } else if (parts.base && parts.crown) {
            const bx = snap(tuft.bendX * 3.6 + wind);
            this.placeEntitySprite(parts.base, sx - parts.ox, sy - parts.oy, tuft.y);
            this.placeEntitySprite(
              parts.crown,
              sx - parts.ox + bx,
              sy - parts.oy + by,
              tuft.y + 0.001,
            );
          }
        }
      });

      // 4. Tree trunks (and collect canopies for overheadLayer)
      const treeMinTx = minTx - 3;
      const treeMaxTx = maxTx + 4;
      const treeMinTy = minTy - 2;
      const treeMaxTy = maxTy + 7;
      forEachTileMapInRange(sim.treesByTile, treeMinTx, treeMinTy, treeMaxTx, treeMaxTy, (tree) => {
        if (
          !tree ||
          tree.tx < treeMinTx ||
          tree.tx > treeMaxTx ||
          tree.ty < treeMinTy ||
          tree.ty > treeMaxTy
        ) {
          return;
        }
        if (!tree.chopped) this.visibleTrees.push(tree);
        const sx = snap(tree.x - camX);
        const sy = snap(tree.y - camY);
        if (sx < -56 || sx > WORLD_WIDTH + 56 || sy < -40 || sy > WORLD_HEIGHT + 84) return;

        const shake = !tree.chopped && tree.shakeTimer > 0 ? snap(Math.sin(tree.shakeTimer * 48) * 1.5) : 0;
        const trunk = this.atlas.getTreeTrunkSprite(tree);
        this.placeEntitySprite(trunk.texture, sx - trunk.ox + shake, sy - trunk.oy, tree.y);
      });

      // 5. Stones & boulders
      forEachTileMapInRange(sim.stonesByTile, minTx, minTy, maxTx, maxTy, (stone) => {
        if (!stone || stone.depleted || stone.tx < minTx || stone.tx > maxTx || stone.ty < minTy || stone.ty > maxTy) {
          return;
        }
        const sx = snap(stone.x - camX);
        const sy = snap(stone.y - camY);
        if (sx < -20 || sx > WORLD_WIDTH + 20 || sy < -20 || sy > WORLD_HEIGHT + 20) return;

        const palette = BIOME_PALETTES[this.getCachedBiome(stone.tx, stone.ty, sim.worldSeed)];
        const baked = this.atlas.getStoneSprite(stone, palette);
        this.placeEntitySprite(baked.texture, sx - baked.ox, sy - baked.oy, stone.y);

        if (stone.hp < stone.maxHp) {
          const h = stone.size === 'medium' ? 10 : 8;
          const ratio = Math.max(0, stone.hp / stone.maxHp);
          const barColor = isGemOre(stone.oreKind)
            ? hexToNumber(GEM_ORE_VISUALS[stone.oreKind].light)
            : 0xffd15c;
          this.placeEntityRect(sx - 6, sy - h - 3, 12, 3, 0x18100a, 0.85, stone.y + 0.001);
          this.placeEntityRect(
            sx - 5,
            sy - h - 2,
            Math.max(1, Math.round(10 * ratio)),
            1,
            barColor,
            1,
            stone.y + 0.002,
          );
        }
      });

      // 6. Placed structures (surface)
      const sMinTx = minTx - 8;
      const sMinTy = minTy - 8;
      const sMaxTx = maxTx + 8;
      const sMaxTy = maxTy + 14;
      forEachTileMapInRange(sim.structuresByTile, sMinTx, sMinTy, sMaxTx, sMaxTy, (st) => {
        if (st.tx < sMinTx || st.tx > sMaxTx || st.ty < sMinTy || st.ty > sMaxTy) return;
        if (st.kind === 'primordial_stone') {
          this.visiblePrimordialStones.push(st);
        }
        const sx = snap(st.x - camX);
        const sy = snap(st.y - camY);
        if (sx < -76 || sx > WORLD_WIDTH + 76 || sy < -64 || sy > WORLD_HEIGHT + 96) return;

        const { base, windmillBlades } = this.atlas.getStructureSprite(st, sim);
        this.placeEntitySprite(base.texture, sx - base.ox, sy - base.oy, st.y);
        if (windmillBlades) {
          const blades = this.placeEntitySprite(
            windmillBlades.texture,
            sx,
            sy - 16,
            st.y + 0.001,
            1,
            true,
          );
          blades.anchor.set(0.5, 0.5);
          blades.rotation = sim.time * 1.4 + st.tx * 0.7;
        }
      });
    } else {
      const minePalette = BIOME_PALETTES.dawn_meadow;

      // Mine tufts
      forEachTileMapInRange(sim.tuftsByTile, minTx, minTy, maxTx, maxTy, (tufts) => {
        const first = tufts[0];
        if (!first || first.tx < minTx || first.tx > maxTx || first.ty < minTy || first.ty > maxTy) return;
        for (const tuft of tufts) {
          if (!tuft.isCut && tuft.kind === 'glow_mushroom') {
            this.visibleGlowMushrooms.push(tuft);
          }
          const sx = snap(tuft.x - camX);
          const sy = snap(tuft.y - camY);
          if (sx < -16 || sx > WORLD_WIDTH + 16 || sy < -16 || sy > WORLD_HEIGHT + 16) continue;

          if (tuft.isCut) {
            const cut = this.atlas.getCutTuftSprite(minePalette);
            this.placeEntitySprite(cut.texture, sx - cut.ox, sy - cut.oy, tuft.y);
            continue;
          }
          const wind =
            Math.sin(
              sim.time * (windAmp > 1.3 ? 3.8 : 2.1) +
                tuft.tx * 0.55 +
                tuft.ty * 0.25 +
                tuft.phaseOffset * 0.4,
            ) *
            0.95 *
            windAmp;
          const by = snap(tuft.bendY * 1.8);
          const bxInt = Math.max(-2, Math.min(2, Math.round(tuft.bendX * 3.6 + wind)));
          const parts = this.atlas.getTuftSpriteParts(tuft, minePalette, bxInt, Math.round(by));
          if (parts.staticOrCombined) {
            this.placeEntitySprite(
              parts.staticOrCombined,
              sx - parts.ox,
              sy - parts.oy,
              tuft.y,
            );
          } else if (parts.base && parts.crown) {
            const bx = snap(tuft.bendX * 3.6 + wind);
            this.placeEntitySprite(parts.base, sx - parts.ox, sy - parts.oy, tuft.y);
            this.placeEntitySprite(
              parts.crown,
              sx - parts.ox + bx,
              sy - parts.oy + by,
              tuft.y + 0.001,
            );
          }
        }
      });

      // Mine stones
      forEachTileMapInRange(sim.stonesByTile, minTx, minTy, maxTx, maxTy, (stone) => {
        if (!stone || stone.depleted || stone.tx < minTx || stone.tx > maxTx || stone.ty < minTy || stone.ty > maxTy) {
          return;
        }
        const sx = snap(stone.x - camX);
        const sy = snap(stone.y - camY);
        if (sx < -20 || sx > WORLD_WIDTH + 20 || sy < -20 || sy > WORLD_HEIGHT + 20) return;

        const baked = this.atlas.getStoneSprite(stone, minePalette);
        this.placeEntitySprite(baked.texture, sx - baked.ox, sy - baked.oy, stone.y);

        if (stone.hp < stone.maxHp) {
          const h = stone.size === 'medium' ? 10 : 8;
          const ratio = Math.max(0, stone.hp / stone.maxHp);
          const barColor = isGemOre(stone.oreKind)
            ? hexToNumber(GEM_ORE_VISUALS[stone.oreKind].light)
            : 0xffd15c;
          this.placeEntityRect(sx - 6, sy - h - 3, 12, 3, 0x18100a, 0.85, stone.y + 0.001);
          this.placeEntityRect(
            sx - 5,
            sy - h - 2,
            Math.max(1, Math.round(10 * ratio)),
            1,
            barColor,
            1,
            stone.y + 0.002,
          );
        }
      });

      // Mine placed structures
      forEachTileMapInRange(sim.structuresByTile, minTx, minTy, maxTx, maxTy, (st) => {
        if (st.tx < minTx || st.tx > maxTx || st.ty < minTy || st.ty > maxTy) return;
        const sx = snap(st.x - camX);
        const sy = snap(st.y - camY);
        if (sx < -76 || sx > WORLD_WIDTH + 76 || sy < -64 || sy > WORLD_HEIGHT + 96) return;

        const { base, windmillBlades } = this.atlas.getStructureSprite(st, sim);
        this.placeEntitySprite(base.texture, sx - base.ox, sy - base.oy, st.y);
        if (windmillBlades) {
          const blades = this.placeEntitySprite(
            windmillBlades.texture,
            sx,
            sy - 16,
            st.y + 0.001,
            1,
            true,
          );
          blades.anchor.set(0.5, 0.5);
          blades.rotation = sim.time * 1.4 + st.tx * 0.7;
        }
      });

      // Mine soft rocks
      if (sim.activeMineLayout) {
        const layout = sim.activeMineLayout;
        const minChunkX = minTx >> 4;
        const maxChunkX = maxTx >> 4;
        const minChunkY = minTy >> 4;
        const maxChunkY = maxTy >> 4;
        for (let cy = minChunkY; cy <= maxChunkY; cy++) {
          for (let cx = minChunkX; cx <= maxChunkX; cx++) {
            const meta = getMineChunkMeta(sim, cx, cy);
            for (const entry of meta.exposedRocks) {
              if (entry.tx < minTx || entry.tx > maxTx || entry.ty < minTy || entry.ty > maxTy) continue;
              let softRock = tileMapGet(sim.softRocksByTile, entry.tx, entry.ty);
              if (!softRock) {
                const generated = generateMineRockForTile(entry.tx, entry.ty, layout.seed, sim.carvedSoftRocks);
                if (generated) {
                  tileMapSet(sim.softRocksByTile, entry.tx, entry.ty, generated);
                  softRock = generated;
                }
              }
              if (!softRock) continue;

              const sx = snap(softRock.tx * TILE_SIZE - camX);
              const sy = snap(softRock.ty * TILE_SIZE - camY);
              if (sx < -16 || sx > WORLD_WIDTH + 16 || sy < -16 || sy > WORLD_HEIGHT + 16) continue;

              const sortY = softRock.ty * TILE_SIZE + TILE_SIZE;
              const rockSprite = this.atlas.getSoftRockSprite(softRock, sim, entry.openMask);
              this.placeEntitySprite(
                rockSprite.texture,
                sx - rockSprite.ox,
                sy - rockSprite.oy,
                sortY,
              );

              if (softRock.hp < softRock.maxHp) {
                const ratio = Math.max(0, softRock.hp / softRock.maxHp);
                const ore = softRock.oreKind ?? 'stone';
                const barColor = isGemOre(ore) ? hexToNumber(GEM_ORE_VISUALS[ore].light) : 0xffd15c;
                this.placeEntityRect(sx, sy - 5, TILE_SIZE, 2, 0x0f1218, 0.85, sortY + 0.001);
                this.placeEntityRect(
                  sx + 1,
                  sy - 5,
                  Math.max(1, Math.round((TILE_SIZE - 2) * ratio)),
                  1,
                  barColor,
                  1,
                  sortY + 0.002,
                );
              }
            }
          }
        }
      }
    }

    // 7. Village facades (surface)
    if (!inMine) {
      for (const roof of sim.villageRoofsById.values()) {
        const rLeft = roof.tx1 * TILE_SIZE - 24;
        const rRight = (roof.tx2 + 1) * TILE_SIZE + 24;
        const rTop = roof.ty1 * TILE_SIZE - 28;
        const rBottom = (roof.ty2 + 1) * TILE_SIZE + 24;
        if (rRight >= camX && rLeft <= camX + WORLD_WIDTH && rBottom >= camY && rTop <= camY + WORLD_HEIGHT) {
          this.visibleRoofs.push(roof);
          if (!isBuildingIntact(roof, sim)) continue;

          const sx1 = snap(roof.tx1 * TILE_SIZE - camX);
          const sy1 = snap(roof.ty1 * TILE_SIZE - camY);
          const facade = this.atlas.getVillageFacadeSprite(roof, sim, nightGlow);
          this.placeEntitySprite(
            facade.texture,
            sx1 - facade.ox,
            sy1 - facade.oy,
            roof.ty2 * TILE_SIZE + 10,
          );
        }
      }
    }

    // 8. Native GPU dynamic Y-sorted entities (cached body sprites + Graphics/Text overlays)
    for (const m of sim.monsters) {
      if (!m.active) continue;
      this.renderMonster(m, sim, camX, camY, snap);
    }

    if (!inMine) {
      for (const a of sim.animals) {
        if (!a.active) continue;
        this.renderAnimal(a, sim, camX, camY, snap);
      }

      for (const c of sim.microCritters) {
        if (c.active && c.kind === 'bird' && c.state === 'perched') {
          const sx = snap(c.x - camX);
          const sy = snap(c.y - c.z - camY);
          if (sx < -12 || sx > WORLD_WIDTH + 12 || sy < -12 || sy > WORLD_HEIGHT + 12) continue;

          const dir = c.vx < -0.5 ? -1 : 1;
          const hop = Math.sin(c.phase * 1.1) > 0.85;
          const birdSprite = this.atlas.getPerchedBirdSprite(c.color, hop);
          this.placePivotedSprite(birdSprite, sx, sy, c.y, dir, 1, 1);
        }
      }

      for (const boat of sim.boats) {
        if (boat.id === sim.ridingBoatId) continue;
        this.renderBoatInternal(boat, sim, false, camX, camY, snap, boat.y);
      }

      for (const npc of sim.npcs) {
        const sx = snap(npc.x - camX);
        const sy = snap(npc.y - camY);
        if (sx < -28 || sx > WORLD_WIDTH + 28 || sy < -32 || sy > WORLD_HEIGHT + 28) continue;

        const dist = Math.hypot(npc.x - sim.player.x, npc.y - sim.player.y);
        const isNear = dist <= 46;
        const isTethered = sim.tetherTarget?.kind === 'npc' && sim.tetherTarget.npcId === npc.id;

        if (npc.petrified) {
          this.placeEntityRect(sx - 7, sy + 2, 14, 4, 0x121a10, 0.34, npc.y - 0.002);
          const statue = this.atlas.getPetrifiedNpcSprite(isNear || isTethered);
          this.placePivotedSprite(statue, sx, sy, npc.y, 1, 1, 1);

          if (isNear && !isTethered) {
            this.textPool.place(
              `${npc.name} (Piedra)`,
              sx,
              sy - 21,
              0xdce6f2,
              0x1b1612,
              npc.y + 0.003,
            );
          }
        } else {
          if (npc.unpetrifyFlash > 0) {
            const pulse = Math.sin(sim.time * 14) * 0.5 + 0.5;
            const g = this.graphicsPool.acquire(npc.y - 0.002);
            g.ellipse(sx, sy + 1, 8, 4);
            g.stroke({ color: 0xffe876, alpha: 0.4 + pulse * 0.45, width: 1 });
          } else if (isNear) {
            const g = this.graphicsPool.acquire(npc.y - 0.002);
            g.ellipse(sx, sy + 1, 7.5, 3.5);
            g.stroke({ color: 0xffeb8a, alpha: 0.75, width: 1 });
          }

          this.placeEntityRect(sx - 6, sy + 1, 12, 4, 0x121a10, 0.32, npc.y - 0.001);
          const npcSprite = this.atlas.getCharacterBodySprite(
            'guide_npc',
            GUIDE_APPEARANCE,
            npc.facingAngle,
            npc.walkDistance,
            npc.unpetrifyFlash > 1.3,
            false,
            false,
            false,
            GUIDE_NPC_EQUIPMENT,
          );
          this.placePivotedSprite(npcSprite, sx, sy, npc.y, 1, 1, 1);

          if (isNear) {
            this.textPool.place(
              `${npc.name} · Guía`,
              sx,
              sy - 21,
              0xfff0a8,
              0x1e140c,
              npc.y + 0.003,
            );
          }
        }
      }
    }

    for (const wb of sim.wheelbarrows) {
      const sx = snap(wb.x - camX);
      const sy = snap(wb.y - camY);
      if (sx < -24 || sx > WORLD_WIDTH + 24 || sy < -24 || sy > WORLD_HEIGHT + 24) continue;

      const wbSprite = this.atlas.getWheelbarrowSprite(wb, sim);
      this.placePivotedSprite(wbSprite, sx, sy, wb.y, 1, 1, 1);
    }

    for (const pet of sim.pets) {
      if (pet.mode === 'home' || pet.zone !== sim.activeZone) continue;
      const sx = snap(pet.x - camX);
      const sy = snap(pet.y - camY);
      if (sx < -28 || sx > WORLD_WIDTH + 28 || sy < -28 || sy > WORLD_HEIGHT + 28) continue;

      PET_RENDER_SCRATCH.kind = pet.kind;
      PET_RENDER_SCRATCH.x = pet.x;
      PET_RENDER_SCRATCH.y = pet.y;
      PET_RENDER_SCRATCH.vx = pet.vx;
      PET_RENDER_SCRATCH.vy = pet.vy;
      PET_RENDER_SCRATCH.facingAngle = pet.facingAngle;
      PET_RENDER_SCRATCH.hp = pet.maxHp;
      PET_RENDER_SCRATCH.maxHp = pet.maxHp;
      PET_RENDER_SCRATCH.state = pet.knockedOutTimer > 0 ? 'flee' : 'idle';
      PET_RENDER_SCRATCH.variant = pet.variant;
      PET_RENDER_SCRATCH.walkCycle = pet.walkCycle;
      PET_RENDER_SCRATCH.hopZ = pet.hopZ;
      PET_RENDER_SCRATCH.hopVz = pet.hopVz;
      PET_RENDER_SCRATCH.grazeAmount = 0;
      PET_RENDER_SCRATCH.tailPhase = pet.tailPhase;
      PET_RENDER_SCRATCH.hitFlash = pet.hitFlash;
      PET_RENDER_SCRATCH.sheared = pet.sheared;

      const dir = Math.cos(pet.facingAngle) >= -0.05 ? 1 : -1;
      const speed = Math.hypot(pet.vx, pet.vy);
      const isMoving = speed > 4;
      const bodyBob = isMoving ? Math.abs(Math.sin(pet.walkCycle)) * 1.1 : Math.sin(sim.time * 2.4) * 0.25;
      const hop = Math.round(pet.hopZ);
      const bodyY = snap(sy - hop - bodyBob);

      const shadowW = getAnimalShadowWidth(pet.kind);
      this.placeEntityRect(
        sx - Math.floor(shadowW / 2),
        sy + 1,
        shadowW,
        3,
        0x101610,
        0.3,
        pet.y - 0.002,
      );

      const petSprite = this.atlas.getAnimalBodySprite(PET_RENDER_SCRATCH, sim.time);
      this.placePivotedSprite(petSprite, sx, bodyY, pet.y, dir, 1, 1);

      const isTall =
        pet.kind === 'cow' ||
        pet.kind === 'polar_bear' ||
        pet.kind === 'deer' ||
        pet.kind === 'gazelle';
      const collarX = isTall ? 4 : pet.kind === 'owl' ? -2 : 2;
      const collarY = isTall ? -8 : pet.kind === 'owl' ? -5 : -6;
      this.placeFlippedRect(sx, bodyY, dir, collarX - 1, collarY - 1, 5, 3, 0x1f1612, 1, pet.y + 0.001);
      this.placeFlippedRect(
        sx,
        bodyY,
        dir,
        collarX,
        collarY,
        3,
        2,
        hexToNumber(pet.collarColor),
        1,
        pet.y + 0.0011,
      );

      if (pet.bagSlots.length > 0) {
        const bagX = isTall ? -5 : -4;
        const bagY = isTall ? -9 : -7;
        this.placeFlippedRect(sx, bodyY, dir, bagX - 1, bagY - 1, 6, 5, 0x291a12, 1, pet.y + 0.0012);
        this.placeFlippedRect(sx, bodyY, dir, bagX, bagY, 4, 3, 0x9c6236, 1, pet.y + 0.0013);
        this.placeFlippedRect(sx, bodyY, dir, bagX + 1, bagY + 1, 2, 1, 0xe0b35e, 1, pet.y + 0.0014);
      }

      if (pet.kind === 'owl') {
        this.placeFlippedRect(sx, bodyY, dir, 1, -5, 2, 2, 0xffe585, 1, pet.y + 0.0015);
      }

      if (pet.knockedOutTimer > 0) {
        const orbit = sim.time * 4.5;
        const barY = (isTall ? sy - 19 : sy - 16) - hop;
        this.placeEntityRect(snap(sx + Math.cos(orbit) * 5) - 1, barY, 2, 2, 0xffe570, 1, pet.y + 0.002);
        this.placeEntityRect(
          snap(sx + Math.cos(orbit + Math.PI) * 5) - 1,
          barY - 1,
          2,
          2,
          0xffe570,
          1,
          pet.y + 0.002,
        );
      } else if (pet.hp < pet.maxHp) {
        const ratio = Math.max(0, pet.hp / pet.maxHp);
        const barY = (isTall ? sy - 19 : sy - 16) - hop;
        this.placeEntityRect(sx - 6, barY, 12, 3, 0x140e0e, 0.85, pet.y + 0.002);
        this.placeEntityRect(
          sx - 5,
          barY + 1,
          Math.max(1, Math.round(10 * ratio)),
          1,
          0x73e88c,
          1,
          pet.y + 0.003,
        );
      }
    }

    // Player (uses rawCamX/rawCamY — keeps smooth sub-step alignment with computeRenderCamera)
    const pEq = resolveEquipmentVisuals(
      sim.player.equipment,
      sim.player.accessories,
      sim.player.backpack.length > 0,
    );
    const pVisualKey = makeCharacterVisualKey(sim.playerAppearance, pEq);
    this.renderPlayer(sim, rawCamX, rawCamY, snap, pEq, pVisualKey);

    // 9. World Drops (Layer 4, placed in fxLayer index 0 below particles/projectiles)
    for (const drop of sim.drops) {
      if (!drop.active) continue;
      const ox = snap(drop.x - camX);
      const oy = snap(drop.y - drop.z - Math.sin(sim.time * 5 + drop.bobPhase) * 1.5 - camY);
      if (ox < -10 || ox > WORLD_WIDTH + 10 || oy < -10 || oy > WORLD_HEIGHT + 10) continue;

      const fadeRemain = DROP_LIFETIME_SECONDS - drop.age;
      const fadeAlpha = fadeRemain < 3 ? Math.max(0.15, fadeRemain / 3) : 1;

      this.placePooledRect(
        this.dropPool,
        ox - 2.5,
        snap(drop.y - camY) + 1,
        drop.count > 1 ? 6 : 5,
        2,
        0x141c10,
        0.28 * fadeAlpha,
      );

      const dropTex = this.atlas.getDropTexture(drop.itemId);
      if (!dropTex) continue;

      if (drop.count > 1) {
        const back = this.placePooledSprite(
          this.dropPool,
          dropTex,
          ox - 3.5 + 1.5,
          oy - 5.5 - 1,
          fadeAlpha * 0.68,
          true,
        );
        back.scale.set(7 / dropTex.orig.width, 7 / dropTex.orig.height);
      }

      const front = this.placePooledSprite(
        this.dropPool,
        dropTex,
        ox - 3.5,
        oy - 5.5,
        fadeAlpha,
        true,
      );
      front.scale.set(7 / dropTex.orig.width, 7 / dropTex.orig.height);
    }

    // 10. Overhead Layer (Layer 6: Tree Canopies -> Village Roofs -> Primordial Stone HP Bars)
    for (const tree of this.visibleTrees) {
      const sx = snap(tree.x - camX);
      const sy = snap(tree.y - camY);
      if (sx < -68 || sx > WORLD_WIDTH + 68 || sy < -48 || sy > WORLD_HEIGHT + 92) continue;

      const s = getTreeSizeVisualScale(tree.sizeTier);
      const sc = (n: number) => Math.max(1, Math.round(n * s));
      const ofs = (n: number) => Math.round(n * s);

      const fadeR = Math.max(15, Math.round(22 * s));
      const canopyMidY = tree.y - Math.round(13 * s);
      const dxP = sim.player.x - tree.x;
      const dyP = sim.player.y - canopyMidY;
      const nearPlayer =
        Math.abs(dxP) < fadeR &&
        Math.abs(dyP) < fadeR &&
        dxP * dxP + dyP * dyP < fadeR * fadeR;
      const canopyAlpha = nearPlayer ? 0.5 : 1;

      const shake = tree.shakeTimer > 0 ? Math.sin(tree.shakeTimer * 48) * 2 : 0;
      const cx = snap(sx + shake);
      const cy = sy - Math.round((tree.species === 'redwood' ? 20 : 18) * s);

      const cachedBiome = this.getCachedBiome(tree.tx, tree.ty, sim.worldSeed);
      const { canopy } = this.atlas.getTreeCanopySprite(tree, sim.worldSeed, sim.time, cachedBiome);
      this.placePooledSprite(
        this.canopyPool,
        canopy.texture,
        cx - canopy.ox,
        cy - canopy.oy,
        canopyAlpha,
      );

      if (tree.hasBeehive) {
        const readyToday = sim.harvestedBeehiveDays.get(tree.id) !== sim.dayNumber;
        const hive = this.atlas.getBeehiveSprite(readyToday);
        const hx = cx + ofs(7);
        const hy = cy + ofs(6);
        this.placePooledSprite(this.canopyPool, hive.texture, hx - hive.ox, hy - hive.oy, canopyAlpha);
        if (readyToday) {
          const bee1X = snap(hx + Math.cos(sim.time * 5 + tree.tx) * 4);
          const bee1Y = snap(hy + 2 + Math.sin(sim.time * 7 + tree.ty) * 2);
          this.placePooledRect(this.canopyPool, bee1X, bee1Y, 1, 1, 0xffe866, canopyAlpha);
        }
      }

      if (tree.hp < tree.maxHp) {
        const ratio = Math.max(0, tree.hp / tree.maxHp);
        const barW = Math.max(12, Math.min(26, sc(16)));
        const barY = cy - getTreeCanopyHpOffset(tree.species, s);
        const bx = cx - Math.floor(barW / 2);
        this.placePooledRect(this.canopyPool, bx, barY, barW, 3, 0x18100a, 0.85);
        this.placePooledRect(
          this.canopyPool,
          bx + 1,
          barY + 1,
          Math.max(1, Math.round((barW - 2) * ratio)),
          1,
          0x8ce86b,
          1,
        );
      }
    }

    if (!inMine) {
      for (const roof of this.visibleRoofs) {
        if (!isBuildingIntact(roof, sim)) continue;

        const wx1 = roof.tx1 * TILE_SIZE;
        const wy1 = roof.ty1 * TILE_SIZE;
        const wx2 = (roof.tx2 + 1) * TILE_SIZE;
        const wy2 = (roof.ty2 + 1) * TILE_SIZE;

        const sx1 = snap(wx1 - camX);
        const sy1 = snap(wy1 - camY);
        const sx2 = snap(wx2 - camX);
        const sy2 = snap(wy2 - camY);
        if (sx2 < -18 || sx1 > WORLD_WIDTH + 18 || sy2 < -24 || sy1 > WORLD_HEIGHT + 18) continue;

        const playerInside =
          sim.player.x >= wx1 + 3 &&
          sim.player.x <= wx2 - 3 &&
          sim.player.y >= wy1 + 3 &&
          sim.player.y <= wy2 - 3;
        const roofAlpha = playerInside ? 0.14 : 1;

        const roofSprite = this.atlas.getVillageRoofSprite(roof, sim);
        this.placePooledSprite(
          this.roofPool,
          roofSprite.texture,
          sx1 - roofSprite.ox,
          sy1 - roofSprite.oy,
          roofAlpha,
        );

        if (roof.hasChimney) {
          const hearth = getStructureAtTileFromMap(sim.structuresByTile, roof.chimneyTx, roof.chimneyTy);
          if (hearth && (hearth.kind === 'furnace' || hearth.kind === 'campfire')) {
            const ry = sy1 - 13;
            const chX = snap(roof.chimneyTx * TILE_SIZE + 1 - camX);
            const chY = snap(ry - 2);
            for (let i = 0; i < 2; i++) {
              const phase = (sim.time * 0.75 + i * 0.5 + roof.chimneyTx * 0.13) % 1;
              const puffX = snap(chX + 2 + Math.sin(phase * 5 + roof.chimneyTy) * 2.5);
              const puffY = snap(chY - 7 - phase * 11);
              const puffAlpha = 0.55 * (1 - phase) * roofAlpha;
              this.placePooledRect(this.roofPool, puffX, puffY, 3, 3, 0xe1e4e8, puffAlpha);
            }
          }
        }
      }

      for (const st of this.visiblePrimordialStones) {
        if (st.maxHp <= 0) continue;
        const hpRatio = Math.max(0, Math.min(1, st.hp / st.maxHp));
        if (hpRatio >= 0.999) continue;

        const sx = snap(st.x - camX);
        const sy = snap(st.y - camY);
        if (sx < -76 || sx > WORLD_WIDTH + 76 || sy < -64 || sy > WORLD_HEIGHT + 96) continue;

        const lore = getPrimordialStoneLore(st.stoneIndex ?? 0);
        const barW = 48;
        const fillW = Math.max(1, Math.round(barW * hpRatio));
        const bx = sx - Math.floor(barW / 2);
        const by = sy - 79;
        const fillTint = hpRatio > 0.35 ? hexToNumber(lore.runeHex) : 0xff7b54;

        this.placePooledRect(this.hpBarPool, bx - 2, by - 2, barW + 4, 7, 0x0f1318, 1);
        this.placePooledRect(this.hpBarPool, bx - 1, by - 1, barW + 2, 5, 0x737f8c, 1);
        this.placePooledRect(this.hpBarPool, bx, by, barW, 3, 0x1f262e, 1);
        this.placePooledRect(this.hpBarPool, bx, by, fillW, 3, fillTint, 1);
      }
    }

    this.entityPool.endFrame();
    this.graphicsPool.endFrame();
    this.textPool.endFrame();
    this.dropPool.endFrame();
    this.canopyPool.endFrame();
    this.roofPool.endFrame();
    this.hpBarPool.endFrame();
  }

  destroy(): void {
    this.entityPool.destroy();
    this.graphicsPool.destroy();
    this.textPool.destroy();
    this.dropPool.destroy();
    this.canopyPool.destroy();
    this.roofPool.destroy();
    this.hpBarPool.destroy();
    this.dropsContainer.destroy();
    this.canopiesContainer.destroy();
    this.roofsContainer.destroy();
    this.hpBarsContainer.destroy();
  }
}
