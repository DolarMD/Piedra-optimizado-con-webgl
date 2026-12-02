import { CanvasSource, Rectangle, Texture, type Renderer } from 'pixi.js';

export const ATLAS_PAGE_SIZE = 1024;
const PADDING = 1;
const MAX_DIRTY_RECTS = 12;

interface DirtyRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface AtlasPage {
  size: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  source: CanvasSource;
  cursorX: number;
  cursorY: number;
  shelfH: number;
  dirty: boolean;
  dirtyFull: boolean;
  dirtyRects: DirtyRect[];
}

function createPage(size = ATLAS_PAGE_SIZE): AtlasPage {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const source = new CanvasSource({
    resource: canvas,
    scaleMode: 'nearest',
    resolution: 1,
    antialias: false,
  });
  return {
    size,
    canvas,
    ctx,
    source,
    cursorX: 0,
    cursorY: 0,
    shelfH: 0,
    dirty: false,
    dirtyFull: false,
    dirtyRects: [],
  };
}

function markPageDirtyRect(page: AtlasPage, x: number, y: number, w: number, h: number): void {
  page.dirty = true;
  if (page.dirtyFull) return;
  if (x === 0 && y === 0 && w >= page.size && h >= page.size) {
    page.dirtyFull = true;
    page.dirtyRects.length = 0;
    return;
  }
  const rx = Math.max(0, Math.floor(x));
  const ry = Math.max(0, Math.floor(y));
  const rw = Math.min(page.size - rx, Math.ceil(x + w) - rx);
  const rh = Math.min(page.size - ry, Math.ceil(y + h) - ry);
  if (rw <= 0 || rh <= 0) return;

  if (page.dirtyRects.length >= MAX_DIRTY_RECTS) {
    // Coalesce into bounding box if too many small rects
    let minX = rx;
    let minY = ry;
    let maxX = rx + rw;
    let maxY = ry + rh;
    for (let i = 0; i < page.dirtyRects.length; i++) {
      const r = page.dirtyRects[i];
      if (r.x < minX) minX = r.x;
      if (r.y < minY) minY = r.y;
      if (r.x + r.w > maxX) maxX = r.x + r.w;
      if (r.y + r.h > maxY) maxY = r.y + r.h;
    }
    const bw = maxX - minX;
    const bh = maxY - minY;
    if (bw * bh > page.size * page.size * 0.5) {
      page.dirtyFull = true;
      page.dirtyRects.length = 0;
    } else {
      page.dirtyRects.length = 1;
      page.dirtyRects[0] = { x: minX, y: minY, w: bw, h: bh };
    }
    return;
  }
  page.dirtyRects.push({ x: rx, y: ry, w: rw, h: rh });
}

function flushAtlasPage(page: AtlasPage, renderer?: Renderer): void {
  if (!page.dirty) return;

  if (!page.dirtyFull && page.dirtyRects.length > 0 && renderer) {
    const glRenderer = renderer as unknown as {
      uid?: number;
      gl?: WebGLRenderingContext | WebGL2RenderingContext;
      context?: { webGLVersion?: number };
      texture?: {
        _activateLocation?: (location: number) => void;
        bindSource?: (source: CanvasSource, location?: number) => void;
        _premultiplyAlpha?: boolean;
      };
    };
    const gpuData =
      glRenderer.uid !== undefined
        ? (
            page.source as unknown as {
              _gpuData?: Record<number, { texture?: WebGLTexture | null; target?: number }>;
            }
          )._gpuData?.[glRenderer.uid]
        : undefined;
    const gl = glRenderer.gl as WebGL2RenderingContext | undefined;
    const isWebGL2 =
      glRenderer.context?.webGLVersion === 2 &&
      gl &&
      typeof WebGL2RenderingContext !== 'undefined' &&
      gl instanceof WebGL2RenderingContext;

    if (
      isWebGL2 &&
      gpuData?.texture &&
      glRenderer.texture?._activateLocation &&
      glRenderer.texture?.bindSource
    ) {
      glRenderer.texture._activateLocation(0);
      glRenderer.texture.bindSource(page.source, 0);
      if (glRenderer.texture._premultiplyAlpha !== true) {
        glRenderer.texture._premultiplyAlpha = true;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
      }
      const target = gpuData.target ?? gl.TEXTURE_2D;
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, page.size);
      for (let i = 0; i < page.dirtyRects.length; i++) {
        const r = page.dirtyRects[i];
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, r.x);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, r.y);
        gl.texSubImage2D(target, 0, r.x, r.y, r.w, r.h, gl.RGBA, gl.UNSIGNED_BYTE, page.canvas);
      }
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);

      page.dirty = false;
      page.dirtyFull = false;
      page.dirtyRects.length = 0;
      return;
    }
  }

  page.source.update();
  page.dirty = false;
  page.dirtyFull = false;
  page.dirtyRects.length = 0;
}

