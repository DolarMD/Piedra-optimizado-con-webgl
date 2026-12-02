import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { snapRenderCoord } from '../renderer';
import type { GameSimulation } from '../simulation';
import { BIOME_PALETTES, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH, getBiomeAt, hash2D } from '../world';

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

export class PixiFxAndWeatherLayer {
  private readonly groundContainer: Container;
  private readonly preDropsContainer: Container;
  private readonly postDropsContainer: Container;
  private readonly overheadFxContainer: Container;

  private readonly groundRectPool: RectSpritePool;
  private readonly groundGraphics: Graphics;
  private prevHasGroundGraphics = false;

  private readonly preDropsRectPool: RectSpritePool;
  private readonly preDropsGraphics: Graphics;
  private prevHasPreGraphics = false;

  private readonly postDropsRectPool: RectSpritePool;
  private readonly postDropsGraphics: Graphics;
  private prevHasPostGraphics = false;

  private readonly overheadRectPool: RectSpritePool;
  private readonly overheadGraphics: Graphics;
  private prevHasOverheadGraphics = false;

  private cachedPlayerBiomeSeed = Number.NaN;
  private cachedPlayerBiomeTx = 0x7fffffff;
  private cachedPlayerBiomeTy = 0x7fffffff;
  private cachedPlayerBiome: ReturnType<typeof getBiomeAt> = 'dawn_meadow';

  constructor(groundLayer: Container, fxLayer: Container, overheadLayer: Container) {
    this.groundContainer = new Container({ label: 'groundFx' });
    groundLayer.addChild(this.groundContainer);

    this.groundGraphics = new Graphics();
    const groundSprites = new Container({ label: 'groundSprites' });
    this.groundContainer.addChild(groundSprites, this.groundGraphics);
    this.groundRectPool = new RectSpritePool(groundSprites);

    // Pre-drop FX (tether rope, bobber, boss summon beam) sit below dropsContainer
    this.preDropsContainer = new Container({ label: 'preDropsFx' });
    fxLayer.addChildAt(this.preDropsContainer, 0);
    this.preDropsGraphics = new Graphics();
    const preSprites = new Container({ label: 'preDropsSprites' });
    this.preDropsContainer.addChild(this.preDropsGraphics, preSprites);
    this.preDropsRectPool = new RectSpritePool(preSprites);

    // Post-drop FX (projectiles, particles) sit above dropsContainer
    this.postDropsContainer = new Container({ label: 'postDropsFx' });
    fxLayer.addChild(this.postDropsContainer);
    this.postDropsGraphics = new Graphics();
    const postSprites = new Container({ label: 'postDropsSprites' });
    this.postDropsContainer.addChild(this.postDropsGraphics, postSprites);
    this.postDropsRectPool = new RectSpritePool(postSprites);

    // Overhead FX (flying critters, ambient pollen, parallax grass, weather) sit above roofs & HP bars
    this.overheadFxContainer = new Container({ label: 'overheadFx' });
    overheadLayer.addChild(this.overheadFxContainer);
    const overheadSprites = new Container({ label: 'overheadSprites' });
    this.overheadGraphics = new Graphics();
    this.overheadFxContainer.addChild(overheadSprites, this.overheadGraphics);
    this.overheadRectPool = new RectSpritePool(overheadSprites);
  }

