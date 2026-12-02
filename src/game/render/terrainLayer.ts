import { CanvasSource, Color, Container, Sprite, Texture, type Renderer } from 'pixi.js';
import type { GameSimulation } from '../simulation';
import { forEachTileMapInRange, packChunkKey, tileMapHas } from '../spatialMap';
import {
  BIOME_PALETTES,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getSurfaceGroundPatchKind,
  getTileInfo,
} from '../world';
import {
  TERRAIN_CHUNK_LIMIT,
  TERRAIN_CHUNK_PX,
  TERRAIN_CHUNK_TILES,
  getMineChunkMeta,
  getSurfaceChunkMeta,
  renderMineChunk,
  renderSurfaceChunk,
  setRendererActiveScale,
  snapRenderCoord,
  syncTerrainChunkCaches,
} from '../renderer';
import { FixedSlotChunkAtlas, PackedAtlasPool, type FixedSlotEntry } from './packedAtlas';

class SpritePool {
  private readonly container: Container;
  private readonly pool: Sprite[] = [];
  private activeCount = 0;

  constructor(container: Container) {
    this.container = container;
  }

  beginFrame(): void {
    this.activeCount = 0;
  }

  acquire(texture: Texture): Sprite {
    let sprite: Sprite;
    if (this.activeCount < this.pool.length) {
      sprite = this.pool[this.activeCount];
      if (sprite.texture !== texture) {
        sprite.texture = texture;
      }
      if (!sprite.visible) {
        sprite.visible = true;
      }
    } else {
      sprite = new Sprite({ texture });
      this.pool.push(sprite);
      this.container.addChild(sprite);
    }
    this.activeCount++;
    return sprite;
  }

  endFrame(): void {
    for (let i = this.activeCount; i < this.pool.length; i++) {
      const sprite = this.pool[i];
      if (sprite.visible) {
        sprite.visible = false;
      }
    }
  }

  destroy(): void {
    for (const sprite of this.pool) {
      sprite.destroy();
    }
    this.pool.length = 0;
    this.activeCount = 0;
  }
}

const colorNumberCache = new Map<string, number>();

function hexToNumber(hex: string): number {
  let cached = colorNumberCache.get(hex);
  if (cached !== undefined) return cached;
  cached = new Color(hex).toNumber();
  colorNumberCache.set(hex, cached);
  return cached;
}

export class PixiTerrainLayer {
  private readonly root: Container;
  private readonly chunkContainer: Container;
  private readonly fallbackContainer: Container;
  private readonly overlayContainer: Container;

  private readonly chunkPool: SpritePool;
  private readonly rectPool: SpritePool;
  private readonly propPool: SpritePool;

  private readonly chunkAtlas = new FixedSlotChunkAtlas(TERRAIN_CHUNK_PX, 3);
  private readonly propAtlas = new PackedAtlasPool(1);
  private readonly chunkCache = new Map<number, { slot: FixedSlotEntry; lastUsed: number }>();
  private chunkFrameSeq = 0;
  private prevCamX = 0;
  private prevCamY = 0;

  // Rare fallback buffer used only on the single frame a newly panned chunk isn't baked yet
  private readonly fallbackCanvas: HTMLCanvasElement;
  private readonly fallbackCtx: CanvasRenderingContext2D | null;
  private readonly fallbackSource: CanvasSource;
  private readonly fallbackTexture: Texture;
  private readonly fallbackSprite: Sprite;

  // Pre-baked tiny water flora & mine ladder textures packed into propAtlas
  private readonly reedTextures: Texture[] = [];
  private readonly lilypadTextures: Texture[] = [];
  private readonly ladderTextures = new Map<string, Texture>();

