import { Container, RenderTexture, Sprite, Texture, type Renderer } from 'pixi.js';
import { generateMineRockForTile } from '../mine';
import { ITEM_DEFINITIONS } from '../items';
import { PET_SPECS } from '../pets';
import {
  DEFAULT_ELDER_GOLEM_GLOW,
  ELDER_GOLEM_VARIANT_GLOW,
  GEM_ORE_VISUALS,
  getLightCutoutStamp,
  getLightGlowStamp,
  getMineChunkMeta,
  getSkyTintOverlay,
  getVillageWindowTiles,
  isGemOre,
  quantizeCutoutRadius,
  quantizeGlowRadius,
  snapRenderCoord,
} from '../renderer';
import { computeTotalGearBonuses } from '../items';
import { getLightBuffBonus, type GameSimulation } from '../simulation';
import { forEachTileMapInRange, tileMapGet, tileMapHas, tileMapSet } from '../spatialMap';
import type { GrassTuft, ItemId, PlacedStructure, StoneEntity, VillageRoof, WorldSite } from '../types';
import { TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH, getWorldSitesInBounds } from '../world';
import { PackedAtlasPool } from './packedAtlas';

const WHITE_W = Texture.WHITE.orig.width || 16;
const WHITE_H = Texture.WHITE.orig.height || 16;

function hexToNumber(hex: string): number {
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : 0xffffff;
}

const ELDER_GOLEM_CORE_STYLE: Record<string, { color: number; alpha: number }> = {
  moss: { color: 0x52e08a, alpha: 0.72 },
  twilight: { color: 0xd16bff, alpha: 0.75 },
  golden: { color: 0xffcc48, alpha: 0.75 },
  autumn: { color: 0xff8438, alpha: 0.75 },
  frost: { color: 0x6be8ff, alpha: 0.78 },
  fen: { color: 0x57e8a8, alpha: 0.75 },
  canyon: { color: 0xff6e42, alpha: 0.78 },
};
const DEFAULT_ELDER_CORE_STYLE = { color: 0xffa848, alpha: 0.65 };

class StampSpritePool {
  readonly container: Container;
  private readonly sprites: Sprite[] = [];
  private cursor = 0;
  private lastGeneration = -1;

  constructor(container: Container, blendMode: 'normal' | 'erase' = 'normal') {
    this.container = container;
    this.blendMode = blendMode;
  }

  private readonly blendMode: 'normal' | 'erase';

  beginFrame(generation = 0): void {
    if (generation !== this.lastGeneration) {
      this.lastGeneration = generation;
      for (let i = 0; i < this.sprites.length; i++) {
        this.sprites[i].texture = Texture.WHITE;
      }
    }
    this.cursor = 0;
  }

  place(texture: Texture, x: number, y: number, alpha = 1): void {
    let sprite: Sprite;
    if (this.cursor < this.sprites.length) {
      sprite = this.sprites[this.cursor++];
      if (!sprite.visible) sprite.visible = true;
    } else {
      sprite = new Sprite(texture);
      sprite.anchor.set(0.5, 0.5);
      sprite.blendMode = this.blendMode;
      this.sprites.push(sprite);
      this.container.addChild(sprite);
      this.cursor++;
    }
    if (sprite.texture !== texture) {
      sprite.texture = texture;
    }
    sprite.position.set(x, y);
    if (sprite.alpha !== alpha) {
      sprite.alpha = alpha;
    }
  }

  endFrame(): void {
    for (let i = this.cursor; i < this.sprites.length; i++) {
      const s = this.sprites[i];
      if (s.visible) s.visible = false;
    }
  }

  destroy(): void {
    for (const s of this.sprites) {
      s.destroy();
    }
    this.sprites.length = 0;
  }
}

class RectSpritePool {
  readonly container: Container;
  private readonly sprites: Sprite[] = [];
  private cursor = 0;

  constructor(container: Container) {
    this.container = container;
  }

  beginFrame(): void {
    this.cursor = 0;
  }

