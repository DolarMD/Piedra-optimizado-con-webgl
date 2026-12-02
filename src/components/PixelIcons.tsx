import { memo } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DROP_SPRITE_SIZE, getDropSpritePattern } from '../game/dropSprites';
import { type CharacterAppearance, normalizeCharacterAppearance } from '../game/profiles';
import type { EquipmentVisuals, ItemId, WeatherKind } from '../game/types';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

type IconPathLayer = { fill: string; d: string };
const DROP_ICON_PATHS_CACHE = new Map<ItemId, IconPathLayer[] | null>();
const ITEM_ICON_URI_CACHE = new Map<ItemId, string | null>();
const ICON_WARMUP_QUEUE: ItemId[] = [];
const ICON_WARMUP_ENQUEUED = new Set<ItemId>();
let iconWarmupScheduled = false;
let dropIconCanvas: HTMLCanvasElement | null = null;
let svgRasterCanvas: HTMLCanvasElement | null = null;

function rasterizeDropPatternDataUrl(id: ItemId): string | null {
  const pattern = getDropSpritePattern(id);
  if (!pattern || typeof document === 'undefined') return null;
  if (!dropIconCanvas) {
    dropIconCanvas = document.createElement('canvas');
    dropIconCanvas.width = DROP_SPRITE_SIZE;
    dropIconCanvas.height = DROP_SPRITE_SIZE;
  }
  const ctx = dropIconCanvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, DROP_SPRITE_SIZE, DROP_SPRITE_SIZE);
  for (let y = 0; y < pattern.rows.length; y++) {
    const row = pattern.rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.') {
        x++;
        continue;
      }
      const color = pattern.palette[ch];
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end++;
      }
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, end - x, 1);
      }
      x = end;
    }
  }
  return dropIconCanvas.toDataURL('image/png');
}

function upgradeSvgDataUrlToPng(id: ItemId, svgUri: string): void {
  if (typeof Image === 'undefined' || typeof document === 'undefined') return;
  const img = new Image();
  img.onload = () => {
    try {
      if (!svgRasterCanvas) {
        svgRasterCanvas = document.createElement('canvas');
        svgRasterCanvas.width = 48;
        svgRasterCanvas.height = 48;
      }
      const ctx = svgRasterCanvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, 48, 48);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, 48, 48);
      const pngUri = svgRasterCanvas.toDataURL('image/png');
      if (pngUri) {
        ITEM_ICON_URI_CACHE.set(id, pngUri);
      }
    } catch {
      // Keep SVG data URI if canvas export fails
    }
  };
  img.src = svgUri;
}

function cacheItemIconUriNow(id: ItemId): void {
  if (ITEM_ICON_URI_CACHE.has(id) || typeof document === 'undefined') return;
  const markup = renderToStaticMarkup(<RawItemIconSvg id={id} />);
  if (!markup) {
    ITEM_ICON_URI_CACHE.set(id, null);
    return;
  }

  // Drop-pattern sprites can be rasterized directly to a crisp 16x16 PNG
  if (markup.includes(`viewBox="0 0 ${DROP_SPRITE_SIZE} ${DROP_SPRITE_SIZE}"`)) {
    const pngUri = rasterizeDropPatternDataUrl(id);
    if (pngUri) {
      ITEM_ICON_URI_CACHE.set(id, pngUri);
      return;
    }
  }

  const normalized = markup.startsWith('<svg ')
    ? markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" ')
    : markup;
  const svgUri = `data:image/svg+xml;utf8,${encodeURIComponent(normalized)}`;
  ITEM_ICON_URI_CACHE.set(id, svgUri);
  upgradeSvgDataUrlToPng(id, svgUri);
}

function pumpIconWarmupQueue(deadline?: IdleDeadline): void {
  iconWarmupScheduled = false;
  let processed = 0;
  const maxBatch = deadline ? 3 : 2;
  while (
    ICON_WARMUP_QUEUE.length > 0 &&
    processed < maxBatch &&
    (!deadline || deadline.timeRemaining() >= 4 || processed === 0)
  ) {
    const nextId = ICON_WARMUP_QUEUE.shift()!;
    cacheItemIconUriNow(nextId);
    processed++;
  }
  if (ICON_WARMUP_QUEUE.length > 0) {
    scheduleIconWarmupPump();
  }
}

function scheduleIconWarmupPump(): void {
  if (iconWarmupScheduled || typeof window === 'undefined') return;
  iconWarmupScheduled = true;
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback((deadline) => pumpIconWarmupQueue(deadline), { timeout: 1200 });
  } else {
    window.setTimeout(() => pumpIconWarmupQueue(), 48);
  }
}

function enqueueItemIconCache(id: ItemId): void {
  if (typeof document === 'undefined' || ITEM_ICON_URI_CACHE.has(id) || ICON_WARMUP_ENQUEUED.has(id)) {
    return;
  }
  ICON_WARMUP_ENQUEUED.add(id);
  ICON_WARMUP_QUEUE.push(id);
  scheduleIconWarmupPump();
}

function getDropIconPaths(id: ItemId): IconPathLayer[] | null {
  if (DROP_ICON_PATHS_CACHE.has(id)) {
    return DROP_ICON_PATHS_CACHE.get(id) ?? null;
  }
  const pattern = getDropSpritePattern(id);
  if (!pattern) {
    DROP_ICON_PATHS_CACHE.set(id, null);
    return null;
  }
  const byColor = new Map<string, string[]>();
  for (let y = 0; y < pattern.rows.length; y++) {
    const row = pattern.rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.') {
        x++;
        continue;
      }
      const color = pattern.palette[ch];
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end++;
      }
      if (color) {
        const w = end - x;
        let parts = byColor.get(color);
        if (!parts) {
          parts = [];
          byColor.set(color, parts);
        }
        parts.push(`M${x} ${y}h${w}v1h-${w}z`);
      }
      x = end;
    }
  }
  const layers: IconPathLayer[] = [];
  for (const [fill, parts] of byColor.entries()) {
    layers.push({ fill, d: parts.join('') });
  }
  DROP_ICON_PATHS_CACHE.set(id, layers);
  return layers;
}

export function HeartIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M4 7H9L12 10L15 7H20V12L12 20L4 12V7Z"
        fill="#2b1b10"
      />
      <path
        d="M5 8H9L12 11L15 8H19V12L12 19L5 12V8Z"
        fill="#e84a5f"
      />
      <rect x="7" y="9" width="2" height="2" fill="#ffa3b1" />
    </svg>
  );
}

export function HungerIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M5 12C5 7 9 4 14 4C17 4 19 6 19 9C19 13 15 16 11 16L8 19L5 17L7 14C6 13.5 5 12.8 5 12Z" fill="#2b1b10" />
      <path d="M6 12C6 8 9.5 5 14 5C16.2 5 18 6.5 18 9C18 12.2 14.5 15 10.5 15L6 12Z" fill="#d97f3b" />
      <rect x="9" y="8" width="3" height="2" fill="#f7be79" />
      <rect x="5" y="16" width="3" height="3" fill="#f5ead0" />
    </svg>
  );
}

export function BackpackIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="8" y="3" width="8" height="4" fill="#2b1b10" />
      <rect x="9" y="4" width="6" height="2" fill="#c78d4a" />
      <rect x="4" y="6" width="16" height="15" rx="1" fill="#2b1b10" />
      <rect x="5" y="7" width="14" height="13" fill="#9c5e34" />
      <rect x="5" y="7" width="14" height="5" fill="#bd7946" />
      <rect x="7" y="13" width="10" height="6" fill="#734222" />
      <rect x="11" y="10" width="2" height="3" fill="#ffe570" />
    </svg>
  );
}

