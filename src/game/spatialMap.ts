const TILE_KEY_BIAS = 33554432; // 2^25
const TILE_KEY_STRIDE = 67108864; // 2^26 (max value ~4.5e15 < Number.MAX_SAFE_INTEGER)

const CHUNK_KEY_BIAS = 2097152; // 2^21
const CHUNK_KEY_STRIDE = 4194304; // 2^22

export function packTileKey(tx: number, ty: number): number {
  return (tx + TILE_KEY_BIAS) * TILE_KEY_STRIDE + (ty + TILE_KEY_BIAS);
}

export function unpackTileKeyTx(packed: number): number {
  return Math.floor(packed / TILE_KEY_STRIDE) - TILE_KEY_BIAS;
}

export function unpackTileKeyTy(packed: number): number {
  return (packed % TILE_KEY_STRIDE) - TILE_KEY_BIAS;
}

export function packChunkKey(cx: number, cy: number): number {
  return (cx + CHUNK_KEY_BIAS) * CHUNK_KEY_STRIDE + (cy + CHUNK_KEY_BIAS);
}

export function formatPackedTileKey(packed: number): string {
  const tx = Math.floor(packed / TILE_KEY_STRIDE) - TILE_KEY_BIAS;
  const ty = (packed % TILE_KEY_STRIDE) - TILE_KEY_BIAS;
  return `${tx},${ty}`;
}

let parsedTx = 0;
let parsedTy = 0;

function parseTileKeyInto(key: string): boolean {
  const len = key.length;
  if (len < 3) return false;

  let i = 0;
  let negX = false;
  let c = key.charCodeAt(0);
  if (c === 45) {
    negX = true;
    i = 1;
    if (i >= len) return false;
    c = key.charCodeAt(1);
  }
  if (c < 48 || c > 57) return false;
  if (c === 48 && (i + 1 >= len || key.charCodeAt(i + 1) !== 44)) return false;

  let x = c - 48;
  i++;
  while (i < len) {
    c = key.charCodeAt(i);
    if (c === 44) break;
    if (c < 48 || c > 57) return false;
    x = x * 10 + (c - 48);
    i++;
  }
  if (i >= len || key.charCodeAt(i) !== 44) return false;
  i++;
  if (i >= len) return false;

  let negY = false;
  c = key.charCodeAt(i);
  if (c === 45) {
    negY = true;
    i++;
    if (i >= len) return false;
    c = key.charCodeAt(i);
  }
  if (c < 48 || c > 57) return false;
  if (c === 48 && i + 1 < len) return false;

  let y = c - 48;
  i++;
  while (i < len) {
    c = key.charCodeAt(i);
    if (c < 48 || c > 57) return false;
    y = y * 10 + (c - 48);
    i++;
  }

  if (negX) {
    if (x === 0) return false;
    x = -x;
  }
  if (negY) {
    if (y === 0) return false;
    y = -y;
  }

  if (x < -33554431 || x > 33554431 || y < -33554431 || y > 33554431) {
    return false;
  }
  parsedTx = x;
  parsedTy = y;
  return true;
}

export class TileGridMap<V> extends Map<string, V> {
  private readonly byNum = new Map<number, V>();
  private readonly chunks = new Map<number, Map<number, V>>();
  private readonly fallback = new Map<string, V>();
  private _mutationVersion = 0;

  get mutationVersion(): number {
    return this._mutationVersion;
  }

  constructor(entries?: Iterable<readonly [string, V]> | null) {
    super();
    if (entries) {
      for (const [k, v] of entries) {
        this.set(k, v);
      }
    }
  }

  override get size(): number {
    return this.byNum.size + this.fallback.size;
  }

  getAt(tx: number, ty: number): V | undefined {
    return this.byNum.get(packTileKey(tx, ty));
  }

  hasAt(tx: number, ty: number): boolean {
    return this.byNum.has(packTileKey(tx, ty));
  }

  setAt(tx: number, ty: number, value: V): this {
    const nKey = packTileKey(tx, ty);
    this.byNum.set(nKey, value);
    const cKey = packChunkKey(tx >> 4, ty >> 4);
    let bucket = this.chunks.get(cKey);
    if (!bucket) {
      bucket = new Map<number, V>();
      this.chunks.set(cKey, bucket);
    }
    bucket.set(nKey, value);
    this._mutationVersion++;
    return this;
  }

