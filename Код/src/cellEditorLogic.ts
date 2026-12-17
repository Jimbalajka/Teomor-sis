/** Логика нового редактора клеток (вкладка «Клетки»). Старый конструктор не трогаем. */

import type { GameCard } from './cardsData';
import {
  clampKvelRank,
  mergeBuildFields,
  resolveRecipe,
  type BuildParts,
} from './cardBuilderLogic';
import { KVEL_RANK_MAX } from './kvelData';
import {
  CRAFT_COLOR_CSS,
  isSubCellId,
  type CraftColor,
  type MixedColor,
  type SubCellDef,
} from './subCellLogic';

export type CellKind = 'aspect' | 'sigil' | 'instrument';

/** На полотне: базовые виды + суб-клетка. */
export type PlaceableKind = CellKind | 'sub';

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

/** Каждая полная часть занимает 1 слот квеля. */
export const CELL_SLOT_COST = 1;
/** Суб пока тоже 1 слот; точную цену утвердим отдельно. */
export const SUB_CELL_SLOT_COST = 1;

/** Макс. аспектов на полотне. */
export const ASPECT_MAX = 3;
/** Инструмент — один (замена). */
export const INSTRUMENT_MAX = 1;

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
  kind: PlaceableKind;
  /** Ориентация треугольника, градусы. Внутрь/наружу = шаг 90°. */
  rotation: number;
  /**
   * Автослот на кольце (0…n-1).
   * Аспекты — дуга сверху; инструмент — низ; сигилы/суб — кольцо.
   */
  slotIndex: number;
  autoPosition: boolean;
  /** Для суб-клеток — смешанный цвет. */
  craftColor?: CraftColor;
}

export function isCellKind(v: string): v is CellKind {
  return (CELL_KINDS as readonly string[]).includes(v);
}

