// Модель и стартовый набор карт «Теомор» (Квель / Аспект / Сигил / Инструмент).
// Части конструктора = канон из kvelData / sigilData / aspectData / alchemy tools.

import { buildCanonPartCards } from './constructorCatalog';

export type CardCategory =
  | 'kvel'
  | 'aspect'
  | 'sigil'
  | 'instrument'
  | 'build';

export const CATEGORY_LABEL: Record<CardCategory, string> = {
  kvel: 'Квель',
  aspect: 'Аспект',
  sigil: 'Сигил',
  instrument: 'Инструмент',
  build: 'Приём',
};

export interface GameCard {
  id: string;
  category: CardCategory;
  name: string;
  cost: number; // усталость при использовании приёма
  rank?: number; // Квель: ранг 1..10; уник-сигил: порог ранга
  /** Квель: потолок усталости билда при текущем ранге. */
  fatigueMax?: number;
  /**
   * Новая система клеток: цена приёма по цветам
   * (aspect=красный, instrument=зелёный, sigil=синий).
   */
  cellCosts?: {
    aspect: number;
    instrument: number;
    sigil: number;
    purple?: number;
    yellow?: number;
    cyan?: number;
  };
  damage?: string;
  range?: string;
  area?: string;
  states?: string;
  profession?: string;
  description: string;
  buildParts?: {
    kvelId?: string;
    /** Ранг выбранного квеля 1…10. */
    kvelRank?: number;
    aspectId?: string;
    sigilIds: string[];
    instrumentId?: string;
  };
  mechanicalNote?: string;
}

/** Справочник частей = актуальный канон (без плейтест-наследия). */
export const initialCards: GameCard[] = buildCanonPartCards();

export const LS_CARDS_KEY = 'teomor_cards_v3';
export const LS_CARDS_LEGACY = 'teomor_cards_v2';

const PART_CATS = new Set<CardCategory>([
  'kvel',
  'aspect',
  'sigil',
  'instrument',
]);

/** Справочник = актуальный initialCards + сохранённые приёмы игрока. */
export function mergeCatalog(stored: GameCard[]): GameCard[] {
  const byId = new Map<string, GameCard>();
  for (const c of initialCards) byId.set(c.id, { ...c });
  for (const c of stored) {
    // Старые плейтест-части не тащим; приёмы (build) сохраняем.
    if (c.category === 'build') {
      byId.set(c.id, c);
      continue;
    }
    if (!PART_CATS.has(c.category)) continue;
    if (!byId.has(c.id)) continue; // только id из канона
    const base = byId.get(c.id)!;
    byId.set(c.id, {
      ...base,
      // не даём localStorage затереть канон устаревшими именами/костами
      description: base.description,
      cost: base.cost,
      fatigueMax: base.fatigueMax,
      rank: base.rank,
    });
  }
  return Array.from(byId.values());
}

export function loadCatalogFromStorage(): GameCard[] {
  try {
    const raw =
      localStorage.getItem(LS_CARDS_KEY) ??
      localStorage.getItem(LS_CARDS_LEGACY);
    if (!raw) return [...initialCards];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...initialCards];
    const normalized = parsed.map((c: GameCard & { osLimit?: number }) => ({
      ...c,
      fatigueMax: c.fatigueMax ?? c.osLimit,
    }));
    return mergeCatalog(normalized);
  } catch {
    return [...initialCards];
  }
}

export function saveCatalogToStorage(cards: GameCard[]): void {
  localStorage.setItem(LS_CARDS_KEY, JSON.stringify(mergeCatalog(cards)));
}

/** Сброс каталога: все initialCards + приёмы игрока. */
export function resetCatalogToDefault(): GameCard[] {
  const builds = loadCatalogFromStorage().filter((c) => c.category === 'build');
  const merged = mergeCatalog([...initialCards, ...builds]);
  saveCatalogToStorage(merged);
  return merged;
}

/** Подмешать карты пресета плейтеста в localStorage. */
export function applyPlaytestCatalog(cardIds: string[]): void {
  const current = loadCatalogFromStorage();
  const ensure = initialCards.filter((c) => cardIds.includes(c.id));
  saveCatalogToStorage(mergeCatalog([...current, ...ensure]));
  window.dispatchEvent(new Event('teomor-catalog-updated'));
}