  constructor(terrainContainer: Container) {
    this.root = terrainContainer;
    this.chunkContainer = new Container({ label: 'terrainChunks' });
    this.fallbackContainer = new Container({ label: 'terrainFallbackSlice' });
    this.overlayContainer = new Container({ label: 'terrainDynamicOverlays' });

    this.root.addChild(this.chunkContainer, this.fallbackContainer, this.overlayContainer);

    this.chunkPool = new SpritePool(this.chunkContainer);
    this.rectPool = new SpritePool(this.overlayContainer);
    this.propPool = new SpritePool(this.overlayContainer);

    this.fallbackCanvas = document.createElement('canvas');
    this.fallbackCanvas.width = WORLD_WIDTH;
    this.fallbackCanvas.height = WORLD_HEIGHT;
    this.fallbackCtx = this.fallbackCanvas.getContext('2d');
    this.fallbackSource = new CanvasSource({
      resource: this.fallbackCanvas,
      scaleMode: 'nearest',
      resolution: 1,
      antialias: false,
    });
    this.fallbackTexture = new Texture({ source: this.fallbackSource });
    this.fallbackSprite = new Sprite({ texture: this.fallbackTexture, visible: false });
    this.fallbackContainer.addChild(this.fallbackSprite);

    this.initStaticTextures();
  }

  private initStaticTextures(): void {
    // 6 reed sprites: (sway in {-1, 0, 1}) x (cattail in {false, true})
    for (let cattail = 0; cattail <= 1; cattail++) {
      for (let sway = -1; sway <= 1; sway++) {
        this.reedTextures.push(
          this.propAtlas.bake(5, 7, (ctx) => {
            // Base origin at (ox=1, oy=6) matching (rx, ry)
            ctx.fillStyle = '#366e35';
            ctx.fillRect(1, 3, 1, 4);
            ctx.fillRect(3, 4, 1, 3);
            ctx.fillStyle = '#5da64b';
            ctx.fillRect(1 + sway, 1, 1, 2);
            ctx.fillRect(3 + sway, 2, 1, 2);
            if (cattail === 1) {
              ctx.fillStyle = '#693d24';
              ctx.fillRect(1 + sway, 0, 2, 1);
            }
          }),
        );
      }
    }

    // 2 lilypad sprites: plain and flowering
    for (let flower = 0; flower <= 1; flower++) {
      this.lilypadTextures.push(
        this.propAtlas.bake(5, 4, (ctx) => {
          ctx.fillStyle = '#387d3c';
          ctx.fillRect(0, 0, 5, 4);
          ctx.fillStyle = '#5bb352';
          ctx.fillRect(1, 0, 3, 2);
          if (flower === 1) {
            ctx.fillStyle = '#ff9ec4';
            ctx.fillRect(2, 0, 2, 1);
          }
        }),
      );
    }

    this.propAtlas.flushDirtyPages();
  }

  private getLadderTexture(kind: 'up' | 'down', near: boolean, firstFloor: boolean): Texture {
    const key = `${kind}:${near ? 1 : 0}:${firstFloor ? 1 : 0}`;
    let tex = this.ladderTextures.get(key);
    if (tex) return tex;

    tex = this.propAtlas.bake(14, 14, (ctx) => {
      if (kind === 'up') {
        ctx.fillStyle = near ? '#ffe585' : '#4a5366';
        ctx.fillRect(0, 0, 14, 14);
        ctx.fillStyle = firstFloor ? '#ffd88a' : '#ffaa47';
        ctx.fillRect(1, 1, 12, 12);
        ctx.fillStyle = '#5c361c';
        ctx.fillRect(3, 0, 2, 14);
        ctx.fillRect(9, 0, 2, 14);
        ctx.fillStyle = '#b87642';
        for (let ry = 2; ry <= 11; ry += 3) {
          ctx.fillRect(4, ry, 6, 2);
        }
      } else {
        ctx.fillStyle = near ? '#7ee3ff' : '#4a5366';
        ctx.fillRect(0, 0, 14, 14);
        ctx.fillStyle = '#090b12';
        ctx.fillRect(1, 1, 12, 12);
        ctx.fillStyle = '#5c361c';
        ctx.fillRect(3, 2, 2, 11);
        ctx.fillRect(9, 2, 2, 11);
        ctx.fillStyle = '#965d32';
        for (let ry = 3; ry <= 11; ry += 3) {
          ctx.fillRect(4, ry, 6, 1);
        }
      }
    });
    this.ladderTextures.set(key, tex);
    return tex;
  }

