import type { BiomeId, WorldGenConfig } from './types';
import {
  CLEARING_RADIUS_TILES,
  DEFAULT_WORLD_GEN_CONFIG,
  DEFAULT_WORLD_SEED,
  getBiomeAt,
  getMicroPoiReservationAt,
  getTileInfo,
  seededHash2D,
} from './world';

export const PRIMORDIAL_STONE_COUNT = 16;
export const PRIMORDIAL_STONE_MAX_HP = 750;
export const PRIMORDIAL_STONE_W = 7;
export const PRIMORDIAL_STONE_H = 5;

export interface PrimordialStoneLoreEntry {
  index: number;
  roman: string;
  biome: BiomeId;
  title: string;
  inscription: string;
  runeHex: string;
  glowHex: string;
  stoneTint: string;
}

export interface PrimordialStoneSite {
  index: number;
  roman: string;
  biome: BiomeId;
  title: string;
  tx: number;
  ty: number;
  w: number;
  h: number;
}

export const PRIMORDIAL_STONE_LORE: ReadonlyArray<PrimordialStoneLoreEntry> = [
  {
    index: 0,
    roman: 'I',
    biome: 'dawn_meadow',
    title: 'El Cielo Esmeralda',
    inscription:
      'Lo último que la humanidad contempló antes del silencio fue el cielo tornándose verde. Sin nubes ni trueno, una luz desconocida detuvo cada latido sobre la tierra.',
    runeHex: '#66f7c6',
    glowHex: '#8effda',
    stoneTint: '#4f6270',
  },
  {
    index: 1,
    roman: 'II',
    biome: 'dawn_meadow',
    title: 'Diez Mil Inviernos de Piedra',
    inscription:
      'Durante más de diez mil años permanecimos petrificados bajo esa claridad inmóvil. Torres, caminos y toda tecnología humana se deshicieron en polvo bajo el peso del tiempo.',
    runeHex: '#72f5b8',
    glowHex: '#9affcf',
    stoneTint: '#52656d',
  },
  {
    index: 2,
    roman: 'III',
    biome: 'mossy_ruins',
    title: 'Despertares Esporádicos',
    inscription:
      'Miles de humanos lograron romper la piedra de forma esporádica a lo largo de las eras, pero ninguno sobrevivió lo suficiente para levantar de nuevo algo duradero.',
    runeHex: '#66f29c',
    glowHex: '#96ffbe',
    stoneTint: '#4b6359',
  },
  {
    index: 3,
    roman: 'IV',
    biome: 'mossy_ruins',
    title: 'La Furia del Mundo Nuevo',
    inscription:
      'El planeta cambió en silencio: los insectos crecieron hasta volverse colosos y las bestias de la espesura adquirieron una violencia antinatural contra todo vestigio humano.',
    runeHex: '#5ee8a8',
    glowHex: '#8cffcb',
    stoneTint: '#465e57',
  },
  {
    index: 4,
    roman: 'V',
    biome: 'twilight_garden',
    title: 'Espectros del Ocaso',
    inscription:
      'Cuando cae la noche, fantasmas y espectros reclaman los bosques. Sus ecos vibran con la misma luz extraña que se apoderó del cielo y congeló nuestras vidas.',
    runeHex: '#94f7df',
    glowHex: '#bdffef',
    stoneTint: '#4d5873',
  },
  {
    index: 5,
    roman: 'VI',
    biome: 'twilight_garden',
    title: 'El Maná en la Sangre',
    inscription:
      'Una energía desconocida recorre ahora las piedras, las criaturas nocturnas y el interior de cada humano despierto: el maná. Perdimos todo, pero heredamos magia aún sin domar.',
    runeHex: '#7ef2ff',
    glowHex: '#b8f7ff',
    stoneTint: '#4a5570',
  },
  {
    index: 6,
    roman: 'VII',
    biome: 'golden_terrace',
    title: '¿Regalo o Maldición?',
    inscription:
      'Los sabios que tallaron estas estelas antes de caer dudaron siempre de su origen: ¿es el maná un regalo para sobrevivir en la oscuridad, o una condena marcada en nuestra carne?',
    runeHex: '#ffe278',
    glowHex: '#fff0ab',
    stoneTint: '#635c4e',
  },
  {
    index: 7,
    roman: 'VIII',
    biome: 'golden_terrace',
    title: 'Las Dieciséis Rocas Primogénitas',
    inscription:
      'Antes de que las ciudades fueran polvo, dieciséis Rocas Primogénitas brotaron como pilares colosales. Su piedra oscura no nació de la corteza de este mundo.',
    runeHex: '#ffd966',
    glowHex: '#ffeba3',
    stoneTint: '#665b4a',
  },
  {
    index: 8,
    roman: 'IX',
    biome: 'autumn_maple',
    title: 'El Filtro Milenario',
    inscription:
      'Al filtrarse el maná a través de las Rocas Primogénitas durante más de diez milenios, la energía se fue condensando capa tras capa en el corazón de cada región.',
    runeHex: '#ffaf66',
    glowHex: '#ffd1a3',
    stoneTint: '#5e504c',
  },
  {
    index: 9,
    roman: 'X',
    biome: 'autumn_maple',
    title: 'El Despertar de los Jefes',
    inscription:
      'Donde el maná filtrado se concentró sin medida, dio forma y voluntad a criaturas poderosas. Cada bioma engendró así guardianes nacidos de aquella luz primitiva.',
    runeHex: '#ff9d5c',
    glowHex: '#ffc59e',
    stoneTint: '#594b4a',
  },
  {
    index: 10,
    roman: 'XI',
    biome: 'frost_pine',
    title: 'Cicatrices de Ocho Biomas',
    inscription:
      'Hielos perpetuos, brumas pantanosas y cañones rojos quedaron divididos por el pulso de estas dieciséis estelas. Dos yacen en cada bioma como testigos mudos del cataclismo.',
    runeHex: '#84ecff',
    glowHex: '#bdf4ff',
    stoneTint: '#4d6073',
  },
  {
    index: 11,
    roman: 'XII',
    biome: 'frost_pine',
    title: 'Ecos del Destello',
    inscription:
      'En la pradera central aún resuena el primer sello. Quien invoque al Centinela del Destello verá cómo la piedra y el rayo obedecen a la misma fuerza antigua.',
    runeHex: '#7be3ff',
    glowHex: '#b3f0ff',
    stoneTint: '#485a6e',
  },
  {
    index: 12,
    roman: 'XIII',
    biome: 'misty_fen',
    title: 'Dureza Quebrantable',
    inscription:
      'Aunque su silencio parece eterno, un pico firme puede herir la corteza de las Rocas Primogénitas. Quien insista en golpearlas verá abrirse sus grietas luminosas.',
    runeHex: '#6df5bd',
    glowHex: '#a3ffda',
    stoneTint: '#425959',
  },
  {
    index: 13,
    roman: 'XIV',
    biome: 'misty_fen',
    title: 'La Promesa de la Ciencia',
    inscription:
      'Solo un sabio capaz de unir el saber perdido de la humanidad con la energía recién nacida comprenderá por qué las estrellas tornaron su brillo hacia nosotros.',
    runeHex: '#63e8b5',
    glowHex: '#9effda',
    stoneTint: '#3f5457',
  },
  {
    index: 14,
    roman: 'XV',
    biome: 'red_canyon',
    title: 'Aliento de Otra Dimensión',
    inscription:
      'La luz verde no era de este cielo. Nuestro mundo fue alcanzado por el roce de una dimensión distinta, hostil y peligrosa, que derramó su maná sobre la superficie.',
    runeHex: '#ff7894',
    glowHex: '#ffb0c2',
    stoneTint: '#5c454a',
  },
  {
    index: 15,
    roman: 'XVI',
    biome: 'red_canyon',
    title: 'El Báculo del Inframundo',
    inscription:
      'Cuando caiga la decimosexta Roca Primogénita, su esencia convergerá en el Báculo del Inframundo: la reliquia destinada a abrir el paso hacia aquel reino hostil.',
    runeHex: '#e67aff',
    glowHex: '#f5b8ff',
    stoneTint: '#524059',
  },
];