  update(
    sim: GameSimulation,
    camX: number,
    camY: number,
    renderScale: number,
    nightGlow: number,
  ): void {
    const snap = (v: number) => snapRenderCoord(v, renderScale);
    const inMine = sim.activeZone === 'mine';

    // 1. Ground layer: swimming fish & ground spiderwebs (surface only)
    this.groundRectPool.beginFrame();
    if (this.prevHasGroundGraphics) {
      this.groundGraphics.clear();
      this.prevHasGroundGraphics = false;
    }
    if (!inMine) {
      for (const c of sim.microCritters) {
        if (!c.active || c.kind !== 'fish') continue;
        const sx = snap(c.x - camX);
        const sy = snap(c.y - c.z - camY);
        if (sx < -12 || sx > WORLD_WIDTH + 12 || sy < -12 || sy > WORLD_HEIGHT + 12) continue;
        const wiggle = Math.round(Math.sin(c.phase * 2) * 1);
        const dir = c.vx >= 0 ? 1 : -1;
        if (Math.sin(sim.time * 2 + c.id) > 0.65) {
          this.groundRectPool.place(sx - 3, sy - 2, 6, 1, 0xd0f5ff, 0.35);
          this.groundRectPool.place(sx - 3, sy + 2, 6, 1, 0xd0f5ff, 0.35);
        }
        const col = hexToNumber(c.color);
        this.groundRectPool.place(sx - 2, sy - 1, 4, 2, col);
        this.groundRectPool.place(sx - dir * 3, sy - 1 + wiggle, 2, 2, col);
      }

      let hasWebs = false;
      for (const wp of sim.webPatches) {
        if (!wp.active) continue;
        const sx = snap(wp.x - camX);
        const sy = snap(wp.y - camY);
        if (sx < -24 || sx > WORLD_WIDTH + 24 || sy < -24 || sy > WORLD_HEIGHT + 24) continue;
        const alpha = Math.min(0.75, (wp.life / 1.5) * 0.75);
        const r = wp.radius;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 4;
          const dx = Math.round(Math.cos(a) * r);
          const dy = Math.round(Math.sin(a) * r * 0.68);
          this.groundGraphics.moveTo(sx - dx, sy - dy).lineTo(sx + dx, sy + dy);
        }
        this.groundGraphics.stroke({ color: 0xe0f5e8, alpha, width: 1 });
        this.groundGraphics
          .beginPath()
          .ellipse(sx, sy, Math.round(r * 0.55), Math.round(r * 0.36))
          .stroke({ color: 0xe0f5e8, alpha, width: 1 });
        this.groundGraphics
          .beginPath()
          .ellipse(sx, sy, Math.round(r * 0.92), Math.round(r * 0.62))
          .stroke({ color: 0xe0f5e8, alpha, width: 1 });
        hasWebs = true;
      }
      if (this.groundGraphics.visible !== hasWebs) {
        this.groundGraphics.visible = hasWebs;
      }
      this.prevHasGroundGraphics = hasWebs;
    } else if (this.groundGraphics.visible) {
      this.groundGraphics.visible = false;
    }
    this.groundRectPool.endFrame();

    // 2. Pre-drops FX: tether rope, fishing bobber, boss summon beam
    this.preDropsRectPool.beginFrame();
    if (this.prevHasPreGraphics) {
      this.preDropsGraphics.clear();
      this.prevHasPreGraphics = false;
    }
    let hasPreGraphics = false;

    if (sim.tetherTarget && !inMine) {
      const t = sim.tetherTarget;
      let tx = 0;
      let ty = 0;
      let found = false;
      if (t.kind === 'npc') {
        const npc = sim.npcs.find((n) => n.id === t.npcId);
        if (npc) {
          tx = npc.x;
          ty = npc.y - 5;
          found = true;
        }
      } else {
        const a = sim.animals.find((an) => an.active && an.id === t.animalId);
        if (a) {
          tx = a.x;
          ty = a.y - 3;
          found = true;
        }
      }
      if (found) {
        const p = sim.player;
        const x1 = snap(p.x + Math.cos(p.facingAngle) * 3 - camX);
        const y1 = snap(p.y - 5 + Math.sin(p.facingAngle) * 2 - camY);
        const x2 = snap(tx - camX);
        const y2 = snap(ty - camY);
        const mx = snap((x1 + x2) * 0.5);
        const sag = Math.max(2, 7 - Math.hypot(x2 - x1, y2 - y1) * 0.08);
        const my = snap((y1 + y2) * 0.5 + sag);

        this.preDropsGraphics.moveTo(x1, y1).quadraticCurveTo(mx, my, x2, y2).stroke({ color: 0x3b2412, width: 2 });
        this.preDropsGraphics.moveTo(x1, y1).quadraticCurveTo(mx, my, x2, y2).stroke({ color: 0xd9b06a, width: 1 });
        this.preDropsRectPool.place(x2 - 1, y2 - 1, 2, 2, 0xffe59e);
        hasPreGraphics = true;
      }
    }