  private clearChunkCache(): void {
    for (const entry of this.chunkCache.values()) {
      this.chunkAtlas.releaseSlot(entry.slot);
    }
    this.chunkCache.clear();
  }

  private deleteChunk(chunkKey: number): void {
    const entry = this.chunkCache.get(chunkKey);
    if (entry) {
      this.chunkAtlas.releaseSlot(entry.slot);
      this.chunkCache.delete(chunkKey);
    }
  }

  private evictLeastRecentlyUsedChunk(): void {
    let oldestKey: number | undefined;
    let oldestSeq = Infinity;
    for (const [k, v] of this.chunkCache) {
      if (v.lastUsed < oldestSeq) {
        oldestSeq = v.lastUsed;
        oldestKey = k;
      }
    }
    if (oldestKey !== undefined) {
      this.deleteChunk(oldestKey);
    }
  }

  private bakeChunkTexture(
    sim: GameSimulation,
    cx: number,
    cy: number,
    mode: 'surface' | 'mine',
  ): FixedSlotEntry {
    if (this.chunkCache.size >= TERRAIN_CHUNK_LIMIT) {
      this.evictLeastRecentlyUsedChunk();
    }

    const startTx = cx * TERRAIN_CHUNK_TILES;
    const startTy = cy * TERRAIN_CHUNK_TILES;
    const slot = this.chunkAtlas.bakeChunk((cctx) => {
      setRendererActiveScale(1);
      if (mode === 'surface') {
        renderSurfaceChunk(
          cctx,
          sim,
          startTx,
          startTy,
          startTx + TERRAIN_CHUNK_TILES - 1,
          startTy + TERRAIN_CHUNK_TILES - 1,
          startTx * TILE_SIZE,
          startTy * TILE_SIZE,
        );
      } else {
        renderMineChunk(
          cctx,
          sim,
          startTx,
          startTy,
          startTx + TERRAIN_CHUNK_TILES - 1,
          startTy + TERRAIN_CHUNK_TILES - 1,
          startTx * TILE_SIZE,
          startTy * TILE_SIZE,
        );
      }
    });

    if (slot) {
      this.chunkCache.set(packChunkKey(cx, cy), { slot, lastUsed: this.chunkFrameSeq });
      return slot;
    }

    // Should never occur since maxPages=3 provides 147 slots >= TERRAIN_CHUNK_LIMIT (96)
    throw new Error('Chunk atlas exhausted unexpectedly');
  }