  place(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    if (w <= 0 || h <= 0 || alpha <= 0) return;
    let sprite: Sprite;
    if (this.cursor < this.sprites.length) {
      sprite = this.sprites[this.cursor++];
      if (!sprite.visible) sprite.visible = true;
    } else {
      sprite = new Sprite(Texture.WHITE);
      sprite.anchor.set(0, 0);
      this.sprites.push(sprite);
      this.container.addChild(sprite);
      this.cursor++;
    }
    sprite.position.set(x, y);
    sprite.scale.set(w / WHITE_W, h / WHITE_H);
    if (sprite.tint !== color) sprite.tint = color;
    if (sprite.alpha !== alpha) sprite.alpha = alpha;
  }

  endFrame(): void {
    for (let i = this.cursor; i < this.sprites.length; i++) {
      const s = this.sprites[i];
      if (s.visible) s.visible = false;
    }
  }

  destroy(): void {
    for (const s of this.sprites) {
      s.destroy();
    }
    this.sprites.length = 0;
  }
}

export interface SharedLightingVisibility {
  visibleRoofs: readonly VillageRoof[];
  visibleGlowMushrooms: readonly GrassTuft[];
  visibleMineSites: readonly WorldSite[];
}

export class PixiLightingLayer {
  private readonly lightingLayer: Container;

  private readonly flatTintSprite: Sprite;
  private readonly maskRT: RenderTexture;
  private readonly maskSprite: Sprite;
  private readonly maskContainer: Container;
  private readonly maskTintSprite: Sprite;
  private readonly cutoutContainer: Container;
  private readonly cutoutPool: StampSpritePool;

  private readonly glowContainer: Container;
  private readonly glowPool: StampSpritePool;

  private readonly eyesContainer: Container;
  private readonly eyePool: RectSpritePool;

  private readonly stampPool = new PackedAtlasPool(2);
  private readonly cutoutTextureCache = new Map<number, Texture>();
  private readonly glowTextureCache = new Map<string, Texture>();

  // Dirty-check state for skipping redundant maskRT FBO renders
  private prevMaskTint = -1;
  private prevMaskAlpha = -1;
  private prevMaskZone: 'surface' | 'mine' | '' = '';
  private prevStampGen = -1;
  private prevMaskCount = 0;
  private readonly prevMaskTex: Texture[] = [];
  private readonly prevMaskX: number[] = [];
  private readonly prevMaskY: number[] = [];

  private readonly visibleLights: PlacedStructure[] = [];
  private readonly visibleGlowMushrooms: GrassTuft[] = [];
  private readonly visibleCrystals: StoneEntity[] = [];
  private readonly visibleRoofs: VillageRoof[] = [];
  private readonly softCrystalScratch: StoneEntity[] = Array.from({ length: 14 }, () => ({
    id: '',
    tx: 0,
    ty: 0,
    x: 0,
    y: 0,
    oreKind: 'crystal',
    hp: 1,
    maxHp: 1,
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
    size: 'small',
  }));

  constructor(lightingLayer: Container) {
    this.lightingLayer = lightingLayer;

    const baseW = Texture.WHITE.orig.width || 16;
    const baseH = Texture.WHITE.orig.height || 16;

    this.flatTintSprite = new Sprite(Texture.WHITE);
    this.flatTintSprite.anchor.set(0, 0);
    this.flatTintSprite.scale.set(WORLD_WIDTH / baseW, WORLD_HEIGHT / baseH);
    this.flatTintSprite.visible = false;

    this.maskRT = RenderTexture.create({
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      resolution: 1,
      scaleMode: 'nearest',
      antialias: false,
    });
    this.maskSprite = new Sprite(this.maskRT);
    this.maskSprite.anchor.set(0, 0);
    this.maskSprite.visible = false;

    this.maskContainer = new Container({ label: 'lightMaskScene' });
    this.maskTintSprite = new Sprite(Texture.WHITE);
    this.maskTintSprite.anchor.set(0, 0);
    this.maskTintSprite.scale.set(WORLD_WIDTH / baseW, WORLD_HEIGHT / baseH);
    this.cutoutContainer = new Container({ label: 'lightCutouts' });
    this.maskContainer.addChild(this.maskTintSprite, this.cutoutContainer);
    this.cutoutPool = new StampSpritePool(this.cutoutContainer, 'erase');

    this.glowContainer = new Container({ label: 'lightGlows' });
    this.glowPool = new StampSpritePool(this.glowContainer, 'normal');

    this.eyesContainer = new Container({ label: 'lightEyes' });
    this.eyePool = new RectSpritePool(this.eyesContainer);

    this.lightingLayer.addChild(
      this.flatTintSprite,
      this.maskSprite,
      this.glowContainer,
      this.eyesContainer,
    );
  }

