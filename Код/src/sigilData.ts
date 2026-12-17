/** Канон сигилов по цветам клеток. SoT: авторский список от 17.12.2026. */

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
    id: 'blue',
    label: 'Синие клетки — свойства',
    blurb:
      'Синий отвечает за то, чем предмет или явление является и по каким правилам существует. Свойства материи и пространства: объективные, их видно, их можно изучить и разобрать антимагией. Трата возобновляема со временем.',
    sigils: [
      {
        id: 'sig_size',
        name: 'Размер',
        cost: 1,
        effect: 'Каждый уровень даёт изменить размер на 1 клетку (около 1 м).',
      },
      {
        id: 'sig_duration',
        name: 'Длительность',
        cost: 1,
        effect:
          'За каждый уровень: 1 минута → 30 минут → 1 час → 2 часа → 4 часа → 8 часов → 24 часа → 48 часов → 1 неделя → 1 месяц → 6 месяцев → 1 год → 5 лет.',
      },
      {
        id: 'sig_range',
        name: 'Дальность',
        cost: 1,
        effect: 'За каждый уровень: 1 кл → 3 кл → 6 кл → 12 кл и дальше умножая на 2.',
      },
      {
        id: 'sig_trajectory',
        name: 'Траектория',
        cost: 1,
        effect:
          'За каждый уровень — на выбор 2 траектории: прямая, зиг-заг, конус, площадь, появление из точки, куб.',
      },
      {
        id: 'sig_law',
        name: 'Закон',
        cost: 1,
        effect:
          'Создание своих индивидуальных правил: регулирование температуры, массы, цвета, текстуры.',
      },
      {
        id: 'sig_durability',
        name: 'Прочность',
        cost: 1,
        effect: 'Сделать объект хрупким как хрусталь или твёрдым как алмаз.',
      },
    ],
  },
  {
    id: 'green',
    label: 'Зелёные клетки — топливо',
    blurb:
      'Манна. Не задаёт правил — вливает силу в живое действие: урон, скорость, прочность-как-аура, разум, сенсорика. Вспышка «здесь и сейчас». Восполняются сразу, но есть лимит максимального влияния.',
    sigils: [
      {
        id: 'sig_might',
        name: 'Манипуляция Мощью',
        cost: 1,
        effect:
          'Добавить или отнять урон: ±1 к урону, ±1 к скорости, усиление прыжка, ±1 к ауре, ± к Мощи, обезоруживание, плашмя, замедление.',
      },
      {
        id: 'sig_mind',
        name: 'Манипуляция Разумом',
        cost: 1,
        effect:
          '± к Разуму, возможность приказывать, внушать, читать мысли, оглушать, усыпить или пробудить, ложные воспоминания, понимание языков.',
      },
      {
        id: 'sig_senses',
        name: 'Манипуляция Сенсорикой',
        cost: 1,
        effect:
          '± к Стержню, ± к Моторике, притупление или обострение чувств, ослепление, страх или отвага, успокоение, гнев, ложные чувства.',
      },
      {
        id: 'sig_space',
        name: 'Манипуляция пространством',
        cost: 1,
        effect: 'Телепорт, блинк, полёт, призыв, порталы.',
      },
    ],
  },
  {
    id: 'red',
    label: 'Красные клетки',
    blurb: 'Аспектный слой. Трата возобновляема со временем.',
    sigils: [
      { id: 'sig_heal', name: 'Исцеление', cost: 1, effect: 'Восстановление и лечение.' },
      { id: 'sig_form', name: 'Форма', cost: 1, effect: 'Задание формы аспекта.' },
      {
        id: 'sig_transform',
        name: 'Превращение',
        cost: 1,
        effect: 'Преобразование одного в другое.',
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
      ? `Цена ${cost} кл. ${sigil.effect}`
      : sigil.effect;
}