  update(sim: GameSimulation, camX: number, camY: number, renderScale: number, renderer?: Renderer): void {
    const inMine = sim.activeZone === 'mine';
    const mode: 'surface' | 'mine' = inMine ? 'mine' : 'surface';

    syncTerrainChunkCaches(
      sim,
      () => this.clearChunkCache(),
      (chunkKey) => this.deleteChunk(chunkKey),
    );

    const minTx = Math.floor(camX / TILE_SIZE) - 1;
    const maxTx = Math.floor((camX + WORLD_WIDTH) / TILE_SIZE) + 1;
    const minTy = Math.floor(camY / TILE_SIZE) - 1;
    const maxTy = Math.floor((camY + WORLD_HEIGHT) / TILE_SIZE) + 1;

    const minChunkX = minTx >> 4;
    const maxChunkX = maxTx >> 4;
    const minChunkY = minTy >> 4;
    const maxChunkY = maxTy >> 4;

    this.chunkFrameSeq++;
    const isColdCache = this.chunkCache.size === 0;
    const maxBuildsThisFrame = isColdCache ? 16 : 3;
    const bakeStartMs = performance.now();
    let builtThisFrame = 0;
    let usedFallbackSlice = false;

    this.chunkPool.beginFrame();
    this.rectPool.beginFrame();
    this.propPool.beginFrame();

    for (let cy = minChunkY; cy <= maxChunkY; cy++) {
      for (let cx = minChunkX; cx <= maxChunkX; cx++) {
        const cKey = packChunkKey(cx, cy);
        const cached = this.chunkCache.get(cKey);
        let slot: FixedSlotEntry | undefined;
        if (cached) {
          cached.lastUsed = this.chunkFrameSeq;
          slot = cached.slot;
        } else if (
          isColdCache
            ? builtThisFrame < maxBuildsThisFrame
            : builtThisFrame === 0 || (builtThisFrame < maxBuildsThisFrame && performance.now() - bakeStartMs < 5)
        ) {
          slot = this.bakeChunkTexture(sim, cx, cy, mode);
          builtThisFrame++;
        }

        if (slot) {
          const sprite = this.chunkPool.acquire(slot.texture);
          sprite.x = snapRenderCoord(cx * TERRAIN_CHUNK_PX - camX, renderScale);
          sprite.y = snapRenderCoord(cy * TERRAIN_CHUNK_PX - camY, renderScale);
        } else if (this.fallbackCtx) {
          if (!usedFallbackSlice) {
            this.fallbackCtx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
            usedFallbackSlice = true;
          }
          const chunkStartTx = cx * TERRAIN_CHUNK_TILES;
          const chunkStartTy = cy * TERRAIN_CHUNK_TILES;
          const overlapMinTx = Math.max(minTx, chunkStartTx);
          const overlapMaxTx = Math.min(maxTx, chunkStartTx + TERRAIN_CHUNK_TILES - 1);
          const overlapMinTy = Math.max(minTy, chunkStartTy);
          const overlapMaxTy = Math.min(maxTy, chunkStartTy + TERRAIN_CHUNK_TILES - 1);
          if (overlapMinTx <= overlapMaxTx && overlapMinTy <= overlapMaxTy) {
            if (mode === 'surface') {
              renderSurfaceChunk(
                this.fallbackCtx,
                sim,
                overlapMinTx,
                overlapMinTy,
                overlapMaxTx,
                overlapMaxTy,
                camX,
                camY,
              );
            } else {
              renderMineChunk(
                this.fallbackCtx,
                sim,
                overlapMinTx,
                overlapMinTy,
                overlapMaxTx,
                overlapMaxTy,
                camX,
                camY,
              );
            }
          }
        }
      }
    }

    if (usedFallbackSlice) {
      this.fallbackSource.update();
      this.fallbackSprite.visible = true;
    } else {
      this.fallbackSprite.visible = false;
    }

    // Directional pre-warm ahead of camera when panning smoothly
    const camDx = camX - this.prevCamX;
    const camDy = camY - this.prevCamY;
    this.prevCamX = camX;
    this.prevCamY = camY;
    if (builtThisFrame === 0 && Math.hypot(camDx, camDy) > 0.25) {
      const stepCx = Math.abs(camDx) >= Math.abs(camDy) ? (camDx > 0 ? 1 : -1) : 0;
      const stepCy = Math.abs(camDy) > Math.abs(camDx) ? (camDy > 0 ? 1 : -1) : 0;
      const aheadCx =
        stepCx > 0 ? maxChunkX + 1 : stepCx < 0 ? minChunkX - 1 : Math.floor((minChunkX + maxChunkX) / 2);
      const aheadCy =
        stepCy > 0 ? maxChunkY + 1 : stepCy < 0 ? minChunkY - 1 : Math.floor((minChunkY + maxChunkY) / 2);
      if (!this.chunkCache.has(packChunkKey(aheadCx, aheadCy))) {
        this.bakeChunkTexture(sim, aheadCx, aheadCy, mode);
      }
    }

    if (inMine) {
      this.renderMineDynamicOverlays(sim, camX, camY, renderScale, minTx, maxTx, minTy, maxTy, minChunkX, maxChunkX, minChunkY, maxChunkY);
    } else {
      this.renderSurfaceDynamicOverlays(sim, camX, camY, renderScale, minTx, maxTx, minTy, maxTy, minChunkX, maxChunkX, minChunkY, maxChunkY);
    }

    this.chunkPool.endFrame();
    this.rectPool.endFrame();
    this.propPool.endFrame();
    this.chunkAtlas.flushDirtyPages(renderer);
    this.propAtlas.flushDirtyPages(renderer);
  }