export function getPrimordialStoneLore(index: number): PrimordialStoneLoreEntry {
  const safeIdx = ((Math.floor(index) % PRIMORDIAL_STONE_COUNT) + PRIMORDIAL_STONE_COUNT) % PRIMORDIAL_STONE_COUNT;
  return PRIMORDIAL_STONE_LORE[safeIdx];
}

const stoneSitesCache = new Map<number, PrimordialStoneSite[]>();

function isCleanMonumentFootprint(
  tx: number,
  ty: number,
  seed: number,
  config: WorldGenConfig,
  placed: PrimordialStoneSite[],
  minStoneSpacing: number,
): boolean {
  const cx = tx + PRIMORDIAL_STONE_W * 0.5;
  const cy = ty + PRIMORDIAL_STONE_H * 0.5;
  if (Math.hypot(cx, cy) < Math.max(105, CLEARING_RADIUS_TILES + 85)) {
    return false;
  }
  for (const prev of placed) {
    const px = prev.tx + prev.w * 0.5;
    const py = prev.ty + prev.h * 0.5;
    if (Math.hypot(cx - px, cy - py) < minStoneSpacing) {
      return false;
    }
  }
  // Require a dry, site-free margin around the 7x5 colossal monument base
  for (let py = ty - 2; py <= ty + PRIMORDIAL_STONE_H + 1; py++) {
    for (let px = tx - 1; px <= tx + PRIMORDIAL_STONE_W; px++) {
      const info = getTileInfo(px, py, seed, config);
      if (info.terrain === 'water' || info.terrain === 'bridge') return false;
      if (info.siteReservation) return false;
      if (getMicroPoiReservationAt(px, py, seed, config)) return false;
    }
  }
  return true;
}