export function HandFistIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="6" y="7" width="12" height="11" fill="#2b1b10" />
      <rect x="7" y="8" width="10" height="9" fill="#f2c499" />
      <rect x="7" y="8" width="2" height="4" fill="#e0a979" />
      <rect x="10" y="8" width="2" height="4" fill="#e0a979" />
      <rect x="13" y="8" width="2" height="4" fill="#e0a979" />
      <rect x="5" y="11" width="4" height="4" fill="#f2c499" />
    </svg>
  );
}

function RawItemIconSvg({ id, className }: { id: ItemId; className?: string }) {
  switch (id) {
    case 'wood_axe':
    case 'stone_axe':
    case 'copper_axe':
    case 'iron_axe': {
      const head =
        id === 'iron_axe'
          ? '#cfe0f0'
          : id === 'copper_axe'
            ? '#d97c43'
            : id === 'stone_axe'
              ? '#b3bec9'
              : '#c9935b';
      const shine =
        id === 'iron_axe'
          ? '#f2f9ff'
          : id === 'copper_axe'
            ? '#ffb57a'
            : id === 'stone_axe'
              ? '#e6eef5'
              : '#ebd0a2';
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 17L16 6L18 8L7 19L5 17Z" fill="#2b1b10" />
          <path d="M6 17L15 8L17 9L8 18L6 17Z" fill="#8f5934" />
          <path d="M12 4H18V11L14 13L11 9L12 4Z" fill="#2b1b10" />
          <path d="M13 5H17V10L14 11L12 9L13 5Z" fill={head} />
          <rect x="15" y="5" width="2" height="5" fill={shine} />
        </svg>
      );
    }
    case 'wood_pick':
    case 'stone_pick':
    case 'copper_pick':
    case 'iron_pick': {
      const head =
        id === 'iron_pick'
          ? '#cde0f2'
          : id === 'copper_pick'
            ? '#d97c43'
            : id === 'stone_pick'
              ? '#9faab5'
              : '#bd854d';
      const shine =
        id === 'iron_pick'
          ? '#f2f9ff'
          : id === 'copper_pick'
            ? '#ffb57a'
            : id === 'stone_pick'
              ? '#e1ebf2'
              : '#e6c89a';
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 18L15 8L17 10L7 20L5 18Z" fill="#2b1b10" />
          <path d="M6 18L14 10L16 11L8 19L6 18Z" fill="#8f5934" />
          <path d="M6 5C11 4 16 6 20 12L18 14C15 10 12 8 7 8L6 5Z" fill="#2b1b10" />
          <path d="M7 6C11 5.5 15 7 18.5 11.5L17.5 12.5C14.5 9 11.5 7.5 7.5 7.5L7 6Z" fill={head} />
          <rect x="16" y="10" width="2" height="2" fill={shine} />
        </svg>
      );
    }
    case 'wood_sword':
    case 'stone_sword':
    case 'iron_sword': {
      const blade =
        id === 'iron_sword' ? '#cee2f5' : id === 'stone_sword' ? '#aebbc7' : '#cca168';
      const edge =
        id === 'iron_sword' ? '#ffffff' : id === 'stone_sword' ? '#edf5fc' : '#f2d9ad';
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M4 17L7 20L10 17L7 14L4 17Z" fill="#633c22" />
          <path d="M8 12L12 16L10 18L6 14L8 12Z" fill="#3d2514" />
          <path d="M10 11L18 3H21V6L13 14L10 11Z" fill="#2b1b10" />
          <path d="M11 11L18 4H20V6L13 13L11 11Z" fill={blade} />
          <path d="M12 11L19 4V5L13 12L12 11Z" fill={edge} />
        </svg>
      );
    }
    case 'scythe':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M17 4L20 7L8 19L5 16L17 4Z" fill="#8f5934" />
          <path d="M4 6C9 4 14 5 18 8L16 10C13 8 9 7 5 9L4 6Z" fill="#dce8f2" />
        </svg>
      );
    case 'wood_hammer':
    case 'stone_hammer': {
      const head = id === 'stone_hammer' ? '#9ba7b3' : '#b87d44';
      const shine = id === 'stone_hammer' ? '#d8e4ef' : '#e6b87c';
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 18L14 9L16 11L7 20L5 18Z" fill="#2b1b10" />
          <path d="M6 18L14 10L15 11L7 19L6 18Z" fill="#8f5934" />
          <path d="M9 5L14 3L20 9L18 14L9 5Z" fill="#2b1b10" />
          <path d="M10.5 5.5L14 4L19 9L17.5 12.5L10.5 5.5Z" fill={head} />
          <path d="M12 5L14 4.2L18.5 8.7L17.5 10L12 5Z" fill={shine} />
        </svg>
      );
    }
    case 'rope':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M7 6C4 6 4 11 7 12L15 12C18 12 18 7 15 6L7 6Z"
            fill="none"
            stroke="#2b1b10"
            strokeWidth="5"
          />
          <path
            d="M7 6C4 6 4 11 7 12L15 12C18 12 18 7 15 6L7 6Z"
            fill="none"
            stroke="#c48d4e"
            strokeWidth="3"
          />
          <path d="M7 11C4 11 4 16 7 17L14 17C17 17 17 12 14 12" fill="none" stroke="#2b1b10" strokeWidth="5" />
          <path d="M7 11C4 11 4 16 7 17L14 17C17 17 17 12 14 12" fill="none" stroke="#a66f37" strokeWidth="3" />
          <path d="M14 16L17 20" stroke="#2b1b10" strokeWidth="4" strokeLinecap="square" />
          <path d="M14 16L17 20" stroke="#e3b878" strokeWidth="2" strokeLinecap="square" />
        </svg>
      );
    case 'wood':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="7" width="16" height="10" fill="#2b1b10" />
          <rect x="5" y="8" width="14" height="8" fill="#8f5934" />
          <rect x="6" y="9" width="9" height="6" fill="#6e4122" />
          <rect x="14" y="9" width="4" height="6" fill="#e6c493" />
          <rect x="15" y="11" width="2" height="2" fill="#a86e44" />
        </svg>
      );
    case 'stone':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 10L9 6H16L20 11L18 18H7L5 10Z" fill="#2b1b10" />
          <path d="M6 10L9 7H15L19 11L17 17H8L6 10Z" fill="#8b96a1" />
          <rect x="8" y="8" width="6" height="4" fill="#c2ccd6" />
        </svg>
      );
    case 'fiber':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M7 18L5 8L9 14L12 5L14 14L19 7L17 18H7Z" fill="#4ca641" />
          <path d="M9 17L8 10L11 14L12 7L14 15L16 10L15 17H9Z" fill="#9be86b" />
        </svg>
      );
    case 'coal':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M6 9L10 5H16L19 11L16 18H8L5 14L6 9Z" fill="#17191c" />
          <path d="M7 10L10 7H15L17 11L15 16H9L7 13V10Z" fill="#32373d" />
          <rect x="9" y="9" width="3" height="2" fill="#5e6873" />
        </svg>
      );
    case 'copper_ore':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 10L9 6H16L20 11L18 18H7L5 10Z" fill="#2b1b10" />
          <path d="M6 10L9 7H15L19 11L17 17H8L6 10Z" fill="#78808a" />
          <rect x="8" y="9" width="4" height="4" fill="#d97538" />
          <rect x="13" y="12" width="4" height="3" fill="#eb8d4d" />
          <rect x="9" y="10" width="2" height="2" fill="#ffbf85" />
        </svg>
      );
    case 'iron_ore':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 10L9 6H16L20 11L18 18H7L5 10Z" fill="#2b1b10" />
          <path d="M6 10L9 7H15L19 11L17 17H8L6 10Z" fill="#6f7882" />
          <rect x="8" y="9" width="4" height="4" fill="#a2bad1" />
          <rect x="13" y="12" width="4" height="3" fill="#c7dcf0" />
          <rect x="9" y="10" width="2" height="2" fill="#edf6ff" />
        </svg>
      );
    case 'copper_ingot':
    case 'iron_ingot': {
      const base = id === 'copper_ingot' ? '#c9652b' : '#9bb3cc';
      const top = id === 'copper_ingot' ? '#f29a5e' : '#d7e7f7';
      const side = id === 'copper_ingot' ? '#8f4116' : '#657a91';
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M4 13L8 7H19L20 12L16 17H5L4 13Z" fill="#2b1b10" />
          <path d="M5 13L8 8H18L15 13H5Z" fill={top} />
          <path d="M5 13H15L16 16H6L5 13Z" fill={base} />
          <path d="M15 13L18 8L19 12L16 16L15 13Z" fill={side} />
        </svg>
      );
    }
    case 'crystal':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3L17 9L15 19H9L7 9L12 3Z" fill="#184759" />
          <path d="M12 4L16 9L14 18H10L8 9L12 4Z" fill="#2ebcd9" />
          <path d="M12 4L14 9L13 18H10L9 9L12 4Z" fill="#7af5ff" />
          <rect x="11" y="6" width="2" height="5" fill="#e0ffff" />
        </svg>
      );
    case 'slime_gel':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M6 14C6 9 9 6 12 6C15 6 18 9 18 14C18 17 16 19 12 19C8 19 6 17 6 14Z" fill="#2b593f" />
          <path d="M7 14C7 10 9.5 7 12 7C14.5 7 17 10 17 14C17 16.5 15 18 12 18C9 18 7 16.5 7 14Z" fill="#6ce883" />
          <rect x="9" y="9" width="3" height="3" fill="#c7ffcf" />
        </svg>
      );
    case 'berry':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="10" y="4" width="4" height="3" fill="#4ca641" />
          <circle cx="9" cy="13" r="4" fill="#d93b55" />
          <circle cx="15" cy="14" r="4" fill="#c22943" />
          <circle cx="12" cy="9" r="3.5" fill="#eb526b" />
          <rect x="10" y="8" width="2" height="2" fill="#ffb8c4" />
        </svg>
      );
    case 'apple':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="11" y="4" width="2" height="3" fill="#6e4326" />
          <rect x="13" y="4" width="4" height="2" fill="#63bd50" />
          <path d="M6 9C6 7 8 6 10 7H14C16 6 18 7 18 9V15C18 18 15 20 12 19C9 20 6 18 6 15V9Z" fill="#2b1b10" />
          <path d="M7 9C7 8 9 7 10.5 8H13.5C15 7 17 8 17 9V15C17 17.5 14.5 19 12 18C9.5 19 7 17.5 7 15V9Z" fill="#e64545" />
          <rect x="9" y="9" width="2" height="3" fill="#ffa8a8" />
        </svg>
      );
    case 'raw_meat':
    case 'cooked_meat': {
      const main = id === 'cooked_meat' ? '#9e532b' : '#d95763';
      const inner = id === 'cooked_meat' ? '#c97844' : '#f28b95';
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M4 11C4 7 8 5 13 5C17 5 20 8 20 12C20 16 16 19 11 19C7 19 4 16 4 11Z" fill="#2b1b10" />
          <path d="M5 11C5 8 8.5 6 13 6C16.5 6 19 8.5 19 12C19 15 15.5 18 11 18C7.5 18 5 15 5 11Z" fill={main} />
          <rect x="8" y="8" width="7" height="5" fill={inner} />
          <rect x="14" y="13" width="3" height="3" fill="#f7eed7" />
        </svg>
      );
    }
    case 'workbench':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" fill="#2b1b10" />
          <rect x="4" y="6" width="16" height="5" fill="#d9a15f" />
          <rect x="6" y="7" width="4" height="3" fill="#8f5934" />
          <rect x="14" y="7" width="4" height="3" fill="#b3bec9" />
          <rect x="5" y="11" width="3" height="7" fill="#7c4c2b" />
          <rect x="16" y="11" width="3" height="7" fill="#7c4c2b" />
          <rect x="8" y="12" width="8" height="3" fill="#5c351c" />
        </svg>
      );
    case 'campfire':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="15" width="16" height="5" fill="#2b1b10" />
          <rect x="5" y="16" width="14" height="3" fill="#8f5934" />
          <path d="M12 4L17 11L15 16H9L7 11L12 4Z" fill="#ff7c2b" />
          <path d="M12 7L15 12L13 16H11L9 12L12 7Z" fill="#ffe66d" />
        </svg>
      );
    case 'furnace':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="9" y="3" width="6" height="4" fill="#4f575e" />
          <rect x="4" y="6" width="16" height="14" fill="#2b1b10" />
          <rect x="5" y="7" width="14" height="12" fill="#6b747d" />
          <rect x="5" y="7" width="14" height="3" fill="#99a4b0" />
          <rect x="8" y="12" width="8" height="7" fill="#2b1b10" />
          <rect x="9" y="13" width="6" height="5" fill="#ff6e24" />
          <rect x="10" y="14" width="4" height="3" fill="#ffe469" />
        </svg>
      );
    case 'torch':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="10" y="10" width="4" height="11" fill="#2b1b10" />
          <rect x="11" y="11" width="2" height="9" fill="#8f5934" />
          <rect x="9" y="5" width="6" height="6" fill="#ff842b" />
          <rect x="10" y="6" width="4" height="4" fill="#ffeb70" />
        </svg>
      );
    case 'wood_wall':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" fill="#2b1b10" />
          <rect x="5" y="5" width="14" height="14" fill="#8f5934" />
          <rect x="5" y="9" width="14" height="2" fill="#633c22" />
          <rect x="5" y="14" width="14" height="2" fill="#633c22" />
          <rect x="6" y="6" width="12" height="2" fill="#bd7e4a" />
        </svg>
      );
    case 'stone_wall':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" fill="#2b1b10" />
          <rect x="5" y="5" width="14" height="14" fill="#7c8791" />
          <rect x="5" y="11" width="14" height="2" fill="#4f575e" />
          <rect x="11" y="5" width="2" height="6" fill="#4f575e" />
          <rect x="7" y="13" width="2" height="6" fill="#4f575e" />
          <rect x="6" y="6" width="4" height="4" fill="#aab5bf" />
        </svg>
      );
    case 'wood_floor':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="6" width="16" height="12" fill="#2b1b10" />
          <rect x="5" y="7" width="14" height="10" fill="#b37846" />
          <rect x="9" y="7" width="1" height="10" fill="#784a27" />
          <rect x="14" y="7" width="1" height="10" fill="#784a27" />
        </svg>
      );
    case 'stone_floor':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="6" width="16" height="12" fill="#2b1b10" />
          <rect x="5" y="7" width="6" height="4" fill="#99a5b0" />
          <rect x="12" y="7" width="7" height="4" fill="#828e99" />
          <rect x="5" y="12" width="7" height="5" fill="#828e99" />
          <rect x="13" y="12" width="6" height="5" fill="#aeb9c4" />
        </svg>
      );
    case 'hoe':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 18L16 7L18 9L7 20L5 18Z" fill="#2b1b10" />
          <path d="M6 18L15 9L17 10L8 19L6 18Z" fill="#8f5934" />
          <path d="M12 4H18V7L15 9L12 7V4Z" fill="#2b1b10" />
          <path d="M13 5H17V7L15 8L13 6V5Z" fill="#c2ccd6" />
        </svg>
      );
    case 'wheat_seeds':
    case 'carrot_seeds':
    case 'pumpkin_seeds': {
      const tint =
        id === 'wheat_seeds' ? '#e8cc68' : id === 'carrot_seeds' ? '#ff9d47' : '#fff0b3';
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="7" y="12" width="3" height="4" fill="#2b1b10" />
          <rect x="8" y="13" width="2" height="2" fill={tint} />
          <rect x="12" y="7" width="4" height="4" fill="#2b1b10" />
          <rect x="13" y="8" width="2" height="2" fill={tint} />
          <rect x="13" y="14" width="4" height="4" fill="#2b1b10" />
          <rect x="14" y="15" width="2" height="2" fill={tint} />
        </svg>
      );
    }
    case 'wheat':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M6 19L16 5" stroke="#9c7324" strokeWidth="2.5" />
          <rect x="12" y="5" width="4" height="4" fill="#ffd954" />
          <rect x="9" y="8" width="4" height="4" fill="#f0c13c" />
          <rect x="14" y="9" width="4" height="4" fill="#ffd954" />
          <rect x="11" y="12" width="4" height="4" fill="#f0c13c" />
        </svg>
      );
    case 'carrot':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="14" y="4" width="5" height="3" fill="#4ca641" />
          <rect x="16" y="6" width="3" height="3" fill="#7be067" />
          <path d="M6 18L13 8L17 11L9 19L6 18Z" fill="#2b1b10" />
          <path d="M7 17L13 9L16 11L9 18L7 17Z" fill="#ff7d29" />
          <rect x="11" y="11" width="2" height="2" fill="#ffb86b" />
        </svg>
      );
    case 'pumpkin':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="11" y="4" width="2" height="4" fill="#477832" />
          <rect x="5" y="7" width="14" height="12" rx="3" fill="#2b1b10" />
          <rect x="6" y="8" width="12" height="10" rx="2" fill="#eb7724" />
          <rect x="9" y="8" width="6" height="10" fill="#ff9e44" />
        </svg>
      );
    case 'bread':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M4 11C4 7 8 6 12 6C16 6 20 7 20 11V17H4V11Z" fill="#2b1b10" />
          <path d="M5 11C5 8 8.5 7 12 7C15.5 7 19 8 19 11V16H5V11Z" fill="#d99a48" />
          <rect x="7" y="8" width="10" height="4" fill="#f5c678" />
          <rect x="8" y="9" width="2" height="2" fill="#8f5934" />
          <rect x="13" y="9" width="2" height="2" fill="#8f5934" />
        </svg>
      );
    case 'carrot_soup':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="10" width="16" height="9" rx="2" fill="#2b1b10" />
          <rect x="5" y="11" width="14" height="7" fill="#8f5934" />
          <rect x="6" y="10" width="12" height="4" fill="#ff8f36" />
          <rect x="9" y="11" width="3" height="2" fill="#ffd96e" />
          <rect x="13" y="5" width="2" height="4" fill="#f5ead0" />
        </svg>
      );
    case 'baked_pumpkin':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="9" width="14" height="10" fill="#2b1b10" />
          <rect x="6" y="10" width="12" height="8" fill="#c95b1c" />
          <rect x="8" y="10" width="8" height="4" fill="#ffaa4d" />
          <rect x="10" y="5" width="4" height="3" fill="#fff0b3" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="9" y="4" width="6" height="2" fill="#4f575e" />
          <rect x="7" y="6" width="10" height="13" fill="#2b1b10" />
          <rect x="8" y="7" width="8" height="10" fill="#ffb845" />
          <rect x="10" y="9" width="4" height="6" fill="#fff9c7" />
          <rect x="6" y="18" width="12" height="2" fill="#4f575e" />
        </svg>
      );
    case 'wood_fence':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="6" width="4" height="13" fill="#2b1b10" />
          <rect x="15" y="6" width="4" height="13" fill="#2b1b10" />
          <rect x="4" y="9" width="16" height="3" fill="#8f5934" />
          <rect x="4" y="14" width="16" height="2" fill="#734526" />
          <rect x="6" y="7" width="2" height="11" fill="#ba7c47" />
          <rect x="16" y="7" width="2" height="11" fill="#ba7c47" />
        </svg>
      );
    case 'fence_gate':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="5" width="4" height="15" fill="#2b1b10" />
          <rect x="16" y="5" width="4" height="15" fill="#2b1b10" />
          <rect x="8" y="8" width="8" height="9" fill="#d49a57" />
          <rect x="8" y="11" width="8" height="2" fill="#6e4122" />
          <rect x="11" y="8" width="2" height="9" fill="#6e4122" />
        </svg>
      );
    case 'chest':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="6" width="16" height="13" fill="#2b1b10" />
          <rect x="5" y="7" width="14" height="11" fill="#965c32" />
          <rect x="5" y="7" width="14" height="5" fill="#c4834b" />
          <rect x="5" y="12" width="14" height="1" fill="#474f57" />
          <rect x="11" y="11" width="2" height="3" fill="#ffd954" />
        </svg>
      );
    case 'wood_table':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="7" width="16" height="6" fill="#2b1b10" />
          <rect x="5" y="8" width="14" height="4" fill="#d49a57" />
          <rect x="6" y="13" width="3" height="6" fill="#734526" />
          <rect x="15" y="13" width="3" height="6" fill="#734526" />
        </svg>
      );
    case 'wood_chair':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="7" y="5" width="3" height="14" fill="#2b1b10" />
          <rect x="8" y="6" width="2" height="12" fill="#8f5934" />
          <rect x="8" y="12" width="9" height="3" fill="#c4834b" />
          <rect x="14" y="15" width="2" height="4" fill="#734526" />
        </svg>
      );
    case 'cozy_bed':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="6" width="16" height="13" fill="#2b1b10" />
          <rect x="5" y="7" width="14" height="11" fill="#7c4c2b" />
          <rect x="6" y="8" width="12" height="4" fill="#f5eedc" />
          <rect x="6" y="12" width="12" height="5" fill="#c9424b" />
        </svg>
      );
    case 'flower_pot':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="9" y="5" width="6" height="5" fill="#ff6987" />
          <rect x="11" y="6" width="2" height="2" fill="#ffe359" />
          <rect x="8" y="10" width="8" height="3" fill="#4ca641" />
          <rect x="7" y="13" width="10" height="7" fill="#2b1b10" />
          <rect x="8" y="14" width="8" height="5" fill="#b85c39" />
        </svg>
      );
    case 'hay_bale':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="7" width="16" height="11" fill="#5c4119" />
          <rect x="5" y="8" width="14" height="9" fill="#e6b84c" />
          <rect x="5" y="8" width="14" height="3" fill="#ffd96e" />
          <rect x="5" y="12" width="14" height="2" fill="#8f5934" />
        </svg>
      );
    case 'wheelbarrow':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 10H7L9 14H18L20 9H8" fill="#2b1b10" />
          <rect x="7" y="8" width="13" height="6" fill="#965c32" />
          <rect x="8" y="9" width="11" height="2" fill="#d49a57" />
          <rect x="3" y="9" width="5" height="2" fill="#6e4122" />
          <rect x="8" y="14" width="3" height="4" fill="#5c351c" />
          <circle cx="17" cy="17" r="3" fill="#2b1b10" />
          <circle cx="17" cy="17" r="1.5" fill="#aeb9c4" />
        </svg>
      );
    case 'wood_boat':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 11H21L18 17H6L3 11Z" fill="#2b1b10" />
          <path d="M4.5 11.5H19.5L17.2 16H6.8L4.5 11.5Z" fill="#965c32" />
          <rect x="6" y="11" width="12" height="2" fill="#d49a57" />
          <rect x="9" y="12.5" width="6" height="1.5" fill="#6e4122" />
          <rect x="7" y="7" width="2" height="6" fill="#5c351c" />
          <rect x="15" y="7" width="2" height="6" fill="#5c351c" />
          <rect x="4" y="17.5" width="16" height="2" fill="#5ec9f2" />
        </svg>
      );
    case 'village_well':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="13" width="16" height="8" fill="#2b1b10" />
          <rect x="5" y="14" width="14" height="6" fill="#7c8791" />
          <rect x="7" y="14" width="10" height="3" fill="#2d74b3" />
          <rect x="6" y="7" width="2" height="8" fill="#5c351c" />
          <rect x="16" y="7" width="2" height="8" fill="#5c351c" />
          <rect x="3" y="4" width="18" height="4" fill="#2b1b10" />
          <rect x="4" y="5" width="16" height="2" fill="#c25c3e" />
        </svg>
      );
    case 'market_stall':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="5" width="18" height="6" fill="#2b1b10" />
          <rect x="4" y="6" width="16" height="4" fill="#c9424b" />
          <rect x="8" y="6" width="4" height="4" fill="#f5eedc" />
          <rect x="15" y="6" width="4" height="4" fill="#f5eedc" />
          <rect x="5" y="11" width="2" height="8" fill="#5c351c" />
          <rect x="17" y="11" width="2" height="8" fill="#5c351c" />
          <rect x="4" y="14" width="16" height="5" fill="#d49a57" />
        </svg>
      );
    case 'signpost':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="10" y="6" width="4" height="15" fill="#2b1b10" />
          <rect x="11" y="7" width="2" height="13" fill="#734526" />
          <rect x="4" y="5" width="16" height="8" fill="#2b1b10" />
          <rect x="5" y="6" width="14" height="6" fill="#d49a57" />
          <rect x="7" y="8" width="10" height="1" fill="#5c351c" />
          <rect x="7" y="10" width="7" height="1" fill="#5c351c" />
        </svg>
      );
    case 'town_fountain':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="13" width="18" height="7" fill="#24292e" />
          <rect x="4" y="14" width="16" height="5" fill="#8b96a1" />
          <rect x="5" y="13" width="14" height="3" fill="#3ca1de" />
          <rect x="10" y="7" width="4" height="8" fill="#aeb9c4" />
          <rect x="8" y="8" width="8" height="2" fill="#99a5b0" />
          <rect x="11" y="4" width="2" height="4" fill="#94ebff" />
          <rect x="9" y="6" width="2" height="2" fill="#76d3f5" />
          <rect x="13" y="6" width="2" height="2" fill="#76d3f5" />
        </svg>
      );
    case 'wood_bench':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="8" width="18" height="4" fill="#2b1b10" />
          <rect x="4" y="9" width="16" height="2" fill="#a86e44" />
          <rect x="3" y="13" width="18" height="4" fill="#2b1b10" />
          <rect x="4" y="14" width="16" height="2" fill="#d49a57" />
          <rect x="5" y="17" width="3" height="3" fill="#5c351c" />
          <rect x="16" y="17" width="3" height="3" fill="#5c351c" />
        </svg>
      );
    case 'temple_floor':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="6" width="16" height="12" fill="#3a3328" />
          <rect x="5" y="7" width="14" height="10" fill="#d6cba8" />
          <rect x="7" y="9" width="10" height="6" fill="#ebe2c7" />
          <rect x="9" y="11" width="6" height="2" fill="#cfa23a" />
        </svg>
      );
    case 'mossy_floor':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="6" width="16" height="12" fill="#2b302b" />
          <rect x="5" y="7" width="6" height="4" fill="#7c877c" />
          <rect x="12" y="7" width="7" height="4" fill="#6b756b" />
          <rect x="5" y="12" width="7" height="5" fill="#6b756b" />
          <rect x="13" y="12" width="6" height="5" fill="#889486" />
          <rect x="6" y="10" width="5" height="3" fill="#4ea34e" />
          <rect x="14" y="7" width="4" height="3" fill="#65bd5e" />
        </svg>
      );
    case 'stone_pillar':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="7" y="4" width="10" height="3" fill="#24292e" />
          <rect x="8" y="5" width="8" height="2" fill="#d6cba8" />
          <rect x="8" y="7" width="8" height="10" fill="#24292e" />
          <rect x="9" y="7" width="6" height="10" fill="#b5ab8d" />
          <rect x="10" y="7" width="2" height="10" fill="#e6dcc0" />
          <rect x="7" y="17" width="10" height="3" fill="#24292e" />
          <rect x="8" y="17" width="8" height="2" fill="#cfc39f" />
        </svg>
      );
    case 'mossy_wall':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" fill="#232924" />
          <rect x="5" y="5" width="14" height="14" fill="#707a72" />
          <rect x="5" y="11" width="14" height="2" fill="#464d47" />
          <rect x="6" y="5" width="6" height="4" fill="#4da34d" />
          <rect x="13" y="13" width="5" height="4" fill="#68bf62" />
        </svg>
      );
    case 'ancient_altar':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="10" width="16" height="10" fill="#2b261e" />
          <rect x="5" y="11" width="14" height="8" fill="#bfb598" />
          <rect x="6" y="11" width="12" height="3" fill="#e6dcc0" />
          <rect x="9" y="5" width="6" height="6" fill="#ff9f2e" />
          <rect x="10" y="6" width="4" height="4" fill="#fff08a" />
          <rect x="9" y="15" width="6" height="2" fill="#d49c2f" />
        </svg>
      );
    case 'monolith':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M8 20V8L12 3L16 8V20H8Z" fill="#1e242e" />
          <path d="M9 19V9L12 5L15 9V19H9Z" fill="#5b6a7d" />
          <rect x="11" y="8" width="2" height="3" fill="#6ef2ff" />
          <rect x="10" y="12" width="4" height="2" fill="#45d1eb" />
          <rect x="11" y="15" width="2" height="2" fill="#99faff" />
        </svg>
      );
    case 'stone_statue':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="6" y="15" width="12" height="5" fill="#24292e" />
          <rect x="7" y="16" width="10" height="3" fill="#8b96a1" />
          <rect x="8" y="8" width="8" height="8" fill="#24292e" />
          <rect x="9" y="9" width="6" height="6" fill="#b3bec9" />
          <rect x="9" y="4" width="6" height="5" fill="#24292e" />
          <rect x="10" y="5" width="4" height="3" fill="#cfd9e3" />
        </svg>
      );
    case 'windmill':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="8" y="9" width="8" height="12" fill="#2b1b10" />
          <rect x="9" y="10" width="6" height="10" fill="#d9cbb0" />
          <rect x="9" y="7" width="6" height="4" fill="#bf4f39" />
          <path d="M5 4L19 18M19 4L5 18" stroke="#8f5934" strokeWidth="2" />
          <rect x="5" y="4" width="4" height="3" fill="#f7eed7" />
          <rect x="15" y="4" width="4" height="3" fill="#f7eed7" />
          <rect x="5" y="15" width="4" height="3" fill="#f7eed7" />
          <rect x="15" y="15" width="4" height="3" fill="#f7eed7" />
        </svg>
      );
    case 'leather':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 6H9V8H15V6H19V11H17V16H19V19H14V17H10V19H5V16H7V11H5V6Z" fill="#2b1b10" />
          <path d="M6 7H8V9H16V7H18V10H16V17H18V18H15V16H9V18H6V17H8V10H6V7Z" fill="#a85e32" />
          <rect x="9" y="10" width="6" height="5" fill="#c97a49" />
          <rect x="10" y="11" width="3" height="2" fill="#e09b69" />
        </svg>
      );
    case 'wool':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="8" width="14" height="10" fill="#2b1b10" />
          <rect x="7" y="5" width="10" height="14" fill="#2b1b10" />
          <rect x="6" y="9" width="12" height="8" fill="#efe9d8" />
          <rect x="8" y="6" width="8" height="12" fill="#fffdf5" />
          <rect x="9" y="8" width="5" height="4" fill="#ffffff" />
          <rect x="12" y="13" width="4" height="3" fill="#d9d1bd" />
        </svg>
      );
    case 'egg':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M8 10C8 6 10 4 12 4C14 4 16 6 16 10V15C16 18 14 20 12 20C10 20 8 18 8 15V10Z" fill="#2b1b10" />
          <path d="M9 10C9 7 10.5 5 12 5C13.5 5 15 7 15 10V15C15 17.5 13.5 19 12 19C10.5 19 9 17.5 9 15V10Z" fill="#f7eed7" />
          <rect x="10" y="8" width="2" height="4" fill="#ffffff" />
          <rect x="13" y="13" width="1" height="3" fill="#decfa8" />
        </svg>
      );
    case 'honey':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="6" y="7" width="12" height="13" fill="#2b1b10" />
          <rect x="8" y="4" width="8" height="4" fill="#2b1b10" />
          <rect x="9" y="5" width="6" height="2" fill="#d9b573" />
          <rect x="7" y="8" width="10" height="11" fill="#e89b1e" />
          <rect x="8" y="9" width="8" height="7" fill="#ffd23f" />
          <rect x="9" y="10" width="3" height="4" fill="#fff099" />
          <rect x="7" y="8" width="10" height="2" fill="#fff5cc" />
        </svg>
      );
    case 'mushroom':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="9" y="12" width="6" height="8" fill="#2b1b10" />
          <rect x="10" y="12" width="4" height="7" fill="#e8dec5" />
          <rect x="4" y="7" width="16" height="6" fill="#2b1b10" />
          <rect x="6" y="5" width="12" height="4" fill="#2b1b10" />
          <rect x="5" y="8" width="14" height="4" fill="#c44e38" />
          <rect x="7" y="6" width="10" height="3" fill="#e06a4a" />
          <rect x="8" y="7" width="2" height="2" fill="#fff6db" />
          <rect x="13" y="8" width="2" height="2" fill="#fff6db" />
        </svg>
      );
    case 'glow_mushroom':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="9" y="12" width="6" height="8" fill="#14262b" />
          <rect x="10" y="12" width="4" height="7" fill="#9de3d9" />
          <rect x="4" y="7" width="16" height="6" fill="#14262b" />
          <rect x="6" y="5" width="12" height="4" fill="#14262b" />
          <rect x="5" y="8" width="14" height="4" fill="#21b3a3" />
          <rect x="7" y="6" width="10" height="3" fill="#52f2da" />
          <rect x="8" y="7" width="2" height="2" fill="#ccfff7" />
          <rect x="13" y="8" width="2" height="2" fill="#ccfff7" />
        </svg>
      );
    case 'fried_egg':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="7" width="16" height="11" fill="#2b1b10" />
          <rect x="6" y="5" width="12" height="14" fill="#2b1b10" />
          <rect x="5" y="8" width="14" height="9" fill="#f7f4eb" />
          <rect x="7" y="6" width="10" height="12" fill="#ffffff" />
          <rect x="9" y="9" width="6" height="6" fill="#ffae2b" />
          <rect x="10" y="10" width="4" height="4" fill="#ffd94d" />
          <rect x="10" y="10" width="2" height="1" fill="#fff7b8" />
        </svg>
      );
    case 'honey_bread':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="8" width="16" height="10" fill="#2b1b10" />
          <rect x="6" y="6" width="12" height="12" fill="#2b1b10" />
          <rect x="5" y="9" width="14" height="8" fill="#c77f38" />
          <rect x="7" y="7" width="10" height="4" fill="#e6a852" />
          <rect x="8" y="7" width="8" height="4" fill="#ffd23f" />
          <rect x="9" y="11" width="2" height="3" fill="#ffd23f" />
          <rect x="13" y="11" width="2" height="2" fill="#fff099" />
        </svg>
      );
    case 'mushroom_stew':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="10" width="16" height="9" fill="#2b1b10" />
          <rect x="6" y="17" width="12" height="3" fill="#2b1b10" />
          <rect x="5" y="11" width="14" height="6" fill="#8f5934" />
          <rect x="6" y="10" width="12" height="3" fill="#b3653b" />
          <rect x="8" y="10" width="3" height="2" fill="#e8dec5" />
          <rect x="13" y="10" width="3" height="2" fill="#d96948" />
          <rect x="9" y="5" width="2" height="3" fill="#fff5d6" />
          <rect x="14" y="6" width="2" height="2" fill="#fff5d6" />
        </svg>
      );
    case 'traveler_backpack':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="6" width="14" height="14" fill="#2b1b10" />
          <rect x="8" y="4" width="8" height="3" fill="#2b1b10" />
          <rect x="9" y="5" width="6" height="1" fill="#8f5934" />
          <rect x="6" y="7" width="12" height="12" fill="#99532b" />
          <rect x="7" y="8" width="10" height="5" fill="#bf703f" />
          <rect x="8" y="14" width="8" height="4" fill="#7d4220" />
          <rect x="11" y="12" width="2" height="3" fill="#ffd24d" />
        </svg>
      );
    case 'fishing_rod':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 19L17 5" stroke="#2b1b10" strokeWidth="4" strokeLinecap="square" />
          <path d="M5 19L17 5" stroke="#b0703b" strokeWidth="2" strokeLinecap="square" />
          <rect x="17" y="5" width="1" height="10" fill="#e6dec5" />
          <rect x="16" y="14" width="3" height="2" fill="#ffffff" />
          <rect x="16" y="16" width="3" height="2" fill="#e84a4a" />
        </svg>
      );
    case 'raw_fish':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="9" width="4" height="6" fill="#2b1b10" />
          <rect x="7" y="7" width="12" height="10" fill="#2b1b10" />
          <rect x="5" y="10" width="3" height="4" fill="#4f9cc4" />
          <rect x="8" y="8" width="10" height="8" fill="#6ac2e8" />
          <rect x="10" y="9" width="6" height="3" fill="#b3ecff" />
          <rect x="15" y="10" width="2" height="2" fill="#2b1b10" />
        </svg>
      );
    case 'cooked_fish':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="9" width="4" height="6" fill="#2b1b10" />
          <rect x="7" y="7" width="12" height="10" fill="#2b1b10" />
          <rect x="5" y="10" width="3" height="4" fill="#b5652d" />
          <rect x="8" y="8" width="10" height="8" fill="#e09448" />
          <rect x="10" y="9" width="5" height="3" fill="#ffd285" />
          <rect x="12" y="9" width="1" height="6" fill="#75411c" />
          <rect x="15" y="10" width="2" height="2" fill="#2b1b10" />
        </svg>
      );
    case 'wind_anklet':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="4" fill="none" stroke="#24160c" strokeWidth="4" />
          <rect x="6" y="6" width="12" height="12" rx="4" fill="none" stroke="#62d7f2" strokeWidth="2.2" />
          <rect x="15" y="4" width="5" height="3" fill="#e8fbff" />
          <rect x="4" y="15" width="5" height="3" fill="#b5f2ff" />
        </svg>
      );
    case 'copper_bracer':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="6" width="14" height="12" fill="#24160c" />
          <rect x="6" y="7" width="12" height="10" fill="#e37e3b" />
          <rect x="6" y="7" width="12" height="3" fill="#ffbe78" />
          <rect x="6" y="15" width="12" height="2" fill="#994318" />
          <rect x="9" y="11" width="2" height="2" fill="#59230a" />
          <rect x="13" y="11" width="2" height="2" fill="#59230a" />
        </svg>
      );
    case 'iron_buckler':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="4" width="14" height="14" fill="#212b36" />
          <rect x="7" y="17" width="10" height="3" fill="#212b36" />
          <rect x="6" y="5" width="12" height="12" fill="#a3b8cc" />
          <rect x="8" y="16" width="8" height="3" fill="#7a8fa3" />
          <rect x="7" y="6" width="10" height="3" fill="#edf6ff" />
          <rect x="10" y="9" width="4" height="5" fill="#ffd24d" />
        </svg>
      );
    case 'magnet_stone':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="4" width="4" height="12" fill="#24160c" />
          <rect x="15" y="4" width="4" height="12" fill="#24160c" />
          <rect x="6" y="14" width="12" height="5" fill="#24160c" />
          <rect x="6" y="5" width="2" height="3" fill="#e3eef7" />
          <rect x="16" y="5" width="2" height="3" fill="#e3eef7" />
          <rect x="6" y="8" width="2" height="8" fill="#e34444" />
          <rect x="16" y="8" width="2" height="8" fill="#478ce3" />
          <rect x="8" y="15" width="4" height="3" fill="#e34444" />
          <rect x="12" y="15" width="4" height="3" fill="#478ce3" />
        </svg>
      );
    case 'glow_charm':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="9" y="3" width="6" height="3" fill="#24160c" />
          <rect x="10" y="4" width="4" height="2" fill="#ffd24d" />
          <rect x="6" y="6" width="12" height="13" fill="#24160c" />
          <rect x="7" y="7" width="10" height="11" fill="#ffd24d" />
          <rect x="9" y="9" width="6" height="7" fill="#59f2da" />
          <rect x="10" y="10" width="3" height="3" fill="#ffffff" />
        </svg>
      );
    case 'vitality_pendant':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="8" y="3" width="8" height="3" fill="#24160c" />
          <rect x="9" y="4" width="6" height="1" fill="#ffd24d" />
          <rect x="5" y="6" width="14" height="11" fill="#24160c" />
          <rect x="7" y="16" width="10" height="3" fill="#24160c" />
          <rect x="6" y="7" width="12" height="9" fill="#eb495f" />
          <rect x="8" y="15" width="8" height="3" fill="#c72c41" />
          <rect x="8" y="8" width="3" height="3" fill="#ffb8c2" />
        </svg>
      );
    case 'swift_gloves':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="5" width="4" height="7" fill="#24160c" />
          <rect x="15" y="5" width="4" height="7" fill="#24160c" />
          <rect x="5" y="9" width="14" height="10" fill="#24160c" />
          <rect x="6" y="6" width="2" height="6" fill="#b56a38" />
          <rect x="16" y="6" width="2" height="6" fill="#b56a38" />
          <rect x="6" y="10" width="12" height="5" fill="#d4884c" />
          <rect x="6" y="15" width="12" height="3" fill="#faf4e1" />
        </svg>
      );
    case 'crystal_heart':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="6" width="7" height="7" fill="#123e4d" />
          <rect x="13" y="6" width="7" height="7" fill="#123e4d" />
          <rect x="5" y="9" width="14" height="6" fill="#123e4d" />
          <rect x="7" y="14" width="10" height="4" fill="#123e4d" />
          <rect x="10" y="17" width="4" height="3" fill="#123e4d" />
          <rect x="5" y="7" width="5" height="5" fill="#62efff" />
          <rect x="14" y="7" width="5" height="5" fill="#62efff" />
          <rect x="6" y="10" width="12" height="4" fill="#4ad9f0" />
          <rect x="8" y="14" width="8" height="3" fill="#24a5c7" />
          <rect x="11" y="17" width="2" height="2" fill="#24a5c7" />
          <rect x="6" y="8" width="2" height="2" fill="#e3fcff" />
        </svg>
      );
    default: {
      const layers = getDropIconPaths(id);
      if (!layers) return null;
      return (
        <svg
          viewBox={`0 0 ${DROP_SPRITE_SIZE} ${DROP_SPRITE_SIZE}`}
          shapeRendering="crispEdges"
          className={className}
          aria-hidden="true"
        >
          {layers.map((layer) => (
            <path key={layer.fill} d={layer.d} fill={layer.fill} />
          ))}
        </svg>
      );
    }
  }
}