  private renderSurfaceDynamicOverlays(
    sim: GameSimulation,
    camX: number,
    camY: number,
    renderScale: number,
    minTx: number,
    maxTx: number,
    minTy: number,
    maxTy: number,
    minChunkX: number,
    maxChunkX: number,
    minChunkY: number,
    maxChunkY: number,
  ): void {
    // 1. Trimmed grass highlight tiles
    forEachTileMapInRange(sim.tuftsByTile, minTx, minTy, maxTx, maxTy, (tufts) => {
      if (tufts.length === 0) return;
      const first = tufts[0];
      const tx = first.tx;
      const ty = first.ty;
      if (tx < minTx || tx > maxTx || ty < minTy || ty > maxTy) return;
      for (let i = 0; i < tufts.length; i++) {
        if (!tufts[i].isCut) return;
      }
      if (
        tileMapHas(sim.floorsByTile, tx, ty) ||
        tileMapHas(sim.farmPlotsByTile, tx, ty) ||
        tileMapHas(sim.groundByTile, tx, ty)
      ) {
        return;
      }
      const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
      if (info.terrain !== 'grass') return;
      if (getSurfaceGroundPatchKind(tx, ty, sim.worldSeed, info) !== 'meadow') return;

      const sp = this.rectPool.acquire(Texture.WHITE);
      sp.x = snapRenderCoord(tx * TILE_SIZE - camX, renderScale);
      sp.y = snapRenderCoord(ty * TILE_SIZE - camY, renderScale);
      sp.scale.set(TILE_SIZE / Texture.WHITE.orig.width, TILE_SIZE / Texture.WHITE.orig.height);
      sp.tint = hexToNumber(BIOME_PALETTES[info.biome].groundTrimmed);
    });

    // 2. Water shimmer, shore reeds & lilypads
    for (let cy = minChunkY; cy <= maxChunkY; cy++) {
      for (let cx = minChunkX; cx <= maxChunkX; cx++) {
        const meta = getSurfaceChunkMeta(sim, cx, cy);
        const wtList = meta.waterTiles;
        for (let i = 0; i < wtList.length; i++) {
          const wt = wtList[i];
          const tx = wt.tx;
          const ty = wt.ty;
          if (tx < minTx || tx > maxTx || ty < minTy || ty > maxTy) continue;

          const sx = snapRenderCoord(tx * TILE_SIZE - camX, renderScale);
          const sy = snapRenderCoord(ty * TILE_SIZE - camY, renderScale);
          const wave = snapRenderCoord(Math.sin(sim.time * 2.4 + ty * 0.7 + tx * 0.3) + 1, renderScale);
          const shimmerTint = hexToNumber(wt.waterHighlight);

          const w1 = this.rectPool.acquire(Texture.WHITE);
          w1.x = sx + 1 + wave;
          w1.y = sy + 2;
          w1.scale.set(3 / Texture.WHITE.orig.width, 1 / Texture.WHITE.orig.height);
          w1.tint = shimmerTint;

          const w2 = this.rectPool.acquire(Texture.WHITE);
          w2.x = sx + 4 - wave;
          w2.y = sy + 6;
          w2.scale.set(2 / Texture.WHITE.orig.width, 1 / Texture.WHITE.orig.height);
          w2.tint = shimmerTint;

          if (wt.isShoreEdge && wt.shoreHash > 0.78) {
            const sway = Math.round(Math.sin(sim.time * 2.2 + tx) * 1);
            const cattailOffset = wt.shoreHash > 0.9 ? 3 : 0;
            const reedTex = this.reedTextures[cattailOffset + (sway + 1)];
            const reed = this.propPool.acquire(reedTex);
            reed.x = sx + (wt.reedWest ? 2 : 5) - 1;
            reed.y = sy;
          } else if (!wt.isShoreEdge && wt.shoreHash > 0.91) {
            const bob = Math.round(Math.sin(sim.time * 1.6 + tx * 2 + ty) * 0.6);
            const lilyTex = this.lilypadTextures[wt.shoreHash > 0.96 ? 1 : 0];
            const lily = this.propPool.acquire(lilyTex);
            lily.x = sx + 1;
            lily.y = sy + 2 + bob;
          }
        }
      }
    }
  }