    if (sim.fishing?.active) {
      const bx = snap(sim.fishing.bobberX - camX);
      const by = snap(sim.fishing.bobberY - camY);
      const biting = sim.fishing.biteWindow > 0;
      const bob = biting ? Math.round(Math.sin(sim.time * 22) * 2) : Math.round(Math.sin(sim.time * 4) * 0.8);
      const ripplePhase = (sim.time * (biting ? 3.2 : 1.1)) % 1;
      const rad = 2 + Math.round(ripplePhase * (biting ? 7 : 4));

      this.preDropsGraphics
        .rect(bx - rad, by - Math.round(rad * 0.6), rad * 2, Math.max(2, Math.round(rad * 1.2)))
        .stroke({ color: biting ? 0xfff5a5 : 0xcdf5ff, alpha: biting ? 0.78 : 0.45, width: 1 });
      hasPreGraphics = true;

      this.preDropsRectPool.place(bx - 1, by - 3 + bob, 3, 2, 0xffffff);
      this.preDropsRectPool.place(bx - 1, by - 1 + bob, 3, 2, 0xe84a4a);

      if (biting) {
        this.preDropsRectPool.place(bx - 2, by - 14, 5, 8, 0x24160c);
        this.preDropsRectPool.place(bx - 1, by - 13, 2, 4, 0xffe55c);
        this.preDropsRectPool.place(bx - 1, by - 8, 2, 1, 0xffe55c);
      }
    }

    if (sim.bossSummon && !inMine) {
      const bsx = snap(sim.bossSummon.x - camX);
      const bsy = snap(sim.bossSummon.y - camY);
      const prog = Math.max(
        0,
        Math.min(1, 1 - sim.bossSummon.timer / Math.max(0.1, sim.bossSummon.duration)),
      );
      const beamW = Math.max(4, Math.round(6 + Math.sin(sim.time * 18) * 2 + prog * 10));
      this.preDropsGraphics
        .beginPath()
        .ellipse(bsx, bsy + 2, Math.round(14 + prog * 18), Math.round(8 + prog * 9))
        .stroke({ color: 0x8bf5ff, alpha: 0.85, width: 1.5 });
      hasPreGraphics = true;

      this.preDropsRectPool.place(bsx - Math.floor(beamW / 2), 0, beamW, bsy + 2, 0x7af5ff, 0.18 + prog * 0.25);
      this.preDropsRectPool.place(bsx - 2, 0, 4, bsy + 2, 0xfff5b8, 0.3 + prog * 0.45);
    }

    if (this.preDropsGraphics.visible !== hasPreGraphics) {
      this.preDropsGraphics.visible = hasPreGraphics;
    }
    this.prevHasPreGraphics = hasPreGraphics;
    this.preDropsRectPool.endFrame();

    // 3. Post-drops FX: player projectiles, enemy projectiles, particles
    this.postDropsRectPool.beginFrame();
    if (this.prevHasPostGraphics) {
      this.postDropsGraphics.clear();
      this.prevHasPostGraphics = false;
    }
    let hasPostGraphics = false;

    for (const proj of sim.playerProjectiles) {
      if (!proj.active) continue;
      const px = snap(proj.x - camX);
      const py = snap(proj.y - camY);
      if (px < -16 || px > WORLD_WIDTH + 16 || py < -16 || py > WORLD_HEIGHT + 16) continue;
      const col = hexToNumber(proj.color);
      if (proj.kind === 'magic_bolt') {
        this.postDropsGraphics.beginPath().arc(px, py, 5, 0, Math.PI * 2).fill({ color: col, alpha: 0x55 / 255 });
        hasPostGraphics = true;
        this.postDropsRectPool.place(px - 2, py - 2, 5, 5, 0x1b1124);
        this.postDropsRectPool.place(px - 1, py - 1, 3, 3, col);
        this.postDropsRectPool.place(px, py, 1, 1, 0xffffff);
      } else {
        const ang = Math.atan2(proj.vy, proj.vx);
        const tx = px + Math.cos(ang) * 5;
        const ty = py + Math.sin(ang) * 5;
        const bx = px - Math.cos(ang) * 5;
        const by = py - Math.sin(ang) * 5;
        this.postDropsGraphics.moveTo(bx, by).lineTo(tx, ty).stroke({ color: 0x754829, width: 1.5 });
        hasPostGraphics = true;
        this.postDropsRectPool.place(snap(tx - 1), snap(ty - 1), 2, 2, col);
        this.postDropsRectPool.place(snap(bx - 1), snap(by - 1), 2, 2, 0xf4ebd4);
      }
    }