export const ItemIcon = memo(function ItemIcon({ id, className = 'w-6 h-6' }: { id: ItemId; className?: string }) {
  if (ITEM_ICON_URI_CACHE.has(id)) {
    const uri = ITEM_ICON_URI_CACHE.get(id);
    if (!uri) return null;
    return (
      <img
        src={uri}
        alt=""
        aria-hidden="true"
        decoding="async"
        draggable={false}
        className={`pixel-canvas select-none ${className}`}
      />
    );
  }
  enqueueItemIconCache(id);
  return <RawItemIconSvg id={id} className={className} />;
});

export function HeadSlotIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M6 14V10C6 6.8 8.7 5 12 5C15.3 5 18 6.8 18 10V14" fill="currentColor" opacity="0.35" />
      <rect x="4" y="14" width="16" height="3" fill="currentColor" opacity="0.58" />
    </svg>
  );
}

export function ChestSlotIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M7 5H10L12 7L14 5H17L20 9L17 12V19H7V12L4 9L7 5Z" fill="currentColor" opacity="0.45" />
    </svg>
  );
}

export function LegsSlotIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M7 5H17V19H13V11H11V19H7V5Z" fill="currentColor" opacity="0.48" />
    </svg>
  );
}

export function CapeSlotIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M8 5H16L19 19H5L8 5Z" fill="currentColor" opacity="0.42" />
      <rect x="7" y="4" width="10" height="3" fill="currentColor" opacity="0.62" />
    </svg>
  );
}

