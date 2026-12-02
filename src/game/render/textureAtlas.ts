import { Texture, type Renderer } from 'pixi.js';
import { drawCharacterModel } from '../characterSprite';
import { getOrCreateDropCanvas } from '../dropSprites';
import { getMaterialStructureMeta, getStructureFootprint, isTorchStructureKind } from '../items';
import type { CharacterAppearance } from '../profiles';
import {
  CUT_TUFT_H,
  CUT_TUFT_OX,
  CUT_TUFT_OY,
  CUT_TUFT_W,
  STONE_SPRITE_H,
  STONE_SPRITE_OX,
  STONE_SPRITE_OY,
  STONE_SPRITE_W,
  TREE_CANOPY_SPRITE_H,
  TREE_CANOPY_SPRITE_OX,
  TREE_CANOPY_SPRITE_OY,
  TREE_CANOPY_SPRITE_W,
  TREE_TRUNK_SPRITE_H,
  TREE_TRUNK_SPRITE_OX,
  TREE_TRUNK_SPRITE_OY,
  TREE_TRUNK_SPRITE_W,
  TUFT_OX,
  TUFT_OY,
  drawBoat,
  drawFarmCrop,
  drawMicroCritter,
  drawMineSurfacePortal,
  drawPlacedStructure,
  drawSegmentedAnimal,
  drawSegmentedMonster,
  drawSoftRock,
  drawVillageBuildingFacade,
  drawVillageRoof,
  drawWheelbarrow,
  getTuftCombinedOffset,
  getTuftSpriteBundle,
  getVillageWindowTiles,
  isFenceConnectable,
  isWoodWallFamilyKind,
  paintStonePixels,
  paintTreeCanopyPixels,
  paintTreeTrunkPixels,
  setRendererActiveScale,
} from '../renderer';
import type { GameSimulation } from '../simulation';
import { TileGridMap, tileMapHas } from '../spatialMap';
import type {
  AnimalEntity,
  BiomeId,
  BiomePalette,
  BoatEntity,
  EquipmentVisuals,
  FarmPlot,
  GrassTuft,
  ItemId,
  MineSoftRock,
  MonsterEntity,
  PlacedStructure,
  StoneEntity,
  TreeEntity,
  VillageRoof,
  WheelbarrowEntity,
  WorldSite,
} from '../types';
import { TILE_SIZE, getBiomeAt, getStructureAtTileFromMap } from '../world';
import { PackedAtlasPool } from './packedAtlas';

export interface BakedSprite {
  texture: Texture;
  ox: number;
  oy: number;
  width?: number;
  height?: number;
}

const MAX_BAKED_SPRITES = 2048;
const MAX_DYNAMIC_BAKED = 512;

function quantizeRadians(angle: number, buckets: number): number {
  const twoPi = Math.PI * 2;
  const norm = ((angle % twoPi) + twoPi) % twoPi;
  return Math.round((norm / twoPi) * buckets) % buckets;
}

const LARGE_MONSTER_KINDS = new Set<MonsterEntity['kind']>([
  'flash_sentinel',
  'elder_golem',
  'hay_behemoth',
  'moss_colossus',
  'willow_colossus',
  'meadow_wyrm',
  'ancient_hydra',
  'sylvan_leviathan',
  'stone_sentinel',
  'ice_golem',
  'bloom_treant',
  'fungal_warden',
  'mycelium_brute',
  'meadow_centipede',
  'ruin_crawler',
  'silk_serpent',
]);

function solveSinTime(freq: number, phase: number, targetSin: number): number {
  const clamped = Math.max(-1, Math.min(1, targetSin));
  return (Math.asin(clamped) - phase) / freq;
}

const EMPTY_STRUCTURE_MAP = new TileGridMap<PlacedStructure>();

export class PixiTextureAtlas {
  private readonly staticPool = new PackedAtlasPool(8, 1024);
  private readonly dynamicPool = new PackedAtlasPool(4, 512);

  private readonly dropTextures = new Map<ItemId, Texture>();
  private wrappedCanvasTextures = new WeakMap<HTMLCanvasElement, Texture>();
  private readonly bakedCache = new Map<string, BakedSprite>();
  private readonly dynamicCache = new Map<string, BakedSprite>();

  private beehiveReady: BakedSprite | null = null;
  private beehiveEmpty: BakedSprite | null = null;
  private windmillBlades: BakedSprite | null = null;

  beginFrame(): { staticGeneration: number; dynamicGeneration: number } {
    if (this.staticPool.shouldResetNextFrame || this.bakedCache.size >= MAX_BAKED_SPRITES) {
      this.bakedCache.clear();
      this.dropTextures.clear();
      this.wrappedCanvasTextures = new WeakMap<HTMLCanvasElement, Texture>();
      this.beehiveReady = null;
      this.beehiveEmpty = null;
      this.windmillBlades = null;
      this.staticPool.resetPool();
    }
    if (this.dynamicPool.shouldResetNextFrame || this.dynamicCache.size >= MAX_DYNAMIC_BAKED) {
      this.dynamicCache.clear();
      this.dynamicPool.resetPool();
    }
    return {
      staticGeneration: this.staticPool.currentGeneration,
      dynamicGeneration: this.dynamicPool.currentGeneration,
    };
  }

  flushDirtyPages(renderer?: Renderer): void {
    this.staticPool.flushDirtyPages(renderer);
    this.dynamicPool.flushDirtyPages(renderer);
  }

  private wrapRendererCanvas(canvas: HTMLCanvasElement): Texture {
    const existing = this.wrappedCanvasTextures.get(canvas);
    if (existing) return existing;
    const texture = this.staticPool.blitCanvas(canvas);
    this.wrappedCanvasTextures.set(canvas, texture);
    return texture;
  }

  private getOrBake(
    key: string,
    w: number,
    h: number,
    ox: number,
    oy: number,
    draw: (ctx: CanvasRenderingContext2D) => void,
  ): BakedSprite {
    const existing = this.bakedCache.get(key);
    if (existing) {
      return existing;
    }

    if (this.bakedCache.size >= MAX_BAKED_SPRITES) {
      this.staticPool.markNeedsReset();
    }

    const texture = this.staticPool.bake(w, h, (ctx) => {
      setRendererActiveScale(1);
      draw(ctx);
    });
    const entry: BakedSprite = { texture, ox, oy, width: w, height: h };
    this.bakedCache.set(key, entry);
    return entry;
  }

