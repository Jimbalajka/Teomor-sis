/** Ядро v3 — константы и чистые функции. SoT: teomor-patches/v3/docs/CORE.md */

export const AURA_MIN = 1;
/** Потолок ауры на листе / в сравнении лиги. */
export const AURA_MAX = 999;
/** Мягкий потолок для производных (раны/усталость/холодные) — лига может быть выше. */
export const AURA_DERIVED_CAP = 20;
/** Цель выше ауры на столько → автопровал (или опц. проверка с эхом). */
export const AURA_AUTOFALL_GAP = 4;

export function clampAura(n: number): number {
  return Math.max(AURA_MIN, Math.min(AURA_MAX, Math.floor(n)));
}

function auraForDerived(aura: number): number {
  return Math.max(0, Math.min(AURA_DERIVED_CAP, Math.floor(aura)));
}

/** Порядок ступеней = v3 CORE (адепт раньше эксперта). */
export const MASTERY_TIERS = [
  'нет',
  'новичок',
  'ученик',
  'адепт',
  'эксперт',
  'мастер',
  'зверь',
] as const;
export type MasteryTier = (typeof MASTERY_TIERS)[number];

/** ступень 0…6 */
export function masteryStep(tier: MasteryTier | string | number): number {
  if (typeof tier === 'number') return Math.max(0, Math.min(6, Math.floor(tier)));
  const i = MASTERY_TIERS.indexOf(tier as MasteryTier);
  return i < 0 ? 0 : i;
}

/** Пул ауры → «полоса мира», не замена купленного мастерства. */
export const AURA_POOL_BANDS: ReadonlyArray<{
  tier: MasteryTier;
  min: number;
  max: number;
}> = [
  { tier: 'нет', min: 1, max: 10 },
  { tier: 'новичок', min: 11, max: 20 },
  { tier: 'ученик', min: 21, max: 30 },
  { tier: 'адепт', min: 31, max: 40 },
  { tier: 'эксперт', min: 41, max: 50 },
  { tier: 'мастер', min: 51, max: 60 },
  { tier: 'зверь', min: 61, max: 70 },
];

export function auraPoolBand(aura: number): (typeof AURA_POOL_BANDS)[number] {
  const a = clampAura(aura);
  for (const band of AURA_POOL_BANDS) {
    if (a >= band.min && a <= band.max) return band;
  }
  return a > 70 ? AURA_POOL_BANDS[AURA_POOL_BANDS.length - 1]! : AURA_POOL_BANDS[0]!;
}

/** Нужно на к8 при «стандартной» сложности сцены. */
export const STANDARD_D8_THRESHOLD: Readonly<Record<MasteryTier, number>> = {
  нет: 8,
  новичок: 7,
  ученик: 6,
  адепт: 5,
  эксперт: 4,
  мастер: 3,
  зверь: 2,
};

export const CHECK_BASE = 5;

/** Запасная формула: сложность = 5 + их_ступень − моя */
export function checkDifficulty(myStep: number, theirStep: number): number {
  return CHECK_BASE + masteryStep(theirStep) - masteryStep(myStep);
}

export function standardThreshold(tier: MasteryTier | string | number): number {
  if (typeof tier === 'number') {
    const name = MASTERY_TIERS[masteryStep(tier)] ?? 'нет';
    return STANDARD_D8_THRESHOLD[name];
  }
  const name = (MASTERY_TIERS.includes(tier as MasteryTier) ? tier : 'нет') as MasteryTier;
  return STANDARD_D8_THRESHOLD[name];
}

export type CheckGate = 'auto' | 'roll' | 'autofail';

export function resolveCheckGate(
  aura: number,
  targetLevel: number,
  hasCondition = false,
): CheckGate {
  if (!hasCondition && aura > targetLevel) return 'auto';
  if (targetLevel >= aura + AURA_AUTOFALL_GAP) return 'autofail';
  return 'roll';
}

export function auraHint(
  aura: number,
  targetLevel: number,
  hasCondition = false,
): string {
  const gate = resolveCheckGate(aura, targetLevel, hasCondition);
  if (gate === 'auto') return 'Аура: авто';
  if (gate === 'autofail') return 'Аура: автопровал / эхо';
  return 'Аура: проверка к8+к6';
}

export function successOnD8(difficulty: number): string {
  const d = Math.max(1, difficulty);
  if (d > 8) return 'нужен приём / инструмент';
  if (d <= 1) return 'успех на 1+';
  return `успех на ${d}+`;
}

/** Категории одежды / брони (владение снимает дебафф). */
export interface ClothingRule {
  id: string;
  name: string;
  examples: string;
  effects: string[];
}