export function AccessorySlotIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="9" y="4" width="6" height="3" fill="currentColor" opacity="0.55" />
      <rect x="7" y="7" width="10" height="11" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.55" />
      <rect x="10" y="10" width="4" height="5" fill="currentColor" opacity="0.35" />
    </svg>
  );
}

export function WeatherHudIcon({
  weather,
  className = 'w-3.5 h-3.5',
}: {
  weather: WeatherKind;
  className?: string;
}) {
  if (weather === 'rain') {
    return (
      <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
        <rect x="3" y="3" width="10" height="5" fill="#9fb6cc" />
        <rect x="5" y="2" width="6" height="2" fill="#c7d8eb" />
        <rect x="4" y="10" width="2" height="3" fill="#6fd4ff" />
        <rect x="8" y="11" width="2" height="3" fill="#6fd4ff" />
        <rect x="11" y="9" width="2" height="3" fill="#6fd4ff" />
      </svg>
    );
  }
  if (weather === 'breeze') {
    return (
      <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
        <rect x="2" y="4" width="10" height="2" fill="#a8f08a" />
        <rect x="11" y="3" width="2" height="2" fill="#a8f08a" />
        <rect x="4" y="8" width="10" height="2" fill="#d8ffbf" />
        <rect x="2" y="12" width="7" height="2" fill="#7be072" />
      </svg>
    );
  }
  if (weather === 'mist') {
    return (
      <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
        <rect x="2" y="4" width="11" height="2" fill="#d5e8e6" />
        <rect x="4" y="8" width="10" height="2" fill="#b7d4d2" />
        <rect x="2" y="12" width="9" height="2" fill="#d5e8e6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <rect x="5" y="5" width="6" height="6" fill="#ffd94d" />
      <rect x="7" y="2" width="2" height="2" fill="#ffe985" />
      <rect x="7" y="12" width="2" height="2" fill="#ffe985" />
      <rect x="2" y="7" width="2" height="2" fill="#ffe985" />
      <rect x="12" y="7" width="2" height="2" fill="#ffe985" />
    </svg>
  );
}

export function TrashIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="9" y="3" width="6" height="2" fill="#2b1b10" />
      <rect x="5" y="5" width="14" height="3" fill="#2b1b10" />
      <rect x="6" y="6" width="12" height="1" fill="#8b96a1" />
      <rect x="6" y="8" width="12" height="12" fill="#2b1b10" />
      <rect x="7" y="9" width="10" height="10" fill="#737d87" />
      <rect x="9" y="11" width="2" height="6" fill="#464d54" />
      <rect x="13" y="11" width="2" height="6" fill="#464d54" />
    </svg>
  );
}