  deleteAt(tx: number, ty: number): boolean {
    const nKey = packTileKey(tx, ty);
    if (!this.byNum.delete(nKey)) return false;
    const cKey = packChunkKey(tx >> 4, ty >> 4);
    const bucket = this.chunks.get(cKey);
    if (bucket) {
      bucket.delete(nKey);
      if (bucket.size === 0) {
        this.chunks.delete(cKey);
      }
    }
    this._mutationVersion++;
    return true;
  }

  forEachInTileRange(
    minTx: number,
    minTy: number,
    maxTx: number,
    maxTy: number,
    visitor: (value: V) => void,
  ): void {
    const minCx = minTx >> 4;
    const maxCx = maxTx >> 4;
    const minCy = minTy >> 4;
    const maxCy = maxTy >> 4;
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.chunks.get(packChunkKey(cx, cy));
        if (!bucket) continue;
        for (const v of bucket.values()) {
          visitor(v);
        }
      }
    }
    if (this.fallback.size > 0) {
      for (const v of this.fallback.values()) {
        visitor(v);
      }
    }
  }

  forEachInTileRangeBreakable(
    minTx: number,
    minTy: number,
    maxTx: number,
    maxTy: number,
    visitor: (value: V) => boolean | void,
  ): void {
    const minCx = minTx >> 4;
    const maxCx = maxTx >> 4;
    const minCy = minTy >> 4;
    const maxCy = maxTy >> 4;
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.chunks.get(packChunkKey(cx, cy));
        if (!bucket) continue;
        for (const v of bucket.values()) {
          if (visitor(v) === true) return;
        }
      }
    }
    if (this.fallback.size > 0) {
      for (const v of this.fallback.values()) {
        if (visitor(v) === true) return;
      }
    }
  }

  override get(key: string): V | undefined {
    if (parseTileKeyInto(key)) {
      return this.byNum.get(packTileKey(parsedTx, parsedTy));
    }
    return this.fallback.get(key);
  }

  override has(key: string): boolean {
    if (parseTileKeyInto(key)) {
      return this.byNum.has(packTileKey(parsedTx, parsedTy));
    }
    return this.fallback.has(key);
  }

  override set(key: string, value: V): this {
    if (parseTileKeyInto(key)) {
      return this.setAt(parsedTx, parsedTy, value);
    }
    this.fallback.set(key, value);
    this._mutationVersion++;
    return this;
  }

  override delete(key: string): boolean {
    if (parseTileKeyInto(key)) {
      return this.deleteAt(parsedTx, parsedTy);
    }
    const deleted = this.fallback.delete(key);
    if (deleted) this._mutationVersion++;
    return deleted;
  }

  override clear(): void {
    this.byNum.clear();
    this.chunks.clear();
    this.fallback.clear();
    this._mutationVersion++;
  }

  override *keys(): MapIterator<string> {
    for (const packed of this.byNum.keys()) {
      yield formatPackedTileKey(packed);
    }
    for (const k of this.fallback.keys()) {
      yield k;
    }
  }

  override values(): MapIterator<V> {
    if (this.fallback.size === 0) {
      return this.byNum.values();
    }
    return this.valuesWithFallback();
  }

  private *valuesWithFallback(): MapIterator<V> {
    yield* this.byNum.values();
    yield* this.fallback.values();
  }

  override *entries(): MapIterator<[string, V]> {
    for (const [packed, v] of this.byNum) {
      yield [formatPackedTileKey(packed), v];
    }
    for (const entry of this.fallback) {
      yield entry;
    }
  }

  override [Symbol.iterator](): MapIterator<[string, V]> {
    return this.entries();
  }

  override forEach(
    callbackfn: (value: V, key: string, map: Map<string, V>) => void,
    thisArg?: unknown,
  ): void {
    for (const [packed, v] of this.byNum) {
      callbackfn.call(thisArg, v, formatPackedTileKey(packed), this);
    }
    for (const [k, v] of this.fallback) {
      callbackfn.call(thisArg, v, k, this);
    }
  }
}

export class TileCoordSet extends Set<string> {
  private readonly byNum = new Set<number>();
  private readonly fallback = new Set<string>();

  constructor(values?: Iterable<string> | null) {
    super();
    if (values) {
      for (const v of values) {
        this.add(v);
      }
    }
  }

  override get size(): number {
    return this.byNum.size + this.fallback.size;
  }

  hasAt(tx: number, ty: number): boolean {
    return this.byNum.has(packTileKey(tx, ty));
  }

  addAt(tx: number, ty: number): this {
    this.byNum.add(packTileKey(tx, ty));
    return this;
  }

