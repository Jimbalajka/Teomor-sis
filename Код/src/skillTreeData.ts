import type { SkillTreeData, SkillNode, SkillEdge, ZoneType } from './types';
import { applyPoeLayout } from './treeLayout';
import { GIFT_KVELS, GENERAL_KVEL, KVEL_RANK_MAX } from './kvelData';
import {
  SIGIL_CATEGORIES,
  SIGIL_PICKS_PER_RANK,
  formatSigilCost,
} from './sigilData';

/**
 * STUB v3 map — 2026-09-27 (rev L)
 * SoT: BRIEF.md + фото листа docs/reference/sheet-skills/
 *
 * Круг = навык/характеристика (мастерство или кость).
 * Круг навыков листа = между ромбами; одна орбита; боевой/соц = гекс-пакеты.
 * Ромб = квели.
 * «Рем:» на листе — не узел. На фото нет Мистики (Разум) и Псионики (Стержень).
 */

type Z = ZoneType;

export const MASTERY_TIERS_RU = [
  'новичок',
  'ученик',
  'эксперт',
  'адепт',
  'мастер',
  'зверь',
] as const;

export const MASTERY_MAX = MASTERY_TIERS_RU.length;

export const SKILL_DICE_LADDER = [
  '1к4',
  '1к6',
  '1к8',
  '1к10',
  '1к12',
  '2к6',
  '2к8',
  '2к10',
  '2к12',
] as const;

export const SKILL_DICE_MAX = SKILL_DICE_LADDER.length;

type GiftPack = {
  zone: Z;
  id: string;
  label: string;
  /** Имя характеристики на листе — прокачивается ДАРОМ, отдельного круга нет. */
  charLabel: string;
  /** Навыки листа → круг между ромбами. */
  skills: readonly string[];
  /** Кости (Акробатика/Уклонение/…) — тоже в круге навыков, не между очагом и даром. */
  diceSkills?: ReadonlyArray<{ slug: string; name: string }>;
  socialHexLabel: string;
  socialDiaLabel: string;
};

/** Навыки строго по колонкам листа/фото. Без Мистики. */
const GIFT_PACKS: readonly GiftPack[] = [
  {
    zone: 'dexterity',
    id: 'gift_snake',
    label: 'Дар Змея',
    charLabel: 'Моторика',
    diceSkills: [
      { slug: 'acrobatics', name: 'Акробатика' },
      { slug: 'dodge', name: 'Уклонение' },
    ],
    skills: [
      'Судовождение',
      'Вождение',
      'Пилотирование',
      'Верховая Езда',
      'Скрытность',
      'Воровские Навыки',
      'Ловкость рук',
      'Ближний бой',
      'Дальний бой',
      'Печати',
    ],
    socialHexLabel: 'Социальный',
    socialDiaLabel: 'Социальные квели',
  },
  {
    zone: 'magic',
    id: 'gift_bear',
    label: 'Дар Медведя',
    charLabel: 'Разум',
    skills: [
      'Гуманитарная Наука',
      'Точная Наука',
      'Безумная Наука',
      'Медицина',
      'Анализ',
      'Поиск Информации',
      'Природа',
      'Ремонт',
      'Хакерство',
      'ЭлектроМех',
      'Волшебство',
      'Алхимия',
    ],
    socialHexLabel: 'Социальный',
    socialDiaLabel: 'Социальные квели',
  },
  {
    zone: 'wisdom',
    id: 'gift_dove',
    label: 'Дар Голубя',
    charLabel: 'Стержень',
    skills: [
      'Убеждение',
      'Запугивание',
      'Обман',
      'Выступление',
      'Лидерство',
      'Дрессировка',
      'Внимание',
      'Проницательность',
      'Интуиция',
      'Колдовство',
    ],
    socialHexLabel: 'Социальный',
    socialDiaLabel: 'Социальные квели',
  },
  {
    zone: 'strength',
    id: 'gift_zubanya',
    label: 'Дар Зюбания',
    charLabel: 'Мощь',
    diceSkills: [
      { slug: 'health', name: 'Здоровье' },
      { slug: 'athletics', name: 'Атлетика' },
    ],
    skills: ['Выживание', 'Ближний бой', 'Запугивание', 'Импланты'],
    socialHexLabel: 'Социальный',
    socialDiaLabel: 'Социальные квели',
  },
];