export function SoundIcon({ muted, className = 'w-4 h-4' }: { muted: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 9H8L13 5V19L8 15H4V9Z" fill="currentColor" />
      {muted ? (
        <path d="M16 9L20 13M20 9L16 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
      ) : (
        <>
          <path d="M16 9.5C17.5 11 17.5 13 16 14.5" stroke="currentColor" strokeWidth="2" fill="none" />
          <path d="M18.5 7C21 9.5 21 14.5 18.5 17" stroke="currentColor" strokeWidth="2" fill="none" />
        </>
      )}
    </svg>
  );
}

export function PauseGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" fill="currentColor" />
    </svg>
  );
}

export function RotateLandscapeIcon({
  rotated = false,
  className = 'w-4 h-4',
}: {
  rotated?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {rotated ? (
        <>
          <rect x="7" y="3" width="10" height="18" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="10.5" y="17.5" width="3" height="1.5" fill="currentColor" />
        </>
      ) : (
        <>
          <rect x="3" y="7" width="18" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="17.5" y="10.5" width="1.5" height="3" fill="currentColor" />
          <path d="M9 4.5C11.5 3.5 14 4 15.5 5.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
          <path d="M15.5 3.2V6H12.8" stroke="currentColor" strokeWidth="1.8" fill="none" />
        </>
      )}
    </svg>
  );
}

