/** Канон аспектов для конструктора. SoT: docs/design/aspect-catalog.md */

export type AspectDef = {
  id: string;
  name: string;
  family: string;
  woundType: string;
  focus: string;
  note?: string;
};

/** Базовая усталость аспекта в приёме. */
export const ASPECT_COST = 1;

export const ASPECTS: AspectDef[] = [
  // Стихийные
  { id: 'asp_fire', name: 'Огонь', family: 'elem', woundType: 'Огонь', focus: 'жар, свет, искра, дым', note: 'Поджигает окружение; металл нагревается' },
  { id: 'asp_water', name: 'Вода', family: 'elem', woundType: 'Холод / удушение', focus: 'влага, туман, течение' },
  { id: 'asp_earth', name: 'Земля', family: 'elem', woundType: 'Физический', focus: 'пыль, камень, дрожь', note: 'Укрытие, устойчивость' },
  { id: 'asp_air', name: 'Воздух', family: 'elem', woundType: 'Физический', focus: 'ветер, звук, парение' },
  { id: 'asp_ice', name: 'Иней', family: 'elem', woundType: 'Холод', focus: 'мороз, иней, треск', note: 'Скольжение, хрупкость' },
  { id: 'asp_lightning', name: 'Молния', family: 'elem', woundType: 'Электричество', focus: 'искра, гром, запах озона', note: 'Игнор металлической брони' },
  { id: 'asp_metal', name: 'Металл', family: 'elem', woundType: 'Физический', focus: 'магнит, звон, острота', note: 'Ремесло + бой' },
  { id: 'asp_acid', name: 'Кислота', family: 'elem', woundType: 'Кислота / алхимия', focus: 'дым, пузырь, разъедание', note: 'Портит броню (флавор)' },

  // Арканный
  { id: 'asp_arcane', name: 'Чистая магия', family: 'arc', woundType: 'Силовой', focus: 'свечение, левитация мелочи', note: 'Контрмагия, рассеивание' },
  { id: 'asp_rune', name: 'Руна', family: 'arc', woundType: 'Силовой', focus: 'символ, геометрия', note: 'Нужен носитель (пергамент, круг)' },
  { id: 'asp_time', name: 'Время', family: 'arc', woundType: 'Пустота', focus: 'замедление мелочи, дежавю', note: 'Редкий' },
  { id: 'asp_gravity', name: 'Гравитация', family: 'arc', woundType: 'Силовой', focus: 'тяжесть, падение' },

  // Божественный / природный
  { id: 'asp_light', name: 'Свет', family: 'div', woundType: 'Лучистый', focus: 'сияние, тепло, ясность' },
  { id: 'asp_shadow', name: 'Тьма', family: 'div', woundType: 'Некротический', focus: 'сумрак, холод, шёпот' },
  { id: 'asp_life', name: 'Жизнь', family: 'div', woundType: 'Природный', focus: 'рост, пульс, исцеление' },
  { id: 'asp_death', name: 'Смерть', family: 'div', woundType: 'Некротический', focus: 'холод, увядание, тишина' },
  { id: 'asp_nature', name: 'Природа', family: 'div', woundType: 'Природный', focus: 'листва, звери, корни' },
  { id: 'asp_beast', name: 'Зверь', family: 'div', woundType: 'Физический', focus: 'рык, запах, коготь' },

  // Псионический
  { id: 'asp_mind', name: 'Разум', family: 'psi', woundType: 'Психический', focus: 'мысль, давление, образ' },
  { id: 'asp_emotion', name: 'Эмоция', family: 'psi', woundType: 'Психический', focus: 'всплеск чувства, спокойствие' },
  { id: 'asp_telekinesis', name: 'Телекинез', family: 'psi', woundType: 'Силовой', focus: 'сдвиг предмета, дрожь' },
  { id: 'asp_dream', name: 'Сон', family: 'psi', woundType: 'Психический', focus: 'дёрнувшийся сон, морок' },

  // Тень и обман
  { id: 'asp_illusion', name: 'Иллюзия', family: 'shadow', woundType: 'Психический', focus: 'образ, звук, отсутствие', note: 'Нет физ. урона без сигила' },
  { id: 'asp_trick', name: 'Обман', family: 'shadow', woundType: 'Психический', focus: 'фальшивый жест, подмена' },
  { id: 'asp_echo', name: 'Эхо', family: 'shadow', woundType: 'Психический', focus: 'двойник, отражение' },

  // Первичный
  { id: 'asp_blood', name: 'Кровь', family: 'primal', woundType: 'Некротический', focus: 'пульс, жажда, тепло крови' },
  { id: 'asp_bone', name: 'Кость', family: 'primal', woundType: 'Кислота / яд', focus: 'скрежет, хрупкость' },
  { id: 'asp_storm', name: 'Буря', family: 'primal', woundType: 'Электричество', focus: 'ветер+гром, ливень' },

  // Телесный / боевой
  { id: 'asp_steel', name: 'Сталь', family: 'martial', woundType: 'Физический', focus: 'звон, взмах, парирование', note: 'С инструментом' },
  { id: 'asp_impact', name: 'Удар', family: 'martial', woundType: 'Физический', focus: 'толчок, дрожь' },
  { id: 'asp_body', name: 'Тело', family: 'martial', woundType: 'Физический', focus: 'дыхание, стойка, боль' },
  { id: 'asp_pain', name: 'Боль', family: 'martial', woundType: 'Психический', focus: 'крик, судорога' },

  // Техно
  { id: 'asp_thermal', name: 'Тепловой', family: 'tech', woundType: 'Огонь', focus: 'ИК, обогрев, перегрев' },
  { id: 'asp_em', name: 'ЭМ', family: 'tech', woundType: 'Электричество', focus: 'глушение, дуга, ЭМИ' },
  { id: 'asp_kinetic', name: 'Кинетический', family: 'tech', woundType: 'Физический', focus: 'отдача, стабилизация' },
  { id: 'asp_data', name: 'Данные', family: 'tech', woundType: 'Психический', focus: 'взлом, пинг, шум сети' },

  // Социальный
  { id: 'asp_word', name: 'Слово', family: 'soc', woundType: 'Психический', focus: 'речь, клятва, имя' },
  { id: 'asp_will', name: 'Воля', family: 'soc', woundType: 'Психический', focus: 'взгляд, давление' },
  { id: 'asp_fate', name: 'Судьба', family: 'soc', woundType: 'Пустота', focus: 'знак, совпадение' },
  { id: 'asp_presence', name: 'Присутствие', family: 'soc', woundType: 'Психический', focus: 'харизма, тишина комнаты' },
];

export function aspectDescription(a: AspectDef): string {
  const bits = [`Тип раны: ${a.woundType}.`, `Фокус: ${a.focus}.`];
  if (a.note) bits.push(a.note);
  return bits.join(' ');
}