type HexEntry = {
  name: string;
  description: string;
  kind: 'skill' | 'trait';
  maxLevel?: number;
};

type GiftHexPack = {
  combat: readonly HexEntry[];
  social: readonly HexEntry[];
};

/** Авторские скилы/черты/инструменты на гексах. Разум — пока заглушка. */
const GIFT_HEX_PACKS: Record<Z, GiftHexPack> = {
  dexterity: {
    combat: [
      {
        kind: 'skill',
        name: 'Быстроногость',
        maxLevel: 6,
        description: '+1 к скорости / шагу (до 6). Скил про шаг; квель «Скорость» — про действия.',
      },
      {
        kind: 'skill',
        name: 'Быстрота действие',
        maxLevel: 2,
        description:
          'Вы можете разложить основное действие на два бонусных. Следующая ступень: вы получаете ещё одно бонусное действие.',
      },
      {
        kind: 'skill',
        name: 'Бег по воде',
        maxLevel: 1,
        description: 'Вы бегаете настолько быстро, что способны бегать по воде. Требование: шаг 8.',
      },
      {
        kind: 'skill',
        name: 'Фехтовальное одноручное',
        maxLevel: 1,
        description:
          'Физический инструмент. Моторика. Колющий или режущий. Если вас атакуют и не попадают — реакцией можете контратаковать, не тратя реакцию. Приём: основным и бонусным действием.',
      },
      {
        kind: 'skill',
        name: 'Фехтовальное двуручное',
        maxLevel: 1,
        description:
          'Физический инструмент. Моторика. Режущий/колющий. Досягаемость 2+ клетки. При попадании 1 раз за бой уменьшает ауру цели на 1 до следующего попадания. Приём: основным и бонусным действием.',
      },
      {
        kind: 'skill',
        name: 'Лёгкое стрелковое',
        maxLevel: 1,
        description:
          'Физический инструмент. Моторика. Колющий. Дистанция до 6 клеток. Приём: основным или бонусным действием.',
      },
      {
        kind: 'trait',
        name: 'Эквилибристика',
        description:
          'Сложные трюки: двойное сальто, баланс на канате, хождение на руках. Ваша Моторика становится равна ученику.',
      },
    ],
    social: [],
  },
  wisdom: {
    combat: [
      {
        kind: 'skill',
        name: 'Да будет Зверь',
        maxLevel: 1,
        description: '+1 к контролируемым призываемым существам.',
      },
      {
        kind: 'skill',
        name: 'Знаток эффектов',
        maxLevel: 1,
        description:
          'Выберите сигил состояния: вы можете применять его к фокусам; он также бесплатный для вас.',
      },
      {
        kind: 'skill',
        name: 'Сила воли',
        maxLevel: 1,
        description: 'Выберите сигил состояния: вы будете проходить против него с преимуществом.',
      },
    ],
    social: [
      {
        kind: 'skill',
        name: 'Вдохновение',
        maxLevel: 5,
        description:
          'Выберите 1 существо: вы можете отдать ему свою ауру на минуту. Ступень 1: максимум 1 аура. До 5 ступеней.',
      },
      {
        kind: 'skill',
        name: 'Скрытая натура',
        maxLevel: 1,
        description: 'Вы можете скрывать / псевдо занижать свою ауру для маскировки.',
      },
      {
        kind: 'skill',
        name: 'Не парься бро!',
        maxLevel: 1,
        description:
          'Вы можете потратить усталость, уменьшая стоимость приёма или увеличивая лимит квеля союзника.',
      },
    ],
  },
  strength: {
    combat: [
      {
        kind: 'skill',
        name: 'Крепкое тело',
        maxLevel: 8,
        description: '+1 к максимуму ранений (вплоть до 8 ступеней).',
      },
      {
        kind: 'skill',
        name: 'Регенерация',
        maxLevel: 6,
        description: 'Восстанавливаете дополнительное ранение в короткий отдых (максимум 6).',
      },
      {
        kind: 'skill',
        name: 'Сила+',
        maxLevel: 1,
        description: 'Получаете скидку -1 на все сигилы ранения.',
      },
      {
        kind: 'skill',
        name: 'Броня',
        maxLevel: 1,
        description: 'Получаете владение Воинской одеждой.',
      },
      {
        kind: 'skill',
        name: 'Железный кулак',
        maxLevel: 1,
        description: 'Ваш физический инструмент способен пробивать стены и объекты.',
      },
      {
        kind: 'skill',
        name: 'В атаку!',
        maxLevel: 1,
        description:
          'Можете заменить бонусное действие обычным действием, но на следующем ходу вам будет доступно только действие.',
      },
      {
        kind: 'skill',
        name: 'Великаний хват',
        maxLevel: 1,
        description:
          'Способны держать двуручное оружие в одной руке, а также атаковать им бонусным действием.',
      },
      {
        kind: 'skill',
        name: 'Защитник',
        maxLevel: 1,
        description:
          'Щит также снижает ранение на 1, и если вам нанесли ранение, то 1 раз за раунд можете ответить, не тратя реакцию.',
      },
      {
        kind: 'skill',
        name: 'Тяжелая рука',
        maxLevel: 1,
        description:
          'Ваши приемы всегда используют сигил площади, который стоит 0 и усилен до 3×3.',
      },
      {
        kind: 'skill',
        name: 'Волшебный удар',
        maxLevel: 1,
        description:
          'Изучаете 1 аспект на ваш выбор; теперь можете накладывать на свои физические инструменты аспекты и сигилы для магических эффектов.',
      },
      {
        kind: 'skill',
        name: 'Мастер импровизации',
        maxLevel: 1,
        description: 'Любой физический предмет становится физическим инструментом, которым вы владеете.',
      },
      {
        kind: 'skill',
        name: 'Точные удары',
        maxLevel: 1,
        description:
          'Крит-успех считается на 5 и 6; если промазали по существу, один раз за раунд можете перебросить результат.',
      },
      {
        kind: 'skill',
        name: 'Критический удар',
        maxLevel: 1,
        description: 'Если на к8 выпадет 8, а на к6 выпадет 6 — это считается критом.',
      },
      {
        kind: 'skill',
        name: 'Двуручное дробящее',
        maxLevel: 1,
        description:
          'Физический инструмент. Ближний бой по Мощи. Дробящий. +1 ранение; игнор 1 ауры брони; −1 к шагу цели; пробивает стены. Приём только основным действием.',
      },
      {
        kind: 'skill',
        name: 'Двуручное режущее',
        maxLevel: 1,
        description:
          'Физический инструмент. Ближний бой по Мощи. Режущий/колющий. Линия в 3 клетки; удача — кровотечение, крит — отрезает конечность. Приём только основным действием.',
      },
      {
        kind: 'skill',
        name: 'Одноручное дробящее',
        maxLevel: 1,
        description:
          'Физический инструмент. Ближний бой по Мощи. Дробящий. Игнор 1 ауры брони; пробивает стены. Приём основным и бонусным действием.',
      },
      {
        kind: 'skill',
        name: 'Одноручное режущее',
        maxLevel: 1,
        description:
          'Физический инструмент. Ближний бой по Мощи. Режущий/колющий. Удача — кровотечение, крит — отрезает конечность. Приём основным и бонусным действием.',
      },
      {
        kind: 'skill',
        name: 'Тяжелое стрелковое',
        maxLevel: 1,
        description:
          'Физический инструмент. Дальний бой, Мощь. Колющий. Игнор боевой одежды. Мин. 6 клеток. Луч до 3 целей (по типу оружия).',
      },
      {
        kind: 'trait',
        name: 'Ранер',
        description:
          'Бег получает дополнительную кость бега; не надо тратить действия, чтобы активировать рывок.',
      },
      {
        kind: 'trait',
        name: 'Хумана дель Металла',
        description:
          'Владение «импланты» (или +мастерство). Особые импланты по числу ауры. Развитие через импланты.',
      },
    ],
    social: [
      {
        kind: 'skill',
        name: 'Белая рубашка',
        maxLevel: 5,
        description:
          'Если вы не носите воинскую и магическую одежду, то ваша аура увеличивается на +1 (до 5 ступеней).',
      },
      {
        kind: 'skill',
        name: 'Облактозный',
        maxLevel: 1,
        description:
          'Любая еда восстанавливает вам 1 ранение, но чтобы её съесть, надо потратить действие.',
      },
      {
        kind: 'trait',
        name: 'Кузнец',
        description:
          'Инструменты кузнеца и ремесло по Мощи. Оружие и доспехи. Ранги: новичок→зверь (см. ПРИМЕР2-мощь).',
      },
      {
        kind: 'trait',
        name: 'Плотник',
        description: 'Черта ремесла по Мощи (дерево/крепь). Текст автора в исходнике был пуст — кратко на листе.',
      },
    ],
  },
  magic: {
    combat: [
      {
        kind: 'skill',
        name: 'Скил боя I',
        description: 'Заглушка гекса Разума. Пачка автора ещё не залита.',
      },
      {
        kind: 'skill',
        name: 'Скил боя II',
        description: 'Заглушка гекса Разума. Пачка автора ещё не залита.',
      },
      {
        kind: 'trait',
        name: 'Черта боя I',
        description: 'Заглушка. Текст позже.',
      },
      {
        kind: 'trait',
        name: 'Черта боя II',
        description: 'Заглушка. Текст позже.',
      },
    ],
    social: [
      {
        kind: 'skill',
        name: 'Скил слова I',
        description: 'Заглушка гекса Разума. Пачка автора ещё не залита.',
      },
      {
        kind: 'skill',
        name: 'Скил слова II',
        description: 'Заглушка гекса Разума. Пачка автора ещё не залита.',
      },
      {
        kind: 'trait',
        name: 'Черта слова I',
        description: 'Заглушка. Текст позже.',
      },
      {
        kind: 'trait',
        name: 'Черта слова II',
        description: 'Заглушка. Текст позже.',
      },
    ],
  },
  center: {
    combat: [],
    social: [],
  },
};