export function InteractIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M9 4H12V11H15V9H18V16C18 18.5 16 20 12.5 20H10C7.5 20 6 18 6 15.5V10H9V4Z" fill="#2b1b10" />
      <path d="M10 5H11V12H15V10H17V15.5C17 17.5 15.5 19 12.5 19H10C8 19 7 17.5 7 15.5V11H10V5Z" fill="#f2c499" />
      <rect x="4" y="4" width="2" height="2" fill="#ffe66d" />
      <rect x="17" y="4" width="2" height="2" fill="#ffe66d" />
    </svg>
  );
}

export function DashIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3" y="8" width="6" height="2" fill="#24160c" />
      <rect x="2" y="12" width="8" height="2" fill="#24160c" />
      <rect x="4" y="16" width="5" height="2" fill="#24160c" />
      <rect x="4" y="8" width="4" height="1" fill="#ffffff" />
      <rect x="3" y="12" width="6" height="1" fill="#ffffff" />
      <path d="M11 6H16L21 12L16 18H11L15 12L11 6Z" fill="#24160c" />
      <path d="M12 7H15.5L19.5 12L15.5 17H12L15.8 12L12 7Z" fill="#e8fbff" />
      <rect x="14" y="9" width="2" height="6" fill="#7be0ff" />
    </svg>
  );
}