export const CLOTHING_RULES: readonly ClothingRule[] = [
  {
    id: 'warrior',
    name: 'Воинская',
    examples: 'броня, шлем, перчатки, поножи, кольчуга, латы, бронежилеты',
    effects: [
      '+n ауры для физ. атак',
      '−n шагов; чем тяжелее — тем меньше действий',
      'сопротивления / иммунитет к виду урона',
      'в мирных местах может читаться как злой умысел (если не стража)',
      'без владения: бонусы маг. одежды не работают, колдовать нельзя',
    ],
  },
  {
    id: 'magic',
    name: 'Магическая',
    examples: 'рясы, простая одежда мага, колпаки, диадемы',
    effects: [
      '+n ауры для маг. атак',
      'обычно даёт бонусы магам',
      'притягивает внимание: просьбы / оферты заклинаний',
      'без владения: бонусы маг. одежды не распространяются',
    ],
  },
  {
    id: 'civilian',
    name: 'Мирная',
    examples: 'обычная одежда',
    effects: ['неброская — вас точно не заподозрят', 'владеют все'],
  },
  {
    id: 'business',
    name: 'Деловая',
    examples: 'костюмы, строгие и приглушённые цвета',
    effects: [
      'выше успех в деловых переговорах и на офиц. мероприятиях',
      'без владения — выглядите нелепо (комичность)',
    ],
  },
  {
    id: 'vagabond',
    name: 'Бродячая',
    examples: 'грязная, старая, испорченная',
    effects: [
      'одежда бедняков, воров и следопытов; мало доверия',
      'без владения — думают, что вы «крыса», нормальный люд шугает',
    ],
  },
  {
    id: 'flashy',
    name: 'Экстравагантная',
    examples: 'одежда артистов и бардов',
    effects: [
      'много внимания; хороша для выступлений, плоха для скрытности',
      'без владения — считают сумасшедшим',
    ],
  },
  {
    id: 'regal',
    name: 'Величественная',
    examples: 'одежда дворян и королей',
    effects: [
      'показ влияния и мощи; воришки уже планируют ограбление',
      'без владения — неестественно, скорее «украли»',
    ],
  },
] as const;

export const WOUNDS_MIN = 2;
export const WOUNDS_MAX = 6;
export const KB_BASE = 10;
export const KVEL_RANK_MAX = 10;

export interface CombatState {
  wounds: number;
  woundsMax: number;
  fatigue: number;
  fatigueMax: number;
}

export function computeKB(
  modifiers: Record<string, number>,
  armorBonus = 0,
): number {
  return (
    KB_BASE +
    (modifiers['Уклонение'] ?? 0) +
    (modifiers['КБ'] ?? 0) +
    (modifiers['Броня'] ?? 0) +
    armorBonus
  );
}

/** Раны: база от ауры + дерево. */
export function computeWoundsMax(
  aura: number,
  modifiers: Record<string, number>,
): number {
  const a = auraForDerived(aura);
  const fromTree = modifiers['Ранения'] ?? 0;
  const fromAura = Math.min(2, Math.floor(Math.max(0, a - 1) / 5));
  return Math.min(WOUNDS_MAX, Math.max(WOUNDS_MIN, WOUNDS_MIN + fromAura + fromTree));
}

/** Общий запас усталости героя (не путать с лимитом приёма квеля). */
export function computeFatigueMax(
  aura: number,
  modifiers: Record<string, number>,
): number {
  const a = auraForDerived(aura);
  const base = 3 + Math.floor(a / 4);
  const fromTree = modifiers['Усталость'] ?? 0;
  return Math.max(3, base + fromTree);
}

export function defaultCombatState(
  aura: number,
  modifiers: Record<string, number>,
): CombatState {
  return {
    wounds: 0,
    woundsMax: computeWoundsMax(aura, modifiers),
    fatigue: 0,
    fatigueMax: computeFatigueMax(aura, modifiers),
  };
}

/** Лимит усталости приёма по рангу квеля (player-rules §1.1 → шкала 1…10). */
export const KVEL_FATIGUE_CAP_BY_RANK = [0, 2, 4, 6, 9, 11, 13, 15, 18, 23, 30] as const;

export function kvelFatigueCap(kvelRank: number): number {
  const r = Math.max(1, Math.min(KVEL_RANK_MAX, Math.floor(kvelRank)));
  return KVEL_FATIGUE_CAP_BY_RANK[r]!;
}

/** Холодные слоты ≈ аура (1:1), мягкий потолок AURA_DERIVED_CAP. */
export function coldSlotsByAura(aura: number): number {
  return Math.max(1, Math.min(AURA_DERIVED_CAP, Math.floor(auraForDerived(aura))));
}