    for (const proj of sim.enemyProjectiles) {
      if (!proj.active) continue;
      const px = snap(proj.x - camX);
      const py = snap(proj.y - camY);
      if (px < -16 || px > WORLD_WIDTH + 16 || py < -16 || py > WORLD_HEIGHT + 16) continue;
      if (proj.kind === 'boulder') {
        const progress = Math.min(1, Math.max(0, 1 - proj.life / Math.max(0.01, proj.maxLife)));
        const arc = Math.round(Math.sin(progress * Math.PI) * 9);
        const ry = py - arc;
        this.postDropsRectPool.place(px - 3, py + 2, 7, 3, 0x0c1012, 0.36);
        this.postDropsRectPool.place(px - 4, ry - 4, 8, 8, 0x181c24);
        this.postDropsRectPool.place(px - 3, ry - 3, 6, 6, 0x5c687a);
        const spin = Math.floor(proj.life * 10) % 2;
        this.postDropsRectPool.place(px - 2 + spin, ry - 3, 4, 3, 0x8fa0b8);
        this.postDropsRectPool.place(px - 2 + spin, ry - 2, 2, 2, 0xc6d4e6);
      } else if (proj.kind === 'flash_shard') {
        this.postDropsGraphics.beginPath().arc(px, py, 5, 0, Math.PI * 2).fill({ color: 0x8bf5ff, alpha: 0.44 });
        hasPostGraphics = true;
        this.postDropsRectPool.place(px - 2, py - 2, 5, 5, 0x143a4d);
        this.postDropsRectPool.place(px - 1, py - 1, 3, 3, hexToNumber(proj.color));
        this.postDropsRectPool.place(px, py, 1, 1, 0xffffff);
      } else {
        const glowColor =
          proj.kind === 'sun_bolt'
            ? 0xffb238
            : proj.kind === 'ember_bolt'
              ? 0xff7634
              : proj.kind === 'frost_shard'
                ? 0x8eeaff
                : proj.kind === 'thorn_bolt'
                  ? 0x8ef06e
                  : proj.kind === 'moss_bolt'
                    ? 0x5effb8
                    : proj.kind === 'twilight_bolt'
                      ? 0xe598ff
                      : 0xd294ff;
        const glowAlpha =
          proj.kind === 'sun_bolt' || proj.kind === 'wisp_orb'
            ? 0.34
            : proj.kind === 'thorn_bolt'
              ? 0.36
              : proj.kind === 'twilight_bolt'
                ? 0.4
                : 0.38;
        const glowRad = proj.kind === 'sun_bolt' || proj.kind === 'ember_bolt' ? 5 : 4.5;
        this.postDropsGraphics.beginPath().arc(px, py, glowRad, 0, Math.PI * 2).fill({ color: glowColor, alpha: glowAlpha });
        hasPostGraphics = true;

        const borderColor =
          proj.kind === 'frost_shard'
            ? 0x1b4761
            : proj.kind === 'thorn_bolt'
              ? 0x1c3b17
              : proj.kind === 'moss_bolt'
                ? 0x143b2a
                : proj.kind === 'twilight_bolt'
                  ? 0x2d1445
                  : 0x241326;
        this.postDropsRectPool.place(px - 2, py - 2, 5, 5, borderColor);
        this.postDropsRectPool.place(px - 1, py - 1, 3, 3, hexToNumber(proj.color));
        this.postDropsRectPool.place(px, py, 1, 1, 0xffffff);
      }
    }

