/** Суб-клетки: смешение двух базовых цветов + локальный пул. */

import type { GameCard } from './cardsData';
import type { CellKind } from './cellEditorLogic';

export type PrimaryColor = 'red' | 'green' | 'blue';
export type MixedColor = 'purple' | 'yellow' | 'cyan';
export type CraftColor = PrimaryColor | MixedColor;

export const CRAFT_COLOR_LABEL: Record<CraftColor, string> = {
  red: 'Красный',
  green: 'Зелёный',
  blue: 'Синий',
  purple: 'Фиолетовый',
  yellow: 'Жёлтый',
  cyan: 'Голубой',
};

export const CRAFT_COLOR_CSS: Record<CraftColor, string> = {
  red: 'var(--cell-red)',
  green: 'var(--cell-green)',
  blue: 'var(--cell-blue)',
  purple: '#a855f7',
  yellow: '#eab308',
  cyan: '#22d3ee',
};

/** Базовый цвет части каталога. */
export function primaryColorOfKind(kind: CellKind): PrimaryColor {
  if (kind === 'aspect') return 'red';
  if (kind === 'instrument') return 'green';
  return 'blue';
}

export function mixColors(a: PrimaryColor, b: PrimaryColor): MixedColor | null {
  if (a === b) return null;
  const key = [a, b].sort().join('+');
  if (key === 'blue+red') return 'purple';
  if (key === 'green+red') return 'yellow';
  if (key === 'blue+green') return 'cyan';
  return null;
}

export interface SubCellDef {
  id: string;
  name: string;
  description: string;
  parentIds: [string, string];
  parentColors: [PrimaryColor, PrimaryColor];
  color: MixedColor;
  createdAt: number;
}

export const LS_SUBCELLS_KEY = 'teomor_subcells_v1';

export function loadSubCells(): SubCellDef[] {
  try {
    const raw = localStorage.getItem(LS_SUBCELLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SubCellDef[]) : [];
  } catch {
    return [];
  }
}

export function saveSubCells(list: SubCellDef[]): void {
  localStorage.setItem(LS_SUBCELLS_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event('teomor-subcells-updated'));
}

export function newSubCellId(): string {
  return `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Суб-клетка как карточка для каталога/превью. */
export function subCellToCard(sub: SubCellDef): GameCard {
  return {
    id: sub.id,
    category: 'sigil',
    name: sub.name,
    cost: 1,
    description: sub.description,
    profession: `Суб · ${CRAFT_COLOR_LABEL[sub.color]}`,
    mechanicalNote: `${CRAFT_COLOR_LABEL[sub.parentColors[0]]} + ${CRAFT_COLOR_LABEL[sub.parentColors[1]]} → ${CRAFT_COLOR_LABEL[sub.color]}`,
  };
}

export function isSubCellId(id: string): boolean {
  return id.startsWith('sub_');
}
