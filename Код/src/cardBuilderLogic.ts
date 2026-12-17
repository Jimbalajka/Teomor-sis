import type { GameCard } from './cardsData';
import {
  findCatalogKvel,
  fatigueMaxForKvel,
  KVEL_RANK_MAX,
} from './kvelData';

/** Ссылки на части сборки (хранятся в сохранённом приёме). */
export interface BuildParts {
  kvelId?: string;
  /** Ранг квеля 1…10 (лимит усталости от ранга). */
  kvelRank?: number;
  aspectId?: string;
  sigilIds: string[];
  instrumentId?: string;
}

export interface BuildRecipe {
  kvel?: GameCard;
  aspect?: GameCard;
  sigils: GameCard[];
  instrument?: GameCard;
}

const PART_CATEGORIES = ['kvel', 'aspect', 'sigil', 'instrument'] as const;

/** Каталог частей для конструктора (библиотека + древо). */
export function catalogParts(all: GameCard[]): GameCard[] {
  const seen = new Set<string>();
  return all.filter((c) => {
    if (!PART_CATEGORIES.includes(c.category as (typeof PART_CATEGORIES)[number]))
      return false;
    const key = `${c.category}:${c.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function clampKvelRank(rank?: number): number {
  const r = Math.floor(rank ?? 1);
  if (!Number.isFinite(r)) return 1;
  return Math.max(1, Math.min(KVEL_RANK_MAX, r));
}

/** Макс. числовая цена сигилов — для лимита «стандарт − ранг сигила». */
export function maxSigilRankCost(sigils: GameCard[]): number {
  let max = 0;
  for (const s of sigils) {
    if (typeof s.cost === 'number' && s.cost > max) max = s.cost;
  }
  return max;
}

/** Потолок усталости выбранного квеля с учётом ранга и режима лимита. */
export function resolveKvelFatigueMax(
  kvel: GameCard | undefined,
  kvelRank: number | undefined,
  sigils: GameCard[],
): number | undefined {
  if (!kvel) return undefined;
  const entry = findCatalogKvel(kvel.id) ?? findCatalogKvel(kvel.name);
  if (!entry) return kvel.fatigueMax;
  const rank = clampKvelRank(kvelRank ?? kvel.rank ?? 1);
  return fatigueMaxForKvel(entry.def, rank, maxSigilRankCost(sigils));
}

export function resolveRecipe(
  parts: BuildParts,
  catalog: GameCard[],
): BuildRecipe {
  const byId = new Map(catalog.map((c) => [c.id, c]));
  const kvelRaw = parts.kvelId ? byId.get(parts.kvelId) : undefined;
  const sigils = parts.sigilIds
    .map((id) => byId.get(id))
    .filter((c): c is GameCard => !!c);
  const rank = clampKvelRank(parts.kvelRank ?? kvelRaw?.rank ?? 1);
  const fatigueMax = resolveKvelFatigueMax(kvelRaw, rank, sigils);
  const kvel = kvelRaw
    ? { ...kvelRaw, rank, fatigueMax: fatigueMax ?? kvelRaw.fatigueMax }
    : undefined;
  return {
    kvel,
    aspect: parts.aspectId ? byId.get(parts.aspectId) : undefined,
    sigils,
    instrument: parts.instrumentId ? byId.get(parts.instrumentId) : undefined,
  };
}

/** Усталость приёма = сумма стоимостей аспекта и сигилов (инструмент/квель не тратят). */
export function computeBuildCost(recipe: BuildRecipe): number {
  let total = 0;
  if (recipe.aspect) total += recipe.aspect.cost;
  for (const s of recipe.sigils) total += s.cost;
  return total;
}

function joinUnique(values: (string | undefined)[]): string | undefined {
  const uniq = [...new Set(values.filter(Boolean) as string[])];
  return uniq.length ? uniq.join(', ') : undefined;
}

/** Механика сборки: объединяем поля частей (без генерации «лора»). */
export function mergeBuildFields(
  recipe: BuildRecipe,
): Pick<GameCard, 'damage' | 'range' | 'area' | 'states' | 'profession'> {
  const src = [...recipe.sigils, recipe.aspect, recipe.instrument].filter(
    Boolean,
  ) as GameCard[];
  return {
    damage: joinUnique(src.map((c) => c.damage)),
    range: joinUnique(src.map((c) => c.range)),
    area: joinUnique(src.map((c) => c.area)),
    states: joinUnique(src.map((c) => c.states)),
    profession: joinUnique(src.map((c) => c.profession)),
  };
}

/** Строка состава для подсказки (не заменяет описание игрока). */
export function mechanicalSummary(recipe: BuildRecipe): string {
  const names: string[] = [];
  if (recipe.kvel) {
    const r = recipe.kvel.rank ?? 1;
    names.push(`${recipe.kvel.name} р${r}`);
  }
  if (recipe.aspect) names.push(recipe.aspect.name);
  recipe.sigils.forEach((s) => names.push(s.name));
  if (recipe.instrument) names.push(recipe.instrument.name);
  return names.join(' + ');
}

export function buildCardFromParts(
  parts: BuildParts,
  catalog: GameCard[],
  playerName: string,
  playerDescription: string,
  id?: string,
): GameCard {
  const recipe = resolveRecipe(parts, catalog);
  const cost = computeBuildCost(recipe);
  const fields = mergeBuildFields(recipe);
  const mech = mechanicalSummary(recipe);
  const kvelRank = clampKvelRank(parts.kvelRank ?? recipe.kvel?.rank ?? 1);

  return {
    id: id ?? `build_${Date.now().toString(36)}`,
    category: 'build',
    name: playerName.trim() || 'Приём без названия',
    cost,
    ...fields,
    description: playerDescription.trim(),
    buildParts: { ...parts, kvelRank },
    mechanicalNote: mech,
    rank: kvelRank,
    fatigueMax: recipe.kvel?.fatigueMax,
  };
}

/** Проверка: приём не дороже потолка усталости квеля. */
export function withinKvelLimit(cost: number, kvel?: GameCard): boolean {
  if (kvel == null || kvel.fatigueMax == null) return true;
  return cost <= kvel.fatigueMax;
}

export function partsByCategory(
  catalog: GameCard[],
  category: GameCard['category'],
): GameCard[] {
  return catalog.filter((c) => c.category === category);
}