    for (const pt of sim.particles) {
      if (!pt.active) continue;
      const px = snap(pt.x - camX);
      const py = snap(pt.y - pt.z - camY);
      if (px < -8 || px > WORLD_WIDTH + 8 || py < -8 || py > WORLD_HEIGHT + 8) continue;
      const alpha = Math.min(1, pt.life / Math.max(0.25, pt.maxLife * 0.4));
      this.postDropsRectPool.place(px, py, pt.size, pt.size, hexToNumber(pt.color), alpha);
    }

    if (this.postDropsGraphics.visible !== hasPostGraphics) {
      this.postDropsGraphics.visible = hasPostGraphics;
    }
    this.prevHasPostGraphics = hasPostGraphics;
    this.postDropsRectPool.endFrame();

    // 4. Overhead FX: flying micro-critters, ambient pollen, parallax grass, weather
    this.overheadRectPool.beginFrame();
    if (this.prevHasOverheadGraphics) {
      this.overheadGraphics.clear();
      this.prevHasOverheadGraphics = false;
    }
    let hasOverheadGraphics = false;

    if (!inMine) {
      for (const c of sim.microCritters) {
        if (!c.active || c.kind === 'fish' || c.kind === 'cave_beetle') continue;
        if (c.kind === 'bird' && c.state === 'perched') continue;
        const sx = snap(c.x - camX);
        const sy = snap(c.y - c.z - camY);
        if (sx < -12 || sx > WORLD_WIDTH + 12 || sy < -12 || sy > WORLD_HEIGHT + 12) continue;

        if (c.kind === 'firefly') {
          const pulse = 0.45 + 0.55 * Math.abs(Math.sin(c.phase));
          this.overheadRectPool.place(sx - 2, sy - 2, 5, 5, 0xe8ff78, pulse * 0.45);
          this.overheadRectPool.place(sx, sy, 2, 2, 0xfffcd4, Math.min(1, pulse + 0.25));
        } else if (c.kind === 'bee') {
          const wing = Math.sin(c.phase * 2.5) > 0 ? 1 : 0;
          this.overheadRectPool.place(sx - 1, sy, 3, 2, 0x241812);
          this.overheadRectPool.place(sx, sy, 1, 2, 0xffd43b);
          this.overheadRectPool.place(sx, sy - 1 - wing, 2, 1, 0xf2fcff);
        } else if (c.kind === 'butterfly') {
          const wingSpan = Math.sin(c.phase * 2.2) > 0 ? 2 : 1;
          const col = hexToNumber(c.color);
          this.overheadRectPool.place(sx, sy - 1, 1, 2, 0x2b1b10);
          this.overheadRectPool.place(sx - wingSpan, sy - 1, wingSpan, 2, col);
          this.overheadRectPool.place(sx + 1, sy - 1, wingSpan, 2, col);
        } else {
          // Flying bird
          this.overheadRectPool.place(sx - 2, snap(c.y - camY) + 1, 4, 2, 0x101610, 0.22);
          const flap = Math.sin(c.phase * 2.5) > 0 ? -2 : 1;
          const col = hexToNumber(c.color);
          this.overheadRectPool.place(sx - 2, sy - 2, 4, 2, col);
          this.overheadRectPool.place(sx - 3, sy - 2 + flap, 2, 2, col);
          this.overheadRectPool.place(sx + 1, sy - 2 + flap, 2, 2, col);
        }
      }
    } else {
      for (const c of sim.microCritters) {
        if (!c.active || c.kind !== 'cave_beetle') continue;
        const sx = snap(c.x - camX);
        const sy = snap(c.y - c.z - camY);
        if (sx < -12 || sx > WORLD_WIDTH + 12 || sy < -12 || sy > WORLD_HEIGHT + 12) continue;
        const scurry = Math.sin(c.phase * 2.4) > 0 ? 1 : 0;
        this.overheadRectPool.place(sx - 2, sy - 1, 4, 3, 0x18242b);
        this.overheadRectPool.place(sx - 1, sy - 1, 2, 2, 0x384e5c);
        this.overheadRectPool.place(sx, sy, 1, 1, hexToNumber(c.color));
        this.overheadRectPool.place(sx - 2, sy + scurry, 1, 1, 0x18242b);
        this.overheadRectPool.place(sx + 2, sy + (1 - scurry), 1, 1, 0x18242b);
      }
    }

