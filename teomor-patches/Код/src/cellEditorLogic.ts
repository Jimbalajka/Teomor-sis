/** Логика нового редактора клеток (вкладка «Клетки»). Старый конструктор не трогаем. */

import type { GameCard } from './cardsData';
import {
  clampKvelRank,
  mergeBuildFields,
  resolveRecipe,
  type BuildParts,
} from './cardBuilderLogic';
import { KVEL_RANK_MAX } from './kvelData';

export type CellKind = 'aspect' | 'sigil' | 'instrument';

export const CELL_KINDS: readonly CellKind[] = [
  'aspect',
  'instrument',
  'sigil',
] as const;

export const CELL_KIND_LABEL: Record<CellKind, string> = {
  aspect: 'Аспект',
  instrument: 'Инструмент',
  sigil: 'Сигил',
};

/** Цвет треугольника = чем платим слот клетки. */
export const CELL_KIND_COLOR: Record<CellKind, string> = {
  aspect: 'var(--cell-red)',
  sigil: 'var(--cell-blue)',
  instrument: 'var(--cell-green)',
};

/** Каждая часть занимает ровно 1 клетку квеля. */
export const CELL_SLOT_COST = 1;

/**
 * Слоты квеля по рангу.
 * Зафиксировано автором: р1 = 1, р2 = 3; дальше пока нечётный ряд 5…19.
 */
export function cellSlotsForRank(rank: number): number {
  const r = clampKvelRank(rank);
  if (r <= 1) return 1;
  return r * 2 - 1;
}

export interface PlacedCell {
  uid: string;
  partId: string;
  kind: CellKind;
  /** Ориентация треугольника, градусы. */
  rotation: number;
  /**
   * Автослот на кольце (0…n-1).
   * Аспект/инструмент — автоцентр; сигилы — кольцо, можно крутить.
   */
  slotIndex: number;
  autoPosition: boolean;
}

export function isCellKind(v: string): v is CellKind {
  return (CELL_KINDS as readonly string[]).includes(v);
}

export function newCellUid(): string {
  return `cell_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Аспект и инструмент — автопозиция; сигилы можно вращать вручную. */
export function defaultAutoPosition(kind: CellKind): boolean {
  return kind !== 'sigil';
}

export function defaultRotation(kind: CellKind, slotIndex: number): number {
  if (kind === 'aspect') return 0;
  if (kind === 'instrument') return 180;
  return (slotIndex * 60) % 360;
}

export function usedSlots(cells: PlacedCell[]): number {
  return cells.length * CELL_SLOT_COST;
}

export function withinCellLimit(cells: PlacedCell[], rank: number): boolean {
  return usedSlots(cells) <= cellSlotsForRank(rank);
}

/** Позиция на полотне (доля 0…1). `sigilCount` — сколько сигилов на кольце. */
export function layoutPoint(
  cell: PlacedCell,
  sigilCount: number,
): { x: number; y: number } {
  if (cell.kind === 'aspect') return { x: 0.5, y: 0.4 };
  if (cell.kind === 'instrument') return { x: 0.5, y: 0.74 };

  const n = Math.max(sigilCount, 1);
  const i = Math.max(0, cell.slotIndex);
  const angle = (-90 + (360 / n) * i) * (Math.PI / 180);
  const radius = 0.3;
  return {
    x: 0.5 + Math.cos(angle) * radius,
    y: 0.52 + Math.sin(angle) * radius,
  };
}

/** Пересчитать slotIndex сигилов по кругу после добавления/удаления. */
export function reindexSigilSlots(cells: PlacedCell[]): PlacedCell[] {
  let sigil = 0;
  return cells.map((c) => {
    if (c.kind !== 'sigil') return c;
    const next = { ...c, slotIndex: sigil };
    if (c.autoPosition) {
      next.rotation = defaultRotation('sigil', sigil);
    }
    sigil += 1;
    return next;
  });
}

export function countByKind(cells: PlacedCell[], kind: CellKind): number {
  return cells.filter((c) => c.kind === kind).length;
}

export function toBuildParts(
  kvelId: string | undefined,
  kvelRank: number,
  cells: PlacedCell[],
): BuildParts {
  const aspect = cells.find((c) => c.kind === 'aspect');
  const instrument = cells.find((c) => c.kind === 'instrument');
  const sigilIds = cells.filter((c) => c.kind === 'sigil').map((c) => c.partId);
  return {
    kvelId,
    kvelRank: clampKvelRank(kvelRank),
    aspectId: aspect?.partId,
    instrumentId: instrument?.partId,
    sigilIds,
  };
}

export function previewFromCells(
  kvelId: string | undefined,
  kvelRank: number,
  cells: PlacedCell[],
  catalog: GameCard[],
  name: string,
  description: string,
  id?: string,
): GameCard {
  const parts = toBuildParts(kvelId, kvelRank, cells);
  const recipe = resolveRecipe(parts, catalog);
  const fields = mergeBuildFields(recipe);
  const names = cells
    .map((c) => catalog.find((p) => p.id === c.partId)?.name)
    .filter(Boolean) as string[];
  const kvelName = recipe.kvel
    ? `${recipe.kvel.name} р${clampKvelRank(kvelRank)}`
    : 'без квеля';
  const slotCost = usedSlots(cells);

  return {
    id: id ?? 'cell_preview',
    category: 'build',
    name: name.trim() || 'Приём без названия',
    cost: slotCost,
    ...fields,
    description: description.trim() || '— опиши визуал и отыгрыш —',
    mechanicalNote: `${kvelName} · ${names.join(' + ') || 'пусто'}`,
    rank: clampKvelRank(kvelRank),
    fatigueMax: cellSlotsForRank(kvelRank),
    buildParts: parts,
  };
}

export { KVEL_RANK_MAX, clampKvelRank };