  private getOrBakeDynamic(
    key: string,
    w: number,
    h: number,
    ox: number,
    oy: number,
    draw: (ctx: CanvasRenderingContext2D) => void,
  ): BakedSprite {
    const existing = this.dynamicCache.get(key);
    if (existing) {
      return existing;
    }

    if (this.dynamicCache.size >= MAX_DYNAMIC_BAKED) {
      this.dynamicPool.markNeedsReset();
    }

    const texture = this.dynamicPool.bake(w, h, (ctx) => {
      setRendererActiveScale(1);
      draw(ctx);
    });
    const entry: BakedSprite = { texture, ox, oy, width: w, height: h };
    this.dynamicCache.set(key, entry);
    return entry;
  }

  getDropTexture(itemId: ItemId): Texture | null {
    const cached = this.dropTextures.get(itemId);
    if (cached) return cached;
    const canvas = getOrCreateDropCanvas(itemId);
    if (!canvas) return null;
    const texture = this.staticPool.blitCanvas(canvas);
    this.dropTextures.set(itemId, texture);
    return texture;
  }

  getCutTuftSprite(palette: BiomePalette): BakedSprite {
    const key = `ct:${palette.id}`;
    return this.getOrBake(key, CUT_TUFT_W, CUT_TUFT_H, CUT_TUFT_OX, CUT_TUFT_OY, (c) => {
      c.fillStyle = palette.bladeBase;
      c.fillRect(CUT_TUFT_OX - 3, CUT_TUFT_OY - 1, 2, 2);
      c.fillRect(CUT_TUFT_OX + 1, CUT_TUFT_OY, 2, 2);
    });
  }

  getTuftSpriteParts(
    tuft: GrassTuft,
    palette: BiomePalette,
    bxInt: number,
    byInt: number,
  ): {
    staticOrCombined?: Texture;
    base?: Texture;
    crown?: Texture;
    ox: number;
    oy: number;
  } {
    const bundle = getTuftSpriteBundle(tuft.kind, palette);
    if (bundle.staticOnly) {
      return {
        staticOrCombined: this.wrapRendererCanvas(bundle.combined),
        ox: TUFT_OX,
        oy: TUFT_OY,
      };
    }
    if (byInt === 0) {
      const clampedBx = Math.max(-2, Math.min(2, bxInt));
      return {
        staticOrCombined: this.wrapRendererCanvas(getTuftCombinedOffset(bundle, clampedBx)),
        ox: TUFT_OX,
        oy: TUFT_OY,
      };
    }
    return {
      base: this.wrapRendererCanvas(bundle.base!),
      crown: this.wrapRendererCanvas(bundle.crown!),
      ox: TUFT_OX,
      oy: TUFT_OY,
    };
  }

  getStoneSprite(stone: StoneEntity, palette: BiomePalette): BakedSprite {
    const usesBiome =
      stone.oreKind !== 'crystal' &&
      stone.oreKind !== 'ruby' &&
      stone.oreKind !== 'sapphire' &&
      stone.oreKind !== 'emerald' &&
      stone.oreKind !== 'amethyst' &&
      (!stone.rockKind || stone.rockKind === 'stone');
    const key = `stn:${stone.size}|${stone.oreKind}|${stone.rockKind ?? 'stone'}|${usesBiome ? palette.id : ''}|${stone.hitFlash > 0 ? 1 : 0}`;
    return this.getOrBake(key, STONE_SPRITE_W, STONE_SPRITE_H, STONE_SPRITE_OX, STONE_SPRITE_OY, (g) => {
      paintStonePixels(g, STONE_SPRITE_OX, STONE_SPRITE_OY, stone, palette);
    });
  }

  getTreeTrunkSprite(tree: TreeEntity): BakedSprite {
    const key = `trk:${tree.species}|${tree.sizeTier}|${tree.chopped ? 1 : 0}|${tree.hitFlash > 0 ? 1 : 0}|${tree.species === 'palm' ? (tree.tx & 1) : 0}`;
    return this.getOrBake(
      key,
      TREE_TRUNK_SPRITE_W,
      TREE_TRUNK_SPRITE_H,
      TREE_TRUNK_SPRITE_OX,
      TREE_TRUNK_SPRITE_OY,
      (g) => {
        paintTreeTrunkPixels(g, TREE_TRUNK_SPRITE_OX, TREE_TRUNK_SPRITE_OY, tree);
      },
    );
  }

  getTreeCanopySprite(
    tree: TreeEntity,
    worldSeed: number,
    time: number,
    cachedBiome?: BiomeId,
  ): { canopy: BakedSprite; needsBiome: boolean; biome: BiomeId } {
    const needsBiome =
      tree.species === 'willow' ||
      tree.species === 'birch' ||
      tree.species === 'oak' ||
      tree.species === 'apple';
    const biome: BiomeId = needsBiome ? (cachedBiome ?? getBiomeAt(tree.tx, tree.ty, worldSeed)) : 'dawn_meadow';
    const sway = tree.species === 'willow' ? Math.round(Math.sin(time * 1.9 + tree.tx) * 1) : 0;
    const key = `cnp:${tree.species}|${tree.sizeTier}|${needsBiome ? biome : ''}|${tree.hitFlash > 0 ? 1 : 0}|${tree.species === 'palm' ? (tree.tx & 1) : 0}|${sway}`;
    const canopy = this.getOrBake(
      key,
      TREE_CANOPY_SPRITE_W,
      TREE_CANOPY_SPRITE_H,
      TREE_CANOPY_SPRITE_OX,
      TREE_CANOPY_SPRITE_OY,
      (g) => {
        paintTreeCanopyPixels(g, TREE_CANOPY_SPRITE_OX, TREE_CANOPY_SPRITE_OY, tree, biome, sway);
      },
    );
    return {
      canopy,
      needsBiome,
      biome,
    };
  }