export function newCellUid(): string {
  return `cell_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function defaultAutoPosition(kind: PlaceableKind): boolean {
  return kind === 'aspect' || kind === 'instrument';
}

/** Шаг ориентации (якорь автора: внутрь / наружу = 90°). */
export const SIGIL_ROTATION_STEP = 90;

export function defaultRotation(kind: PlaceableKind, slotIndex: number): number {
  if (kind === 'aspect') return 0;
  if (kind === 'instrument') return 180;
  return (slotIndex * SIGIL_ROTATION_STEP) % 360;
}

export type CellCosts = {
  aspect: number;
  instrument: number;
  sigil: number;
  purple: number;
  yellow: number;
  cyan: number;
};

export function emptyCellCosts(): CellCosts {
  return {
    aspect: 0,
    instrument: 0,
    sigil: 0,
    purple: 0,
    yellow: 0,
    cyan: 0,
  };
}

function slotCostOf(cell: PlacedCell): number {
  return cell.kind === 'sub' ? SUB_CELL_SLOT_COST : CELL_SLOT_COST;
}

/** Цена приёма: цвет клетки = цвет оплаты. */
export function cellCostsFromPlaced(cells: PlacedCell[]): CellCosts {
  const costs = emptyCellCosts();
  for (const cell of cells) {
    const n = slotCostOf(cell);
    if (cell.kind === 'aspect') costs.aspect += n;
    else if (cell.kind === 'instrument') costs.instrument += n;
    else if (cell.kind === 'sigil') costs.sigil += n;
    else if (cell.kind === 'sub') {
      const c = cell.craftColor;
      if (c === 'purple' || c === 'yellow' || c === 'cyan') costs[c] += n;
      else costs.sigil += n;
    }
  }
  return costs;
}

export function totalCellCost(costs: CellCosts): number {
  return (
    costs.aspect +
    costs.instrument +
    costs.sigil +
    costs.purple +
    costs.yellow +
    costs.cyan
  );
}

export function usedSlots(cells: PlacedCell[]): number {
  return cells.reduce((sum, c) => sum + slotCostOf(c), 0);
}

export function withinCellLimit(cells: PlacedCell[], rank: number): boolean {
  return usedSlots(cells) <= cellSlotsForRank(rank);
}

export function countByKind(cells: PlacedCell[], kind: PlaceableKind): number {
  return cells.filter((c) => c.kind === kind).length;
}

export function glyphColorForCell(cell: PlacedCell): string {
  if (cell.kind === 'sub') {
    return CRAFT_COLOR_CSS[(cell.craftColor as MixedColor) ?? 'purple'];
  }
  return CELL_KIND_COLOR[cell.kind];
}

/** Позиция на полотне (доля 0…1). */
export function layoutPoint(
  cell: PlacedCell,
  ringCount: number,
  aspectCount: number,
): { x: number; y: number } {
  if (cell.kind === 'instrument') return { x: 0.5, y: 0.78 };

  if (cell.kind === 'aspect') {
    const n = Math.max(aspectCount, 1);
    const i = Math.max(0, cell.slotIndex);
    if (n === 1) return { x: 0.5, y: 0.34 };
    const span = 0.36;
    const start = 0.5 - span / 2;
    const step = span / Math.max(n - 1, 1);
    return { x: start + step * i, y: 0.32 };
  }

  const n = Math.max(ringCount, 1);
  const i = Math.max(0, cell.slotIndex);
  const angle = (-90 + (360 / n) * i) * (Math.PI / 180);
  const radius = cell.kind === 'sub' ? 0.34 : 0.3;
  return {
    x: 0.5 + Math.cos(angle) * radius,
    y: 0.55 + Math.sin(angle) * radius,
  };
}

/** Пересчитать индексы аспектов и кольца (сигил+суб). */
export function reindexPlaced(cells: PlacedCell[]): PlacedCell[] {
  let aspect = 0;
  let ring = 0;
  return cells.map((c) => {
    if (c.kind === 'aspect') {
      const next = { ...c, slotIndex: aspect };
      if (c.autoPosition) next.rotation = defaultRotation('aspect', aspect);
      aspect += 1;
      return next;
    }
    if (c.kind === 'sigil' || c.kind === 'sub') {
      const next = { ...c, slotIndex: ring };
      if (c.autoPosition) next.rotation = defaultRotation(c.kind, ring);
      ring += 1;
      return next;
    }
    return c;
  });
}

/** @deprecated alias — старые вызовы */
export function reindexSigilSlots(cells: PlacedCell[]): PlacedCell[] {
  return reindexPlaced(cells);
}

export function toBuildParts(
  kvelId: string | undefined,
  kvelRank: number,
  cells: PlacedCell[],
): BuildParts {
  const aspects = cells.filter((c) => c.kind === 'aspect');
  const instrument = cells.find((c) => c.kind === 'instrument');
  const sigilIds = cells
    .filter((c) => c.kind === 'sigil' || c.kind === 'sub')
    .map((c) => c.partId);
  return {
    kvelId,
    kvelRank: clampKvelRank(kvelRank),
    aspectId: aspects[0]?.partId,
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
  const aspectCards = cells
    .filter((c) => c.kind === 'aspect')
    .map((c) => catalog.find((p) => p.id === c.partId))
    .filter(Boolean) as GameCard[];
  const baseFields = mergeBuildFields(recipe);
  // Несколько аспектов: склеить поля.
  const extra = mergeBuildFields({
    ...recipe,
    aspect: undefined,
    sigils: aspectCards.slice(1),
  });
  const fields = {
    damage: [baseFields.damage, extra.damage].filter(Boolean).join(', ') || undefined,
    range: [baseFields.range, extra.range].filter(Boolean).join(', ') || undefined,
    area: [baseFields.area, extra.area].filter(Boolean).join(', ') || undefined,
    states: [baseFields.states, extra.states].filter(Boolean).join(', ') || undefined,
  };
  const names = cells
    .map((c) => catalog.find((p) => p.id === c.partId)?.name)
    .filter(Boolean) as string[];
  const kvelName = recipe.kvel
    ? `${recipe.kvel.name} р${clampKvelRank(kvelRank)}`
    : 'без квеля';
  const costs = cellCostsFromPlaced(cells);
  const slotCost = totalCellCost(costs);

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
    cellCosts: costs,
    buildParts: parts,
  };
}

export function resolveSubColor(
  partId: string,
  subCells: SubCellDef[],
): CraftColor | undefined {
  if (!isSubCellId(partId)) return undefined;
  return subCells.find((s) => s.id === partId)?.color;
}

export { KVEL_RANK_MAX, clampKvelRank };