export class PackedAtlasPool {
  private readonly pages: AtlasPage[] = [];
  private readonly textures: Texture[] = [];
  private readonly overflowTextures = new Set<Texture>();
  private readonly maxPages: number;
  private readonly pageSize: number;
  private scratchCanvas: HTMLCanvasElement | null = null;
  private scratchCtx: CanvasRenderingContext2D | null = null;
  private generation = 0;
  private needsResetOnNextFrame = false;

  constructor(maxPages = 6, pageSize = ATLAS_PAGE_SIZE) {
    this.maxPages = maxPages;
    this.pageSize = pageSize;
  }

  get currentGeneration(): number {
    return this.generation;
  }

  get shouldResetNextFrame(): boolean {
    return this.needsResetOnNextFrame;
  }

  markNeedsReset(): void {
    this.needsResetOnNextFrame = true;
  }

  private getScratch(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    if (!this.scratchCanvas) {
      this.scratchCanvas = document.createElement('canvas');
      this.scratchCanvas.width = Math.max(128, w);
      this.scratchCanvas.height = Math.max(128, h);
      this.scratchCtx = this.scratchCanvas.getContext('2d')!;
      this.scratchCtx.imageSmoothingEnabled = false;
    } else if (this.scratchCanvas.width < w || this.scratchCanvas.height < h) {
      this.scratchCanvas.width = Math.max(this.scratchCanvas.width, w);
      this.scratchCanvas.height = Math.max(this.scratchCanvas.height, h);
      this.scratchCtx = this.scratchCanvas.getContext('2d')!;
      this.scratchCtx.imageSmoothingEnabled = false;
    }
    const ctx = this.scratchCtx!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    return { canvas: this.scratchCanvas, ctx };
  }

  private allocateSlot(w: number, h: number): { page: AtlasPage; x: number; y: number } | null {
    const allocW = w + PADDING;
    const allocH = h + PADDING;
    if (allocW > this.pageSize || allocH > this.pageSize) return null;

    let page = this.pages[this.pages.length - 1];
    if (!page) {
      page = createPage(this.pageSize);
      this.pages.push(page);
    }

    if (page.cursorX + allocW > this.pageSize) {
      page.cursorX = 0;
      page.cursorY += page.shelfH;
      page.shelfH = 0;
    }

    if (page.cursorY + allocH > this.pageSize) {
      if (this.pages.length >= this.maxPages) {
        this.needsResetOnNextFrame = true;
        return null;
      }
      page = createPage(this.pageSize);
      this.pages.push(page);
    }

    const x = page.cursorX;
    const y = page.cursorY;
    page.cursorX += allocW;
    if (allocH > page.shelfH) {
      page.shelfH = allocH;
    }
    return { page, x, y };
  }

  bake(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Texture {
    const slot = this.allocateSlot(w, h);
    if (slot) {
      const { canvas: scratch, ctx } = this.getScratch(w, h);
      ctx.save();
      draw(ctx);
      ctx.restore();
      slot.page.ctx.clearRect(slot.x, slot.y, w + PADDING, h + PADDING);
      slot.page.ctx.drawImage(scratch, 0, 0, w, h, slot.x, slot.y, w, h);
      markPageDirtyRect(slot.page, slot.x, slot.y, w + PADDING, h + PADDING);
      const tex = new Texture({
        source: slot.page.source,
        frame: new Rectangle(slot.x, slot.y, w, h),
      });
      this.textures.push(tex);
      return tex;
    }

    // Fallback standalone canvas only if sprite exceeds page or pool exhausted mid-frame
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      draw(ctx);
    }
    const source = new CanvasSource({
      resource: canvas,
      scaleMode: 'nearest',
      resolution: 1,
      antialias: false,
    });
    const tex = new Texture({ source });
    this.overflowTextures.add(tex);
    return tex;
  }

  blitCanvas(srcCanvas: HTMLCanvasElement): Texture {
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const slot = this.allocateSlot(w, h);
    if (slot) {
      slot.page.ctx.clearRect(slot.x, slot.y, w + PADDING, h + PADDING);
      slot.page.ctx.drawImage(srcCanvas, 0, 0, w, h, slot.x, slot.y, w, h);
      markPageDirtyRect(slot.page, slot.x, slot.y, w + PADDING, h + PADDING);
      const tex = new Texture({
        source: slot.page.source,
        frame: new Rectangle(slot.x, slot.y, w, h),
      });
      this.textures.push(tex);
      return tex;
    }

    const source = new CanvasSource({
      resource: srcCanvas,
      scaleMode: 'nearest',
      resolution: 1,
      antialias: false,
    });
    const tex = new Texture({ source });
    this.overflowTextures.add(tex);
    return tex;
  }

  flushDirtyPages(renderer?: Renderer): void {
    for (let i = 0; i < this.pages.length; i++) {
      flushAtlasPage(this.pages[i], renderer);
    }
  }