  private getCutoutTexture(radius: number): Texture | null {
    const r = quantizeCutoutRadius(radius);
    const cached = this.cutoutTextureCache.get(r);
    if (cached) return cached;
    const stamp = getLightCutoutStamp(r);
    if (!stamp) return null;
    const tex = this.stampPool.blitCanvas(stamp);
    this.cutoutTextureCache.set(r, tex);
    return tex;
  }

  private getGlowTexture(radius: number, rgb: string): Texture | null {
    const r = quantizeGlowRadius(radius);
    const key = `${rgb}|${r}`;
    const cached = this.glowTextureCache.get(key);
    if (cached) return cached;
    const stamp = getLightGlowStamp(r, rgb);
    if (!stamp) return null;
    const tex = this.stampPool.blitCanvas(stamp);
    this.glowTextureCache.set(key, tex);
    return tex;
  }

  update(
    renderer: Renderer,
    sim: GameSimulation,
    camX: number,
    camY: number,
    renderScale: number,
    sharedVisibility?: SharedLightingVisibility,
  ): void {
    const inMine = sim.activeZone === 'mine';
    const visualDayProgress = sim.sleepTransitionTimer > 1.05 ? 0.85 : sim.dayProgress;
    const { color: skyTint, alpha: skyAlpha, nightGlow } = inMine
      ? { color: '#060812', alpha: 0.78, nightGlow: 1 }
      : getSkyTintOverlay(visualDayProgress);

    if (skyAlpha <= 0.01) {
      this.lightingLayer.visible = false;
      this.prevMaskTint = -1;
      return;
    }

    this.lightingLayer.visible = true;
    const tintNum = hexToNumber(skyTint);

    if (nightGlow <= 0.2) {
      this.flatTintSprite.visible = true;
      this.flatTintSprite.tint = tintNum;
      this.flatTintSprite.alpha = skyAlpha;
      this.maskSprite.visible = false;
      this.glowContainer.visible = false;
      this.eyesContainer.visible = false;
      this.prevMaskTint = -1;
      return;
    }

    if (this.stampPool.shouldResetNextFrame) {
      this.cutoutTextureCache.clear();
      this.glowTextureCache.clear();
      this.stampPool.resetPool();
      this.prevMaskTint = -1;
    }
    const stampGen = this.stampPool.currentGeneration;

    this.flatTintSprite.visible = false;
    this.maskSprite.visible = true;
    this.glowContainer.visible = true;
    this.eyesContainer.visible = true;

    const snap = (v: number) => snapRenderCoord(v, renderScale);
    const minTx = Math.floor(camX / TILE_SIZE) - 4;
    const maxTx = Math.floor((camX + WORLD_WIDTH) / TILE_SIZE) + 2;
    const minTy = Math.floor(camY / TILE_SIZE) - 3;
    const maxTy = Math.floor((camY + WORLD_HEIGHT) / TILE_SIZE) + 3;

    this.visibleLights.length = 0;
    forEachTileMapInRange(sim.structuresByTile, minTx - 16, minTy - 16, maxTx + 16, maxTy + 16, (st) => {
      if (st.lightRadius <= 0) return;
      const margin = st.lightRadius + 24;
      if (
        st.x >= camX - margin &&
        st.x <= camX + WORLD_WIDTH + margin &&
        st.y >= camY - margin &&
        st.y <= camY + WORLD_HEIGHT + margin
      ) {
        this.visibleLights.push(st);
      }
    });

    let glowMushrooms: readonly GrassTuft[];
    if (sharedVisibility) {
      glowMushrooms = sharedVisibility.visibleGlowMushrooms;
    } else {
      this.visibleGlowMushrooms.length = 0;
      forEachTileMapInRange(sim.tuftsByTile, minTx, minTy, maxTx, maxTy, (tufts) => {
        const first = tufts[0];
        if (!first || first.tx < minTx || first.tx > maxTx || first.ty < minTy || first.ty > maxTy) return;
        for (const tuft of tufts) {
          if (!tuft.isCut && tuft.kind === 'glow_mushroom') {
            this.visibleGlowMushrooms.push(tuft);
          }
        }
      });
      glowMushrooms = this.visibleGlowMushrooms;
    }

    this.visibleCrystals.length = 0;
    let roofsList: readonly VillageRoof[] = this.visibleRoofs;
    let visibleMineSites: readonly WorldSite[] = [];

    if (inMine) {
      forEachTileMapInRange(sim.stonesByTile, minTx, minTy, maxTx, maxTy, (stone) => {
        if (!stone || stone.depleted || stone.tx < minTx || stone.tx > maxTx || stone.ty < minTy || stone.ty > maxTy) {
          return;
        }
        if (isGemOre(stone.oreKind)) {
          this.visibleCrystals.push(stone);
        }
      });

      if (sim.activeMineLayout) {
        let softCrystalIdx = 0;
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
              if (softRock && isGemOre(softRock.oreKind ?? 'stone') && softCrystalIdx < this.softCrystalScratch.length) {
                const sc = this.softCrystalScratch[softCrystalIdx++];
                sc.id = `soft:${entry.key}`;
                sc.tx = softRock.tx;
                sc.ty = softRock.ty;
                sc.x = softRock.tx * TILE_SIZE + TILE_SIZE / 2;
                sc.y = softRock.ty * TILE_SIZE + TILE_SIZE / 2;
                sc.oreKind = softRock.oreKind ?? 'crystal';
                sc.hp = softRock.hp;
                sc.maxHp = softRock.maxHp;
                sc.hitFlash = softRock.hitFlash;
                this.visibleCrystals.push(sc);
              }
            }
          }
        }
      }
    } else if (sharedVisibility) {
      visibleMineSites = sharedVisibility.visibleMineSites;
      roofsList = sharedVisibility.visibleRoofs;
    } else {
      visibleMineSites = getWorldSitesInBounds(
        minTx,
        minTy,
        maxTx,
        maxTy,
        sim.worldSeed,
        sim.worldGenConfig,
        false,
      ).filter((s) => s.kind === 'mine');

      this.visibleRoofs.length = 0;
      for (const roof of sim.villageRoofsById.values()) {
        const rLeft = roof.tx1 * TILE_SIZE - 24;
        const rRight = (roof.tx2 + 1) * TILE_SIZE + 24;
        const rTop = roof.ty1 * TILE_SIZE - 28;
        const rBottom = (roof.ty2 + 1) * TILE_SIZE + 24;
        if (rRight >= camX && rLeft <= camX + WORLD_WIDTH && rBottom >= camY && rTop <= camY + WORLD_HEIGHT) {
          this.visibleRoofs.push(roof);
        }
      }
      roofsList = this.visibleRoofs;
    }

    // 1. Cutout mask into RenderTexture (dirty-checked to skip identical GPU FBO clears/renders)
    let maskDirty =
      this.prevMaskTint !== tintNum ||
      Math.abs(this.prevMaskAlpha - skyAlpha) > 0.002 ||
      this.prevMaskZone !== sim.activeZone ||
      this.prevStampGen !== stampGen;

    this.maskTintSprite.tint = tintNum;
    this.maskTintSprite.alpha = skyAlpha;
    this.cutoutPool.beginFrame(stampGen);

    let cutoutCount = 0;
    const punchLight = (wx: number, wy: number, radius: number) => {
      const lx = snap(wx - camX);
      const ly = snap(wy - camY);
      if (lx < -radius || lx > WORLD_WIDTH + radius || ly < -radius || ly > WORLD_HEIGHT + radius) {
        return;
      }
      const tex = this.getCutoutTexture(radius);
      if (!tex) return;
      const idx = cutoutCount++;
      if (
        !maskDirty &&
        (idx >= this.prevMaskCount ||
          this.prevMaskTex[idx] !== tex ||
          this.prevMaskX[idx] !== lx ||
          this.prevMaskY[idx] !== ly)
      ) {
        maskDirty = true;
      }
      this.prevMaskTex[idx] = tex;
      this.prevMaskX[idx] = lx;
      this.prevMaskY[idx] = ly;
      this.cutoutPool.place(tex, lx, ly, 1);
    };

    for (const st of this.visibleLights) {
      punchLight(st.x, st.y - 3, st.lightRadius + 8);
    }

    if (inMine && sim.activeMineLayout) {
      const up = sim.activeMineLayout.upLadder;
      punchLight(up.tx * TILE_SIZE + TILE_SIZE / 2, up.ty * TILE_SIZE + TILE_SIZE / 2, 62);
      if (sim.activeMineLayout.downLadder) {
        const down = sim.activeMineLayout.downLadder;
        punchLight(down.tx * TILE_SIZE + TILE_SIZE / 2, down.ty * TILE_SIZE + TILE_SIZE / 2, 28);
      }
      for (const stone of this.visibleCrystals) {
        punchLight(stone.x, stone.y - 4, 34);
      }
      for (const tuft of glowMushrooms) {
        punchLight(tuft.x, tuft.y - 3, 24);
      }
    } else {
      for (const site of visibleMineSites) {
        punchLight(
          site.centerTx * TILE_SIZE + TILE_SIZE / 2 + 12,
          site.centerTy * TILE_SIZE + TILE_SIZE / 2 - 10,
          42,
        );
      }
      for (const tuft of glowMushrooms) {
        punchLight(tuft.x, tuft.y - 3, 22);
      }
      for (const roof of roofsList) {
        for (const w of getVillageWindowTiles(roof)) {
          if (!tileMapHas(sim.structuresByTile, w.tx, w.ty)) continue;
          punchLight(w.tx * TILE_SIZE + TILE_SIZE / 2, w.ty * TILE_SIZE + TILE_SIZE / 2 - 2, 28);
        }
      }
      for (const m of sim.monsters) {
        if (!m.active) continue;
        if (m.kind === 'flash_sentinel') {
          punchLight(m.x, m.y - 16, 46);
        } else if (m.kind === 'twilight_wisp' || m.kind === 'frost_wisp') {
          punchLight(m.x, m.y - 8, 26);
        } else if (m.kind === 'sun_specter' || m.kind === 'sand_wraith') {
          punchLight(m.x, m.y - 10, 30);
        } else if (m.kind === 'hollow_pumpkin' || m.kind === 'ember_hound') {
          punchLight(m.x, m.y - 8, 22);
        }
      }
      if (sim.bossSummon) {
        punchLight(sim.bossSummon.x, sim.bossSummon.y - 10, 58);
      }
    }

    const accBonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
    const lightBuff = getLightBuffBonus(sim);
    const heldId = sim.player.hotbar[sim.player.activeHotbarIndex]?.itemId;
    const heldDef = heldId ? ITEM_DEFINITIONS[heldId] : undefined;
    const heldLight = Boolean((heldDef?.lightRadius ?? 0) > 0);
    const playerRadius =
      (inMine
        ? heldLight
          ? 80
          : 54
        : heldLight
          ? Math.max(24, Math.round(heldDef?.lightRadius ?? 48))
          : 15) +
      accBonuses.lightRadiusBonus +
      lightBuff;
    punchLight(sim.player.x, sim.player.y - 4, playerRadius);

    for (const pet of sim.pets) {
      if (pet.mode === 'home' || pet.zone !== sim.activeZone || pet.knockedOutTimer > 0) continue;
      const pLight = PET_SPECS[pet.kind].lightRadius;
      if (pLight > 0) {
        punchLight(pet.x, pet.y - 4, pLight + Math.sin(sim.time * 7) * 2);
      }
    }

    this.cutoutPool.endFrame();
    if (cutoutCount !== this.prevMaskCount) {
      maskDirty = true;
    }
    if (maskDirty) {
      this.stampPool.flushDirtyPages();
      renderer.render({
        container: this.maskContainer,
        target: this.maskRT,
        clear: true,
        clearColor: [0, 0, 0, 0],
      });
      this.prevMaskTint = tintNum;
      this.prevMaskAlpha = skyAlpha;
      this.prevMaskZone = sim.activeZone;
      this.prevStampGen = stampGen;
      this.prevMaskCount = cutoutCount;
    }

    // 2. Soft colored glow halos above darkness mask
    this.glowPool.beginFrame(stampGen);
    const drawSoftGlow = (lx: number, ly: number, radius: number, rgb: string, peakAlpha: number) => {
      if (peakAlpha <= 0.01) return;
      if (lx < -radius || lx > WORLD_WIDTH + radius || ly < -radius || ly > WORLD_HEIGHT + radius) return;
      const tex = this.getGlowTexture(radius, rgb);
      if (!tex) return;
      this.glowPool.place(tex, lx, ly, peakAlpha);
    };

    if (heldLight && heldDef?.lightRgb) {
      const isBasicFlame = heldId === 'torch' || heldId === 'lantern';
      const heldGlowRadius = Math.min(36, Math.max(16, Math.round(playerRadius * 0.72)));
      drawSoftGlow(
        snap(sim.player.x - camX),
        snap(sim.player.y - 4 - camY),
        heldGlowRadius,
        heldDef.lightRgb,
        nightGlow * (isBasicFlame ? 0.18 : 0.24),
      );
    }

    if (accBonuses.lightRadiusBonus + lightBuff > 0) {
      drawSoftGlow(
        snap(sim.player.x - camX),
        snap(sim.player.y - 4 - camY),
        28 + (accBonuses.lightRadiusBonus + lightBuff) * 0.55,
        lightBuff > 0 ? '255, 232, 130' : '120, 245, 224',
        0.18,
      );
    }

    for (const pet of sim.pets) {
      if (pet.mode === 'home' || pet.zone !== sim.activeZone || pet.knockedOutTimer > 0) continue;
      const pLight = PET_SPECS[pet.kind].lightRadius;
      if (pLight > 0) {
        drawSoftGlow(
          snap(pet.x - camX),
          snap(pet.y - 4 - camY),
          Math.round(pLight * 0.74),
          '255, 214, 128',
          nightGlow * 0.24,
        );
      }
    }

    for (const st of this.visibleLights) {
      const glowRgb =
        st.kind === 'primordial_stone'
          ? '102, 247, 198'
          : (ITEM_DEFINITIONS[st.kind as ItemId]?.lightRgb ?? '255, 192, 82');
      drawSoftGlow(snap(st.x - camX), snap(st.y - 3 - camY), st.lightRadius * 0.72, glowRgb, nightGlow * 0.24);
    }

    this.eyePool.beginFrame();

    if (inMine) {
      if (sim.activeMineLayout) {
        const up = sim.activeMineLayout.upLadder;
        drawSoftGlow(
          snap(up.tx * TILE_SIZE + TILE_SIZE / 2 - camX),
          snap(up.ty * TILE_SIZE + TILE_SIZE / 2 - camY),
          30,
          sim.mineFloor <= 1 ? '255, 226, 138' : '255, 178, 86',
          0.26,
        );
        if (sim.activeMineLayout.downLadder) {
          const down = sim.activeMineLayout.downLadder;
          drawSoftGlow(
            snap(down.tx * TILE_SIZE + TILE_SIZE / 2 - camX),
            snap(down.ty * TILE_SIZE + TILE_SIZE / 2 - camY),
            22,
            '110, 224, 255',
            0.2,
          );
        }
      }
      for (const stone of this.visibleCrystals) {
        const gemGlow = isGemOre(stone.oreKind) ? GEM_ORE_VISUALS[stone.oreKind].glowRgb : '85, 240, 255';
        drawSoftGlow(snap(stone.x - camX), snap(stone.y - 4 - camY), 24, gemGlow, 0.18);
      }
      for (const tuft of glowMushrooms) {
        drawSoftGlow(snap(tuft.x - camX), snap(tuft.y - 3 - camY), 22, '75, 245, 220', 0.22);
      }
      for (const c of sim.microCritters) {
        if (c.active && c.kind === 'cave_beetle') {
          const bx = snap(c.x - camX);
          const by = snap(c.y - camY);
          if (bx >= -4 && bx <= WORLD_WIDTH + 4 && by >= -4 && by <= WORLD_HEIGHT + 4) {
            this.eyePool.place(bx, by, 1, 1, hexToNumber(c.color));
          }
        }
      }
    } else {
      for (const site of visibleMineSites) {
        drawSoftGlow(
          snap(site.centerTx * TILE_SIZE + TILE_SIZE / 2 + 12 - camX),
          snap(site.centerTy * TILE_SIZE + TILE_SIZE / 2 - 10 - camY),
          28,
          '255, 190, 80',
          nightGlow * 0.18,
        );
      }
      for (const roof of roofsList) {
        for (const w of getVillageWindowTiles(roof)) {
          if (!tileMapHas(sim.structuresByTile, w.tx, w.ty)) continue;
          drawSoftGlow(
            snap(w.tx * TILE_SIZE + TILE_SIZE / 2 - camX),
            snap(w.ty * TILE_SIZE + TILE_SIZE / 2 - camY),
            22,
            '255, 204, 92',
            nightGlow * 0.2,
          );
        }
      }
      for (const m of sim.monsters) {
        if (!m.active) continue;
        if (m.kind === 'twilight_wisp') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 8 - camY), 22, '188, 128, 255', nightGlow * 0.28);
        } else if (m.kind === 'frost_wisp') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 8 - camY), 22, '120, 232, 255', nightGlow * 0.28);
        } else if (m.kind === 'sun_specter') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 10 - camY), 24, '255, 182, 74', nightGlow * 0.28);
        } else if (m.kind === 'sand_wraith') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 10 - camY), 24, '255, 130, 64', nightGlow * 0.28);
        } else if (m.kind === 'hollow_pumpkin' || m.kind === 'ember_hound') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 8 - camY), 20, '255, 136, 52', nightGlow * 0.24);
        } else if (m.kind === 'hay_behemoth') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 24 - camY), 22, '255, 198, 72', nightGlow * 0.24);
        } else if (m.kind === 'meadow_wyrm') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 16 - camY), 24, '164, 255, 130', nightGlow * 0.22);
        } else if (m.kind === 'relic_wisp') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 10 - camY), 22, '94, 255, 184', nightGlow * 0.28);
        } else if (m.kind === 'fungal_warden') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 16 - camY), 22, '102, 240, 255', nightGlow * 0.22);
        } else if (m.kind === 'moss_colossus' || m.kind === 'ancient_hydra') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 20 - camY), 24, '102, 255, 176', nightGlow * 0.24);
        } else if (m.kind === 'petal_weaver' || m.kind === 'mycelium_brute') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 14 - camY), 22, '226, 145, 255', nightGlow * 0.24);
        } else if (m.kind === 'willow_colossus' || m.kind === 'sylvan_leviathan') {
          drawSoftGlow(snap(m.x - camX), snap(m.y - 20 - camY), 24, '196, 148, 255', nightGlow * 0.25);
        } else if (m.kind === 'flash_sentinel') {
          drawSoftGlow(
            snap(m.x - camX),
            snap(m.y - 20 - camY),
            36,
            (m.bossPhase ?? 1) === 2 ? '255, 217, 102' : '122, 245, 255',
            0.28,
          );
        } else if (m.kind === 'elder_golem') {
          const eg = (m.biomeVariant ? ELDER_GOLEM_VARIANT_GLOW[m.biomeVariant] : undefined) ?? DEFAULT_ELDER_GOLEM_GLOW;
          drawSoftGlow(snap(m.x - camX), snap(m.y - 17 - camY), 22, eg.glowRgb, nightGlow * 0.22);
        }
      }
      if (sim.bossSummon) {
        drawSoftGlow(snap(sim.bossSummon.x - camX), snap(sim.bossSummon.y - 10 - camY), 44, '122, 245, 255', 0.32);
      }
    }

    if (nightGlow > 0.55) {
      for (const m of sim.monsters) {
        if (!m.active) continue;
        if (m.kind === 'scarecrow' && !m.alerted) continue;
        const dir = Math.cos(m.facingAngle) >= -0.05 ? 1 : -1;
        const hop = Math.round(m.hopZ);
        const mx = snap(m.x - camX);
        const my = snap(m.y - hop - camY);
        if (mx < -12 || mx > WORLD_WIDTH + 12 || my < -12 || my > WORLD_HEIGHT + 12) continue;
        if (m.kind === 'elder_golem') {
          const coreStyle =
            m.state === 'windup'
              ? { color: 0xff7c40, alpha: 0.9 }
              : ((m.biomeVariant ? ELDER_GOLEM_CORE_STYLE[m.biomeVariant] : undefined) ?? DEFAULT_ELDER_CORE_STYLE);
          this.eyePool.place(mx + dir - 1, my - 19, 3, 4, coreStyle.color, coreStyle.alpha);
          continue;
        }
        let eyeColor = 0x9bffa5;
        let eyeAlpha = 0.55;
        if (m.kind === 'golem' || m.kind === 'ice_golem' || m.kind === 'fungal_warden' || m.kind === 'moon_lynx') {
          eyeColor = 0x5febff;
          eyeAlpha = 0.8;
        } else if (m.kind === 'stone_sentinel' || m.kind === 'moss_colossus' || m.kind === 'relic_wisp') {
          eyeColor = 0x6bffb8;
          eyeAlpha = 0.85;
        } else if (
          m.kind === 'twilight_wisp' ||
          m.kind === 'frost_wisp' ||
          m.kind === 'petal_weaver' ||
          m.kind === 'silk_serpent' ||
          m.kind === 'sylvan_leviathan'
        ) {
          eyeColor = 0x9effea;
          eyeAlpha = 0.9;
        } else if (
          m.kind === 'sun_specter' ||
          m.kind === 'scarecrow' ||
          m.kind === 'hollow_pumpkin' ||
          m.kind === 'ember_hound' ||
          m.kind === 'sand_wraith' ||
          m.kind === 'hay_behemoth' ||
          m.kind === 'meadow_wyrm' ||
          m.kind === 'ancient_hydra' ||
          m.kind === 'twilight_moth' ||
          m.kind === 'fae_sprite'
        ) {
          eyeColor = 0xffcc52;
          eyeAlpha = 0.88;
        } else if (
          m.kind === 'fen_stalker' ||
          m.kind === 'briar_sprite' ||
          m.kind === 'bloom_treant' ||
          m.kind === 'bark_prowler' ||
          m.kind === 'ruin_crawler'
        ) {
          eyeColor = 0xa8ffb8;
          eyeAlpha = 0.85;
        } else if (m.kind === 'mycelium_brute' || m.kind === 'willow_colossus') {
          eyeColor = 0xe5a8ff;
          eyeAlpha = 0.85;
        } else if (m.kind === 'bat' || m.kind === 'stalker' || m.kind === 'moss_spider' || m.kind === 'canyon_scorpion') {
          eyeColor = 0xff5573;
          eyeAlpha = 0.82;
        } else if (m.kind === 'bog_slime') {
          eyeColor = 0xd6ff66;
          eyeAlpha = 0.72;
        }
        const ey =
          m.kind === 'hay_behemoth' || m.kind === 'moss_colossus' || m.kind === 'willow_colossus'
            ? 26
            : m.kind === 'meadow_wyrm' || m.kind === 'ancient_hydra' || m.kind === 'sylvan_leviathan'
              ? 20
              : m.kind === 'stone_sentinel' || m.kind === 'ice_golem' || m.kind === 'petal_mantis'
                ? 18
                : m.kind === 'sun_specter' || m.kind === 'scarecrow' || m.kind === 'sand_wraith' || m.kind === 'petal_weaver'
                  ? 15
                  : m.kind === 'briar_sprite' || m.kind === 'relic_wisp'
                    ? 14
                    : m.kind === 'golem' ||
                        m.kind === 'hollow_pumpkin' ||
                        m.kind === 'bloom_treant' ||
                        m.kind === 'fungal_warden' ||
                        m.kind === 'bark_prowler' ||
                        m.kind === 'fern_imp' ||
                        m.kind === 'mycelium_brute' ||
                        m.kind === 'moon_lynx' ||
                        m.kind === 'fae_sprite'
                      ? 12
                      : m.kind === 'stalker' || m.kind === 'twilight_wisp' || m.kind === 'frost_wisp' || m.kind === 'ember_hound'
                        ? 10
                        : 6;
        this.eyePool.place(mx + dir * 2, my - ey, 1, 1, eyeColor, eyeAlpha);
        this.eyePool.place(mx + dir * 4, my - ey, 1, 1, eyeColor, eyeAlpha);
      }
    }

    this.glowPool.endFrame();
    this.eyePool.endFrame();
    this.stampPool.flushDirtyPages();
  }

  destroy(): void {
    this.cutoutPool.destroy();
    this.glowPool.destroy();
    this.eyePool.destroy();
    this.maskTintSprite.destroy();
    this.maskContainer.destroy({ children: true });
    this.maskSprite.destroy();
    this.maskRT.destroy(true);
    this.flatTintSprite.destroy();
    this.cutoutTextureCache.clear();
    this.glowTextureCache.clear();
    this.stampPool.destroy();
  }
}