    const ptx = Math.floor(sim.player.x / TILE_SIZE);
    const pty = Math.floor(sim.player.y / TILE_SIZE);
    if (
      this.cachedPlayerBiomeSeed !== sim.worldSeed ||
      this.cachedPlayerBiomeTx !== ptx ||
      this.cachedPlayerBiomeTy !== pty
    ) {
      this.cachedPlayerBiomeSeed = sim.worldSeed;
      this.cachedPlayerBiomeTx = ptx;
      this.cachedPlayerBiomeTy = pty;
      this.cachedPlayerBiome = getBiomeAt(ptx, pty, sim.worldSeed);
    }
    const pBiome = this.cachedPlayerBiome;
    const playerPalette = BIOME_PALETTES[pBiome];

    // Ambient Pollen, Fireflies, or Subterranean Motes
    const ambientColor = hexToNumber(playerPalette.ambientParticle);
    for (const pol of sim.ambientPollen) {
      const px = snap(pol.x);
      const py = snap(pol.y);
      if (inMine) {
        const pulse = 0.25 + 0.45 * Math.abs(Math.sin(sim.time * 2.2 + pol.phase));
        this.overheadRectPool.place(px, py, 1, 1, 0x89d4ff, pulse);
      } else if (nightGlow > 0.35) {
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(sim.time * 3.5 + pol.phase));
        this.overheadRectPool.place(px, py, 2, 2, 0xe8ff85, nightGlow * pulse);
      } else {
        this.overheadRectPool.place(px, py, pol.size, pol.size, ambientColor, 0.55);
      }
    }

    // Foreground 1.16x Parallax Grass + Weather Overlay (surface only)
    if (!inMine) {
      const span = 64;
      const pxOffset = camX * 1.16;
      const pyShift = Math.sin(camY * 0.025) * 2;
      const firstSlot = Math.floor((pxOffset - 32) / span);
      const windAmp = sim.weather === 'breeze' || sim.weather === 'rain' ? 1.85 : 1;
      const bladeBase = hexToNumber(playerPalette.bladeBase);
      const bladeMid = hexToNumber(playerPalette.bladeMid);
      const bladeTip = hexToNumber(playerPalette.bladeTip);

      for (let s = firstSlot; s <= firstSlot + Math.ceil(WORLD_WIDTH / span) + 2; s++) {
        const r = hash2D(s * 37, 91);
        if (r < 0.25) continue;
        const fx = snap(s * span - pxOffset);
        const fy = snap(WORLD_HEIGHT + pyShift);
        const sway = snap(Math.sin(sim.time * (windAmp > 1.3 ? 3.4 : 1.9) + s) * 1.8 * windAmp);

        this.overheadRectPool.place(fx - 4, fy - 11, 3, 12, bladeBase);
        this.overheadRectPool.place(fx + 2, fy - 9, 3, 10, bladeBase);
        this.overheadRectPool.place(fx - 3 + sway, fy - 14, 2, 7, bladeMid);
        this.overheadRectPool.place(fx + 3 + sway, fy - 12, 2, 6, bladeMid);
        this.overheadRectPool.place(fx - 3 + sway, fy - 15, 2, 3, bladeTip);
      }

      // Weather Overlay
      if (sim.weather === 'breeze') {
        const leafColors =
          pBiome === 'autumn_maple'
            ? [0xe65b2c, 0xf59c36, 0xc43b24]
            : pBiome === 'frost_pine'
              ? [0xe8f8ff, 0xb8e8ff, 0xffffff]
              : pBiome === 'red_canyon'
                ? [0xe8a668, 0xd47c44, 0xf2cf88]
                : [0x78c958, 0xe3a84f, 0xc96f4b];
        const w = pBiome === 'frost_pine' ? 1 : 2;
        for (let i = 0; i < 18; i++) {
          const seedX = (i * 97 + 13) % (WORLD_WIDTH + 40);
          const seedY = (i * 67 + 29) % WORLD_HEIGHT;
          const x = ((seedX + sim.time * (38 + (i % 3) * 10)) % (WORLD_WIDTH + 40)) - 20;
          const y = (seedY + sim.time * (14 + (i % 2) * 5) + Math.sin(sim.time * 3.2 + i) * 6) % WORLD_HEIGHT;
          this.overheadRectPool.place(snap(x), snap(y), w, 1, leafColors[i % leafColors.length]);
        }
      } else if (sim.weather === 'rain') {
        if (pBiome === 'frost_pine') {
          this.overheadRectPool.place(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0xdaf0fc, 0.1);
          for (let i = 0; i < 52; i++) {
            const seedX = (i * 83 + 17) % (WORLD_WIDTH + 40);
            const seedY = (i * 59 + 31) % WORLD_HEIGHT;
            const x = (seedX + Math.sin(sim.time * 1.8 + i) * 12 + sim.time * 18) % WORLD_WIDTH;
            const y = (seedY + sim.time * (42 + (i % 3) * 14)) % WORLD_HEIGHT;
            const sz = i % 4 === 0 ? 2 : 1;
            this.overheadRectPool.place(snap(x), snap(y), sz, sz, i % 3 === 0 ? 0xffffff : 0xcceeff);
          }
        } else {
          this.overheadRectPool.place(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0x1a304a, 0.14);
          for (let i = 0; i < 64; i++) {
            const seedX = ((i * 83 + 17) % (WORLD_WIDTH + 60)) - 20;
            const seedY = (i * 59 + 31) % WORLD_HEIGHT;
            const x = ((seedX - ((sim.time * 135) % (WORLD_WIDTH + 60)) + WORLD_WIDTH + 60) % (WORLD_WIDTH + 60)) - 20;
            const y = ((seedY + sim.time * 265) % (WORLD_HEIGHT + 16)) - 8;
            const rx = snap(x);
            const ry = snap(y);
            this.overheadRectPool.place(rx, ry, 1, 2, 0xbae0ff, 0.52);
            this.overheadRectPool.place(rx - 1, ry + 2, 1, 2, 0xbae0ff, 0.52);
            this.overheadRectPool.place(rx - 2, ry + 4, 1, 3, 0xbae0ff, 0.52);
          }

          for (let i = 0; i < 16; i++) {
            const phase = (sim.time * 4 + i * 0.37) % 1;
            if (phase < 0.35) {
              const sx = (i * 97 + Math.floor(sim.time * 2) * 41) % WORLD_WIDTH;
              const sy = (i * 61 + Math.floor(sim.time * 2) * 29) % WORLD_HEIGHT;
              this.overheadRectPool.place(sx, sy, 2, 1, 0xd2f0ff, 0.45);
            }
          }
        }
      } else if (sim.weather === 'mist') {
        for (let i = 0; i < 6; i++) {
          const bandX =
            snap(
              (((i * 110 - sim.time * (9 + (i % 3) * 3)) % (WORLD_WIDTH + 160)) + WORLD_WIDTH + 160) %
                (WORLD_WIDTH + 160) -
                100,
            );
          const bandY = 18 + i * 42;
          const col = i % 2 === 0 ? 0xdceeeb : 0xcde4e2;
          const alpha = i % 2 === 0 ? 0.12 : 0.09;
          this.overheadRectPool.place(bandX, bandY, 130, 20, col, alpha);
          this.overheadRectPool.place(bandX + 18, bandY - 5, 90, 8, col, alpha);
        }
      }
    }

    if (this.overheadGraphics.visible !== hasOverheadGraphics) {
      this.overheadGraphics.visible = hasOverheadGraphics;
    }
    this.prevHasOverheadGraphics = hasOverheadGraphics;
    this.overheadRectPool.endFrame();
  }

  destroy(): void {
    this.groundRectPool.destroy();
    this.groundGraphics.destroy();
    this.groundContainer.destroy({ children: true });

    this.preDropsRectPool.destroy();
    this.preDropsGraphics.destroy();
    this.preDropsContainer.destroy({ children: true });

    this.postDropsRectPool.destroy();
    this.postDropsGraphics.destroy();
    this.postDropsContainer.destroy({ children: true });

    this.overheadRectPool.destroy();
    this.overheadGraphics.destroy();
    this.overheadFxContainer.destroy({ children: true });
  }
}