function masteryDesc(name: string): string {
  return (
    `${name}. Мастерство в одном круге: нет → ` +
    `${MASTERY_TIERS_RU.join(' → ')}. Текст позже.`
  );
}

function diceDesc(name: string): string {
  return (
    `${name}. Не мастерство — кость: ` +
    `${SKILL_DICE_LADDER[0]} → … → ${SKILL_DICE_LADDER[SKILL_DICE_LADDER.length - 1]}.`
  );
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, '_')
    .replace(/^_|_$/g, '');
}

const nodes: SkillNode[] = [
  {
    id: 'center_start',
    x: 0,
    y: 0,
    label: 'Очаг',
    zone: 'center',
    category: 'root',
    cost: { type: 'OR', amount: 0 },
    description:
      'Корень. 4 дара + круги категорий сигилов у очага. Мастерство характеристики = дар. Stub v3M.',
  },
];

// Категории сигилов — круги рядом с очагом. Ранг категории → выбор сигила в попапе.
for (const cat of SIGIL_CATEGORIES) {
  nodes.push({
    id: `sigcat_${cat.id}`,
    x: 0,
    y: 0,
    label: cat.label,
    zone: 'center',
    category: 'transit_general',
    hub: 'circle',
    cost: { type: 'OR', amount: 1 },
    level: 0,
    maxLevel: cat.sigils.length,
    requirements: { parentIds: ['center_start'] },
    description:
      `${cat.blurb} Ранг категории: за каждый ранг выбираешь ${SIGIL_PICKS_PER_RANK} сигил(а) из полки.`,
    choices: [
      {
        id: `pick_${cat.id}`,
        title: `Сигилы «${cat.label}»`,
        pick: SIGIL_PICKS_PER_RANK,
        options: cat.sigils.map((s) => ({
          id: s.id,
          label: `${s.name} · ${formatSigilCost(s.cost)}`,
          desc: s.effect,
        })),
      },
    ],
  });
}

