import { CanvasSource, Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { ITEM_DEFINITIONS, isGateStructureKind } from '../items';
import { getHungerVignetteCanvas, snapRenderCoord } from '../renderer';
import {
  BUILD_RANGE_PX,
  getActionTargetPreview,
  getCarryItemStock,
  getInteractTargetPreview,
  isValidPlacementAtTile,
  type GameSimulation,
} from '../simulation';
import { tileMapGet } from '../spatialMap';
import type { BoatEntity, ItemId, PlacedStructure } from '../types';
import { TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from '../world';
import type { PixiTextureAtlas } from './textureAtlas';

const hexCache = new Map<string, number>();

function hexToNumber(hex: string): number {
  const cached = hexCache.get(hex);
  if (cached !== undefined) return cached;
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const parsed = Number.parseInt(clean, 16);
  const val = Number.isFinite(parsed) ? parsed : 0xffffff;
  if (hexCache.size < 512) {
    hexCache.set(hex, val);
  }
  return val;
}

const WHITE_W = Texture.WHITE.orig.width || 16;
const WHITE_H = Texture.WHITE.orig.height || 16;

interface PooledRectEntry {
  sprite: Sprite;
  tint: number;
  alpha: number;
}

class RectSpritePool {
  readonly container: Container;
  private readonly entries: PooledRectEntry[] = [];
  private cursor = 0;

  constructor(container: Container) {
    this.container = container;
  }

  beginFrame(): void {
    this.cursor = 0;
  }

  place(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    if (w <= 0 || h <= 0 || alpha <= 0) return;
    let entry: PooledRectEntry;
    if (this.cursor < this.entries.length) {
      entry = this.entries[this.cursor++];
      if (!entry.sprite.visible) entry.sprite.visible = true;
    } else {
      const sprite = new Sprite(Texture.WHITE);
      sprite.anchor.set(0, 0);
      this.container.addChild(sprite);
      entry = { sprite, tint: 0xffffff, alpha: 1 };
      this.entries.push(entry);
      this.cursor++;
    }
    const sprite = entry.sprite;
    sprite.position.set(x, y);
    sprite.scale.set(w / WHITE_W, h / WHITE_H);
    if (entry.tint !== color) {
      sprite.tint = color;
      entry.tint = color;
    }
    if (entry.alpha !== alpha) {
      sprite.alpha = alpha;
      entry.alpha = alpha;
    }
  }

  endFrame(): void {
    for (let i = this.cursor; i < this.entries.length; i++) {
      const s = this.entries[i].sprite;
      if (s.visible) s.visible = false;
    }
  }

  destroy(): void {
    for (const e of this.entries) {
      e.sprite.destroy();
    }
    this.entries.length = 0;
  }
}

interface PooledCalloutLabel {
  node: Text;
  text: string;
  fill: number;
  outlined: boolean;
}

class CalloutTextPool {
  readonly container: Container;
  private readonly items: PooledCalloutLabel[] = [];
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

  place(text: string, x: number, y: number, fill: number, alpha: number, outlined: boolean): Text {
    let entry: PooledCalloutLabel;
    if (this.cursor < this.items.length) {
      entry = this.items[this.cursor++];
      entry.node.visible = true;
    } else {
      const node = new Text({
        text: '',
        resolution: this.resolution,
        style: {
          fontFamily: '"Pixelify Sans", monospace',
          fontSize: 7,
          fontWeight: 'bold',
          fill,
          stroke: { color: 0x24160c, width: 2 },
          dropShadow: {
            color: 0x24160c,
            alpha: 1,
            distance: 1,
            blur: 0,
            angle: Math.PI / 2,
          },
        },
      });
      node.anchor.set(0.5, 0.85);
      this.container.addChild(node);
      entry = { node, text: '', fill, outlined: true };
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
    if (entry.outlined !== outlined) {
      entry.outlined = outlined;
      entry.node.style.stroke = outlined ? { color: 0x24160c, width: 2 } : { color: 0x24160c, width: 0 };
    }
    entry.node.position.set(x, y);
    entry.node.alpha = alpha;
    return entry.node;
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

export class PixiOverlayLayer {
  private readonly overlayLayer: Container;
  private readonly atlas: PixiTextureAtlas;

  private readonly vignetteSprite: Sprite;
  private warnVignetteTex: Texture | null = null;
  private starveVignetteTex: Texture | null = null;

  private readonly placementContainer: Container;
  private readonly placementRectPool: RectSpritePool;
  private readonly placementGraphics: Graphics;
  private prevHasPlacementGraphics = false;
  private readonly ghostSprite: Sprite;
  private readonly ghostBladesSprite: Sprite;
  private readonly badgeText: Text;

  private readonly interactContainer: Container;
  private readonly interactRectPool: RectSpritePool;

  private readonly calloutsContainer: Container;
  private readonly calloutBgPool: RectSpritePool;
  private readonly calloutTextPool: CalloutTextPool;

  private readonly compassContainer: Container;
  private readonly compassArrowPivot: Container;
  private readonly compassArrowShaft: Sprite;
  private readonly compassArrowHeadA: Sprite;
  private readonly compassArrowHeadB: Sprite;

  constructor(overlayLayer: Container, atlas: PixiTextureAtlas, initialScale: number) {
    this.overlayLayer = overlayLayer;
    this.atlas = atlas;

    this.vignetteSprite = new Sprite(Texture.EMPTY);
    this.vignetteSprite.anchor.set(0, 0);
    this.vignetteSprite.visible = false;

    this.placementContainer = new Container({ label: 'placementOverlay' });
    const placementSprites = new Container({ label: 'placementSprites' });
    this.placementGraphics = new Graphics();
    this.ghostSprite = new Sprite(Texture.EMPTY);
    this.ghostSprite.anchor.set(0, 0);
    this.ghostSprite.visible = false;
    this.ghostBladesSprite = new Sprite(Texture.EMPTY);
    this.ghostBladesSprite.anchor.set(0.5, 0.5);
    this.ghostBladesSprite.visible = false;
    this.badgeText = new Text({
      text: '',
      resolution: Math.max(2, Math.round(initialScale)),
      style: {
        fontFamily: 'monospace',
        fontSize: 6,
        fontWeight: 'bold',
        fill: 0xfff6d6,
      },
    });
    this.badgeText.anchor.set(0.5, 0.5);
    this.badgeText.visible = false;
    this.placementContainer.addChild(
      placementSprites,
      this.ghostSprite,
      this.ghostBladesSprite,
      this.placementGraphics,
      this.badgeText,
    );
    this.placementRectPool = new RectSpritePool(placementSprites);

    this.interactContainer = new Container({ label: 'interactOverlay' });
    this.interactRectPool = new RectSpritePool(this.interactContainer);

    this.calloutsContainer = new Container({ label: 'calloutsOverlay' });
    const calloutBgSprites = new Container({ label: 'calloutBgSprites' });
    const calloutTextNodes = new Container({ label: 'calloutTextNodes' });
    this.calloutsContainer.addChild(calloutBgSprites, calloutTextNodes);
    this.calloutBgPool = new RectSpritePool(calloutBgSprites);
    this.calloutTextPool = new CalloutTextPool(calloutTextNodes, initialScale);

    // Home / Mine-Exit Compass
    this.compassContainer = new Container({ label: 'homeCompass' });
    this.compassContainer.visible = false;
    const baseW = Texture.WHITE.orig.width || 16;
    const baseH = Texture.WHITE.orig.height || 16;

    const makeBox = (x: number, y: number, w: number, h: number, tint: number): Sprite => {
      const s = new Sprite(Texture.WHITE);
      s.anchor.set(0, 0);
      s.position.set(x, y);
      s.scale.set(w / baseW, h / baseH);
      s.tint = tint;
      return s;
    };

    const outerBox = makeBox(-7, -7, 14, 14, 0x24160c);
    const innerBox = makeBox(-6, -6, 12, 12, 0x4a3220);
    this.compassArrowPivot = new Container();
    this.compassArrowShaft = makeBox(-3, -1, 5, 2, 0xffb84d);
    this.compassArrowHeadA = makeBox(1, -3, 3, 6, 0xffb84d);
    this.compassArrowHeadB = makeBox(3, -1, 2, 2, 0xffb84d);
    this.compassArrowPivot.addChild(
      this.compassArrowShaft,
      this.compassArrowHeadA,
      this.compassArrowHeadB,
    );
    this.compassContainer.addChild(outerBox, innerBox, this.compassArrowPivot);

    this.overlayLayer.addChild(
      this.vignetteSprite,
      this.placementContainer,
      this.interactContainer,
      this.calloutsContainer,
      this.compassContainer,
    );
  }

  private getVignetteTexture(starving: boolean): Texture | null {
    if (starving && this.starveVignetteTex) return this.starveVignetteTex;
    if (!starving && this.warnVignetteTex) return this.warnVignetteTex;

    const canvas = getHungerVignetteCanvas(starving);
    if (!canvas) return null;
    const source = new CanvasSource({
      resource: canvas,
      scaleMode: 'nearest',
      resolution: 1,
      antialias: false,
    });
    const tex = new Texture({ source });
    if (starving) {
      this.starveVignetteTex = tex;
    } else {
      this.warnVignetteTex = tex;
    }
    return tex;
  }

  private updatePlacementPreview(
    sim: GameSimulation,
    camX: number,
    camY: number,
    renderScale: number,
    hoverTile: { tx: number; ty: number } | null | undefined,
    touchSmart: boolean,
  ): void {
    const snap = (v: number) => snapRenderCoord(v, renderScale);
    const preview = getActionTargetPreview(sim, hoverTile, touchSmart);
    const selected = sim.player.hotbar[sim.player.activeHotbarIndex];
    const def = selected ? ITEM_DEFINITIONS[selected.itemId] : null;
    const isBuildHeld = Boolean(
      def && (def.category === 'placeable' || def.category === 'seed' || def.toolKind === 'hoe'),
    );

    let hasGraphics = false;

    // 1. Build-range perimeter dashed circle
    if (sim.buildMode || isBuildHeld) {
      const px = snap(sim.player.x - camX);
      const py = snap(sim.player.y - camY);
      const ringColor =
        sim.buildMode && sim.buildEraseMode
          ? 0xffb28a
          : sim.buildMode
            ? 0x7cf2ff
            : 0xfff2be;
      const ringAlpha =
        sim.buildMode && sim.buildEraseMode
          ? 0.36
          : sim.buildMode
            ? 0.34
            : 0.18;
      const dashRad = 3 / BUILD_RANGE_PX;
      drawDashedCircle(this.placementGraphics, px, py, BUILD_RANGE_PX, dashRad, dashRad);
      this.placementGraphics.stroke({ color: ringColor, alpha: ringAlpha, width: 1 });
      hasGraphics = true;
    }

    // 2. Guide tile lists (persistent + active drag)
    const drawGuideTiles = (
      tiles: Array<{ tx: number; ty: number; itemId: ItemId; rotation: number }>,
      isActiveDrag: boolean,
    ) => {
      if (tiles.length === 0) return;
      const pulse = 0.72 + Math.sin(sim.time * 6) * 0.16;

      for (let i = 0; i < tiles.length; i++) {
        const g = tiles[i];
        const check = isValidPlacementAtTile(sim, g.itemId, g.tx, g.ty, g.rotation);
        const sx = snap(g.tx * TILE_SIZE - camX);
        const sy = snap(g.ty * TILE_SIZE - camY);
        const pw = check.w * TILE_SIZE;
        const ph = check.h * TILE_SIZE;
        const cx = (g.tx + check.w / 2) * TILE_SIZE;
        const cy = (g.ty + check.h / 2) * TILE_SIZE;
        const inRange = Math.hypot(cx - sim.player.x, cy - sim.player.y) <= BUILD_RANGE_PX;

        let fillColor = 0x7cf2ff;
        let fillAlpha = (isActiveDrag ? 0.26 : 0.18) * pulse;
        let strokeColor = 0x7cf2ff;
        if (!check.valid) {
          fillColor = 0xff7676;
          fillAlpha = 0.2;
          strokeColor = 0xff8787;
        } else if (!inRange) {
          fillColor = 0xffd666;
          fillAlpha = (isActiveDrag ? 0.2 : 0.14) * pulse;
          strokeColor = 0xffd86b;
        }

        this.placementRectPool.place(sx, sy, pw, ph, fillColor, fillAlpha);
        this.placementRectPool.place(sx, sy, 3, 1, strokeColor);
        this.placementRectPool.place(sx, sy, 1, 3, strokeColor);
        this.placementRectPool.place(sx + pw - 3, sy, 3, 1, strokeColor);
        this.placementRectPool.place(sx + pw - 1, sy, 1, 3, strokeColor);
        this.placementRectPool.place(sx, sy + ph - 1, 3, 1, strokeColor);
        this.placementRectPool.place(sx, sy + ph - 3, 1, 3, strokeColor);
        this.placementRectPool.place(sx + pw - 3, sy + ph - 1, 3, 1, strokeColor);
        this.placementRectPool.place(sx + pw - 1, sy + ph - 3, 1, 3, strokeColor);
      }

      if (tiles.length > 1) {
        const last = tiles[tiles.length - 1];
        const lastDef = ITEM_DEFINITIONS[last.itemId];
        const stock = lastDef?.toolKind === 'hoe' ? tiles.length : getCarryItemStock(sim, last.itemId);
        const shortOnStock = stock < tiles.length;
        const lx = snap(last.tx * TILE_SIZE - camX + TILE_SIZE / 2);
        const tileTopY = snap(last.ty * TILE_SIZE - camY);
        const ly = isActiveDrag && touchSmart ? tileTopY - 17 : tileTopY - 9;
        const label = shortOnStock ? `${tiles.length}/${stock}` : `${tiles.length}`;
        const tw = Math.max(10, label.length * 4 + 4);

        if (isActiveDrag && touchSmart) {
          this.placementRectPool.place(
            lx,
            ly + 3,
            1,
            tileTopY - (ly + 3),
            shortOnStock ? 0xffa580 : 0x7cf2ff,
            0.78,
          );
        }
        this.placementRectPool.place(lx - tw / 2, ly - 5, tw, 8, 0x22160e, 0.92);
        const borderCol = shortOnStock ? 0xff9d78 : isActiveDrag ? 0x7cf2ff : 0xffd86b;
        this.placementGraphics.rect(lx - tw / 2 + 0.5, ly - 4.5, tw - 1, 7).stroke({
          color: borderCol,
          width: 1,
        });
        hasGraphics = true;

        this.badgeText.visible = true;
        this.badgeText.text = label;
        this.badgeText.style.fill = shortOnStock ? 0xffd6c2 : 0xfff6d6;
        this.badgeText.position.set(lx, ly - 0.5);
      }
    };

    if (sim.buildGuide.length > 0) {
      drawGuideTiles(sim.buildGuide, false);
    }
    if (sim.buildDragPreview.length > 1) {
      drawGuideTiles(sim.buildDragPreview, true);
    }

    if (!preview) {
      this.placementGraphics.visible = hasGraphics;
      this.prevHasPlacementGraphics = hasGraphics;
      return;
    }

    const sx = snap(preview.tx * TILE_SIZE - camX);
    const sy = snap(preview.ty * TILE_SIZE - camY);
    const pw = preview.w * TILE_SIZE;
    const ph = preview.h * TILE_SIZE;

    // 3. Faint 5x5 alignment grid around target
    if (preview.mode === 'place' || preview.mode === 'farm' || sim.buildMode) {
      const gridColor = sim.buildMode ? 0x91ebff : 0xfff5c8;
      const gridAlpha = sim.buildMode ? 0.14 : 0.11;
      for (let gx = -2; gx <= 3; gx++) {
        this.placementRectPool.place(sx + gx * TILE_SIZE, sy - 2 * TILE_SIZE, 1, 5 * TILE_SIZE, gridColor, gridAlpha);
      }
      for (let gy = -2; gy <= 3; gy++) {
        this.placementRectPool.place(sx - 2 * TILE_SIZE, sy + gy * TILE_SIZE, 5 * TILE_SIZE, 1, gridColor, gridAlpha);
      }
    }

    let fillColor = preview.valid ? 0x82eb6e : 0xeb5a5a;
    let fillAlpha = preview.valid ? 0.24 : 0.26;
    let strokeColor = preview.valid ? 0xb7ff9e : 0xff8c8c;
    if (preview.mode === 'hammer_floor') {
      fillColor = preview.valid ? 0x5ce0ff : 0xeb5a5a;
      fillAlpha = preview.valid ? 0.25 : 0.16;
      strokeColor = preview.valid ? 0x8cf0ff : 0xff8c8c;
    } else if (preview.mode === 'shovel_dig') {
      fillColor = preview.valid ? 0xf2b86d : 0xeb5a5a;
      fillAlpha = preview.valid ? 0.25 : 0.18;
      strokeColor = preview.valid ? 0xf2b86d : 0xff8c8c;
    } else if (preview.mode === 'pick_structure' || preview.mode === 'pick_rock') {
      fillColor = preview.valid ? 0xffc84b : 0xeb5a5a;
      fillAlpha = preview.valid ? 0.24 : 0.18;
      strokeColor = preview.valid ? 0xffe073 : 0xff8c8c;
    } else if (preview.mode === 'axe_tree') {
      fillColor = preview.valid ? 0xffc45c : 0xeb5a5a;
      fillAlpha = preview.valid ? 0.22 : 0.18;
      strokeColor = preview.valid ? 0xffcf70 : 0xff8c8c;
    }

    this.placementRectPool.place(sx, sy, pw, ph, fillColor, fillAlpha);

    // 4. Ghost sprite silhouette
    if (preview.mode === 'place' && sim.buildDragPreview.length <= 1) {
      if (selected?.itemId === 'wood_boat') {
        const ghostBoat: BoatEntity = {
          id: '__ghost_boat__',
          x: (preview.tx + 0.5) * TILE_SIZE,
          y: (preview.ty + 0.5) * TILE_SIZE,
          facingAngle: sim.player.facingAngle,
          hitFlash: 0,
        };
        const baked = this.atlas.getBoatSprite(ghostBoat, sim, false);
        this.ghostSprite.texture = baked.texture;
        this.ghostSprite.scale.set(1, 1);
        this.ghostSprite.position.set(snap(ghostBoat.x - camX) - baked.ox, snap(ghostBoat.y - camY) - baked.oy);
        this.ghostSprite.alpha = preview.valid ? 0.62 : 0.36;
        this.ghostSprite.visible = true;
      } else if (def?.placeKind) {
        const ghostStruct: PlacedStructure = {
          id: '__ghost__',
          tx: preview.tx,
          ty: preview.ty,
          x: (preview.tx + preview.w / 2) * TILE_SIZE,
          y: (preview.ty + preview.h / 2) * TILE_SIZE,
          kind: def.placeKind,
          hp: 10,
          maxHp: 10,
          blocksMovement: Boolean(def.blocksMovement),
          hitFlash: 0,
          rotation: preview.rotation ?? 0,
          widthTiles: preview.w,
          heightTiles: preview.h,
          lightRadius: 0,
        };
        const { base, windmillBlades } = this.atlas.getStructureSprite(ghostStruct, sim);
        const gx = snap(ghostStruct.x - camX);
        const gy = snap(ghostStruct.y - camY);
        const ghostAlpha = preview.valid ? 0.58 : 0.34;
        this.ghostSprite.texture = base.texture;
        this.ghostSprite.scale.set(1, 1);
        this.ghostSprite.position.set(gx - base.ox, gy - base.oy);
        this.ghostSprite.alpha = ghostAlpha;
        this.ghostSprite.visible = true;

        if (windmillBlades) {
          this.ghostBladesSprite.texture = windmillBlades.texture;
          this.ghostBladesSprite.scale.set(1, 1);
          this.ghostBladesSprite.position.set(gx, gy - 16);
          this.ghostBladesSprite.rotation = sim.time * 1.4 + ghostStruct.tx * 0.7;
          this.ghostBladesSprite.alpha = ghostAlpha;
          this.ghostBladesSprite.visible = true;
        }

        if (isGateStructureKind(def.placeKind) && preview.valid) {
          const rot = preview.rotation ?? 0;
          if (rot % 2 === 0) {
            const cy = sy + Math.floor(ph / 2) - 1;
            this.placementRectPool.place(sx - 3, cy, 3, 2, 0xffe680, 0.85);
            this.placementRectPool.place(sx + pw, cy, 3, 2, 0xffe680, 0.85);
          } else {
            const cx = sx + Math.floor(pw / 2) - 1;
            this.placementRectPool.place(cx, sy - 3, 2, 3, 0xffe680, 0.85);
            this.placementRectPool.place(cx, sy + ph, 2, 3, 0xffe680, 0.85);
          }
        }
      }
    }

    // 5. Multi-tile footprint subgrid
    if (preview.w > 1 || preview.h > 1) {
      const divColor =
        preview.mode === 'pick_structure'
          ? 0xffe073
          : preview.valid
            ? 0xb7ff9e
            : 0xff8c8c;
      const divAlpha = preview.mode === 'pick_structure' ? 0.22 : 0.28;
      for (let gx = 1; gx < preview.w; gx++) {
        this.placementRectPool.place(sx + gx * TILE_SIZE, sy + 1, 1, ph - 2, divColor, divAlpha);
      }
      for (let gy = 1; gy < preview.h; gy++) {
        this.placementRectPool.place(sx + 1, sy + gy * TILE_SIZE, pw - 2, 1, divColor, divAlpha);
      }
    }

    // 6. Outer border stroke
    this.placementGraphics.rect(sx + 0.5, sy + 0.5, pw - 1, ph - 1).stroke({
      color: strokeColor,
      width: 1,
    });
    hasGraphics = true;

    // 7. Smart Cursor corner snap brackets
    if (sim.smartCursor && preview.valid) {
      const pulse = Math.round(Math.sin(sim.time * 7) * 0.5 + 0.5);
      const snapCol =
        preview.mode === 'hammer_floor'
          ? 0xd4fbff
          : preview.mode === 'shovel_dig'
            ? 0xffe2b3
            : preview.mode === 'pick_structure' || preview.mode === 'pick_rock' || preview.mode === 'axe_tree'
              ? 0xfff3ad
              : 0xf0ffba;
      const o = 1 + pulse;
      this.placementRectPool.place(sx - o, sy - o, 2, 1, snapCol);
      this.placementRectPool.place(sx - o, sy - o, 1, 2, snapCol);
      this.placementRectPool.place(sx + pw + o - 2, sy - o, 2, 1, snapCol);
      this.placementRectPool.place(sx + pw + o - 1, sy - o, 1, 2, snapCol);
      this.placementRectPool.place(sx - o, sy + ph + o - 1, 2, 1, snapCol);
      this.placementRectPool.place(sx - o, sy + ph + o - 2, 1, 2, snapCol);
      this.placementRectPool.place(sx + pw + o - 2, sy + ph + o - 1, 2, 1, snapCol);
      this.placementRectPool.place(sx + pw + o - 1, sy + ph + o - 2, 1, 2, snapCol);
    }

    // 8. Harvest / mine progress bar
    if (preview.valid && (preview.mode === 'pick_rock' || preview.mode === 'axe_tree' || preview.mode === 'pick_structure')) {
      let ratio = 1;
      if (preview.mode === 'pick_rock') {
        const stone = tileMapGet(sim.stonesByTile, preview.tx, preview.ty);
        const soft = sim.activeZone === 'mine' ? tileMapGet(sim.softRocksByTile, preview.tx, preview.ty) : undefined;
        if (stone && !stone.depleted && stone.maxHp > 0) ratio = stone.hp / stone.maxHp;
        else if (soft && soft.maxHp > 0) ratio = soft.hp / soft.maxHp;
      } else if (preview.mode === 'axe_tree') {
        const tree = tileMapGet(sim.treesByTile, preview.tx, preview.ty);
        if (tree && !tree.chopped && tree.maxHp > 0) ratio = tree.hp / tree.maxHp;
      } else if (preview.mode === 'pick_structure') {
        const st = tileMapGet(sim.structuresByTile, preview.tx, preview.ty);
        if (st && st.maxHp > 0 && st.kind !== 'primordial_stone') ratio = st.hp / st.maxHp;
      }
      if (ratio < 0.999 && ratio > 0) {
        const barW = Math.max(6, pw);
        const fillW = Math.max(1, Math.round(barW * ratio));
        this.placementRectPool.place(sx, sy + ph + 1, barW, 2, 0x1b120c);
        this.placementRectPool.place(sx, sy + ph + 1, fillW, 1, 0xffe073);
      }
    }

    this.placementGraphics.visible = hasGraphics;
    this.prevHasPlacementGraphics = hasGraphics;
  }

  update(
    sim: GameSimulation,
    camX: number,
    camY: number,
    renderScale: number,
    showPrompts: boolean,
    hoverTile?: { tx: number; ty: number } | null,
    touchSmart = false,
  ): void {
    const snap = (v: number) => snapRenderCoord(v, renderScale);

    // 1. Low-hunger & starvation screen-edge vignette
    if (!sim.gameOver && sim.player.hunger <= 15) {
      const starving = sim.player.hunger <= 0;
      const tex = this.getVignetteTexture(starving);
      const alpha = starving
        ? Math.min(0.62, 0.28 + 0.14 * Math.sin(sim.time * 4.8) + (sim.starveCueTimer > 1.15 ? 0.14 : 0))
        : (0.08 + 0.06 * Math.sin(sim.time * 2.6)) * ((15 - sim.player.hunger) / 15);
      if (tex) {
        this.vignetteSprite.texture = tex;
        this.vignetteSprite.scale.set(1, 1);
        this.vignetteSprite.alpha = Math.max(0, Math.min(1, alpha));
        this.vignetteSprite.visible = true;
      } else {
        this.vignetteSprite.visible = false;
      }
    } else {
      this.vignetteSprite.visible = false;
    }

    // 2. Placement Grid Preview & Ghost Silhouette (only while playing)
    this.placementRectPool.beginFrame();
    if (this.prevHasPlacementGraphics) {
      this.placementGraphics.clear();
      this.prevHasPlacementGraphics = false;
    }
    if (this.ghostSprite.visible) {
      this.ghostSprite.visible = false;
      this.ghostSprite.texture = Texture.EMPTY;
    }
    if (this.ghostBladesSprite.visible) {
      this.ghostBladesSprite.visible = false;
      this.ghostBladesSprite.texture = Texture.EMPTY;
    }
    if (this.badgeText.visible) {
      this.badgeText.visible = false;
    }
    const targetBadgeRes = Math.max(2, Math.round(renderScale));
    if (this.badgeText.resolution !== targetBadgeRes) {
      this.badgeText.resolution = targetBadgeRes;
    }

    if (showPrompts) {
      this.updatePlacementPreview(sim, camX, camY, renderScale, hoverTile, touchSmart);
    } else if (this.placementGraphics.visible) {
      this.placementGraphics.visible = false;
    }
    this.placementRectPool.endFrame();

    // 3. Interact Target Preview Brackets
    this.interactRectPool.beginFrame();
    if (showPrompts) {
      const it = getInteractTargetPreview(sim);
      if (it) {
        const tw = (it.w ?? 1) * TILE_SIZE;
        const th = (it.h ?? 1) * TILE_SIZE;
        const pulse = Math.round(Math.sin(sim.time * 6) * 0.5 + 0.5);
        const halfW = Math.round(tw / 2) + 1 + pulse;
        const halfH = Math.round(th / 2) + 1 + pulse;
        const cx = snap(it.wx - camX);
        const cy = snap(it.wy - (it.kind === 'guide_npc' || it.kind === 'pet' ? 3 : 0) - camY);
        const left = cx - halfW;
        const right = cx + halfW;
        const top = cy - halfH;
        const bottom = cy + halfH;
        const col = it.kind === 'pet' ? 0xa6f4d0 : 0xffe680;
        this.interactRectPool.place(left, top, 3, 1, col);
        this.interactRectPool.place(left, top, 1, 3, col);
        this.interactRectPool.place(right - 2, top, 3, 1, col);
        this.interactRectPool.place(right, top, 1, 3, col);
        this.interactRectPool.place(left, bottom, 3, 1, col);
        this.interactRectPool.place(left, bottom - 2, 1, 3, col);
        this.interactRectPool.place(right - 2, bottom, 3, 1, col);
        this.interactRectPool.place(right, bottom - 2, 1, 3, col);
      }
    }
    this.interactRectPool.endFrame();

    // 4. Floating Pixel Callouts
    this.calloutBgPool.beginFrame();
    this.calloutTextPool.beginFrame(renderScale);
    for (const c of sim.callouts) {
      if (!c.active) continue;
      const cx = snap(c.x - camX);
      const cy = snap(c.y - camY);
      const alpha = Math.max(0, Math.min(1, c.life / 0.25));
      const isBanner = c.text.length > 14;
      const textNode = this.calloutTextPool.place(
        c.text,
        cx,
        cy,
        hexToNumber(c.color),
        alpha,
        !isBanner,
      );
      if (isBanner) {
        const tw = Math.ceil(textNode.width);
        const pw = tw + 10;
        const px = snap(cx - pw / 2);
        const py = cy - 8;
        this.calloutBgPool.place(px - 1, py - 1, pw + 2, 12, 0x24160c, alpha);
        this.calloutBgPool.place(px, py, pw, 10, 0x3d281b, alpha);
        this.calloutBgPool.place(px, py, pw, 1, 0x755336, alpha);
      }
    }
    this.calloutBgPool.endFrame();
    this.calloutTextPool.endFrame();

    // 5. Home / Mine-Exit Compass
    if (showPrompts) {
      let targetX = 0;
      let targetY = 0;
      let threshold = 175;
      let arrowColor = 0xffb84d;

      if (sim.activeZone === 'mine' && sim.activeMineLayout) {
        targetX = sim.activeMineLayout.upLadder.tx * TILE_SIZE + TILE_SIZE / 2;
        targetY = sim.activeMineLayout.upLadder.ty * TILE_SIZE + TILE_SIZE / 2;
        threshold = 115;
        arrowColor = 0x78d4ff;
      }

      const dist = Math.hypot(targetX - sim.player.x, targetY - sim.player.y);
      if (dist >= threshold) {
        const angle = Math.atan2(targetY - sim.player.y, targetX - sim.player.x);
        const cx = WORLD_WIDTH / 2 + Math.cos(angle) * (WORLD_WIDTH * 0.42);
        const cy = WORLD_HEIGHT / 2 + Math.sin(angle) * (WORLD_HEIGHT * 0.36);

        this.compassContainer.visible = true;
        this.compassContainer.position.set(snap(cx), snap(cy));
        this.compassArrowPivot.rotation = angle;
        this.compassArrowShaft.tint = arrowColor;
        this.compassArrowHeadA.tint = arrowColor;
        this.compassArrowHeadB.tint = arrowColor;
      } else {
        this.compassContainer.visible = false;
      }
    } else {
      this.compassContainer.visible = false;
    }
  }

  destroy(): void {
    this.placementRectPool.destroy();
    this.placementGraphics.destroy();
    this.ghostSprite.destroy();
    this.ghostBladesSprite.destroy();
    this.badgeText.destroy();
    this.placementContainer.destroy({ children: true });

    this.interactRectPool.destroy();
    this.interactContainer.destroy({ children: true });

    this.calloutBgPool.destroy();
    this.calloutTextPool.destroy();
    this.calloutsContainer.destroy({ children: true });

    this.compassContainer.destroy({ children: true });

    this.vignetteSprite.destroy();
    if (this.warnVignetteTex) {
      this.warnVignetteTex.destroy(true);
      this.warnVignetteTex = null;
    }
    if (this.starveVignetteTex) {
      this.starveVignetteTex.destroy(true);
      this.starveVignetteTex = null;
    }
  }
}