export function SmartCursorIcon({ active = true, className = 'w-4 h-4' }: { active?: boolean; className?: string }) {
  const stroke = active ? '#24160c' : '#ffe899';
  const accent = active ? '#fff8d6' : '#c9b38b';
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 4H9V6H6V9H4V4Z" fill={stroke} />
      <path d="M15 4H20V9H18V6H15V4Z" fill={stroke} />
      <path d="M4 15H6V18H9V20H4V15Z" fill={stroke} />
      <path d="M18 15H20V20H15V18H18V15Z" fill={stroke} />
      <rect x="9" y="9" width="6" height="6" fill={accent} stroke={stroke} strokeWidth="1.5" />
      <rect x="11" y="11" width="2" height="2" fill={stroke} />
    </svg>
  );
}

export function BuildModeIcon({ active = false, className = 'w-4 h-4' }: { active?: boolean; className?: string }) {
  const stroke = active ? '#142229' : '#ffe899';
  const line = active ? '#2b1b10' : '#c9b38b';
  const fill = active ? '#fff8e0' : '#8f5934';
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" fill="none" stroke={stroke} strokeWidth="1.8" strokeDasharray="3 2" />
      <rect x="6" y="7" width="6" height="5" fill={fill} stroke={line} strokeWidth="1.2" />
      <rect x="12" y="7" width="6" height="5" fill={fill} stroke={line} strokeWidth="1.2" />
      <rect x="6" y="12" width="6" height="5" fill={fill} stroke={line} strokeWidth="1.2" />
      <rect x="14" y="14" width="4" height="3" fill={stroke} />
    </svg>
  );
}