for (const g of GIFT_PACKS) {
  nodes.push({
    id: g.id,
    x: 0,
    y: 0,
    label: g.label,
    zone: g.zone,
    category: 'specialization',
    cost: { type: 'OR', amount: 2 },
    level: 0,
    maxLevel: MASTERY_MAX,
    requirements: { parentIds: ['center_start'] },
    description:
      `${g.label}. Мастерство «${g.charLabel}» в самом даре: нет → ${MASTERY_TIERS_RU.join(' → ')}. ` +
      'Отдельного круга характеристики нет. Открывает круг навыков, гексы и ромбы.',
  });

  // Общий квель дара: ранг = ранг дара, без доп. свойств
  const general = GENERAL_KVEL[g.zone as keyof typeof GENERAL_KVEL];
  nodes.push({
    id: `kvel_general_${g.zone}`,
    x: 0,
    y: 0,
    label: general.name,
    zone: g.zone,
    category: 'feat',
    cost: { type: 'OR', amount: 0 },
    level: 0,
    maxLevel: KVEL_RANK_MAX,
    requirements: {
      parentIds: [g.id],
      requiredSpecialization: { zone: g.zone, level: 1 },
    },
    description: general.purpose,
    kvelDetail: {
      purpose: general.purpose,
      ranks: general.ranks,
      limit: general.limit,
      uniqueCount: general.uniqueCount,
      uniqueSigils: general.uniqueSigils,
    },
  });

  // Круг навыков листа (кости + мастерство) — дети дара. Без char_Моторика/Мощь/…
  const sheetHexId = `hex_${g.zone}_skills`;
  nodes.push({
    id: sheetHexId,
    x: 0,
    y: 0,
    label: 'Навыки',
    zone: g.zone,
    category: 'subcategory',
    hub: 'circle',
    cost: { type: 'OR', amount: 1 },
    requirements: {
      parentIds: [g.id],
      requiredSpecialization: { zone: g.zone, level: 1 },
    },
    description: `Круг навыков ${g.label}. Одна орбита, равномерно.`,
  });

  let skIdx = 0;
  for (const d of g.diceSkills ?? []) {
    skIdx += 1;
    nodes.push({
      id: `sk_${g.zone}_dice_${d.slug}`,
      x: 0,
      y: 0,
      label: d.name,
      zone: g.zone,
      category: 'transit_specialized',
      cost: { type: 'OR', amount: 1 },
      level: 0,
      maxLevel: SKILL_DICE_MAX,
      requirements: {
        parentIds: [sheetHexId],
        requiredSpecialization: { zone: g.zone, level: 1 },
      },
      description: diceDesc(d.name),
    });
  }
  g.skills.forEach((name) => {
    skIdx += 1;
    nodes.push({
      id: `sk_${g.zone}_n_${skIdx}_${slugify(name)}`,
      x: 0,
      y: 0,
      label: name,
      zone: g.zone,
      category: 'transit_specialized',
      cost: { type: 'OR', amount: 1 },
      level: 0,
      maxLevel: MASTERY_MAX,
      requirements: {
        parentIds: [sheetHexId],
        requiredSpecialization: { zone: g.zone, level: 1 },
      },
      description: masteryDesc(name),
    });
  });

  const giftKvels = GIFT_KVELS[g.zone as keyof typeof GIFT_KVELS];
  const hexPack = GIFT_HEX_PACKS[g.zone] ?? { combat: [], social: [] };
  const packs = [
    {
      key: 'combat' as const,
      hexLabel: 'Боевой',
      diaLabel: 'Боевые квели',
      entries: hexPack.combat,
      kvels: giftKvels.combat,
    },
    {
      key: 'strategic' as const,
      hexLabel: g.socialHexLabel,
      diaLabel: 'Стратегические квели',
      entries: hexPack.social,
      kvels: giftKvels.strategic,
    },
  ];

  for (const p of packs) {
    const hexId = `hex_${g.zone}_${p.key}`;
    nodes.push({
      id: hexId,
      x: 0,
      y: 0,
      label: p.hexLabel,
      zone: g.zone,
      category: 'subcategory',
      cost: { type: 'OR', amount: 1 },
      requirements: {
        parentIds: [g.id],
        requiredSpecialization: { zone: g.zone, level: 1 },
      },
      description: `Гекс «${p.hexLabel}» ${g.label}. Скилы, инструменты и черты дара.`,
    });

    let skillI = 0;
    let traitI = 0;
    for (const entry of p.entries) {
      if (entry.kind === 'skill') {
        skillI += 1;
        nodes.push({
          id: `hexsk_${g.zone}_${p.key}_${skillI}_${slugify(entry.name)}`,
          x: 0,
          y: 0,
          label: entry.name,
          zone: g.zone,
          category: 'transit_specialized',
          cost: { type: 'OR', amount: 1 },
          level: 0,
          maxLevel: entry.maxLevel ?? MASTERY_MAX,
          requirements: {
            parentIds: [hexId],
            requiredSpecialization: { zone: g.zone, level: 1 },
          },
          description: entry.description,
        });
      } else {
        traitI += 1;
        nodes.push({
          id: `trait_${g.zone}_${p.key}_${traitI}_${slugify(entry.name)}`,
          x: 0,
          y: 0,
          label: entry.name,
          zone: g.zone,
          category: 'feat',
          cost: { type: 'OR', amount: 1 },
          requirements: {
            parentIds: [hexId],
            requiredSpecialization: { zone: g.zone, level: 1 },
          },
          description: entry.description,
        });
      }
    }

    const diaId = `dia_${g.zone}_${p.key}_kvel`;
    nodes.push({
      id: diaId,
      x: 0,
      y: 0,
      label: p.diaLabel,
      zone: g.zone,
      category: 'transit_specialized',
      hub: 'diamond',
      cost: { type: 'OR', amount: 1 },
      requirements: {
        parentIds: [g.id],
        requiredSpecialization: { zone: g.zone, level: 1 },
      },
      description: `Ромб «${p.diaLabel}». Квели 1…10.`,
    });

    p.kvels.forEach((kv, ki) => {
      nodes.push({
        id: `kvel_${g.zone}_${p.key}_${ki + 1}`,
        x: 0,
        y: 0,
        label: kv.name,
        zone: g.zone,
        category: 'feat',
        cost: { type: 'OR', amount: 1 },
        level: 0,
        maxLevel: KVEL_RANK_MAX,
        requirements: {
          parentIds: [diaId],
          requiredSpecialization: { zone: g.zone, level: 2 },
        },
        description: kv.purpose,
        kvelDetail: {
          purpose: kv.purpose,
          req: kv.req,
          ranks: kv.ranks,
          limit: kv.limit,
          uniqueCount: kv.uniqueCount,
          uniqueSigils: kv.uniqueSigils,
        },
        choices: kv.uniqueSigils.length
          ? [
              {
                id: `uniq_${g.zone}_${p.key}_${ki + 1}`,
                title: `Уникальные сигилы «${kv.name}»`,
                pick: 1,
                options: kv.uniqueSigils.map((s, si) => ({
                  id: `us_${g.zone}_${p.key}_${ki + 1}_${si + 1}`,
                  label: `р${s.rank} · ${s.name}`,
                  desc: s.cost != null ? `Цена ${s.cost}. ${s.text}` : s.text,
                  minRank: s.rank,
                })),
              },
            ]
          : undefined,
      });
    });
  }
}

const edges: SkillEdge[] = [];
for (const n of nodes) {
  for (const p of n.requirements?.parentIds ?? []) {
    edges.push({ from: p, to: n.id });
  }
}

export const initialSkillTree: SkillTreeData = {
  nodes: applyPoeLayout(nodes),
  edges,
};
