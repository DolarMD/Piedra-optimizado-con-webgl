import { Application, Container, TextureStyle, Ticker } from 'pixi.js';
import { RENDER_SCALE, computeRenderCamera, getSkyTintOverlay, renderSimulation } from '../renderer';
import type { GameSimulation } from '../simulation';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../world';
import { PixiEntityLayer } from './entityLayer';
import { PixiFxAndWeatherLayer } from './fxAndWeatherLayer';
import { PixiLightingLayer } from './lightingLayer';
import { PixiOverlayLayer } from './overlayLayer';
import { PixiTerrainLayer } from './terrainLayer';
import { PixiTextureAtlas } from './textureAtlas';

export type RenderBackendKind = 'initializing' | 'webgl' | 'canvas2d';

export interface PixiGameLayers {
  worldRoot: Container;
  terrainLayer: Container;
  groundLayer: Container;
  entityLayer: Container;
  fxLayer: Container;
  overheadLayer: Container;
  lightingLayer: Container;
  overlayLayer: Container;
}

export interface PixiGameRendererOptions {
  canvas: HTMLCanvasElement;
  renderScale?: number;
  onReady?: () => void;
}

export class PixiGameRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly layers: PixiGameLayers;

  private app: Application | null = null;
  private backend: RenderBackendKind = 'initializing';
  private renderScale: number;
  private destroyed = false;
  private contextLost = false;
  private onReady?: () => void;

  private terrainLayerRenderer: PixiTerrainLayer;
  private atlas: PixiTextureAtlas;
  private entityLayerRenderer: PixiEntityLayer;
  private fxAndWeatherRenderer: PixiFxAndWeatherLayer;
  private lightingLayerRenderer: PixiLightingLayer;
  private overlayLayerRenderer: PixiOverlayLayer;

  // Fallback 2D context used only if WebGL initialization fails completely
  private fallbackCtx: CanvasRenderingContext2D | null = null;

  private readonly handleContextLost = (event: Event) => {
    event.preventDefault();
    this.contextLost = true;
  };

  private readonly handleContextRestored = () => {
    this.contextLost = false;
    this.onReady?.();
  };

  constructor(options: PixiGameRendererOptions) {
    this.canvas = options.canvas;
    this.renderScale = Math.max(1, Math.round(options.renderScale ?? RENDER_SCALE));
    this.onReady = options.onReady;

    const worldRoot = new Container({ label: 'worldRoot' });
    const terrainLayer = new Container({ label: 'terrainLayer' });
    const groundLayer = new Container({ label: 'groundLayer' });
    const entityLayer = new Container({ label: 'entityLayer', sortableChildren: true });
    const fxLayer = new Container({ label: 'fxLayer' });
    const overheadLayer = new Container({ label: 'overheadLayer' });
    const lightingLayer = new Container({ label: 'lightingLayer' });
    const overlayLayer = new Container({ label: 'overlayLayer' });

    worldRoot.addChild(terrainLayer, groundLayer, entityLayer, fxLayer, overheadLayer);

    this.layers = {
      worldRoot,
      terrainLayer,
      groundLayer,
      entityLayer,
      fxLayer,
      overheadLayer,
      lightingLayer,
      overlayLayer,
    };

    this.terrainLayerRenderer = new PixiTerrainLayer(terrainLayer);
    this.atlas = new PixiTextureAtlas();
    this.entityLayerRenderer = new PixiEntityLayer(
      entityLayer,
      fxLayer,
      overheadLayer,
      this.atlas,
      this.renderScale,
    );
    this.fxAndWeatherRenderer = new PixiFxAndWeatherLayer(
      groundLayer,
      fxLayer,
      overheadLayer,
    );
    this.lightingLayerRenderer = new PixiLightingLayer(lightingLayer);
    this.overlayLayerRenderer = new PixiOverlayLayer(overlayLayer, this.atlas, this.renderScale);
  }

  getBackend(): RenderBackendKind {
    return this.backend;
  }

  getRenderScale(): number {
    return this.renderScale;
  }

  isReady(): boolean {
    return this.backend !== 'initializing' && !this.destroyed;
  }

  async init(): Promise<RenderBackendKind> {
    if (this.destroyed) return this.backend;

    TextureStyle.defaultOptions.scaleMode = 'nearest';

    this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    try {
      const app = new Application();
      await app.init({
        canvas: this.canvas,
        width: WORLD_WIDTH,
        height: WORLD_HEIGHT,
        resolution: this.renderScale,
        autoDensity: false,
        antialias: false,
        roundPixels: false,
        backgroundColor: 0x1e2d24,
        preference: 'webgl',
        powerPreference: 'high-performance',
        autoStart: false,
      });

      if (this.destroyed) {
        app.destroy(false, { children: true });
        return this.backend;
      }

      this.app = app;

      // Eliminate PixiJS v8's duplicate background requestAnimationFrame loops
      app.ticker.autoStart = false;
      app.ticker.stop();
      Ticker.shared.autoStart = false;
      Ticker.shared.stop();
      Ticker.system.autoStart = false;
      Ticker.system.stop();

      app.stage.addChild(
        this.layers.worldRoot,
        this.layers.lightingLayer,
        this.layers.overlayLayer,
      );

      this.backend = 'webgl';
      this.onReady?.();
      return this.backend;
    } catch {
      if (this.destroyed) return this.backend;
      this.canvas.width = WORLD_WIDTH * this.renderScale;
      this.canvas.height = WORLD_HEIGHT * this.renderScale;
      this.fallbackCtx =
        this.canvas.getContext('2d', { alpha: false }) ?? this.canvas.getContext('2d');
      this.backend = 'canvas2d';
      this.onReady?.();
      return this.backend;
    }
  }

  setRenderScale(nextScale: number): void {
    const clamped = Math.max(1, Math.round(nextScale));
    if (clamped === this.renderScale || this.destroyed) return;
    this.renderScale = clamped;

    if (this.backend === 'webgl' && this.app) {
      this.app.renderer.resize(WORLD_WIDTH, WORLD_HEIGHT, clamped);
      this.onReady?.();
    } else if (this.backend === 'canvas2d') {
      this.canvas.width = WORLD_WIDTH * clamped;
      this.canvas.height = WORLD_HEIGHT * clamped;
      this.fallbackCtx =
        this.canvas.getContext('2d', { alpha: false }) ?? this.canvas.getContext('2d');
      this.onReady?.();
    }
  }

  renderFrame(
    sim: GameSimulation,
    showPrompts: boolean,
    hoverTile?: { tx: number; ty: number } | null,
    touchSmart = false,
  ): boolean {
    if (this.destroyed || this.backend === 'initializing' || this.contextLost) {
      return false;
    }

    if (this.backend === 'webgl' && this.app) {
      const { rawCamX, rawCamY, camX, camY } = computeRenderCamera(sim, this.renderScale);
      const inMine = sim.activeZone === 'mine';
      const visualDayProgress = sim.sleepTransitionTimer > 1.05 ? 0.85 : sim.dayProgress;
      const nightGlow = inMine ? 1 : getSkyTintOverlay(visualDayProgress).nightGlow;

      const { staticGeneration, dynamicGeneration } = this.atlas.beginFrame();
      const atlasGen = staticGeneration * 65536 + dynamicGeneration;

      this.terrainLayerRenderer.update(sim, camX, camY, this.renderScale, this.app.renderer);
      this.entityLayerRenderer.update(
        sim,
        rawCamX,
        rawCamY,
        camX,
        camY,
        this.renderScale,
        nightGlow,
        atlasGen,
      );
      const entityVis = this.entityLayerRenderer.getFrameVisibility();
      this.fxAndWeatherRenderer.update(sim, camX, camY, this.renderScale, nightGlow);
      this.lightingLayerRenderer.update(
        this.app.renderer,
        sim,
        camX,
        camY,
        this.renderScale,
        entityVis,
      );
      this.overlayLayerRenderer.update(
        sim,
        camX,
        camY,
        this.renderScale,
        showPrompts,
        hoverTile,
        touchSmart,
      );
      this.atlas.flushDirtyPages(this.app.renderer);
      this.app.render();
      return true;
    }

    if (this.backend === 'canvas2d' && this.fallbackCtx) {
      renderSimulation(this.fallbackCtx, sim, showPrompts, hoverTile, touchSmart);
      return true;
    }

    return false;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost, false);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.overlayLayerRenderer.destroy();
    this.fxAndWeatherRenderer.destroy();
    this.lightingLayerRenderer.destroy();
    this.terrainLayerRenderer.destroy();
    this.entityLayerRenderer.destroy();
    this.atlas.destroy();

    this.fallbackCtx = null;

    if (this.app) {
      this.app.destroy(false, { children: true });
      this.app = null;
    }
  }
}
