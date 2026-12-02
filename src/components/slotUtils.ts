import type { CarryArea, InventorySlot, RecipeCategory } from '../game/types';

export type CraftCategoryTab = 'all' | RecipeCategory;

export const CARRY_AREAS: readonly CarryArea[] = ['hotbar', 'backpack', 'wheelbarrow'];

export function getCarrySlot(
  area: CarryArea,
  index: number,
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  wheelbarrowSlots: Array<InventorySlot | null> | null,
): InventorySlot | null {
  if (area === 'hotbar') return hotbar[index] ?? null;
  if (area === 'backpack') return backpack[index] ?? null;
  return wheelbarrowSlots?.[index] ?? null;
}

export function buildCraftCategoryTabs(cookLabel: string): Array<{ id: CraftCategoryTab; label: string }> {
  return [
    { id: 'all', label: 'Todo' },
    { id: 'clothing', label: 'Ropa' },
    { id: 'accessory', label: 'Acc.' },
    { id: 'base', label: 'Aldea' },
    { id: 'mine', label: 'Mina' },
    { id: 'farm', label: 'Granja' },
    { id: 'cook', label: cookLabel },
  ];
}