  private renderMineDynamicOverlays(
    sim: GameSimulation,
    camX: number,
    camY: number,
    renderScale: number,
    minTx: number,
    maxTx: number,
    minTy: number,
    maxTy: number,
    minChunkX: number,
    maxChunkX: number,
    minChunkY: number,
    maxChunkY: number,
  ): void {
    const layout = sim.activeMineLayout;
    if (!layout) return;

    const shimmerA = hexToNumber('#368ab5');
    const shimmerB = hexToNumber('#62c3df');

    for (let cy = minChunkY; cy <= maxChunkY; cy++) {
      for (let cx = minChunkX; cx <= maxChunkX; cx++) {
        const meta = getMineChunkMeta(sim, cx, cy);
        for (let i = 0; i < meta.waterTiles.length; i++) {
          const wt = meta.waterTiles[i];
          const tx = wt.tx;
          const ty = wt.ty;
          if (tx < minTx || tx > maxTx || ty < minTy || ty > maxTy) continue;

          const sx = snapRenderCoord(tx * TILE_SIZE - camX, renderScale);
          const sy = snapRenderCoord(ty * TILE_SIZE - camY, renderScale);
          const wave = snapRenderCoord(Math.sin(sim.time * 2.2 + ty * 0.75 + tx * 0.35) + 1, renderScale);

          const w1 = this.rectPool.acquire(Texture.WHITE);
          w1.x = sx + 1 + wave;
          w1.y = sy + 2;
          w1.scale.set(3 / Texture.WHITE.orig.width, 1 / Texture.WHITE.orig.height);
          w1.tint = shimmerA;

          const w2 = this.rectPool.acquire(Texture.WHITE);
          w2.x = sx + 4 - wave;
          w2.y = sy + 5;
          w2.scale.set(2 / Texture.WHITE.orig.width, 1 / Texture.WHITE.orig.height);
          w2.tint = shimmerB;
        }
      }
    }

    // Dynamic Up & Down Ladders
    const up = layout.upLadder;
    const upX = snapRenderCoord(up.tx * TILE_SIZE + TILE_SIZE / 2 - camX, renderScale);
    const upY = snapRenderCoord(up.ty * TILE_SIZE + TILE_SIZE / 2 - camY, renderScale);
    if (upX >= -20 && upX <= WORLD_WIDTH + 20 && upY >= -20 && upY <= WORLD_HEIGHT + 20) {
      const nearUp =
        Math.hypot(up.tx * TILE_SIZE + TILE_SIZE / 2 - sim.player.x, up.ty * TILE_SIZE + TILE_SIZE / 2 - sim.player.y) <=
        30;
      const upSprite = this.propPool.acquire(this.getLadderTexture('up', nearUp, sim.mineFloor <= 1));
      upSprite.x = upX - 7;
      upSprite.y = upY - 7;
    }

    if (layout.downLadder) {
      const down = layout.downLadder;
      const dnX = snapRenderCoord(down.tx * TILE_SIZE + TILE_SIZE / 2 - camX, renderScale);
      const dnY = snapRenderCoord(down.ty * TILE_SIZE + TILE_SIZE / 2 - camY, renderScale);
      if (dnX >= -20 && dnX <= WORLD_WIDTH + 20 && dnY >= -20 && dnY <= WORLD_HEIGHT + 20) {
        const nearDown =
          Math.hypot(
            down.tx * TILE_SIZE + TILE_SIZE / 2 - sim.player.x,
            down.ty * TILE_SIZE + TILE_SIZE / 2 - sim.player.y,
          ) <= 30;
        const dnSprite = this.propPool.acquire(this.getLadderTexture('down', nearDown, false));
        dnSprite.x = dnX - 7;
        dnSprite.y = dnY - 7;
      }
    }
  }

  destroy(): void {
    this.clearChunkCache();
    this.chunkPool.destroy();
    this.rectPool.destroy();
    this.propPool.destroy();

    this.fallbackSprite.destroy();
    this.fallbackTexture.destroy(true);

    this.reedTextures.length = 0;
    this.lilypadTextures.length = 0;
    this.ladderTextures.clear();

    this.chunkAtlas.destroy();
    this.propAtlas.destroy();
  }
}
