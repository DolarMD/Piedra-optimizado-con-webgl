import {
  type BaseOutfitStyle,
  type BodyBuild,
  type CharacterAppearance,
  type EyeStyle,
  type FaceDetailStyle,
  type FacialHairStyle,
  type HairStyle,
  type StarterHatStyle,
  normalizeCharacterAppearance,
} from './profiles';
import { ITEM_DEFINITIONS } from './items';
import type { EquipmentVisuals } from './types';

export interface ResolvedPlayerVisualParts {
  hatColor: string;
  hatCrownColor: string;
  hatBandColor: string;
  shirtColor: string;
  shirtShade: string;
  skinColor: string;
  skinShade: string;
  pantsColor: string;
  bootColor: string;
  hairColor: string;
  hairHighlight: string;
  hairShade: string;
  hairStyle: HairStyle;
  eyeStyle: EyeStyle;
  eyeColor: string;
  facialHair: FacialHairStyle;
  faceDetail: FaceDetailStyle;
  bodyBuild: BodyBuild;
  baseOutfitStyle: BaseOutfitStyle;
  starterHat: StarterHatStyle;
  equipment: EquipmentVisuals;
}

export function shadeHexColor(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (!Number.isFinite(num)) return hex;
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function resolvePlayerVisualParts(
  appearance: Partial<CharacterAppearance>,
  backpackUnlocked: boolean,
  equipment?: Partial<EquipmentVisuals>,
): ResolvedPlayerVisualParts {
  const norm = normalizeCharacterAppearance(appearance);
  const eq: EquipmentVisuals = {
    head: equipment?.head ?? 'none',
    chest: equipment?.chest ?? 'none',
    boots: equipment?.boots ?? 'none',
    cape: equipment?.cape ?? 'none',
    scarf: equipment?.scarf ?? 'none',
    goggles: Boolean(equipment?.goggles),
    belt: Boolean(equipment?.belt),
    backpack: equipment?.backpack ?? backpackUnlocked,
  };

  let shirtColor = norm.shirtColor;
  let baseOutfitStyle: BaseOutfitStyle = norm.baseOutfitStyle;
  const chestDef = eq.chest !== 'none' ? ITEM_DEFINITIONS[eq.chest] : undefined;
  if (chestDef?.armorColors) {
    shirtColor = chestDef.armorColors.main;
    baseOutfitStyle = 'tunic';
  } else if (eq.chest === 'traveler_tunic') {
    shirtColor = '#4f9154';
    baseOutfitStyle = 'tunic';
  } else if (eq.chest === 'wool_sweater') {
    shirtColor = '#ebe3cf';
    baseOutfitStyle = 'simple';
  } else if (eq.chest === 'leather_vest') {
    shirtColor = '#8c5330';
    baseOutfitStyle = 'vest';
  } else if (eq.chest === 'mage_robe') {
    shirtColor = '#4d3a8a';
    baseOutfitStyle = 'tunic';
  }

  let pantsColor = norm.pantsColor;
  let bootColor = norm.bootColor;
  const bootsDef = eq.boots !== 'none' ? ITEM_DEFINITIONS[eq.boots] : undefined;
  if (bootsDef?.armorColors) {
    pantsColor = bootsDef.armorColors.shade;
    bootColor = bootsDef.armorColors.main;
  } else if (eq.boots === 'cloth_pants') {
    pantsColor = '#4e6f94';
    bootColor = '#5e3c24';
  } else if (eq.boots === 'field_boots') {
    bootColor = '#8c5330';
  } else if (eq.boots === 'leather_boots') {
    bootColor = '#784222';
  }

  let hatColor = norm.hatColor;
  let hatBandColor = norm.hatBandColor;
  const headDef = eq.head !== 'none' ? ITEM_DEFINITIONS[eq.head] : undefined;
  if (headDef?.armorColors) {
    hatColor = headDef.armorColors.main;
    hatBandColor = headDef.armorColors.shade;
  } else if (eq.head === 'straw_hat') {
    hatColor = '#e6be5a';
    hatBandColor = '#c9453e';
  } else if (eq.head === 'beret') {
    hatColor = '#a63848';
    hatBandColor = '#6e1e2b';
  } else if (eq.head === 'hunter_cap') {
    hatColor = '#4a7a42';
    hatBandColor = '#e8c458';
  } else if (eq.head === 'leather_cap') {
    hatColor = '#9e5e34';
    hatBandColor = '#4f3220';
  } else if (eq.head === 'flower_crown') {
    hatColor = '#59b84d';
    hatBandColor = '#ff7da3';
  } else if (eq.head === 'miner_helmet') {
    hatColor = '#e8b338';
    hatBandColor = '#75f7ff';
  } else if (eq.head === 'wizard_hat') {
    hatColor = '#5b4299';
    hatBandColor = '#ffd54f';
  }

  const starterHat: StarterHatStyle = eq.head !== 'none' ? 'straw' : norm.starterHat;

  return {
    hatColor,
    hatCrownColor: shadeHexColor(hatColor, 1.1),
    hatBandColor,
    shirtColor,
    shirtShade: shadeHexColor(shirtColor, 0.78),
    skinColor: norm.skinColor,
    skinShade: shadeHexColor(norm.skinColor, 0.84),
    pantsColor,
    bootColor,
    hairColor: norm.hairColor,
    hairHighlight: shadeHexColor(norm.hairColor, 1.18),
    hairShade: shadeHexColor(norm.hairColor, 0.72),
    hairStyle: norm.hairStyle,
    eyeStyle: norm.eyeStyle,
    eyeColor: norm.eyeColor,
    facialHair: norm.facialHair,
    faceDetail: norm.faceDetail,
    bodyBuild: norm.bodyBuild,
    baseOutfitStyle,
    starterHat,
    equipment: eq,
  };
}

export interface DrawCharacterOptions {
  appearance: Partial<CharacterAppearance>;
  facingAngle: number;
  walkDistance: number;
  squashX?: number;
  squashY?: number;
  flash?: boolean;
  isDashing?: boolean;
  seatedInBoat?: boolean;
  backpackUnlocked?: boolean;
  equipment?: Partial<EquipmentVisuals>;
  snapFn?: (v: number) => number;
  bodyOnly?: boolean;
}

export function drawCharacterModel(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  opts: DrawCharacterOptions,
): void {
  const snapFn = opts.snapFn ?? ((v: number) => Math.round(v));
  const parts = resolvePlayerVisualParts(
    opts.appearance,
    Boolean(opts.backpackUnlocked),
    opts.equipment,
  );
  const flash = Boolean(opts.flash);
  const seated = Boolean(opts.seatedInBoat);
  const stride = seated ? 0 : Math.sin(opts.walkDistance * 0.2);
  const bob = seated ? 0 : opts.isDashing ? 1 : 0;

  // Ground shadow
  if (!seated && !opts.bodyOnly) {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.32)';
    ctx.fillRect(sx - 6, sy + 1, 12, 4);
  }

  const dirX = Math.cos(opts.facingAngle);
  const dirY = Math.sin(opts.facingAngle);
  const facingBack = dirY < -0.35;
  const facingSide = Math.abs(dirX) > 0.55;
  const sideSign = dirX >= 0 ? 1 : -1;

  // Body build geometry
  const torsoHalfW = parts.bodyBuild === 'compact' ? 3 : parts.bodyBuild === 'athletic' ? 5 : 4;
  const torsoW = torsoHalfW * 2;
  const torsoShiftY = parts.bodyBuild === 'compact' ? 1 : 0;

  // 1. Modular Articulated Boots / Greaves (hidden while seated inside boat hull)
  if (!seated) {
    const footSpread = parts.bodyBuild === 'compact' ? 3 : 4;
    const strideDx = Math.round(dirX * stride * 1.6);
    const strideDy = Math.round(dirY * stride * 0.9);
    const leftFootX = sx - footSpread + strideDx;
    const leftFootY = sy - 2 + strideDy;
    const rightFootX = sx + (footSpread - 3) - strideDx;
    const rightFootY = sy - 2 - strideDy;

    ctx.fillStyle = '#24150c';
    ctx.fillRect(leftFootX, leftFootY, 3, 4);
    ctx.fillRect(rightFootX, rightFootY, 3, 4);
    ctx.fillStyle = flash ? '#ffffff' : parts.bootColor;
    ctx.fillRect(leftFootX, leftFootY + 1, 3, 2);
    ctx.fillRect(rightFootX, rightFootY + 1, 3, 2);
    const bootsArmorColors =
      parts.equipment.boots !== 'none'
        ? ITEM_DEFINITIONS[parts.equipment.boots]?.armorColors
        : undefined;
    if (!flash && bootsArmorColors) {
      ctx.fillStyle = bootsArmorColors.light;
      ctx.fillRect(leftFootX, leftFootY, 2, 1);
      ctx.fillRect(rightFootX, rightFootY, 2, 1);
    }
  }

  ctx.save();
  ctx.translate(sx, snapFn(sy - bob + torsoShiftY));
  ctx.scale(opts.squashX ?? 1, opts.squashY ?? 1);

  const drawCapeLayer = (behindTorso: boolean) => {
    const cape = parts.equipment.cape;
    if (!cape || cape === 'none') return;
    const capeColors = ITEM_DEFINITIONS[cape]?.armorColors;
    const capeMain =
      capeColors?.main ??
      (cape === 'royal_cape' ? '#b33447' : cape === 'leaf_cloak' ? '#4da348' : '#4a7a42');
    const capeTrim =
      capeColors?.trim ??
      (cape === 'royal_cape' ? '#ffd54f' : cape === 'leaf_cloak' ? '#85db6e' : '#8f5934');
    const capeHem =
      capeColors?.shade ??
      (cape === 'royal_cape' ? '#faf4e6' : cape === 'leaf_cloak' ? '#2b6327' : '#2d4d27');
    const sway = Math.round(stride * 0.9);

    if (behindTorso) {
      if (facingSide) {
        const cx = sideSign > 0 ? -torsoHalfW - 3 : torsoHalfW;
        ctx.fillStyle = '#24150c';
        ctx.fillRect(cx, -9, 3, 9);
        ctx.fillStyle = flash ? '#ffffff' : capeMain;
        ctx.fillRect(cx + (sideSign > 0 ? 1 : 0), -8, 2, 7);
        ctx.fillStyle = flash ? '#ffffff' : capeHem;
        ctx.fillRect(cx + (sideSign > 0 ? 1 : 0), -2, 2, 1);
      } else {
        ctx.fillStyle = '#24150c';
        ctx.fillRect(-torsoHalfW - 2, -9, torsoW + 4, 8);
        ctx.fillStyle = flash ? '#ffffff' : capeMain;
        ctx.fillRect(-torsoHalfW - 1, -8, torsoW + 2, 6);
        ctx.fillStyle = flash ? '#ffffff' : capeHem;
        ctx.fillRect(-torsoHalfW - 1, -3, torsoW + 2, 1);
      }
    } else {
      ctx.fillStyle = '#24150c';
      ctx.fillRect(-torsoHalfW - 2, -10, torsoW + 4, 10);
      ctx.fillStyle = flash ? '#ffffff' : capeMain;
      ctx.fillRect(-torsoHalfW - 1, -9, torsoW + 2, 8);
      if (!flash) {
        ctx.fillStyle = capeTrim;
        ctx.fillRect(-torsoHalfW - 1, -9, torsoW + 2, 1);
        ctx.fillStyle = capeHem;
        ctx.fillRect(-torsoHalfW - 1 + sway, -2, torsoW + 2, 1);
      }
    }
  };

  const drawBackpackLayer = (behindTorso: boolean) => {
    if (!parts.equipment.backpack) return;
    if (behindTorso) {
      const bx = facingSide
        ? sideSign > 0
          ? -torsoHalfW - 3
          : torsoHalfW - 1
        : -torsoHalfW - 2;
      ctx.fillStyle = '#24150c';
      ctx.fillRect(bx, -10, 4, 6);
      ctx.fillStyle = flash ? '#ffffff' : '#9c5c30';
      ctx.fillRect(bx + 1, -9, 2, 4);
    } else {
      ctx.fillStyle = '#24150c';
      ctx.fillRect(-5, -11, 10, 8);
      ctx.fillStyle = flash ? '#ffffff' : '#9c5c30';
      ctx.fillRect(-4, -10, 8, 6);
      ctx.fillStyle = '#73401e';
      ctx.fillRect(-4, -7, 8, 1);
      ctx.fillStyle = '#ffd466';
      ctx.fillRect(-1, -7, 2, 2);
    }
  };

  if (!facingBack) {
    drawCapeLayer(true);
    drawBackpackLayer(true);
  }

  // 2. Modular Torso + Outfit / Armor Style
  ctx.fillStyle = '#24150c';
  ctx.fillRect(-torsoHalfW - 1, -10, torsoW + 2, 9);

  const chestArmorColors =
    parts.equipment.chest !== 'none'
      ? ITEM_DEFINITIONS[parts.equipment.chest]?.armorColors
      : undefined;
  if (flash) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-torsoHalfW, -9, torsoW, 8);
  } else if (chestArmorColors) {
    ctx.fillStyle = parts.shirtColor;
    ctx.fillRect(-torsoHalfW, -9, torsoW, 6);
    ctx.fillStyle = chestArmorColors.light;
    ctx.fillRect(-torsoHalfW, -9, torsoW, 1);
    ctx.fillRect(-torsoHalfW + 1, -8, Math.max(2, torsoW - 2), 2);
    ctx.fillStyle = parts.shirtShade;
    ctx.fillRect(-torsoHalfW, -4, torsoW, 1);
    if (!facingBack && chestArmorColors.trim) {
      ctx.fillStyle = chestArmorColors.trim;
      ctx.fillRect(-1, -5, 2, 1);
    }
    ctx.fillStyle = parts.pantsColor;
    ctx.fillRect(-torsoHalfW, -3, torsoW, 2);
  } else if (parts.equipment.chest === 'mage_robe') {
    ctx.fillStyle = parts.shirtColor;
    ctx.fillRect(-torsoHalfW, -9, torsoW, 8);
    ctx.fillStyle = '#7f66cf';
    ctx.fillRect(-torsoHalfW + 1, -9, Math.max(2, torsoW - 2), 2);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(-torsoHalfW, -4, torsoW, 1);
    ctx.fillRect(-torsoHalfW, -2, torsoW, 1);
  } else if (parts.equipment.chest === 'wool_sweater') {
    ctx.fillStyle = parts.shirtColor;
    ctx.fillRect(-torsoHalfW, -9, torsoW, 5);
    ctx.fillStyle = '#c94c4c';
    ctx.fillRect(-torsoHalfW, -6, torsoW, 1);
    ctx.fillStyle = '#b5ab94';
    ctx.fillRect(-torsoHalfW, -4, torsoW, 1);
    ctx.fillStyle = parts.pantsColor;
    ctx.fillRect(-torsoHalfW, -3, torsoW, 2);
  } else {
    if (parts.baseOutfitStyle === 'overalls') {
      // Undershirt
      ctx.fillStyle = '#efe5cf';
      ctx.fillRect(-torsoHalfW, -9, torsoW, 5);
      // Overalls bib & straps
      ctx.fillStyle = parts.shirtColor;
      ctx.fillRect(-torsoHalfW + 1, -7, torsoW - 2, 3);
      ctx.fillRect(-torsoHalfW + 1, -9, 2, 3);
      ctx.fillRect(torsoHalfW - 3, -9, 2, 3);
      ctx.fillStyle = parts.shirtShade;
      ctx.fillRect(-torsoHalfW, -4, torsoW, 1);
      if (!facingBack) {
        ctx.fillStyle = '#ffd466';
        ctx.fillRect(-torsoHalfW + 1, -7, 1, 1);
        ctx.fillRect(torsoHalfW - 2, -7, 1, 1);
      }
      ctx.fillStyle = parts.pantsColor;
      ctx.fillRect(-torsoHalfW, -3, torsoW, 2);
    } else if (parts.baseOutfitStyle === 'vest') {
      // Inner shirt
      ctx.fillStyle = '#efe5cf';
      ctx.fillRect(-torsoHalfW, -9, torsoW, 5);
      // Outer open vest panels
      ctx.fillStyle = parts.shirtColor;
      if (facingBack) {
        ctx.fillRect(-torsoHalfW, -9, torsoW, 5);
      } else {
        const panelW = Math.max(2, torsoHalfW - 1);
        ctx.fillRect(-torsoHalfW, -9, panelW, 5);
        ctx.fillRect(torsoHalfW - panelW, -9, panelW, 5);
      }
      ctx.fillStyle = '#4a2a16';
      ctx.fillRect(-torsoHalfW, -4, torsoW, 1);
      ctx.fillStyle = parts.pantsColor;
      ctx.fillRect(-torsoHalfW, -3, torsoW, 2);
    } else if (parts.baseOutfitStyle === 'simple') {
      ctx.fillStyle = parts.shirtColor;
      ctx.fillRect(-torsoHalfW, -9, torsoW, 5);
      ctx.fillStyle = parts.shirtShade;
      ctx.fillRect(-torsoHalfW, -5, torsoW, 2);
      ctx.fillStyle = parts.pantsColor;
      ctx.fillRect(-torsoHalfW, -3, torsoW, 2);
    } else {
      // Classic Tunic + belt
      ctx.fillStyle = parts.shirtColor;
      ctx.fillRect(-torsoHalfW, -9, torsoW, 5);
      ctx.fillStyle = parts.shirtShade;
      ctx.fillRect(-torsoHalfW, -5, torsoW, 1);
      ctx.fillStyle = '#4a2a16';
      ctx.fillRect(-torsoHalfW, -4, torsoW, 1);
      if (!facingBack) {
        ctx.fillStyle = '#e8c458';
        ctx.fillRect(-1, -4, 2, 1);
      }
      ctx.fillStyle = parts.pantsColor;
      ctx.fillRect(-torsoHalfW, -3, torsoW, 2);
    }
  }

  // Optional Utility Belt accessory overlay on torso
  if (!flash && parts.equipment.belt) {
    ctx.fillStyle = '#522c13';
    ctx.fillRect(-torsoHalfW, -4, torsoW, 1);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(-1, -4, 2, 1);
    if (facingSide) {
      ctx.fillStyle = '#a86034';
      ctx.fillRect(sideSign > 0 ? -2 : 1, -4, 2, 2);
    } else {
      ctx.fillStyle = '#a86034';
      ctx.fillRect(-torsoHalfW, -4, 2, 2);
      ctx.fillRect(torsoHalfW - 2, -4, 2, 2);
    }
  }

  // Cape shoulder clasp when facing front
  if (!flash && !facingBack && parts.equipment.cape && parts.equipment.cape !== 'none') {
    const capeColors = ITEM_DEFINITIONS[parts.equipment.cape]?.armorColors;
    const claspColor =
      capeColors?.trim ??
      (parts.equipment.cape === 'royal_cape'
        ? '#ffd54f'
        : parts.equipment.cape === 'leaf_cloak'
          ? '#eb526b'
          : '#8f5934');
    ctx.fillStyle = claspColor;
    ctx.fillRect(-torsoHalfW, -9, 2, 1);
    ctx.fillRect(torsoHalfW - 2, -9, 2, 1);
  }

  // 3. Modular Arms
  const armSwing = Math.round(stride * 1.4);
  const sleeveColor =
    parts.baseOutfitStyle === 'overalls' || parts.baseOutfitStyle === 'vest'
      ? '#ded2b8'
      : parts.shirtShade;

  if (facingSide) {
    // Back arm tucked behind
    const backArmX = sideSign > 0 ? -torsoHalfW - 1 : torsoHalfW - 1;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(backArmX, -9 + armSwing, 2, 5);
    ctx.fillStyle = flash ? '#ffffff' : sleeveColor;
    ctx.fillRect(backArmX, -9 + armSwing, 2, 3);
    ctx.fillStyle = flash ? '#ffffff' : parts.skinColor;
    ctx.fillRect(backArmX, -6 + armSwing, 2, 2);

    // Front swinging arm on near side
    const frontArmX = -1;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(frontArmX - Math.round(stride * sideSign), -9, 2, 5);
    ctx.fillStyle = flash ? '#ffffff' : sleeveColor;
    ctx.fillRect(frontArmX - Math.round(stride * sideSign), -9, 2, 3);
    ctx.fillStyle = flash ? '#ffffff' : parts.skinColor;
    ctx.fillRect(frontArmX - Math.round(stride * sideSign), -6, 2, 2);
  } else {
    const leftArmX = -torsoHalfW - 2;
    const rightArmX = torsoHalfW;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(leftArmX, -9 - armSwing, 2, 5);
    ctx.fillRect(rightArmX, -9 + armSwing, 2, 5);
    ctx.fillStyle = flash ? '#ffffff' : sleeveColor;
    ctx.fillRect(leftArmX, -9 - armSwing, 2, 3);
    ctx.fillRect(rightArmX, -9 + armSwing, 2, 3);
    ctx.fillStyle = flash ? '#ffffff' : parts.skinColor;
    ctx.fillRect(leftArmX, -6 - armSwing, 2, 2);
    ctx.fillRect(rightArmX, -6 + armSwing, 2, 2);
  }

  // Long hair draping on shoulders behind/above back
  if (!flash && parts.hairStyle === 'long') {
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-4, -10, 8, 3);
    ctx.fillStyle = parts.hairShade;
    ctx.fillRect(-3, -10, 6, 2);
  }

  // Cape + Backpack on back when facing north
  if (facingBack) {
    drawCapeLayer(false);
    drawBackpackLayer(false);
  }

  // Optional Scarf accessory wrapped at neck (all 4 directions)
  if (!flash && parts.equipment.scarf && parts.equipment.scarf !== 'none') {
    const scMain =
      parts.equipment.scarf === 'red_scarf'
        ? '#d94545'
        : parts.equipment.scarf === 'blue_scarf'
          ? '#4a98d9'
          : '#e8a838';
    const scHi =
      parts.equipment.scarf === 'red_scarf'
        ? '#ff8a8a'
        : parts.equipment.scarf === 'blue_scarf'
          ? '#8cd4ff'
          : '#ffe07d';
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-torsoHalfW - 1, -10, torsoW + 2, 3);
    ctx.fillStyle = scMain;
    ctx.fillRect(-torsoHalfW, -9, torsoW, 2);
    ctx.fillStyle = scHi;
    ctx.fillRect(-torsoHalfW + 1, -9, Math.max(2, torsoW - 2), 1);
    if (facingBack) {
      ctx.fillStyle = scMain;
      ctx.fillRect(-2, -7, 2, 3);
    } else if (facingSide) {
      ctx.fillStyle = scMain;
      ctx.fillRect(sideSign > 0 ? -3 : 1, -7, 2, 3);
    } else {
      ctx.fillStyle = scMain;
      ctx.fillRect(1, -7, 2, 3);
    }
  }

  // 4. Modular Head
  const headY = parts.bodyBuild === 'compact' ? -13 : -14;
  ctx.fillStyle = '#24150c';
  ctx.fillRect(-4, headY, 8, 5);

  if (facingBack) {
    ctx.fillStyle = flash ? '#ffffff' : parts.skinShade;
    ctx.fillRect(-3, headY + 1, 6, 4);
  } else {
    ctx.fillStyle = flash ? '#ffffff' : parts.skinColor;
    ctx.fillRect(-3, headY + 1, 6, 4);

    if (!flash) {
      // Subtle ear/cheek shade on side profile
      if (facingSide) {
        const earX = sideSign > 0 ? -3 : 2;
        ctx.fillStyle = parts.skinShade;
        ctx.fillRect(earX, headY + 2, 1, 2);
      }

      // Face details (freckles, blush, scar)
      if (parts.faceDetail === 'freckles') {
        ctx.fillStyle = '#b5673f';
        if (facingSide) {
          ctx.fillRect(sideSign > 0 ? 1 : -2, headY + 4, 1, 1);
        } else {
          ctx.fillRect(-3, headY + 4, 1, 1);
          ctx.fillRect(2, headY + 4, 1, 1);
        }
      } else if (parts.faceDetail === 'blush') {
        ctx.fillStyle = '#e6787e';
        if (facingSide) {
          ctx.fillRect(sideSign > 0 ? 0 : -1, headY + 4, 1, 1);
        } else {
          ctx.fillRect(-3, headY + 4, 1, 1);
          ctx.fillRect(2, headY + 4, 1, 1);
        }
      } else if (parts.faceDetail === 'scar') {
        ctx.fillStyle = '#994740';
        if (facingSide) {
          ctx.fillRect(sideSign > 0 ? 0 : -1, headY + 2, 1, 2);
        } else {
          ctx.fillRect(1, headY + 2, 1, 1);
          ctx.fillRect(2, headY + 3, 1, 1);
        }
      }

      // Eyes
      const drawEyeAt = (ex: number, ey: number, mirror = 1) => {
        if (parts.eyeStyle === 'round') {
          ctx.fillStyle = '#fffef7';
          ctx.fillRect(ex, ey, 1, 2);
          ctx.fillStyle = parts.eyeColor;
          ctx.fillRect(ex, ey, 1, 1);
          ctx.fillStyle = '#1b110a';
          ctx.fillRect(ex, ey + 1, 1, 1);
          if (!facingSide) {
            ctx.fillStyle = parts.eyeColor;
            ctx.fillRect(ex + (mirror > 0 ? 1 : -1), ey + 1, 1, 1);
          }
        } else if (parts.eyeStyle === 'sharp') {
          ctx.fillStyle = '#24150c';
          ctx.fillRect(ex, ey, 1, 1);
          ctx.fillStyle = parts.eyeColor;
          ctx.fillRect(ex, ey + 1, 1, 1);
        } else if (parts.eyeStyle === 'happy') {
          ctx.fillStyle = '#24150c';
          ctx.fillRect(ex, ey + 1, 1, 1);
          if (!facingSide) {
            ctx.fillRect(ex + (mirror > 0 ? -1 : 1), ey + 1, 1, 1);
          }
        } else {
          ctx.fillStyle = parts.eyeColor;
          ctx.fillRect(ex, ey + 1, 1, 1);
          ctx.fillStyle = '#1f140c';
          ctx.fillRect(ex, ey, 1, 1);
        }
      };

      if (facingSide) {
        const eyeX = sideSign > 0 ? 1 : -2;
        drawEyeAt(eyeX, headY + 2, sideSign);
      } else {
        const eyeShift = Math.round(dirX * 1);
        drawEyeAt(eyeShift - 2, headY + 2, 1);
        drawEyeAt(eyeShift + 1, headY + 2, -1);
      }

      // Facial Hair
      if (parts.facialHair === 'stubble') {
        ctx.fillStyle = parts.hairShade;
        if (facingSide) {
          ctx.fillRect(sideSign > 0 ? 0 : -3, headY + 4, 3, 1);
        } else {
          ctx.fillRect(-2, headY + 4, 4, 1);
        }
      } else if (parts.facialHair === 'mustache') {
        ctx.fillStyle = parts.hairColor;
        if (facingSide) {
          ctx.fillRect(sideSign > 0 ? 0 : -3, headY + 4, 3, 1);
        } else {
          ctx.fillRect(-2, headY + 4, 4, 1);
        }
      } else if (parts.facialHair === 'goatee') {
        ctx.fillStyle = parts.hairColor;
        if (facingSide) {
          ctx.fillRect(sideSign > 0 ? 1 : -2, headY + 4, 2, 1);
          ctx.fillRect(sideSign > 0 ? 1 : -2, headY + 5, 1, 1);
        } else {
          ctx.fillRect(-1, headY + 4, 2, 2);
        }
      } else if (parts.facialHair === 'full_beard') {
        ctx.fillStyle = '#24150c';
        ctx.fillRect(-3, headY + 4, 6, 3);
        ctx.fillStyle = parts.hairColor;
        ctx.fillRect(-2, headY + 4, 4, 2);
        ctx.fillStyle = parts.hairShade;
        ctx.fillRect(-1, headY + 5, 2, 1);
      }
    }
  }

  // 5. Hairstyles (drawn in all 4 directions!)
  const drawHairLayer = () => {
    const hairMain = flash ? '#ffffff' : parts.hairColor;
    const hairHi = flash ? '#ffffff' : parts.hairHighlight;
    const hairLo = flash ? '#ffffff' : parts.hairShade;

    if (parts.hairStyle === 'bald') {
      if (!flash) {
        ctx.fillStyle = parts.skinColor;
        ctx.fillRect(-2, headY + 1, 2, 1);
      }
      return;
    }

    if (parts.hairStyle === 'short') {
      if (facingBack) {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-3, headY + 1, 6, 4);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY + 1, 4, 1);
      } else if (facingSide) {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-3, headY + 1, 6, 1);
        ctx.fillRect(sideSign > 0 ? -3 : 0, headY + 1, 3, 3);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY + 1, 3, 1);
      } else {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-3, headY + 1, 6, 1);
        ctx.fillRect(-3, headY + 2, 1, 1);
        ctx.fillRect(2, headY + 2, 1, 1);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY + 1, 3, 1);
      }
    } else if (parts.hairStyle === 'long') {
      ctx.fillStyle = '#24150c';
      ctx.fillRect(-4, headY - 1, 8, 2);
      if (facingBack) {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-4, headY, 8, 7);
        ctx.fillStyle = hairLo;
        ctx.fillRect(-3, headY + 5, 6, 2);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY + 1, 4, 1);
      } else if (facingSide) {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-3, headY, 6, 2);
        const backX = sideSign > 0 ? -4 : 1;
        ctx.fillRect(backX, headY + 1, 3, 6);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY, 3, 1);
      } else {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-3, headY, 6, 2);
        ctx.fillRect(-4, headY + 1, 1, 5);
        ctx.fillRect(3, headY + 1, 1, 5);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY, 4, 1);
      }
    } else if (parts.hairStyle === 'ponytail') {
      const sway = Math.round(stride);
      if (facingBack) {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-3, headY + 1, 6, 4);
        ctx.fillStyle = '#d95757';
        ctx.fillRect(-1, headY + 3, 2, 1);
        ctx.fillStyle = '#24150c';
        ctx.fillRect(-2, headY + 4, 4, 5);
        ctx.fillStyle = hairMain;
        ctx.fillRect(-1, headY + 4, 2, 4 + (sway > 0 ? 1 : 0));
      } else if (facingSide) {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-3, headY + 1, 6, 1);
        const backX = sideSign > 0 ? -3 : 1;
        ctx.fillRect(backX, headY + 1, 2, 3);
        const tailX = sideSign > 0 ? -5 : 3;
        ctx.fillStyle = '#d95757';
        ctx.fillRect(tailX + (sideSign > 0 ? 1 : 0), headY + 2, 1, 1);
        ctx.fillStyle = '#24150c';
        ctx.fillRect(tailX, headY + 3, 2, 4);
        ctx.fillStyle = hairMain;
        ctx.fillRect(tailX, headY + 3, 2, 3);
      } else {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-3, headY + 1, 6, 1);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY + 1, 4, 1);
        ctx.fillStyle = hairLo;
        ctx.fillRect(-4, headY + 3, 1, 2);
      }
    } else if (parts.hairStyle === 'curly') {
      ctx.fillStyle = '#24150c';
      ctx.fillRect(-5, headY - 1, 10, 3);
      ctx.fillStyle = hairMain;
      ctx.fillRect(-4, headY, 8, facingBack ? 5 : 2);
      ctx.fillStyle = hairHi;
      ctx.fillRect(-3, headY, 2, 1);
      ctx.fillRect(1, headY, 2, 1);
      if (!facingBack) {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-4, headY + 2, 1, 2);
        ctx.fillRect(3, headY + 2, 1, 2);
      }
    } else if (parts.hairStyle === 'spiky') {
      ctx.fillStyle = '#24150c';
      ctx.fillRect(-4, headY - 2, 8, 3);
      ctx.fillStyle = hairMain;
      ctx.fillRect(-3, headY, 6, facingBack ? 5 : 2);
      ctx.fillRect(-3, headY - 2, 2, 2);
      ctx.fillRect(0, headY - 3, 2, 3);
      ctx.fillRect(2, headY - 2, 2, 2);
      ctx.fillStyle = hairHi;
      ctx.fillRect(0, headY - 2, 1, 1);
      ctx.fillRect(-3, headY - 1, 1, 1);
    } else if (parts.hairStyle === 'bob') {
      ctx.fillStyle = '#24150c';
      ctx.fillRect(-4, headY - 1, 8, 2);
      if (facingBack) {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-4, headY, 8, 5);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY + 1, 4, 1);
      } else {
        ctx.fillStyle = hairMain;
        ctx.fillRect(-4, headY, 8, 2);
        ctx.fillRect(-4, headY + 2, 1, 3);
        ctx.fillRect(3, headY + 2, 1, 3);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-2, headY, 4, 1);
      }
    } else if (parts.hairStyle === 'mohawk') {
      if (facingBack) {
        ctx.fillStyle = parts.skinShade;
        ctx.fillRect(-3, headY + 1, 6, 4);
      }
      ctx.fillStyle = '#24150c';
      if (facingSide) {
        ctx.fillRect(-3, headY - 3, 6, 3);
        ctx.fillStyle = hairMain;
        ctx.fillRect(-2, headY - 2, 4, 3);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-1, headY - 2, 2, 1);
      } else {
        ctx.fillRect(-2, headY - 3, 4, 4);
        ctx.fillStyle = hairMain;
        ctx.fillRect(-1, headY - 2, 2, facingBack ? 6 : 4);
        ctx.fillStyle = hairHi;
        ctx.fillRect(-1, headY - 2, 2, 1);
      }
    }
  };

  drawHairLayer();

  // Optional Adventurer Goggles overlay (before hat so brim layers neatly)
  if (!flash && parts.equipment.goggles) {
    ctx.fillStyle = '#4f2a13';
    if (facingBack) {
      ctx.fillRect(-3, headY + 2, 6, 1);
    } else if (facingSide) {
      ctx.fillRect(-3, headY + 2, 6, 1);
      ctx.fillStyle = '#5ad9eb';
      ctx.fillRect(sideSign > 0 ? 1 : -2, headY + 1, 2, 2);
      ctx.fillStyle = '#d6fcff';
      ctx.fillRect(sideSign > 0 ? 1 : -2, headY + 1, 1, 1);
    } else {
      ctx.fillRect(-3, headY + 1, 6, 2);
      ctx.fillStyle = '#5ad9eb';
      ctx.fillRect(-3, headY + 1, 2, 2);
      ctx.fillRect(1, headY + 1, 2, 2);
      ctx.fillStyle = '#d6fcff';
      ctx.fillRect(-3, headY + 1, 1, 1);
      ctx.fillRect(1, headY + 1, 1, 1);
    }
  }

  // 6. Hat / Headgear Layer (Equipped Gear OR Starter Hat)
  const eqHead = parts.equipment.head;
  if (eqHead === 'wizard_hat') {
    const hy = headY - 1;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-6, hy - 1, 12, 3);
    ctx.fillRect(-4, hy - 4, 8, 3);
    ctx.fillRect(-2, hy - 7, 4, 3);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
    ctx.fillRect(-5, hy, 10, 2);
    ctx.fillRect(-3, hy - 3, 6, 3);
    ctx.fillRect(-1, hy - 6, 3, 3);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatBandColor;
    ctx.fillRect(-3, hy - 1, 6, 1);
  } else if (eqHead === 'royal_crown') {
    const hy = headY;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-4, hy - 3, 8, 4);
    ctx.fillStyle = flash ? '#ffffff' : '#f2be38';
    ctx.fillRect(-3, hy - 1, 6, 2);
    ctx.fillRect(-3, hy - 2, 2, 1);
    ctx.fillRect(0, hy - 3, 1, 2);
    ctx.fillRect(2, hy - 2, 1, 1);
    if (!flash) {
      ctx.fillStyle = '#fff08a';
      ctx.fillRect(-2, hy - 1, 4, 1);
      ctx.fillStyle = '#e63956';
      ctx.fillRect(-1, hy, 2, 1);
      ctx.fillStyle = '#47b8ff';
      ctx.fillRect(-3, hy, 1, 1);
      ctx.fillRect(2, hy, 1, 1);
    }
  } else if (eqHead !== 'none' && ITEM_DEFINITIONS[eqHead]?.armorColors) {
    const hy = headY;
    const helmArmorColors = ITEM_DEFINITIONS[eqHead].armorColors!;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-5, hy - 2, 10, 5);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
    ctx.fillRect(-4, hy - 1, 8, 3);
    ctx.fillStyle = flash ? '#ffffff' : helmArmorColors.light;
    ctx.fillRect(-3, hy - 1, 6, 1);
    if (!facingBack) {
      ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
      if (facingSide) {
        ctx.fillRect(sideSign > 0 ? -4 : 2, hy + 1, 2, 3);
      } else {
        ctx.fillRect(-4, hy + 1, 1, 3);
        ctx.fillRect(3, hy + 1, 1, 3);
        ctx.fillRect(-1, hy + 1, 2, 2);
      }
    } else {
      ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
      ctx.fillRect(-4, hy + 1, 8, 3);
    }
  } else if (eqHead === 'miner_helmet') {
    const hy = headY - 1;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-5, hy - 2, 10, 4);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
    ctx.fillRect(-4, hy - 1, 8, 2);
    ctx.fillRect(-5, hy + 1, 10, 1);
    if (!flash && !facingBack) {
      ctx.fillStyle = '#fff5a3';
      if (facingSide) {
        ctx.fillRect(sideSign > 0 ? 2 : -4, hy - 1, 2, 2);
      } else {
        ctx.fillRect(-1, hy - 1, 2, 2);
      }
    }
  } else if (eqHead === 'flower_crown') {
    const hy = headY;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-4, hy, 8, 2);
    ctx.fillStyle = flash ? '#ffffff' : '#59b84d';
    ctx.fillRect(-3, hy, 6, 2);
    if (!flash) {
      ctx.fillStyle = '#ff7da3';
      ctx.fillRect(-3, hy, 2, 1);
      ctx.fillRect(1, hy, 2, 1);
      ctx.fillStyle = '#ffe359';
      ctx.fillRect(-1, hy - 1, 2, 2);
    }
  } else if (eqHead === 'beret') {
    const hy = headY - 1;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-5, hy - 1, 10, 3);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
    ctx.fillRect(-4, hy, 8, 2);
    ctx.fillRect(-2, hy - 1, 5, 1);
  } else if (eqHead === 'hunter_cap' || eqHead === 'leather_cap') {
    const hy = headY - 1;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-5, hy - 2, 10, 4);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
    ctx.fillRect(-4, hy - 1, 8, 2);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatBandColor;
    if (eqHead === 'hunter_cap' && !flash) {
      ctx.fillRect(facingSide ? (sideSign > 0 ? -3 : 2) : 2, hy - 2, 1, 2);
    }
    if (facingSide) {
      const brimX = sideSign > 0 ? 1 : -6;
      ctx.fillRect(brimX, hy + 1, 5, 1);
    } else if (!facingBack) {
      ctx.fillRect(-3, hy + 1, 6, 1);
    } else {
      ctx.fillRect(-2, hy + 1, 4, 1);
    }
  } else if (eqHead === 'straw_hat' || (eqHead === 'none' && parts.starterHat === 'straw')) {
    const hy = headY - 1;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-7, hy - 1, 14, 4);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
    ctx.fillRect(-6, hy, 12, 2);
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-4, hy - 3, 8, 3);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatCrownColor;
    ctx.fillRect(-3, hy - 2, 6, 2);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatBandColor;
    ctx.fillRect(-4, hy, 8, 1);
  } else if (eqHead === 'none' && parts.starterHat === 'cap') {
    const hy = headY - 1;
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-5, hy - 2, 10, 4);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
    ctx.fillRect(-4, hy - 1, 8, 2);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatBandColor;
    if (facingSide) {
      const brimX = sideSign > 0 ? 1 : -6;
      ctx.fillRect(brimX, hy + 1, 5, 1);
    } else if (!facingBack) {
      ctx.fillRect(-3, hy + 1, 6, 1);
    } else {
      ctx.fillRect(-2, hy + 1, 4, 1);
    }
  } else if (eqHead === 'none' && parts.starterHat === 'bandana') {
    ctx.fillStyle = '#24150c';
    ctx.fillRect(-4, headY, 8, 2);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatColor;
    ctx.fillRect(-3, headY, 6, 2);
    ctx.fillStyle = flash ? '#ffffff' : parts.hatBandColor;
    if (facingBack) {
      ctx.fillRect(-1, headY + 1, 2, 1);
      ctx.fillRect(-2, headY + 2, 1, 2);
      ctx.fillRect(1, headY + 2, 1, 2);
    } else if (facingSide) {
      const knotX = sideSign > 0 ? -5 : 3;
      ctx.fillRect(knotX, headY + 1, 2, 2);
    } else {
      ctx.fillRect(-2, headY, 4, 1);
    }
  }

  ctx.restore();
}