  deleteAt(tx: number, ty: number): boolean {
    return this.byNum.delete(packTileKey(tx, ty));
  }

  packedValues(): SetIterator<number> {
    return this.byNum.values();
  }

  deletePacked(packed: number): boolean {
    return this.byNum.delete(packed);
  }

  override has(key: string): boolean {
    if (parseTileKeyInto(key)) {
      return this.byNum.has(packTileKey(parsedTx, parsedTy));
    }
    return this.fallback.has(key);
  }

  override add(key: string): this {
    if (parseTileKeyInto(key)) {
      this.byNum.add(packTileKey(parsedTx, parsedTy));
      return this;
    }
    this.fallback.add(key);
    return this;
  }

  override delete(key: string): boolean {
    if (parseTileKeyInto(key)) {
      return this.byNum.delete(packTileKey(parsedTx, parsedTy));
    }
    return this.fallback.delete(key);
  }

  override clear(): void {
    this.byNum.clear();
    this.fallback.clear();
  }

  override *values(): SetIterator<string> {
    for (const packed of this.byNum) {
      yield formatPackedTileKey(packed);
    }
    for (const k of this.fallback) {
      yield k;
    }
  }

  override keys(): SetIterator<string> {
    return this.values();
  }

  override *entries(): SetIterator<[string, string]> {
    for (const packed of this.byNum) {
      const k = formatPackedTileKey(packed);
      yield [k, k];
    }
    for (const k of this.fallback) {
      yield [k, k];
    }
  }

  override [Symbol.iterator](): SetIterator<string> {
    return this.values();
  }

  override forEach(
    callbackfn: (value: string, value2: string, set: Set<string>) => void,
    thisArg?: unknown,
  ): void {
    for (const packed of this.byNum) {
      const k = formatPackedTileKey(packed);
      callbackfn.call(thisArg, k, k, this);
    }
    for (const k of this.fallback) {
      callbackfn.call(thisArg, k, k, this);
    }
  }
}

export function tileMapGet<V>(map: Map<string, V>, tx: number, ty: number): V | undefined {
  if (map instanceof TileGridMap) {
    return map.getAt(tx, ty);
  }
  return map.get(`${tx},${ty}`);
}

export function tileMapHas<V>(map: Map<string, V>, tx: number, ty: number): boolean {
  if (map instanceof TileGridMap) {
    return map.hasAt(tx, ty);
  }
  return map.has(`${tx},${ty}`);
}

export function tileMapSet<V>(map: Map<string, V>, tx: number, ty: number, value: V): void {
  if (map instanceof TileGridMap) {
    map.setAt(tx, ty, value);
  } else {
    map.set(`${tx},${ty}`, value);
  }
}

export function tileMapDelete<V>(map: Map<string, V>, tx: number, ty: number): boolean {
  if (map instanceof TileGridMap) {
    return map.deleteAt(tx, ty);
  }
  return map.delete(`${tx},${ty}`);
}

export function forEachTileMapInRange<V>(
  map: Map<string, V>,
  minTx: number,
  minTy: number,
  maxTx: number,
  maxTy: number,
  visitor: (value: V) => void,
): void {
  if (map instanceof TileGridMap) {
    map.forEachInTileRange(minTx, minTy, maxTx, maxTy, visitor);
    return;
  }
  for (const v of map.values()) {
    visitor(v);
  }
}

export function forEachTileMapInRangeBreakable<V>(
  map: Map<string, V>,
  minTx: number,
  minTy: number,
  maxTx: number,
  maxTy: number,
  visitor: (value: V) => boolean | void,
): void {
  if (map instanceof TileGridMap) {
    map.forEachInTileRangeBreakable(minTx, minTy, maxTx, maxTy, visitor);
    return;
  }
  for (const v of map.values()) {
    if (visitor(v) === true) return;
  }
}

export function tileSetHas(set: Set<string>, tx: number, ty: number): boolean {
  if (set instanceof TileCoordSet) {
    return set.hasAt(tx, ty);
  }
  return set.has(`${tx},${ty}`);
}

export function tileSetAdd(set: Set<string>, tx: number, ty: number): void {
  if (set instanceof TileCoordSet) {
    set.addAt(tx, ty);
  } else {
    set.add(`${tx},${ty}`);
  }
}

export function tileSetDelete(set: Set<string>, tx: number, ty: number): boolean {
  if (set instanceof TileCoordSet) {
    return set.deleteAt(tx, ty);
  }
  return set.delete(`${tx},${ty}`);
}