  getBeehiveSprite(readyToday: boolean): BakedSprite {
    if (readyToday && this.beehiveReady) return this.beehiveReady;
    if (!readyToday && this.beehiveEmpty) return this.beehiveEmpty;

    const texture = this.staticPool.bake(6, 8, (ctx) => {
      const hx = 3;
      const hy = 2;
      ctx.fillStyle = '#472b14';
      ctx.fillRect(hx - 1, hy - 2, 2, 2);
      ctx.fillStyle = '#5c3818';
      ctx.fillRect(hx - 3, hy, 6, 6);
      ctx.fillStyle = readyToday ? '#e8a825' : '#9c7838';
      ctx.fillRect(hx - 2, hy + 1, 4, 4);
      ctx.fillStyle = readyToday ? '#ffd959' : '#b89452';
      ctx.fillRect(hx - 2, hy + 2, 4, 1);
      ctx.fillStyle = '#3b2410';
      ctx.fillRect(hx - 1, hy + 4, 2, 1);
    });
    const sprite: BakedSprite = { texture, ox: 3, oy: 2, width: 6, height: 8 };
    if (readyToday) {
      this.beehiveReady = sprite;
    } else {
      this.beehiveEmpty = sprite;
    }
    return sprite;
  }

  getSoftRockSprite(rock: MineSoftRock, sim: GameSimulation, openMask: number): BakedSprite {
    const toneShift = ((rock.tx * 7 + rock.ty * 13) & 3) === 0 ? 1 : 0;
    const flash = rock.hitFlash > 0 ? 1 : 0;
    const key = `sr:${rock.rockKind ?? 'stone'}|${rock.oreKind ?? 'stone'}|${openMask}|${toneShift}|${flash}`;
    return this.getOrBake(key, 8, 10, 0, 2, (ctx) => {
      const proxyRock: MineSoftRock = {
        ...rock,
        hp: rock.maxHp,
      };
      const camX = rock.tx * TILE_SIZE;
      const camY = rock.ty * TILE_SIZE - 2;
      drawSoftRock(ctx, proxyRock, sim, camX, camY, openMask);
    });
  }

  getFarmCropSprite(plot: FarmPlot, time: number): BakedSprite {
    const sway = Math.round(Math.sin(time * 2.2 + plot.tx * 0.8) * (plot.stage >= 2 ? 1 : 0));
    const sparkle = plot.stage >= 3 && Math.sin(time * 5 + plot.tx * 2 + plot.ty) > 0.65 ? 1 : 0;
    const key = `crop:${plot.cropKind}|${plot.stage}|${sway}|${sparkle}`;
    return this.getOrBake(key, 12, 12, 6, 8, (ctx) => {
      const camX = plot.tx * TILE_SIZE + TILE_SIZE / 2 - 6;
      const camY = plot.ty * TILE_SIZE + TILE_SIZE / 2 - 8;
      drawFarmCrop(ctx, plot, time, camX, camY);
    });
  }

  getMinePortalSprite(site: WorldSite, sim: GameSimulation, nearPortal: boolean): BakedSprite {
    const pulse = Math.sin(sim.time * 8 + site.regionX) > 0 ? 1 : 0;
    const key = `portal:${nearPortal ? 1 : 0}|${pulse}`;
    return this.getOrBake(key, 52, 40, 26, 30, (ctx) => {
      const wx = site.centerTx * TILE_SIZE + TILE_SIZE / 2;
      const wy = site.centerTy * TILE_SIZE + TILE_SIZE / 2;
      const fakeTime = pulse ? solveSinTime(8, site.regionX, 1) : solveSinTime(8, site.regionX, -1);
      const proxySim = {
        ...sim,
        time: fakeTime,
        player: {
          ...sim.player,
          x: nearPortal ? wx : -99999,
          y: nearPortal ? wy + 2 : -99999,
        },
      } as GameSimulation;
      drawMineSurfacePortal(ctx, site, proxySim, wx - 26, wy - 30);
    });
  }

  getWindmillBladesSprite(): BakedSprite {
    if (this.windmillBlades) return this.windmillBlades;
    const texture = this.staticPool.bake(38, 38, (ctx) => {
      ctx.save();
      ctx.translate(19, 19);
      for (let arm = 0; arm < 4; arm++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#5c361c';
        ctx.fillRect(-1, -17, 2, 17);
        ctx.fillStyle = '#f7eed7';
        ctx.fillRect(1, -16, 4, 11);
        ctx.fillStyle = '#d4c3a1';
        ctx.fillRect(1, -13, 4, 1);
        ctx.fillRect(1, -9, 4, 1);
        ctx.fillStyle = '#754829';
        ctx.fillRect(1, -16, 4, 1);
      }
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(-2, -2, 4, 4);
      ctx.fillStyle = '#d49a57';
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    });
    this.windmillBlades = { texture, ox: 19, oy: 19, width: 38, height: 38 };
    return this.windmillBlades;
  }