export function RotatePieceIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 5A7 7 0 1 0 18.7 14H16.2A4.5 4.5 0 1 1 12 7.5V10L17 6.2L12 2.5V5Z" fill="#2b1b10" />
      <rect x="10.5" y="10.5" width="3" height="3" fill="#2b1b10" />
    </svg>
  );
}

export function ClearGuideIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M6 6L18 18M18 6L6 18" stroke="#fff3e0" strokeWidth="2.6" strokeLinecap="square" />
    </svg>
  );
}

export function PetPawIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="5" y="6" width="3" height="4" fill="#2b1b10" />
      <rect x="10" y="4" width="4" height="4" fill="#2b1b10" />
      <rect x="16" y="6" width="3" height="4" fill="#2b1b10" />
      <rect x="6" y="11" width="12" height="9" fill="#2b1b10" />
      <rect x="6" y="7" width="2" height="2" fill="#ff9ac2" />
      <rect x="11" y="5" width="2" height="2" fill="#ff9ac2" />
      <rect x="16" y="7" width="2" height="2" fill="#ff9ac2" />
      <rect x="7" y="12" width="10" height="7" fill="#d98b54" />
      <rect x="9" y="14" width="6" height="4" fill="#ff9ac2" />
    </svg>
  );
}

export function PlayerInventoryPortrait({
  activeItemId,
  appearance,
  equipment,
  backpackUnlocked = false,
  directionIndex = 0,
  className = 'w-20 h-24',
}: {
  activeItemId: ItemId | null;
  appearance?: CharacterAppearance;
  equipment?: Partial<EquipmentVisuals>;
  backpackUnlocked?: boolean;
  directionIndex?: number;
  className?: string;
}) {
  const norm = normalizeCharacterAppearance(appearance);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <CharacterPreviewCanvas
        appearance={norm}
        equipment={equipment}
        directionIndex={directionIndex}
        walking={false}
        autoSpin={false}
        backpackUnlocked={backpackUnlocked}
        showPedestal={false}
        className="w-full h-full object-contain"
      />
      {activeItemId && (
        <div className="absolute right-0 bottom-1 w-6 h-6 bg-[#fbf3df]/90 border border-[#754f30] flex items-center justify-center shadow-sm">
          <ItemIcon id={activeItemId} className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}

export function TitleEmblemSvg() {
  return (
    <svg viewBox="0 0 420 108" className="w-full h-auto" aria-label="Pradera Serena">
      <rect x="8" y="8" width="404" height="92" fill="#2b1b10" />
      <rect x="12" y="12" width="396" height="84" fill="#f4e6c3" />
      <rect x="16" y="16" width="388" height="76" fill="none" stroke="#c79a5e" strokeWidth="4" />
      <rect x="24" y="68" width="4" height="12" fill="#499c42" />
      <rect x="30" y="64" width="4" height="16" fill="#63bd50" />
      <rect x="36" y="70" width="4" height="10" fill="#499c42" />
      <rect x="380" y="70" width="4" height="10" fill="#499c42" />
      <rect x="386" y="64" width="4" height="16" fill="#63bd50" />
      <rect x="392" y="68" width="4" height="12" fill="#499c42" />
      <text
        x="210"
        y="55"
        textAnchor="middle"
        fill="#2b1b10"
        fontSize="36"
        fontWeight="700"
        letterSpacing="2"
        style={{ fontFamily: '"Pixelify Sans", monospace' }}
      >
        PRADERA SERENA
      </text>
      <text
        x="210"
        y="78"
        textAnchor="middle"
        fill="#597a3a"
        fontSize="14"
        fontWeight="600"
        letterSpacing="1.5"
        style={{ fontFamily: '"Pixelify Sans", monospace' }}
      >
        EXPLORA · RECOLECTA · SOBREVIVE
      </text>
    </svg>
  );
}