function findStonePlacement(
  lore: PrimordialStoneLoreEntry,
  seed: number,
  config: WorldGenConfig,
  placed: PrimordialStoneSite[],
): PrimordialStoneSite {
  const targetBiome = lore.biome;
  const baseAngle = seededHash2D(lore.index * 37 + 11, lore.index * 53 + 29, seed + 9901) * Math.PI * 2;
  const isFirstMeadow = lore.index === 0;
  const isSecondMeadow = lore.index === 1;

  const minR = isFirstMeadow ? 130 : isSecondMeadow ? 210 : 165;
  const maxR = isFirstMeadow ? 860 : isSecondMeadow ? 960 : 940;
  const rStep = isFirstMeadow || isSecondMeadow ? 8 : 12;
  const angleSamples = isFirstMeadow || isSecondMeadow ? 40 : 36;
  const minSpacing = isFirstMeadow ? 120 : isSecondMeadow ? 140 : 130;

  const firstMeadow = placed[0];

  for (const strictSpacing of [minSpacing, 80, 42]) {
    for (let r = minR; r <= maxR; r += rStep) {
      for (let aIdx = 0; aIdx < angleSamples; aIdx++) {
        const angle = baseAngle + (aIdx / angleSamples) * Math.PI * 2;
        const tx = Math.round(Math.cos(angle) * r);
        const ty = Math.round(Math.sin(angle) * r);

        if (isSecondMeadow && firstMeadow) {
          // Place second dawn_meadow stone broadly opposite the first one
          const dot = tx * firstMeadow.tx + ty * firstMeadow.ty;
          if (strictSpacing >= minSpacing && dot > 0) continue;
        }

        if (getBiomeAt(tx + 3, ty + 2, seed) !== targetBiome) continue;

        // Probe local offsets around the ring point so lakes/POIs don't block an otherwise ideal biome spot
        for (let oy = -4; oy <= 4; oy += 4) {
          for (let ox = -4; ox <= 4; ox += 4) {
            const cTx = tx + ox;
            const cTy = ty + oy;
            if (getBiomeAt(cTx + 3, cTy + 2, seed) !== targetBiome) continue;
            if (isCleanMonumentFootprint(cTx, cTy, seed, config, placed, strictSpacing)) {
              return {
                index: lore.index,
                roman: lore.roman,
                biome: lore.biome,
                title: lore.title,
                tx: cTx,
                ty: cTy,
                w: PRIMORDIAL_STONE_W,
                h: PRIMORDIAL_STONE_H,
              };
            }
          }
        }
      }
    }
  }

  // Fallback outward spiral strictly outside the starter camp region
  for (let r = 110; r <= 1600; r += 8) {
    for (let aIdx = 0; aIdx < 40; aIdx++) {
      const angle = baseAngle + (aIdx / 40) * Math.PI * 2;
      const cTx = Math.round(Math.cos(angle) * r);
      const cTy = Math.round(Math.sin(angle) * r);
      if (getBiomeAt(cTx + 3, cTy + 2, seed) !== targetBiome) continue;
      if (isCleanMonumentFootprint(cTx, cTy, seed, config, placed, 24)) {
        return {
          index: lore.index,
          roman: lore.roman,
          biome: lore.biome,
          title: lore.title,
          tx: cTx,
          ty: cTy,
          w: PRIMORDIAL_STONE_W,
          h: PRIMORDIAL_STONE_H,
        };
      }
    }
  }

  // Last-resort safe coordinate far from spawn
  const fallbackAngle = (lore.index / PRIMORDIAL_STONE_COUNT) * Math.PI * 2;
  const fallbackR = 140 + lore.index * 24;
  return {
    index: lore.index,
    roman: lore.roman,
    biome: lore.biome,
    title: lore.title,
    tx: Math.round(Math.cos(fallbackAngle) * fallbackR),
    ty: Math.round(Math.sin(fallbackAngle) * fallbackR),
    w: PRIMORDIAL_STONE_W,
    h: PRIMORDIAL_STONE_H,
  };
}

export function getPrimordialStoneSites(
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): ReadonlyArray<PrimordialStoneSite> {
  // Default config uses fast per-seed cache; custom configs compute cleanly without polluting default cache
  const isDefaultConfig =
    config.enabledSiteKinds.length === DEFAULT_WORLD_GEN_CONFIG.enabledSiteKinds.length &&
    config.enabledSiteKinds.every((k, i) => DEFAULT_WORLD_GEN_CONFIG.enabledSiteKinds[i] === k);

  if (isDefaultConfig) {
    const cached = stoneSitesCache.get(seed);
    if (cached) return cached;
  }

  const placed: PrimordialStoneSite[] = [];
  for (const lore of PRIMORDIAL_STONE_LORE) {
    placed.push(findStonePlacement(lore, seed, config, placed));
  }

  if (isDefaultConfig) {
    if (stoneSitesCache.size >= 8) {
      const oldest = stoneSitesCache.keys().next().value;
      if (oldest !== undefined) stoneSitesCache.delete(oldest);
    }
    stoneSitesCache.set(seed, placed);
  }
  return placed;
}
