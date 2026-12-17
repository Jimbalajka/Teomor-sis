/** Канон сигилов (общая полка) для дерева. SoT: docs/design/sigil-draft-v1-by-kvel.md */

export type SigilDef = {
  id: string;
  name: string;
  /** Число или текст вроде «аура цели» / «твоя аура». */
  cost: number | string;
  effect: string;
};

export type SigilCategoryDef = {
  id: string;
  label: string;
  blurb: string;
  sigils: SigilDef[];
};

/** За уровень категории — сколько сигилов выбрать. 1 = чище; 2 = быстрее набор. */
export const SIGIL_PICKS_PER_RANK = 1;

export const SIGIL_CATEGORIES: SigilCategoryDef[] = [
  {
    id: 'wounds',
    label: 'Раны',
    blurb: 'База урона и тяжесть приёма.',
    sigils: [
      { id: 'sig_strike', name: 'Удар', cost: 1, effect: 'База: 1 рана одной цели в досягаемости.' },
      { id: 'sig_weight', name: 'Тяжесть', cost: 1, effect: '+1 рана к приёму.' },
      { id: 'sig_crush', name: 'Сокрушение', cost: 2, effect: '+2 раны к приёму.' },
      {
        id: 'sig_shards',
        name: 'Осколки',
        cost: 5,
        effect: 'Соседи основной цели в дистанции приёма получают 1 рану.',
      },
      {
        id: 'sig_execute',
        name: 'Добивание',
        cost: 10,
        effect:
          'Только если у цели последнее ранение и аура цели ниже твоей — цель гарантированно выведена.',
      },
    ],
  },
  {
    id: 'form',
    label: 'Форма',
    blurb: 'Доставка и зона. Стаки — по правилам полки.',
    sigils: [
      { id: 'sig_touch', name: 'Касание', cost: 0, effect: 'Цель в 1 клетке / ближний инструмент.' },
      {
        id: 'sig_shot',
        name: 'Выстрел',
        cost: 1,
        effect: 'Одна цель, взгляд. База 6 кл. Дальше дистанцию копят сигилы Цель (+3).',
      },
      {
        id: 'sig_line',
        name: 'Линия',
        cost: 1,
        effect: 'Луч, база 6 кл. Каждый следующий Линия: +3 к макс. дистанции.',
      },
      {
        id: 'sig_radius',
        name: 'Радиус',
        cost: 2,
        effect: 'Круг, база 3 кл. Каждый следующий: +2 кл.',
      },
      {
        id: 'sig_cone',
        name: 'Конус',
        cost: 2,
        effect: 'Конус, база 3 кл. Каждый следующий: +2 кл.',
      },
      {
        id: 'sig_cube',
        name: 'Куб',
        cost: 2,
        effect: 'Зона 2×2×2. Каждый следующий: +1 в каждую сторону.',
      },
      {
        id: 'sig_area',
        name: 'Площадь',
        cost: 2,
        effect: 'Пол 2×2. Каждый следующий: +1 в каждую сторону.',
      },
      {
        id: 'sig_target',
        name: 'Цель',
        cost: 2,
        effect: '+1 цель. Если есть Выстрел — также +3 к дистанции выстрела.',
      },
      { id: 'sig_self', name: 'На себя', cost: 0, effect: 'Только кастер.' },
    ],
  },
  {
    id: 'duration',
    label: 'Длительность',
    blurb: 'Ходы и зачарование.',
    sigils: [
      {
        id: 'sig_duration',
        name: 'Длительность',
        cost: 4,
        effect: '+1 ход к длительности эффекта. Стакается.',
      },
      {
        id: 'sig_enchant',
        name: 'Зачарование',
        cost: 5,
        effect:
          'Бафф/дебафф на 1 год. 1-я копия — только предмет. 2-я (+5) — также на живое.',
      },
    ],
  },
  {
    id: 'tempo',
    label: 'Темп',
    blurb: 'Тип выпуска. Инструмент — главный источник действия.',
    sigils: [
      {
        id: 'sig_quicken',
        name: 'Быстрый жест',
        cost: 3,
        effect: 'Приём бонусным, даже если инструмент требует действие.',
      },
      {
        id: 'sig_quiet',
        name: 'Тихий',
        cost: 1,
        effect: 'Без крика/явного жеста — сложнее заметить выпуск.',
      },
    ],
  },
  {
    id: 'status',
    label: 'Состояния',
    blurb: 'Базовые статусы.',
    sigils: [
      { id: 'sig_blind', name: 'Ослепление', cost: 2, effect: 'Враг ослеплён до твоего следующего хода.' },
      { id: 'sig_stun', name: 'Оглушение', cost: 2, effect: 'Цель пропускает своё следующее действие.' },
      {
        id: 'sig_fear',
        name: 'Страх',
        cost: 1,
        effect: 'Не может добровольно приблизиться до твоего следующего хода.',
      },
      {
        id: 'sig_charm',
        name: 'Очарование',
        cost: 2,
        effect: 'Не атакует тебя, пока эффект держится.',
      },
      {
        id: 'sig_slow',
        name: 'Замедление',
        cost: 1,
        effect: '−2 клетки перемещения до твоего следующего хода.',
      },
      {
        id: 'sig_silence',
        name: 'Немота',
        cost: 2,
        effect: 'Нет приёмов с речью/формулами до твоего следующего хода.',
      },
      {
        id: 'sig_hold',
        name: 'Удержание',
        cost: 1,
        effect: 'Не уходит с клетки, пока не сорвётся действием.',
      },
      {
        id: 'sig_prone',
        name: 'Плашмя',
        cost: 2,
        effect: 'Падает / теряет опору (ближний и дальний). Встать — действие.',
      },
      {
        id: 'sig_curse',
        name: 'Проклятие',
        cost: 2,
        effect: 'Штраф к проверкам/ауре по Мастеру, пока не снимут.',
      },
      {
        id: 'sig_burn',
        name: 'Горение',
        cost: 1,
        effect: 'В начале хода цель +1 рана; до твоего следующего хода.',
      },
    ],
  },
  {
    id: 'attack',
    label: 'Атака',
    blurb: 'Модификаторы удара.',
    sigils: [
      {
        id: 'sig_pierce',
        name: 'Пробитие',
        cost: 1,
        effect: '+1 пробитие (игнор 1 брони/укрытия; КБ нет).',
      },
      {
        id: 'sig_extra_attack',
        name: 'Доп. атака',
        cost: 2,
        effect:
          'Только ближний инструмент. Повтор того же приёма без действия; потолок = ½ стандарта квеля.',
      },
      {
        id: 'sig_feint',
        name: 'Финт',
        cost: 4,
        effect: 'Удар с преимуществом (или цель без реакции — режим стола).',
      },
      {
        id: 'sig_disarm',
        name: 'Обезоруживание',
        cost: 1,
        effect: 'Выбить оружие/фокус из рук.',
      },
    ],
  },
  {
    id: 'defense',
    label: 'Защита',
    blurb: 'Аура и контрмеры.',
    sigils: [
      {
        id: 'sig_boost',
        name: 'Усиление',
        cost: 5,
        effect: '+1 аура на время эффекта.',
      },
      { id: 'sig_ward', name: 'Барьер', cost: 2, effect: 'Поглощает 1 рану один раз.' },
      {
        id: 'sig_counter',
        name: 'Контрмагия',
        cost: 2,
        effect: 'Реакция: погасить чужой приём.',
      },
      {
        id: 'sig_dispel',
        name: 'Рассеивание',
        cost: 2,
        effect: 'Снять один короткий бафф/проклятие.',
      },
      {
        id: 'sig_reflect',
        name: 'Отражение',
        cost: 3,
        effect: 'Вернуть снаряд/выстрел атакующему.',
      },
    ],
  },
  {
    id: 'heal',
    label: 'Исцеление',
    blurb: 'Поддержка и снятие.',
    sigils: [
      { id: 'sig_heal1', name: 'Исцеление', cost: 1, effect: 'Снять 1 рану.' },
      { id: 'sig_heal2', name: 'Исцеление II', cost: 2, effect: 'Снять 2 раны.' },
      {
        id: 'sig_cleanse',
        name: 'Очищение',
        cost: 1,
        effect: 'Снять 1 состояние.',
      },
      { id: 'sig_rest', name: 'Передышка', cost: 2, effect: 'Союзник −1 усталость.' },
      {
        id: 'sig_bless',
        name: 'Благословение',
        cost: 1,
        effect: 'Союзник: +1 к следующей проверке (1 раз).',
      },
      {
        id: 'sig_haste',
        name: 'Ускорение',
        cost: 2,
        effect: '+шаг; один раз за длительность — доп. бонусное.',
      },
    ],
  },
  {
    id: 'move',
    label: 'Перемещение',
    blurb: 'Рывок и перемещение в пространстве.',
    sigils: [
      { id: 'sig_dash', name: 'Рывок', cost: 1, effect: 'Полный шаг без атаки.' },
      { id: 'sig_jump', name: 'Прыжок', cost: 1, effect: 'Преодолеть пропасть/высоту.' },
      { id: 'sig_fly', name: 'Полёт', cost: 2, effect: 'Парение/полёт на время эффекта.' },
      {
        id: 'sig_blink',
        name: 'Скачок',
        cost: 2,
        effect: 'Телепорт ≤4 клеток, линия взгляда.',
      },
    ],
  },
  {
    id: 'sense',
    label: 'Восприятие',
    blurb: 'Знание и чувства.',
    sigils: [
      { id: 'sig_tongues', name: 'Речь', cost: 1, effect: 'Любой язык на время эффекта.' },
      {
        id: 'sig_read_aura',
        name: 'Чтение ауры',
        cost: 1,
        effect: 'Видишь магию/силу на цели/предмете.',
      },
      { id: 'sig_find', name: 'Поиск', cost: 1, effect: 'Направление на знакомое.' },
      {
        id: 'sig_true_sight',
        name: 'Истинный глаз',
        cost: 1,
        effect: 'Видишь невидимое на время эффекта.',
      },
      {
        id: 'sig_mind',
        name: 'Чтение мыслей',
        cost: 2,
        effect: 'Поверхностные мысли одной цели.',
      },
      {
        id: 'sig_identify',
        name: 'Опознание',
        cost: 1,
        effect: 'Свойства магического/зачарованного предмета.',
      },
    ],
  },
  {
    id: 'social',
    label: 'Социальные',
    blurb: 'Воля и слово. Цена приказа/внушения = аура цели.',
    sigils: [
      {
        id: 'sig_command',
        name: 'Приказ',
        cost: 'аура цели',
        effect: 'Одно любое слово — цель выполняет, если может. Цена = аура цели.',
      },
      {
        id: 'sig_suggest',
        name: 'Внушение',
        cost: 'аура цели',
        effect: 'Разумная фраза-команда. Цена = аура цели.',
      },
      {
        id: 'sig_calm',
        name: 'Успокоение',
        cost: 1,
        effect: 'Снять страх/ярость в малой зоне.',
      },
    ],
  },
  {
    id: 'transform',
    label: 'Облик',
    blurb: 'Превращение и призыв.',
    sigils: [
      {
        id: 'sig_polymorph',
        name: 'Превращение',
        cost: 'твоя аура',
        effect: 'Форма существа. Сила и цена = твоя аура.',
      },
      { id: 'sig_enlarge', name: 'Рост', cost: 1, effect: '+размер; +1 рана ближнего.' },
      {
        id: 'sig_shrink',
        name: 'Уменьшение',
        cost: 1,
        effect: 'Цель меньше; ей хуже бить / тебя труднее бить.',
      },
      {
        id: 'sig_mist',
        name: 'Туманная форма',
        cost: 2,
        effect: 'Сквозь щели; уязвим к ветру/рассеиванию.',
      },
      {
        id: 'sig_summon_min',
        name: 'Призыв малый',
        cost: 2,
        effect: 'Союзник/разведчик. Сила = половина твоей ауры.',
      },
      {
        id: 'sig_summon_battle',
        name: 'Призыв боевой',
        cost: 3,
        effect: 'Боевое существо. Сила = твоя аура − 2.',
      },
    ],
  },
];

export function formatSigilCost(cost: number | string): string {
  return typeof cost === 'number' ? String(cost) : cost;
}

export function findSigilById(
  id: string,
): { category: SigilCategoryDef; sigil: SigilDef } | undefined {
  for (const category of SIGIL_CATEGORIES) {
    const sigil = category.sigils.find((s) => s.id === id);
    if (sigil) return { category, sigil };
  }
  return undefined;
}

/** Полный текст для UI: цена + эффект. */
export function describeSigil(sigil: SigilDef): string {
  const cost = formatSigilCost(sigil.cost);
  return typeof sigil.cost === 'string'
    ? `Цена: ${cost}. ${sigil.effect}`
    : sigil.cost > 0
      ? `Цена ${cost} уст. ${sigil.effect}`
      : sigil.effect;
}