  resetPool(): void {
    for (let i = 0; i < this.textures.length; i++) {
      this.textures[i].destroy(false);
    }
    this.textures.length = 0;
    for (const tex of this.overflowTextures) {
      tex.destroy(true);
    }
    this.overflowTextures.clear();
    for (let i = 0; i < this.pages.length; i++) {
      const page = this.pages[i];
      page.cursorX = 0;
      page.cursorY = 0;
      page.shelfH = 0;
      page.ctx.clearRect(0, 0, page.size, page.size);
      markPageDirtyRect(page, 0, 0, page.size, page.size);
    }
    this.needsResetOnNextFrame = false;
    this.generation++;
  }

  destroy(): void {
    for (let i = 0; i < this.textures.length; i++) {
      this.textures[i].destroy(false);
    }
    this.textures.length = 0;
    for (const tex of this.overflowTextures) {
      tex.destroy(true);
    }
    this.overflowTextures.clear();
    for (let i = 0; i < this.pages.length; i++) {
      this.pages[i].source.destroy();
    }
    this.pages.length = 0;
    this.scratchCanvas = null;
    this.scratchCtx = null;
  }
}

export interface FixedSlotEntry {
  pageIndex: number;
  slotIndex: number;
  texture: Texture;
}

export class FixedSlotChunkAtlas {
  readonly slotStride: number;
  readonly cols: number;
  readonly slotsPerPage: number;
  private readonly pages: AtlasPage[] = [];
  private readonly freeSlots: Array<{ pageIndex: number; slotIndex: number; texture: Texture }> = [];
  private readonly allTextures: Texture[] = [];
  private readonly scratchCanvas: HTMLCanvasElement;
  private readonly scratchCtx: CanvasRenderingContext2D;

  constructor(
    private readonly chunkPx: number,
    private readonly maxPages = 3,
    private readonly pageSize = ATLAS_PAGE_SIZE,
  ) {
    this.slotStride = chunkPx + PADDING * 2;
    this.cols = Math.floor(this.pageSize / this.slotStride);
    this.slotsPerPage = this.cols * this.cols;

    this.scratchCanvas = document.createElement('canvas');
    this.scratchCanvas.width = chunkPx;
    this.scratchCanvas.height = chunkPx;
    this.scratchCtx = this.scratchCanvas.getContext('2d')!;
    this.scratchCtx.imageSmoothingEnabled = false;
  }

  private allocatePage(): number {
    const pageIndex = this.pages.length;
    const page = createPage(this.pageSize);
    this.pages.push(page);
    // Push slots in reverse order so pop() gives lowest indices first
    for (let s = this.slotsPerPage - 1; s >= 0; s--) {
      const col = s % this.cols;
      const row = Math.floor(s / this.cols);
      const x = col * this.slotStride + PADDING;
      const y = row * this.slotStride + PADDING;
      const texture = new Texture({
        source: page.source,
        frame: new Rectangle(x, y, this.chunkPx, this.chunkPx),
      });
      this.allTextures.push(texture);
      this.freeSlots.push({ pageIndex, slotIndex: s, texture });
    }
    return pageIndex;
  }

  bakeChunk(draw: (ctx: CanvasRenderingContext2D) => void): FixedSlotEntry | null {
    if (this.freeSlots.length === 0) {
      if (this.pages.length >= this.maxPages) return null;
      this.allocatePage();
    }
    const slot = this.freeSlots.pop()!;
    const page = this.pages[slot.pageIndex];
    const col = slot.slotIndex % this.cols;
    const row = Math.floor(slot.slotIndex / this.cols);
    const x = col * this.slotStride + PADDING;
    const y = row * this.slotStride + PADDING;

    this.scratchCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.scratchCtx.globalAlpha = 1;
    this.scratchCtx.globalCompositeOperation = 'source-over';
    this.scratchCtx.clearRect(0, 0, this.chunkPx, this.chunkPx);
    draw(this.scratchCtx);

    page.ctx.clearRect(x - PADDING, y - PADDING, this.slotStride, this.slotStride);
    page.ctx.drawImage(this.scratchCanvas, 0, 0, this.chunkPx, this.chunkPx, x, y, this.chunkPx, this.chunkPx);
    markPageDirtyRect(page, x - PADDING, y - PADDING, this.slotStride, this.slotStride);
    return slot;
  }

  releaseSlot(entry: FixedSlotEntry): void {
    this.freeSlots.push(entry);
  }

  flushDirtyPages(renderer?: Renderer): void {
    for (let i = 0; i < this.pages.length; i++) {
      flushAtlasPage(this.pages[i], renderer);
    }
  }

  destroy(): void {
    for (let i = 0; i < this.allTextures.length; i++) {
      this.allTextures[i].destroy(false);
    }
    this.allTextures.length = 0;
    this.freeSlots.length = 0;
    for (let i = 0; i < this.pages.length; i++) {
      this.pages[i].source.destroy();
    }
    this.pages.length = 0;
  }
}