  getStructureSprite(st: PlacedStructure, sim: GameSimulation): {
    base: BakedSprite;
    windmillBlades?: BakedSprite;
  } {
    const flash = st.hitFlash > 0 ? 1 : 0;
    const rot = (st.rotation ?? 0) % 4;
    const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
    const fpW = st.widthTiles ?? fp.w;
    const time = sim.time;

    if (st.kind === 'windmill') {
      const night = sim.dayProgress >= 0.65 || sim.dayProgress < 0.08 ? 1 : 0;
      const key = `st:windmill|${night}|${flash}`;
      const base = this.getOrBake(key, 20, 36, 10, 28, (ctx) => {
        const sx = 10;
        const sy = 28;
        ctx.fillStyle = 'rgba(18, 26, 16, 0.38)';
        ctx.fillRect(sx - 9, sy + 2, 18, 6);
        ctx.fillStyle = '#24292e';
        ctx.fillRect(sx - 8, sy - 4, 16, 9);
        ctx.fillStyle = flash ? '#ffffff' : '#737e8a';
        ctx.fillRect(sx - 7, sy - 3, 14, 7);
        ctx.fillStyle = '#2b1b10';
        ctx.fillRect(sx - 7, sy - 20, 14, 17);
        ctx.fillStyle = flash ? '#ffffff' : '#d9cbb0';
        ctx.fillRect(sx - 6, sy - 19, 12, 16);
        ctx.fillStyle = '#754829';
        ctx.fillRect(sx - 6, sy - 11, 12, 2);
        ctx.fillRect(sx - 6, sy - 19, 2, 16);
        ctx.fillRect(sx + 4, sy - 19, 2, 16);
        ctx.fillStyle = '#3b2414';
        ctx.fillRect(sx - 2, sy - 3, 4, 6);
        ctx.fillStyle = night ? '#ffcf54' : '#4a6b82';
        ctx.fillRect(sx - 2, sy - 16, 4, 4);
        ctx.fillStyle = '#24160c';
        ctx.fillRect(sx - 8, sy - 24, 16, 5);
        ctx.fillRect(sx - 5, sy - 27, 10, 3);
        ctx.fillStyle = flash ? '#ffffff' : '#bf4f39';
        ctx.fillRect(sx - 7, sy - 23, 14, 3);
        ctx.fillRect(sx - 4, sy - 26, 8, 3);
        ctx.fillStyle = '#e07258';
        ctx.fillRect(sx - 3, sy - 25, 6, 2);
      });
      return { base, windmillBlades: this.getWindmillBladesSprite() };
    }

    if (st.kind === 'primordial_stone') {
      const stoneIdx = st.stoneIndex ?? 0;
      const hpRatio = st.maxHp > 0 ? Math.max(0, Math.min(1, st.hp / st.maxHp)) : 1;
      const dmgTier = hpRatio < 0.35 ? 3 : hpRatio < 0.65 ? 2 : hpRatio < 0.94 ? 1 : 0;
      const pulseSin = Math.sin(time * 2.4 + stoneIdx * 0.95);
      const pulseStep = Math.round(((pulseSin + 1) * 0.5) * 6);
      const targetSin = (pulseStep / 6) * 2 - 1;
      const key = `st:pstone|${stoneIdx}|${dmgTier}|${pulseStep}|${flash}`;
      const base = this.getOrBake(key, 70, 100, 35, 76, (ctx) => {
        const fakeTime = solveSinTime(2.4, stoneIdx * 0.95, targetSin);
        const proxySim = { ...sim, time: fakeTime } as GameSimulation;
        drawPlacedStructure(ctx, st, proxySim, st.x - 35, st.y - 76);
      });
      return { base };
    }

    const matMeta = getMaterialStructureMeta(st.kind);
    if (matMeta) {
      let extraKey = '';
      let fakeTime = time;

      if (matMeta.archetype === 'wall' || matMeta.archetype === 'brick_wall') {
        const isMatch = (tx: number, ty: number) =>
          isWoodWallFamilyKind(getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind);
        const connL = isMatch(st.tx - 1, st.ty) ? 1 : 0;
        const connR = isMatch(st.tx + 1, st.ty) ? 2 : 0;
        const connU = isMatch(st.tx, st.ty - 1) ? 4 : 0;
        const connD = isMatch(st.tx, st.ty + 1) ? 8 : 0;
        const connUL = isMatch(st.tx - 1, st.ty - 1) ? 16 : 0;
        const connUR = isMatch(st.tx + 1, st.ty - 1) ? 32 : 0;
        const mask = connL | connR | connU | connD | connUL | connUR;
        extraKey = `w:${mask}:${connD ? 0 : st.tx & 1}`;
      } else if (matMeta.archetype === 'fence') {
        const cL = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty)) ? 1 : 0;
        const cR = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty)) ? 2 : 0;
        const cU = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1)) ? 4 : 0;
        const cD = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1)) ? 8 : 0;
        extraKey = `f:${cL | cR | cU | cD}`;
      } else if (matMeta.archetype === 'gate') {
        const cL = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty)) ? 1 : 0;
        const cR = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty)) ? 2 : 0;
        const cU = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1)) ? 4 : 0;
        const cD = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1)) ? 8 : 0;
        extraKey = `g:${cL | cR | cU | cD}:${rot}:${st.isOpen ? 1 : 0}`;
      } else if (matMeta.archetype === 'statue') {
        const step = Math.round(((Math.sin(time * 3.2 + st.tx) + 1) * 0.5) * 6);
        fakeTime = solveSinTime(3.2, st.tx, (step / 6) * 2 - 1);
        extraKey = `st:${step}`;
      } else if (matMeta.archetype === 'brazier') {
        const f = Math.round(Math.sin(time * 13 + st.tx * 2.1));
        fakeTime = solveSinTime(13, st.tx * 2.1, f);
        extraKey = `br:${f}`;
      } else if (matMeta.archetype === 'lantern') {
        const f = Math.sin(time * 10 + st.tx + st.ty) > 0 ? 1 : 0;
        fakeTime = solveSinTime(10, st.tx + st.ty, f ? 1 : -1);
        extraKey = `la:${f}`;
      } else {
        extraKey = `r:${rot}:${fpW}`;
      }

      const key = `mat:${st.kind}|${extraKey}|${flash}`;
      const base = this.getOrBake(key, 26, 38, 13, 28, (ctx) => {
        const proxySim = fakeTime === time ? sim : ({ ...sim, time: fakeTime } as GameSimulation);
        drawPlacedStructure(ctx, st, proxySim, st.x - 13, st.y - 28);
      });
      return { base };
    }

    // Legacy non-matMeta structures
    let extraKey = '';
    let fakeTime = time;

    if (st.kind === 'campfire' || st.kind === 'iron_brazier') {
      const f = Math.sin(time * 15 + st.tx) > 0 ? 1 : 0;
      const freq = st.kind === 'campfire' ? 16 : 15;
      fakeTime = solveSinTime(freq, st.tx, f ? 1 : -1);
      extraKey = `${f}`;
    } else if (isTorchStructureKind(st.kind)) {
      const f = Math.sin(time * 14 + st.ty * 3) > 0 ? 1 : 0;
      fakeTime = solveSinTime(14, st.ty * 3, f ? 1 : -1);
      extraKey = `${f}`;
    } else if (st.kind === 'furnace') {
      const isLit = (st.furnace?.burnTime ?? 0) > 0 ? 1 : 0;
      const f = isLit && Math.sin(time * 15 + st.tx) > 0 ? 1 : 0;
      fakeTime = solveSinTime(15, st.tx, f ? 1 : -1);
      extraKey = `${isLit}:${f}`;
    } else if (st.kind === 'wood_wall') {
      const isMatch = (tx: number, ty: number) =>
        isWoodWallFamilyKind(getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind);
      const mask =
        (isMatch(st.tx - 1, st.ty) ? 1 : 0) |
        (isMatch(st.tx + 1, st.ty) ? 2 : 0) |
        (isMatch(st.tx, st.ty - 1) ? 4 : 0) |
        (isMatch(st.tx, st.ty + 1) ? 8 : 0) |
        (isMatch(st.tx - 1, st.ty - 1) ? 16 : 0) |
        (isMatch(st.tx + 1, st.ty - 1) ? 32 : 0);
      extraKey = `${mask}`;
    } else if (
      st.kind === 'stone_wall' ||
      st.kind === 'silver_wall' ||
      st.kind === 'gold_wall' ||
      st.kind === 'brick_wall' ||
      st.kind === 'terracotta_wall'
    ) {
      const isMatch = (tx: number, ty: number) =>
        isWoodWallFamilyKind(getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind);
      const connD = isMatch(st.tx, st.ty + 1) ? 8 : 0;
      const mask =
        (isMatch(st.tx - 1, st.ty) ? 1 : 0) |
        (isMatch(st.tx + 1, st.ty) ? 2 : 0) |
        (isMatch(st.tx, st.ty - 1) ? 4 : 0) |
        connD |
        (isMatch(st.tx - 1, st.ty - 1) ? 16 : 0) |
        (isMatch(st.tx + 1, st.ty - 1) ? 32 : 0);
      extraKey = `${mask}:${st.tx & 1}`;
    } else if (st.kind === 'mossy_wall') {
      const isMatch = (tx: number, ty: number) => {
        const k = getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind;
        return k === 'mossy_wall' || k === 'stone_wall' || k === 'silver_wall' || k === 'gold_wall';
      };
      const mask =
        (isMatch(st.tx - 1, st.ty) ? 1 : 0) |
        (isMatch(st.tx + 1, st.ty) ? 2 : 0) |
        (isMatch(st.tx, st.ty - 1) ? 4 : 0) |
        (isMatch(st.tx, st.ty + 1) ? 8 : 0) |
        (isMatch(st.tx - 1, st.ty - 1) ? 16 : 0) |
        (isMatch(st.tx + 1, st.ty - 1) ? 32 : 0);
      extraKey = `${mask}:${st.tx & 1}:${(st.tx + st.ty) & 1}`;
    } else if (st.kind === 'hedge_wall') {
      const isMatch = (tx: number, ty: number) =>
        getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind === 'hedge_wall';
      const mask =
        (isMatch(st.tx - 1, st.ty) ? 1 : 0) |
        (isMatch(st.tx + 1, st.ty) ? 2 : 0) |
        (isMatch(st.tx, st.ty - 1) ? 4 : 0) |
        (isMatch(st.tx, st.ty + 1) ? 8 : 0);
      extraKey = `${mask}:${(st.tx + st.ty) % 3 === 0 ? 1 : 0}`;
    } else if (st.kind === 'wood_fence' || st.kind === 'iron_fence') {
      const mask =
        (isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty)) ? 1 : 0) |
        (isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty)) ? 2 : 0) |
        (isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1)) ? 4 : 0) |
        (isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1)) ? 8 : 0);
      extraKey = `${mask}`;
    } else if (st.kind === 'fence_gate') {
      const mask =
        (isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty)) ? 1 : 0) |
        (isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty)) ? 2 : 0) |
        (isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1)) ? 4 : 0) |
        (isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1)) ? 8 : 0);
      extraKey = `${mask}:${rot}:${st.isOpen ? 1 : 0}`;
    } else if (st.kind === 'village_well') {
      const f = Math.sin(time * 4 + st.tx) > 0 ? 1 : 0;
      fakeTime = solveSinTime(4, st.tx, f ? 1 : -1);
      extraKey = `${f}`;
    } else if (st.kind === 'town_fountain') {
      const f = Math.sin(time * 7 + st.tx) > 0 ? 1 : 0;
      fakeTime = solveSinTime(7, st.tx, f ? 1 : -1);
      extraKey = `${f}`;
    } else if (st.kind === 'stone_well') {
      const f = Math.sin(time * 2.5 + st.tx) > 0 ? 1 : 0;
      fakeTime = solveSinTime(2.5, st.tx, f ? 1 : -1);
      extraKey = `${f}`;
    } else if (st.kind === 'amber_lantern') {
      const f = Math.sin(time * 7 + st.tx) > 0 ? 1 : 0;
      fakeTime = solveSinTime(7, st.tx, f ? 1 : -1);
      extraKey = `${f}`;
    } else if (st.kind === 'market_stall' || st.kind === 'flower_pot') {
      extraKey = `${(st.tx + st.ty) & 1}`;
    } else if (st.kind === 'ancient_altar') {
      const f = Math.sin(time * 12 + st.tx) > 0 ? 1 : 0;
      fakeTime = solveSinTime(12, st.tx, f ? 1 : -1);
      extraKey = `${f}`;
    } else if (st.kind === 'monolith') {
      const bright = Math.sin(time * 3.5 + st.tx * 2 + st.ty) > 0.3777 ? 1 : 0;
      fakeTime = solveSinTime(3.5, st.tx * 2 + st.ty, bright ? 1 : -1);
      extraKey = `${bright}`;
    } else if (st.kind === 'arcane_table') {
      const orbBob = Math.round(Math.sin(time * 3.5 + st.tx) * 1);
      fakeTime = solveSinTime(3.5, st.tx, orbBob);
      extraKey = `${orbBob}:${fpW}`;
    } else if (st.kind === 'camp_banner' || st.kind === 'crimson_flag' || st.kind === 'royal_banner') {
      const sway = Math.round(Math.sin(time * 4 + st.tx * 1.7 + st.ty) * 1);
      fakeTime = solveSinTime(4, st.tx * 1.7 + st.ty, sway);
      extraKey = `${sway}`;
    } else if (st.kind === 'monolith_pedestal') {
      const step = Math.round(((Math.sin(time * 4.2 + st.tx) + 1) * 0.5) * 6);
      fakeTime = solveSinTime(4.2, st.tx, (step / 6) * 2 - 1);
      extraKey = `${st.slotted ? 1 : 0}:${step}`;
    } else if (st.kind === 'sentinel_trophy') {
      const step = Math.round(((Math.sin(time * 3.8 + st.tx) + 1) * 0.5) * 6);
      fakeTime = solveSinTime(3.8, st.tx, (step / 6) * 2 - 1);
      extraKey = `${step}`;
    } else if (st.kind === 'carved_monolith') {
      const step = Math.round(((Math.sin(time * 3.4 + st.tx + st.ty) + 1) * 0.5) * 6);
      fakeTime = solveSinTime(3.4, st.tx + st.ty, (step / 6) * 2 - 1);
      extraKey = `${step}`;
    } else if (st.kind === 'geode_lamp') {
      const step = Math.round(((Math.sin(time * 4.5 + st.tx) + 1) * 0.5) * 6);
      fakeTime = solveSinTime(4.5, st.tx, (step / 6) * 2 - 1);
      extraKey = `${step}`;
    } else if (st.kind === 'mine_urn') {
      const intact = st.slotted ? 1 : 0;
      const glint = intact && Math.sin(time * 4 + st.tx + st.ty) > 0.3 ? 1 : 0;
      fakeTime = solveSinTime(4, st.tx + st.ty, glint ? 1 : -1);
      extraKey = `${intact}:${glint}`;
    } else {
      extraKey = `${rot}:${fpW}`;
    }

    const key = `st:${st.kind}|${extraKey}|${flash}`;
    const base = this.getOrBake(key, 26, 38, 13, 28, (ctx) => {
      const proxySim = fakeTime === time ? sim : ({ ...sim, time: fakeTime } as GameSimulation);
      drawPlacedStructure(ctx, st, proxySim, st.x - 13, st.y - 28);
    });
    return { base };
  }

  getVillageFacadeSprite(
    roof: VillageRoof,
    sim: GameSimulation,
    nightGlow: number,
  ): BakedSprite {
    const wx1 = roof.tx1 * TILE_SIZE;
    const wy1 = roof.ty1 * TILE_SIZE;
    const wx2 = (roof.tx2 + 1) * TILE_SIZE;
    const wy2 = (roof.ty2 + 1) * TILE_SIZE;
    const litWindow = nightGlow > 0.22 ? 1 : 0;

    const windows = getVillageWindowTiles(roof);
    let winMask = 0;
    for (let i = 0; i < windows.length; i++) {
      if (tileMapHas(sim.structuresByTile, windows[i].tx, windows[i].ty)) {
        winMask |= 1 << i;
      }
    }

    const ox = 8;
    const oy = 12;
    const w = wx2 - wx1 + 20;
    const h = wy2 - wy1 + 22;
    const key = `facade:${roof.id}|${litWindow}|${winMask}`;
    return this.getOrBake(key, w, h, ox, oy, (ctx) => {
      // Bypass wallKeys intact threshold inside drawVillageBuildingFacade; entityLayer already checks it
      const proxyRoof: VillageRoof = { ...roof, wallKeys: [] };
      drawVillageBuildingFacade(ctx, proxyRoof, sim, nightGlow, wx1 - ox, wy1 - oy);
    });
  }

  getVillageRoofSprite(roof: VillageRoof, sim: GameSimulation): BakedSprite {
    const wx1 = roof.tx1 * TILE_SIZE;
    const wy1 = roof.ty1 * TILE_SIZE;
    const wx2 = (roof.tx2 + 1) * TILE_SIZE;
    const wy2 = (roof.ty2 + 1) * TILE_SIZE;

    const wave = roof.role === 'tower' ? (Math.sin(sim.time * 5 + roof.tx1) > 0 ? 1 : 0) : 0;
    const ox = 6;
    const oy = 22;
    const w = wx2 - wx1 + 12;
    const h = wy2 - wy1 + 28;
    const key = `roof:${roof.id}|${wave}`;
    return this.getOrBake(key, w, h, ox, oy, (ctx) => {
      const fakeTime = roof.role === 'tower' ? solveSinTime(5, roof.tx1, wave ? 1 : -1) : sim.time;
      // Disable playerInside alpha fading and hearth smoke puffs during static bake; entityLayer handles both dynamically
      const proxyRoof: VillageRoof = { ...roof, wallKeys: [] };
      const proxySim = {
        ...sim,
        time: fakeTime,
        structuresByTile: EMPTY_STRUCTURE_MAP,
        player: { ...sim.player, x: -99999, y: -99999 },
      } as GameSimulation;
      drawVillageRoof(ctx, proxyRoof, proxySim, wx1 - ox, wy1 - oy);
    });
  }

  getAnimalBodySprite(a: AnimalEntity, time: number): BakedSprite {
    const speed = Math.hypot(a.vx, a.vy);
    const isMoving = speed > 4;
    const walkSlot = isMoving ? quantizeRadians(a.walkCycle, 6) : -1;
    const grazeSlot = Math.round(a.grazeAmount * 2);
    const tailSlot = Math.sin(a.tailPhase) >= 0 ? 1 : -1;
    const flash = a.hitFlash > 0 ? 1 : 0;

    let stateKey = 'n';
    if (a.kind === 'badger' || a.kind === 'boar' || a.kind === 'polar_bear') {
      stateKey = a.state === 'windup' ? 'w' : a.state === 'charge' ? 'c' : 'n';
    } else if (a.kind === 'fox') {
      stateKey = a.state === 'guide' ? 'g' : 'n';
    } else if (a.kind === 'frog') {
      stateKey = a.hopZ > 0.8 ? 'j' : 'n';
    } else if (a.kind === 'owl') {
      stateKey = a.hopZ > 0.8 || speed > 24 ? 'f' : 'n';
    } else if (a.kind === 'armadillo') {
      stateKey = a.state === 'flee' ? 'fl' : 'n';
    }

    const guidePulse = a.kind === 'fox' && a.state === 'guide' ? (Math.sin(time * 7) > 0 ? 1 : 0) : 0;
    const key = `an:${a.kind}|${a.variant % 4}|${a.sheared ? 1 : 0}|${flash}|${stateKey}|${walkSlot}|${grazeSlot}|${tailSlot}|${guidePulse}`;

    const w = 48;
    const h = 40;
    const ox = 24;
    const oy = 32;
    return this.getOrBakeDynamic(key, w, h, ox, oy, (ctx) => {
      const walkAngle = walkSlot >= 0 ? (walkSlot / 6) * Math.PI * 2 : 0;
      const proxyAnimal: AnimalEntity = {
        ...a,
        x: ox,
        y: oy,
        vx: isMoving ? 10 : 0,
        vy: 0,
        facingAngle: 0,
        walkCycle: walkAngle,
        grazeAmount: grazeSlot / 2,
        tailPhase: tailSlot > 0 ? Math.PI / 2 : -Math.PI / 2,
        hopZ: a.kind === 'frog' && stateKey === 'j' ? 2 : a.kind === 'owl' && stateKey === 'f' ? 2 : 0,
      };
      const fakeTime = guidePulse ? solveSinTime(7, 0, 1) : solveSinTime(7, 0, -1);
      drawSegmentedAnimal(ctx, proxyAnimal, fakeTime, 0, 0, true);
    });
  }

  getMonsterBodySprite(m: MonsterEntity, time: number): BakedSprite {
    const dying = m.dyingTimer > 0;
    const isWindup = !dying && m.state === 'windup';
    const windupPulse = isWindup && Math.sin(m.animPhase * 9) > 0 ? 1 : 0;
    const flash = m.hitFlash > 0 ? 1 : 0;
    const speed = Math.hypot(m.vx, m.vy);
    const isMoving = speed > 4;
    const walkSlot = isMoving ? quantizeRadians(m.walkCycle, 6) : -1;
    const animSlot = Math.floor((((m.animPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 4) % 4;
    const bossHoverSlot = m.kind === 'flash_sentinel' ? Math.floor((((time * 2.5 + m.id) % 4) + 4) % 4) : 0;

    let stateExtra = '';
    if (m.kind === 'elder_golem') {
      const isCharging = !isWindup && m.state === 'recover' && m.variant > 0 && speed > 90;
      stateExtra = `${isCharging ? 'c' : isWindup ? 'w' : 'n'}`;
    } else if (m.kind === 'petal_mantis') {
      stateExtra = isWindup ? 'w' : m.state === 'recover' ? 'r' : 'n';
    } else if (m.kind === 'scarecrow') {
      stateExtra = m.alerted ? 'a' : 'n';
    }

    const shielded = (m.shieldTimer ?? 0) > 0 ? 1 : 0;
    const key = `mn:${m.kind}|${m.variant}|${m.bossPhase ?? 1}|${shielded}|${isWindup ? 1 : 0}|${windupPulse}|${flash}|${walkSlot}|${animSlot}|${bossHoverSlot}|${stateExtra}`;

    const isLarge = LARGE_MONSTER_KINDS.has(m.kind);
    const w = isLarge ? 72 : 48;
    const h = isLarge ? 68 : 48;
    const ox = isLarge ? 36 : 24;
    const oy = isLarge ? 52 : 34;

    return this.getOrBakeDynamic(key, w, h, ox, oy, (ctx) => {
      const walkAngle = walkSlot >= 0 ? (walkSlot / 6) * Math.PI * 2 : 0;
      const animAngle = windupPulse
        ? solveSinTime(9, 0, 1)
        : (animSlot / 4) * Math.PI * 2;
      const bossSpeed = m.kind === 'elder_golem' && stateExtra === 'c' ? 100 : isMoving ? 10 : 0;
      const proxyMonster: MonsterEntity = {
        ...m,
        id: m.kind === 'flash_sentinel' ? 0 : m.id,
        x: ox,
        y: oy,
        vx: bossSpeed,
        vy: 0,
        facingAngle: 0,
        dyingTimer: 0,
        walkCycle: walkAngle,
        animPhase: animAngle,
        hopZ: 0,
      };
      const fakeTime = m.kind === 'flash_sentinel' ? bossHoverSlot / 2.5 : 0;
      drawSegmentedMonster(ctx, proxyMonster, fakeTime, 0, 0, true);
    });
  }

  getCharacterBodySprite(
    visualKey: string,
    appearance: Partial<CharacterAppearance>,
    facingAngle: number,
    walkDistance: number,
    flash: boolean,
    isDashing: boolean,
    seatedInBoat: boolean,
    backpackUnlocked: boolean,
    equipment: Partial<EquipmentVisuals>,
  ): BakedSprite {
    const dirSlot = quantizeRadians(facingAngle, 12);
    const strideAngle = walkDistance * 0.2;
    const stride = seatedInBoat ? 0 : Math.sin(strideAngle);
    const walkSlot = seatedInBoat || Math.abs(stride) < 0.08 ? -1 : quantizeRadians(strideAngle, 8);
    const key = `ch:${visualKey}|${dirSlot}|${walkSlot}|${flash ? 1 : 0}|${isDashing ? 1 : 0}|${seatedInBoat ? 1 : 0}`;

    const w = 28;
    const h = 32;
    const ox = 14;
    const oy = 25;

    return this.getOrBakeDynamic(key, w, h, ox, oy, (ctx) => {
      const snappedAngle = (dirSlot / 12) * Math.PI * 2;
      const snappedWalkDist = walkSlot >= 0 ? ((walkSlot / 8) * Math.PI * 2) / 0.2 : 0;
      drawCharacterModel(ctx, ox, oy, {
        appearance,
        facingAngle: snappedAngle,
        walkDistance: snappedWalkDist,
        squashX: 1,
        squashY: 1,
        flash,
        isDashing,
        seatedInBoat,
        backpackUnlocked,
        equipment,
        snapFn: (v) => Math.round(v),
        bodyOnly: true,
      });
    });
  }

  getPetrifiedNpcSprite(highlighted: boolean): BakedSprite {
    const key = `pnpc:${highlighted ? 1 : 0}`;
    const w = 24;
    const h = 28;
    const ox = 12;
    const oy = 22;

    return this.getOrBakeDynamic(key, w, h, ox, oy, (ctx) => {
      const sx = ox;
      const sy = oy;
      if (highlighted) {
        ctx.fillStyle = '#ffd466';
        ctx.fillRect(sx - 7, sy - 3, 14, 7);
      }
      ctx.fillStyle = '#24292e';
      ctx.fillRect(sx - 6, sy - 2, 12, 6);
      ctx.fillStyle = '#6b7682';
      ctx.fillRect(sx - 5, sy - 1, 10, 4);
      ctx.fillStyle = '#9aa6b3';
      ctx.fillRect(sx - 5, sy - 1, 10, 1);

      ctx.fillStyle = '#24292e';
      ctx.fillRect(sx - 5, sy - 12, 10, 11);
      ctx.fillStyle = '#8b97a6';
      ctx.fillRect(sx - 4, sy - 11, 8, 9);
      ctx.fillStyle = '#b4c0ce';
      ctx.fillRect(sx - 3, sy - 10, 4, 7);
      ctx.fillStyle = '#4e914a';
      ctx.fillRect(sx + 1, sy - 6, 3, 2);
      ctx.fillRect(sx - 4, sy - 1, 3, 1);

      ctx.fillStyle = '#24292e';
      ctx.fillRect(sx - 4, sy - 18, 8, 7);
      ctx.fillStyle = '#a4b0be';
      ctx.fillRect(sx - 3, sy - 17, 6, 5);
      ctx.fillStyle = '#cfdbe8';
      ctx.fillRect(sx - 2, sy - 17, 4, 2);
      ctx.fillStyle = '#48525c';
      ctx.fillRect(sx - 2, sy - 14, 1, 1);
      ctx.fillRect(sx + 1, sy - 14, 1, 1);
    });
  }

  getBoatSprite(boat: BoatEntity, sim: GameSimulation, isRiding: boolean): BakedSprite {
    const cos = Math.cos(boat.facingAngle);
    const sin = Math.sin(boat.facingAngle);
    const horizontal = Math.abs(cos) >= Math.abs(sin);
    const dir = horizontal ? (cos >= 0 ? 1 : -1) : sin >= 0 ? 1 : -1;
    const speed = isRiding ? Math.hypot(sim.player.vx, sim.player.vy) : 0;
    const moving = isRiding && speed > 6;
    const oarSweep = moving ? Math.round(Math.sin(sim.player.walkDistance * 0.25) * 2.5) : 0;
    const nearParked =
      !isRiding &&
      boat.id !== '__ghost_boat__' &&
      sim.activeZone === 'surface' &&
      Math.hypot(boat.x - sim.player.x, boat.y - sim.player.y) <= 44
        ? 1
        : 0;
    const flash = boat.hitFlash > 0 ? 1 : 0;
    const key = `boat:${horizontal ? 1 : 0}|${dir}|${nearParked}|${flash}|${isRiding ? 1 : 0}|${oarSweep}`;

    const w = 28;
    const h = 28;
    const ox = 14;
    const oy = 14;

    return this.getOrBakeDynamic(key, w, h, ox, oy, (ctx) => {
      const snappedAngle = horizontal ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const proxyBoat: BoatEntity = {
        ...boat,
        x: ox,
        y: oy,
        facingAngle: snappedAngle,
      };
      const proxySim = {
        ...sim,
        player: {
          ...sim.player,
          x: nearParked ? ox : -99999,
          y: nearParked ? oy : -99999,
          vx: moving ? 20 : 0,
          vy: 0,
          walkDistance: moving ? Math.asin(Math.max(-1, Math.min(1, oarSweep / 2.5))) / 0.25 : 0,
        },
      } as GameSimulation;
      drawBoat(ctx, proxyBoat, proxySim, isRiding, 0, 0, true);
    });
  }

  getWheelbarrowSprite(wb: WheelbarrowEntity, sim: GameSimulation): BakedSprite {
    const dirSlot = quantizeRadians(wb.facingAngle, 16);
    const isAttached = sim.attachedWheelbarrowId === wb.id ? 1 : 0;
    const nearUnattached =
      !isAttached && Math.hypot(wb.x - sim.player.x, wb.y - sim.player.y) <= 38 ? 1 : 0;
    const hasCargo = wb.slots.some(Boolean) ? 1 : 0;
    const flash = wb.hitFlash > 0 ? 1 : 0;
    const key = `wb:${dirSlot}|${isAttached}|${nearUnattached}|${hasCargo}|${flash}`;

    const w = 28;
    const h = 28;
    const ox = 14;
    const oy = 16;

    return this.getOrBakeDynamic(key, w, h, ox, oy, (ctx) => {
      const proxyWb: WheelbarrowEntity = {
        ...wb,
        x: ox,
        y: oy,
        facingAngle: (dirSlot / 16) * Math.PI * 2,
      };
      const proxySim = {
        ...sim,
        player: {
          ...sim.player,
          x: nearUnattached ? ox : -99999,
          y: nearUnattached ? oy : -99999,
        },
      } as GameSimulation;
      drawWheelbarrow(ctx, proxyWb, proxySim, 0, 0);
    });
  }

  getPerchedBirdSprite(color: string, hop: boolean): BakedSprite {
    const key = `bird:${color}|${hop ? 1 : 0}`;
    const w = 12;
    const h = 12;
    const ox = 6;
    const oy = 8;

    return this.getOrBakeDynamic(key, w, h, ox, oy, (ctx) => {
      drawMicroCritter(
        ctx,
        {
          id: 0,
          kind: 'bird',
          state: 'perched',
          x: ox,
          y: oy,
          z: 0,
          vx: 1,
          vy: 0,
          vz: 0,
          life: 1,
          phase: hop ? 1.5 / 1.1 : 0,
          color,
          active: true,
        },
        0,
        0,
        0,
      );
    });
  }

  destroy(): void {
    this.staticPool.destroy();
    this.dynamicPool.destroy();
    this.dropTextures.clear();
    this.bakedCache.clear();
    this.dynamicCache.clear();
    this.beehiveReady = null;
    this.beehiveEmpty = null;
    this.windmillBlades = null;
  }
}
